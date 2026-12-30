import { saveFailed } from "@/lib/store";
import { notify } from "@/lib/notice";
import { contents } from "@/progress/backup";
import { forgetSeen } from "@/progress/seen";
import { forgetShown } from "@/streak/shown";
import { mergeProgress, since } from "./merge-progress";
import { clean, empty, gapParts, type Progress } from "./progress-data";
import * as record from "./record";
import { read, remove, view, write } from "./record";
import { type Account, changed, CLEAR, current, release } from "./state";
import { type Answer, ask, askedToWait, clockNow, correct, end, flush, follow, isOther, locked, missing, quietly, replaceForAll, sleep, start, take } from "./sync";

export { flush };
export type Counts = ReturnType<typeof contents>;
export type Arrival =
  /** `moved`: the progress of this browser went into the account. */
  | { kind: "done"; moved: boolean }
  | { kind: "ask"; here: Counts; there: Counts; add(): Promise<void>; useAccount(): Promise<void> }
  /** The progress here belongs to another account. `unsent`: some of it is perhaps only here. */
  | { kind: "other"; unsent: boolean; useAccount(): Promise<void> }
  | { kind: "failed" };

const ACCOUNT = "plainly.account", OWNER = "plainly.owner", RECORD = "plainly.record", GUEST = "plainly.guest";
/** A session can be there while the browser has no account yet. */
const ARRIVING = "plainly.arriving";
const FAILED = "The sign-in did not work. Nothing changed. Try again.";
const UNREACHED = "Your account can’t be reached now. Nothing changed. Try again.";
const BLOCKED = "Your browser does not let this site save anything, so you can’t sign in here. Allow this site to save data, and try again.";

function canSave() {
  const works = write("plainly.try", "1");
  remove("plainly.try");
  return works;
}
const post = (path: string, body?: unknown, method = "POST") => fetch(path, {
  method, credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(20_000), ...(method === "POST" ? { body: JSON.stringify(body ?? {}), headers: { "content-type": "application/json" } } : {}),
});

/** Asks for Google's address and goes there. It throws a text for the page. */
export async function signIn(to: string): Promise<void> {
  if (!canSave()) throw new Error(BLOCKED);
  const back = `/signed-in?to=${encodeURIComponent(to)}`;
  let target: URL;
  try {
    const res = await post("/api/auth/sign-in/social", { provider: "google", callbackURL: back, errorCallbackURL: back });
    const { url } = await res.json() as { url?: unknown };
    if (!res.ok || typeof url !== "string") throw new Error();
    target = new URL(url, location.origin);
    if (target.origin !== "https://accounts.google.com" && target.origin !== location.origin) throw new Error();
  } catch {
    throw new Error(navigator.onLine ? FAILED : "You are offline. Nothing changed. Try again when you are online.");
  }
  // The next session can belong to another person, so nothing of this one may go there.
  if (current()) end();
  location.assign(target);
}

/** Nothing that a reader did. A chosen plan alone is no reason for a question. */
const isBare = (p: Progress) => !since({ ...p, times: Object.fromEntries(Object.entries(p.times).filter(([k]) => k !== "plan")), planDays: empty().planDays, plans: [], cleared: null, undone: [] }, 0);

const hasEntry = (p: Progress, key: string) => {
  const [kind, id = "", a = "", b] = key.split(".");
  return kind === "draft" ? id in p.drafts
    : kind === "link" ? id in p.links
      : kind === "work" ? key.slice(5) in p.work
      : kind === "project" ? p.projects[id]?.includes(Number(a)) ?? false
        : kind === "kept" ? p.kept[key.slice(5, key.lastIndexOf("."))]?.some((k) => k.at === Number(key.slice(key.lastIndexOf(".") + 1))) ?? false
          : kind === "gaps" && b ? key in gapParts(`gaps.${id}.${a}`, p.gaps[id]?.[a]) : true;
};
const onlyPresent = (p: Progress): Progress => ({ ...p, times: Object.fromEntries(Object.entries(p.times).filter(([k]) => hasEntry(p, k))) });
/** Progress of nobody, for this account. What was deleted here says nothing about the account, and the account's own "Start over" says nothing about this. */
const asGuest = (p: Progress, there: Progress): Progress => ({ ...onlyPresent(p), cleared: there.cleared, undone: there.undone });
/** Progress of this account. After the session ended, "Start over" spoke only of this browser, so it does not go to the account. */
function asOwn(p: Progress, there: Progress, known: Account | null): Progress {
  const at = p.cleared?.at ?? 0;
  return at <= (there.cleared?.at ?? 0) || (known && at <= (known.ended ?? Infinity)) ? p : { ...onlyPresent(p), cleared: null };
}

