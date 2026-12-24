import { useSyncExternalStore } from "react";
import { addDays, dayKey, daysBetween, weekday } from "./dates";

const KEY = "plainly.v1";
const GAPS = [2, 5, 12, 30];
const MAX_TEXT = 4000;

export type MarkKind = "start" | "lesson" | "cold";
export interface Mark { day: string; got: number; of: number; kind: MarkKind; text: string }
export interface Progress {
  v: 1;
  started: string | null;
  day0: Record<string, string>;
  planDays: number[];
  activeDays: string[];
  lessons: Record<string, { step: number; done: string | null; start: string }>;
  marks: Record<string, Mark[]>;
  due: Record<string, { day: string; gap: number }>;
  drills: Record<string, string>;
  projects: Record<string, number[]>;
}
export const empty = (): Progress => ({ v: 1, started: null, day0: {}, planDays: [1, 4, 6], activeDays: [], lessons: {}, marks: {}, due: {}, drills: {}, projects: {} });

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
const text = (x: unknown) => (typeof x === "string" ? x.slice(0, MAX_TEXT) : "");
const int = (x: unknown, lo: number, hi: number) => (typeof x === "number" && Number.isInteger(x) && x >= lo && x <= hi ? x : null);
function entries<T>(x: unknown, read: (v: unknown) => T | null): Record<string, T> {
  const out: Record<string, T> = {};
  if (isObj(x)) for (const [k, v] of Object.entries(x).slice(0, 500)) {
    if (!/^[a-z0-9-]{1,40}$/.test(k)) continue;
    const r = read(v);
    if (r !== null) out[k] = r;
  }
  return out;
}

/** Reads saved or imported data field by field, and drops anything that does not fit. */
export function clean(x: unknown): Progress | null {
  if (!isObj(x) || x.v !== 1) return null;
  const list = <T,>(v: unknown, ok: (i: unknown) => T | null, max: number) => (Array.isArray(v) ? v.slice(0, max).map(ok).filter((i): i is T => i !== null) : []);
  return {
    v: 1,
    started: isDay(x.started) ? x.started : null,
    day0: entries(x.day0, (v) => (typeof v === "string" ? text(v) : null)),
    planDays: [...new Set(list(x.planDays, (d) => int(d, 0, 6), 7))].sort(),
    activeDays: [...new Set(list(x.activeDays, (d) => (isDay(d) ? d : null), 4000))].sort(),
    lessons: entries(x.lessons, (v) => (isObj(v) ? { step: int(v.step, 0, 99) ?? 0, done: isDay(v.done) ? v.done : null, start: text(v.start) } : null)),
    marks: entries(x.marks, (v) => list(v, (m) => {
      if (!isObj(m) || !isDay(m.day) || !["start", "lesson", "cold"].includes(m.kind as string)) return null;
      const of = int(m.of, 1, 10), got = int(m.got, 0, 10);
      return of === null || got === null || got > of ? null : { day: m.day, got, of, kind: m.kind as MarkKind, text: text(m.text) };
    }, 200)),
    due: entries(x.due, (v) => (isObj(v) && isDay(v.day) ? { day: v.day, gap: int(v.gap, 0, GAPS.length - 1) ?? 0 } : null)),
    drills: entries(x.drills, (v) => (isDay(v) ? v : null)),
    projects: entries(x.projects, (v) => list(v, (n) => int(n, 0, 99), 100)),
  };
}

function load(): Progress {
  try {
    return clean(JSON.parse(localStorage.getItem(KEY) ?? "null")) ?? empty();
  } catch {
    return empty();
  }
}
let state = typeof localStorage === "undefined" ? empty() : load();
const subs = new Set<() => void>();
export let saveFailed = false;
function set(next: Progress) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveFailed = false;
  } catch {
    saveFailed = true;
  }
  subs.forEach((f) => f());
}
if (typeof window !== "undefined") window.addEventListener("storage", (e) => { if (e.key === KEY) { state = load(); subs.forEach((f) => f()); } });
export const get = () => state;
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useProgress = () => useSyncExternalStore(subscribe, get);
/** Re-renders only when the selected value changes. The selector must return a stored value or a primitive. */
export const useSelect = <T,>(select: (p: Progress) => T) => useSyncExternalStore(subscribe, () => select(state));

