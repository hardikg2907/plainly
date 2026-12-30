import { useSyncExternalStore } from "react";
import { dayKey } from "@/lib/dates";
import { whenIdle } from "@/lib/idle";
import { LOGIN } from "@/lib/login";
import type { Kept } from "./progress-data";

/* Every page loads this file, so it holds only what a page without an account needs. */

export type Kind = "saving" | "saved" | "offline" | "down" | "ended" | "full" | "old";
/** The key `plainly.account`. */
export interface Account {
  tag: string;
  email: string;
  version: number;
  /** Everything up to this time is in the account. */
  synced: number;
  /** For each written text, the time of the one that this browser knows from the account. */
  base: Record<string, number>;
  /** The time of the server minus the time of this computer. */
  clock: number;
  /** The clears that the account knows as undone. */
  undone: number[];
  /** When the session ended. The email stays for the message, and nothing is sent. */
  ended?: number;
}

let kind: Kind = "saving", started = false;
const subs = new Set<() => void>();
export const watch = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const changed = () => subs.forEach((f) => f());
export const say = (next: Kind) => { if (kind !== next) { kind = next; changed(); } };

/** Null too when the browser blocks the storage. */
export function current(): Account | null {
  try {
    return LOGIN ? JSON.parse(localStorage.getItem("plainly.account")!) as Account | null : null;
  } catch {
    return null;
  }
}
/** False after the session ended. */
export function hasAccount() {
  const a = current();
  return a !== null && !a.ended;
}
/** One text, so that React sees when it changes. */
function line() {
  const a = current();
  return a && `${a.ended ? "ended" : kind} ${a.email}`;
}
/** Null: not signed in on this browser. */
export function useAccount() {
  const [now, email] = useSyncExternalStore(watch, line, () => null)?.split(" ") ?? [];
  return email ? { email, kind: now as Kind } : null;
}

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
let kept: Record<string, readonly Kept[]> = {};
/** The texts that another device replaced. Only the account knows them. */
export function showKept(next: typeof kept) {
  if (JSON.stringify(next) === JSON.stringify(kept)) return;
  kept = next;
  changed();
}
export const allKept = () => kept;
export const useKept = (name: string) => useSyncExternalStore(watch, () => kept[name], () => undefined);

/** Nothing is sent before then, in any tab. It stands alone, because another tab can write the account at the same moment. */
export const HELD = "plainly.held";
/** An undo is open for ten seconds, so nothing goes to the account before it ends. */
const UNDO = 11_000;
/** What `tellClear` wrote last. */
export const CLEAR = "plainly.clear";
export interface Clear {
  at: number;
  day: string;
  undone?: true;
  /** The replaced texts that came with an import, or none. Without it, the texts of drills and builds stayed, as they always did before. */
  kept?: Record<string, readonly Kept[]>;
}
let first = () => {}, waits = 0;
/** The work of this tab before the clear has to be in the record. */
export const beforeClear = (f: () => void) => { first = f; };
/** Also when the browser does not save it, this tab waits. */
export const heldUntil = () => Math.max(waits, Number(read(HELD)));
/** Nothing waits for an undo any more. */
export function release() {
  waits = 0;
  try {
    localStorage.removeItem(HELD);
  } catch {
    // Nothing was saved in this case.
  }
}
/**
 * Call it just before "Start over", an import or the undo of one changes the progress. From the data alone, it would be a guess.
 * It does nothing in a browser without an account. With `kept`, the texts of drills and builds are replaced too.
 */
export function tellClear(undo = false, replaced?: Clear["kept"]) {
  if (!LOGIN || (!current() && read("plainly.owner") === null)) return;
  first();
  const last = undo ? lastClear() : null;
  const now: Clear = last ? { ...last, undone: true } : { at: Math.max(Date.now(), (lastClear()?.at ?? 0) + 1), day: dayKey(), ...(replaced ? { kept: replaced } : {}) };
  told = undo && !last ? null : now;
  // The record ends the hold of an undo, when it has the old progress back.
  if (!undo) waits = Date.now() + UNDO;
  try {
    if (!undo) localStorage.setItem(HELD, `${waits}`);
    localStorage.setItem(CLEAR, JSON.stringify(now));
  } catch {
    // This tab still knows both.
  }
}
let told: Clear | null = null;
/** The last clear of this tab itself. */
export const ownClear = () => told;
/** The last clear, of this tab or another one. */
export function lastClear(): Clear | null {
  const saved = JSON.parse(read(CLEAR) ?? "null") as Clear | null;
  return !saved || (told && told.at >= saved.at) ? told : saved;
}

const TURN = "plainly.turn", MINE = /^plainly\.(v1$|draft\.)/;
let turn: string | null = null, behind = false;
/** The browser now has the progress of another reader, or this page slept while it changed. The page still shows the old one, so it saves nothing any more. */
export function isOld() {
  const now = localStorage.getItem(TURN);
  // Without one, the reader removed the data of this site.
  return behind || (now !== null && now !== turn);
}
/** The progress belongs to another reader from now on. The other tabs load again. */
export function newTurn() {
  turn = `${Math.random()}`;
  try {
    localStorage.setItem(TURN, turn);
  } catch {
    turn = read(TURN);
  }
}

let heard: (key: string, saved: boolean) => void = () => {};
/** Calls `f` after this tab saved its progress or a text, or tried to. */
export const onSaved = (f: typeof heard) => { heard = f; };
/** The site tells nobody that it saved, and a browser tells only the other tabs. So this stands between the two. */
function listen() {
  const { setItem, removeItem } = Storage.prototype;
  const through = (key: string, save: () => void) => {
    if (!MINE.test(key)) return save();
    if (isOld()) return;
    let saved = false;
    try {
      save();
      saved = true;
    } finally {
      heard(key, saved);
    }
  };
  Storage.prototype.setItem = function (key, value) { through(key, () => setItem.call(this, key, value)); };
  Storage.prototype.removeItem = function (key) { through(key, () => removeItem.call(this, key)); };
}

/** Everything that the site saved, to see if it changed. */
export const savedText = () => Object.keys(localStorage).filter((k) => MINE.test(k)).sort().map((k) => `${k} ${localStorage.getItem(k)}`).join("\n");
let left = "";

function look() {
  if (isOld()) location.reload();
  changed();
  if (started || !current()) return;
  started = true;
  // Needed, because a guess never loads on a slow line.
  whenIdle(() => import("./sync").then((m) => m.start(), () => { started = false; say(navigator.onLine ? "old" : "offline"); }), true);
}
/** Without an account it only listens. */
export function watchAccount() {
  if (!LOGIN) return;
  try {
    turn = localStorage.getItem(TURN);
  } catch {
    // Without storage there is nothing to watch.
    return;
  }
  listen();
  addEventListener("pagehide", () => { left = current() ? savedText() : "none"; });
  // Back can bring this page as it was left, and it heard of nothing since then.
  addEventListener("pageshow", (e) => { if ((e as PageTransitionEvent).persisted && current() && left !== savedText()) behind = true; });
  for (const e of ["storage", "online", "pageshow", "focus"]) addEventListener(e, look);
  look();
}
