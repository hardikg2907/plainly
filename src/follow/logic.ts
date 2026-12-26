import { isHidden } from "@/content/outline";
import type { Round } from "@/content/types";
import { dayKey } from "@/lib/dates";
import { type Progress, ROUND_END, type SavedRound } from "@/lib/store";

/** A round takes about this long. */
export const ROUND_MINUTES = 3;

export type Moment = { at: number; stage: "fact" | "reply" | "told" } | { at: 3; stage: "end" };

/** What is on screen at a saved step. A question without a fact starts with its replies. */
export function momentOf(round: Round, { step, picks }: Pick<SavedRound, "step" | "picks">): Moment {
  if (step >= ROUND_END) return { at: 3, stage: "end" };
  const at = Math.floor(step / 2);
  if (step % 2 === 0 && round[at]!.fact) return { at, stage: "fact" };
  return { at, stage: picks.length > at ? "told" : "reply" };
}
export const stepAfter = ({ at, stage }: Moment) => (stage === "fact" ? 2 * at + 1 : 2 * at + 2);
/** Null at the first screen of the round. */
export const stepBefore = (round: Round, { at, stage }: Moment) => (stage !== "fact" && round[at]?.fact ? 2 * at : at === 0 ? null : 2 * at - 1);
/** How full the segment of each question is. */
export const fillOf = ({ at, stage }: Moment) => [0, 1, 2].map((i) => (i < at ? 1 : i > at ? 0 : stage === "told" ? 1 : stage === "reply" ? 0.4 : 0.1));
export const strongOnes = (round: Round, picks: number[]) => picks.filter((o, i) => o === round[i]?.ok).length;

/** What a reader can do with a round. On the day when its question is back, the round would give the answer away. */
export type RoundState = "locked" | "due" | "new" | "half" | "done";
export function roundState(p: Progress, lesson: { id: string; question: string }, today = dayKey()): RoundState {
  if (!p.lessons[lesson.id]?.done) return "locked";
  const back = p.due[lesson.question]?.day;
  if (back !== undefined && back <= today && !isHidden(lesson.question)) return "due";
  const r = p.rounds[lesson.id];
  if (r && r.step < ROUND_END && (r.step > 0 || r.picks.length > 0)) return "half";
  return r?.days.length ? "done" : "new";
}
