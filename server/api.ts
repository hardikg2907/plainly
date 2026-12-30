import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { gzipSync } from "node:zlib";
import { fewer, mergeProgress } from "../src/account/merge-progress";
import { clean, empty, type Progress } from "../src/account/progress-data";
import { MOST_TEXT, type Account, type Accounts, type Auth, type Copy, type Gone, type Session } from "./types";

const MOST_BODY = 2_000_000, MOST_STORED = 900_000, MOST_WRITES = 2000, BETWEEN_WRITES = 1500, TRIES = 3;
const NEW_LOGIN = 10 * 60_000, UNUSED_YEARS = 3, SEEN_EVERY = 30 * 86_400_000;

const ERRORS = { "signed-out": 401, origin: 403, account: 403, "not-found": 404, old: 409, gone: 410, full: 413, type: 415, data: 422, busy: 429, down: 503 } as const;
const BASE_HEADERS = { "cache-control": "no-store", "x-content-type-options": "nosniff" };

/** An answer that ends a request early. */
class Stop extends Error {
  constructor(readonly code: keyof typeof ERRORS, readonly headers = new Headers()) { super(code); }
}
const busy = (seconds: number) => new Stop("busy", new Headers({ "retry-after": String(seconds) }));
const reply = (status: number, body: unknown, more = new Headers()) => {
  const headers = new Headers(more);
  for (const [name, value] of Object.entries(BASE_HEADERS)) headers.set(name, value);
  if (body !== null) headers.set("content-type", "application/json");
  return new Response(body === null ? null : JSON.stringify(body), { status, headers });
};
export const refuse = (code: keyof typeof ERRORS, headers?: Headers) => reply(ERRORS[code], { error: code }, headers);

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** The same text for the same content, whatever the order of the keys. */
const stable = (x: unknown): string => JSON.stringify(x, (_, v: unknown) => (isObj(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
const counts = (p: Progress) => `lessons=${Object.values(p.lessons).filter((l) => l.done).length} answers=${Object.values(p.marks).reduce((n, m) => n + m.length, 0)} days=${p.activeDays.length} drills=${Object.keys(p.drills).length}`;

/**
 * A clock that runs ahead must not win over every later change. Times after now move to just before it and keep their order,
 * because an import counts only the entries that are later than its clear.
 */
function notLater(p: Progress, now: number): Progress {
  const times = [...Object.values(p.times), ...Object.values(p.marks).flat().map((m) => m.at), ...Object.values(p.rounds).flatMap((r) => r.days.map((d) => d.at)), p.cleared?.at, p.cleared?.to, p.cleared?.texts, ...p.undone];
  const moved = new Map([...new Set(times.filter((t): t is number => t !== undefined && t > now))].sort((a, b) => b - a).map((t, i) => [t, now - i]));
  if (!moved.size) return p;
  const fix = (t: number) => moved.get(t) ?? t;
  const dated = <T extends { at?: number }>(x: T): T => (x.at === undefined ? x : { ...x, at: fix(x.at) });
  const each = <T, U>(from: Record<string, T>, change: (x: T) => U) => Object.fromEntries(Object.entries(from).map(([k, v]) => [k, change(v)]));
  const { cleared, undone } = p;
  return {
    ...p,
    times: each(p.times, fix),
    marks: each(p.marks, (list) => list.map(dated)),
    rounds: each(p.rounds, (round) => ({ ...round, days: round.days.map(dated) })),
    cleared: cleared && { ...cleared, at: fix(cleared.at), ...(cleared.to ? { to: fix(cleared.to) } : {}), ...(cleared.texts ? { texts: fix(cleared.texts) } : {}) },
    undone: undone.map(fix),
  };
}

/** The body as text, or null when it is too large. It counts what it reads. */
async function body(r: Request): Promise<string | null> {
  if (Number(r.headers.get("content-length")) > MOST_BODY) return null;
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = r.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.byteLength) > MOST_BODY) {
      await reader.cancel();
      return null;
    }
    parts.push(value);
  }
  return Buffer.concat(parts).toString("utf8");
}
async function json(r: Request): Promise<Record<string, unknown>> {
  if (r.headers.get("content-type")?.split(";")[0]!.trim().toLowerCase() !== "application/json") throw new Stop("type");
  const text = await body(r);
  if (text === null) throw new Stop("full");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Stop("data");
  }
  if (!isObj(value)) throw new Stop("data");
  return value;
}

