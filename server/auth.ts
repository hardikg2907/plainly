import { betterAuth } from "better-auth";
import type { Keys } from "./keys";
import type { Auth } from "./types";

const DAYS_90 = 90 * 86_400;

/** What the library needs of a request. It keeps the address and the browser name in the session, so it gets neither. */
const PASSED = ["content-type", "cookie", "origin", "referer", "sec-fetch-dest", "sec-fetch-mode", "sec-fetch-site"];
function bare(r: Request) {
  const headers = new Headers();
  for (const name of PASSED) {
    const value = r.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  return new Request(r, { headers });
}

export type AuthKeys = Pick<Keys, "clientId" | "clientSecret" | "secret" | "origin">;

/** The login with Google, without a database: the whole session is in an encrypted cookie. */
export function createAuth({ clientId, clientSecret, secret, origin }: AuthKeys): Auth {
  // A new instance for each use, because its memory would keep emails, and would refuse a second account with the same email.
  const make = () => betterAuth({
    baseURL: origin,
    basePath: "/api/auth",
    secret,
    telemetry: { enabled: false },
    // Its messages can hold an email or a token.
    logger: { disabled: true },
    // `throw` gives an unexpected error to api.ts, which logs only its name.
    onAPIError: { errorURL: "/signed-in", throw: true },
    // Written out, so that the address check runs in the tests too.
    advanced: { disableOriginCheck: false, disableCSRFCheck: false, ipAddress: { disableIpTracking: true } },
    // The host limits the requests.
    rateLimit: { enabled: false },
    socialProviders: {
      google: { clientId, clientSecret, prompt: "select_account", disableDefaultScope: true, scope: ["openid", "email"], disableIdTokenSignIn: true, mapProfileToUser: (p) => ({ name: "", image: undefined, google: p.sub }) },
    },
    // Google's id is the key of the account, because the library's own user id is new at each login.
    // The login fills it in, so it needs `input`.
    user: { additionalFields: { google: { type: "string", required: true, input: true } } },
    account: { accountLinking: { enabled: false }, storeAccountCookie: false, storeStateStrategy: "cookie" },
    // A refresh would renew the cookie but not the login, which ends 90 days after the sign-in in any case.
    session: { expiresIn: DAYS_90, cookieCache: { enabled: true, strategy: "jwe", maxAge: DAYS_90, refreshCache: false } },
  });
  const secure = origin.startsWith("https:");
  return {
    handle: (r) => make().handler(bare(r)),
    async session(r) {
      const { headers, response } = await make().api.getSession({ headers: r.headers, returnHeaders: true });
      const sub = response?.user.google;
      if (!response || !sub || !/^[\w-]{1,255}$/.test(sub)) return null;
      const cookies = new Headers();
      for (const cookie of headers.getSetCookie()) cookies.append("set-cookie", cookie);
      return { sub, email: response.user.email, since: new Date(response.session.createdAt).getTime(), headers: cookies };
    },
    signOut() {
      const headers = new Headers();
      for (const name of ["session_token", "session_data"]) headers.append("set-cookie", `${secure ? "__Secure-" : ""}better-auth.${name}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`);
      return headers;
    },
  };
}
