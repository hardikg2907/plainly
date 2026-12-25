import { CheckIcon, MinusIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { NodeId } from "@/content/types";
import data from "@/data/grounded.json";
import { cn } from "@/lib/utils";
import { ICONS } from "../pipe";
import { NAMES } from "../pipe-layout";
import { Ask, Bars, Frame, Mark, Mini, nameOf, Note, now, Paper, Reply, Say, Title, wait } from "./shapes";

type Kind = "right" | "refused" | "wrong";
type Count = Record<Kind, number>;
const { counts, samples } = data;
const questionOf = (id: string) => [...data.questions.direct, ...data.questions.step].find((q) => q.id === id)!;
const N = data.questions.direct.length * data.each;
const SOURCE = `${data.questions.direct.length} questions, ${data.each} answers each, from a small model, ${data.model}.`;
const Said = ({ children }: { children: string }) => <>“{children.replaceAll("'", "’")}”</>;

const RefundPage = ({ mark = "end" }: { mark?: "end" | "start" }) => {
  const first = "Opened headphones and earbuds", last = "All other opened items follow the normal 30 days.";
  return <Paper tag="Help page" title="Refund policy">{mark === "start" ? <Mark>{first}</Mark> : first} have a shorter window of 14 days, because we cannot resell them. {mark === "end" ? <Mark>{last}</Mark> : last}</Paper>;
};
const CardPage = () => <Paper tag="Help page" title="Gift cards">Gift cards are sent by email and <Mark>last three years</Mark>.</Paper>;

const PLACES: { id: NodeId; ask: string; found: ReactNode }[] = [
  { id: "search", ask: "Is the right page among the results?", found: <Say tone="ok">Yes, it is there.</Say> },
  { id: "prompt", ask: "Can the model use the page?", found: <span className="font-semibold">Not sure yet.</span> },
  { id: "answer", ask: "Does it say what the page says?", found: <Say tone="bad">No, 14 is not 30.</Say> },
];
/** One wrong answer, and the three places to look at. The first beat has no list yet. */
export function Broken({ at }: { at: number }) {
  return (
    <div className="flex flex-col gap-[1.1em]">
      <div {...now(at === 0)} className="grid items-start gap-[1.2em] @lg:grid-cols-2">
        <div className="flex flex-col gap-[0.7em]">
          <Ask>{questionOf("keyboard").ask}</Ask>
          <div className="sc-in self-end" style={wait(400)}><Reply tone="bad"><Said>{samples.keyboard}</Said></Reply></div>
        </div>
        <div className="sc-in" style={wait(800)}><RefundPage /></div>
      </div>
      {at === 0 ? <Note>A real answer from a small model, {data.model}. The page was in its prompt.</Note> : (
        <ol {...now(at === 1)} aria-label="Three places that can break">
          {PLACES.map(({ id, ask, found }, i) => {
            const Icon = ICONS[id], on = at === i + 2;
            return (
              <li key={id} {...now(on)} className={cn("sc-in grid grid-cols-[1.4em_1.3em_1fr] items-center gap-x-[0.7em] gap-y-[0.2em] border-t py-[0.6em] last:border-b @lg:grid-cols-[1.4em_1.3em_4.4em_1fr_9.5em]", on && "bg-accent")} style={wait(i * 250)}>
                <b className="pl-[0.4em] font-semibold text-muted-foreground">{i + 1}</b>
                <Icon aria-hidden="true" strokeWidth={1.8} className="size-[1.2em]" />
                <b className="font-semibold">{NAMES[id]}</b>
                <span className="col-start-3 @lg:col-start-auto">{ask}</span>
                <span className="col-start-3 min-h-[1.4em] @lg:col-start-auto">{at >= i + 2 ? <span className="sc-in inline-block" style={wait(300)}>{found}</span> : null}</span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

const score = (c: Count, id: string, label: string) => ({ id, label, value: c.right / N, text: `${c.right} of ${N}` });
export function Crowd({ at }: { at: number }) {
  const keyboard = questionOf("keyboard"), others = keyboard.near.slice(0, 2);
  if (at === 0) return (
    <div className="grid items-start gap-[1.4em] @lg:grid-cols-[3fr_2fr]">
      <Frame id="prompt">
        <div className="flex flex-col gap-[0.7em]"><Mini title={nameOf(keyboard.page)} on /><Ask>{keyboard.ask}</Ask></div>
      </Frame>
      <div data-now className="sc-left" style={wait(300)}>
        <p className="mb-[0.6em] font-semibold">Left out for this test</p>
        <div className="flex flex-col gap-[0.6em]">{others.map((id) => <Mini key={id} title={nameOf(id)} />)}</div>
      </div>
    </div>
  );
  if (at === 1) return (
    <div>
      <Title>Right answers</Title>
      <Bars label="9.5em" room="6em" rows={[score(counts.one.direct, "one", "Only the right page"), score(counts.three.direct, "three", "With 2 other pages"), score(counts.ten.direct, "ten", "With 9 other pages")]} />
      <Note className="mt-[1.6em]">{SOURCE} The answer stands on the right page each time. With so few questions, a gap of some answers can be luck.</Note>
    </div>
  );
  if (at === 2) return (
    <div>
      <Title>Three pages for one question</Title>
      <div className="mb-[1em]"><Ask>{keyboard.ask}</Ask></div>
      <ul className="grid gap-[0.8em] @lg:grid-cols-3">
        {[
          { id: "refund-policy", text: "All other opened items follow the normal 30 days.", tag: <Say tone="ok">has the answer</Say> },
          { id: "cancel-order", text: "Refuse the delivery, or send the order back when it arrives.", tag: <Say tone="bad">same topic, no answer: a distractor</Say> },
          { id: "gift-cards", text: "Gift cards are sent by email and last three years.", tag: <span className="font-semibold">another topic</span> },
        ].map((p, i) => <li key={p.id} {...now(i === 1)} className="sc-in flex flex-col gap-[0.5em]" style={wait(i * 300)}><Paper title={nameOf(p.id)}>{p.text}</Paper><span className="t-small">{p.tag}</span></li>)}
      </ul>
    </div>
  );
  return (
    <div className="grid items-start gap-x-[1.6em] gap-y-[1.1em] @lg:grid-cols-2">
      <div className="flex flex-col gap-[0.7em]">
        <Ask>{questionOf("eight").ask}</Ask>
        <Paper tag="Help page" title="Parcel size limits">A parcel for a pickup point can weigh <Mark>up to 10 kg</Mark>.</Paper>
        <div className="sc-in self-end" style={wait(400)}><Reply tone="bad"><Said>{samples.eight}</Said></Reply></div>
      </div>
      {at === 3 ? (
        <div data-now className="sc-in" style={wait(700)}>
          <p className="mb-[0.8em] font-semibold">Right answers, with the right page</p>
          <Bars label="6.5em" room="5.4em" ms={700} rows={[score(counts.three.direct, "direct", "Read it"), score(counts.three.step, "step", "Think one step")]} />
          <Note className="mt-[1.1em]">Twice ten questions, {data.each} answers each, with 3 pages in the prompt.</Note>
        </div>
      ) : (
        <div data-now>
          <p className="mb-[0.5em] font-semibold">What you can try</p>
          <ul className="flex flex-col gap-[0.6em]">
            {["A stronger model, on the same questions", "Plainer words on the page: “Up to 10 kg: yes. Above 10 kg: no.”"].map((t, i) => <li key={t} className="sc-in rounded-lg border bg-card px-[0.95em] py-[0.7em] font-medium" style={wait(i * 300)}>{t}</li>)}
          </ul>
          <Note className="mt-[0.9em]">We did not test these two. Run your own questions before and after.</Note>
        </div>
      )}
    </div>
  );
}

const KINDS = {
  right: { Icon: CheckIcon, name: "right", bar: "bg-good", ink: "text-good" },
  refused: { Icon: MinusIcon, name: "“I don’t know”", bar: "bg-foreground/35", ink: "text-foreground" },
  wrong: { Icon: XIcon, name: "wrong", bar: "bg-bad", ink: "text-bad" },
};
/** Counted answers as one bar with up to three parts. The counts stand under it with a sign, so nobody needs the colour. */
function Split({ label, count, names, ms = 0 }: { label: string; count: Count; names?: Partial<Record<Kind, string>>; ms?: number }) {
  const all = count.right + count.refused + count.wrong;
  const kinds = (["right", "refused", "wrong"] as const).filter((k) => count[k] || !names || k in names);
  return (
    <div className="sc-in" style={wait(ms)}>
      <p className="mb-[0.35em] font-medium">{label}</p>
      <div aria-hidden="true" className="flex h-[1.5em] gap-[2px]">
        {kinds.map((k) => (count[k] ? <span key={k} className={cn("sc-bar rounded-[2px]", KINDS[k].bar)} style={{ width: `${(100 * count[k]) / all}%`, ...wait(ms + 150) }} /> : null))}
      </div>
      <p className="mt-[0.35em] flex flex-wrap gap-x-[1.3em]">
        {kinds.map((k) => {
          const { Icon, name, ink } = KINDS[k];
          return <span key={k} className={cn("t-small inline-flex items-center gap-[0.35em] font-semibold", ink)}><Icon aria-hidden="true" strokeWidth={2.6} className="size-[1em]" />{count[k]} {names?.[k] ?? name}</span>;
        })}
      </p>
    </div>
  );
}
const INVENTED = { refused: "“I don’t know”", wrong: "made up" };
const both = (k: "three" | "threeRule"): Count => ({ right: counts[k].direct.right + counts[k].step.right, refused: counts[k].direct.refused + counts[k].step.refused, wrong: counts[k].direct.wrong + counts[k].step.wrong });

const CELLS = [
  { row: "The pages have the answer", answers: { tone: "ok", text: "right, if it says what the page says" }, refuses: { tone: "bad", text: "wrong refusal" } },
  { row: "The pages don’t have it", answers: { tone: "bad", text: "made up" }, refuses: { tone: "ok", text: "honest" } },
] as const;
export function Refuse({ at }: { at: number }) {
  const gift = questionOf("gift");
  if (at === 4) return (
    <table className="w-full border-collapse text-left">
      <caption className="t-title text-left">Two ways to be wrong</caption>
      <thead><tr className="border-b-[1.5px] border-muted-foreground"><td /><th scope="col" className="pr-[1em] pb-[0.5em] font-semibold">It answers</th><th scope="col" className="pb-[0.5em] font-semibold">It says “I don’t know”</th></tr></thead>
      <tbody>
        {CELLS.map((c, i) => (
          <tr key={c.row} className="border-b align-top">
            <th scope="row" className="py-[1em] pr-[1em] font-medium">{c.row}</th>
            {[c.answers, c.refuses].map((x, k) => <td key={x.text} className="py-[1em] pr-[1em]"><Say tone={x.tone} ms={(i * 2 + k) * 250}>{x.text}</Say></td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
  if (at === 3) return (
    <div className="flex flex-col gap-[1.3em]">
      <Title className="!mb-0">The right page is in the prompt</Title>
      <Split label="Without the rule" count={both("three")} />
      <Split label="With the rule" count={both("threeRule")} ms={400} />
      <Note>Twenty questions, {data.each} answers each, from {data.model}. The answers of a larger model can look very different.</Note>
    </div>
  );
  return (
    <div className="grid items-start gap-[1.4em] @lg:grid-cols-2">
      <div {...now(at !== 1)} className="flex flex-col gap-[0.8em]">
        <Frame id="prompt">
          <div className="flex flex-col gap-[0.6em]">
            {at >= 1 ? <p className="t-small sc-in rounded-lg border bg-card px-[0.7em] py-[0.45em]"><b className="font-semibold">Rule: </b>If the pages do not answer the question, say that you don’t know.</p> : null}
            {at === 2 ? <div className="sc-left"><CardPage /></div> : <Paper tag={`${gift.near.length} help pages`} title="Error codes for gift cards" />}
            <Ask>{gift.ask}</Ask>
          </div>
        </Frame>
      </div>
      {at === 2 ? (
        <div className="flex flex-col items-start gap-[0.9em]">
          <div className="sc-in" style={wait(400)}><Reply tone="bad">“I don’t know.”</Reply></div>
          <p className="sc-stamp rounded-md border-[1.5px] border-bad px-[0.7em] py-[0.2em]" style={wait(900)}><Say tone="bad">The page has the answer.</Say></p>
          <Note>We made up this answer to show the error. The next picture has the real counts.</Note>
        </div>
      ) : (
        <div {...now(at === 1)} className="flex flex-col gap-[1em]">
          {at === 0 ? <div className="sc-in" style={wait(300)}><Reply tone="bad"><Said>{samples.invented}</Said></Reply></div> : null}
          <Split label="Right page missing, without the rule" count={counts.missing.direct} names={INVENTED} ms={at === 0 ? 700 : 0} />
          {at === 1 ? <Split label="Right page missing, with the rule" count={counts.missingRule.direct} names={INVENTED} ms={300} /> : null}
          <Note>{SOURCE}</Note>
        </div>
      )}
    </div>
  );
}

const Check = ({ who, ask, tone, found, ms }: { who: string; ask: string; tone: "ok" | "bad"; found: string; ms: number }) => (
  <li className="sc-in border-t py-[0.6em] last:border-b" style={wait(ms)}>
    <p><b className="font-semibold">{who}: </b>{ask}</p>
    <Say tone={tone} className="mt-[0.15em]" ms={ms + 300}>{found}</Say>
  </li>
);
export function Proof({ at }: { at: number }) {
  if (at === 4) return (
    <div className="flex flex-col gap-[1.3em]">
      <Title className="!mb-0">The right page is missing</Title>
      <Split label="With the rule" count={counts.missingRule.direct} names={INVENTED} />
      <Split label="With the rule, and a quote for each answer" count={counts.missingQuote.direct} names={INVENTED} ms={400} />
      <Note>{SOURCE} Another model can do better or worse, so test yours.</Note>
    </div>
  );
  const s = at === 0 ? samples.good : at === 1 ? samples.changed : samples.real;
  const card = at >= 2;
  return (
    <div className="grid items-start gap-[1.4em] @lg:grid-cols-2">
      <div className="flex flex-col gap-[0.8em]">
        <Ask>{questionOf(card ? "card" : "keyboard").ask}</Ask>
        {card ? <CardPage /> : <RefundPage mark={at === 1 ? "start" : "end"} />}
      </div>
      <div data-now className="flex flex-col gap-[0.9em]">
        <div key={s.answer} className={cn("sc-in rounded-xl rounded-br-[3px] border px-[0.9em] py-[0.7em]", at === 0 ? "bg-card" : "border-bad bg-bad-soft")}>
          <p><Said>{s.answer}</Said></p>
          <p className="mt-[0.6em] border-l-[3px] border-muted-foreground pl-[0.7em]"><span className="t-small block text-muted-foreground">Quote</span><Said>{s.quote}</Said></p>
        </div>
        {at === 0 ? null : (
          <ol aria-label="The checks">
            {at === 1 ? <Check who="Code" ask="Is this sentence on the page?" tone="bad" found="No. The model changed it." ms={400} /> : <Check who="Code" ask="Is this sentence on the page?" tone="ok" found="Yes, word for word." ms={at === 2 ? 400 : 0} />}
            {at === 3 ? <Check who="A reader" ask="Does it back up the answer?" tone="bad" found="No. Two years is less than three." ms={400} /> : null}
          </ol>
        )}
        {at === 0 ? <Note>All answers in this part are real. We asked for a quote with each one.</Note> : null}
      </div>
    </div>
  );
}
