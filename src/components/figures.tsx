import type { ReactNode } from "react";
import { LargeFrame, SmallFrame } from "./figure-frames";

// For the pages that can show any lesson. A lesson page loads its own drawing only, with own-figure.ts.
const files = import.meta.glob<{ small: ReactNode; large: ReactNode }>("./figures/*.tsx", { eager: true });
const of = (lesson: string) => files[`./figures/${lesson}.tsx`];

export const Figure = ({ lesson, className }: { lesson: string; className?: string }) => <SmallFrame className={className}>{of(lesson)?.small}</SmallFrame>;
export const LargeFigure = ({ lesson, className }: { lesson: string; className?: string }) => <LargeFrame className={className}>{of(lesson)?.large}</LargeFrame>;
