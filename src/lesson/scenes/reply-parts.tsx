import { CheckIcon, CircleHelpIcon, PencilIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode, type SVGProps } from "react";
import { cn } from "@/lib/utils";
import { Col } from "./parts";
import { now, range, wait } from "./shapes";

// What the lessons on evaluation draw: a prompt, a page, an order, a message, a reply with a marked sentence, a note, a name card and a test case.
//
// One sign has one meaning in a whole lesson, and colour is never the only sign:
// a tick passes, a cross fails, a question mark could be either or is not known yet, and a broken frame is empty or missing.
// "…" stands wherever a page, an order or a reply is cut, also at the start.
// A scribble is "can’t read", and a die is a lucky fail: a check that fails a reply for the wrong thing.

export const LuckyIcon = ({ className, ...props }: SVGProps<SVGSVGElement>) => (
  <svg aria-label="lucky fail" viewBox="0 0 24 24" fill="currentColor" {...props} className={cn("shrink-0", className)}>
    <circle cx="5" cy="19" r="3.2" /><circle cx="12" cy="12" r="3.2" /><circle cx="19" cy="5" r="3.2" />
  </svg>
);
export const CantReadIcon = ({ className, ...props }: SVGProps<SVGSVGElement>) => (
  <svg aria-label="can’t read" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" {...props} className={cn("shrink-0", className)} strokeWidth={2.4}>
    <path d="M2 15c2-6 5-9 6-7s-3 9-1 9 4-10 6-10-2 10 0 10 4-8 6-8-1 6 1 6 1-1 2-2" />
  </svg>
);

/** The column that holds one picture. It grows with the screen, so that a small card is not alone in a large panel. */
export const Scene = ({ children, className }: { children: ReactNode; className?: string }) => <Col className={cn("!gap-[0.5em] min-[900px]:!text-[1.2em] min-[1200px]:!text-[1.35em]", className)}>{children}</Col>;

