import { RepeatIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { IconButton } from "@/components/icon-button";
import { RichText, unbroken } from "@/components/rich-text";
import type { ShowStep } from "@/content/types";
import { calculation } from "@/lib/markup";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { whenStill } from "./stage";

export const Replay = (props: { className?: string; onClick: () => void }) => <IconButton label="Play again" {...props}><RepeatIcon /></IconButton>;
/** The two parts of a thought. */
export const partsOf = (say: string) => say.split("\n");
/** A line of a thought. A calculation on its own line shows its result. */
function Line({ text, words }: { text: string; words?: boolean }) {
  const sum = calculation(text);
  return sum ? <p className="lesson-sum">{unbroken(sum[0])}{"\u00a0"}<strong>{sum[1]}</strong></p> : <p><RichText text={text} words={words} /></p>;
}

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
      <div aria-live="polite" className="relative">
        {waits && before ? <div key={`old ${beat}`} aria-hidden="true" className="lesson-say absolute inset-x-0 top-0 animate-fade-out">{partsOf(before.say).map((t) => <Line key={t} text={t} words={false} />)}</div> : null}
        {/* A screen reader gets the words at once. */}
        <div key={beat} data-say="" data-waits={waits ? "" : undefined} className={cn("lesson-say", waits ? "opacity-0" : !still && "animate-words")}>{partsOf(now.say).map((t) => <Line key={t} text={t} />)}</div>
        <p key={`picture ${beat}`} className="sr-only">The picture: {now.pic}</p>
      </div>
    </div>
  );
}
