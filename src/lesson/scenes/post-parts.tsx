import { CheckIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Bars, type BarRow, wait } from "./shapes";

/** A published copy of the model. It has this form in every picture of the lesson. */
export const Copy = ({ name, on, ms, className }: { name: string; on?: boolean; ms?: number; className?: string }) => (
  <p className={cn("w-[15em] max-w-full rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.8em] py-[0.3em] text-center", on && "border-[2.5px] border-foreground bg-accent", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <span className="t-small block text-muted-foreground">OLMo 2 1B</span><b>{name}</b>
  </p>
);

/** A mark of a role is framed. */
export const Role = ({ t = "<|user|>" }: { t?: string }) => <span className="inline-block rounded-md border-[1.5px] border-foreground bg-card px-[0.35em] leading-[1.35] font-semibold whitespace-nowrap">{t}</span>;
/** The end token is filled. */
export const End = () => <span className="inline-block rounded-md border-[1.5px] border-foreground bg-foreground px-[0.45em] leading-[1.35] font-semibold whitespace-nowrap text-background">end token</span>;

/** A text of the model or of a chat, with each role mark framed. */
export const Marked = ({ text }: { text: string }) => (
  <>{text.split(/(<\|[a-z]+\|>)/).map((part, i) => (part.startsWith("<|") ? <Role key={i} t={part} /> : <span key={i}>{part}</span>))}</>
);

export const Card = ({ tag, children, className, on, ms }: { tag?: string; children: ReactNode; className?: string; on?: boolean; ms?: number }) => (
  <div className={cn("rounded-lg border bg-card px-[0.8em] py-[0.45em] text-left", on && "border-[1.5px] border-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    {tag ? <p className="t-small text-muted-foreground">{tag}</p> : null}
    {children}
  </div>
);
/** A place with nothing in it yet. */
export const Gap = ({ children, className }: { children?: ReactNode; className?: string }) => (
  <p className={cn("min-h-[2em] rounded-lg border-[1.5px] border-dashed border-muted-foreground px-[0.8em] py-[0.3em] text-center", className)}>{children}</p>
);

/** Where counts stand. On a laptop they take more room than the other pictures, so that a share is easy to see. */
export const WIDER = "w-full text-left min-[900px]:w-[30em] min-[900px]:text-[1.2em]";
/** Counts out of one total, on one scale from 0. */
export const Counts = ({ of, rows, label = "8em", name }: { of: number; rows: [ReactNode, number, boolean?][]; label?: string; name: string }) => (
  <div className={WIDER}>
    <p className="t-small mb-[0.4em] text-muted-foreground">{name}</p>
    <Bars label={label} room="6.2em" thick="1.3em" gap="0.55em" step={150} track rows={rows.map(([text, n, on]): BarRow => ({ label: text, value: n / of, text: `${n} of ${of}`, tone: on ? "ink" : "quiet", strong: on }))} />
  </div>
);

export const Mark = ({ ok }: { ok: boolean }) => {
  const Icon = ok ? CheckIcon : XIcon;
  return <Icon role="img" aria-label={ok ? "passes" : "fails"} strokeWidth={3} className={cn("size-[1.1em] shrink-0", ok ? "text-good" : "text-bad")} />;
};

/** A cross and the words that say what is wrong. */
export const Wrong = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn("t-small mt-[0.2em] flex items-center justify-center gap-[0.3em] font-semibold text-bad", className)}><XIcon aria-hidden="true" strokeWidth={3} className="size-[1.1em] shrink-0" />{children}</span>
);
