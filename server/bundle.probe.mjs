// Run by bundle.test.ts in a plain node, next to a copy of api/index.js. No request leaves the process.
const ORIGIN = "https://learnplainly.vercel.app";
const part = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
let account = null;
const outside = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.host === "oauth2.googleapis.com" && !String(init?.body).includes("jwt-bearer")) {
    const now = Math.floor(Date.now() / 1000);
    const claims = { iss: "https://accounts.google.com", aud: "client-id", sub: "111", email: "a@example.com", email_verified: true, iat: now, exp: now + 3600 };
    return Response.json({ access_token: "at", id_token: `${part({ alg: "RS256", kid: "k" })}.${part(claims)}.sig`, token_type: "Bearer", expires_in: 3600 });
  }
  if (url.host === "oauth2.googleapis.com" || url.host === "sts.googleapis.com") return Response.json({ access_token: "token", expires_in: 3600, token_type: "Bearer" });
  if (url.host === "iamcredentials.googleapis.com") return Response.json({ accessToken: "token", expireTime: new Date(Date.now() + 3_600_000).toISOString() });
  if (url.host !== "firestore.googleapis.com") throw new Error(`Unexpected request to ${url.host}`);
  if (url.pathname.endsWith(":commit")) {
    account = JSON.parse(init.body).writes[0].update.fields;
    return Response.json({});
  }
  return account ? Response.json({ fields: account, updateTime: "2026-01-01T00:00:00Z" }) : new Response("{}", { status: 404 });
};
globalThis.fetch = outside;
// The token library asks for this one first.
globalThis.window = { fetch: outside };
console.log = console.error = () => {};

const { default: server } = await import("./api/index.js");
const jar = new Map();
const results = [];
async function send(method, path, body, read) {
  const headers = { "x-vercel-oidc-token": "identity", ...(method === "POST" ? { origin: ORIGIN, "content-type": "application/json" } : {}), ...(jar.size ? { cookie: [...jar].map((c) => c.join("=")).join("; ") } : {}) };
  const answer = await server.fetch(new Request(ORIGIN + path, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) }));
  for (const c of answer.headers.getSetCookie()) {
    const [name, ...value] = c.split(";")[0].split("=");
    if (/Max-Age=0/i.test(c)) jar.delete(name);
    else jar.set(name, value.join("="));
  }
  const text = await answer.text();
  results.push([answer.status, read ? read(answer, text) : text]);
}
const url = (_, text) => { try { return JSON.parse(text).url ?? text; } catch { return text; } };
await send("POST", "/api/auth/sign-in/social", { provider: "google", callbackURL: "/signed-in" }, url);
await send("GET", "/api/progress");
const state = URL.canParse(results[0][1]) ? new URL(results[0][1]).searchParams.get("state") : "none";
await send("GET", `/api/auth/callback/google?code=c&state=${encodeURIComponent(state)}`, null, (a) => a.headers.get("location"));
await send("GET", "/api/progress");
process.stdout.write(`${JSON.stringify(results)}\n`);
