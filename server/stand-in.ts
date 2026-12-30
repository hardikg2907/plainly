// A stand-in for Google, and a browser that keeps cookies. For tests only.
export const ORIGIN = "https://learnplainly.vercel.app";
export const KEYS = { clientId: "client-id", clientSecret: "invented-secret", secret: "s".repeat(32), origin: ORIGIN };

const part = (x: unknown) => Buffer.from(JSON.stringify(x)).toString("base64url");

/** Replaces only the requests to Google. Who signs in is in `person`. */
export function standIn() {
  const person = { sub: "111", email: "reader@private.example" };
  const fetch = async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    if (!url.startsWith("https://oauth2.googleapis.com/token")) throw new Error(`Unexpected request to ${new URL(url).host}`);
    const now = Math.floor(Date.now() / 1000);
    const claims = { iss: "https://accounts.google.com", aud: KEYS.clientId, sub: person.sub, email: person.email, email_verified: true, iat: now, exp: now + 3600 };
    return Response.json({ access_token: "access-token-private", id_token: `${part({ alg: "RS256", kid: "k" })}.${part(claims)}.sig`, token_type: "Bearer", expires_in: 3600, scope: "openid email" });
  };
  return { person, fetch };
}

export function browser(handle: (r: Request) => Promise<Response>, origin = ORIGIN) {
  const jar = new Map<string, string>();
  async function send(method: string, path: string, { body, headers = {} }: { body?: unknown; headers?: Record<string, string> } = {}) {
    const all = new Headers({
      ...(method === "GET" ? {} : { origin }),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(jar.size ? { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") } : {}),
    });
    for (const [name, value] of Object.entries(headers)) value ? all.set(name, value) : all.delete(name);
    const answer = await handle(new Request(origin + path, { method, headers: all, ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }) }));
    for (const cookie of answer.headers.getSetCookie()) {
      const [name, ...value] = cookie.split(";")[0]!.split("=");
      if (/Max-Age=0/i.test(cookie)) jar.delete(name!);
      else jar.set(name!, value.join("="));
    }
    return answer;
  }
  /** The whole way to Google and back. Returns where the callback leads. */
  async function login() {
    const start = await send("POST", "/api/auth/sign-in/social", { body: { provider: "google", callbackURL: "/signed-in", errorCallbackURL: "/signed-in" } });
    const google = new URL(((await start.json()) as { url: string }).url, origin);
    const back = await send("GET", `/api/auth/callback/google?code=code&state=${encodeURIComponent(google.searchParams.get("state")!)}`);
    return { google, to: back.headers.get("location"), status: back.status, cookies: back.headers.getSetCookie() };
  }
  return { jar, send, login, copy: () => { const other = browser(handle, origin); for (const [k, v] of jar) other.jar.set(k, v); return other; } };
}
