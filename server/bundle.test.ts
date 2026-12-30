import { execFileSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { bundleServer } from "../vite.config";

const root = new URL("..", import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), "plainly-server-"));
let code = "";

beforeAll(async () => {
  vi.stubEnv("NODE_ENV", "production");
  await bundleServer(join(dir, "build-server"));
  vi.unstubAllEnvs();
  mkdirSync(join(dir, "api"));
  copyFileSync(join(root, "api/index.js"), join(dir, "api/index.js"));
  writeFileSync(join(dir, "package.json"), '{"type":"module"}');
  copyFileSync(join(root, "server/bundle.probe.mjs"), join(dir, "probe.mjs"));
  code = readFileSync(join(dir, "build-server/api.js"), "utf8");
}, 120_000);
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** Loads the file in a plain node, with only these variables. */
const run = (env: Record<string, string>) => JSON.parse(execFileSync(process.execPath, [join(dir, "probe.mjs")], { env: { PATH: process.env.PATH!, ...env }, encoding: "utf8" }).split("\n").findLast((l) => l.startsWith("["))!) as [number, string][];

describe("the server as one file", () => {
  it("imports nothing but the parts of node", () => {
    // Without the comments, which name types with import().
    const names = [...code.replace(/^\s*\/?\*.*$/gm, "").matchAll(/(?:^import\s[^"']*?from\s*|^import\s*|\bimport\(\s*|\b__require\(\s*)["']([^"']+)["']/gm)].map((m) => m[1]!.replace(/^node:/, "").split("/")[0]!);
    // A logging helper asks for this one only when it is there, and goes on without it.
    expect([...new Set(names.filter((n) => !builtinModules.includes(n)))]).toEqual(["supports-color"]);
  });
  it("does not hold the pretend login", () => {
    expect(readFileSync(join(root, "server/pretend.ts"), "utf8")).toContain("plainly-pretend");
    expect(code).not.toMatch(/plainly-pretend|pretendAuth|memoryAccounts/);
  });
  it("answers 404 without keys, and with the pretend switch", () => {
    for (const env of [{}, { PLAINLY_LOGIN: "pretend" }, { GOOGLE_CLIENT_ID: "only-one" }] as Record<string, string>[]) expect(run(env).map(([status]) => status)).toEqual([404, 404, 404, 404]);
  });
  it("logs in and reaches Firestore, with both kinds of Google Cloud key", () => {
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
    const keys = { GOOGLE_CLIENT_ID: "client-id", GOOGLE_CLIENT_SECRET: "invented", BETTER_AUTH_SECRET: "s".repeat(32), GCP_PROJECT_ID: "invented", VITE_CONTACT: "help@example.com", CRON_SECRET: "invented" };
    const clouds: Record<string, string>[] = [{ GCP_WORKLOAD_PROVIDER: "projects/1/x", GCP_SERVICE_ACCOUNT: "a@p.iam.gserviceaccount.com" }, { GCP_KEY: JSON.stringify({ client_email: "a@p.iam.gserviceaccount.com", private_key: privateKey }) }];
    for (const cloud of clouds) {
      const [start, anonymous, login, progress] = run({ ...keys, ...cloud });
      const google = new URL(start![1]);
      expect([start![0], google.host, google.searchParams.get("redirect_uri")]).toEqual([200, "accounts.google.com", "https://learnplainly.vercel.app/api/auth/callback/google"]);
      expect(anonymous![0]).toBe(401);
      expect(login).toEqual([302, "/signed-in"]);
      expect(progress![0]).toBe(200);
    }
  }, 60_000);
});
