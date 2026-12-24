import { dayKey } from "./dates";
import { type Draft, saveDraft, useSelect } from "./store";

/** The saved attempt under this key, or a new one. `change` saves at once. */
export function useAttempt(key: string, set: number) {
  const saved = useSelect((p) => p.drafts[key]);
  const draft: Draft = saved ?? { day: dayKey(), stage: "write", text: "", set, picks: [], at: 0 };
  const change = (next: Partial<Draft>) => saveDraft(key, { ...draft, ...next });
  return [draft, change] as const;
}
