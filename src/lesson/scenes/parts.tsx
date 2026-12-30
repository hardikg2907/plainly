import { ArrowDownIcon, ArrowRightIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Bars, Title, wait } from "./shapes";

// Small parts that more than one lesson draws. They are apart, so that a lesson does not load the pictures of another one.
export const BOXED = "rounded-md border bg-card px-[0.6em] py-[0.3em]";
export const ARROW = "size-[1.2em] shrink-0 text-muted-foreground";

export const Named = ({ name, children, className }: { name: ReactNode; children: ReactNode; className?: string }) => (
  <span className={cn("flex flex-col items-center gap-[0.3em] text-center", className)}>{children}<span className="t-small text-muted-foreground">{name}</span></span>
);

/** A box of the diagram of one layer. */
export const Part = ({ children, on, className, ms }: { children: ReactNode; on?: boolean; className?: string; ms?: number }) => (
  <p className={cn("rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.9em] py-[0.45em] text-center font-semibold", on && "border-foreground bg-accent", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>
);
export const Down = ({ ms = 0 }: { ms?: number }) => <ArrowDownIcon aria-hidden="true" className={cn(ARROW, "sc-fade mx-auto")} style={wait(ms)} />;

const SHADE = ["bg-foreground/10", "bg-foreground/30", "bg-foreground/55", "bg-foreground/80"];
/** Each table of a model has its own numbers, so each gets its own `seed`. */
export const Table = ({ seed = 1 }: { seed?: number }) => <span aria-label="a table of numbers" role="img" className="grid grid-cols-3 gap-[0.15em] rounded-md border bg-card p-[0.35em]">{Array.from({ length: 9 }, (_, i) => <i key={i} className={cn("block size-[0.8em] rounded-[0.1em]", SHADE[(i * (seed + 1) * 3 + seed * 5 + (i >> (seed % 3))) % 4])} />)}</span>;

const NEXT = [["be", 2, 66.5], ["arrive", 1, 24.5], ["ship", 0, 9]] as const;
export const Logits = ({ probs }: { probs?: boolean }) => (
  <div className="w-full">
    {probs ? null : <Title className="!mb-[0.3em]">Say these are next tokens</Title>}
    <div className="text-left"><Bars label="4em" room={probs ? "3.4em" : "5.5em"} thick="1.2em" gap="0.35em" step={90} rows={NEXT.map(([w, logit, p], i) => ({ label: w, value: probs ? p / 100 : logit / 3, text: probs ? `${p}%` : `logit ${logit}`, tone: probs && !i ? "ink" : "quiet", strong: probs && !i }))} /></div>
  </div>
);

/** The text size on a laptop, for a picture that is read row by row. */
export const LARGE = "min-[900px]:!text-[1.35em]";
export const WIDE = "mx-auto w-full max-w-[26em] min-[900px]:text-[1.15em]";
/** For a picture with little in it, so that it does not look lost in a large panel. */
export const BIG = "min-[900px]:!text-[1.5em]";
export const Right = () => <ArrowRightIcon aria-hidden="true" className={ARROW} />;
export const Col = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn(WIDE, "flex flex-col items-center gap-[0.8em] text-center", className)}>{children}</div>;

/** A table with one column of names at the left. `lit` marks one row. */
/** `even` is for a table with no column of names, so that all columns stand the same way. */
export const Sheet = ({ head, rows, lit, even }: { head: string[]; rows: ReactNode[][]; lit?: number; even?: boolean }) => (
  <table className="border-separate text-center tabular-nums" style={{ borderSpacing: "0.2em" }}>
    <thead><tr>{head.map((h, i) => <th key={i} className="t-small px-[0.3em] align-bottom font-medium text-muted-foreground">{h}</th>)}</tr></thead>
    <tbody>
      {rows.map((row, r) => (
        <tr key={r} className={cn("sc-fade", lit === r && "font-semibold")} style={wait(r * 90)}>
          {row.map((cell, c) => <td key={c} className={cn("rounded-[0.25em] border bg-card px-[0.45em] py-[0.15em]", !c && !even && "text-right", lit === r && "border-[1.5px] border-foreground bg-accent")}>{cell}</td>)}
        </tr>
      ))}
    </tbody>
  </table>
);

/** The probabilities of "be", "arrive" and "ship". `lit` marks one of them. */
export const Chances = ({ probs, lit }: { probs: number[]; lit: string }) => (
  <div className="w-full text-left">
    <Bars label="4em" room="3.6em" thick="1.1em" gap="0.35em" step={90} rows={NEXT.map(([w], i) => ({ label: w, value: probs[i]!, text: `${(probs[i]! * 100).toFixed(1)}%`, tone: w === lit ? "ink" : "quiet", strong: w === lit }))} />
  </div>
);

/** A loop from the top to the bottom. The way back stands on the left, with its arrow at the first box. `side` stands next to one box. */
export const Cycle = ({ parts, side, name = "and again" }: { parts: string[]; side?: [number, string]; name?: string }) => (
  <Col>
    <div className="grid gap-[0.4em]">
      <div className={cn("relative flex flex-col gap-[0.3em] pl-[2em]", !side && "pr-[2em]")}>
        {parts.map((p, i) => (
          <Fragment key={p}>
            {i ? <div className={cn(side ? "w-[11em]" : "w-[13em]")}><Down /></div> : null}
            <div className="flex items-center gap-[0.4em]">
              <Part ms={i * 150} className={cn("flex min-h-[2.6em] items-center justify-center", side ? "w-[11em]" : "w-[13em]")}>{p}</Part>
              {side ? <span className="t-small w-[8.5em] text-left font-semibold">{side[0] === i ? side[1] : null}</span> : null}
            </div>
          </Fragment>
        ))}
        <span aria-hidden="true" className="sc-fade absolute top-[1.3em] bottom-[1.3em] left-[0.4em] w-[1.6em] rounded-l-lg border-y-[2px] border-l-[2px] border-foreground" style={wait(600)}><span className="absolute -top-[0.55em] -right-[0.05em] leading-none">▶</span></span>
      </div>
      <p className={cn("sc-fade font-semibold", side && "ml-[2em] w-[11em]")} style={wait(600)}>{name}</p>
    </div>
  </Col>
);

export const Chip = ({ children, on, className, ms }: { children: ReactNode; on?: boolean; className?: string; ms?: number }) => (
  <span className={cn("t-small rounded border bg-card px-[0.45em] py-[0.05em] whitespace-nowrap", on && "border-[1.5px] border-foreground bg-accent font-semibold", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</span>
);
/** A message of a customer with its team. */
export const Labelled = ({ text, team, ms }: { text: string; team: string; ms?: number }) => (
  <div className={cn("flex w-full items-center justify-between gap-[0.6em] rounded-lg border bg-card px-[0.7em] py-[0.25em] text-left", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>
    <span className="t-small min-w-0">{text}</span><Chip on>{team}</Chip>
  </div>
);

export const End = ({ children, on, className }: { children: ReactNode; on?: boolean; className?: string }) => (
  <span className={cn(BOXED, "shrink-0 text-center font-semibold", on && "border-[1.5px] border-foreground bg-accent", className)}>{children}</span>
);
