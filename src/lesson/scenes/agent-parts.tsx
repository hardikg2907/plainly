import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { line } from "./call-line";
import { XIcon } from "lucide-react";
import { End } from "./parts";
import { now, wait } from "./shapes";
import { Arrow, Count, DatabaseBox, MONO } from "./tool-parts";

// What both halves of the lesson on agent loops draw: the loop, the steps of a run, and the ways out of the loop.

const LIT = "border-[1.5px] border-foreground bg-accent";

/**
 * The loop between your code and the model: out at the top, and back under it. The boxes stand where `Stage` has them.
 * `read` says that your code runs a tool now. With `stop`, your code sends nothing more, and says why. `frame` is a name for your code and the model together.
 */
export const Loop = ({ on, top = "messages", bottom = "reply", read, stop, frame, className }: { on?: "code" | "model"; top?: ReactNode; bottom?: ReactNode; read?: boolean; stop?: ReactNode; frame?: ReactNode; className?: string }) => (
  <div className={cn("flex w-full items-stretch text-left", className)}>
    <span className="flex items-center"><DatabaseBox /></span>
    <span aria-hidden="true" className={cn("w-[1.5em] shrink-0 self-center", read ? "sc-bar h-[3px] bg-foreground" : "border-t-[1.5px] border-dashed border-muted-foreground")} />
    <div className="relative flex min-w-0 flex-1 items-stretch">
    {frame ? <span className="sc-fade absolute -inset-[0.4em] -bottom-[1em] rounded-xl border-[1.5px] border-foreground"><b className="absolute -bottom-[0.75em] left-[0.7em] bg-background px-[0.4em] leading-normal font-semibold">{frame}</b></span> : null}
    <End on={on === "code"} className="flex items-center !px-[0.5em] whitespace-nowrap">Your code</End>
    <span className="flex min-w-0 flex-1 flex-col gap-[0.15em] px-[0.15em] py-[0.2em] text-center leading-tight">
      <span className="t-small font-semibold">{top}</span>
      {stop ? <><span className="flex w-full items-center"><span aria-hidden="true" className="h-[2px] flex-1 bg-foreground" /><XIcon aria-label="stopped" strokeWidth={3} className="sc-stamp size-[1.5em] text-bad" /><span aria-hidden="true" className="flex-[2] border-t-[1.5px] border-dashed border-muted-foreground" /></span><span className="sc-in t-small mx-auto w-fit rounded border-[1.5px] border-foreground bg-accent px-[0.4em] font-semibold">{stop}</span></>
        : <><Arrow way="right" /><span aria-hidden="true" className="h-[0.5em]" /><Arrow way="left" ms={300} /><span className="t-small font-semibold">{bottom}</span></>}
    </span>
    <End on={on === "model"} className="flex items-center !px-[0.5em]">Model</End>
    </div>
  </div>
);

export interface Way { name: ReactNode; to: ReactNode; on?: boolean; open?: boolean; own?: boolean }
/** What your code does after a reply, by its stop reason. An `open` way has no end yet, and an `own` one is no stop reason of the model. */
export const Ways = ({ list }: { list: Way[] }) => (
  <ul className="grid w-full gap-[0.3em] text-left">
    {list.map((w, i) => (
      <li key={i} {...now(!!w.on)} className={cn("t-small grid grid-cols-[6.6em_1fr] items-center rounded-md border bg-card px-[0.6em] py-[0.25em]", w.own && "mt-[0.5em]", w.on && cn(LIT, "sc-in font-semibold"), w.open && "border-[1.5px] border-dashed border-foreground")}>
        <span className={cn(!w.own && MONO)}>{w.name}</span><span>→ {w.to}</span>
      </li>
    ))}
  </ul>
);

/** A box with its name on the frame. */
export const Framed = ({ name, children, on }: { name: ReactNode; children: ReactNode; on?: boolean }) => (
  <div {...now(!!on)} className={cn("relative mt-[0.6em] w-full rounded-xl border-[1.5px] border-foreground px-[0.6em] pt-[0.9em] pb-[0.6em]", on && "sc-in")}>
    <b className="absolute -top-[0.75em] left-[0.8em] bg-background px-[0.4em] font-semibold">{name}</b>{children}
  </div>
);

export interface StepRow { n: ReactNode; call?: { tool: string; input: Record<string, string> }; say?: ReactNode; result?: ReactNode; on?: boolean; old?: boolean; fresh?: boolean; ms?: number }
const Fresh = ({ yes }: { yes: boolean }) => <i role="img" aria-label={yes ? "a new result" : "the same result as before"} className={cn("block size-[0.95em] shrink-0 rounded-[0.2em] border-[1.5px] border-foreground", yes ? "bg-foreground" : "bg-foreground/35")} />;
/** The marks behind the steps: did the result come for the first time? */
export const FreshKey = () => <p className="t-small flex flex-wrap items-center gap-x-[1em] text-muted-foreground"><span className="flex items-center gap-[0.35em]"><Fresh yes /> a result for the first time</span><span className="flex items-center gap-[0.35em]"><Fresh yes={false} /> the same as before</span></p>;
/** The steps of a run in one column: the number, the call and what came back. `say` is a step without a call, such as the answer. */
export const Steps = ({ rows, title, className }: { rows: StepRow[]; title?: ReactNode; className?: string }) => (
  <div className={cn("w-full min-w-0 text-left", className)}>
    {title ? <p className="t-small mb-[0.2em] font-semibold">{title}</p> : null}
    <ol className="grid gap-[0.15em]">
      {rows.map((r, i) => (
        <li key={i} {...now(!!r.on)} className={cn("t-small flex items-center gap-[0.45em] rounded-md border-[1.5px] border-transparent px-[0.3em] py-[0.06em]", r.on && "border-foreground bg-accent", r.old && "text-muted-foreground", r.ms !== undefined && "sc-in")} style={r.ms === undefined ? undefined : wait(r.ms)}>
          <Count n={r.n} />
          <span className="min-w-0 flex-1 leading-snug">
            {r.call ? <code className={cn(MONO, "break-words")}>{line(r.call).replace('"..."', "...")}</code> : null}{r.say}
            {r.result !== undefined ? <span> → {r.result}</span> : null}
          </span>
          {r.fresh === undefined ? null : <Fresh yes={r.fresh} />}
        </li>
      ))}
    </ol>
  </div>
);

/** Two things next to each other, and under each other on a phone. The second keeps its room while it is not there. */
export const Two = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("grid w-full gap-[0.6em] min-[900px]:grid-cols-2 min-[900px]:gap-[1.4em]", className)}>{children}</div>;
/** A wide picture that begins at the same height on every screen of its step. */
export const Wide = ({ children, className }: { children: ReactNode; className?: string }) => <div data-stay className={cn("mx-auto flex min-h-[40vh] w-full max-w-[58em] flex-col gap-[0.6em] min-[900px]:min-h-[min(23em,64vh)] min-[900px]:text-[1.1em]", className)}>{children}</div>;
/** What your code writes to the customer. It stands where a reply stands. */
export const Closing = ({ text, say, ms }: { text: string; say?: boolean; ms?: number }) => <div className="sc-in w-[92%] self-end rounded-xl rounded-br-[0.1875rem] border-[1.5px] border-foreground bg-accent px-[0.75em] py-[0.4em] text-left" style={wait(ms ?? 200)}><p className="t-small text-muted-foreground">written by your code{say ? ", say" : ""}</p><p>{text}</p></div>;
