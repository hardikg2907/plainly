import { symmetricDecodeJWT } from "better-auth/crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAuth } from "./auth";
import { browser, KEYS, ORIGIN, standIn } from "./stand-in";

const google = standIn();
let auth = createAuth(KEYS);
const handle = (r: Request) => auth.handle(r);
const who = (b: ReturnType<typeof browser>) => auth.session(new Request(`${ORIGIN}/api/progress`, { headers: { cookie: [...b.jar].map(([k, v]) => `${k}=${v}`).join("; ") } }));
let spies: ReturnType<typeof vi.spyOn>[] = [];

beforeEach(() => {
  google.person.sub = "111";
  auth = createAuth(KEYS);
  vi.stubGlobal("fetch", google.fetch);
  spies = (["log", "info", "warn", "error", "debug"] as const).map((level) => vi.spyOn(console, level));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const printed = () => spies.flatMap((s) => s.mock.calls).map((args) => args.map((a: unknown) => (a instanceof Error ? `${a.message} ${a.stack}` : typeof a === "string" ? a : JSON.stringify(a))).join(" ")).join("\n");

describe("the login with Google", () => {
  it("asks only for what it needs, and returns to our own address", async () => {
    const b = browser(handle), { google: url, to, status, cookies } = await b.login();
    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("scope")).toBe("openid email");
    expect(url.searchParams.get("prompt")).toBe("select_account");
    expect(url.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/api/auth/callback/google`);
    expect(url.searchParams.get("code_challenge")).toBeTruthy();
    expect([status, to]).toEqual([302, "/signed-in"]);
    for (const cookie of cookies.filter((c) => !/Max-Age=0/i.test(c))) expect(cookie).toMatch(/^__Secure-.*HttpOnly.*SameSite=Lax/is);
  });
  it("gives the same id on a fresh instance, at a second login too", async () => {
    const b = browser(handle);
    await b.login();
    auth = createAuth(KEYS);
    expect(await who(b)).toMatchObject({ sub: "111", email: google.person.email });
    const again = browser(handle);
    await again.login();
    expect((await who(again))!.sub).toBe("111");
  });
  it("gives another account for the same email with another id", async () => {
    const first = browser(handle), second = browser(handle);
    await first.login();
    google.person.sub = "222";
    await second.login();
    expect([(await who(first))!.sub, (await who(second))!.sub]).toEqual(["111", "222"]);
  });
  it("keeps no address and no browser name in the session, so its cookie stays whole", async () => {
    const name = `Browser ${"x".repeat(6000)}`;
    const b = browser((r) => {
      const headers = new Headers(r.headers);
      for (const [header, value] of [["user-agent", name], ["x-forwarded-for", "203.0.113.9"], ["x-real-ip", "203.0.113.9"], ["x-vercel-forwarded-for", "203.0.113.9"]] as const) headers.set(header, value);
      return handle(new Request(r, { headers }));
    });
    expect((await b.login()).to).toBe("/signed-in");
    expect([...b.jar.keys()].sort()).toEqual(["__Secure-better-auth.session_data", "__Secure-better-auth.session_token"]);
    const data = await symmetricDecodeJWT(b.jar.get("__Secure-better-auth.session_data")!, KEYS.secret, "better-auth-session") as { session: { ipAddress: string; userAgent: string } };
    expect([data.session.ipAddress, data.session.userAgent]).toEqual(["", ""]);
    expect(await who(b)).toMatchObject({ sub: "111" });
  });
  it("refuses a wrong state", async () => {
    const b = browser(handle);
    await b.send("POST", "/api/auth/sign-in/social", { body: { provider: "google", callbackURL: "/signed-in", errorCallbackURL: "/signed-in" } });
    const back = await b.send("GET", "/api/auth/callback/google?code=code&state=wrong");
    expect(back.headers.get("location")).toMatch(/^\/signed-in\?error=state_mismatch/);
    expect(await who(b)).toBeNull();
  });
  it("refuses to return to another site", async () => {
    for (const callbackURL of ["https://other.example/x", "//other.example", "/\\other.example"]) {
      const answer = await browser(handle).send("POST", "/api/auth/sign-in/social", { body: { provider: "google", callbackURL } });
      expect(answer.status, callbackURL).toBe(403);
    }
  });
  it("has no session without a cookie or with a changed one", async () => {
    const b = browser(handle);
    expect(await who(b)).toBeNull();
    await b.login();
    b.jar.set("__Secure-better-auth.session_data", "changed");
    expect(await who(b)).toBeNull();
  });
  it("clears the cookies with the same names that it set", async () => {
    const b = browser(handle);
    await b.login();
    for (const cookie of auth.signOut().getSetCookie()) b.jar.delete(cookie.split("=")[0]!);
    expect(await who(b)).toBeNull();
    expect([...b.jar.keys()]).toEqual([]);
  });
  it("ends 90 days after the login, and the cookies end with it", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-01-01T00:00:00Z") });
    const b = browser(handle), { cookies } = await b.login();
    const kept = cookies.filter((c) => /session_(token|data)=/.test(c) && !/Max-Age=0/i.test(c));
    expect(kept).toHaveLength(2);
    for (const cookie of kept) expect(cookie).toMatch(/Max-Age=7776000/i);
    vi.setSystemTime(new Date("2026-03-31T00:00:00Z"));
    const late = (await who(b))!;
    expect(late.since).toBe(Date.parse("2026-01-01T00:00:00Z"));
    expect(late.headers.getSetCookie()).toEqual([]);
    vi.setSystemTime(new Date("2026-04-02T00:00:00Z"));
    expect(await who(b)).toBeNull();
  });
  it("prints nothing private, also when something fails", async () => {
    const b = browser(handle);
    await b.login();
    await b.send("GET", "/api/auth/callback/google?code=code&state=wrong-private-state");
    await b.send("POST", "/api/auth/sign-in/social", { body: { provider: "google", callbackURL: "https://other.example/private-path" } });
    vi.stubGlobal("fetch", async () => new Response("private-body", { status: 500 }));
    await browser(handle).login();
    b.jar.set("__Secure-better-auth.session_data", "changed");
    await who(b);
    expect(printed()).toBe("");
  });
});
