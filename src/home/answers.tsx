import { useRef, useState } from "react";
import { STILL } from "@/lib/media";
import { cn } from "@/lib/utils";
import { COLUMNS, QUESTION, RUNS, WITH, WITHOUT } from "./answers.data";

const RIGHT = 1;
/** Dots side by side in each column, and where each column starts, in hundredths of the width. */
const WIDE = [6, 6, 2, 2], LEFT = [0, 33, 66, 81];
interface Dot { col: number; slot: number }
const place = ({ col, slot }: Dot) => ({ x: LEFT[col]!, across: slot % WIDE[col]!, up: Math.floor(slot / WIDE[col]!) });
const css = (x: number, across: number, up: number) => `translate(calc(${x}cqw + ${across} * var(--dot)), calc(${-up} * var(--dot)))`;
const at = (d: Dot) => { const { x, across, up } = place(d); return css(x, across, up); };

const FIRST: Dot[] = WITHOUT.flatMap((n, col) => Array.from({ length: n }, (_, slot) => ({ col, slot })));
/** The dots that can stay keep their places. The others go to the columns that have room. */
function move(dots: Dot[], counts: number[]): Dot[] {
  const next = counts.map((n, col) => Math.min(n, dots.filter((d) => d.col === col).length));
  return dots.map((d) => {
    if (d.slot < counts[d.col]!) return d;
    const col = counts.findIndex((n, c) => next[c]! < n);
    return { col, slot: next[col]!++ };
  });
}

/** One switch gives the model the right page, and its 50 answers move to other columns. */
export function Answers() {
  const [on, setOn] = useState(false), [dots, setDots] = useState(FIRST);
  const stage = useRef<HTMLDivElement>(null);
  const flip = () => {
    const next = move(dots, on ? WITHOUT : WITH), parts = stage.current?.children;
    if (parts && "animate" in Element.prototype && !matchMedia(STILL).matches) {
      dots.forEach((d, i) => {
        const to = next[i]!;
        if (d === to) return;
        const a = place(d), b = place(to), high = Math.min(7.1 - (i % 4) * 0.35, Math.max(a.up, b.up) + 2.6 + (i % 5) * 0.5);
        parts[i]!.animate([
          { transform: at(d), easing: "cubic-bezier(.2,.6,.4,1)" },
          { transform: css((a.x + b.x) / 2, (a.across + b.across) / 2, high), offset: 0.48, easing: "cubic-bezier(.6,0,.8,.4)" },
          { transform: at(to) },
        ], { duration: 760, delay: ((i * 53) % 50) * 9, fill: "backwards" });
      });
    }
    setDots(next);
    setOn(!on);
  };
  const right = (on ? WITH : WITHOUT)[RIGHT];
  return (
    <div className="min-w-0">
      <p className="inline-block rounded-[1.25rem] rounded-bl-md bg-white px-5 py-3.5 text-[1.375rem] leading-[1.3] font-semibold tracking-[-0.018em] text-hero-primary-foreground max-[699px]:text-[1.125rem]">{QUESTION}</p>
      <button type="button" role="switch" aria-checked={on} onClick={flip} className="answers-switch mt-6"><i aria-hidden="true" />Give the model our returns page</button>
      <p className={cn("answers-page", on && "is-on")} aria-hidden={!on}>Refund policy: <mark>Opened headphones and earbuds have a shorter window of 14 days</mark>, because we cannot resell them.</p>
      <p aria-live="polite" className="mt-3 flex items-baseline gap-3 text-[1.625rem] leading-none font-bold tracking-[-0.022em]"><b className="text-[5rem] tracking-[-0.05em]">{right}</b> of {RUNS} answers are right</p>
      <div className="answers-room" aria-hidden="true">
        <div ref={stage} className="answers-stage">{dots.map((d, i) => <span key={i} data-right={d.col === RIGHT || undefined} style={{ transform: at(d) }} />)}</div>
        <div className="answers-base">{COLUMNS.map((c, i) => <span key={c} className={cn(i === RIGHT && "font-bold text-white")} style={{ left: `${LEFT[i]}cqw` }}>{c}</span>)}</div>
      </div>
      <p className="mt-4 text-hero-muted">We asked a small model the same question {RUNS} times, without the page and with it.</p>
    </div>
  );
}
