import type { Panel, Round, Step } from "@/content/types";

const has = (p: Panel | undefined): p is Panel => p !== undefined;
/** Every panel that a lesson can show. */
export const panelsOf = (steps: Step[]) => steps.flatMap((s) => (s.kind === "show" ? [s.panel, ...s.beats.map((b) => b.panel)] : [s.panel, s.panelAfter])).filter(has);
export const panelsOfRound = (round: Round) => round.map((f) => f.fact?.panel).filter(has);
