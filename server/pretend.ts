import type { Auth } from "./types";

// A pretend Google for `vite dev` and `vite preview`. The server that is deployed does not contain it, see bundle.test.ts.
const SESSION = "plainly-pretend", STATE = "plainly-pretend-state", AS = "plainly-pretend-as";

const pack = (x: unknown) => Buffer.from(JSON.stringify(x)).toString("base64url");
const cookie = (r: Request, name: string) => r.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);
const unpack = (text: string | undefined): Record<string, unknown> | null => {
  try {
    return JSON.parse(Buffer.from(text ?? "", "base64url").toString()) as Record<string, unknown>;
  } catch {
    return null;
  }
};
const set = (name: string, value: string, seconds: number) => `${name}=${value}; Max-Age=${seconds}; Path=/; HttpOnly; SameSite=Lax`;
const local = (x: unknown) => (typeof x === "string" && /^\/(?![/\\])/.test(x) ? x : "/signed-in");

export function pretendAuth(): Auth {
  const signOut = () => new Headers({ "set-cookie": set(SESSION, "", 0) });
  return {
    signOut,
    async handle(r) {
      const url = new URL(r.url);
      if (url.pathname === "/api/auth/sign-out") return Response.json({ success: true }, { headers: signOut() });
      if (url.pathname === "/api/auth/sign-in/social") {
        const body = (await r.json()) as { callbackURL?: unknown };
        const state = crypto.randomUUID();
        return Response.json({ url: `/api/auth/callback/google?state=${state}`, redirect: true }, { headers: { "set-cookie": set(STATE, pack({ state, to: local(body.callbackURL) }), 600) } });
      }
      const kept = unpack(cookie(r, STATE));
      if (!kept || kept.state !== url.searchParams.get("state")) return new Response(null, { status: 302, headers: { location: "/signed-in?error=state_mismatch" } });
      // Set the cookie `plainly-pretend-as` in the browser to sign in as another person.
      const who = /^[\w-]{1,40}$/.exec(cookie(r, AS) ?? "")?.[0] ?? "reader";
      const headers = new Headers({ location: local(kept.to) });
      headers.append("set-cookie", set(SESSION, pack({ sub: `pretend-${who}`, email: `${who}@example.com`, since: Date.now() }), 90 * 86_400));
      headers.append("set-cookie", set(STATE, "", 0));
      return new Response(null, { status: 302, headers });
    },
    async session(r) {
      const s = unpack(cookie(r, SESSION));
      return s && typeof s.sub === "string" && /^[\w-]{1,255}$/.test(s.sub) && typeof s.email === "string" && typeof s.since === "number" ? { sub: s.sub, email: s.email, since: s.since, headers: new Headers() } : null;
    },
  };
}
