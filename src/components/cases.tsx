import { useEffect, useEffectEvent, useRef } from "react";
import { AskText } from "@/components/ask-text";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import type { Check } from "@/content/types";
import { mixed } from "@/lesson/logic";
import { Marked, Option, Result } from "@/lesson/option";
import { seen, showResult } from "@/lesson/seen";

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
  /** The button under an answered case. Left out where the page has a bottom bar with that button. */
  button?: string;
}

/** One case at a time, marked by the site. It holds no state, so a reload cannot give a second try. */
export function Cases({ cases, picks, at, onPick, onNext, button }: Props) {
  const c = cases[at]!;
  const pick = picks[at];
  const open = pick === undefined;
  const shown = order(c);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), [c.id]);
  useEffect(() => { if (!open) showResult(); }, [open, c.id]);
  const next = () => { if (seen()) onNext(); };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.repeat || t.closest("input, textarea, [role=dialog]")) return;
    const n = Number(e.key);
    if (open && n >= 1 && n <= shown.length) onPick(shown[n - 1]!);
    // A focused button or link handles Enter by itself.
    else if (!open && e.key === "Enter" && !t.closest("button, a, summary")) next();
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
    <section aria-label={`Case ${at + 1} of ${cases.length}`} className="flex max-w-2xl flex-col gap-5">
      <div>
        <p className="type-label mb-2 font-medium text-muted-foreground">Case {at + 1} of {cases.length}</p>
        <h2 ref={heading} tabIndex={-1} className="type-section text-pretty min-[900px]:text-[1.5625rem]"><AskText text={c.ask} /></h2>
      </div>
      {open ? (
        <ul key={c.id} className="flex animate-fade flex-col gap-2.5">
          {shown.map((i, n) => <li key={i}><Option n={n + 1} onClick={() => onPick(i)}><RichText text={c.options[i]!.text} words={false} /></Option></li>)}
        </ul>
      ) : null}
      <div aria-live="polite" className={open ? "hidden" : "flex animate-fade flex-col gap-4"}>
        {open ? null : (
          <>
            <Result right={right} />
            <Marked right={right} label="You chose" why={<RichText text={c.options[pick]!.why} />}><RichText text={c.options[pick]!.text} words={false} /></Marked>
            {right ? null : <Marked right label="The answer" why={<RichText text={c.options[c.ok]!.why} />}><RichText text={c.options[c.ok]!.text} words={false} /></Marked>}
          </>
        )}
      </div>
      {open || !button ? null : <div><Button size="lg" autoFocus onClick={next}>{button}</Button></div>}
    </section>
  );
}
