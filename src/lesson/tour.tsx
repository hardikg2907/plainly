import { type ReactNode, useRef } from "react";
import type { NodeId, Panel, Pipe } from "@/content/types";
import { PipeDiagram, useShort } from "./pipe";
import { layoutOf, NAMES } from "./pipe-layout";
import { now } from "./scenes/shapes";
import { useRoom } from "./use-room";

/** One question on its way through the whole diagram. A card under the marked box shows what stands in it. */
export function Tour({ pipe, used, card, children }: { pipe: Pipe; used: NodeId[]; card?: Extract<Panel, { p: "stop" }>; children?: ReactNode }) {
  const holder = useRef<HTMLDivElement>(null);
  const { width } = useRoom(holder, 724);
  const { at, narrow } = layoutOf(used, width, useShort(), false);
  const x = (pipe.focus && at[pipe.focus]?.x) ?? width / 2;
  // The upper row has other boxes under it, so a line from there would cross them.
  const low = pipe.focus !== undefined && at[pipe.focus] !== undefined && at[pipe.focus]!.y >= at.question!.y;
  // Without its line, the name of the box says what the card belongs to.
  const title = card?.title ?? (low || !pipe.focus ? undefined : NAMES[pipe.focus]);
  return (
    <div ref={holder}>
      <PipeDiagram pipe={pipe} used={used} marked />
      {card || children ? (
        <div key={pipe.focus} {...now(true)} className="lesson-stop sc-fade relative pt-6 text-[1.125rem]" style={{ "--x": `${x / 16}rem` } as React.CSSProperties}>
          {narrow || !low ? null : <span aria-hidden="true" className="absolute top-0 left-(--x) h-6 w-[1.5px] bg-primary-ink" />}
          <div className="lesson-card rounded-lg border border-primary-ink bg-card px-5 py-3.5">
            {title ? <p className="type-label mb-1 text-muted-foreground">{title}</p> : null}
            {card ? <ul className="flex flex-col gap-1 font-medium">{card.lines.map((l) => <li key={l}>{l}</li>)}</ul> : children}
          </div>
        </div>
      ) : null}
    </div>
  );
}
