import { dayKey } from "@/lib/dates";
import { latest, mergeProgress, since } from "./merge-progress";
import { clean, type Progress, type Work } from "./progress-data";
import { doneLessons, finished, remembered } from "@/progress/logic";
import { changeSeen } from "@/progress/seen";
import { markShown } from "@/streak/shown";
import * as record from "./record";
import { read, view, write } from "./record";
import { type Account, changed, current, hasAccount, heldUntil, isOld, type Kind, newTurn, say, watch } from "./state";

const QUIET = 5000, MINUTE = 60_000, AGAIN = [10_000, MINUTE, 10 * MINUTE], HOUR = 60 * MINUTE;
/** The server takes one write in 1.5 seconds. */
const GAP = 2000;
/** The browser stops a larger request when the page closes. */
const LAST_WORDS = 60 * 1024;
const TIMEOUT = 20_000;
/** An undo takes seconds. A longer wait means that the clock of this computer was set back. */
const LONGEST_HOLD = 10 * MINUTE;

export interface Answer { tag: string; email: string; version: number; now: number; progress?: unknown }

const isText = (key: string) => /^(draft|work)\./.test(key);
/** Each text with its time, also when it is gone. One from before the account has the time 0. */
function texts(p: Progress | null) {
  const all = new Map<string, string>();
  for (const k of new Set([...Object.keys(p?.times ?? {}).filter(isText), ...Object.keys(p?.drafts ?? {}).map((id) => `draft.${id}`), ...Object.keys(p?.work ?? {}).map((id) => `work.${id}`)])) {
    all.set(k, `${p!.times[k] ?? 0} ${(k.startsWith("draft.") ? p!.drafts[k.slice(6)] : p!.work[k.slice(5)])?.text ?? ""}`);
  }
  return all;
}
/** The time of every change in it. The name of an entry can be longer when others stand next to it, so only its first two parts count. */
function moments(p: Progress) {
  const all = new Map<string, number>(), add = (key: string, t?: number) => { if (t) all.set(`${key} ${t}`, t); };
  for (const [key, t] of Object.entries(p.times)) add(key.split(".", 2).join("."), t);
  for (const [q, list] of Object.entries(p.marks)) for (const m of list) add(`mark.${q}`, m.at);
  for (const [id, { days }] of Object.entries(p.rounds)) for (const d of days) add(`result.${id}`, d.at);
  add("cleared", p.cleared?.at);
  return all;
}
/** Moves times that are later than now to just before now. No two become equal, because the time of an answer is also its name. */
export function inPast(p: Progress, now: number): Progress {
  const used = new Set([...moments(p).values(), p.cleared?.to ?? 0, p.cleared?.texts ?? 0, ...p.undone]), to = new Map<number, number>();
  let free = now;
  for (const t of [...used].filter((t) => t > now).sort((a, b) => b - a)) {
    while (used.has(free)) free--;
    to.set(t, free--);
  }
  const fix = (t: number) => to.get(t) ?? t, dated = <T extends { at?: number }>(x: T): T => (x.at ? { ...x, at: fix(x.at) } : x);
  const each = <T,>(from: Record<string, T>, change: (x: T) => T) => Object.fromEntries(Object.entries(from).map(([k, v]) => [k, change(v)]));
  return {
    ...p, times: each(p.times, fix), marks: each(p.marks, (list) => list.map(dated)), cleared: p.cleared && { ...dated(p.cleared), ...(p.cleared.to ? { to: fix(p.cleared.to) } : {}), ...(p.cleared.texts ? { texts: fix(p.cleared.texts) } : {}) },
    rounds: each(p.rounds, (r) => ({ ...r, days: r.days.map(dated) })), undone: p.undone.map(fix),
  };
}

/** After an undo on any device, everything goes again, because the account can have lost it. */
const from = (p: Progress, a: Account) => (p.undone.every((t) => a.undone.includes(t)) ? a.synced : 0);
/** What the account does not have yet. Old days without a time go only together with something else. */
export function missing(p: Progress, a: Account) {
  const time = from(p, a), changes = since(p, time);
  return changes && time && latest(changes) <= time ? null : changes;
}

/** One tab at a time. */
export const locked = <T,>(work: () => Promise<T>) => record.locked("plainly.sync", work);

/** Time that no change of the computer's clock moves. */
const tick = () => performance.now();
export const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
export const heldFor = () => {
  const ms = heldUntil() - Date.now();
  return ms > LONGEST_HOLD ? 0 : Math.max(0, ms);
};

