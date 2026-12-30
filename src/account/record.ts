import { get, parse as parseCore, type Progress as Core, replaceAll, saveFailed } from "@/lib/store";
import { isBound } from "@/progress/texts";
import { afterClear, afterUndo, changesOf, entriesOf, type Here, isEqual, type Rules, toCore, toRecord } from "./changes";
import { latest, mergeProgress } from "./merge-progress";
import { clean, empty, isName, MAX_WORK, type Progress, type Work } from "./progress-data";
import { type Account, beforeClear, changed, type Clear, CLEAR, current, heldUntil, isOld, lastClear, onSaved, ownClear, release, savedText, showKept } from "./state";

/*
 * The record of the account in this browser. The site saves its progress as it always did, and this follows it:
 * what changed there gets its time here, and what comes from the account is saved there.
 */

const CORE = "plainly.v1", RECORD = "plainly.record", TEXT = "plainly.draft.";
/** Changes that need no hurry are looked at together. A text that grows waits longer, because each look reads everything. */
const TOGETHER = 300, TYPING = 1000;
/** Another tab puts its own changes into the record. Only when it did not do so for this long, this tab does it. */
const OTHERS = 2000;

export const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
export function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function remove(...keys: string[]) {
  for (const key of keys) try {
    localStorage.removeItem(key);
  } catch {
    // Nothing was saved in this case.
  }
}
export const locked = <T,>(name: string, work: () => T | Promise<T>): Promise<T> => (navigator.locks ? navigator.locks.request(name, work) as Promise<T> : (async () => work())());

/** The key `plainly.record`. */
interface Saved {
  p: Progress;
  /** What the site had saved at that moment, when all of it was in the record. */
  of: string;
  /** The last clear that is in it, by its `rank`, and the time that it got here. */
  clear: number;
  cut: number;
  /** The record from before that clear, for as long as its undo is open. */
  before?: Progress;
  /** For each text that the browser did not save under its own key: what stands there instead. It is no change of the reader. */
  behind?: Record<string, string>;
  /** A page with older code saved it. */
  older?: true;
}

let record = empty(), before: Progress | undefined, done = 0, cut = 0;
/** The record follows the site. It does not before the first look, and after a sign-out. */
let on = false;
/** The saved record that this tab knows. */
let known: string | null = null;
let recordFailed = false;
/** Some text did not fit into the storage under its own key. */
export let textFailed = false;
/** The site as this tab last saw it, and what the reader changed since then. */
let seen: Core = get();
let waiting: { from: Core; to: Core; at: number }[] = [];
const boxes = new Map<string, number>();
/** Texts that stand only on the screen, because the browser did not save them. */
const onScreen = new Set<string>();
/** What comes from the record is no change. */
let writing = false;
/** Every value that an entry had in the record while this page was open. A tab that did not hear of a newer one can write an old one back. */
const values = new Map<string, Set<string>>();

let clock = 0;
/** `difference` is the time of the server minus the time of this computer. */
export const setClock = (difference: number) => { clock = difference; };
/** Later than all times before it, also when a clock runs behind. */
const stamp = (at = Date.now()) => Math.max(Math.round(at + clock), latest(record) + 1);

type Listener = (before: Progress, now: Progress, at: number) => void;
let tell: Listener = () => {};
/** Calls `f` after the reader changed something. */
export const onChange = (f: Listener) => { tell = f; };

function readText(id: string): Work | null {
  const saved = read(TEXT + id);
  if (saved === null || !isName(id)) return null;
  if (!isBound(id)) return { text: saved.slice(0, MAX_WORK) };
  try {
    const [start, text] = JSON.parse(saved) as unknown[];
    return typeof start === "string" && typeof text === "string" ? { text: text.slice(0, MAX_WORK), on: start.slice(0, MAX_WORK) } : null;
  } catch {
    return null;
  }
}
function texts() {
  const all: Record<string, Work> = {};
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(TEXT)) {
      const id = key.slice(TEXT.length), work = readText(id);
      if (work) all[id] = work;
    }
  } catch {
    // Without storage there are none.
  }
  return all;
}
let parsed: { text: string; core: Core } | null = null;
/** What the site saved last, in any tab. This tab hears a little later of what another one saved. */
function core(): Core {
  const text = read(CORE);
  if (text === null || saveFailed) return get();
  if (parsed?.text === text) return parsed.core;
  try {
    const core = parseCore(text);
    if (core) { parsed = { text, core }; return core; }
  } catch {
    // What this tab knows is better than nothing.
  }
  return get();
}
/** What the site has now. */
export const here = (): Here => ({ ...core(), work: texts() });
const recorded = (p = record): Here => ({ ...toCore(p), work: p.work });