const active = (p: Progress): Progress => { const d = dayKey(); return { ...p, started: p.started ?? d, activeDays: p.activeDays.includes(d) ? p.activeDays : [...p.activeDays, d] }; };
const addMark = (p: Progress, id: string, m: Omit<Mark, "day">): Progress => ({ ...p, marks: { ...p.marks, [id]: [...(p.marks[id] ?? []), { ...m, text: m.text.slice(0, MAX_TEXT), day: dayKey() }] } });

export const saveDay0 = (id: string, answer: string) => set({ ...state, started: state.started ?? dayKey(), day0: { ...state.day0, [id]: answer.slice(0, MAX_TEXT) } });
export const setPlanDays = (planDays: number[]) => set({ ...state, planDays: [...planDays].sort() });
export const saveStep = (id: string, step: number, start?: string) => {
  const old = state.lessons[id] ?? { step: 0, done: null, start: "" };
  set({ ...state, lessons: { ...state.lessons, [id]: { ...old, step, start: start ?? old.start } } });
};
export function finishLesson(id: string, question: string, now: { got: number; text: string }, start: { got: number; text: string }, of: number) {
  let p = active(state);
  const first = !p.lessons[id]?.done;
  if (first) p = addMark(p, question, { kind: "start", of, ...start });
  p = addMark(p, question, { kind: "lesson", of, ...now });
  const old = p.lessons[id] ?? { step: 0, done: null, start: "" };
  p = { ...p, lessons: { ...p.lessons, [id]: { ...old, step: 0, done: old.done ?? dayKey() } } };
  if (first) p = { ...p, due: { ...p.due, [question]: { day: addDays(dayKey(), GAPS[0]!), gap: 0 } } };
  set(p);
}
/** A cold answer counts only when it is due. A good one waits longer next time, and a weak one comes back tomorrow. */
export function finishCheck(question: string, got: number, of: number, answer: string) {
  const due = state.due[question];
  if (!due || due.day > dayKey()) return set(active(state));
  const good = got >= of - 1;
  const gap = good ? Math.min(due.gap + 1, GAPS.length - 1) : 0;
  const p = addMark(active(state), question, { kind: "cold", got, of, text: answer });
  set({ ...p, due: { ...p.due, [question]: { gap, day: addDays(dayKey(), good ? GAPS[gap]! : 1) } } });
}
export const finishDrill = (id: string) => { const p = active(state); set({ ...p, drills: { ...p.drills, [id]: dayKey() } }); };
export const toggleProject = (id: string, i: number) => {
  const now = state.projects[id] ?? [];
  const p = active(state);
  set({ ...p, projects: { ...p.projects, [id]: now.includes(i) ? now.filter((x) => x !== i) : [...now, i] } });
};
export const replaceAll = (p: Progress) => set(p);

/** The last answer given without help. Answers written right after a lesson never count. */
export const lastCold = (p: Progress, question: string) => (p.marks[question] ?? []).filter((m) => m.kind !== "lesson").at(-1) ?? null;
export const readiness = (p: Progress, questions: string[]) => Math.round((100 * questions.reduce((a, q) => { const m = lastCold(p, q); return a + (m ? m.got / m.of : 0); }, 0)) / questions.length);
export const dueNow = (p: Progress, today = dayKey()) => Object.entries(p.due).filter(([, d]) => d.day <= today).map(([q]) => q);

/** Planned days in a row with some study. Today breaks the streak only when it is over. */
export function streak(p: Progress, today = dayKey()) {
  if (!p.started) return 0;
  const done = new Set(p.activeDays);
  let n = 0;
  for (let d = today; daysBetween(p.started, d) >= 0; d = addDays(d, -1)) {
    if (done.has(d)) n++;
    else if (p.planDays.includes(weekday(d)) && d !== today) break;
  }
  return n;
}
