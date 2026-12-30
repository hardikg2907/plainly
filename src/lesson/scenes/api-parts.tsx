import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BOXED } from "./parts";
import { now, wait } from "./shapes";

// One call to a model, in two shapes: who talks to whom, and the request or the reply as JSON.
// The app and the customer are always at the left, and the provider at the right.

/** A line from one box to the next, with its head at the end that it goes to. */
export const Line = ({ way, label, ms = 0 }: { way: "right" | "left"; label?: ReactNode; ms?: number }) => (
  <span className="flex min-w-0 flex-1 flex-col items-center gap-[0.1em]">
    {label ? <span className="sc-fade t-small text-center font-semibold" style={wait(ms + 250)}>{label}</span> : null}
    <span aria-hidden="true" className="relative block h-[0.7em] w-full">
      <span className={cn("sc-bar absolute inset-x-0 top-[0.3em] h-[2px] bg-foreground", way === "left" && "!origin-right")} style={wait(ms)} />
      <span className={cn("sc-fade absolute top-[0.05em] size-0 border-y-[0.3em] border-y-transparent", way === "right" ? "right-0 border-l-[0.5em] border-l-foreground" : "left-0 border-r-[0.5em] border-r-foreground")} style={wait(ms + 350)} />
    </span>
  </span>
);

export const End = ({ children, on, className }: { children: ReactNode; on?: boolean; className?: string }) => (
  <span className={cn(BOXED, "shrink-0 text-center font-semibold", on && "border-[1.5px] border-foreground bg-accent", className)}>{children}</span>
);

/** The two ends of a call. A request goes right and a reply goes left. With `there` false, the provider keeps its room. */
export const Route = ({ way, label, from = "Deskly", to = "Provider", there = true }: { way?: "right" | "left"; label?: ReactNode; from?: ReactNode; to?: ReactNode; there?: boolean }) => (
  <div className="flex w-full items-center gap-[0.5em]">
    <End>{from}</End>
    {way ? <Line key={way} way={way} label={label} /> : <span className="flex-1" />}
    <End className={cn(!there && "invisible")}>{to}</End>
  </div>
);

export interface Field {
  name: string;
  /** The value in full, for the field that the thought is about. */
  value: ReactNode;
  /** The value in a few signs, for the other fields. Left out when the value is short already. */
  less?: ReactNode;
  lit?: boolean;
  /** A line that the thought took out of the request. */
  gone?: boolean;
}

/** A request or a reply as JSON. A lit field stands in full, in a frame. The others stay short, and each keeps its place. A field with the name "..." is a line for all that the picture leaves out. */
export const Json = ({ title, fields, indent, className }: { title?: ReactNode; fields: Field[]; indent?: boolean; className?: string }) => {
  // A line that is taken out is not part of the JSON, so the field before it has no comma.
  const last = fields.map((f) => !f.gone).lastIndexOf(true);
  return (
    <div className={cn("w-full rounded-lg border bg-card py-[0.45em] text-left", className)}>
      {title ? <p className="t-small px-[0.9em] text-muted-foreground">{title}</p> : null}
      <div className="font-mono text-[max(var(--smallest),0.85em)] leading-snug">
        <p className="px-[0.9em]">{"{"}</p>
        {fields.map((f, i) => (
          <div key={f.name} {...now(!!f.lit)} className={cn("mx-[0.3em] rounded border-[1.5px] border-transparent py-[0.1em] pr-[0.4em] pl-[3ch] -indent-[2ch]", indent && "pl-[4.5ch]", f.lit && "border-foreground bg-accent", f.lit && fields[i - 1]?.lit && "mt-[0.2em]", f.gone && "text-muted-foreground line-through")}>
            {f.name === "..." ? "..." : <><span className={cn(f.lit && "font-bold")}>"{f.name}"</span>: {f.lit ? f.value : (f.less ?? f.value)}{i < last ? "," : null}</>}
          </div>
        ))}
        <p className="px-[0.9em]">{"}"}</p>
      </div>
    </div>
  );
};

/** What a model wrote, where two stars mean bold. */
export const Said = ({ text }: { text: string }) => <>{text.split("**").map((part, i) => (i % 2 ? <b key={i} className="font-semibold">{part}</b> : part))}</>;