let started = false, timer: ReturnType<typeof setTimeout> | undefined, running: Promise<void> | null = null;
/** Some change is not in the account. `first` and `last` say when the changes began and ended. */
let dirty = false, first = 0, last = 0;
/** The next request does not wait: `urgent` for any reason, `done` for as long as something finished is not in the account. */
let urgent = false, done = false;
let posted = -Infinity, heard = -Infinity;
/** The newest change in a request that is on its way. */
let flying = 0;
let tries = 0, retryAt = 0, failed = false, strict = false;
/** Nothing goes before a change, or before a reload. */
let stuck: "full" | "old" | null = null;

/** How far the clock of the computer moved away from the steady one. It grows at a change by hand and after a sleep. */
const drift = () => Date.now() - tick();
let clockAt = 0;
/** The latest that the server's clock can be. */
let ahead = 0;
/** Without it, an answer could get a time in the future, and the server would give it another one. */
const sure = () => heard > -Infinity && Math.abs(drift() - clockAt) < 1000;

function fail(kind: Kind | null, ms: number, wait = false) {
  failed = true;
  strict = wait;
  retryAt = tick() + ms;
  if (kind) say(kind);
}
const later = () => AGAIN[Math.min(tries++, AGAIN.length - 1)]!;
/** The session ended. The progress and its owner stay. */
export function end() {
  const a = current();
  if (a && !a.ended) write("plainly.account", { ...a, ended: Date.now() + a.clock } satisfies Account);
  changed();
}

/** The session belongs to another account than the one that this browser knows. Nothing was changed there. */
export const isOther = async (res: Response) => res.status === 403 && (await res.json().catch(() => null) as { error?: unknown } | null)?.error === "account";
async function answerTo(res: Response): Promise<Answer | null> {
  const seconds = Number(res.headers.get("retry-after")) || 0;
  if (res.ok) {
    const body = await res.json() as Partial<Answer> | null;
    if (typeof body?.tag === "string" && typeof body.email === "string" && typeof body.version === "number" && typeof body.now === "number") return body as Answer;
    fail("down", later());
  } else if (res.status === 410) await import("./actions").then((a) => a.gone(), end);
  else if (res.status === 401 || await isOther(res)) {
    // Without a session there is no sign-in left to finish.
    if (res.status === 401) try { localStorage.removeItem("plainly.arriving"); } catch { /* Then it was never saved. */ }
    end();
  }
  else if (res.status === 409) say(stuck = "old");
  else if (res.status === 413) say(stuck = "full");
  else if (res.status === 422) fail("down", HOUR, true);
  // A short wait is part of normal work, so the page does not name it.
  else if (res.status === 429 && seconds <= 10) fail(null, (seconds || 2) * 1000, true);
  else {
    const ms = later();
    fail("down", Math.max(ms, seconds * 1000), seconds > 0);
  }
  return null;
}
/** How long the server asked to wait, when it is short enough to wait for. */
export const askedToWait = () => {
  const ms = strict ? retryAt - tick() : 0;
  return ms > 0 && ms <= 10_000 ? ms : 0;
};
/** Asks for news, or sends. Null after a failure, which is then already noted. */
export async function ask(v: number, sent?: { tag: string; changes: Progress; base: Record<string, number> }, leaving = false): Promise<Answer | null> {
  const began = Date.now(), body = sent && JSON.stringify({ v, ...sent });
  let answer: Answer | null;
  try {
    answer = await answerTo(await fetch(`/api/progress${body ? "" : `?v=${v}`}`, {
      ...(body ? { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: leaving && new Blob([body]).size < LAST_WORDS } : {}),
      credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(TIMEOUT),
    }));
  } catch {
    fail(navigator.onLine ? "down" : "offline", later());
    return null;
  }
  if (!answer) return null;
  tries = 0;
  failed = strict = false;
  heard = tick();
  clockAt = drift();
  // The real difference is between the two. The lower one never puts a time into the future. The old value stays when it fits, so that it does not move with each answer.
  const least = answer.now - Date.now();
  ahead = answer.now - began;
  useClock(knowsClock && clock >= least && clock <= ahead ? clock : least);
  return answer;
}
let clock = 0, knowsClock = false;
export const clockNow = () => clock;
function useClock(next: number) {
  knowsClock = true;
  record.setClock(clock = next);
}