/** A new record, and then the answer goes into the store as every other one. */
function open(answer: Answer, sent: Progress | null) {
  const { tag, email } = answer;
  const saved = write(OWNER, tag) && write(ACCOUNT, { tag, email, version: 0, synced: 0, base: {}, clock: clockNow(), undone: [] } satisfies Account);
  if (!saved) { remove(ACCOUNT); throw new Error(BLOCKED); }
  remove(ARRIVING);
  take(answer, sent);
  changed();
  start();
}
/** The browser shows only the account from here on. */
function enter(answer: Answer) {
  replaceForAll(empty());
  record.follow(empty());
  forgetSeen();
  forgetShown();
  open(answer, null);
}
/** Sends everything as `form` gives it, and puts the answer here. Nothing changes here before the answer. */
async function moveIn(form: (p: Progress) => Progress, base: Record<string, number>, tag: string) {
  const mine = form(view()), changes = since(mine, 0);
  const send = () => ask(0, changes ? { tag, changes, base } : undefined);
  let answer = await send();
  // A press right after a write is only early. The reader does not have to know.
  const wait = answer ? 0 : askedToWait();
  if (wait) { await sleep(wait); answer = await send(); }
  if (!answer || answer.tag !== tag) return false;
  if (record.isFollowing()) {
    // Another tab can have changed something since.
    record.compareNow();
    const now = view(), p = form(now);
    if (JSON.stringify(p) !== JSON.stringify(now)) replaceForAll(p);
  } else {
    // What the reader did since then gets its time now.
    record.follow(mine);
    record.compareNow();
  }
  open(answer, changes);
  return true;
}

async function arrival(): Promise<Arrival> {
  // Before the request, so a tab that closes at any moment from now still leaves the way to sign out.
  write(ARRIVING, "1");
  changed();
  const found = canSave() ? await ask(0) : null, there = found && clean(found.progress ?? empty());
  if (!found || !there) return { kind: "failed" };
  // The page changed since "Start over", so nobody can undo it now.
  release();
  const { tag } = found, owner = read(OWNER);
  if (owner !== null) {
    follow();
    record.compareNow();
    correct(view());
  }
  const p = view(), old = current();
  const must = async (work: Promise<boolean>) => { if (!(await work)) throw new Error(UNREACHED); };
  const useAccount = async (aside: boolean) => {
    const answer = await ask(0);
    if (!answer || answer.tag !== tag) throw new Error(UNREACHED);
    if (aside) {
      const now = view(), before = clean(JSON.parse(read(GUEST) ?? "null"));
      if (!write(GUEST, before ? mergeProgress(before, now) : now)) throw new Error(BLOCKED);
    }
    enter(answer);
  };

  if (owner === tag) {
    const known = old?.tag === tag ? old : null;
    const moved = known === null ? !isBare(p) : missing(p, known) !== null;
    return await moveIn((x) => asOwn(x, there, known), known?.base ?? {}, tag) ? { kind: "done", moved } : { kind: "failed" };
  }
  if (isBare(p)) { enter(found); return { kind: "done", moved: false }; }
  if (owner !== null) return { kind: "other", unsent: !old || old.tag !== owner || old.ended !== undefined || missing(p, old) !== null, useAccount: () => locked(() => useAccount(false)) };
  if (isBare(there)) return await moveIn((x) => asGuest(x, there), {}, tag) ? { kind: "done", moved: true } : { kind: "failed" };
  return {
    kind: "ask", here: contents(p), there: contents(there),
    add: () => locked(() => must(moveIn((x) => asGuest(x, there), {}, tag))),
    useAccount: () => locked(() => useAccount(true)),
  };
}
let arriving: Promise<Arrival> | null = null;
/** For the page after Google. A second call at the same time gets the same answer. */
export const arrive = (): Promise<Arrival> => arriving ??= locked(arrival).catch((): Arrival => ({ kind: "failed" })).finally(() => { arriving = null; });

/** Some work is not in the account yet. */
export function pending(): boolean {
  const a = current();
  return a !== null && missing(view(), a) !== null;
}