const short = (v: string) => { if (v.length < 60) return v; let h = 7; for (let i = 0; i < v.length; i++) h = (Math.imul(h, 31) + v.charCodeAt(i)) | 0; return `${v.length} ${h}`; };
function remember() {
  const now = entriesOf(recorded()), later = values.size > 0;
  for (const [key, v] of now) {
    const all = values.get(key);
    if (all) all.add(short(v));
    // Before that, it was not there.
    else values.set(key, new Set(later ? ["", short(v)] : [short(v)]));
  }
  for (const [key, all] of values) if (!now.has(key)) all.add("");
}
const isOldValue = (key: string, v: string) => values.get(key)?.has(short(v)) ?? false;
const isSame = (a?: Work, b?: Work) => a?.text === b?.text && a?.on === b?.on;
/** The ids of the texts that are not the same in both. */
const different = (a: Here["work"], b: Here["work"]) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((id) => !isSame(a[id], b[id]));
/** What the site has in the place of a text, as `values` has it. */
const behind = ({ work }: Here) => Object.fromEntries(different(work, record.work).flatMap((id) => {
  const key = `work.${id}`, now = work[id], v = now ? JSON.stringify([now.text, now.on ?? ""]) : "";
  return isOldValue(key, v) ? [[key, short(v)]] : [];
}));
function knowBehind(all: Saved["behind"] = {}) {
  for (const [key, v] of Object.entries(all)) values.set(key, (values.get(key) ?? new Set()).add(v));
}

/** An open box hears of its text as from another tab. */
function tellBoxes(ids: string[]) {
  writing = true;
  try {
    for (const id of ids) if (!onScreen.has(id)) dispatchEvent(new StorageEvent("storage", { key: TEXT + id }));
  } finally {
    writing = false;
  }
}

/** Puts this progress and its texts where the site has them. */
function show(p: Progress) {
  const now = here(), next = recorded(p), ids = different(now.work, next.work), done: string[] = [];
  writing = true;
  try {
    if ([core(), get()].some((was) => !isEqual({ ...was, work: {} }, { ...next, work: {} }))) replaceAll(toCore(p));
    for (const id of ids) {
      const key = TEXT + id, work = next.work[id];
      if (!work) remove(key);
      else if (!write(key, isBound(id) ? JSON.stringify([work.on ?? "", work.text]) : work.text)) continue;
      done.push(id);
    }
  } finally {
    writing = false;
    seen = get();
  }
  textFailed = done.length < ids.length;
  if (!ids.length) return;
  // The record says what the site has, and that is only certain now.
  if (on) save();
  tellBoxes(done);
  // The code that a finished build begins from can come together with its text, and the box knows it only after the page is drawn.
  const bound = done.filter(isBound);
  if (bound.length) setTimeout(() => { if (!isOld()) tellBoxes(bound); });
}

function save() {
  remember();
  // Another tab can have saved something that is not in the record yet.
  const site = here(), same = !changesOf(record, recorded(), site, { at: 1, old: isOldValue });
  const text = JSON.stringify({ p: record, of: same ? short(savedText()) : "", clear: done, cut, behind: behind(site), ...(before && undoIsOpen() ? { before } : {}) } satisfies Saved);
  recordFailed = !write(RECORD, text);
  if (!recordFailed) known = text;
  showKept(record.kept);
}
/** Joins what another tab put into the record. True when there was something. */
function join() {
  const text = read(RECORD);
  if (text === null || text === known) return false;
  const saved = parse(text);
  if (!saved) return false;
  known = text;
  knowBehind(saved.behind);
  if (saved.older) askForAll();
  if (saved.clear > done) { ({ clear: done, cut, before } = saved); }
  record = mergeProgress(record, saved.p);
  if (JSON.stringify(record) !== JSON.stringify(saved.p)) save();
  else { remember(); showKept(record.kept); }
  return true;
}
function parse(text: string | null): Saved | null {
  try {
    const saved = JSON.parse(text!) as Saved | null, p = saved && clean(saved.p), old = saved?.before && clean(saved.before);
    return p && { p, ...("links" in saved.p ? {} : { older: true as const }), of: `${saved.of}`, clear: Number(saved.clear) || 0, cut: Number(saved.cut) || 0, ...(old ? { before: old } : {}), behind: Object.fromEntries(Object.entries(saved.behind ?? {}).map(([k, v]) => [k, `${v}`])) };
  } catch {
    return null;
  }
}

