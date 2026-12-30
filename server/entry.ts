import { createApi, refuse } from "./api";
import { createAuth } from "./auth";
import { firestoreAccounts, googleToken } from "./firestore";
import { readKeys } from "./keys";

/** The address of the site. The build of the server writes it in. */
declare const __SITE__: string;

function start() {
  try {
    const login = readKeys(process.env, __SITE__);
    // Kept for the life of the function, so that one token serves many requests.
    return login.kind === "on" ? { keys: login.keys, token: googleToken(login.keys.cloud) } : null;
  } catch (e) {
    // These messages name keys and hold no values.
    console.error(e instanceof Error ? e.message : "The keys can't be read.");
    return null;
  }
}
const on = start();

export default {
  async fetch(request: Request): Promise<Response> {
    if (!on) return refuse("not-found");
    const { keys, token } = on, identity = request.headers.get("x-vercel-oidc-token");
    const accounts = firestoreAccounts({ project: keys.project, token: keys.emulator ? async () => "owner" : () => token(identity), host: keys.emulator });
    return createApi({ auth: createAuth(keys), accounts, origin: keys.origin, cron: keys.cron })(request);
  },
};
