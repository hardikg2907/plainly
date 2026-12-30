import { gunzipSync, gzipSync } from "node:zlib";
import { IdentityPoolClient, JWT } from "google-auth-library";
import type { Cloud } from "./keys";
import { MOST_TEXT, SLOTS, type Account, type Accounts, type Gone } from "./types";

const SCOPE = "https://www.googleapis.com/auth/datastore";

/**
 * Gets an access token for Firestore, and keeps it until it is nearly over.
 * With a workload identity, the host puts a short-lived identity token on each request, and Google Cloud exchanges it.
 */
export function googleToken(cloud: Cloud, fetch?: typeof globalThis.fetch): (identity: string | null) => Promise<string> {
  const transporterOptions = fetch ? { fetchImplementation: fetch } : {};
  let latest: string | null = null;
  const client = "key" in cloud
    ? new JWT({ email: cloud.email, key: cloud.key, scopes: [SCOPE], transporterOptions })
    : new IdentityPoolClient({
      type: "external_account",
      audience: `//iam.googleapis.com/${cloud.provider.replace(/^(https:)?\/\/iam\.googleapis\.com\//, "")}`,
      subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
      token_url: "https://sts.googleapis.com/v1/token",
      service_account_impersonation_url: `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${cloud.account}:generateAccessToken`,
      subject_token_supplier: {
        getSubjectToken: async () => {
          if (!latest) throw new Error("No identity token from the host.");
          return latest;
        },
      },
      scopes: [SCOPE],
      transporterOptions,
    });
  return async (identity) => {
    latest = identity ?? latest;
    const { token } = await client.getAccessToken();
    if (!token) throw new Error("No access token.");
    return token;
  };
}

type Value = { stringValue: string } | { integerValue: string } | { bytesValue: string } | { mapValue: { fields: Fields } };
type Fields = Record<string, Value>;
const str = (stringValue: string): Value => ({ stringValue });
const num = (n: number): Value => ({ integerValue: String(n) });
const text = (v: Value | undefined) => (v && "stringValue" in v ? v.stringValue : "");
const int = (v: Value | undefined) => (v && "integerValue" in v ? Number(v.integerValue) : 0);

const writes = (w: Account["writes"]): Value => ({ mapValue: { fields: { day: str(w.day), n: num(w.n) } } });
function counter(v: Value | undefined): Account["writes"] {
  const fields = v && "mapValue" in v ? v.mapValue.fields : {};
  return { day: text(fields.day), n: int(fields.n) };
}
const encodeGone = (g: Gone): Fields => ({ validFrom: num(g.validFrom), deleted: str(g.deleted), writes: writes(g.writes) });
const encode = (a: Account): Fields => ({
  tag: str(a.tag), version: num(a.version), validFrom: num(a.validFrom), made: str(a.made), seen: str(a.seen), wrote: num(a.wrote),
  writes: writes(a.writes),
  progress: { bytesValue: gzipSync(JSON.stringify(a.progress)).toString("base64") },
  ...(a.turn === undefined ? {} : { turn: num(a.turn) }),
});
function decode(f: Fields): Account {
  if (!f.progress || !("bytesValue" in f.progress)) throw new Error("An account without progress.");
  return {
    tag: text(f.tag), version: int(f.version), validFrom: int(f.validFrom), made: text(f.made), seen: text(f.seen), wrote: int(f.wrote),
    writes: counter(f.writes),
    // A little over the limit of a write. Nothing larger is unpacked.
    progress: JSON.parse(gunzipSync(Buffer.from(f.progress.bytesValue, "base64"), { maxOutputLength: MOST_TEXT + 500_000 }).toString()) as Account["progress"],
    ...(f.turn ? { turn: int(f.turn) } : {}),
  };
}

export interface Store {
  project: string;
  token: () => Promise<string>;
  /** The emulator, in tests. */
  host?: string;
  fetch?: typeof globalThis.fetch;
}

/** Accounts in Firestore over its REST interface: `accounts/{sub}` and `accounts/{sub}/copies/{0,1,2}`. */
export function firestoreAccounts({ project, token, host, fetch = globalThis.fetch }: Store): Accounts {
  const root = `projects/${project}/databases/(default)/documents`;
  const base = `${host ? `http://${host}` : "https://firestore.googleapis.com"}/v1/`;
  const name = (sub: string) => `${root}/accounts/${sub}`;
  const call = async (path: string, body?: unknown) => fetch(base + path, {
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
    headers: { authorization: `Bearer ${await token()}`, "content-type": "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  // Only the status goes into the error, because a body from Firestore can repeat what was sent.
  const fail = (what: string, status: number) => Object.assign(new Error(`Firestore ${what} failed with ${status}.`), { name: `Firestore${status}` });
  const reason = async (r: Response) => [(await r.json().catch(() => null)) as { error?: { status?: string } } | { error?: { status?: string } }[] | null].flat()[0]?.error?.status ?? "";
  const copies = (sub: string) => SLOTS.map((slot) => `${name(sub)}/copies/${slot}`);
  const erase = (sub: string) => copies(sub).map((path) => ({ delete: path }));
  /** All of it or nothing. False when a condition did not hold. */
  async function commit(list: unknown[], exists: boolean) {
    const r = await call(`${root}:commit`, { writes: list });
    if (r.ok) return true;
    const why = await reason(r);
    // For a new account, "not found" can only mean that the database is missing.
    if (["FAILED_PRECONDITION", "ALREADY_EXISTS", "ABORTED"].includes(why) || (why === "NOT_FOUND" && exists)) return false;
    throw fail("write", r.status);
  }
  return {
    async read(sub) {
      const r = await call(name(sub));
      if (r.status === 404) return null;
      if (!r.ok) throw fail("read", r.status);
      const { fields, updateTime: mark } = (await r.json()) as { fields: Fields; updateTime: string };
      return fields.deleted ? { account: null, gone: { validFrom: int(fields.validFrom), deleted: text(fields.deleted), writes: counter(fields.writes) }, mark } : { account: decode(fields), mark };
    },
    async write(sub, account, mark, copy) {
      const list: unknown[] = [{ update: { name: name(sub), fields: encode(account) }, currentDocument: mark === null ? { exists: false } : { updateTime: mark } }];
      if (copy === "drop") list.push(...erase(sub));
      else if (copy) list.push({ update: { name: copies(sub)[copy.slot], fields: encode(copy.account) } });
      return commit(list, mark !== null);
    },
    forget: (sub, gone, mark) => commit([{ update: { name: name(sub), fields: encodeGone(gone) }, currentDocument: { updateTime: mark } }, ...erase(sub)], true),
    remove: (sub, mark) => commit([{ delete: name(sub), currentDocument: { updateTime: mark } }, ...erase(sub)], true),
    async unused(seen, deleted, most) {
      // Only an account has `seen`, and only what stays of a deleted one has `deleted`.
      const older = async (field: string, day: string) => {
        const r = await call(`${root}:runQuery`, {
          structuredQuery: {
            from: [{ collectionId: "accounts" }],
            where: { fieldFilter: { field: { fieldPath: field }, op: "LESS_THAN", value: str(day) } },
            select: { fields: [{ fieldPath: "__name__" }] },
            limit: most,
          },
        });
        if (!r.ok) throw fail("query", r.status);
        return ((await r.json()) as { document?: { name: string; updateTime: string } }[]).flatMap(({ document: d }) => (d ? [{ sub: d.name.split("/").at(-1)!, mark: d.updateTime }] : []));
      };
      return [...await older("deleted", deleted), ...await older("seen", seen)].slice(0, most);
    },
  };
}
