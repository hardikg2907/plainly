import type { Method } from "../lib/search";

export type NodeId = "question" | "rewrite" | "read" | "pages" | "cut" | "search" | "meaning" | "keyword" | "join" | "prompt" | "model" | "answer" | "test";
export type Tone = "ok" | "bad" | "soft";
/** The diagram that grows through the chapter. `focus` is the part that the panel below looks into. `ride` sends one question along these boxes. `past` are the boxes where it has been. */
export interface Pipe { show: NodeId[]; focus?: NodeId; ride?: NodeId[]; past?: NodeId[]; notes?: Partial<Record<NodeId, { t: string; tone?: Tone }>> }

/** A lesson names its scenes in lesson/scenes/<id>.names.ts, and each name adds a key here. So a name that no file has is a type error. */
export interface Scenes {}
export type Named<F extends Record<string, readonly string[]>> = Record<F[keyof F][number], true>;
export type SceneId = keyof Scenes;
export type Panel =
  /** An animated scene. `at` is the beat that it stands at, and a scene can go on through many steps. With `enter`, it begins at the beat before it and moves. */
  | { p: "scene"; id: SceneId; at: number; enter?: boolean }
  /** The stops of the ride through the diagram, one line each. */
  | { p: "walk"; stops: { at: NodeId; text: string }[] }
  /** What stands in one box while a question goes through the diagram. */
  | { p: "stop"; title?: string; lines: string[] }
  /** All pages on the map, to pick one. With `q`, the question has landed. */
  | { p: "map"; q?: number }
  /** The reader chooses a question and sees how far the pages are. */
  | { p: "try"; q: number }
  /** `parts` names what a long text holds, in its order. `last` is what follows it. */
  | { p: "code"; text: string; mark?: number[]; note?: string; wrap?: boolean; copy?: string; parts?: { fixed: string[]; last: string } }
  | { p: "piece"; label: string; text: string; note?: string }
  | { p: "results"; q: number; methods: Method[]; k?: number; simple?: boolean }
  | { p: "points" }
  | { p: "places"; method: Method; qs: number[] }
  | { p: "table"; title: string; head: string[]; rows: string[][]; strong?: number };

/** One thought: at most one new idea, and one change in the picture. */
export interface Beat {
  /** A line break stands between its two parts. */
  say: string;
  /** The same change in words, for a reader who can't see the picture. */
  pic: string;
  pipe?: Pipe;
  panel?: Panel;
}
interface Base {
  /** Saved progress uses this name. With another name, a reader who is in the lesson starts it again. */
  id: string;
  pipe?: Pipe; panel?: Panel;
}
/** Teaches one idea. There is nothing to answer. */
export interface ShowStep extends Base {
  kind: "show";
  title: string;
  /** The picture takes the full width, and the words stand under it. */
  wide?: boolean;
  beats: Beat[];
  /** One line for the "So far" list. */
  keep: string;
}
interface AskBase extends Base {
  /** The new example that the question is about. It never teaches. */
  teach?: string[];
  ask: string;
  hint: string;
  /** Shown after the answer. */
  then: string[];
  pipeAfter?: Pipe;
  panelAfter?: Panel;
}
/** Checks the idea of the show step before it. */
export type AskStep =
  /** `miss` says why each wrong option is wrong, by its index. */
  | (AskBase & { kind: "choice"; options: string[]; ok: number; miss: Record<number, string>;
      /** The reader predicts something that nobody has shown yet. The result then says what happened, and never "wrong". */
      guess?: true })
  | (AskBase & { kind: "order"; items: string[] })
  | (AskBase & { kind: "number"; value: number; tolerance: number; unit?: string })
  | (AskBase & { kind: "pick-page"; page: string });
/** A good place to stop. The idea is complete before it, and how it works comes after it. A lesson has at most one. */
export interface RestStep extends Base {
  kind: "rest";
  title: string;
  /** What the reader has now, and what comes next. */
  say: string;
}
/** `why` says in plain words what the test checks. With `near`, each number may differ from the wanted one by that much. */
export interface BuildTest { call: string; want: string; why: string; near?: number }
/** A few lines of the task, where only the idea is missing. A reader who has never used Python can fill it. */
export interface BuildPart {
  title: string;
  /** What these lines do, and a question that leads to the gap. */
  say: string;
  /** Python with `___` at each gap. The filled parts before it run first. */
  code: string;
  /** What fits into each gap, in their order. Another answer that passes the tests is also right. */
  fill: string[];
  /** Names that this code had before, and their new names, so that an answer from before still fits. */
  was?: Record<string, string>;
  /** What the Python in these lines means, for each thing that is new in this task. */
  python?: { code: string; means: string }[];
  tests: BuildTest[];
  hint: string;
}
/** The reader builds a small part of the system in Python: first by filling gaps, and all alone if they want. */
export interface BuildStep extends Base {
  kind: "build";
  title: string;
  /** One line for the "So far" list. */
  keep: string;
  task: string[];
  /** Python that runs before the code of the reader, such as the parts from earlier lessons. The page shows it on request. */
  given?: string;
  /** Files from public/data. Each one is a variable with the name of the file, without its ending. */
  data?: string[];
  /** The task in 3 to 5 small parts. Together, the filled parts are the whole solution. */
  parts?: BuildPart[];
  /** A line that the reader runs with the finished code. */
  play?: string;
  /** Other lines for the place of `play`. When only stored inputs work, `miss` says why another one fails. */
  tries?: { say: string; miss?: string; lines: { name: string; code: string }[] };
  /** From here on: for a reader who writes everything without help. `task` says what. */
  starter: string;
  tests: BuildTest[];
  /** From a small push to nearly the answer. */
  hints: string[];
  solution: string;
  then: string[];
  /** The same with the real tools, for a reader who wants more. Nobody needs it to go on. */
  own?: OwnComputer;
}
export interface OwnComputer { say: string; steps: { say: string; links?: { title: string; url: string }[]; code?: { text: string; name: string; python?: boolean } }[]; then: string }
export type Step = ShowStep | AskStep | RestStep | BuildStep;

