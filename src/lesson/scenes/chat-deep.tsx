import { ArrowDownIcon, ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import written from "../../data/chat-rewrite.json";
import found from "../../data/chat-search.json";
import { Ask, Bars, Frame, Mark, Note, Reply, Say, Title, wait } from "./shapes";

const { examples } = written;
const { first, second } = written.sets;
const { P1a, P1b } = found.examples;
const { pairs } = found.groups;
const SHORT = P1a.messages[2]!;
/** The chat in the form that the model got it. */
const linesWith = (messages: string[]) => written.prompt.replace("{chat}", messages.map((m, i) => `${i % 2 ? "Assistant" : "Customer"}: ${m}`).join("\n")).split("\n");
const EARBUD_LINES = linesWith(P1a.messages), ORDER_LINES = linesWith(P1b.messages);
/** The lines of the prompt that each thought is about. */
const MARKED = [[], [1], [3], [4], [5], [6], [5], []];
/** The thought that takes the instruction to copy out of the prompt. */
const WITHOUT = 6;

export function Prompts({ at }: { at: number }) {
  if (at === 0 || at === 7) return (
    <div className="mx-auto max-w-[30em]">
      <div aria-hidden="true" className="flex flex-col gap-[0.45em]">
        {[70, 55, 62].map((w, i) => <i key={i} className={cn("sc-in block h-[1.5em] rounded-lg border border-dashed border-control-border", i % 2 && "self-end", i === 2 && "max-[899px]:hidden")} style={{ width: `${w}%`, ...wait(i * 120) }} />)}
      </div>
      <Note className="my-[0.5em]" ms={300}>{at ? "In our test, all 3 messages went in." : "Older messages stay out."}</Note>
      <div className="sc-in" style={wait(600)}>
        <Frame id="prompt" className="bg-card">
          <p className="mb-[0.6em] border-b pb-[0.4em] text-muted-foreground">Instructions</p>
          <div className="flex flex-col gap-[0.4em]">{P1a.messages.map((m, i) => (i % 2 ? <Reply key={m} className="self-end">{m}</Reply> : <Ask key={m}>{m}</Ask>))}</div>
        </Frame>
      </div>
    </div>
  );
  // Wrapping lines, because a marked line that runs out of a phone screen can't be read.
  return (
    <div className="mx-auto max-w-[36em] rounded-lg border bg-card py-[0.6em] font-mono text-[max(var(--smallest),0.85em)] leading-relaxed max-[899px]:py-[0.2em] max-[899px]:font-sans max-[899px]:text-[length:var(--smallest)] max-[899px]:leading-tight">
      {(at === WITHOUT ? ORDER_LINES : EARBUD_LINES).map((line, i) => {
        const on = MARKED[at]!.includes(i), out = at === WITHOUT && on;
        return (
          <p key={i} {...(on ? { "data-now": "" } : {})} className={cn("border-l-[0.1875rem] px-[1em] whitespace-pre-wrap", !line && "max-[899px]:h-[0.4em] max-[899px]:overflow-hidden", on ? "border-foreground bg-muted font-semibold" : "border-transparent text-muted-foreground")}>
            {out ? <><del className="decoration-2">{line}</del><span className="ml-[0.6em] inline-block font-sans">Taken out</span></> : line || " "}
          </p>
        );
      })}
    </div>
  );
}

/** A message or a rewrite around one code, in three columns, so that code stands under code. */
const Coded = ({ rows }: { rows: { name: string; text: string; bad?: boolean }[] }) => (
  <dl className="grid w-fit max-w-full grid-cols-[auto_auto_auto] items-baseline gap-x-[0.4em] gap-y-[0.15em] font-medium">
    {rows.map((r, i) => {
      const [, before, code, after] = /^(.*?)\s*\b((?:E|SKU|RX)-\d+)\b\s*(.*)$/.exec(r.text)!;
      return (
        <div key={r.name} className="sc-in contents">
          <dt className={cn("col-span-3 font-normal text-muted-foreground", i && "mt-[0.7em]")}>{r.name}</dt>
          <dd className="contents">
            <span>{before}</span>
            <b className={cn("rounded-md border-2 px-[0.35em] text-center font-mono underline decoration-2 underline-offset-[0.2em]", r.bad ? "border-bad bg-bad-soft" : "border-foreground")}>{code}</b>
            <span>{after}</span>
          </dd>
        </div>
      );
    })}
  </dl>
);

const swapped = examples["K10 A 0.7 1"], unfixed = examples["K08 A 0 1"];
const CODES = [{ name: "The message", text: swapped.message }, { name: "The rewrite", text: swapped.rewrite, bad: true }];
const Sheet = ({ label, children, ms = 0 }: { label: string; children: ReactNode; ms?: number }) => (
  <section className="sc-in" style={wait(ms)}><p className="mb-[0.4em] font-semibold">{label}</p>{children}</section>
);
const Down = () => <ArrowDownIcon aria-hidden="true" className="mx-auto size-[1.3em] text-muted-foreground" />;
const added = examples["C03 B 0 1"], copied = examples["P4a B 0 1"];
const Check = ({ children }: { children: ReactNode }) => <div className="sc-in" style={wait(500)}><Frame name="Check of the codes" className="bg-card">{children}</Frame></div>;

export function Swap({ at }: { at: number }) {
  if (at === 0) return (
    <div className="mx-auto flex max-w-[34em] flex-col gap-[0.9em] max-[899px]:gap-[0.45em]">
      {/* A phone leaves out the reply, so that both results and their counts fit. */}
      <div className="flex flex-col gap-[0.35em] max-[899px]:gap-[0.2em]">
        {P1b.messages.map((m, i) => (i % 2 ? <Reply key={m} className="self-end text-muted-foreground max-[899px]:hidden">{m}</Reply> : <Ask key={m}>{m}</Ask>))}
      </div>
      <div className="grid items-start gap-[1em] @lg:grid-cols-2 max-[899px]:gap-[0.4em]">
        <Sheet label="With the instruction" ms={300}><Reply>{examples["P1b A 0 1"].rewrite}</Reply><p className="mt-[0.3em]"><Say tone="bad">Unchanged: no topic</Say></p></Sheet>
        <Sheet label="Without it" ms={800}><Reply className="border-2 border-foreground">{examples["P1b B 0 1"].rewrite}</Reply></Sheet>
      </div>
      <table className="sc-in w-full text-left" style={wait(1200)}>
        <thead><tr className="border-b"><th className="font-semibold">Paired chats, rank 1</th><th className="font-semibold">Vector search</th><th className="font-semibold">Hybrid search</th></tr></thead>
        <tbody>
          {([["With it", "rewrite"], ["Without it", "noCopyRule"]] as const).map(([name, way]) => (
            <tr key={way}><th scope="row" className="font-medium">{name}</th><td>{pairs.meaning[way].first} of {pairs.n}</td><td>{pairs.joined[way].first} of {pairs.n}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  if (at === 1) {
    // The rewrite starts as the message does, up to its question mark.
    const kept = added.message.length - 1;
    return (
      <div className="mx-auto flex max-w-[30em] flex-col gap-[0.9em] max-[899px]:gap-[0.5em]">
        <Sheet label="Without the instruction, still copied"><Reply>{copied.rewrite}</Reply><p className="mt-[0.3em]"><Say tone="bad">Unchanged: no topic</Say></p></Sheet>
        <Sheet label="And once, words added" ms={500}><Ask>{added.message}</Ask><Reply className="mt-[0.3em]">{added.rewrite.slice(0, kept)}<Mark>{added.rewrite.slice(kept, -1)}</Mark>?</Reply></Sheet>
        <Note className="max-[899px]:hidden" ms={900}>The marked words were added.</Note>
      </div>
    );
  }
  if (at === 2) return (
    <div className="mx-auto flex max-w-[30em] flex-col items-center gap-[1em]">
      <Coded rows={CODES} />
      <Note ms={600}>Temperature 0.7</Note>
    </div>
  );
  if (at === 3 || at === 6) {
    const runs = [["At 0", "A 0 1"], ["At 0.7, run 1", "A 0.7 1"], ["At 0.7, run 2", "A 0.7 2"], ["At 0.7, run 3", "A 0.7 3"]] as const;
    return (
      <div className="mx-auto max-w-[34em]">
        <Title>Bad rewrites of {first.rewrites}, by our reading</Title>
        <Bars label="7.6em" room="2.4em" thick="1.8em" gap="0.9em" step={350} rows={runs.map(([label, run]) => ({ label, value: first.runs[run].bad / first.rewrites, text: first.runs[run].bad, tone: run === "A 0 1" ? "ink" as const : "quiet" as const }))} />
        {at === 6 ? <Note className="mt-[1em]" ms={300}>Bad: still needs the chat, asks another question, adds a detail, or changes a code.</Note> : null}
      </div>
    );
  }
  if (at === 4) return (
    <div className="mx-auto flex max-w-[30em] flex-col items-center gap-[0.5em] max-[899px]:gap-[0.25em]">
      <Coded rows={CODES} />
      <Down />
      <Check><Say tone="bad">E-357 is gone</Say></Check>
      <Down />
      <div className="sc-in text-center" style={wait(900)}><p className="mb-[0.3em] font-semibold">The query is the message</p><Ask className="mx-auto text-left">{swapped.message}</Ask></div>
    </div>
  );
  const chat = unfixed.messages;
  return (
    <div className="mx-auto flex max-w-[30em] flex-col gap-[0.5em] max-[899px]:gap-[0.3em]">
      <Ask><span>What does <Mark>E-160</Mark> mean?</span></Ask>
      <Reply className="self-end text-muted-foreground">{chat[1]}</Reply>
      <Sheet label="The rewrite, unchanged" ms={300}><Reply className="border-2 border-foreground">{unfixed.rewrite}</Reply></Sheet>
      <Check><p>No code in the message</p><p><Say tone="bad">The check lets it pass</Say></p></Check>
    </div>
  );
}

const Route = ({ text, to, note, ms, bad, now, className }: { text: string; to: "model" | "search"; note: string; ms: number; bad?: boolean; now?: boolean; className?: string }) => (
  <li data-now={now ? "" : undefined} className={cn("sc-in flex flex-col gap-[0.3em] border-b py-[0.7em] last:border-b-0 max-[899px]:py-[0.3em]", className)} style={wait(ms)}>
    <div className="flex flex-wrap items-center justify-between gap-x-[0.8em] gap-y-[0.3em]">
      <Ask>{text}</Ask>
      <span className="flex items-center gap-[0.5em] font-semibold"><ArrowRightIcon aria-hidden="true" className="size-[1.1em] text-muted-foreground" />to the {to}</span>
    </div>
    {bad ? <p><Say tone="bad">{note}</Say></p> : <Note>{note}</Note>}
  </li>
);

export function Calls({ at }: { at: number }) {
  if (at === 2) return (
    <div className="mx-auto max-w-[30em]">
      <Title>Tokens of one rewrite</Title>
      <Bars label="5.6em" room="3.4em" thick="2.2em" gap="1.2em" step={450} rows={[
        { label: "Goes in", value: 1, text: Math.round(written.tokens.in / 10) * 10 },
        { label: "Comes out", value: written.tokens.out / written.tokens.in, text: Math.round(written.tokens.out), tone: "quiet" },
      ]} />
      <Note className="mt-[1em]" ms={900}>Both numbers are rounded.</Note>
    </div>
  );
  return (
    <div className="mx-auto max-w-[30em]">
      <Frame name="A word rule" className="bg-card">
        <p>4 words or fewer, “and” or “what about” at the start, or a pointing word such as “it”, “that” or “one”? Call the model.</p>
      </Frame>
      <ul className="mt-[0.4em]">
        <Route text="And E-781?" to="model" note="It is very short" ms={300} />
        <Route text="Do you ship to Norway?" to="search" note="It needs no help" ms={600} className={at === 1 ? "max-[899px]:hidden" : undefined} />
        {at === 1 ? <Route text={SHORT} to="search" note="It needs the chat, and the rule misses it" ms={200} bad now /> : null}
      </ul>
      {at === 1 ? <p className="sc-in mt-[0.5em] font-semibold" style={wait(600)}>Follow-up questions missed: {second.rule.missed} of {second.followUps}</p> : null}
    </div>
  );
}
