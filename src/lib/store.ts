import { useSyncExternalStore } from "react";
import { addDays, dayKey } from "./dates";
import { readLink } from "./project-link";
import { stepName } from "./steps";

/** A page with older code saves everything but the links, so they also stand under a key of their own. */
const KEY = "plainly.v1", LINKS = "plainly.links", TURN = "plainly.turn";
const GAPS = [2, 5, 12, 30];
const MAX_TEXT = 4000;

export type MarkKind = "lesson" | "cold";
/** `cases` stands on a result that the site marked. Older marks were ticked by the reader and never count. */
export interface Mark { day: string; got: number; of: number; kind: MarkKind; text: string; cases?: true }
const STAGES = ["write", "compare", "cases", "done"] as const;
/** An ending or a return question that is under way, saved after every change. */
export interface Draft {
  day: string;
  stage: (typeof STAGES)[number];
  text: string;
  /** Which of the three sets of cases. */
  set: number;
  /** The chosen option of each marked case, as its place in the content. */
  picks: number[];
  /** The points of an interview answer that the reader ticked, by their place. */
  said?: number[];
  /** The case on screen. */
  at: number;
}
/** A follow-up round. It changes neither what is finished nor what is remembered. */
export interface SavedRound {
  /** The step on screen: two for each of the three questions, and then the list. */
  step: number;
  /** The chosen reply of each answered question, as its place in the content. */
  picks: number[];
  /** Every day with a complete round, the newest one last, and how many strong replies the reader chose on it. */
  days: { day: string; got: number }[];
}
/** A build in small parts. Each list has one entry for each part, with the text of each gap. */
export interface Gaps {
  /** The part on screen, from 0. After the last part comes the finished code. */
  at: number;
  /** What stands in the gaps now. */
  typed: string[][];
  /** The last answers that were right. They end before the first part that is still open. */
  right: string[][];
  /** The parts where the reader asked for the answer. */
  shown: number[];
  /** The reader writes everything without help. */
  alone?: true;
}
/** The tests passed, or the reader opened the solution or an answer. */
export type Built = "passed" | "shown";
export const ROUND_END = 6;
export interface Progress {
  v: 1;
  started: string | null;
  planDays: number[];
  /** The plans before this one. Each was in use on the days before `until`, so a new plan never changes an old run. */
  plans: { until: string; days: number[] }[];
  activeDays: string[];
  /** `step` is the name of the furthest step, empty for the first screen. The place of a step can change, and its name does not. */
  lessons: Record<string, { step: string; done: string | null; /** The furthest thought of this step, from 0. It is missing for the first one. */ beat?: number }>;
  marks: Record<string, Mark[]>;
  due: Record<string, { day: string; gap: number }>;
  drills: Record<string, string>;
  /** Every day with this drill. `drills` holds only the newest one, and older data has only that. */
  drillDays: Record<string, string[]>;
  projects: Record<string, number[]>;
  /** The reader's own link for each project. */
  links: Record<string, string>;
  /** Keys are "l-", "c-", "e-" or "i-" and a question id: lesson, check, early practice and interview. */
  drafts: Record<string, Draft>;
  /** The key is the id of the lesson. */
  rounds: Record<string, SavedRound>;
  /** What the reader built in each lesson, by the name of its step. A step that they skipped is not here. */
  builds: Record<string, Record<string, Built>>;
  /** The answers in a build with parts, by lesson and by step. */
  gaps: Record<string, Record<string, Gaps>>;
}
export const empty = (): Progress => ({ ...clean({ v: 1 })!, planDays: [1, 4, 6] });

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
const text = (x: unknown) => (typeof x === "string" ? x.slice(0, MAX_TEXT) : "");
const int = (x: unknown, lo: number, hi: number) => (typeof x === "number" && Number.isInteger(x) && x >= lo && x <= hi ? x : null);
function entries<T>(x: unknown, read: (v: unknown, key: string) => T | null): Record<string, T> {
  const out: Record<string, T> = {};
  if (isObj(x)) for (const [k, v] of Object.entries(x).slice(0, 500)) {
    if (!/^[a-z0-9-]{1,40}$/.test(k)) continue;
    const r = read(v, k);
    if (r !== null) out[k] = r;
  }
  return out;
}

