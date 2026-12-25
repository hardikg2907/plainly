import { RepeatIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { IconButton } from "@/components/icon-button";
import { RichText } from "@/components/rich-text";
import type { ShowStep } from "@/content/types";
import { plain } from "@/lib/markup";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { whenStill } from "./stage";

export const Replay = (props: { className?: string; onClick: () => void }) => <IconButton label="Play again" {...props}><RepeatIcon /></IconButton>;
/** The two parts of a thought. */
export const partsOf = (say: string) => say.split("\n");

interface Props {
  step: ShowStep;
  beat: number;
  still: boolean;
  /** The title takes focus when a step begins. */
  id?: string;
  onReplay?: () => void;
}
/** One thought. The old words leave, the picture moves, and when it stands still, the new words come. */
export function ShowText({ step, beat, still, id, onReplay }: Props) {
  const now = step.beats[beat]!, before = still ? undefined : step.beats[beat - 1];
  const root = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(-1);
  const stacked = useMedia(STACKED);
  const waits = !still && ready !== beat;
  useEffect(() => {
    if (!waits) return;
    return whenStill(root.current?.closest(".lesson-sides")?.querySelector("[data-moves]") ?? null, () => setReady(beat));
  }, [waits, beat]);
  return (
    <div ref={root} className="lesson-thought">
      {/* A picture on a phone needs its whole width, and the line of the title has room. */}
      {stacked && onReplay ? <Replay className="absolute top-1.5 right-2 z-1" onClick={onReplay} /> : null}
      <h2 tabIndex={-1} id={id} className="lesson-over">{step.title}</h2>
      <div className="relative">
        {waits && before ? <div key={`old ${beat}`} aria-hidden="true" className="lesson-say absolute inset-x-0 top-0 animate-fade-out">{partsOf(before.say).map((t) => <p key={t}><RichText text={t} words={false} /></p>)}</div> : null}
        {/* A screen reader gets the words at once. */}
        <div key={beat} data-say="" data-waits={waits ? "" : undefined} className={cn("lesson-say", waits ? "opacity-0" : !still && "animate-words")}>{partsOf(now.say).map((t) => <p key={t}><RichText text={t} /></p>)}</div>
      </div>
      <p aria-live="polite" className="sr-only">{beat > 0 ? `${plain(now.say)} The picture: ${now.pic}` : ""}</p>
    </div>
  );
}
