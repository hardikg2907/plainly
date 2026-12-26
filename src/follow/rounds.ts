import type { Round } from "@/content/types";
import { keep } from "@/lib/load";

type Load = () => Promise<{ round: Round }>;
interface Entry {
  load: Load;
  /** The part of the strong answer that the first question digs into. */
  from: number;
  /** The follow-up questions of the interview question that the round does not ask, by their place in `more`. */
  more: number[];
}
/** The key is the id of the lesson. */
export const ROUNDS: Record<string, Entry> = {
  model: { load: () => import("@/content/follow/model"), from: 2, more: [] },
  rag: { load: () => import("@/content/follow/rag"), from: 1, more: [] },
  embed: { load: () => import("@/content/follow/embed"), from: 1, more: [1] },
  docs: { load: () => import("@/content/follow/docs"), from: 1, more: [0, 1] },
  chunk: { load: () => import("@/content/follow/chunk"), from: 3, more: [] },
  hybrid: { load: () => import("@/content/follow/hybrid"), from: 2, more: [] },
  measure: { load: () => import("@/content/follow/measure"), from: 1, more: [] },
  grounded: { load: () => import("@/content/follow/grounded"), from: 1, more: [0, 1] },
  chat: { load: () => import("@/content/follow/chat"), from: 1, more: [2] },
  scale: { load: () => import("@/content/follow/scale"), from: 0, more: [0, 1] },
};

export const loadRound = keep((id) => ROUNDS[id]!.load().then((m) => m.round));
