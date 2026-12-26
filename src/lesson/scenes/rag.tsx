import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { Ask, Bars, Dots, Frame, Mark, Mini, nameOf, Note, now, Paper, range, Reply, Say, Title, wait } from "./shapes";
import { GUARANTEE, MODEL as model, PAGE_COUNT, tokensPerPage } from "./rag.data";
import { piles } from "./piles";
import { BASE, USE } from "./rag-base";

const SOURCE = `${model.runs} answers from a small model, ${model.model}.`;
const PILES = [{ key: "14", label: "14 days", tone: "ok" as const }, { key: "30", label: "30 days", tone: "bad" as const }, { key: "other", label: "other", tone: "bad" as const }, { key: "none", label: "no time" }];
const GUESSED = [{ key: "14", label: <>14 days<span className="max-[899px]:hidden">, a guess</span></>, tone: "bad" as const }, PILES[1]!, { key: "two", label: "2 years", tone: "bad" as const }, ...PILES.slice(2)];
/** The two years of the guarantee get a pile of their own. */
const guessed = (counts: Record<string, number>) => {
  const all = piles(counts), two = counts["2 years"] ?? 0;
  return { ...all, two, other: all.other - two };
};

const Sys = ({ use }: { use?: boolean }) => <p className="t-small text-muted-foreground">{BASE}{use ? ` ${USE}` : null}</p>;
/** A phone shows only the rule that the words are about. */
const Page = ({ other, short }: { other?: boolean; short?: boolean }) => (
  <Paper title="Refund policy" className={cn("max-[899px]:py-[0.5em]", short && "max-[899px]:[&>div]:hidden")}><span className={cn(other && "max-[899px]:hidden")}>Opened headphones and earbuds have a shorter window of <Mark>14 days</Mark>, because we cannot resell them.</span><span className={cn(!other && "max-[899px]:hidden")}> All other opened items follow the normal {other ? <Mark>30 days</Mark> : "30 days"}.</span></Paper>
);
/** The prompt stands on top in every beat, and what it gets comes from below. */
const COLUMN = "mx-auto flex max-w-[36em] flex-col gap-[1.2em] max-[899px]:gap-[0.8em]";

export function Days({ at }: { at: number }) {
  const phone = useMedia(STACKED);
  // On a phone, the counts leave when the words are about the page, so nothing stands half in view.
  const inside = at >= 6, counts = at >= 2 && at !== 5 && !(phone && ![2, 4, 7, 8].includes(at));
  const page = at >= 1 && !(phone && (at === 2 || at === 4)) ? <div data-flip="page" className="sc-in relative">
    <div {...now(at === 1 || at === 3 || at === 8)}><Page other={at === 8} short={at === 5 || at === 7} /></div>
    {at === 3 || at === 4 ? <p className="sc-stamp t-small absolute -top-[0.9em] right-[0.7em] rounded-md border-[1.5px] border-bad bg-panel px-[0.7em] py-[0.15em]"><Say tone="bad">not in the prompt</Say></p> : null}
  </div> : null;
  return (
    <div className={cn(COLUMN, at >= 2 && "max-[899px]:gap-[0.4em]")}>
      <div {...now(at === 0 || at === 6)}><Frame id="prompt" className="bg-card">
        <div className="flex flex-col gap-[0.7em] max-[899px]:gap-[0.4em]"><Sys use={inside} />{inside ? page : null}<div data-flip="ask"><Ask>{model.question}</Ask></div></div>
      </Frame></div>
      {inside ? null : page}
      {/* The room is there from the start, so the prompt stands still. */}
      <div {...now(at === 2 || at === 4 || at === 5 || at === 7)} className={cn("sc-soft min-h-[9.5em] max-[899px]:min-h-0", at === 6 && "opacity-40")}>
        {at === 5 ? <Frame id="model" name="The model’s training" className="sc-in border-dashed">
          <p>Slow and expensive to change</p>
        </Frame> : null}
        {phone && at === 8 ? <p className="sc-fade text-center"><Say tone="bad">{model.page["30 days"]} of {model.runs} answers say 30 days</Say></p> : counts ? <><Dots per={10} piles={PILES} states={at < 7 ? [piles(model.none)] : [piles(model.none), piles(model.page)]} />
          {at === 2 ? <Note className="mt-[0.8em] max-[899px]:mt-0">{SOURCE}</Note> : null}
          {at === 4 ? <p className="mt-[0.8em] text-center max-[899px]:mt-0"><Say tone="bad" ms={200}>“30 days” is a hallucination</Say></p> : null}</> : null}
      </div>
    </div>
  );
}

