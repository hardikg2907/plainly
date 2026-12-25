import { type ComponentType, useEffect, useRef, useState } from "react";
import { useLoadFailure } from "@/components/error-boundary";
import type { Lesson, Pipe } from "@/content/types";
import { whenIdle } from "@/lib/idle";
import type { OverProps } from "./over";
import type { LessonPart } from "./parts";

export type Shown =
  /** The thoughts of one idea again, next to its question. */
  | { kind: "again"; lesson: Lesson; step: number }
  /** The diagram, with the box that this part is about. */
  | { kind: "system"; lesson: Lesson; pipe?: Pipe }
  /** Every part, and the thoughts of the part on screen up to `read`. */
  | { kind: "read"; lesson: Lesson; here: number; seen: number; why: string; read?: { step: number; beat: number }; onJump: (part: LessonPart) => void; onRead?: (step: number, beat: number) => void };

let Over: ComponentType<OverProps> | undefined;
export const loadOver = () => import("./over").then((m) => { Over = m.default; });

/** A panel over the lesson. Its code comes when the page is quiet, or with the first press. */
export function useOver() {
  const [shown, setShown] = useState<Shown | null>(null);
  const [open, setOpen] = useState(false);
  const from = useRef<HTMLElement | null>(null);
  const fail = useLoadFailure();
  useEffect(() => whenIdle(loadOver), []);
  const show = (next: Shown) => {
    from.current = document.activeElement as HTMLElement | null;
    const ready = () => { setShown(next); setOpen(true); };
    if (Over) ready();
    else loadOver().then(ready, fail);
  };
  return { show, panel: shown && Over ? <Over shown={shown} open={open} onClose={() => setOpen(false)} from={from} /> : null };
}
