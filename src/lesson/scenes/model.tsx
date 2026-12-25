import model from "@/data/model.json";
import { cn } from "@/lib/utils";
import { Ask, Bars, Dots, Frame, Mark, Note, now, Paper, Reply, Say, Title, wait } from "./shapes";

type Chance = { w: string; p: number };
const SOURCE = `Measured with a small model, ${model.model}.`;
const steps = model.next.map((s) => ({ take: s.take, words: s.words.filter((w) => w.p >= 1) }));

const dash = (s: string) => s.replace(/(\d)-(\d)/g, "$1–$2");
/** The next words that a model finds likely, each with its chance. */
const Chances = ({ words, take, ms, flip }: { words: Chance[]; take?: string; ms?: number; flip?: boolean }) => (
  <>
    <Title>Likely next words</Title>
    <Bars label="9.8em" room="3.4em" thick="1.55em" gap="0.85em" step={90} ms={ms} rows={words.map((w) => ({
      label: <span className={cn("text-[1.1em] whitespace-nowrap", w.w === take && "font-semibold")}><span data-flip={flip ? `w-${w.w}` : undefined} className="inline-block">{dash(w.w)}</span></span>,
      value: w.p / 100, text: `${w.p}%`, tone: w.w === take ? "ink" : "quiet",
    }))} />
  </>
);

/** The open place in a sentence. It is a mark and not a box, so nobody tries to type into it. */
const Gap = () => <span aria-label="the next word" className="inline-block rounded-[0.2em] bg-track px-[0.55em] leading-[1.15] font-semibold text-muted-foreground">?</span>;

function Sentence({ start, words, gap }: { start: string; words: string[]; gap: boolean }) {
  return (
    <p className="min-h-[2.8em] text-[1.6em] leading-[1.4] font-medium">
      {start}{" "}
      {words.map((w, i) => <span key={w}><span data-flip={`w-${w}`} className="sc-in inline-block font-semibold underline decoration-2 underline-offset-[0.2em]" style={wait(i * 450)}>{w}</span> </span>)}
      {gap ? <Gap /> : null}
    </p>
  );
}

export function Grow({ at }: { at: number }) {
  if (at === 4) return (
    <div className="flex flex-col gap-[1.4em]">
      <Sentence start="You can pay by credit" words={[]} gap />
      <div><Chances words={model.card.slice(0, 3)} take="card" /></div>
      <Note>{SOURCE}</Note>
    </div>
  );
  const done = at >= 3 ? 4 : Math.max(0, at - 1);
  return (
    <div className="flex flex-col gap-[1.4em]">
      <Sentence start="Thank you for your order. Your lamp will" words={steps.slice(0, done).map((s) => s.take)} gap={at < 3} />
      {at === 0 ? <p className="text-[1.1em] text-muted-foreground">Think of a word, then continue.</p> : null}
      {at === 1 || at === 2 ? <div key={at}><Chances words={steps[at - 1]!.words.slice(0, 4)} take={steps[at - 1]!.take} flip ms={at === 2 ? 450 : 0} /></div> : null}
      {at === 3 ? (
        <ol className="grid grid-cols-2 gap-x-[1.4em] gap-y-[1.2em] @lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.take} className="sc-in border-t-[1.5px] border-muted-foreground pt-[0.5em]" style={wait(i * 450)}>
              <Note className="mb-[0.3em]">Word {i + 1}</Note>
              {s.words.slice(0, 3).map((w) => <p key={w.w} className={cn("flex justify-between gap-2 leading-[1.7]", w.w === s.take ? "font-semibold" : "text-muted-foreground")}><span>{dash(w.w)}</span><span>{w.p}%</span></p>)}
            </li>
          ))}
        </ol>
      ) : null}
      {at > 0 ? <Note>{SOURCE}{at === 3 ? " For this picture, it took the most likely one each time." : ""}</Note> : null}
    </div>
  );
}

const SHIP = [{ key: "1 day", label: "1 day or less" }, { key: "2 or 3 days", label: "2–3 days" }, { key: "4 or 5 days", label: "4–5 days" }, { key: "6 or 7 days", label: "6–7 days" }, { key: "longer", label: "longer" }];
export function Pile({ at }: { at: number }) {
  return (
    <div className="flex flex-col gap-[1.3em]">
      <p className="text-[1.25em] leading-snug font-medium">Thank you for your order. Your lamp will be shipped within <Gap /></p>
      {at === 0 ? <div><Chances words={steps[3]!.words.slice(0, 5)} /></div> : (
        <>
          <div {...now(at !== 2)}><Dots big piles={SHIP} states={at < 3 ? [model.ship] : [model.ship, model.shipZero]} /></div>
          {at === 2 ? (
            <div data-now className="flex flex-wrap gap-[0.7em]">
              <Reply className="sc-in">…within 24 hours.</Reply>
              <span className="sc-in" style={wait(350)}><Reply>…within 3 to 10 business days.</Reply></span>
            </div>
          ) : null}
        </>
      )}
      <Note>{at === 0 ? SOURCE : at < 3 ? `${model.runs} answers from the same model, sorted by the longest time they allow. “24 hours” is the most likely single answer, but many different answers end at 4 or 5 days.` : `${model.runs} more answers, now with temperature 0. Every one says 24 hours.`}</Note>
    </div>
  );
}

