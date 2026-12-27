import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ARROW, BOXED } from "./parts";
import { Bars, type BarRow, wait } from "./shapes";
import { Tok } from "./tokens";

export const two = (x: number) => x.toFixed(2);
export const one = (x: number) => x.toFixed(1);
export const signed = (text: string) => text.replace("-", "−");
export const percent = (x: number) => `${(x * 100).toFixed(1)}%`;

/** The start of a text, as its tokens. It has this form in every picture of the lesson. */
export const Start = ({ words = ["Your", "lamp"], className }: { words?: string[]; className?: string }) => (
  <span className={cn("flex flex-wrap items-center justify-center gap-[0.3em]", className)}>{words.map((t, i) => <Tok key={i} t={t} />)}</span>
);
export const Hidden = ({ wide }: { wide?: boolean }) => <span aria-label="hidden" role="img" className={cn("block h-[1.9em] rounded-md border-[1.5px] border-dashed border-muted-foreground", wide ? "w-[6em]" : "w-[3.4em]")} />;
export const Box = ({ children, on, className, ms }: { children: ReactNode; on?: boolean; className?: string; ms?: number }) => (
  <p className={cn(BOXED, "text-center", on && "border-[1.5px] border-foreground bg-accent font-semibold", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>
);
export const Down = () => <ArrowDownIcon aria-hidden="true" className={cn(ARROW, "mx-auto")} />;
export const Up = () => <ArrowUpIcon aria-hidden="true" className={cn(ARROW, "mx-auto")} />;

/** Bars of a loss. All of them start at 0 and end at 6.5, so two pictures can be compared. */
export const Losses = ({ rows, label = "9em", name = "loss: a shorter bar is better" }: { rows: [ReactNode, number, string?, boolean?][]; label?: string; name?: string }) => (
  <div className="w-full text-left">
    {name ? <p className="t-small mb-[0.4em] text-muted-foreground">{name}</p> : null}
    <Bars label={label} room="5.2em" thick="1.3em" gap="0.55em" step={150} rows={rows.map(([name, loss, text, on]): BarRow => ({ label: name, value: loss / 6.5, text: text ?? one(loss), tone: on ? "ink" : "quiet", strong: on }))} />
  </div>
);
