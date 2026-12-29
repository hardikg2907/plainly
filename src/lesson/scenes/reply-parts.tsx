import { CheckIcon, CircleHelpIcon, PencilIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Col } from "./parts";
import { now, range, wait } from "./shapes";

// What the lessons on evaluation draw: a page, a message, a reply with a marked sentence, a note, a name card and a test case.
// A sign and a line under the words say what a mark means, so colour is never the only sign.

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
  ask: "bg-accent font-semibold underline decoration-2 underline-offset-[0.2em] decoration-dashed",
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
export const Marked = ({ text, marks = [] }: { text: string; marks?: Mark[] }) => (
  <>
    {linesOf(text, marks).map((line, i) => (
      <span key={i} className="block">
        {line.map((run, j) => {
          const body = run.bold ? <b className="font-semibold">{run.text}</b> : run.text;
          if (!run.tone) return <Fragment key={j}>{body}</Fragment>;
          const Icon = ICON[run.tone];
          return (
            <span key={j} {...now(run.tone !== "here")} className={cn("rounded-[0.1875rem] box-decoration-clone", MARKED[run.tone])}>
              {run.first && Icon ? <Icon aria-label={run.tone === "ok" ? "right" : run.tone === "bad" ? "wrong" : "unsure"} strokeWidth={3} className={cn("mr-[0.2em] inline size-[0.95em] align-[-0.1em]", run.tone === "ok" && "text-good", run.tone === "bad" && "text-bad")} /> : null}
              {body}
            </span>
          );
        })}
      </span>
    ))}
  </>
);

const Head = ({ children }: { children: ReactNode }) => <p className="t-small text-muted-foreground">{children}</p>;

/** The sections of a page as the data holds it: "# Title", then "## Head" and its text. `only` keeps the ones that the words speak about. */
function sectionsOf(page: string, only?: string[]) {
  const [title, ...parts] = page.split(/\n+## /);
  const sections = parts.map((p) => { const [head, ...text] = p.split("\n"); return { head: head!, text: text.join(" ").trim() }; });
  return { title: title!.replace(/^# /, ""), sections: only ? sections.filter((s) => only.includes(s.head)) : sections };
}

/** A help page. A section that is left out shows as "…", so the reader knows that the page goes on. */
export function HelpPage({ page, only, marks, tag = "help page", className }: { page: string; only?: string[]; marks?: Mark[]; tag?: string; className?: string }) {
  const { title, sections } = sectionsOf(page, only);
  return (
    <div className={cn("w-full rounded-lg border bg-card px-[0.8em] py-[0.45em] text-left", className)}>
      <p className="t-small"><span className="text-muted-foreground">{tag}: </span><b className="font-semibold">{title}</b></p>
      {sections.map((s) => <p key={s.head} className="t-small"><Marked text={s.text} marks={marks} /></p>)}
      {only ? <p className="t-small leading-none text-muted-foreground" aria-label="the page goes on">…</p> : null}
    </div>
  );
}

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

/** A note that a reader writes about a reply. Left empty, it has a broken edge. */
export const NoteCard = ({ children, className, ms }: { children?: ReactNode; className?: string; ms?: number }) => (
  <div {...now(true)} className={cn("t-small flex w-full items-start gap-[0.5em] rounded-md border-[1.5px] border-foreground bg-accent px-[0.7em] py-[0.35em] text-left font-semibold", !children && "border-dashed bg-card", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <PencilIcon aria-label="note" className="mt-[0.18em] size-[1em] shrink-0" />
    <span className="min-w-0 flex-1">{children ?? "…"}</span>
  </div>
);

/** The name of a failure mode, with what belongs to it under the name. */
export const ModeCard = ({ name, children, on, faded, className, ms }: { name: ReactNode; children?: ReactNode; on?: boolean; faded?: boolean; className?: string; ms?: number }) => (
  <div {...now(!!on)} className={cn("rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.25em] text-center", on && "border-[2.5px] border-foreground bg-accent", faded && "border-dashed text-muted-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <p className="t-small font-semibold">{name}</p>
    {children ? <div className="t-small mt-[0.2em] text-left font-normal">{children}</div> : null}
  </div>
);

/** A test case: the message, what the model sees, and the rule to pass. An empty rule is a dashed line. */
export const CaseCard = ({ message, sees, rule, lit, className, ms }: { message: ReactNode; sees?: ReactNode; rule?: ReactNode; lit?: boolean; className?: string; ms?: number }) => (
  <dl {...now(!!lit)} className={cn("t-small grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-[0.8em] gap-y-[0.2em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.8em] py-[0.45em] text-left", lit && "border-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <dt className="text-muted-foreground">message</dt><dd>{message}</dd>
    {sees ? <><dt className="text-muted-foreground">sees</dt><dd>{sees}</dd></> : null}
    <dt className="text-muted-foreground">rule</dt>
    <dd className="font-semibold">{rule ?? <span aria-label="still empty" className="mt-[0.7em] block border-b-2 border-dashed border-muted-foreground" />}</dd>
  </dl>
);