const LIMITS = [200_000, 1_000_000];
const BIG = 5000 * tokensPerPage;
const round = (n: number) => (Math.round(n / 100) * 100).toLocaleString("en-US");
const load = (pages: number) => ({ label: `${pages.toLocaleString("en-US")} ${pages === 1 ? "page" : "pages"}`, text: pages === 1 ? String(tokensPerPage) : round(pages * tokensPerPage), id: `load-${pages}` });
/** The count stands with the name, so a limit can run through all bars without crossing a number. A very short bar keeps a sliver. */
const bar = (pages: number, scale: number) => {
  const l = load(pages);
  return { id: l.id, label: <>{l.label}<b className="block font-semibold">{l.text}</b></>, value: Math.max((pages * tokensPerPage) / scale, 0.006), text: "" };
};
/** Pages seen from far away. One of them can be the right one. */
const Field = ({ count, columns, right }: { count: number; columns: string; right?: number }) => (
  <div aria-hidden="true" className={cn("sc-in grid gap-[0.35em]", columns)}>
    {range(count).map((i) => <span key={i} className={cn("h-[1.7em] rounded-[0.2em] border px-[0.2em] pt-[0.35em]", i === right ? "border-foreground bg-foreground" : "border-control-border bg-card")}><i className={cn("block h-[0.15em] rounded-full", i === right ? "bg-card" : "bg-track")} /><i className={cn("mt-[0.2em] block h-[0.15em] w-2/3 rounded-full", i === right ? "bg-card" : "bg-track")} /></span>)}
  </div>
);
export function Stack({ at }: { at: number }) {
  if (at === 0) return <div className="mx-auto max-w-[26em]"><Title>Deskly’s {PAGE_COUNT} help pages</Title><Field count={PAGE_COUNT} columns="grid-cols-10 [&>span]:h-[2.4em]" /></div>;
  if (at === 1) return (
    <div className="mx-auto w-fit">
      <div className="flex flex-wrap items-center gap-x-[0.7em] gap-y-[0.6em] text-[1.6em] font-medium">
        <span>earbuds</span><span aria-hidden="true" className="text-muted-foreground">→</span>
        <span className="flex gap-[0.25em]">{model.tokens.map((t, i) => <span key={t} className="sc-in rounded-md border-[1.5px] border-muted-foreground bg-card px-[0.5em] py-[0.12em] font-mono text-[0.9em]" style={wait(250 + i * 200)}>{t.trim()}</span>)}</span>
      </div>
      <p className="mt-[0.8em] text-right text-[1.3em] font-semibold">{model.tokens.length} tokens</p>
      <Note className="mt-[0.6em]" ms={800}>Other models can cut the word in other places.</Note>
    </div>
  );
  if (at === 6 || at === 7) return (
    <div>
      <Title>Tokens with all 5,000 pages</Title>
      <Bars label="6.5em" room="6.6em" thick="2.2em" gap="1.6em" step={at === 6 ? 300 : 0} rows={[1, 2, 3].map((n) => {
        const cached = at === 7 && n > 1;
        return { value: (5000 * tokensPerPage) / BIG, label: `Question ${n}`, id: `question-${n}`, tone: cached ? ("quiet" as const) : ("ink" as const), text: cached ? <>{round(BIG)}<span className="t-small block">at a lower price</span></> : round(BIG) };
      })} />
    </div>
  );
  if (at === 8) return (
    <div className="mx-auto max-w-[36em]">
      <Field count={240} columns="grid-cols-20 max-[599px]:grid-cols-16 max-[599px]:[&>span:nth-child(n+145)]:hidden" right={122} />
      <p className="sc-fade mt-[0.8em] flex items-center justify-center gap-[0.5em] font-semibold" style={wait(300)}><i aria-hidden="true" className="block h-[1.1em] w-[0.85em] rounded-[0.2em] bg-foreground" />the right page</p>
    </div>
  );
  // The scale grows with the question: first the pages alone, then the limits.
  const scale = at === 2 ? PAGE_COUNT * tokensPerPage * 1.1 : at === 3 ? LIMITS[0]! * 1.15 : LIMITS[1]! * 1.1;
  const limits = at === 3 ? LIMITS.slice(0, 1) : at >= 4 ? LIMITS : [];
  return (
    <div>
      <Title>Tokens in one prompt</Title>
      <div className="min-h-[15.5em]">
        <Bars glide label="6em" room="3em" thick="2.2em" gap="2.2em" rows={[bar(1, scale), bar(PAGE_COUNT, scale), ...(at >= 5 ? [bar(5000, scale)] : [])]}>
          {limits.map((limit) => (
            <div key={limit} aria-hidden="true" className="sc-fade absolute -top-[0.6em] -bottom-[1em]" style={{ left: `calc(var(--label) + 1em + (100% - var(--label) - 1em - var(--room)) * ${limit / scale})` }}>
              <span className="absolute inset-y-0 border-l-2 border-dashed border-foreground" />
              <span className="t-small absolute top-full mt-[0.4em] -translate-x-1/2 font-semibold whitespace-nowrap">limit {limit.toLocaleString("en-US")}</span>
            </div>
          ))}
        </Bars>
        {at === 2 ? <Note className="mt-[1.8em]" ms={700}>Our model counted the tokens of all the pages.</Note> : null}
      </div>
    </div>
  );
}