/** Another device did this, so the page does not celebrate it. */
export function quietly(now: Progress, next: Progress) {
  const old = doneLessons(now), lessons = doneLessons(next).filter((l) => !old.includes(l)).map((l) => l.id);
  const more = finished(next).n - finished(now).n, known = remembered(next) - remembered(now);
  if (more || known || lessons.length) changeSeen((s) => ({ finished: Math.max(0, s.finished + more), remembered: Math.max(0, s.remembered + known), ...(s.lessons ? { lessons: [...new Set([...s.lessons, ...lessons])] } : {}) }));
  const today = dayKey();
  if (!now.activeDays.includes(today) && next.activeDays.includes(today)) markShown();
}

/** An older clear, or the import of an older file, left the texts of drills and builds where they were, also on the other devices. */
function stays(now: Progress, next: Progress): Progress {
  const known = now.cleared?.at ?? 0, gone = next.cleared?.texts ?? 0;
  if ((next.cleared?.at ?? 0) <= known) return next;
  /** Did a clear that this browser did not know take it away? */
  const went = (time = 0) => gone > known && time <= gone;
  let at = latest(next);
  const work = { ...next.work }, kept = { ...next.kept }, times = { ...next.times };
  const keep = (key: string, { text, on }: Work) => {
    if (work[key.slice(5)]?.text.includes(text) || kept[key]?.some((k) => k.text === text)) return;
    kept[key] = [{ text, at: ++at, ...(on === undefined ? {} : { on }) }, ...(kept[key] ?? [])];
    times[`kept.${key}.${at}`] = at;
  };
  for (const [id, mine] of Object.entries(now.work)) {
    const key = `work.${id}`;
    if (went(now.times[key])) continue;
    if (work[id]) keep(key, mine);
    // Without a time it went with the rest, and with one it was removed on purpose.
    else if (!(key in times)) { work[id] = mine; times[key] = ++at; }
  }
  for (const [key, list] of Object.entries(now.kept)) if (key.startsWith("work.")) for (const k of [...list].reverse()) if (!(`kept.${key}.${k.at}` in times) && !went(k.at)) keep(key, k);
  return { ...next, work, kept, times };
}

/** The last part of a build begins from the answers. With other answers of another device, the page no longer shows the code that the reader wrote there. */
function keepsCode(now: Progress, next: Progress): Progress {
  let at = latest(next);
  const kept = { ...next.kept }, times = { ...next.times }, js = JSON.stringify;
  for (const [id, { text, on = "" }] of Object.entries(next.work)) {
    const [lesson = "", step = "", last] = id.split("."), mine = now.work[id], key = `work.${id}`;
    const was = now.gaps[lesson]?.[step]?.right, right = next.gaps[lesson]?.[step]?.right;
    if (last !== "done" || !right || mine?.text !== text || mine.on !== on || (was ? js(was) === js(right) : right.flat().every((t) => on.includes(t)))) continue;
    // Every device gives it the same name, so that it stands there once.
    const k = { text, at: times[key] ?? ++at, on }, name = `kept.${key}.${k.at}`;
    if (name in times || kept[key]?.some((x) => x.text === text)) continue;
    kept[key] = [k, ...(kept[key] ?? [])].sort((x, y) => y.at - x.at);
    times[name] = ++at;
  }
  return { ...next, kept, times };
}

