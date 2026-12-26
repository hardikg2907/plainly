import { XIcon } from "lucide-react";
import type { ReactNode } from "react";
import data from "@/data/grounded.json";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { FORMAT } from "./grounded-deep.data";
import { Ask, Bars, Frame, type Good, Mark, Mini, nameOf, Note, now, Paper, range, Reply, Say, Title, wait } from "./shapes";

const { counts, samples } = data;
const questionOf = (id: string) => [...data.questions.direct, ...data.questions.step].find((q) => q.id === id)!;
const N = data.questions.direct.length * data.each;
const REFUSED = counts.threeRule.direct.refused + counts.threeRule.step.refused;
const said = (text: string) => `“${text.replaceAll("'", "’")}”`;
const COLUMN = "mx-auto flex max-w-[36em] flex-col gap-[1.2em] max-[899px]:gap-[0.7em]";
/** Three names stand side by side, so a long one needs a second line. */
const WHOLE = "h-full [&>p]:whitespace-normal";

/** `only` leaves out the rule that the words are not about, where the room is small. */
const RefundPage = ({ first, last, only }: { first?: boolean; last?: boolean; only?: "first" | "last" }) => {
  const who = "headphones and earbuds", rest = "All other opened items follow the normal 30 days.";
  return <Paper title="Refund policy" className="max-[899px]:py-[0.5em]">{only === "last" ? "… " : <>Opened {first ? <Mark>{who}</Mark> : who} have a shorter window of 14 days, because we cannot resell them. </>}{only === "first" ? "…" : last ? <Mark>{rest}</Mark> : rest}</Paper>;
};
const CardPage = ({ whole }: { whole?: boolean }) => {
  const line = samples.real.quote, end = "last three years.";
  return <Paper title="Gift cards" className="max-[899px]:py-[0.5em]">{whole ? <Mark>{line}</Mark> : <>{line.replace(end, "")}<Mark>last three years</Mark>.</>}<span className="max-[899px]:hidden"> Enter the code at checkout.</span></Paper>;
};

export function Broken({ at }: { at: number }) {
  return (
    <div className={COLUMN}>
      <Ask>{questionOf("keyboard").ask}</Ask>
      <div className={cn(at === 0 && "sc-in")} style={wait(300)}><RefundPage last /></div>
      <div className="flex min-h-[5.4em] flex-col gap-[0.9em] max-[899px]:min-h-0">
        {at === 1 ? <><div className="sc-in self-end"><Reply tone="bad">{said(samples.keyboard)}</Reply></div><Note ms={400}>A real answer from a small model, {data.model}.</Note></> : null}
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
    <div>
      <Title>Right answers</Title>
      <Bars label={stacked ? "6.4em" : "9.5em"} room="6em" thick="2.2em" gap="1.4em" rows={[right(counts.one.direct.right, "one", "Only the right page"), right(counts.three.direct.right, "three", "With 2 other pages"), right(counts.ten.direct.right, "ten", "With 9 other pages")]} />
      <Note className="mt-[1.6em]">Ten questions, {data.each} answers each, from {data.model}. This is a small test, so a small gap can be luck.</Note>
    </div>
  );
  if (at === 3) return (
    <div className={COLUMN}>
      <Ask>{keyboard.ask}</Ask>
      <ul className="grid gap-[1em] @lg:grid-cols-2 max-[899px]:gap-[0.7em]">
        <li className="sc-in"><Paper title={nameOf("refund-policy")}>All other opened items follow the normal 30 days.</Paper><Say tone="ok" className="mt-[0.4em]">has the answer</Say></li>
        <li className="sc-in" style={wait(400)}><Paper title={nameOf("cancel-order")}>Refuse the delivery, or send the order back when it arrives.</Paper><Say tone="bad" className="mt-[0.4em]">same topic, no answer</Say></li>
      </ul>
    </div>
  );
  if (at === 6) return (
    <div>
      <Title>Right answers</Title>
      <Bars label={stacked ? "6.4em" : "9.5em"} room="6em" thick="2.4em" gap="1.6em" step={400} rows={[right(counts.three.direct.right, "direct", "Only read"), right(counts.three.step.right, "step", "Read, and think one step")]} />
      <Note className="mt-[1.6em]">Two groups of ten questions, {data.each} answers each, with three pages in the prompt.</Note>
    </div>
  );
  if (at === 7) return (
    <div className={COLUMN}>
      <div className="grid grid-cols-2 gap-[1.4em] max-[899px]:gap-[0.8em]">
        <section className="sc-in"><p className="mb-[0.6em] font-semibold">Plainer words</p><Paper title="Parcel size limits">Parcels for a pickup point:<br /><Mark>Up to 10 kg: yes.</Mark><br /><Mark>Above 10 kg: no.</Mark></Paper></section>
        <section className="sc-in" style={wait(400)}><p className="mb-[0.6em] font-semibold">A stronger model</p><Frame id="model" className="bg-card"><Mini title="Parcel size limits" on className={WHOLE} /></Frame></section>
      </div>
      <Note>We did not test these two. Ask the same questions before and after.</Note>
    </div>
  );
  return (
    <div className={COLUMN}>
      <Ask>{questionOf("eight").ask}</Ask>
      <div className={cn(at === 4 && "sc-in")} style={wait(300)}><Paper title="Parcel size limits">A parcel for a pickup point can weigh <Mark>up to 10 kg</Mark>.</Paper></div>
      <div className={cn("flex min-h-[4em] flex-col", stacked && "min-h-0")}>{at === 5 ? <div className="sc-in self-end"><Reply tone="bad">{said(samples.eight)}</Reply></div> : null}</div>
    </div>
  );
}

