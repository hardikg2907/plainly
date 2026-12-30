export type Env = Record<string, string | undefined>;
/** How the server proves who it is to Google Cloud. */
export type Cloud = { provider: string; account: string } | { email: string; key: string };
export interface Keys {
  clientId: string;
  clientSecret: string;
  secret: string;
  project: string;
  cloud: Cloud;
  origin: string;
  emulator?: string;
  cron: string;
}
export type Login = { kind: "off" } | { kind: "pretend"; contact: string } | { kind: "on"; keys: Keys; contact: string };

const NEEDED = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "BETTER_AUTH_SECRET", "GCP_PROJECT_ID"] as const;
const CLOUD = ["GCP_WORKLOAD_PROVIDER", "GCP_SERVICE_ACCOUNT", "GCP_KEY"] as const;

function cloud(env: Env): Cloud {
  if (env.GCP_WORKLOAD_PROVIDER) return { provider: env.GCP_WORKLOAD_PROVIDER, account: env.GCP_SERVICE_ACCOUNT! };
  type Key = { client_email?: unknown; private_key?: unknown };
  let key: Key | undefined;
  try {
    key = (JSON.parse(env.GCP_KEY!) ?? undefined) as Key | undefined;
  } catch {
    // The parser quotes the text in its message, and the text is a secret.
  }
  if (typeof key?.client_email !== "string" || typeof key.private_key !== "string") throw new Error("GCP_KEY is not the JSON of a service account key.");
  return { email: key.client_email, key: key.private_key };
}

function origin(text: string): string {
  const url = URL.canParse(text) ? new URL(text) : null;
  if (!url || url.pathname !== "/" || url.search || url.hash || !(url.protocol === "https:" || url.hostname === "localhost")) throw new Error("LOGIN_ORIGIN must be an https address without a path.");
  return url.origin;
}

/** Says whether there is a login, and stops with the names of what is missing. No message holds a value. */
export function readKeys(env: Env, site: string): Login {
  if (env.PLAINLY_LOGIN === "pretend") {
    if (env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview") throw new Error("PLAINLY_LOGIN=pretend is for your own computer. Remove it from Vercel.");
    return { kind: "pretend", contact: env.VITE_CONTACT || "contact@example.com" };
  }
  // Google does not know the address of a preview, so it can't return there.
  if (env.VERCEL_ENV === "preview" && !env.LOGIN_ORIGIN) return { kind: "off" };
  if (![...NEEDED, ...CLOUD].some((name) => env[name])) return { kind: "off" };
  const missing: string[] = NEEDED.filter((name) => !env[name]);
  if (!env.GCP_KEY) {
    if (!env.GCP_WORKLOAD_PROVIDER && !env.GCP_SERVICE_ACCOUNT) missing.push("GCP_KEY, or GCP_WORKLOAD_PROVIDER with GCP_SERVICE_ACCOUNT");
    else missing.push(...CLOUD.slice(0, 2).filter((name) => !env[name]));
  }
  // The privacy page names the contact, and promises that the clean-up deletes unused accounts.
  missing.push(...["VITE_CONTACT", "CRON_SECRET"].filter((name) => !env[name]));
  if (missing.length) throw new Error(`The login has some of its keys but not all. Missing: ${missing.join("; ")}.`);
  if (env.BETTER_AUTH_SECRET!.length < 32) throw new Error("BETTER_AUTH_SECRET must have at least 32 characters.");
  return {
    kind: "on",
    contact: env.VITE_CONTACT!,
    keys: {
      clientId: env.GOOGLE_CLIENT_ID!,
      clientSecret: env.GOOGLE_CLIENT_SECRET!,
      secret: env.BETTER_AUTH_SECRET!,
      project: env.GCP_PROJECT_ID!,
      cloud: cloud(env),
      origin: origin(env.LOGIN_ORIGIN || site),
      cron: env.CRON_SECRET!,
      // The emulator is for tests, and production never uses one.
      ...(env.FIRESTORE_EMULATOR_HOST && env.VERCEL_ENV !== "production" ? { emulator: env.FIRESTORE_EMULATOR_HOST } : {}),
    },
  };
}
