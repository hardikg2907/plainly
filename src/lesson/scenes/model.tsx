import { ArrowDownIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import model from "@/data/model.json";
import { cn } from "@/lib/utils";
import { Ask, Bars, Dots, Frame, Mark, Note, now, Paper, Reply, Say, Title, wait } from "./shapes";

type Chance = { w: string; p: number };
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

const START = "Thank you for your order. Your lamp will";
const LINE = "min-h-[2.8em] text-[1.6em] leading-[1.4] font-medium";
/** Room for the longest list, so the sentence above it stands still. */
const UNDER = "min-h-[14em] max-[899px]:min-h-[12em]";

/** The finished sentence. A click on a word shows the list that it came from. */
function Finished() {
  const [open, setOpen] = useState<number | null>(null);
  const word = open === null ? undefined : steps[open];
  return (
    <>
      <p className={LINE}>
        {START}{" "}
        {steps.map((s, i) => (
          <span key={s.take}><span data-flip={`w-${s.take}`} className="sc-in inline-block" style={wait(Math.max(0, i - 1) * 450)}>
            <button type="button" aria-pressed={open === i} onClick={() => setOpen(i)} className={cn("-mx-[0.1em] rounded-[0.2em] px-[0.1em] font-semibold underline decoration-2 underline-offset-[0.2em] hover:bg-accent", open === i && "bg-accent")}>{s.take}</button>{i === steps.length - 1 ? "." : ""}
          </span> </span>
        ))}
      </p>
      <div aria-live="polite" className={UNDER}>{word ? <div key={open}><Chances words={word.words.slice(0, 4)} take={word.take} /></div> : null}</div>
    </>
  );
}

/** Where the model comes from: text goes in, before anybody asks it anything. */
const Reading = () => (
  <div className="sc-in mx-auto flex max-w-[22em] flex-col items-center gap-[0.5em]">
    <Paper tag="A huge amount of text" className="w-full">
      <span aria-hidden="true" className="flex flex-col gap-[0.45em] py-[0.3em]">
        {["w-full", "w-5/6", "w-11/12", "w-2/3"].map((w) => <i key={w} className={cn("block h-[0.1875rem] rounded-full bg-track", w)} />)}
      </span>
    </Paper>
    <ArrowDownIcon aria-hidden="true" className="sc-in size-[1.4em] text-muted-foreground" style={wait(250)} />
    <Frame id="model" name="Large language model (LLM)" className="sc-in w-full !pb-[0.1em] text-center [&>p]:justify-center" />
  </div>
);

/** A word that the model writes in parts. The parts are the measured ones. */
const Tokens = () => (
  <div className="mx-auto flex max-w-[26em] flex-col items-center gap-[1em] text-[1.3em]">
    <p className="text-center font-medium">One word: <b className="font-semibold">“earbuds”</b><span className="block text-[0.75em] font-normal text-muted-foreground">from a customer’s message to Deskly</span></p>
    <ArrowDownIcon aria-hidden="true" className="sc-in size-[1.4em] text-muted-foreground" style={wait(200)} />
    <ul className="flex gap-[0.6em]">
      {model.tokens.map((part, i) => <li key={part} className="sc-in rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.9em] py-[0.45em] text-[1.3em] font-semibold" style={wait(400 + i * 220)}>{part.trim()}</li>)}
    </ul>
    <p className="sc-fade text-muted-foreground" style={wait(1100)}>{model.tokens.length} tokens</p>
  </div>
);

export function Grow({ at }: { at: number }) {
  if (at === 6) return <Tokens />;
  if (at === 5) return <div className="flex flex-col gap-[0.4em]"><Note>From Deskly, an online shop</Note><Finished /></div>;
  const taken = at >= 3 ? [steps[0]!.take] : [], list = at === 2 ? steps[0]! : at === 4 ? steps[1]! : null;
  return (
    <div className="flex flex-col gap-[1.4em]">
      <Note className="-mb-[1em]">From Deskly, an online shop</Note>
      <p className={LINE}>
        {START}{" "}
        {taken.map((w) => <span key={w}><span data-flip={`w-${w}`} className="inline-block font-semibold underline decoration-2 underline-offset-[0.2em]">{w}</span> </span>)}
        <Gap />
      </p>
      <div className={UNDER}>
        {at === 1 ? <Reading /> : list ? <div key={at}><Chances words={list.words.slice(0, 4)} take={list.take} flip /></div> : null}
      </div>
    </div>
  );
}

const SHARES = [...steps[0]!.words.slice(0, 3), { w: "other tokens", p: 100 - steps[0]!.words.slice(0, 3).reduce((a, w) => a + w.p, 0) }];
/** Where ten balls land, as percent from the left and from the top of the strip. The shares of the words decide how many land on each. */
const BALLS = [[30, 22], [68, 47], [22, 76], [52, 9], [40, 60], [74, 90], [18, 38], [80, 30], [62, 81], [34, 53]] as const;
/** The chances as one strip: a word with twice the chance has twice the room. */
const Strip = ({ balls }: { balls: boolean }) => (
  <div className="grid w-full grid-cols-[minmax(0,1fr)_9em] gap-x-[1em]">
    <div className="relative h-[19em] short:h-[17em] max-[899px]:h-[16em]!">
      {SHARES.map((w, i) => {
        const top = SHARES.slice(0, i).reduce((a, x) => a + x.p, 0);
        return <span key={w.w} aria-hidden="true" className={cn("absolute inset-x-0 border-b-2 border-panel", i === 0 ? "rounded-t-lg bg-foreground/30" : i === SHARES.length - 1 ? "rounded-b-lg border-b-0 bg-foreground/10" : "bg-foreground/20")} style={{ top: `${top}%`, height: `${w.p}%` }} />;
      })}
      {balls ? BALLS.map(([x, y], i) => <i key={y} aria-hidden="true" className="absolute size-[0.85em] -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}><i className="sc-drop block size-full rounded-full bg-foreground" style={wait(i * 130)} /></i>) : null}
    </div>
    <ul className="relative h-[19em] short:h-[17em] max-[899px]:h-[16em]!">
      {SHARES.map((w, i) => {
        const top = SHARES.slice(0, i).reduce((a, x) => a + x.p, 0) + w.p / 2;
        return <li key={w.w} className="absolute -translate-y-1/2 leading-none whitespace-nowrap" style={{ top: `${top}%` }}><b className="font-semibold">{w.w}</b>{w.w === "other tokens" ? null : <span className="ml-[0.5em] text-muted-foreground">{w.p}%</span>}</li>;
      })}
    </ul>
  </div>
);

const SHIP = [{ key: "1 day", label: "1 day or less" }, { key: "2 or 3 days", label: "2–3 days" }, { key: "4 or 5 days", label: "4–5 days" }, { key: "6 or 7 days", label: "6–7 days" }, { key: "longer", label: "longer" }];
export function Pile({ at }: { at: number }) {
  if (at < 2) return (
    <div className="mx-auto flex max-w-[32em] flex-col gap-[1.4em] max-[899px]:gap-[0.8em]">
      <p className="text-[1.25em] leading-snug font-medium">{START} <Gap /></p>
      <Strip balls={at === 1} />
    </div>
  );
  return (
    <div className="flex flex-col gap-[1.3em]">
      <p className="text-[1.25em] leading-snug font-medium">{START} be shipped within <Gap /></p>
      <div {...now(at !== 3)}><Dots big piles={SHIP} states={at < 4 ? [model.ship] : [model.ship, model.shipZero]} /></div>
      <Note>{at < 5 ? "Sorted by the longest time that each answer allows. " : null}{at >= 4 ? "Before: temperature 1. Now: temperature 0." : null}</Note>
      <div {...now(at === 3 || at === 5)} className="flex min-h-[2.6em] flex-wrap gap-[0.7em] max-[899px]:min-h-0 max-[899px]:gap-[0.5em]">
        {at === 5 ? <Say tone="bad" ms={0}>the model was never told the delivery time</Say> : null}
        {at === 3 ? (
          <>
            <Reply className="sc-in">…within 24 hours.</Reply>
            <span className="sc-in" style={wait(350)}><Reply>…within 3 to 10 business days.</Reply></span>
          </>
        ) : null}
      </div>
    </div>
  );
}

const YEARS = Object.entries(model.year).filter(([y]) => /^\d+$/.test(y)).sort(([a], [b]) => Number(a) - Number(b));
export function Facts({ at }: { at: number }) {
  const nepal = at < 2;
  return (
    <div className="flex flex-col gap-[1.3em]">
      <div key={nepal ? "a" : "b"} className="sc-in text-[1.1em]"><Ask>{nepal ? "What is the capital of Nepal? Answer with one word." : "In which year did the online shop Deskly open? Answer with the year only."}</Ask></div>
      <div className="min-h-[13em] max-[899px]:min-h-[10em]">
        {at === 0 ? <Dots big per={10} piles={[{ key: "Kathmandu", label: "Kathmandu", tone: "ok" }]} states={[model.capital]} /> : null}
        {at === 4 ? <Dots big per={2} piles={YEARS.map(([key]) => ({ key, label: <span className="inline-block max-[599px]:rotate-180 max-[599px]:[writing-mode:vertical-rl]">{key}</span> }))} states={[Object.fromEntries(YEARS)]} className="gap-[0.3em]" /> : null}
        {at === 4 ? <p className="mt-[1em]"><Say tone="bad" ms={900}>none of these years comes from a fact</Say></p> : null}
        {at > 0 && at < 4 ? (
          <div key={nepal ? "text-a" : "text-b"}>
            <Paper tag="Say these lines are in its training text" className="sc-in">
              <span className="leading-relaxed">{nepal ? <>… <Mark>Kathmandu</Mark>, the capital of Nepal … flights to <Mark>Kathmandu</Mark> … the old city of <Mark>Kathmandu</Mark> … born in <Mark>Kathmandu</Mark> … a map of <Mark>Kathmandu</Mark> …</>
                : <>… opened a small shop … a desk for two people … founded in 2015 … the shop opened in 2019 …</>}</span>
            </Paper>
            <div className="mt-[0.8em] min-h-[1.5em]">{at === 3 ? <Say tone="bad" ms={0}>nothing about Deskly</Say> : null}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

const LAMP = [{ key: "brass", label: "“brass”", tone: "ok" as const }, { key: "other", label: "something else", tone: "bad" as const }];
const MONDAY = "I ordered the brass lamp.";
/** The first sentence that the lamp test sent too. */
const ROLE = "You are the support assistant of Deskly, a shop for desk gear. Answer in one short sentence.";
/** Two sheets side by side on a phone need the room of the icon. */
const SMALL = "max-[599px]:px-[0.6em] max-[599px]:py-[0.35em] max-[599px]:[&>svg]:hidden";
/** One prompt, as a sheet of paper. */
const Sheet = ({ day, children }: { day?: string; children: ReactNode }) => (
  <Frame id="prompt" className={cn("min-h-[11.5em] bg-card", day && "max-[599px]:min-h-[9.5em] max-[599px]:px-[0.6em]")}>
    {day ? <Note className="-mt-[0.5em] mb-[0.6em]">{day}</Note> : null}
    {day ? <p className="t-small mb-[0.6em] leading-snug text-muted-foreground max-[899px]:hidden">{ROLE}</p> : null}
    <div className="flex flex-col items-start gap-[0.6em]">{children}</div>
  </Frame>
);
export function Memory({ at }: { at: number }) {
  if (at < 2) return (
    <div className="mx-auto flex max-w-[30em] flex-col gap-[1.4em]">
      <Sheet>
        <p className="t-small leading-snug text-muted-foreground">Say your app writes this</p>
        <p className="leading-snug max-[599px]:text-[0.875em]">{ROLE}<br />Delivery takes 3 to 5 days.</p>
        <Ask>Do you have a lamp for a small desk?</Ask>
      </Sheet>
      <ul {...now(at === 1)} aria-label="Outside the prompt" className="flex min-h-[5.5em] flex-wrap content-start gap-[0.6em] @sm:grid @sm:min-h-[3em] @sm:grid-cols-3">
        {at === 1 ? ["your files", "your database", "yesterday’s chat"].map((name, i) => <li key={name} className="sc-in rounded-lg border border-dashed border-control-border px-[0.7em] py-[0.4em]" style={wait(i * 180)}><Say tone="bad"><span className="font-medium text-foreground">{name}</span></Say></li>) : null}
      </ul>
    </div>
  );
  const monday = <span data-flip="monday" className="block"><Ask className={SMALL}>{MONDAY}</Ask></span>;
  return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[1.4em] max-[899px]:gap-[0.4em]">
      <div {...now(at === 2 || at === 4 || at === 6)} className="grid grid-cols-2 gap-[1em] max-[599px]:gap-[0.6em]">
        <div className={cn(at === 2 && "sc-in")}><Sheet day="Monday">{at < 4 ? monday : <Ask className={SMALL}>{MONDAY}</Ask>}</Sheet></div>
        <div className={cn(at === 2 && "sc-in")} style={wait(300)}><Sheet day="Tuesday, a new chat">{at >= 4 ? monday : null}{at === 6 ? <p className="sc-in -mt-[0.3em] text-[0.9em] font-semibold text-primary-ink">↑ saved by your app, and sent again</p> : null}<span data-flip="ask" className="block"><Ask className={SMALL}>Which lamp did I order?</Ask></span></Sheet></div>
      </div>
      {/* Under Tuesday only, because the answers are not results of Monday. The last thought is about the sheets, and a phone has no room for both. */}
      <div {...now(at === 3 || at === 5)} className={cn("sc-soft grid min-h-[10em] grid-cols-2 gap-[1em] max-[899px]:min-h-[8em] max-[599px]:gap-[0.6em]", at === 4 && "opacity-40", at === 6 && "max-[899px]:hidden")}>
        {at >= 3 ? (
          <div className="@container col-start-2 min-w-0">
            <Note className="mb-[0.6em] text-center">↓ 50 answers on Tuesday</Note>
            <Dots per={10} piles={LAMP} states={at < 5 ? [model.lampAlone] : [model.lampAlone, model.lampAgain]} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
