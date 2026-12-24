import { useEffect, useEffectEvent, useRef } from "react";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import type { Check } from "@/content/checks";
import { mixed } from "@/lesson/logic";
import { cn } from "@/lib/utils";

const option = "flex w-full items-center gap-3 rounded-[24px] border-[1.5px] border-foreground px-4 py-2.5 text-left text-[16px] leading-snug font-medium hover:bg-accent";

/** The places of the options in a mixed order, which stays the same for the same case. */
const order = (c: Check) => { const texts = c.options.map((o) => o.text); return mixed(texts).map((t) => texts.indexOf(t)); };

interface Props {
  cases: Check[];
  /** The chosen option of each answered case, as its place in the content. */
  picks: number[];
  /** The case on screen. */
  at: number;
  onPick: (option: number) => void;
  onNext: () => void;
  /** The button after the last case. */
  last: string;
}

/** One case at a time, marked by the site. It holds no state, so a reload cannot give a second try. */
export function Cases({ cases, picks, at, onPick, onNext, last }: Props) {
  const c = cases[at]!;
  const pick = picks[at];
  const open = pick === undefined;
  const shown = order(c);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), [c.id]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.repeat || t.closest("input, textarea, [role=dialog]")) return;
    const n = Number(e.key);
    if (open && n >= 1 && n <= shown.length) onPick(shown[n - 1]!);
    // A focused button or link handles Enter by itself.
    else if (!open && e.key === "Enter" && !t.closest("button, a, summary")) onNext();
    else return;
    e.preventDefault();
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const right = pick === c.ok;
  return (
    <section aria-label={`Case ${at + 1} of ${cases.length}`} className="flex max-w-2xl flex-col gap-4">
      <p className="text-[14px] text-muted-foreground">Case {at + 1} of {cases.length}</p>
      <h2 ref={heading} tabIndex={-1} className="font-serif text-[22px] leading-snug font-medium min-[900px]:text-[26px]"><RichText text={c.ask} /></h2>
      {open ? (
        <ul key={c.id} className="flex animate-fade flex-col gap-2.5">
          {shown.map((i, n) => (
            <li key={i}>
              <button type="button" className={option} onClick={() => onPick(i)}>
                <kbd aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-muted font-sans text-[13px] text-muted-foreground">{n + 1}</kbd>
                <span><RichText text={c.options[i]!.text} words={false} /></span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div aria-live="polite" className="flex flex-col gap-3">
        {open ? null : (
          <>
            <div className={cn("animate-fade rounded-[10px] px-4 py-3", right ? "bg-good-soft" : "bg-bad-soft")}>
              <p className={cn("font-semibold", right ? "text-good" : "text-bad")}>{right ? "✓ Yes, that is right." : "✕ Not quite."}</p>
              <p className="mt-1 text-[14px] text-muted-foreground">You chose: <RichText text={c.options[pick]!.text} words={false} /></p>
              <p className="mt-1 font-serif text-[17px] leading-normal"><RichText text={c.options[pick]!.why} /></p>
            </div>
            {right ? null : (
              <div className="border-l-[3px] border-good pl-4">
                <p className="font-semibold">The answer: <RichText text={c.options[c.ok]!.text} words={false} /></p>
                <p className="mt-1 font-serif text-[17px] leading-normal"><RichText text={c.options[c.ok]!.why} /></p>
              </div>
            )}
          </>
        )}
      </div>
      {open ? null : <div><Button autoFocus onClick={onNext}>{at + 1 < cases.length ? "Next case" : last}</Button></div>}
    </section>
  );
}
