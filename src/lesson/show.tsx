import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import type { ShowStep } from "@/content/types";
import { plain } from "@/lib/markup";
import { cn } from "@/lib/utils";

interface Props {
  step: ShowStep;
  beat: number;
  onNext: () => void;
  /** The keyboard: finish the movement first, then go on. */
  onEnter: () => void;
}

export function ShowText({ step, beat, onNext, onEnter }: Props) {
  const total = step.beats.length;
  const now = step.beats[beat]!;
  return (
    <div className="flex animate-fade flex-col gap-4">
      <h2 tabIndex={-1} id="ask" className="max-w-[24em] font-serif text-[26px] leading-snug font-medium min-[900px]:text-[28px]">{step.title}</h2>
      <ol className="flex flex-col gap-3">
        {step.beats.map((b, i) => (
          // The space for later sentences is kept on a laptop, so the button never jumps.
          <li key={b.say} aria-current={i === beat ? "step" : undefined}
            className={cn("prose-teach", i < beat && "text-muted-foreground transition-colors duration-300 max-[899px]:hidden", i === beat && "sc-in", i > beat && "invisible max-[899px]:hidden")}>
            <RichText text={b.say} />
          </li>
        ))}
      </ol>
      <p aria-live="polite" className="sr-only">{beat > 0 ? `${plain(now.say)} The picture: ${now.pic}` : ""}</p>
      <div className="mt-1 flex items-center gap-5">
        <Button aria-keyshortcuts="Enter" onClick={(e) => (e.detail === 0 ? onEnter() : onNext())}>Continue</Button>
        {total > 1 ? <p className="flex gap-1.5">
          <span className="sr-only">Part {beat + 1} of {total}</span>
          {step.beats.map((b, i) => <span key={b.say} aria-hidden="true" className={cn("size-2 rounded-full border border-foreground", i <= beat && "bg-foreground")} />)}
        </p> : null}
      </div>
    </div>
  );
}
