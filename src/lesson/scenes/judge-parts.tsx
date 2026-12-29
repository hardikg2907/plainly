import { CheckIcon, PencilIcon, XIcon } from "lucide-react";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { now, range, Say, wait } from "./shapes";

// The signs of the lesson on the LLM judge. A grade is a square tag with a pencil. A verdict is the word that a model wrote, in the bubble of a model.
// Our small model is solid and stands first. The second small model is striped and stands second.

/** The grade of a reply. With no `pass` it stands for either grade. `count` is for a number of grades. */
export const Grade = ({ pass, word = pass ? "pass" : "fail", count, className, ms }: { pass?: boolean; word?: ReactNode; count?: boolean; className?: string; ms?: number }) => (
  <span className={cn("t-small inline-flex items-center gap-[0.3em] rounded-[0.15em] border border-l-[0.35em] px-[0.4em] font-semibold whitespace-nowrap", pass === undefined ? "border-muted-foreground bg-card" : pass ? "border-good bg-good-soft" : "border-bad bg-bad-soft", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <PencilIcon aria-hidden="true" className="size-[0.85em] shrink-0" />{count ? null : "grade: "}{word}
    {pass === undefined ? null : pass ? <CheckIcon aria-hidden="true" strokeWidth={3} className="size-[0.95em] shrink-0 text-good" /> : <XIcon aria-hidden="true" strokeWidth={3} className="size-[0.95em] shrink-0 text-bad" />}
  </span>
);

const BUBBLE = "rounded-xl rounded-br-[0.1875rem] border-[1.5px] border-foreground";

/** The verdict of a judge. `right` says if it matches the grade. */
export const Verdict = ({ word, right, label = "verdict", className, ms }: { word: ReactNode; right?: boolean; label?: ReactNode; className?: string; ms?: number }) => (
  <span className={cn("inline-flex items-center gap-[0.5em]", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <span className={cn("t-small inline-flex items-center gap-[0.4em] bg-card px-[0.6em] whitespace-nowrap", BUBBLE)}>
      {label ? <span className="text-muted-foreground">{label}</span> : null}<b className="font-mono font-semibold">{word}</b>
    </span>
    {right === undefined ? null : <Say tone={right ? "ok" : "bad"} className="t-small gap-[0.2em]">{right ? "right" : "wrong"}</Say>}
  </span>
);

const STRIPES: CSSProperties = { backgroundImage: "repeating-linear-gradient(135deg, var(--foreground) 0 2px, transparent 2px 5px)" };
const tint = (share: number): CSSProperties => ({ backgroundColor: `color-mix(in srgb, var(--foreground) ${share}%, transparent)` });
/** The look of a bar or a band of one model. A band is lighter, so that a mark on it can be seen. */
export const fillOf = (second?: boolean, band?: boolean): CSSProperties => (second ? { ...STRIPES, backgroundColor: "var(--card)" } : tint(band ? 40 : 70));
/** The look of a range that belongs to no model. */
export const SAY_FILL = tint(22);

/** The name of a model, with the look that its bars have. */
export const Who = ({ second, children, className }: { second?: boolean; children?: ReactNode; className?: string }) => (
  <span className={cn("t-small inline-flex items-center gap-[0.35em] text-left font-semibold", className)}>
    <i aria-hidden="true" className="inline-block size-[0.8em] shrink-0 rounded-[0.15em] border border-foreground" style={fillOf(second)} />
    {children ?? (second ? "second small model" : "our small model")}
  </span>
);

/** One verdict for each reply, when there are many: filled is PASS and empty is FAIL. */
export const Verdicts = ({ list, columns, ms = 0, step = 30, className }: { list: boolean[]; columns: number; ms?: number; step?: number; className?: string }) => (
  <span aria-hidden="true" className={cn("grid w-full gap-[0.25em]", className)} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
    {list.map((pass, i) => <i key={i} className={cn("sc-in block h-[1.1em]", BUBBLE, "rounded-md rounded-br-none", pass ? "bg-foreground" : "bg-card")} style={wait(ms + i * step)} />)}
  </span>
);
export const VerdictKey = ({ pass, fail }: { pass: ReactNode; fail: ReactNode }) => (
  <p className="t-small flex flex-wrap justify-center gap-x-[1.2em]">
    {([[true, "PASS", pass], [false, "FAIL", fail]] as const).map(([filled, word, count]) => (
      <span key={word} className="flex items-center gap-[0.4em]"><i aria-hidden="true" className={cn("inline-block size-[0.9em] rounded-md rounded-br-none border-[1.5px] border-foreground", filled && "bg-foreground")} /><b className="font-mono font-semibold">{word}</b> {count}</span>
    ))}
  </p>
);

/** A pile of replies, seen from the side. */
export const Stack = ({ n, ms = 0, step = 40, className }: { n: number; ms?: number; step?: number; className?: string }) => (
  <span aria-hidden="true" className={cn("flex w-[8em] flex-col-reverse gap-[2px]", className)}>
    {range(n).map((i) => <i key={i} className="sc-in block h-[0.4em] rounded-[2px] border border-muted-foreground bg-card" style={wait(ms + i * step)} />)}
  </span>
);

/** The thing that judges. */
export const Judge = ({ children = "LLM judge", on, className, ms }: { children?: ReactNode; on?: boolean; className?: string; ms?: number }) => (
  <div {...now(!!on)} className={cn("t-small rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.9em] py-[0.2em] text-center font-semibold", on && "border-[2.5px] border-foreground bg-accent", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</div>
);

/* ---------- the four fields ---------- */
export type Row = "good" | "bad";
const CELL_WORDS = { good: ["passed", "stopped"], bad: ["passed", "caught"] } as const;

/**
 * Good or bad by the grade, and passed or failed by the verdict. Each field has the same place every time.
 * `counts` holds [passed, failed] for each row. `rates` stands next to the rows. `lit` marks the fields that the words speak about.
 */
export function Fields({ counts, lit, rates }: { counts: Record<Row, readonly [number, number]>; lit?: (row: Row, pass: boolean) => boolean; rates?: Partial<Record<Row, ReactNode>> }) {
  return (
    <table className="mx-auto border-separate text-center tabular-nums" style={{ borderSpacing: "0.25em" }}>
      <thead>
        <tr>
          <td />
          {["PASS", "FAIL"].map((word) => <th key={word} scope="col" className="font-normal"><Verdict word={word} label={null} /></th>)}
          {rates ? <td /> : null}
        </tr>
      </thead>
      <tbody>
        {(["good", "bad"] as const).map((row) => (
          <tr key={row}>
            <th scope="row" className="pr-[0.2em] text-right font-normal"><Grade pass={row === "good"} word={row} /></th>
            {counts[row].map((n, i) => {
              const on = !!lit?.(row, !i);
              return (
                <td key={i} {...now(on)} className={cn("w-[4.6em] rounded-md border bg-card px-[0.2em] py-[0.2em] leading-tight", on && "border-[2.5px] border-foreground bg-accent")}>
                  <b className="block text-[1.3em] font-semibold">{n}</b><span className="t-small">{CELL_WORDS[row][i]}</span>
                </td>
              );
            })}
            {rates ? <td className="t-small pl-[0.3em] text-left font-semibold">{rates[row]}</td> : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ---------- a line from 0 to 100% ---------- */
/** A label whose middle, or one end, stands at `x`. */
export const At = ({ x, side = "middle", children, className }: { x: number; side?: "middle" | "start" | "end"; children: ReactNode; className?: string }) => (
  <p className={cn("t-small absolute bottom-0 font-semibold whitespace-nowrap", side === "middle" && "-translate-x-1/2", side === "end" && "-translate-x-full", className)} style={{ left: `${100 * x}%` }}>{children}</p>
);
/** A mark that stands exactly at `x`, as a triangle with its point on the line. */
export const Point = ({ x, up, className, ms }: { x: number; up?: boolean; className?: string; ms?: number }) => (
  <svg data-mark={x} aria-hidden="true" viewBox="0 0 10 8" className={cn("absolute w-[0.9em] -translate-x-1/2", up ? "top-0" : "bottom-0", ms !== undefined && "sc-fade", className)} style={{ left: `${100 * x}%`, ...(ms === undefined ? {} : wait(ms)) }}>
    <path d={up ? "M0 8h10L5 0z" : "M0 0h10L5 8z"} fill="currentColor" />
  </svg>
);
/** A limit on a line: a bar across it at `x`. */
export const Limit = ({ x, ms }: { x: number; ms?: number }) => <i data-mark={x} aria-hidden="true" className={cn("absolute -inset-y-[0.35em] w-[3px] -translate-x-1/2 bg-foreground", ms !== undefined && "sc-fade")} style={{ left: `${100 * x}%`, ...(ms === undefined ? {} : wait(ms)) }} />;
/** A range on a line, from `from` to `to`. */
export const Band = ({ from, to, fill, className, ms }: { from: number; to: number; fill?: CSSProperties; className?: string; ms?: number }) => (
  <i data-from={from} data-to={to} aria-hidden="true" className={cn("absolute inset-y-[0.25em] rounded-[2px] border border-foreground", ms !== undefined && "sc-bar", className)} style={{ left: `${100 * from}%`, width: `${100 * (to - from)}%`, ...fill, ...(ms === undefined ? {} : wait(ms)) }} />
);
/**
 * A line from 0 to 100%, or to `end` where a result can leave that range. `above` and `below` have the width of the line, so a mark stands at its place.
 */
export function Line({ name, above, children, below, ends = ["0%", "100%"], tall }: { name?: ReactNode; above?: ReactNode; children?: ReactNode; below?: ReactNode; ends?: [ReactNode, ReactNode] | null; tall?: boolean }) {
  return (
    <div className="w-full">
      {name ? <div className="t-small text-left font-semibold">{name}</div> : null}
      <div className="px-[0.6em]">
        {above ? <div className="relative h-[2em] px-px">{above}</div> : <div className="h-[0.5em]" />}
        <div data-scale className={cn("relative w-full border border-foreground bg-card", tall ? "h-[2em]" : "h-[1.4em]")}>{children}</div>
        {below ? <div className="relative h-[1.35em] px-px">{below}</div> : null}
        {ends ? <p className="t-small flex justify-between pt-[0.1em] text-muted-foreground"><span>{ends[0]}</span><span>{ends[1]}</span></p> : null}
      </div>
    </div>
  );
}

/** A flow from left to right. */
export const Across = ({ parts, className }: { parts: ReactNode[]; className?: string }) => (
  <div className={cn("flex w-full items-center justify-center gap-[0.35em]", className)}>
    {parts.map((part, i) => <Fragment key={i}>{i ? <span aria-hidden="true" className="text-muted-foreground">→</span> : null}{part}</Fragment>)}
  </div>
);
