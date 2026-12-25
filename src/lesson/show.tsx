import { RepeatIcon } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { IconButton } from "@/components/icon-button";
import { RichText } from "@/components/rich-text";
import type { ShowStep } from "@/content/types";
import { plain } from "@/lib/markup";
import { cn } from "@/lib/utils";

/** The text stands in the middle, so a new sentence moves the earlier ones up. They glide there, and the reader does not lose the line. */
function useGlide(beat: number, still: boolean) {
  const root = useRef<HTMLDivElement>(null);
  const tops = useRef(new Map<Element, number>());
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const quick = still || typeof el.animate !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now = new Map<Element, number>();
    for (const part of el.querySelectorAll<HTMLElement>("[data-line]")) {
      now.set(part, part.offsetTop);
      const from = tops.current.get(part);
      if (quick || from === undefined || Math.abs(from - part.offsetTop) < 1) continue;
      part.animate([{ transform: `translateY(${from - part.offsetTop}px)` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" });
    }
    tops.current = now;
    // On a low screen the newest sentence can be under the edge.
    el.querySelector("[aria-current]")?.scrollIntoView?.({ block: "nearest" });
  }, [beat, still]);
  return root;
}

export const Replay = (props: { className?: string; onClick: () => void }) => <IconButton label="Play again" {...props}><RepeatIcon /></IconButton>;

interface Props {
  step: ShowStep;
  beat: number;
  still: boolean;
  /** On a phone the button stands next to the title, where it does not cover the picture. */
  onReplay?: () => void;
}
export function ShowText({ step, beat, still, onReplay }: Props) {
  const now = step.beats[beat]!;
  const root = useGlide(beat, still);
  return (
    <div ref={root} className="relative animate-fade">
      {onReplay ? <Replay className="absolute -top-2 -right-2" onClick={onReplay} /> : null}
      <h2 data-line tabIndex={-1} id="ask" className="type-step lesson-title mb-7 text-balance max-[899px]:pr-10">{step.title}</h2>
      <ol className="flex flex-col gap-4">
        {step.beats.slice(0, beat + 1).map((b, i) => (
          <li key={b.say} data-line aria-current={i === beat ? "step" : undefined} className={cn("text-pretty", i < beat ? "type-teach text-muted-foreground max-[899px]:hidden" : "type-now", i === beat && !still && "sc-in")}>
            <RichText text={b.say} />
          </li>
        ))}
      </ol>
      <p aria-live="polite" className="sr-only">{beat > 0 ? `${plain(now.say)} The picture: ${now.pic}` : ""}</p>
    </div>
  );
}
