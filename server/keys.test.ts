import { describe, expect, it } from "vitest";
import { readKeys, type Env } from "./keys";

const SITE = "https://site.example";
const all: Env = { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "shh-google", BETTER_AUTH_SECRET: "s".repeat(32), GCP_PROJECT_ID: "p", GCP_WORKLOAD_PROVIDER: "projects/1/x", GCP_SERVICE_ACCOUNT: "a@p.iam", VITE_CONTACT: "help@site.example", CRON_SECRET: "shh-cron" };
const without = (...names: string[]) => Object.fromEntries(Object.entries(all).filter(([k]) => !names.includes(k)));
const fails = (env: Env) => {
  try {
    readKeys(env, SITE);
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error("It did not stop.");
};

describe("the keys", () => {
  it("are off with none", () => {
    expect(readKeys({}, SITE)).toEqual({ kind: "off" });
    expect(readKeys({ VITE_CONTACT: "a@b.c", CRON_SECRET: "x", LOGIN_ORIGIN: "https://a.example" }, SITE)).toEqual({ kind: "off" });
  });
  it("are on with all, for both kinds of Google Cloud key", () => {
    expect(readKeys(all, SITE)).toMatchObject({ kind: "on", contact: "help@site.example", keys: { origin: SITE, cloud: { provider: "projects/1/x", account: "a@p.iam" } } });
    const key = JSON.stringify({ client_email: "a@p.iam", private_key: "k" });
    expect(readKeys({ ...without("GCP_WORKLOAD_PROVIDER", "GCP_SERVICE_ACCOUNT"), GCP_KEY: key }, SITE)).toMatchObject({ keys: { cloud: { email: "a@p.iam", key: "k" } } });
  });
  it("stop and name what is missing", () => {
    expect(fails(without("GOOGLE_CLIENT_SECRET", "VITE_CONTACT"))).toContain("Missing: GOOGLE_CLIENT_SECRET; VITE_CONTACT.");
    expect(fails(without("GCP_SERVICE_ACCOUNT"))).toContain("Missing: GCP_SERVICE_ACCOUNT.");
    expect(fails(without("GCP_SERVICE_ACCOUNT", "GCP_WORKLOAD_PROVIDER"))).toContain("GCP_KEY, or GCP_WORKLOAD_PROVIDER");
    expect(fails(without("CRON_SECRET"))).toContain("Missing: CRON_SECRET.");
    expect(fails({ GCP_PROJECT_ID: "p" })).toContain("GOOGLE_CLIENT_ID");
  });
  it("stop on a wrong value, and never show it", () => {
    expect(fails({ ...all, BETTER_AUTH_SECRET: "too-short-secret" })).not.toContain("too-short-secret");
    expect(fails({ ...without("GCP_WORKLOAD_PROVIDER", "GCP_SERVICE_ACCOUNT"), GCP_KEY: "not-json-secret" })).toBe("GCP_KEY is not the JSON of a service account key.");
    expect(fails({ ...without("GCP_WORKLOAD_PROVIDER", "GCP_SERVICE_ACCOUNT"), GCP_KEY: "null" })).toContain("GCP_KEY");
    expect(fails({ ...all, LOGIN_ORIGIN: "http://site.example" })).toContain("LOGIN_ORIGIN");
    expect(fails({ ...all, LOGIN_ORIGIN: "https://site.example/app" })).toContain("LOGIN_ORIGIN");
  });
  it("are off on a preview without its own address, and on with one", () => {
    expect(readKeys({ ...all, VERCEL_ENV: "preview" }, SITE)).toEqual({ kind: "off" });
    expect(readKeys({ ...all, VERCEL_ENV: "preview", LOGIN_ORIGIN: "https://test.example/" }, SITE)).toMatchObject({ keys: { origin: "https://test.example" } });
  });
  it("use a pretend login only away from the host", () => {
    expect(readKeys({ PLAINLY_LOGIN: "pretend" }, SITE)).toEqual({ kind: "pretend", contact: "contact@example.com" });
    expect(readKeys({ PLAINLY_LOGIN: "pretend", VITE_CONTACT: "a@b.c" }, SITE)).toMatchObject({ contact: "a@b.c" });
    for (const VERCEL_ENV of ["production", "preview"]) expect(fails({ PLAINLY_LOGIN: "pretend", VERCEL_ENV })).toContain("your own computer");
  });
  it("never point production at the emulator", () => {
    const FIRESTORE_EMULATOR_HOST = "127.0.0.1:9";
    expect(readKeys({ ...all, FIRESTORE_EMULATOR_HOST }, SITE)).toMatchObject({ keys: { emulator: FIRESTORE_EMULATOR_HOST } });
    expect(readKeys({ ...all, FIRESTORE_EMULATOR_HOST, VERCEL_ENV: "production" }, SITE)).not.toHaveProperty("keys.emulator");
  });
});