export interface Link { title: string; from: string; url: string; type: "Video" | "Article" | "Course" | "Paper" | "Docs"; length: string; why: string;
  level?: "Easy" | "Medium" | "Hard";
  /** The part to read or watch, such as a heading or minutes. */
  part?: string;
  /** A question that this part answers. */
  ask?: string;
}
/** Where a claim comes from. For a page that changes, `year` is the year when we read it. `backs` names the idea. */
export interface Source { title: string; from: string; url: string; year: number; backs: string }
/** `title` is the name of the topic, as people in the field say it. `line` says in plain words what the reader learns, and stands with the title wherever they choose a lesson. */
export interface Lesson { id: string; chapter: string; title: string; line: string; minutes: number; question: string;
  /** What the reader will see, in one line, for the first screen. */
  see: string;
  /** What the reader will build, in one line, for the first screen. */
  builds?: string;
  steps: Step[]; links: Link[]; sources: Source[];
}
/** A short case that the site can mark. `ok` is the place of the right option. */
export interface Check { id: string; ask: string; options: { text: string; why: string }[]; ok: number }
/** `short` is the same question in one line, for lists. */
export interface Question { id: string; text: string; short?: string; topic: string;
  /** For the follow-up round: the part that its first question digs into, and the places in `more` that it does not ask. */
  followUp: { from: number; more: number[] };
  parts: { name: string; text: string }[]; more: { q: string; a: string }[] }
/** A lesson that is not written yet, with its interview question. The question keeps this id when the lesson is written. */
export interface PlannedLesson { id: string; title: string; line: string; question: string }
/** `text` says what the reader will do in the chapter, and what they build at its end. */
export interface PlannedChapter { text: string; lessons: PlannedLesson[] }
/** `ready` is true when the lessons are written. */
export interface Chapter { id: string; title: string; line: string; ready: boolean }
export interface Word { id: string; name: string; text: string }

interface DrillBase { id: string; title: string; minutes: number; lesson: string; intro: string[] }
type ChooseBase = DrillBase & { kind: "choose"; ask: string; closing: string[] };
/** `ok` is the place of the right way, and `why` holds one reason for each way. `gist` is its line in the table of the solution. */
export interface Job { title: string; facts: string[]; ok: number; why: string[]; gist: string }
export type Drill =
  /** Click the line where the problem starts. `bad` lines are right. `notes` answers a click on another line. With `wrap`, a long line of a `bug` breaks, for text such as a prompt. */
  | (DrillBase & { kind: "bug" | "log"; ask: string; lines: string[]; bad: number[]; notes: Record<number, string>; hint: string; then: string[]; wrap?: boolean })
  | (DrillBase & { kind: "numbers"; parts: { ask: string; unit: string; value: number; tolerance: number; hint: string; work: string; then: string }[] })
  | (ChooseBase & { options: { name: string; text: string; points: string[] }[]; jobs?: undefined })
  /** Several jobs that are decided one by one, each with the same ways to do it. */
  | (ChooseBase & { ways: string[]; jobs: Job[] })
  | (DrillBase & { kind: "talk"; seconds: number; ask: string; points: string[] })
  | (DrillBase & { kind: "design"; seconds: number; ask: string; parts: { name: string; ask: string; points: string[] }[] });

/** `art` is the lesson whose drawing stands next to the project. */
export interface Project {
  id: string; chapter: string; art: string; title: string; size: "Small" | "Medium" | "Large"; time: string; line: string;
  builds: string[]; example: string; must: string[]; more: string[];
  withAI: string[]; byHand: string[]; review: string[]; talk: string[]; links: Link[];
}

/** One harder question of the follow-up round. `fact` shows what the lesson did not show. `strong` is the full reply, to read out loud. */
export interface FollowUp { ask: string; fact?: Beat; options: { text: string; why: string }[]; ok: number; strong: string }
/** Three questions in a row. Each one digs into the answer before it. */
export type Round = [FollowUp, FollowUp, FollowUp];
