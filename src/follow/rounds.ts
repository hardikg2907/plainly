import type { Round } from "@/content/types";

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
  chunk: { load: () => import("@/content/follow/chunk"), from: 3, more: [] },
  hybrid: { load: () => import("@/content/follow/hybrid"), from: 2, more: [] },
  measure: { load: () => import("@/content/follow/measure"), from: 1, more: [] },
  grounded: { load: () => import("@/content/follow/grounded"), from: 1, more: [0, 1] },
  scale: { load: () => import("@/content/follow/scale"), from: 0, more: [0, 1] },
};

const loaded = new Map<string, Promise<Round>>();
/** One promise for each round, so that React can wait for it. A failed one is dropped, and the next visit tries again. */
export function loadRound(id: string) {
  const old = loaded.get(id);
  if (old) return old;
  const next = ROUNDS[id]!.load().then((m) => m.round);
  next.catch(() => loaded.delete(id));
  loaded.set(id, next);
  return next;
}