/** Older code forgets the links that the account sent to it. So the next request asks for everything, and with `send` everything goes again too. */
function askForAll(send = false) {
  const a = current();
  if (a) write("plainly.account", { ...a, version: 0, ...(send ? { synced: 0 } : {}) } satisfies Account);
}

const undoIsOpen = () => Date.now() < heldUntil();
/** The undo of a clear comes after it, and before the next one. */
const rank = (c: Clear | null) => (c ? 2 * c.at + (c.undone ? 1 : 0) : 0);
/** The texts just before the last clear of this tab. */
let lastTexts: Here["work"] | null = null;
/** "Start over", an import, or the undo of one. True when it is not in the record yet. */
function clear(told: Clear | null) {
  if (!told || rank(told) <= done) return false;
  if (told.undone) {
    // A clear that never came here needs no undo.
    if (done === rank(told) - 1) record = afterUndo(before ?? { ...record, cleared: null }, record, cut);
    before = undefined;
  } else {
    const at = stamp(told.at) + 1, now = toRecord(here());
    // A text that another tab just saved belongs to it. When another tab replaced the texts, nobody knows more than the record.
    const work = (told === ownClear() ? lastTexts : null) ?? (told.kept ? record.work : now.work);
    const more = changesOf(record, recorded(), { ...recorded(), work }, { at: stamp(), old: isOldValue });
    before = more ? mergeProgress(record, more) : record;
    record = afterClear(record, now, cut = at, told.kept as Progress["kept"]);
    // This page keeps it for a late undo, and the browser does not.
    setTimeout(() => { if (on && !isOld()) { join(); save(); } }, Math.max(0, heldUntil() - Date.now()) + 100);
  }
  done = rank(told);
  lastTexts = null;
  waiting = [];
  boxes.clear();
  return true;
}

let timer: ReturnType<typeof setTimeout> | undefined, due = 0, others: ReturnType<typeof setTimeout> | undefined;
function lookIn(ms: number) {
  const at = performance.now() + ms;
  if (timer && due <= at) return;
  clearTimeout(timer);
  due = at;
  timer = setTimeout(look, ms);
}
/** Puts what the reader did in this tab into the record. */
export function look() {
  if (writing) return;
  clearTimeout(timer);
  timer = undefined;
  if (!on || isOld()) return;
  const was = record;
  let last = 0;
  const cleared = clear(ownClear());
  if (cleared) last = Date.now();
  // Before the changes of other tabs, or these here would count as later than those.
  for (const { from, to, at } of waiting.splice(0)) {
    const changes = changesOf(record, { ...from, work: {} }, { ...to, work: {} }, { at: stamp(at), own: true });
    if (changes) record = mergeProgress(record, changes);
    last = at;
  }
  for (const [id, at] of boxes) {
    boxes.delete(id);
    const work = readText(id), from = recorded();
    const changes = isName(id) && changesOf(record, from, { ...from, work: work ? { ...from.work, [id]: work } : Object.fromEntries(Object.entries(from.work).filter(([k]) => k !== id)) }, { at: stamp(at) });
    if (changes) record = mergeProgress(record, changes);
    last = at;
  }
  const mine = record, more = join() || cleared;
  if (mine === record && record !== was) save();
  if (cleared && ownClear()?.undone) release();
  // Another tab changed the record, so this one can have saved over its progress.
  if (more) settle(false);
  if (last) tell(was, record, last);
}
/**
 * Makes the site and the record equal. An old value in the site gives way to the record. A new one that nobody put into the record
 * goes into it only when this is `sure`, because another tab can still be doing it. Those that wait are given back.
 */
function settle(sure: boolean): Progress["times"] {
  // Another tab cleared the site, and that is not in the record yet.
  if (rank(lastClear()) > done) { watchOthers(); return {}; }
  const was = record, rules: Rules = { at: stamp(), old: isOldValue };
  const changes = changesOf(record, recorded(), here(), rules), next = changes ? mergeProgress(record, changes) : record;
  if (changes && sure) { record = next; save(); }
  show(next);
  if (changes && !sure) watchOthers();
  if (changes && sure) tell(was, record, Date.now());
  return (!sure && changes?.times) || {};
}
let heardOthers = -Infinity;
/** The site has something that is perhaps not in the record. */
export const isBehind = () => on && (waiting.length > 0 || boxes.size > 0 || others !== undefined);
/** Compares now. A caller that waits for others uses `compare`. */
export function compareNow(sure = true) {
  if (!on || writing || isOld()) return;
  look();
  // From a tab that has no record itself.
  if (sure && clear(lastClear())) save();
  if (sure) { clearTimeout(others); others = undefined; }
  settle(sure);
}
/** One tab at a time, and each one first reads what the one before it wrote. Without `sure`, a change that another tab just made is left to that tab. */
export const compare = (sure = false) => locked("plainly.record", () => compareNow(sure || performance.now() - heardOthers > OTHERS));
function watchOthers() {
  clearTimeout(others);
  others = setTimeout(() => { others = undefined; void compare(true).then(changed); }, OTHERS);
}