/** `tag` names the account that the browser believes it is in. The changes are read only after the write limits. */
interface Sent { tag?: string; v: number; changes: unknown; base: Record<string, number> }
function sent(x: Record<string, unknown>): Sent {
  if (typeof x.v !== "number" || !Number.isInteger(x.v) || x.v < 0 || (x.tag !== undefined && typeof x.tag !== "string")) throw new Stop("data");
  const base = Object.fromEntries(Object.entries(isObj(x.base) ? x.base : {}).filter((e): e is [string, number] => typeof e[1] === "number"));
  return { tag: x.tag as string | undefined, v: x.v, changes: x.changes ?? null, base };
}
function read(x: unknown, now: number): Progress {
  const changes = clean(x);
  if (!changes) throw new Stop("data");
  return notLater(changes, now);
}

/** The stored progress as this code reads it. A newer form must not be rewritten by older code. */
function known(stored: Progress): Progress {
  if ((stored.v as number) > 1) throw new Stop("old");
  const p = clean(stored);
  if (!p) throw new Error("The stored progress can't be read.");
  return p;
}
/** Top-level fields that this code does not know, so that a step back to older code keeps them. */
const others = (stored: Progress) => {
  const fields = Object.keys(empty());
  return Object.fromEntries(Object.entries(stored).filter(([k]) => !fields.includes(k)));
};

export interface Options {
  auth: Auth;
  accounts: Accounts;
  origin: string;
  now?: () => number;
  /** The secret of the daily clean-up. Without it, that address does not exist. */
  cron?: string;
}

