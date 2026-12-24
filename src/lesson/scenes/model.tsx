import model from "@/data/model.json";
import { cn } from "@/lib/utils";
import { Ask, Dots, Frame, Mark, Note, Paper, Reply, wait } from "./shapes";

type Chance = { w: string; p: number };
const SOURCE = `Measured with a small model, ${model.model}.`;
const steps = model.next.map((s) => ({ take: s.take, words: s.words.filter((w) => w.p >= 1) }));

const dash = (s: string) => s.replace(/(\d)-(\d)/g, "$1–$2");
/** The next words that a model finds likely, each with its chance. */
function Chances({ words, take, ms = 0, flip }: { words: Chance[]; take?: string; ms?: number; flip?: boolean }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {words.map((w, i) => (
        <li key={w.w} className="sc-in grid grid-cols-[142px_1fr_40px] items-center gap-2 sm:grid-cols-[172px_1fr_52px]" style={wait(ms + i * 90)}>
          <span className={cn("font-serif text-[18px] whitespace-nowrap sm:text-[21px]", w.w === take && "font-semibold")}><span data-flip={flip ? `w-${w.w}` : undefined} className="inline-block">{dash(w.w)}</span></span>
          <span aria-hidden="true" className="block h-4 rounded-full bg-muted"><span className={cn("sc-bar block h-full rounded-full", w.w === take ? "bg-foreground" : "bg-foreground/35")} style={{ width: `${w.p}%`, ...wait(ms + i * 90) }} /></span>
          <span className="text-right text-[16px] tabular-nums">{w.p}%</span>
        </li>
      ))}
    </ul>
  );
}

function Sentence({ start, words, gap }: { start: string; words: string[]; gap: boolean }) {
  return (
    <p className="min-h-[2.8em] font-serif text-[23px] leading-[1.4] sm:text-[28px]">
      {start}{" "}
      {words.map((w, i) => <span key={w}><span data-flip={`w-${w}`} className="sc-in inline-block font-semibold underline decoration-[1.5px] underline-offset-4" style={wait(i * 450)}>{w}</span> </span>)}
      {gap ? <span aria-label="a gap" className="inline-block w-24 border-b-2 border-dashed border-foreground" /> : null}
    </p>
  );
}

export function Grow({ at }: { at: number }) {
  if (at === 4) return (
    <div className="flex flex-col gap-5">
      <Sentence start="You can pay by credit" words={[]} gap />
      <Chances words={model.card.slice(0, 3)} take="card" />
      <Note>{SOURCE}</Note>
    </div>
  );
  const done = at >= 3 ? 4 : Math.max(0, at - 1);
  return (
    <div className="flex flex-col gap-5">
      <Sentence start="Thank you for your order. Your lamp will" words={steps.slice(0, done).map((s) => s.take)} gap={at < 3} />
      {at === 1 || at === 2 ? <div key={at}><Chances words={steps[at - 1]!.words.slice(0, 4)} take={steps[at - 1]!.take} flip ms={at === 2 ? 450 : 0} /></div> : null}
      {at === 3 ? (
        <ol className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.take} className="sc-in border-t-[1.5px] border-foreground pt-1.5" style={wait(i * 450)}>
              <Note>Pick {i + 1}</Note>
              {s.words.slice(0, 3).map((w) => <p key={w.w} className={cn("flex justify-between gap-2 font-serif text-[18px]", w.w === s.take ? "font-semibold" : "text-muted-foreground")}><span>{dash(w.w)}</span><span className="tabular-nums">{w.p}%</span></p>)}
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
    <div className="flex flex-col gap-5">
      <Sentence start="Thank you for your order. Your lamp will be shipped within" words={[]} gap />
      {at === 0 ? <Chances words={steps[3]!.words.slice(0, 5)} /> : (
        <>
          <Dots big piles={SHIP} states={at < 3 ? [model.ship] : [model.ship, model.shipZero]} />
          {at === 2 ? (
            <div className="flex flex-wrap gap-2.5">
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
    <div className="flex flex-col gap-4">
      <div key={nepal ? "a" : "b"} className="sc-in"><Ask>{nepal ? "What is the capital of Nepal? Answer with one word." : "In which year did the online shop Deskly open? Answer with the year only."}</Ask></div>
      {nepal ? <div key="dots-a"><Dots big per={10} piles={[{ key: "Kathmandu", label: "Kathmandu", tone: "ok" }]} states={[model.capital]} /></div> : null}
      {at === 3 ? <div key="dots-b"><Dots big per={2} piles={YEARS.map(([key]) => ({ key, label: key }))} states={[Object.fromEntries(YEARS)]} className="gap-1" /></div> : null}
      {at === 1 || at === 2 ? (
        <Paper key={`t${at}`} tag="A very small part of its training text" className="sc-in">
          {at === 1 ? <>… <Mark>Kathmandu</Mark>, the capital of Nepal … flights to <Mark>Kathmandu</Mark> … the old city of <Mark>Kathmandu</Mark> … born in <Mark>Kathmandu</Mark> … a map of <Mark>Kathmandu</Mark> …</>
            : <>… opened a small shop … a desk for two people … founded in 2015 … the shop opened in 2019 … <span className="font-sans text-[15px] font-semibold text-bad">✕ nothing about Deskly</span></>}
        </Paper>
      ) : null}
      <Note>{at === 1 || at === 2 ? "We made these lines up. The real text is far too large to show." : `${model.runs} answers. ${SOURCE}`}</Note>
    </div>
  );
}

const Outside = ({ name }: { name: string }) => <li className="sc-in rounded-[8px] border border-dashed border-foreground/60 px-3 py-1.5 text-[14px] text-muted-foreground"><span className="font-semibold text-bad">✕ </span>{name}</li>;
const LAMP = [{ key: "brass", label: "“brass”", tone: "ok" as const }, { key: "other", label: "something else", tone: "bad" as const }];
export function Memory({ at }: { at: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Frame name="Prompt" className="min-h-[150px]">
          <div className="flex flex-col items-end gap-2">
            {at === 3 ? <span data-flip="monday"><Ask small>I ordered the brass lamp.</Ask></span> : null}
            <span data-flip="now"><Ask small>{at < 2 ? "Do you have a lamp for a small desk?" : "Which lamp did I order?"}</Ask></span>
          </div>
        </Frame>
        {at === 2 ? <div className="self-end opacity-60"><Note className="mb-1 text-right">Monday, in another chat</Note><span data-flip="monday" className="block"><Ask small>I ordered the brass lamp.</Ask></span></div> : null}
      </div>
      {at < 2 ? (
        <div className="flex flex-col gap-3">
          <Frame name="Model" className="min-h-[74px]"><Note>{at === 0 ? "It reads the whole prompt, then it writes." : "It knows its training and the prompt."}</Note></Frame>
          {at === 1 ? <ul className="flex flex-wrap gap-2"><Outside name="your files" /><Outside name="your database" /><Outside name="yesterday’s chat" /></ul> : null}
        </div>
      ) : (
        <div>
          <Dots per={10} piles={LAMP} states={at === 2 ? [model.lampAlone] : [model.lampAlone, model.lampAgain]} />
          <Note className="mt-3">{model.runs} answers to “Which lamp did I order?” {SOURCE}</Note>
        </div>
      )}
    </div>
  );
}
