import { XIcon } from "lucide-react";
import type { ReactNode } from "react";
import data from "@/data/grounded.json";
import kb from "@/data/grounded-keyboard.json";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { FORMAT } from "./grounded-deep.data";
import { BASE } from "./rag-base";
import { Ask, Bars, Frame, type Good, Mark, Mini, nameOf, Note, now, Paper, range, Reply, Say, Ticks, Title, wait } from "./shapes";

const { counts, samples, rules } = data;
const questionOf = (id: string) => [...data.questions.direct, ...data.questions.step].find((q) => q.id === id)!;
const N = data.questions.direct.length * data.each;
const REFUSED = counts.threeRule.direct.refused + counts.threeRule.step.refused;
const said = (text: string) => `“${text.replaceAll("'", "’")}”`;
const COLUMN = "mx-auto flex max-w-[36em] flex-col gap-[1.2em] max-[899px]:gap-[0.7em]";
/** Three names stand side by side, so a long one needs a second line. */
const WHOLE = "h-full [&>p]:whitespace-normal";
/** A prompt with all its parts needs less air on a phone. */
const PROMPT = "bg-card max-[899px]:pt-[0.35em] max-[899px]:pb-[0.45em] max-[899px]:[&>p]:mb-[0.25em]";

/** `only` leaves out the rule that the words are not about, where the room is small. */
const RefundPage = ({ first, last, only }: { first?: boolean; last?: boolean; only?: "first" | "last" }) => {
  const who = "headphones and earbuds", rest = "All other opened items follow the normal 30 days.";
  return <Paper title="Refund policy" className="max-[899px]:py-[0.5em]">{only === "last" ? "… " : <>Opened {first ? <Mark>{who}</Mark> : who} have a shorter window of 14 days, because we cannot resell them. </>}{only === "first" ? "…" : last ? <Mark>{rest}</Mark> : rest}</Paper>;
};
const CardPage = ({ whole }: { whole?: boolean }) => {
  const line = samples.real.quote, end = "last three years.";
  return <Paper title="Gift cards" className="max-[899px]:py-[0.5em]">{whole ? <Mark>{line}</Mark> : <>{line.replace(end, "")}<Mark>last three years</Mark>.</>}<span className="max-[899px]:hidden"> Enter the code at checkout.</span></Paper>;
};

/** What the app sends before the pages: the sentence about the shop, and the instructions of the test. */
const System = ({ rule, fresh, className }: { rule: string; fresh?: boolean; className?: string }) => (
  <p className={cn("t-small rounded-lg border bg-card px-[0.7em] py-[0.35em] max-[899px]:py-[0.15em]", fresh && "sc-in border-foreground", className)}>{BASE} {rule}</p>
);

export function Broken({ at }: { at: number }) {
  const stacked = useMedia(STACKED), ask = questionOf("keyboard").ask, [first, second] = questionOf("keyboard").near;
  if (at === 0) return (
    <div className={COLUMN}>
      <Ask>{ask}</Ask>
      <div className="sc-in" style={wait(300)}><RefundPage last /></div>
    </div>
  );
  return (
    <div className={cn(COLUMN, "max-[899px]:gap-[0.3em]")}>
      <Frame id="prompt" className={PROMPT}>
        <div className="flex flex-col gap-[0.6em] max-[899px]:gap-[0.3em]">
          <System rule={rules.strict} />
          {stacked ? <p className="t-small rounded-lg border bg-card px-[0.7em] py-[0.35em]">Three whole pages: <b>{nameOf("refund-policy")}</b>, {nameOf(first!)}, {nameOf(second!)}</p> : <>
            <RefundPage last />
            <p className="t-small text-muted-foreground">Two more whole pages: {nameOf(first!)}, {nameOf(second!)}</p>
          </>}
          <Ask>{ask}</Ask>
        </div>
      </Frame>
      <div className="min-h-[4.6em] max-[899px]:min-h-0">
        {at === 2 ? <div {...now(true)} className="sc-in flex flex-col items-end gap-[0.4em]"><Reply tone="bad">{said(samples.keyboard)}</Reply>{stacked ? null : <Note ms={400}>From a small model, {data.model}.</Note>}</div> : null}
      </div>
    </div>
  );
}

