import { CircleCheckIcon, CircleXIcon } from "lucide-react";
import type { ReactNode } from "react";
import { RichText } from "@/components/rich-text";
import { cn } from "@/lib/utils";

export const Prose = ({ lines, className }: { lines: string[]; className?: string }) => (
  <div className={cn("flex flex-col gap-3", className)}>{lines.map((t) => <p key={t} className="prose-teach"><RichText text={t} /></p>)}</div>
);

/** Without `right`, the reader asked to see the answer, so it is not marked. */
export function Verdict({ right, title, children }: { right?: boolean; title: string; children?: ReactNode }) {
  return (
    <div className={cn("animate-fade rounded-[0.625rem] border px-4 py-3.5", right === undefined ? "bg-background" : right ? "border-good/40 bg-good-soft" : "border-bad/40 bg-bad-soft")}>
      <p className={cn("flex items-start gap-2 font-semibold", right === undefined ? null : right ? "text-good" : "text-bad")}>{right === undefined ? null : right ? <CircleCheckIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0" /> : <CircleXIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />}{title}</p>
      {children ? <div className="mt-1 text-[1rem] leading-normal">{children}</div> : null}
    </div>
  );
}

/** The button of a hint leaves when it is pressed, so the keyboard goes on from the hint. */
const takeFocus = (el: HTMLElement | null) => el?.focus();
export const Hint = ({ text, focus }: { text: string; focus?: boolean }) => (
  <p ref={focus ? takeFocus : undefined} tabIndex={focus ? -1 : undefined} className="animate-under outline-none rounded-[0.625rem] border bg-panel px-4 py-3 text-[1rem] text-muted-foreground"><b className="font-semibold">Hint.</b> <RichText text={text} /></p>
);
