import { type ReactNode, useRef } from "react";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { readable, useRoom } from "../use-room";

interface Props {
  /** The place of the drawing in its own units, as in `viewBox`. */
  view: { width: number; height: number; top?: number };
  label: string;
  className?: string;
  /** Gets `text`, which makes a font size of the drawing larger where the drawing is so small that nobody can read it. */
  children: (text: (size: number) => number) => ReactNode;
}
/** A drawing that fills the width of its place, so its text shrinks with it. */
export function Sketch({ view: { width, height, top = 0 }, label, className, children }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const room = useRoom(holder, width);
  // The edge takes 2 px of the width.
  const pxPerUnit = (room.width * room.scale - 2) / width;
  // A phone has no space for larger names in these drawings.
  const stacked = useMedia(STACKED);
  return (
    <div ref={holder}>
      <svg viewBox={`0 ${top} ${width} ${height}`} role="img" aria-label={label} className={cn("w-full rounded-lg border bg-card font-sans", className)}>
        {children((size) => (stacked ? size : readable(size, pxPerUnit)))}
      </svg>
    </div>
  );
}
