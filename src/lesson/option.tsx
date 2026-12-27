import { ArrowRightIcon, CircleCheckIcon, CircleDotIcon, CircleXIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const BOX = "flex w-full items-center gap-3.5 rounded-lg border px-4 py-3 short:py-2 text-left text-[1.0625rem] leading-snug font-medium";

interface Props {
  /** The key that chooses it: a number, or a letter in a question about an order. */
  n: number | string;
  children: ReactNode;
  onClick: () => void;
  /** The place that the reader gave it, in a question about an order. */
  chosen?: number;
}
const PLACES = ["1st", "2nd", "3rd", "4th", "5th", "6th"];
export const placeName = (n: number) => PLACES[n - 1]!;
/** One answer to choose, with its number key at the left. */
export function Option({ n, children, onClick, chosen }: Props) {
  return (
    <button type="button" onClick={onClick} aria-pressed={chosen === undefined ? undefined : chosen > 0}
      className={cn(BOX, "group min-h-14 transition-colors duration-100", chosen ? "border-primary-ink bg-primary-soft" : "border-control-border bg-background hover:border-primary-ink hover:bg-primary-soft active:bg-primary-soft")}>
      {chosen ? <span className="grid h-7 w-10 shrink-0 place-items-center rounded-full bg-primary-ink text-[0.9375rem] font-semibold text-background">{placeName(chosen)}</span>
        : <kbd aria-hidden="true" className={cn("grid h-7 shrink-0 place-items-center rounded-md border border-control-border font-sans text-[0.9375rem] font-medium text-muted-foreground group-hover:border-primary-ink group-hover:text-primary-ink", chosen === undefined ? "w-7" : "w-10")}>{n}</kbd>}
      <span>{children}</span>
    </button>
  );
}

/** An option after the answer: what the reader chose, or what is right. */
export function Marked({ right, label, children, why }: { right: boolean; label: string; children: ReactNode; why?: ReactNode }) {
  const Icon = right ? CircleCheckIcon : CircleXIcon;
  return (
    <div>
      <div data-answer={right ? "" : undefined} className={cn(BOX, "scroll-mb-4 items-start", right ? "border-good bg-good-soft" : "border-bad bg-bad-soft")}>
        <Icon aria-hidden="true" className={cn("mt-px size-[1.375rem] shrink-0", right ? "text-good" : "text-bad")} />
        <div>
          <p className={cn("type-small font-semibold", right ? "text-good" : "text-bad")}>{label}</p>
          <div>{children}</div>
        </div>
      </div>
      {why ? <p className="mt-2.5 text-[1.0625rem] short:mt-1.5 short:text-base short:leading-normal leading-normal text-pretty">{why}</p> : null}
    </div>
  );
}

/** A guess and what came of it. Neither is right or wrong, so both look the same and have quiet signs. */
export function Guessed({ guess, why, came, same }: { guess: ReactNode; why?: ReactNode; came: ReactNode; same: boolean }) {
  const line = (Icon: typeof CircleDotIcon, label: string, text: ReactNode, end = false) => (
    <div data-answer={end ? "" : undefined} className={cn(BOX, "scroll-mb-4 items-start border-control-border bg-panel")}>
      <Icon aria-hidden="true" className="mt-px size-[1.375rem] shrink-0 text-muted-foreground" />
      <div><p className="type-small font-semibold text-muted-foreground">{label}</p><div>{text}</div></div>
    </div>
  );
  return (
    <div data-result="" className="flex scroll-mt-4 scroll-mb-24 flex-col gap-2.5">
      {same ? null : line(CircleDotIcon, "You guessed:", guess)}
      {why ? <p className="text-[1.0625rem] leading-normal text-pretty short:text-base short:leading-normal">{why}</p> : null}
      {line(ArrowRightIcon, same ? "The result, and also your guess:" : "The result:", came, true)}
    </div>
  );
}

/** "Not quite" is kind, and it is as large as "Yes". */
export const Result = ({ right }: { right: boolean }) => <p data-result="" className={cn("type-section scroll-mt-4 scroll-mb-24", right ? "text-good" : "text-bad")}>{right ? "Yes, that is right." : "Not quite."}</p>;