const right = (n: number, id: string, label: string) => ({ id, label, value: n / N, text: `${n} of ${N}` });
export function Crowd({ at }: { at: number }) {
  const stacked = useMedia(STACKED);
  const keyboard = questionOf("keyboard"), others = keyboard.near.slice(0, 2);
  if (at < 2) {
    const loose = <>{others.map((id) => <div key={id} data-flip={`page-${id}`}><Mini title={nameOf(id)} className={WHOLE} /></div>)}</>;
    return (
      <div className={COLUMN}>
        <Frame id="prompt" className="bg-card">
          <div className="flex flex-col gap-[0.9em]">
            <div className="grid min-h-[3.8em] grid-cols-3 gap-[0.6em]"><div data-flip="own"><Mini title={nameOf(keyboard.page)} on className={WHOLE} /></div>{at === 0 ? loose : null}</div>
            <Ask>{keyboard.ask}</Ask>
          </div>
        </Frame>
        <div className="grid min-h-[3.8em] grid-cols-3 gap-[0.6em] px-[1em]"><span />{at === 1 ? loose : null}</div>
      </div>
    );
  }
  if (at === 2) return (
    <div className={COLUMN}>
      <Ask>{keyboard.ask}</Ask>
      {["With the other pages", "Without the other pages"].map((name, i) => (
        <div key={name} className="sc-in" style={wait(i * 400)}>
          <p className="mb-[0.3em] font-semibold">{name}</p>
          <ul aria-label={`${name}: no answers yet`} className="flex gap-[0.4em]">{range(5).map((k) => <li key={k} className="grid size-[2.2em] place-items-center rounded-[0.25rem] border border-control-border bg-card">?</li>)}</ul>
        </div>
      ))}
    </div>
  );
  if (at === 3) return (
    <div className={COLUMN}>
      <Ask>{keyboard.ask}</Ask>
      {([["With the two other pages", kb.right.threeStrict], ["With only the refund page", kb.right.oneStrict]] as const).map(([name, count], i) => (
        <div key={name} className="sc-in" style={wait(i * 500)}>
          <p className="mb-[0.3em] font-semibold">{name}: {count} of {kb.seeds} right</p>
          <Ticks columns={10} list={range(kb.seeds).map((k) => k < count)} />
        </div>
      ))}
    </div>
  );
  if (at === 13) return (
    <div className={COLUMN}>
      {([["The strict instruction", kb.right.threeStrict, kb.right.oneStrict], [`“${rules.plain}”`, kb.right.three, kb.right.one]] as const).map(([name, three, one], i) => (
        <div key={name} className="sc-in" style={wait(i * 500)}>
          <Title>{name}</Title>
          <Bars label={stacked ? "6.4em" : "9.5em"} room="6em" thick="1.6em" gap="0.7em" step={200} rows={([["three", "With the other pages", three], ["one", "Only the right page", one]] as const).map(([id, label, n]) => ({ id: `${id}-${i}`, label, value: n / kb.seeds, text: `${n} of ${kb.seeds}` }))} />
        </div>
      ))}
      <Note>Right answers to the keyboard question.</Note>
    </div>
  );
  if (at >= 4 && at <= 6) return (
    <div>
      <System rule={rules.plain} className="mb-[1em]" />
      <Title>Right answers</Title>
      <Bars label={stacked ? "6.4em" : "9.5em"} room="6em" thick={stacked ? "1.6em" : "2.2em"} gap={stacked ? "0.8em" : "1.4em"} rows={[right(counts.one.direct.right, "one", "Only the right page"), right(counts.three.direct.right, "three", "With 2 other pages"), right(counts.ten.direct.right, "ten", "With 9 other pages")]} />
      <Note className="mt-[1.2em]">Ten questions, {data.each} answers each, from {data.model}.</Note>
      {at === 5 ? <p className="sc-in mt-[0.7em] font-semibold">Gaps of 1 or 2 answers can be luck.</p> : null}
      {at === 6 ? <p className="sc-in mt-[0.7em] font-semibold">A total of {N} can hide one question that broke.</p> : null}
    </div>
  );
  if (at === 7) return (
    <div className={COLUMN}>
      <Ask>{keyboard.ask}</Ask>
      <ul className="grid gap-[1em] @lg:grid-cols-2 max-[899px]:gap-[0.7em]">
        <li className="sc-in"><Paper title={nameOf("refund-policy")}>All other opened items follow the normal 30 days.</Paper><Say tone="ok" className="mt-[0.4em]">has the answer</Say></li>
        <li className="sc-in" style={wait(400)}><Paper title={nameOf("cancel-order")}>Refuse the delivery, or send the order back when it arrives.</Paper><Say tone="bad" className="mt-[0.4em]">same topic, no answer</Say></li>
      </ul>
    </div>
  );
  if (at === 8 || at === 9) return (
    <div className={COLUMN}>
      <Ask>{questionOf("late").ask}</Ask>
      <div className={cn(at === 8 && "sc-in")} style={wait(300)}><Paper title={nameOf("rx7-orders")}>You can change an RX-7 order <Mark>within 48 hours</Mark>.</Paper></div>
      <div className="min-h-[5em] max-[899px]:min-h-0">
        {at === 9 ? <div className="sc-in"><p className="mb-[0.4em] font-semibold">{questionOf("late").three} of {data.each} right</p><Ticks columns={data.each} list={range(data.each).map((i) => i < questionOf("late").three)} /></div> : null}
      </div>
    </div>
  );
  if (at === 10) return (
    <div>
      <Title>Right answers</Title>
      <Bars label={stacked ? "6.4em" : "9.5em"} room="6em" thick="2.4em" gap="1.6em" step={400} rows={[right(counts.three.direct.right, "direct", "Only read"), right(counts.three.step.right, "step", "Read, and think one step")]} />
      <Note className="mt-[1.6em]">Two groups of ten questions, {data.each} answers each, with three pages in the prompt.</Note>
    </div>
  );
  return (
    <div className={COLUMN}>
      <section><p className="mb-[0.6em] font-semibold">Plainer words</p><Paper title={nameOf("rx7-orders")}>Changes:<br /><Mark>In the first 48 hours after you confirm: yes.</Mark><br /><Mark>Later: no.</Mark></Paper></section>
      {at === 12 ? <section className="sc-in"><p className="mb-[0.6em] font-semibold">A stronger model</p><Frame id="model" className="bg-card"><Mini title={nameOf("rx7-orders")} on className={WHOLE} /></Frame></section> : null}
      {at === 12 ? <Note ms={400}>Ask the same questions before and after.</Note> : null}
    </div>
  );
}