export const createApi = ({ auth, accounts, origin, now = Date.now, cron }: Options) => {
  async function signedIn(r: Request) {
    const s = await auth.session(r);
    if (!s) throw new Stop("signed-out");
    return s;
  }
  const ended = () => new Stop("signed-out", auth.signOut());
  /** Not the same as an ended session: a browser then knows that its progress is nowhere else. */
  const deleted = () => new Stop("gone", auth.signOut());
  const recent = (s: Session) => now() - s.since < NEW_LOGIN;
  const current = (s: Session, account: Account) => s.since >= account.validFrom;
  /** May this session act where there is no account: a new login, and after the deletion if there was one. */
  const fresh = (s: Session, gone?: Gone) => recent(s) && (!gone || s.since >= gone.validFrom);
  const writesToday = (writes: Account["writes"], time: number) => (writes.day === dayOf(time) ? writes.n : 0);
  const tomorrow = (time: number) => busy(Math.ceil((Date.parse(dayOf(time)) + 86_400_000 - time) / 1000));

  /** The account of this session. It is made only just after a login, so that a deleted account stays deleted. */
  async function open(s: Session, tag?: string) {
    let made = false;
    for (let i = 0; i < TRIES; i++) {
      const found = await accounts.read(s.sub);
      if (found?.account) {
        if (!current(s, found.account)) throw ended();
        // Another tab can have signed in as someone else, and this work is not theirs.
        if (tag !== undefined && tag !== found.account.tag) throw new Stop("account");
        return { account: found.account, mark: found.mark, made };
      }
      if (!fresh(s, found?.gone)) throw deleted();
      // The browser names an account, and this login has none, so none is made for it.
      if (tag !== undefined) throw new Stop("account");
      const today = dayOf(now());
      // Older sessions stay out, so one from before a deletion can't bring deleted work back.
      // The count of the day also goes on in a new account.
      made = await accounts.write(s.sub, { tag: randomUUID(), version: 1, progress: empty(), validFrom: s.since, made: today, seen: today, writes: found?.gone.writes ?? { day: "", n: 0 }, wrote: 0 }, found?.mark ?? null);
    }
    throw busy(2);
  }
  /** A visit without a change keeps the account in use. */
  async function visited(sub: string, account: Account, mark: string) {
    if (now() - Date.parse(account.seen) > SEEN_EVERY) await accounts.write(sub, { ...account, seen: dayOf(now()) }, mark);
  }
  const state = (s: Session, account: Account, progress: boolean) =>
    reply(200, { tag: account.tag, email: s.email, version: account.version, now: now(), ...(progress ? { progress: account.progress } : {}) }, s.headers);

  async function get(r: Request) {
    const s = await signedIn(r), { account, mark } = await open(s);
    known(account.progress);
    await visited(s.sub, account, mark);
    return state(s, account, new URL(r.url).searchParams.get("v") !== String(account.version));
  }

  async function save(r: Request) {
    const s = await signedIn(r), { tag, v, changes: raw, base } = sent(await json(r));
    // Only the request that makes the account can't know its tag yet.
    let made = false, changes: Progress | null = null;
    for (let i = 0; i < TRIES; i++) {
      const found = await open(s, tag), { account, mark } = found;
      made ||= found.made;
      if (tag === undefined && !made) throw new Stop("data");
      const time = now(), today = dayOf(time), n = writesToday(account.writes, time);
      // The limits count the writes, and a request without changes writes nothing.
      if (raw !== null) {
        // Only the first try: a second request that arrived at the same time has to get its turn.
        if (i === 0 && time - account.wrote < BETWEEN_WRITES) throw busy(2);
        if (n >= MOST_WRITES) throw tomorrow(time);
      }
      const old = known(account.progress);
      const merged = raw === null ? old : mergeProgress(old, (changes ??= read(raw, time)), base);
      if (stable(merged) === stable(old)) {
        await visited(s.sub, account, mark);
        return state(s, account, account.version !== v);
      }
      // The reader took back an import, so what came with it has to go.
      const undo = old.cleared !== null && merged.undone.includes(old.cleared.at);
      if (!undo && fewer(old, merged)) {
        console.warn(`refused a write that loses work: before ${counts(old)}, after ${counts(merged)}`);
        throw new Stop("data");
      }
      const next: Account = { ...account, version: account.version + 1, progress: { ...others(account.progress), ...merged }, seen: today, writes: { day: today, n: n + 1 }, wrote: time };
      const text = JSON.stringify(next.progress), size = Buffer.byteLength(text);
      // A short text is always under the packed limit.
      if (size > MOST_TEXT || (size > MOST_STORED && gzipSync(text).length > MOST_STORED)) throw new Stop("full");
      let copy: Copy | undefined;
      if ((merged.cleared?.at ?? 0) > (old.cleared?.at ?? 0)) copy = "drop";
      else if (n === 0 && account.version > 1) {
        next.turn = ((account.turn ?? -1) + 1) % 3;
        copy = { slot: next.turn, account };
      }
      if (await accounts.write(s.sub, next, mark, copy)) return state(s, next, account.version !== v || stable(merged.kept) !== stable(old.kept));
    }
    throw busy(2);
  }

  /** The tag in the address, so that a tab can't act on the account that another tab signed in to. */
  const named = (r: Request) => new URL(r.url).searchParams.get("tag") ?? undefined;

  async function signOutEverywhere(r: Request) {
    const s = await signedIn(r);
    for (let i = 0; i < TRIES; i++) {
      const { account, mark } = await open(s, named(r));
      if (await accounts.write(s.sub, { ...account, validFrom: now() }, mark)) return reply(204, null, auth.signOut());
    }
    throw busy(2);
  }

  async function remove(r: Request) {
    const s = await signedIn(r), tag = named(r);
    for (let i = 0; i < TRIES; i++) {
      const found = await accounts.read(s.sub);
      if (found?.account && !current(s, found.account)) throw ended();
      // It is deleted already, perhaps by a request whose answer was lost.
      if (!found?.account && !fresh(s, found?.gone)) return reply(204, null, auth.signOut());
      if (tag !== undefined && tag !== found?.account?.tag) throw new Stop("account");
      if (!found?.account) return reply(204, null, auth.signOut());
      const time = now(), today = dayOf(time), n = writesToday(found.account.writes, time);
      if (n >= MOST_WRITES) throw tomorrow(time);
      if (await accounts.forget(s.sub, { validFrom: time, deleted: today, writes: { day: today, n: n + 1 } }, found.mark)) return reply(204, null, auth.signOut());
    }
    throw busy(2);
  }

  async function cleanUp(r: Request) {
    const hash = (text: string) => createHash("sha256").update(text).digest();
    if (!cron || !timingSafeEqual(hash(r.headers.get("authorization") ?? ""), hash(`Bearer ${cron}`))) throw new Stop("not-found");
    // The day of the last visit can be this much too old.
    const before = new Date(now() - SEEN_EVERY - 86_400_000);
    before.setUTCFullYear(before.getUTCFullYear() - UNUSED_YEARS);
    // A deletion goes only from the day before the day of ten minutes ago, so no login that is still new can outlive it.
    const found = await accounts.unused(dayOf(before.getTime()), dayOf(now() - NEW_LOGIN), 200);
    let removed = 0;
    // An account that was used since the list was made stays.
    for (const { sub, mark } of found) if (await accounts.remove(sub, mark)) removed++;
    return reply(200, { removed });
  }

  /** Passes a request to the login, with only the fields that the site sends. */
  async function login(r: Request) {
    let send = r;
    if (r.method === "POST") {
      let forward: Record<string, string> = {};
      if (new URL(r.url).pathname.endsWith("/social")) {
        const { callbackURL, errorCallbackURL } = await json(r);
        const or = (x: unknown) => (typeof x === "string" ? x : "/signed-in");
        forward = { provider: "google", callbackURL: or(callbackURL), errorCallbackURL: or(errorCallbackURL) };
      }
      const headers = new Headers(r.headers);
      headers.delete("content-length");
      headers.set("content-type", "application/json");
      send = new Request(r.url, { method: "POST", headers, body: JSON.stringify(forward) });
    }
    const answer = await auth.handle(send);
    // The library's own errors get the same form as ours.
    if (answer.status >= 400) throw new Stop(answer.status === 403 ? "origin" : answer.status === 404 ? "not-found" : answer.status === 429 ? "busy" : answer.status < 500 ? "data" : "down");
    const out = new Response(answer.body, answer);
    for (const [name, value] of Object.entries(BASE_HEADERS)) out.headers.set(name, value);
    return out;
  }

  const routes: Record<string, (r: Request) => Promise<Response>> = {
    "GET /api/progress": get,
    "POST /api/progress": save,
    "POST /api/sign-out-everywhere": signOutEverywhere,
    "DELETE /api/account": remove,
    "GET /api/clean-up": cleanUp,
    "POST /api/auth/sign-in/social": login,
    "GET /api/auth/callback/google": login,
    "POST /api/auth/sign-out": login,
  };

  return async (r: Request): Promise<Response> => {
    const start = performance.now(), wanted = `${r.method} ${new URL(r.url).pathname}`;
    const route = Object.hasOwn(routes, wanted) ? wanted : "other";
    let answer: Response, fault = "";
    try {
      if (route === "other") throw new Stop("not-found");
      if (r.method !== "GET" && r.headers.get("origin") !== origin) throw new Stop("origin");
      answer = await routes[route]!(r);
    } catch (e) {
      if (e instanceof Stop) answer = refuse(e.code, e.headers);
      else {
        // Only the name: a message can repeat what was sent.
        fault = e instanceof Error ? ` ${e.name}` : " unknown";
        answer = refuse("down");
      }
    }
    console.log(`${route} ${answer.status} ${Math.round(performance.now() - start)}ms${fault}`);
    return answer;
  };
};