const marked = (line: string, words: string) => line.split(words).flatMap((t, i) => (i ? [<Mark key={i}>{words}</Mark>, t] : [t]));
const REFUND = "refund-policy";
const SHELF = ["shipping-costs", REFUND, "gift-cards", "warranty", "countries", "spare-parts"];
/** The columns are narrow, so a long title needs a second line. */
const WHOLE = "[&>p]:whitespace-normal max-[899px]:py-[0.35em]";
const [ASKED_FOR, HONEST] = model.rule.replace("'", "’").split(/(?<=\.) /) as [string, string];
const Tag = ({ children }: { children: string }) => <p className="sc-fade t-small mb-[0.2em] font-semibold text-primary-ink">{children}</p>;
export function Find({ at }: { at: number }) {
  const phone = useMedia(STACKED);
  const wrong = at >= 3;
  const found = at === 1 || at === 2;
  const sentences = <>{ASKED_FOR} {HONEST}</>;
  // A phone has room for one of the two: the prompt, or the answers that the words count.
  const counting = at === 4 || at === 5 || at === 7;
  return (
    <div className={cn(COLUMN, (wrong || at === 2) && "max-[899px]:gap-[0.4em]")}>
      <div {...now(at === 2 || at === 3 || at === 6 || at === 8)} className={cn(counting && "max-[899px]:hidden")}><Frame id="prompt" name={at === 2 ? "Prompt, augmented with the page" : undefined} className={cn("bg-card", wrong && "max-[899px]:pt-[0.45em] max-[899px]:pb-[0.5em]", at === 0 && "min-h-[11.5em] max-[899px]:min-h-[10.5em]")}>
        <div className={cn("flex flex-col gap-[0.6em]", wrong && "max-[899px]:gap-[0.4em]")}>
          {at === 8 ? <p className="sc-in t-small rounded-lg border bg-card px-[0.7em] py-[0.45em] max-[899px]:py-[0.3em]"><b className="font-semibold">System prompt: </b>{BASE} {sentences}</p> : <Sys use={at >= 1 && at < 6} />}
          {at === 6 || at === 7 ? <p className="sc-in rounded-lg border bg-card px-[0.7em] py-[0.45em] max-[899px]:py-[0.3em]">{at === 6 ? <Mark>{sentences}</Mark> : sentences}</p> : null}
          {found ? <div data-flip={`p-${REFUND}`} className="w-1/2 max-[599px]:w-full">{at === 2 ? <Tag>Retrieval found it</Tag> : null}<Mini title={nameOf(REFUND)} on className={cn(WHOLE, "max-[899px]:[&>span]:hidden")} /></div> : null}
          {/* On a phone only the title stays when the words leave the text of the page. */}
          {wrong ? <Paper title={nameOf("warranty")} className="sc-in max-[899px]:py-[0.3em]">{phone && at > 3 ? null : GUARANTEE.map((l) => <p key={l}>{at === 5 ? marked(l, "two-year") : l}</p>)}</Paper> : null}
          <div data-flip="ask"><Ask>{model.question}</Ask></div>
        </div>
      </Frame></div>
      {at === 0 ? (
        <ul aria-label="Help pages" data-now className="grid min-h-[9.5em] grid-cols-3 content-start gap-[0.6em]">
          {SHELF.map((id, i) => (
            <li key={id} className="min-h-[3.4em]"><div data-flip={`p-${id}`} className="sc-in" style={wait(i * 70)}><Mini title={nameOf(id)} on={id === REFUND} className={WHOLE} /></div></li>
          ))}
        </ul>
      ) : null}
      {found ? <div {...now(at === 1)} className="min-h-[9.5em] max-[899px]:min-h-0">{at === 2 ? <Tag>Generation</Tag> : null}<Reply className="sc-in">{model.answer}</Reply></div> : null}
      {at >= 4 ? <div {...now(at === 4 || at === 5 || at === 7)} className={cn("sc-soft min-h-[9.5em] max-[899px]:min-h-0", at === 6 && "opacity-40", !counting && "max-[899px]:hidden")}>{phone ? <p className="mb-[0.8em] text-center font-semibold">The earbuds question, with the guarantee page</p> : null}<Dots per={5} piles={GUESSED} states={at < 7 ? [guessed(model.wrong)] : [guessed(model.wrong), guessed(model.wrongRule)]} /></div> : null}
    </div>
  );
}
