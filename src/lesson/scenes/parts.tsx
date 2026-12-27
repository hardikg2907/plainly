import { ArrowDownIcon } from "lucide-react";
import type { ReactNode } from "react";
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
    <Bars label="4em" room={probs ? "3.4em" : "5.5em"} thick="1.2em" gap="0.35em" step={90} rows={NEXT.map(([w, logit, p], i) => ({ label: w, value: probs ? p / 100 : logit / 3, text: probs ? `${p}%` : `logit ${logit}`, tone: probs && !i ? "ink" : "quiet", strong: probs && !i }))} />
  </div>
);
