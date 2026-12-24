import type { Cut, Method } from "../lib/search";

export type NodeId = "question" | "pages" | "cut" | "search" | "meaning" | "keyword" | "join" | "prompt" | "model" | "answer" | "test";
export type Tone = "ok" | "bad" | "soft";
/** The diagram that grows through the chapter. `focus` is the part that the panel below looks into. */
export interface Pipe { show: NodeId[]; focus?: NodeId; notes?: Partial<Record<NodeId, { t: string; tone?: Tone }>> }

export type Panel =
  | { p: "chat"; q: string; a?: string; tone?: Tone; source?: string; page?: string; rule?: boolean }
  | { p: "tokens"; at?: number }
  | { p: "match"; q: number; pages: string[] }
  | { p: "map"; q?: number; free?: boolean }
  | { p: "angle"; at?: number }
  | { p: "code"; text: string; mark?: number[]; note?: string }
  | { p: "cutter"; open?: boolean }
  | { p: "pieces"; ids: number[]; cut: Cut; words: string[] }
  | { p: "page"; id: string }
  | { p: "results"; q: number; methods: Method[]; k?: number }
  | { p: "board"; methods: Method[] }
  | { p: "points" }
  | { p: "places"; method: Method; qs: number[]; mrr?: boolean }
  | { p: "traffic"; at?: number }
  | { p: "table"; title: string; head: string[]; rows: string[][]; strong?: number };

interface Base {
  /** Short text that teaches one idea before the question. */
  teach?: string[];
  ask: string;
  hint?: string;
  /** Shown after the answer. */
  then: string[];
  /** One line for the "So far" list. */
  keep: string;
  pipe?: Pipe;
  panel?: Panel;
  pipeAfter?: Pipe;
  panelAfter?: Panel;
}
export type Step =
  | (Base & { kind: "choice"; options: string[]; ok: number })
  | (Base & { kind: "order"; items: string[] })
  | (Base & { kind: "number"; value: number; tolerance: number; unit?: string })
  | (Base & { kind: "pick-page"; page: string })
  | (Base & { kind: "explore" });

export interface Link { title: string; from: string; url: string; type: "Video" | "Article"; length: string; why: string }
export interface Lesson { id: string; chapter: string; title: string; minutes: number; question: string; steps: Step[]; links: Link[] }
export interface Question { id: string; text: string; topic: string; parts: { name: string; text: string }[]; more: { q: string; a: string }[] }
export interface Word { id: string; name: string; text: string }

interface DrillBase { id: string; title: string; minutes: number; lesson: string; intro: string[] }
export type Drill =
  /** Click the line where the problem starts. `bad` lines are right. `notes` answers a click on another line. */
  | (DrillBase & { kind: "bug" | "log"; ask: string; lines: string[]; bad: number[]; notes: Record<number, string>; hint: string; then: string[] })
  | (DrillBase & { kind: "numbers"; parts: { ask: string; unit: string; value: number; tolerance: number; hint: string; work: string; then: string }[] })
  | (DrillBase & { kind: "choose"; ask: string; options: { name: string; text: string; points: string[] }[]; closing: string[] })
  | (DrillBase & { kind: "talk"; seconds: number; ask: string; points: string[] })
  | (DrillBase & { kind: "design"; seconds: number; ask: string; parts: { name: string; ask: string; points: string[] }[] })
  | (DrillBase & { kind: "code"; task: string[]; starter: string; tests: { call: string; want: string }[]; hints: string[]; solution: string; then: string[] });

export interface Project {
  id: string; title: string; size: "Small" | "Medium" | "Large"; time: string; line: string;
  builds: string[]; example: string; must: string[]; more: string[];
  withAI: string[]; byHand: string[]; review: string[]; talk: string[]; links: Link[];
}