const YEARS = Object.entries(model.year).filter(([y]) => /^\d+$/.test(y)).sort(([a], [b]) => Number(a) - Number(b));
export function Facts({ at }: { at: number }) {
  const nepal = at < 2;
  return (
    <div className="flex flex-col gap-[1.3em]">
      <div key={nepal ? "a" : "b"} className="sc-in text-[1.1em]"><Ask>{nepal ? "What is the capital of Nepal? Answer with one word." : "In which year did the online shop Deskly open? Answer with the year only."}</Ask></div>
      {nepal ? <div key="dots-a" {...now(at === 0)}><Dots big per={10} piles={[{ key: "Kathmandu", label: "Kathmandu", tone: "ok" }]} states={[model.capital]} /></div> : null}
      {at === 3 ? <div key="dots-b" data-now><Dots big per={2} piles={YEARS.map(([key]) => ({ key, label: key }))} states={[Object.fromEntries(YEARS)]} className="gap-[0.3em]" /></div> : null}
      {at === 1 || at === 2 ? (
        <div key={`t${at}`} data-now><Paper tag="A very small part of its training text" className="sc-in">
          <span className="leading-relaxed">{at === 1 ? <>… <Mark>Kathmandu</Mark>, the capital of Nepal … flights to <Mark>Kathmandu</Mark> … the old city of <Mark>Kathmandu</Mark> … born in <Mark>Kathmandu</Mark> … a map of <Mark>Kathmandu</Mark> …</>
            : <>… opened a small shop … a desk for two people … founded in 2015 … the shop opened in 2019 …</>}</span>
          {at === 2 ? <div className="mt-[0.7em]"><Say tone="bad" ms={400}>nothing about Deskly</Say></div> : null}
        </Paper></div>
      ) : null}
      <div {...now(at === 1 || at === 2)}><Note>{at === 1 || at === 2 ? "We made these lines up. The real text is far too large to show." : `${model.runs} answers. ${SOURCE}`}</Note></div>
    </div>
  );
}

const LAMP = [{ key: "brass", label: "“brass”", tone: "ok" as const }, { key: "other", label: "something else", tone: "bad" as const }];
export function Memory({ at }: { at: number }) {
  return (
    <div className="grid gap-[1.4em] @lg:grid-cols-2">
      <div className="flex flex-col gap-[1.2em]">
        <Frame id="prompt" className="min-h-[10em]">
          <div className="flex flex-col items-start gap-[0.6em]">
            {at === 3 ? <span data-flip="monday"><Ask>I ordered the brass lamp.</Ask></span> : null}
            <span data-flip="now"><Ask>{at < 2 ? "Do you have a lamp for a small desk?" : "Which lamp did I order?"}</Ask></span>
          </div>
        </Frame>
        {at === 2 ? <div data-now className="px-[0.95em]"><Note className="mb-[0.4em]">Monday, in another chat</Note><span data-flip="monday" className="block"><Ask className="border-dashed text-muted-foreground">I ordered the brass lamp.</Ask></span></div> : null}
      </div>
      {at < 2 ? (
        <div className="flex flex-col gap-[1.2em]">
          <Frame id="model" className="min-h-[6em]"><p>{at === 0 ? "It reads the whole prompt, then it writes." : "It knows its training and the prompt."}</p></Frame>
          {at === 1 ? (
            <div data-now>
              <Note className="mb-[0.5em]">It can’t see</Note>
              <ul className="flex flex-col gap-[0.5em]">
                {["your files", "your database", "yesterday’s chat"].map((name, i) => <li key={name} className="sc-in rounded-lg border border-dashed border-control-border px-[0.9em] py-[0.4em]" style={wait(i * 180)}><Say tone="bad"><span className="font-medium text-foreground">{name}</span></Say></li>)}
              </ul>
            </div>
          ) : null}
        </div>
      ) : (
        <div data-now>
          <Dots per={8} piles={LAMP} states={at === 2 ? [model.lampAlone] : [model.lampAlone, model.lampAgain]} />
          <Note className="mt-[1em]">{model.runs} answers to “Which lamp did I order?” {SOURCE}</Note>
        </div>
      )}
    </div>
  );
}
