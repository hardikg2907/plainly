import { GOAL, longDay } from "./logic";
import { daysBetween } from "@/lib/dates";

const HIGH = 80;

/** The score over time. It steps, because the score moves only on days with a counted answer. */
export function ScoreLine({ points }: { points: { day: string; score: number }[] }) {
  const first = points[0], last = points.at(-1);
  if (!first || !last || first === last || points.every((x) => x.score === 0)) return null;
  const span = Math.max(1, daysBetween(first.day, last.day));
  const x = (day: string) => (100 * daysBetween(first.day, day)) / span;
  const y = (v: number) => 100 - (100 * v) / HIGH;
  const line = points.map((pt, i) => (i ? `H${x(pt.day)}V${y(pt.score)}` : `M0 ${y(pt.score)}`)).join("");
  return (
    <figure>
      <div role="img" aria-label={`Readiness went from ${first.score} on ${longDay(first.day)} to ${last.score} on ${longDay(last.day)}. The goal is ${GOAL}.`} className="relative h-36">
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full overflow-visible">
          <path d={`M0 ${y(GOAL)}H100`} className="stroke-muted-foreground" strokeWidth="1.5" strokeDasharray="5 5" fill="none" vectorEffect="non-scaling-stroke" />
          <path d="M0 100H100" className="stroke-border" strokeWidth="1.5" fill="none" vectorEffect="non-scaling-stroke" />
          <path d={`${line}V100H0Z`} className="fill-accent" />
          <path d={line} className="stroke-foreground" strokeWidth="2.5" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke" />
        </svg>
        <span aria-hidden="true" className="absolute left-0 -translate-y-full pb-1 text-[14px] text-muted-foreground" style={{ top: `${y(GOAL)}%` }}>Goal {GOAL}</span>
        <span aria-hidden="true" className="absolute right-0 size-3 translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground" style={{ top: `${y(last.score)}%` }} />
      </div>
      <figcaption aria-hidden="true" className="mt-2 flex justify-between text-[14px] text-muted-foreground"><span>{longDay(first.day)}</span><span>{longDay(last.day)}</span></figcaption>
    </figure>
  );
}