/** A quiet line that says what the picture holds. */
export const Caption = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("t-small text-muted-foreground", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;

/** A thing in one box, such as a step or a row. `on` marks the one that the words speak about. */
export const Slot = ({ children, className, on, ms }: { children: ReactNode; className?: string; on?: boolean; ms?: number }) => (
  <div {...now(!!on)} className={cn("t-small rounded-md border bg-card px-[0.6em] py-[0.25em]", on && "border-[1.5px] border-foreground bg-accent font-semibold", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</div>
);

/** A text that is not there to be read. */
export const Unread = ({ n = 2, className }: { n?: number; className?: string }) => (
  <span aria-hidden="true" className={cn("flex flex-col gap-[0.3em]", className)}>{range(n).map((i) => <i key={i} className={cn("block h-[0.3em] rounded-full bg-track", i === n - 1 ? "w-[60%]" : "w-full")} />)}</span>
);

/** "here" points at words. "ok" passes, "bad" fails, and "ask" could be either. */
export type Tone = "here" | "ok" | "bad" | "ask";
export interface Mark { find: string; tone: Tone }

const ICON = { here: null, ok: CheckIcon, bad: XIcon, ask: CircleHelpIcon };
const MARKED = {
  here: "bg-accent font-semibold underline decoration-2 underline-offset-[0.2em]",
  ok: "bg-good-soft font-semibold underline decoration-good decoration-2 underline-offset-[0.2em]",
  bad: "bg-bad-soft font-semibold underline decoration-bad decoration-wavy underline-offset-[0.2em]",
  ask: "bg-accent font-semibold underline decoration-2 underline-offset-[0.2em]",
};

interface Run { text: string; bold: boolean; tone?: Tone; first?: boolean }
/** The lines of a text as a model writes it, where two stars mean bold and a star at the start of a line is a list. */
function linesOf(raw: string, marks: Mark[]): Run[][] {
  const chars: { c: string; bold: boolean; mark?: number }[] = [];
  let bold = false;
  const text = raw.replace(/^\*\s+/gm, "• ");
  for (let i = 0; i < text.length; i++) {
    if (text.startsWith("**", i)) { bold = !bold; i++; continue; }
    chars.push({ c: text[i]!, bold });
  }
  const plain = chars.map((x) => x.c).join("");
  marks.forEach((m, k) => {
    const at = plain.indexOf(m.find);
    if (at >= 0) for (let i = at; i < at + m.find.length; i++) chars[i]!.mark = k;
  });
  const lines: Run[][] = [[]];
  let last: number | undefined;
  for (const { c, bold: b, mark } of chars) {
    if (c === "\n") { if (lines.at(-1)!.length) lines.push([]); last = undefined; continue; }
    const line = lines.at(-1)!, run = line.at(-1), tone = mark === undefined ? undefined : marks[mark]!.tone;
    if (run && run.bold === b && last === mark) run.text += c;
    else line.push({ text: c, bold: b, tone, first: mark !== undefined && last !== mark });
    last = mark;
  }
  return lines.filter((l) => l.length);
}

/** A text with some words marked. Each line of the text stands on its own line. */
export const Marked = ({ text, marks = [], inline }: { text: string; marks?: Mark[]; inline?: boolean }) => (
  <>
    {linesOf(text, marks).map((line, i) => (
      <span key={i} className={inline && !i ? undefined : "block"}>
        {line.map((run, j) => {
          const styled = (part: string) => (run.bold ? <b className="font-semibold">{part}</b> : part);
          if (!run.tone) return <Fragment key={j}>{styled(run.text)}</Fragment>;
          const Icon = ICON[run.tone];
          // The sign and its first word never part at the end of a line. A long word may still break.
          const head = /^\S{1,24}/.exec(run.text)?.[0] ?? "";
          const sign = run.first && Icon ? <Icon aria-label={run.tone === "ok" ? "right" : run.tone === "bad" ? "wrong" : "unsure"} strokeWidth={3} className={cn("mr-[0.2em] inline size-[0.95em] align-[-0.1em]", run.tone === "ok" && "text-good", run.tone === "bad" && "text-bad")} /> : null;
          return (
            <span key={j} {...now(run.tone !== "here")} className={cn("rounded-[0.1875rem] box-decoration-clone", MARKED[run.tone])}>
              {sign ? <><span className="whitespace-nowrap">{sign}{styled(head)}</span>{styled(run.text.slice(head.length))}</> : styled(run.text)}
            </span>
          );
        })}
      </span>
    ))}
  </>
);

/** A part of a text, from the words `from` to the words `to`, with "…" at each end where more stood. */
export function excerpt(text: string, from: string, to = from) {
  // Words that run over a bold mark are found only in the text without the marks.
  const source = text.includes(from) && text.includes(to) ? text : text.replace(/\*\*/g, "");
  const start = source.indexOf(from), last = source.indexOf(to, start);
  if (start < 0 || last < 0) throw new Error(`The text does not hold "${start < 0 ? from : to}".`);
  const end = last + to.length;
  return `${start > 0 ? "… " : ""}${source.slice(start, end)}${end < source.length ? " …" : ""}`;
}

/** The items that stay, with one null at each place where items were left out. */
export function withGaps<T>(items: T[], keep: (item: T) => boolean) {
  const out: (T | null)[] = [];
  for (const item of items) {
    if (keep(item)) out.push(item);
    else if (!out.length || out.at(-1) !== null) out.push(null);
  }
  return out;
}
const Gap = () => <p className="t-small leading-none text-muted-foreground" aria-label="left out here">…</p>;

const Head = ({ children }: { children: ReactNode }) => <p className="t-small text-muted-foreground">{children}</p>;

/** The sections of a page as the data holds it: "# Title", then "## Head" and its text. */
function sectionsOf(page: string) {
  const [title, ...parts] = page.split(/\n+## /);
  const sections = parts.map((p) => { const [head, ...text] = p.split("\n"); return { head: head!, text: text.join(" ").trim() }; });
  return { title: title!.replace(/^# /, ""), sections };
}

/** A help page. `only` keeps the sections that the words speak about, and `heads` shows their headings. */
export function HelpPage({ page, only, heads, marks, tag = "help page", className }: { page: string; only?: string[]; heads?: boolean; marks?: Mark[]; tag?: string; className?: string }) {
  const { title, sections } = sectionsOf(page);
  return (
    <div className={cn("w-full rounded-lg border bg-card px-[0.8em] py-[0.45em] text-left", className)}>
      <p className="t-small"><span className="text-muted-foreground">{tag}: </span><b className="font-semibold">{title}</b></p>
      {withGaps(sections, (s) => !only || only.includes(s.head)).map((s, i) => (s ? (
        <p key={s.head} className="t-small">{heads ? <b className="font-semibold">{s.head}: </b> : null}<Marked text={s.text} marks={marks} inline={heads} /></p>
      ) : <Gap key={i} />))}
    </div>
  );
}

/** The order that the model saw, one fact on a line. `keep` picks the lines that the words speak about. */
export const Order = ({ text, keep, className }: { text: string; keep?: (line: string) => boolean; className?: string }) => (
  <div className={cn("t-small w-full rounded-lg border bg-card px-[0.8em] py-[0.35em] text-left", className)}>
    <p className="text-muted-foreground">order</p>
    {withGaps(text.split("\n"), (line) => !keep || keep(line)).map((line, i) => (line === null ? <Gap key={i} /> : <p key={line}>{line}</p>))}
  </div>
);

/** The system prompt. It looks the same wherever it stands. `children` stand in the same box, under the prompt. */
export const SystemPrompt = ({ text, children, label = "system prompt", marks }: { text: string; children?: ReactNode; label?: string; marks?: Mark[] }) => (
  <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.45em] text-left">
    <p className="t-small text-muted-foreground">{label}</p>
    <p className="t-small">{marks ? <Marked text={text} marks={marks} /> : text}</p>
    {children}
  </div>
);

/** What a customer writes. */
export const Message = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn("t-small w-fit max-w-full self-start rounded-xl rounded-bl-[0.1875rem] border border-control-border bg-card px-[0.75em] py-[0.35em] text-left font-medium", className)}>{children}</p>
);

/** What the model wrote. It stands at the right, as the reply to a message. */
export const ModelReply = ({ text, marks, label = "reply", className, ms }: { text: string; marks?: Mark[]; label?: ReactNode; className?: string; ms?: number }) => (
  <div className={cn("t-small w-fit max-w-full self-end rounded-xl rounded-br-[0.1875rem] border bg-card px-[0.75em] py-[0.35em] text-left", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <Head>{label}</Head>
    <Marked text={text} marks={marks} />
  </div>
);

/** A few words of a reply. They keep the mark that the reply had, so it takes a `tone`. */
export const Quote = ({ of, find, tone, from = find, to = find, label, className, ms }: { of: string; find: string; tone: Tone; from?: string; to?: string; label?: ReactNode; className?: string; ms?: number }) => (
  <ModelReply text={excerpt(of, from, to)} marks={[{ find, tone }]} label={label} className={className} ms={ms} />
);

/** A card for a text that the words do not quote. */
export const BlankCard = ({ label, tag, className }: { label?: ReactNode; tag?: ReactNode; className?: string }) => (
  <div className={cn("w-full max-w-[14em] rounded-lg border bg-card px-[0.7em] py-[0.45em] text-left", className)}>
    {label ? <p className="t-small text-muted-foreground">{label}</p> : null}
    <Unread n={3} className="mt-[0.3em]" />
    {tag}
  </div>
);

/** The days of a time limit: those that passed, and those that are left. */
export const DaysBar = ({ passed, all }: { passed: number; all: number }) => (
  <div className="w-full">
    <p className="t-small flex justify-between text-muted-foreground"><span>{all} days</span></p>
    <div data-scale className="flex h-[1.8em] overflow-hidden rounded-[0.25em] border border-muted-foreground">
      <span className="t-small flex items-center justify-center bg-foreground/30 font-semibold" style={{ width: `${(100 * passed) / all}%` }}>{passed} passed</span>
      <span {...now(true)} className="t-small flex flex-1 items-center justify-center border-l-[2px] border-foreground font-semibold">{all - passed} left</span>
    </div>
  </div>
);

/** A note that a reader writes about a reply. Left empty, it has a broken edge. */
export const NoteCard = ({ children, className, ms }: { children?: ReactNode; className?: string; ms?: number }) => (
  <div {...now(true)} className={cn("t-small flex w-full items-start gap-[0.5em] rounded-md border-[1.5px] border-foreground bg-accent px-[0.7em] py-[0.35em] text-left font-semibold", !children && "border-dashed bg-card", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <PencilIcon aria-label="note" className="mt-[0.18em] size-[1em] shrink-0" />
    <span className="min-w-0 flex-1">{children ?? "…"}</span>
  </div>
);

/** The name of a failure mode, with what belongs to it under the name. */
export const ModeCard = ({ name, children, on, faded, className, ms }: { name: ReactNode; children?: ReactNode; on?: boolean; faded?: boolean; className?: string; ms?: number }) => (
  <div {...now(!!on)} className={cn("rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.25em] text-center", on && "border-[2.5px] border-foreground bg-accent", faded && "text-muted-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <p className="t-small font-semibold">{name}</p>
    {children ? <div className="t-small mt-[0.2em] text-left font-normal">{children}</div> : null}
  </div>
);

/** A test case: the message, what the model sees, and the rule to pass. A rule that is not written yet is a broken line. */
export const CaseCard = ({ message, sees, rule, row = "rule", lit, className, ms }: { message: ReactNode; sees: ReactNode; rule?: ReactNode; row?: string; lit?: boolean; className?: string; ms?: number }) => (
  <dl {...now(!!lit)} className={cn("t-small grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-[0.8em] gap-y-[0.2em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.8em] py-[0.45em] text-left", lit && "border-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <dt className="text-muted-foreground">message</dt><dd>{message}</dd>
    <dt className="text-muted-foreground">sees</dt><dd>{sees}</dd>
    <dt className="text-muted-foreground">{row}</dt>
    <dd className="font-semibold">{rule ?? <span aria-label="still empty" className="mt-[0.7em] block border-b-2 border-dashed border-muted-foreground" />}</dd>
  </dl>
);