/** Begins to follow the site, with this record or the one of this browser. False when the browser has none, and then nobody knows what changed when. */
export function follow(p?: Progress): boolean {
  const saved = p ? null : parse(read(RECORD));
  values.clear();
  waiting = [];
  boxes.clear();
  onScreen.clear();
  on = true;
  seen = get();
  // A clear from before this record says nothing about it.
  if (saved) {
    record = saved.p;
    ({ clear: done, cut, before } = saved);
    known = null;
    if (saved.older) {
      // Nobody knows when they changed, so the account's own links win.
      const { links } = core();
      record = { ...record, links };
      askForAll(Object.keys(links).length > 0);
    }
  }
  else { record = p ?? toRecord(here()); before = undefined; done = rank(lastClear()); cut = 0; }
  remember();
  knowBehind(saved?.behind);
  showKept(record.kept);
  const late = before !== undefined && !undoIsOpen();
  if (late) before = undefined;
  // The site did not change since then, so what is new stands in the record.
  if (saved && saved.of === short(savedText())) show(record);
  // Without saved progress there is nothing to compare, but a text can be there already.
  else if (saved && read(CORE) === null) show({ ...record, work: { ...record.work, ...texts() } });
  if (saved?.older) {
    // The links go back to the rest of the progress.
    writing = true;
    replaceAll(core());
    writing = false;
    seen = get();
  }
  if (!saved || saved.older || late) save();
  return p !== undefined || saved !== null;
}
export const isFollowing = () => on;
export function unfollow() {
  on = false;
  clearTimeout(others);
  others = undefined;
  waiting = [];
  boxes.clear();
  onScreen.clear();
  record = empty();
  before = undefined;
  showKept({});
}

/** The record with everything that the reader did until now. Without an account, the progress of nobody. */
export function view(): Progress {
  if (!on) return toRecord(here());
  look();
  return record;
}
/** Puts this record in the place of the present one, here and in the site. Gives back what the reader has and the record does not have yet. */
export function put(next: Progress): Progress["times"] {
  record = next;
  save();
  return { ...settle(false), ...Object.fromEntries([...onScreen].map((id) => [`work.${id}`, 1])) };
}
/** For another person's progress. */
export function replace(p: Progress) {
  record = p;
  values.clear();
  waiting = [];
  boxes.clear();
  onScreen.clear();
  if (on) save();
  show(p);
}
export const notSaved = () => saveFailed || recordFailed;

/** The reader decided about a kept text, see kept.ts. */
export function decide(change: (p: Progress, at: number) => Progress) {
  look();
  if (on && !isOld()) { const was = record; put(change(record, stamp())); tell(was, record, Date.now()); }
}

let listening = false;
/** Hears what the site and the other tabs save. */
export function listen() {
  if (listening) return;
  listening = true;
  onSaved((key, saved) => {
    if (!on || writing) return;
    let ms = TYPING;
    if (key === CORE) {
      const to = get(), at = Date.now(), last = waiting.at(-1);
      if (last && last.to === seen) Object.assign(last, { to, at });
      else waiting.push({ from: seen, to, at });
      const from = seen;
      seen = to;
      if ((Object.keys(to) as (keyof Core)[]).some((k) => k !== "drafts" && to[k] !== from[k])) ms = TOGETHER;
      // What only grows has no second chance, so it waits for nothing.
      if (to.marks !== from.marks || to.drills !== from.drills || to.rounds !== from.rounds || document.hidden || rank(ownClear()) > done) queueMicrotask(look);
    } else {
      const id = key.slice(TEXT.length);
      if (!saved) return void onScreen.add(id);
      onScreen.delete(id);
      boxes.set(id, Date.now());
    }
    lookIn(document.hidden ? 0 : ms);
  });
  beforeClear(() => { look(); lastTexts = texts(); });
  addEventListener("storage", (e) => {
    const { key } = e as StorageEvent;
    if (writing || !on || isOld()) return;
    if (key === CORE) seen = get();
    if (key === CORE || key?.startsWith(TEXT)) { heardOthers = performance.now(); watchOthers(); }
    if (key === RECORD || key === CLEAR) join();
  });
}