/** Puts an answer into the record as it is now. It reads and writes without a pause, so nothing comes in between. What was sent with a time after `until` goes again. */
export function take(answer: Answer, sent: Progress | null, until = Infinity) {
  const a = current();
  if (!a || a.ended || isOld()) return;
  if (answer.tag !== a.tag || answer.tag !== read("plainly.owner")) return end();
  // During an undo the store is not what it will be. The same request comes again later.
  if (heldFor()) { urgent = true; return; }
  const now = view(), theirs = answer.progress === undefined ? null : clean(answer.progress);
  if (answer.progress !== undefined && !theirs) return fail("down", later());
  // Written after the request left, and older than the text in the answer: the server has to see both, so that it keeps both.
  if (theirs && Object.entries(now.times).some(([k, t]) => isText(k) && t > a.synced && sent?.times[k] !== t && (theirs.times[k] ?? 0) > t)) { urgent = true; return; }

  const next = theirs ? keepsCode(now, stays(now, mergeProgress(now, theirs))) : now;
  let waits: Progress["times"] = {};
  if (theirs) {
    quietly(now, next);
    waits = record.put(next);
  }

  // What came from other devices counts too, but not the newest, because another tab can have a change from the same moment.
  const there = [sent, theirs].map((p) => (p ? moments(p) : null));
  // At least 1: progress from before the times existed has none, and with 0 it would go again and again.
  let synced = Math.max(a.synced, sent ? Math.max(1, Math.min(latest(sent), until)) : 0, theirs ? Math.min(latest(theirs), answer.now - QUIET) : 0);
  for (const [k, t] of moments(next)) if (t > a.synced && t <= synced && !there.some((m) => m?.has(k))) synced = t - 1;
  const base = theirs ? {} : { ...a.base };
  const [was, is] = [texts(sent), texts(next)];
  for (const [k, version] of theirs ? texts(theirs) : was) {
    // When the text here did not grow from the one in the account, the old time stays, and the server then keeps both.
    const time = !(k in waits) && (!theirs || is.get(k) === version || was.get(k) === version) ? Number.parseInt(version, 10) : a.base[k];
    if (time !== undefined) base[k] = time;
  }
  // One that only the answer has: the account can have lost work of this browser before it, so everything goes again.
  const known = [...a.undone, ...(sent?.undone ?? [])], undone = next.undone.filter((t) => known.includes(t));
  // When the browser did not save the progress, the next visit has to get all of it again.
  const saved = write("plainly.account", { tag: a.tag, email: answer.email, version: record.notSaved() ? 0 : answer.version, synced, base, clock, undone } satisfies Account);
  if (!saved) fail("down", HOUR, true);
}

/** One round, under the lock. */
async function round() {
  let corrected = false;
  for (;;) {
    const a = current();
    if (!a || a.ended || stuck || heldFor() || isOld()) return;
    await record.compare();
    const p = view(), changes = missing(p, a);
    // The browser lost its progress, or an undo brought back what the account can have deleted since.
    const v = read("plainly.v1") === null || !from(p, a) ? 0 : Math.min(a.version, current()?.version ?? 0);
    // Another tab can have sent everything while this one waited for its turn.
    if (!changes && !urgent && !failed) return;
    urgent = done = false;
    if (!changes || !sure()) {
      const answer = await ask(v);
      if (!answer) return;
      // With changes here, only the clock counts: the server must see them before anything replaces them.
      if (!changes) return take(answer, null);
      if (answer.tag !== a.tag) return end();
      continue;
    }
    if (!corrected && correct(p)) {
      // Without storage the times can come back, and then a later round tries again.
      if (record.notSaved()) return fail("down", later());
      corrected = true;
      continue;
    }
    const early = Math.min(latest(changes) - Date.now() - clock, MINUTE);
    if (early > 0) { await sleep(early); continue; }
    posted = tick();
    flying = latest(changes);
    first = last = posted;
    const answer = await ask(v, { tag: a.tag, changes, base: a.base });
    flying = 0;
    if (answer) take(answer, changes);
    return;
  }
}

/** For another person's progress, or for corrected times. The other tabs load again, or they would bring the old ones back. */
export function replaceForAll(p: Progress) {
  newTurn();
  record.replace(p);
}
/** The clock of this computer ran ahead, so times lie in the future. True when it changed them, and then everything goes again. */
export function correct(p: Progress) {
  if (latest(p) <= Date.now() + ahead + 1000) return false;
  replaceForAll(inPast(p, Date.now() + Math.min(clock, ahead)));
  const a = current();
  if (a) write("plainly.account", { ...a, synced: 0, clock } satisfies Account);
  return true;
}

/** `quick` compares only the times. That is enough while the reader types, and the next round looks closely. */
function look(quick = false) {
  const a = current(), was = dirty, p = view();
  dirty = a !== null && !a.ended && (quick ? latest(p) > from(p, a) : missing(p, a) !== null);
  if (dirty && !was) first = tick();
  if (!dirty) done = false;
}
/** Says how it stands, and plans the next request. */
function plan() {
  // First, because a new state comes back here.
  if (started && hasAccount() && !stuck && !running && !failed) say(dirty || record.isBehind() || heard === -Infinity ? "saving" : "saved");
  clearTimeout(timer);
  if (!started || !hasAccount() || stuck || isOld()) return;
  if (running || (failed && document.hidden)) return;
  let at = urgent || done ? 0 : failed ? retryAt : dirty ? Math.max(Math.min(last + QUIET, first + MINUTE), posted + MINUTE) : Infinity;
  if (failed) at = Math.max(at, retryAt);
  at = Math.max(at, posted + GAP, tick() + heldFor());
  // Never at once: a change of another tab can be on its way to this one, and a round before that has nothing to do.
  if (at < Infinity) timer = setTimeout(go, Math.max(50, at - tick()));
}
function go() {
  clearTimeout(timer);
  return running ??= locked(round).catch(() => fail("down", later())).finally(() => { running = null; look(); plan(); });
}