const invented = (n: number, id: string, label: string) => ({ id, label, value: n / N, text: `${n} of ${N}`, tone: "bad" as const });
const Rule = () => <p className="sc-in rounded-lg border bg-card px-[0.7em] py-[0.45em] max-[899px]:py-[0.3em]"><b className="font-semibold">Instruction: </b>If the pages do not answer the question, say that you don’t know.</p>;

const CELLS = [
  { row: "A page has the answer", answers: { tone: "ok", text: "right, if it fits the page" }, refuses: { tone: "bad", text: "wrong refusal" } },
  { row: "No page has the answer", answers: { tone: "bad", text: "made up" }, refuses: { tone: "ok", text: "honest" } },
] as const;
export function Refuse({ at }: { at: number }) {
  const stacked = useMedia(STACKED), gift = questionOf("gift");
  if (at >= 5) return (
    <table className="w-full table-fixed border-collapse text-left">
      <thead><tr className="border-b-[1.5px] border-muted-foreground align-bottom"><td /><th scope="col" className="pr-[0.8em] pb-[0.5em] font-semibold">It answers</th><th scope="col" className="pb-[0.5em] font-semibold">It says “I don’t know”</th></tr></thead>
      <tbody>
        {CELLS.map((c, i) => {
          const there = at >= 5 + i, fresh = at === 5 + i;
          return (
            <tr key={c.row} className={cn("h-[5em] border-b align-middle", !there && "border-transparent")}>
              {there ? <>
                <th scope="row" className={cn("pr-[0.8em] font-medium", fresh && "sc-in")}>{c.row}</th>
                {[c.answers, c.refuses].map((x, k) => (
                  <td key={x.text} className="pr-[0.8em]"><span className={cn("sc-soft inline-block", at === 7 && x.tone === "bad" && "rounded-md border-[1.5px] border-bad px-[0.6em] py-[0.25em]")}><Say tone={x.tone} ms={fresh ? 250 + k * 250 : undefined}>{x.text}</Say></span></td>
                ))}
              </> : <td colSpan={3} />}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
  if (at === 4) return (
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
      <Note className="mt-[0.7em]">All twenty questions, {data.each} answers each, with the right page and the instruction.</Note>
    </div>
  );
  const pages = at === 3 ? <div className="sc-left"><CardPage /></div>
    : stacked && at > 0 ? <p className="t-small rounded-lg border bg-card px-[0.7em] py-[0.25em] text-muted-foreground">Three lists of error codes</p> : <div className="grid grid-cols-3 gap-[0.6em]">{gift.near.map((id) => <Mini key={id} title={nameOf(id)} className={WHOLE} />)}</div>;
  return (
    <div className={COLUMN}>
      <Frame id="prompt" className="min-h-[14em] bg-card max-[899px]:min-h-0">
        <div className="flex flex-col gap-[0.7em]">
          {at >= 2 ? <Rule /> : null}
          {pages}
          <div data-flip="ask"><Ask>{gift.ask}</Ask></div>
        </div>
      </Frame>
      <div className="min-h-[12.5em] max-[899px]:min-h-0">
        {at === 1 ? <div className="sc-in ml-auto w-fit"><Reply tone="bad">{said(samples.invented)}</Reply></div> : null}
        {at === 1 || at === 2 ? (
          <div className="mt-[1.2em] max-[899px]:mt-[0.7em]">
            <Title className="max-[899px]:!mb-[0.4em]" ms={at === 1 ? 400 : undefined}>Made-up answers</Title>
            <Bars label={stacked ? "6em" : "7.6em"} room="5.4em" gap="0.8em" ms={at === 1 ? 500 : 0} step={at === 1 ? 0 : 300} rows={[invented(counts.missing.direct.wrong, "none", "No instruction"), ...(at === 2 ? [invented(counts.missingRule.direct.wrong, "rule", "With instruction")] : [])]} />
          </div>
        ) : null}
        {at === 3 ? <div className="flex flex-col gap-[0.9em]"><div className="sc-in self-end" style={wait(500)}><Reply tone="bad">“I don’t know.”</Reply></div><Note ms={800}>We made this answer up, to show the error.</Note></div> : null}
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
export function Proof({ at }: { at: number }) {
  const stacked = useMedia(STACKED);
  if (at >= 6) return (
    <div>
      <Title>Made-up answers without the right page</Title>
      <Bars label={stacked ? "6.4em" : "9.5em"} room="6em" thick="2.4em" gap="1.6em" step={400} rows={[invented(counts.missingRule.direct.wrong, "rule", "With instruction"), invented(counts.missingQuote.direct.wrong, "quote", "Instruction and quote"), ...(at === 7 ? [invented(FORMAT.fair, "fair", "And a place for “I don’t know”")] : [])]} />
      <Note className="mt-[1.6em]">Ten questions, {data.each} answers each. Another model can do better or worse, so test yours.</Note>
    </div>
  );
  const card = at >= 3, s = card ? samples.real : at === 2 ? samples.changed : samples.good;
  const start = at === 0 || at === 2 || at === 3, box = "rounded-lg border bg-card px-[0.95em] py-[0.55em]";
  const quote = said(s.quote), answer = said(s.answer);
  const mark = (text: string, part: string, on: boolean) => { const [a, b] = text.split(part); return on && b !== undefined ? <>{a}<Mark>{part}</Mark>{b}</> : text; };
  return (
    <div className="mx-auto max-w-[36em]">
      {stacked ? null : <div className="mb-[1em] max-[899px]:mb-[0.6em]"><Ask>{questionOf(card ? "card" : "keyboard").ask}</Ask></div>}
      <div key={card ? "card" : "refund"} className={cn(start && at !== 2 && "sc-in")}>{card ? <CardPage whole={at === 3} /> : <RefundPage first={at === 2} last={at === 1} only={!stacked ? undefined : at === 2 ? "first" : "last"} />}</div>
      {at === 0 ? <Link /> : at === 2 ? <Link tone="bad" ms={500}>not on the page</Link> : <Link key={card ? "card-link" : "good-link"} tone="ok" ms={at === 1 ? 0 : at === 3 ? 500 : -2000} who={at === 5 ? "Code:" : undefined}>on the page, word for word</Link>}
      <div key={s.quote} {...now(true)}>
        <div className={cn(box, start && "sc-in")} style={wait(250)}><p className="t-small text-muted-foreground">Quote</p><p>{mark(quote, card ? "three years" : "Opened items", at === 2 || at >= 4)}</p></div>
        {at >= 4 ? <Link tone="bad" ms={at === 4 ? 0 : -2000} who={at === 5 ? "A reader:" : undefined}>does not back up the answer</Link> : <Link />}
        <div className={cn(box, start && "sc-in", at === 2 || at >= 4 ? "border-bad bg-bad-soft" : undefined)} style={wait(250)}><p className="t-small text-muted-foreground">Answer</p><p>{mark(answer, "two years old", at >= 4)}</p></div>
      </div>
      {at === 0 ? <Note className="mt-[0.9em] max-[899px]:mt-[0.5em]" ms={500}>All quotes and answers in this part are real.</Note> : <div className="h-[2.2em] max-[899px]:hidden" />}
    </div>
  );
}