const invented = (n: number, id: string, label: string) => ({ id, label, value: n / N, text: `${n} of ${N}`, tone: "bad" as const });
const CELLS = [
  { row: "A page has the answer", answers: { tone: "ok", text: "right, if it fits the page" }, refuses: { tone: "bad", text: "wrong refusal" } },
  { row: "No page has the answer", answers: { tone: "bad", text: "made up" }, refuses: { tone: "ok", text: "honest" } },
] as const;
export function Refuse({ at }: { at: number }) {
  const stacked = useMedia(STACKED), gift = questionOf("gift");
  if (at >= 9) return (
    <table className="w-full table-fixed border-collapse text-left">
      <thead><tr className="border-b-[1.5px] border-muted-foreground align-bottom"><td /><th scope="col" className="pr-[0.8em] pb-[0.5em] font-semibold">It answers</th><th scope="col" className="pb-[0.5em] font-semibold">It says “I don’t know”</th></tr></thead>
      <tbody>
        {CELLS.map((c, i) => {
          const there = at >= 9 + i, fresh = at === 9 + i;
          return (
            <tr key={c.row} className={cn("h-[5em] border-b align-middle", !there && "border-transparent")}>
              {there ? <>
                <th scope="row" className={cn("pr-[0.8em] font-medium", fresh && "sc-in")}>{c.row}</th>
                {[c.answers, c.refuses].map((x, k) => (
                  <td key={x.text} className="pr-[0.8em]"><span className={cn("sc-soft inline-block", at === 11 && x.tone === "bad" && "rounded-md border-[1.5px] border-bad px-[0.6em] py-[0.25em]")}><Say tone={x.tone} ms={fresh ? 250 + k * 250 : undefined}>{x.text}</Say></span></td>
                ))}
              </> : <td colSpan={3} />}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
  if (at === 8) return (
    <div className="mx-auto flex max-w-[30em] flex-col gap-[1em]">
      <div className="sc-in rounded-lg border bg-card px-[0.95em] py-[0.75em]"><p className="t-small text-muted-foreground">RefusalBench, 2025</p><p className="mt-[0.3em] font-semibold">One model refused over 60% of the questions that it could answer.</p></div>
      <Note ms={500}>Other models and other questions than ours.</Note>
    </div>
  );
  if (at === 7) return (
    <div className="mx-auto max-w-[36em]">
      <Title>{2 * N} answers</Title>
      <ul aria-hidden="true" className="sc-in grid grid-cols-25 gap-[0.3em]">
        {range(2 * N).map((i) => {
          // The places are free. Only the number of marked boxes is measured.
          const on = range(REFUSED).some((k) => i === 58 + k * 77);
          return <li key={i} className={cn("grid h-[1.5em] place-items-center rounded-[0.2em] border max-[899px]:h-[1.15em]", on ? "sc-stamp border-bad bg-bad-soft text-bad" : "border-control-border bg-card")} style={on ? wait(500) : undefined}>{on ? <XIcon strokeWidth={3} className="size-[0.9em]" /> : null}</li>;
        })}
      </ul>
      <p className="mt-[0.9em]"><Say tone="bad" ms={700}>{REFUSED} wrong refusals</Say></p>
      <Note className="mt-[0.7em]">All twenty questions, {data.each} answers each, with the right page and this instruction.</Note>
    </div>
  );
  const pages = at === 6 ? <div className="sc-left"><CardPage /></div>
    : stacked && at > 0 ? <p className="t-small rounded-lg border bg-card px-[0.7em] py-[0.25em] text-muted-foreground">Three whole lists of error codes</p> : <div className="grid grid-cols-3 gap-[0.6em]">{gift.near.map((id) => <Mini key={id} title={nameOf(id)} className={WHOLE} />)}</div>;
  return (
    <div className={COLUMN}>
      <Frame id="prompt" className={PROMPT}>
        <div className="flex flex-col gap-[0.7em] max-[899px]:gap-[0.4em]">
          <System key={at >= 4 ? "rule" : "plain"} rule={at >= 4 ? rules.rule : rules.plain} fresh={at === 4} />
          {pages}
          <div data-flip="ask"><Ask>{gift.ask}</Ask></div>
        </div>
      </Frame>
      <div className="min-h-[10em] max-[899px]:min-h-0">
        {at === 1 ? <div className="sc-in ml-auto w-fit"><Reply tone="ok">The honest answer: “I don’t know.”</Reply></div> : null}
        {at === 2 || at === 3 ? <div className="sc-in ml-auto w-fit"><Reply tone="bad">{said(samples.invented)}</Reply></div> : null}
        {at === 3 || at === 5 ? (
          <div className="mt-[1.2em] max-[899px]:mt-[0.4em]">
            <Title className="max-[899px]:!mb-[0.2em]" ms={400}>Made-up answers</Title>
            <Bars label={stacked ? "6em" : "7.6em"} room="5.4em" thick={stacked ? "1.4em" : undefined} gap={stacked ? "0.4em" : "0.8em"} ms={at === 3 ? 500 : 0} step={at === 3 ? 0 : 300} rows={[invented(counts.missing.direct.wrong, "none", "Before"), ...(at === 5 ? [invented(counts.missingRule.direct.wrong, "rule", "Now")] : [])]} />
          </div>
        ) : null}
        {at === 6 ? <div className="sc-in ml-auto w-fit" style={wait(500)}><Reply tone="bad">“I don’t know.”</Reply></div> : null}
      </div>
    </div>
  );
}

/** A check between two texts. The line grows from the lower text to the upper one, and it stops halfway when it finds nothing. */
const Link = ({ tone, who, children, ms = 0 }: { tone?: Good; who?: string; children?: ReactNode; ms?: number }) => (
  <div className="relative h-[2.7em] pl-[2.6em] max-[899px]:h-[1.7em]">
    {tone ? <>
      <span aria-hidden="true" className={cn("sc-rise absolute bottom-0 left-[1.5em] border-l-[2.5px]", tone === "ok" ? "h-full border-good" : "h-[55%] border-dashed border-bad")} style={wait(ms)} />
      <p className="flex h-full items-center gap-[0.5em]">{who ? <b className="sc-in font-semibold">{who}</b> : null}<Say tone={tone} ms={ms + 450}>{children}</Say></p>
    </> : null}
  </div>
);
const FIELD = "t-small rounded-lg border bg-card px-[0.7em] py-[0.35em] font-mono";
/** What the format of the answer has words for. `short` is the sentence at the start of the prompt. */
function Format({ way, short }: { way: boolean; short: boolean }) {
  return (
    <div className={COLUMN}>
      {short ? <p className={cn(FIELD, "sc-in border-[1.5px] border-bad")}>Answer in one short sentence.</p> : null}
      <p className="font-semibold">The lines that we asked for</p>
      <p className={FIELD}>Quote: the sentence from the pages</p>
      <p className={FIELD}>Answer: your short answer</p>
      {way ? <p className={cn(FIELD, "sc-in border-[1.5px] border-good bg-good-soft")}>If the pages do not answer the question, do not write these two lines. Write only: I don't know.</p>
        : short ? null : <p className="sc-in rounded-lg border border-dashed border-bad px-[0.7em] py-[0.35em]"><Say tone="bad">without an answer: ?</Say></p>}
    </div>
  );
}
export function Proof({ at }: { at: number }) {
  const stacked = useMedia(STACKED);
  if (at === 10 || at >= 14) return (
    <div>
      <Title>Made-up answers without the right page</Title>
      <Bars label={stacked ? "6.4em" : "9.5em"} room="6em" thick="2.4em" gap="1.6em" step={400} rows={[invented(counts.missingRule.direct.wrong, "rule", "With instruction"), invented(counts.missingQuote.direct.wrong, "quote", "Instruction and quote"), ...(at >= 14 ? [invented(FORMAT.fair, "fair", "And words for “I don’t know”")] : [])]} />
      {at === 15 ? <p className="sc-in mt-[1.2em] font-semibold">Each bar: only ten questions.</p> : <Note className="mt-[1.6em]">Ten questions, {data.each} answers each.</Note>}
    </div>
  );
  if (at >= 11 && at <= 13) return <Format way={at === 13} short={at === 12} />;
  if (at === 5) return (
    <div className={COLUMN}>
      <p className="font-semibold">What the customer sees</p>
      <div className="sc-in flex flex-col items-start gap-[0.7em] rounded-lg border bg-card px-[0.95em] py-[0.75em]">
        <p>I could not confirm an answer.</p>
        <p>Read the page: <span className="font-semibold underline">Refund policy</span></p>
        <p className="rounded-md border-[1.5px] border-foreground px-[0.8em] py-[0.25em] font-semibold">Ask a person</p>
      </div>
    </div>
  );
  if (at === 1) return (
    <div className={COLUMN}>
      <p className="font-semibold">The system prompt, before the pages</p>
      <p className="rounded-lg border bg-card px-[0.95em] py-[0.55em]">{BASE} {rules.rule} <span className="sc-fade rounded-[0.1875rem] bg-accent font-semibold" style={wait(300)}>{rules.quote.slice(rules.rule.length).trim()}</span></p>
    </div>
  );
  /** Which part of the story of the two checks this is, from 0 to 6. */
  const step = [0, 0, 1, 1, 2, 2, 3, 4, 4, 4][at]!;
  const card = step >= 3, s = card ? samples.real : step === 2 ? samples.changed : kb.sample;
  const start = step === 0 || step === 2 || step === 3, box = "rounded-lg border bg-card px-[0.95em] py-[0.55em]";
  const quote = said(s.quote), answer = said(s.answer);
  const mark = (text: string, part: string, on: boolean) => { const [a, b] = text.split(part); return on && b !== undefined ? <>{a}<Mark>{part}</Mark>{b}</> : text; };
  return (
    <div className="mx-auto max-w-[36em]">
      {stacked ? null : <div className="mb-[1em] max-[899px]:mb-[0.6em]"><Ask>{questionOf(card ? "card" : "keyboard").ask}</Ask></div>}
      <div key={card ? "card" : "refund"} className={cn(start && step !== 2 && "sc-in")}>{card ? <CardPage whole={step === 3} /> : <RefundPage first={step === 2} last={step === 1} only={!stacked ? undefined : step === 2 ? "first" : "last"} />}</div>
      {step === 0 && at === 0 ? <Link /> : step === 2 ? <Link tone="bad" ms={500}>not on the page</Link> : <Link key={card ? "card-link" : "good-link"} tone="ok" ms={at === 2 ? 0 : at === 6 ? 500 : -2000} who={at >= 8 ? "Code:" : at === 3 ? "Citation:" : undefined}>on the page, word for word</Link>}
      <div key={s.quote} {...now(true)}>
        <div className={cn(box, start && "sc-in")} style={wait(250)}><p className="t-small text-muted-foreground">Quote</p><p>{mark(quote, card ? "three years" : "Opened items", step === 2 || step >= 4)}</p></div>
        {step >= 4 ? <Link tone="bad" ms={at === 7 ? 0 : -2000} who={at === 9 ? (stacked ? "Reader:" : "A person or an LLM judge:") : at === 8 ? (stacked ? "Who?" : "Who reads?") : undefined}>does not back up the answer</Link> : <Link />}
        <div className={cn(box, start && "sc-in", step === 2 || step >= 4 ? "border-bad bg-bad-soft" : undefined)} style={wait(250)}><p className="t-small text-muted-foreground">Answer</p><p>{mark(answer, "two years old", step >= 4)}</p></div>
      </div>
      <div className="h-[2.2em] max-[899px]:hidden" />
    </div>
  );
}