/** Something is finished: a lesson, a return question, a drill or a round. "Start over" and its undo go at once too, as soon as they may. */
const finishes = (a: Progress, b: Progress) =>
  a.cleared?.at !== b.cleared?.at || a.undone[0] !== b.undone[0]
  || (a.lessons !== b.lessons && Object.entries(b.lessons).some(([id, l]) => l.done && !a.lessons[id]?.done))
  || (a.marks !== b.marks && Object.entries(b.marks).some(([q, m]) => m.length > (a.marks[q]?.length ?? 0)))
  || (a.drills !== b.drills && Object.entries(b.drills).some(([id, day]) => a.drills[id] !== day))
  || (a.rounds !== b.rounds && Object.entries(b.rounds).some(([id, r]) => r.days.length > (a.rounds[id]?.days.length ?? 0)));

function onChange(before: Progress, now: Progress, at: number) {
  look(true);
  if (dirty) {
    last = tick() - Math.max(0, Date.now() - at);
    if (finishes(before, now)) done = true;
    if (stuck === "full") stuck = null;
  }
  plan();
}
/** Another tab synced, signed out or began an undo. */
function onAccount() {
  const a = current();
  if (a && !a.ended && a.clock !== clock && !running) useClock(a.clock);
  look();
  plan();
}

/** The page can close now, so this waits for nothing, not even for the lock. */
function leaving() {
  record.look();
  const a = current();
  if (!a || a.ended || stuck || heldFor() || isOld() || !sure() || (strict && tick() < retryAt)) return;
  const p = view(), changes = missing(p, a);
  // An answer from the future would get another time on the server, and then count twice.
  if (!changes || latest(changes) <= flying || Object.values(changes.marks).flat().some((m) => (m.at ?? 0) > Date.now() + clock)) return;
  posted = tick();
  flying = latest(changes);
  // The server gives a time from the future its own time.
  const sent = Date.now() + clock;
  void ask(a.version, { tag: a.tag, changes, base: a.base }, true).then((answer) => { flying = 0; if (answer) take(answer, changes, sent); look(); plan(); });
}
function back() {
  if (document.hidden) return leaving();
  if (tick() - heard > 5 * MINUTE) urgent = true;
  look();
  plan();
}

/** Follows the site. Without the record of this browser nobody knows what the account has, so everything goes again, and no text counts as known. */
export function follow() {
  if (record.isFollowing() || record.follow()) return;
  const a = current();
  if (a) write("plainly.account", { ...a, synced: 0, base: {} } satisfies Account);
}

export function start() {
  if (started) return;
  started = true;
  const a = current();
  if (a) useClock(a.clock);
  record.listen();
  record.onChange(onChange);
  follow();
  watch(onAccount);
  document.addEventListener("visibilitychange", back);
  addEventListener("pagehide", leaving);
  addEventListener("online", () => {
    tries = 0;
    if (!strict) retryAt = 0;
    urgent = true;
    plan();
  });
  look();
  last = tick();
  // After an arrival, the news is already here.
  urgent = tick() - heard > 5 * MINUTE;
  plan();
}

/** Sends until everything is in the account. False when that is not possible now. */
export async function flush(ms = 15_000): Promise<boolean> {
  start();
  const until = tick() + ms + heldFor();
  for (;;) {
    await record.compare(true);
    const a = current();
    // After the end of a session nobody knows what the account still has.
    if (!a || a.ended) return false;
    if (!missing(view(), a)) return true;
    if (stuck || tick() > until) return false;
    const wait = Math.max(heldFor(), posted + GAP - tick(), strict ? retryAt - tick() : 0);
    if (tick() + wait > until) return false;
    if (wait > 0) await sleep(wait);
    await go();
    if (failed && !strict) return false;
  }
}