/** Under the lock, so that no request of a sync makes the account again or answers later. */
const leaving = <T,>(path: string, method: string, texts: { ended: string | null; unsure?: string }, done: () => T) => locked(async (): Promise<T | null> => {
  let status = 0, other = false;
  const online = navigator.onLine;
  try {
    const res = await post(path, undefined, method);
    status = res.status;
    other = await isOther(res);
  } catch {
    // Still 0.
  }
  if (status === 410) { gone(); return null; }
  if ((status === 401 || other) && texts.ended) { end(); throw new Error(texts.ended); }
  // Without the server, the cookie would still be here.
  if (status < 200 || (status >= 300 && status !== 401)) throw new Error(texts.unsure && online && (status === 0 || status >= 500) ? texts.unsure : UNREACHED);
  remove(ARRIVING);
  const result = done();
  changed();
  return result;
});
function aside(): Progress | null {
  try {
    return clean(JSON.parse(read(GUEST) ?? "null"));
  } catch {
    // It can't be read, so there is nothing to bring back.
    return null;
  }
}
/** Takes this person's progress out of the browser. What was put aside comes back. */
function clear() {
  const guest = aside();
  record.unfollow();
  remove(ACCOUNT, OWNER, RECORD, CLEAR);
  release();
  // First, so that no text of this person stays where one of the other does not fit.
  replaceForAll(empty());
  if (guest) replaceForAll(guest);
  forgetSeen();
  forgetShown();
  if (!guest) remove("plainly.v1");
  else if (!saveFailed && !record.textFailed) remove(GUEST);
  if (guest) quietly(empty(), guest);
}
/** The progress stays, and belongs to nobody, so it can go into a new account. What was put aside comes back to it. */
function disown() {
  const guest = aside(), now = view(), all = guest && mergeProgress(guest, now);
  record.unfollow();
  remove(ACCOUNT, OWNER, RECORD, CLEAR);
  release();
  if (!all) return;
  quietly(now, all);
  replaceForAll(all);
  if (!saveFailed && !record.textFailed) remove(GUEST);
}
/** The account was deleted, perhaps on another device. */
export function gone() {
  if (!current()) return;
  remove(ARRIVING);
  disown();
  changed();
  notify("Your account was deleted. Your progress is still in this browser.", undefined, true);
}
/** The progress stays, and still knows its owner. */
function copy() {
  record.unfollow();
  remove(ACCOUNT);
}
/** True when the progress is gone. Work that came in the meantime is only here, so then everything stays. */
function forget() {
  const a = current();
  record.compareNow();
  if (a && (a.ended || missing(view(), a))) { copy(); return false; }
  clear();
  return true;
}

/**
 * With `keep`, the progress stays and still knows its owner. With `lose`, it goes, also when some of it is only here.
 * True when the progress is gone. Throws when the server can't be reached, and then nothing changed.
 */
export const signOut = (keep: boolean, lose = false) => leaving("/api/auth/sign-out", "POST", { ended: null }, () => {
  if (keep) { record.compareNow(); copy(); return false; }
  if (!lose) return forget();
  clear();
  return true;
});
/** True when the progress is gone. What is not in the account yet stays in this browser. Null when the account does not exist any more. */
export async function signOutEverywhere(): Promise<boolean | null> {
  // Taken before anything waits, so that another tab's sign-in can't change whose devices these are.
  const tag = current()?.tag ?? "";
  await flush();
  return leaving(`/api/sign-out-everywhere?tag=${encodeURIComponent(tag)}`, "POST", {
    ended: "You are signed out in this browser. We don’t know if your other devices are signed out too. Sign in again and repeat it to be sure.",
    unsure: "No answer came, so we don’t know if it worked. Try again. A second try is safe.",
  }, forget);
}
/** Ends a sign-in that the reader did not finish. Nothing else in this browser changes. */
export const cancelSignIn = () => leaving("/api/auth/sign-out", "POST", { ended: null }, () => {});
export const deleteAccount = (keep: boolean) => leaving(`/api/account?tag=${encodeURIComponent(current()?.tag ?? "")}`, "DELETE", {
  ended: "You are signed out, so nothing was deleted now. Sign in again to delete your account.",
  unsure: "No answer came, so we don’t know if your account is deleted. Try again. A second try is safe.",
}, () => { if (keep) disown(); else clear(); });
