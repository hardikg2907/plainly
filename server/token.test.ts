import { generateKeyPairSync } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { googleToken } from "./firestore";

const calls: { url: string; body: string; authorization: string | null }[] = [];
const google = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  calls.push({ url, body: String(init?.body ?? ""), authorization: new Headers(init?.headers).get("authorization") });
  if (url.startsWith("https://sts.googleapis.com/")) return Response.json({ access_token: "exchanged", expires_in: 3600, token_type: "Bearer" });
  if (url.startsWith("https://iamcredentials.googleapis.com/")) return Response.json({ accessToken: "acting", expireTime: new Date(Date.now() + 3_600_000).toISOString() });
  if (url.startsWith("https://oauth2.googleapis.com/token")) return Response.json({ access_token: "from-key", expires_in: 3600, token_type: "Bearer" });
  return new Response("{}", { status: 500 });
});
// The library has one request of its own that takes no option, and it asks for `window.fetch` first.
vi.stubGlobal("window", { fetch: google });
afterAll(() => void vi.unstubAllGlobals());

describe("the token for Firestore", () => {
  it("comes from a service account key, and is kept", async () => {
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
    const token = googleToken({ email: "a@p.iam.gserviceaccount.com", key: privateKey }, google);
    calls.length = 0;
    expect(await token(null)).toBe("from-key");
    expect(await token(null)).toBe("from-key");
    expect(calls).toHaveLength(1);
    expect(calls[0]!.body).toContain("jwt-bearer");
  });
  it("comes from the identity token of the host, and is kept", async () => {
    const token = googleToken({ provider: "projects/1/locations/global/workloadIdentityPools/v/providers/v", account: "a@p.iam.gserviceaccount.com" }, google);
    calls.length = 0;
    expect(await token("identity-from-host")).toBe("acting");
    expect(await token("a-later-identity")).toBe("acting");
    expect(calls.map((c) => new URL(c.url).host)).toEqual(["sts.googleapis.com", "iamcredentials.googleapis.com"]);
    const sent = new URLSearchParams(calls[0]!.body);
    expect(sent.get("subject_token")).toBe("identity-from-host");
    expect(sent.get("audience")).toBe("//iam.googleapis.com/projects/1/locations/global/workloadIdentityPools/v/providers/v");
    expect(calls[1]!.url).toContain("/serviceAccounts/a@p.iam.gserviceaccount.com:generateAccessToken");
    expect(calls[1]!.authorization).toBe("Bearer exchanged");
  });
  it("fails without an identity token", async () => {
    await expect(googleToken({ provider: "projects/1/x", account: "a@p" }, google)(null)).rejects.toThrow("No identity token");
  });
});