/** Reads saved or imported data field by field, and drops anything that does not fit. */
export function clean(x: unknown): Progress | null {
  if (!isObj(x) || x.v !== 1) return null;
  const list = <T,>(v: unknown, ok: (i: unknown) => T | null, max: number) => (Array.isArray(v) ? v.slice(0, max).map(ok).filter((i): i is T => i !== null) : []);
  const weekdays = (v: unknown) => [...new Set(list(v, (d) => int(d, 0, 6), 7))].sort();
  const days = (v: unknown, max: number) => [...new Set(list(v, (d) => (isDay(d) ? d : null), max))].sort();
  return {
    v: 1,
    started: isDay(x.started) ? x.started : null,
    planDays: weekdays(x.planDays),
    plans: list(x.plans, (v) => (isObj(v) && isDay(v.until) ? { until: v.until, days: weekdays(v.days) } : null), 500).sort((a, b) => a.until.localeCompare(b.until)),
    activeDays: days(x.activeDays, 4000),
    lessons: entries(x.lessons, (v) => { const beat = isObj(v) ? int(v.beat, 1, 40) : null; return isObj(v) ? { step: stepName(v.step), done: isDay(v.done) ? v.done : null, ...(beat ? { beat } : {}) } : null; }),
    marks: entries(x.marks, (v) => list(v, (m) => {
      if (!isObj(m) || !isDay(m.day) || !["lesson", "cold"].includes(m.kind as string)) return null;
      const of = int(m.of, 1, 10), got = int(m.got, 0, 10);
      return of === null || got === null || got > of ? null : { day: m.day, got, of, kind: m.kind as MarkKind, text: text(m.text), ...(m.cases === true ? { cases: true as const } : {}) };
    }, 200)),
    due: entries(x.due, (v) => (isObj(v) && isDay(v.day) ? { day: v.day, gap: int(v.gap, 0, GAPS.length - 1) ?? 0 } : null)),
    drills: entries(x.drills, (v) => (isDay(v) ? v : null)),
    drillDays: entries(x.drillDays, (v) => days(v, 400)),
    projects: entries(x.projects, (v) => list(v, (n) => int(n, 0, 99), 100)),
    links: entries(x.links, readLink),
    drafts: entries(x.drafts, (v) => {
      if (!isObj(v) || !isDay(v.day) || !STAGES.includes(v.stage as Draft["stage"])) return null;
      const picks = list(v.picks, (n) => int(n, 0, 9), 3);
      const said = [...new Set(list(v.said, (n) => int(n, 0, 19), 20))];
      return { day: v.day, stage: v.stage as Draft["stage"], text: text(v.text), set: int(v.set, 0, 2) ?? 0, picks, at: Math.min(int(v.at, 0, 2) ?? 0, picks.length), ...(said.length ? { said } : {}) };
    }),
    rounds: entries(x.rounds, (v) => {
      if (!isObj(v)) return null;
      const picks = list(v.picks, (n) => int(n, 0, 2), 3);
      const results = new Map(list(v.days, (d) => { const got = isObj(d) ? int(d.got, 0, 3) : null; return isObj(d) && isDay(d.day) && got !== null ? [d.day, got] as const : null; }, 400));
      // Nobody stands behind a question that has no reply yet.
      const furthest = picks.length === 3 ? ROUND_END : 2 * picks.length + 1;
      return { step: Math.min(int(v.step, 0, ROUND_END) ?? 0, furthest), picks, days: [...results].map(([day, got]) => ({ day, got })).sort((a, b) => a.day.localeCompare(b.day)) };
    }),
    builds: entries(x.builds, (v) => (isObj(v) ? entries(v, (how) => (how === "passed" || how === "shown" ? how : null)) : null)),
    gaps: entries(x.gaps, (v) => (isObj(v) ? entries(v, (g) => {
      if (!isObj(g)) return null;
      // An entry that does not fit becomes empty and stays, because its place says which part it belongs to.
      const texts = (y: unknown) => list(y, (part) => list(part, (t) => (typeof t === "string" ? t.slice(0, 200).replace(/[\r\n]/g, " ") : ""), 9), 9);
      const right = texts(g.right);
      return { at: Math.min(int(g.at, 0, 9) ?? 0, right.length), typed: texts(g.typed), right, shown: [...new Set(list(g.shown, (n) => int(n, 0, 8), 9))], ...(g.alone === true ? { alone: true as const } : {}) };
    }) : null)),
  };
}

/** Reads what a page saved under `KEY`. */
export function parse(saved: string | null): Progress | null {
  const x: unknown = JSON.parse(saved ?? "null");
  if (isObj(x) && !x.links) {
    const [turn, links] = JSON.parse(localStorage.getItem(LINKS) ?? "[]") as unknown[];
    // The progress of another reader has another turn.
    if (turn === localStorage.getItem(TURN)) x.links = links;
  }
  return clean(x);
}
function load(): Progress {
  try {
    return parse(localStorage.getItem(KEY)) ?? empty();
  } catch {
    return empty();
  }
}
let state = typeof localStorage === "undefined" ? empty() : load();
const subs = new Set<() => void>();
export let saveFailed = false;
function set(next: Progress) {
  const { links } = state, saved = JSON.stringify(next);
  state = next;
  try {
    localStorage.setItem(KEY, saved);
    // Never without the progress that it belongs to.
    if (next.links !== links && localStorage.getItem(KEY) === saved) {
      if (Object.keys(next.links).length) localStorage.setItem(LINKS, JSON.stringify([localStorage.getItem(TURN), next.links]));
      else localStorage.removeItem(LINKS);
    }
    saveFailed = false;
  } catch {
    saveFailed = true;
  }
  subs.forEach((f) => f());
}
if (typeof window !== "undefined") window.addEventListener("storage", (e) => { if (e.key === KEY) { state = load(); subs.forEach((f) => f()); } });
export const get = () => state;
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useProgress = () => useSyncExternalStore(subscribe, get, get);
/** Re-renders only when the selected value changes. The selector must return a stored value or a primitive. */
export const useSelect = <T,>(select: (p: Progress) => T) => useSyncExternalStore(subscribe, () => select(state), () => select(state));

