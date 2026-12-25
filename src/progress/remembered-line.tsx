import { daysBetween } from "@/lib/dates";
import { count, longDay } from "./logic";

/** The remembered questions day by day. It steps, because the count moves only on a return day. */
export function RememberedLine({ points, top }: { points: { day: string; n: number }[]; top: number }) {
  const first = points[0]!, last = points.at(-1)!;
  const span = Math.max(1, daysBetween(first.day, last.day));
  const x = (day: string) => (first === last ? 100 : (100 * daysBetween(first.day, day)) / span);
  const y = (n: number) => 100 - (100 * n) / top;
  const line = points.map((pt, i) => (i ? `H${x(pt.day)}V${y(pt.n)}` : `M${first === last ? 0 : x(pt.day)} ${y(pt.n)}${first === last ? "H100" : ""}`)).join("");
  const marks = [...new Set([0, Math.round(top / 2), top])];
  return (
    <figure className="flex h-full flex-col">
      <div role="img" aria-label={`Remembered questions: ${points.map((pt) => `${pt.n} on ${longDay(pt.day)}`).join(", ")}.`} className="grid min-h-40 flex-1 grid-cols-[1.5rem_1fr] pr-14">
        <div aria-hidden="true" className="type-small relative text-muted-foreground">{marks.map((m) => <span key={m} className="absolute -translate-y-1/2" style={{ top: `${y(m)}%` }}>{m}</span>)}</div>
        <div className="relative">
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" fill="none">
            {marks.map((m) => <path key={m} d={`M0 ${y(m)}H100`} className="stroke-border" vectorEffect="non-scaling-stroke" />)}
            <path d={`${line}V100H0Z`} className="fill-primary-soft" />
            <path d={line} className="stroke-ring" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <span aria-hidden="true" className="absolute left-full flex -translate-x-[0.3125rem] -translate-y-1/2 items-center gap-2" style={{ top: `${y(last.n)}%` }}><span className="size-2.5 rounded-full bg-ring" /><b className="type-row">{last.n}</b></span>
        </div>
      </div>
      <figcaption aria-hidden="true" className="type-small mt-3 flex justify-between pr-14 pl-6 text-muted-foreground"><span>{longDay(first.day)}</span>{first === last ? null : <span>{longDay(last.day)}</span>}</figcaption>
      <p className="sr-only">The most is {count(top, "question")}.</p>
    </figure>
  );
}