const active = (p: Progress): Progress => { const d = dayKey(); return { ...p, started: p.started ?? d, activeDays: p.activeDays.includes(d) ? p.activeDays : [...p.activeDays, d] }; };
const addMark = (p: Progress, id: string, m: Omit<Mark, "day">): Progress => ({ ...p, marks: { ...p.marks, [id]: [...(p.marks[id] ?? []), { ...m, text: m.text.slice(0, MAX_TEXT), day: dayKey() }] } });

export function setPlanDays(next: number[]) {
  const today = dayKey(), planDays = [...next].sort(), last = state.plans.at(-1);
  // Before the first study day there is no run to protect. Several changes on one day count as one.
  const plans = !state.started || last?.until === today ? state.plans : [...state.plans, { until: today, days: state.planDays }];
  set({ ...state, planDays, plans });
}
export const saveStep = (id: string, step: string, beat = 0) => set({ ...state, lessons: { ...state.lessons, [id]: { step, done: state.lessons[id]?.done ?? null, ...(beat ? { beat } : {}) } } });
export const saveDraft = (key: string, draft: Draft) => set({ ...state, drafts: { ...state.drafts, [key]: { ...draft, text: draft.text.slice(0, MAX_TEXT) } } });
export function dropDraft(key: string) {
  if (!state.drafts[key]) return;
  const { [key]: _, ...drafts } = state.drafts;
  set({ ...state, drafts });
}
/** Called when the third case is answered. */
export function finishLesson(id: string, question: string, now: { got: number; text: string }, of: number) {
  let p = active(state);
  const first = !p.lessons[id]?.done;
  p = addMark(p, question, { kind: "lesson", of, ...now, cases: true });
  p = { ...p, lessons: { ...p.lessons, [id]: { step: "", done: p.lessons[id]?.done ?? dayKey() } } };
  if (first) p = { ...p, due: { ...p.due, [question]: { day: addDays(dayKey(), GAPS[0]!), gap: 0 } } };
  set(p);
}
/** An answer counts only when the question is due. All right waits longer next time, and anything less comes back tomorrow. */
export function finishCheck(question: string, got: number, of: number, answer: string) {
  const due = state.due[question];
  if (!due || due.day > dayKey()) return practised();
  const good = got === of;
  const gap = good ? Math.min(due.gap + 1, GAPS.length - 1) : 0;
  const p = addMark(active(state), question, { kind: "cold", got, of, text: answer, cases: true });
  set({ ...p, due: { ...p.due, [question]: { gap, day: addDays(dayKey(), good ? GAPS[gap]! : 1) } } });
}
export const saveRound = (id: string, next: Partial<SavedRound>) => set({ ...state, rounds: { ...state.rounds, [id]: { ...(state.rounds[id] ?? { step: 0, picks: [], days: [] }), ...next } } });
/** Called when the third reply is chosen. It counts as a study day, and a day keeps its newest result. */
export function finishRound(id: string, picks: number[], got: number) {
  const day = dayKey(), before = (state.rounds[id]?.days ?? []).filter((d) => d.day !== day);
  set(active(state));
  saveRound(id, { picks, days: [...before, { day, got }] });
}
/** Opening the solution later does not take away that the reader built it. */
export function saveBuild(lesson: string, step: string, how: Built) {
  const before = state.builds[lesson];
  if (before?.[step] !== "passed") set({ ...state, builds: { ...state.builds, [lesson]: { ...before, [step]: how } } });
}
export const saveGaps = (lesson: string, step: string, next: Gaps) => set({ ...state, gaps: { ...state.gaps, [lesson]: { ...state.gaps[lesson], [step]: next } } });
/** Practice counts as a study day and changes nothing else. */
export const practised = () => set(active(state));
export function finishDrill(id: string) {
  const p = active(state), today = dayKey(), before = p.drillDays[id] ?? (p.drills[id] ? [p.drills[id]] : []);
  set({ ...p, drills: { ...p.drills, [id]: today }, drillDays: { ...p.drillDays, [id]: before.includes(today) ? before : [...before, today] } });
}
export const toggleProject = (id: string, i: number) => {
  const now = state.projects[id] ?? [];
  const p = active(state);
  set({ ...p, projects: { ...p.projects, [id]: now.includes(i) ? now.filter((x) => x !== i) : [...now, i] } });
};
export const replaceAll = (p: Progress) => set(p);

/** The marks that say what is remembered: cases answered on a day when the question came back. */
export const counted = (p: Progress, question: string) => (p.marks[question] ?? []).filter((m) => m.kind === "cold" && m.cases);
export const lastCold = (p: Progress, question: string) => counted(p, question).at(-1) ?? null;
export const dueNow = (p: Progress, today = dayKey()) => Object.entries(p.due).filter(([, d]) => d.day <= today).map(([q]) => q);
