import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { Ask, Bars, Dots, Frame, Mark, Mini, nameOf, Note, now, Paper, range, Reply, Say, Title, wait } from "./shapes";
import { GUARANTEE, MODEL as model, PAGE_COUNT, tokensPerPage } from "./rag.data";
import { piles } from "./piles";

const SOURCE = `${model.runs} answers from a small model, ${model.model}.`;
const PILES = [{ key: "14", label: "14 days", tone: "ok" as const }, { key: "30", label: "30 days", tone: "bad" as const }, { key: "other", label: "other", tone: "bad" as const }, { key: "none", label: "no time" }];
const GUESSED = [{ key: "14", label: "14 days, a guess", tone: "bad" as const }, ...PILES.slice(1)];

/** A phone shows the second rule only where it is the subject. */
const Page = ({ other }: { other?: boolean }) => (
  <Paper title="Refund policy" className="max-[899px]:py-[0.5em]">Opened headphones and earbuds have a shorter window of <Mark>14 days</Mark>, because we cannot resell them.<span className={cn(!other && "max-[899px]:hidden")}> All other opened items follow the normal {other ? <Mark>30 days</Mark> : "30 days"}.</span></Paper>
);
/** The prompt stands on top in every beat, and what it gets comes from below. */
const COLUMN = "mx-auto flex max-w-[36em] flex-col gap-[1.2em] max-[899px]:gap-[0.8em]";

export function Days({ at }: { at: number }) {
  const phone = useMedia(STACKED);
  // On a phone, the counts leave when the words are about the page, so nothing stands half in view.
  const inside = at >= 6, counts = at >= 2 && at !== 5 && !(phone && ![2, 4, 7].includes(at));
  const page = at >= 1 ? <div data-flip="page" className="sc-in relative">
    <div {...now(at === 1 || at === 3 || at === 8)}><Page other={at === 8} /></div>
    {at === 3 || at === 4 ? <p className="sc-stamp t-small absolute -top-[0.9em] right-[0.7em] rounded-md border-[1.5px] border-bad bg-panel px-[0.7em] py-[0.15em]"><Say tone="bad">not in the prompt</Say></p> : null}
  </div> : null;
  return (
    <div className={cn(COLUMN, (at === 2 || at === 4) && "max-[899px]:gap-[0.4em]")}>
      <div {...now(at === 0 || at === 6)}><Frame id="prompt" className="bg-card">
        <div className="flex flex-col gap-[0.7em]">{inside ? page : null}<div data-flip="ask"><Ask>{model.question}</Ask></div></div>
      </Frame></div>
      {inside ? null : page}
      {/* The room is there from the start, so the prompt stands still. */}
      <div {...now(at === 2 || at === 4 || at === 5 || at === 7)} className={cn("sc-soft min-h-[9.5em] max-[899px]:min-h-0", at === 6 && "opacity-40")}>
        {at === 5 ? <Frame id="model" name="The model’s training" className="sc-in border-dashed">
          <p>Slow and expensive to change</p>
        </Frame> : null}
        {counts ? <><Dots per={10} piles={PILES} states={at < 7 ? [piles(model.none)] : [piles(model.none), piles(model.page)]} />
          {at === 2 ? <Note className="mt-[0.8em] max-[899px]:mt-0">{SOURCE}</Note> : null}
          {at === 4 ? <p className="mt-[0.8em] text-center max-[899px]:mt-0"><Say tone="bad" ms={200}>“30 days” is a hallucination</Say></p> : null}</> : null}
      </div>
    </div>
  );
}

const LIMITS = [200_000, 1_000_000];
const BIG = 5000 * tokensPerPage;
/** The limit lines stop at the first two rows, so they never cross a number. The rows and the gaps are 2.2em high. */
const BETWEEN = "linear-gradient(#000 0.6em, #0000 0.6em 2.8em, #000 2.8em 5em, #0000 5em 7.2em, #000 7.2em)";
const round = (n: number) => (Math.round(n / 100) * 100).toLocaleString("en-US");
/** A very short bar still needs a sliver that the eye can find. */
const load = (pages: number, scale: number) => ({ label: `${pages.toLocaleString("en-US")} ${pages === 1 ? "page" : "pages"}`, value: Math.max((pages * tokensPerPage) / scale, 0.006), text: pages === 1 ? String(tokensPerPage) : round(pages * tokensPerPage), id: `load-${pages}` });
/** Pages seen from far away. One of them can be the right one. */
const Field = ({ count, columns, right }: { count: number; columns: string; right?: number }) => (
  <div aria-hidden="true" className={cn("sc-in grid gap-[0.35em]", columns)}>
    {range(count).map((i) => <span key={i} className={cn("h-[1.7em] rounded-[0.2em] border px-[0.2em] pt-[0.35em]", i === right ? "border-foreground bg-foreground" : "border-control-border bg-card")}><i className={cn("block h-[0.15em] rounded-full", i === right ? "bg-card" : "bg-track")} /><i className={cn("mt-[0.2em] block h-[0.15em] w-2/3 rounded-full", i === right ? "bg-card" : "bg-track")} /></span>)}
  </div>
);
export function Stack({ at }: { at: number }) {
  if (at === 0) return <div className="mx-auto max-w-[26em]"><Title>Deskly’s {PAGE_COUNT} help pages</Title><Field count={PAGE_COUNT} columns="grid-cols-10 [&>span]:h-[2.4em]" /></div>;
  if (at <= 2) return (
    <div className="mx-auto w-fit">
      <div className="flex flex-wrap items-center gap-x-[0.7em] gap-y-[0.6em] text-[1.6em] font-medium">
        <span>earbuds</span><span aria-hidden="true" className="text-muted-foreground">→</span>
        <span className="flex gap-[0.25em]">{model.tokens.map((t, i) => <span key={t} className="sc-in rounded-md border-[1.5px] border-muted-foreground bg-card px-[0.5em] py-[0.12em] font-mono text-[0.9em]" style={wait(250 + i * 200)}>{t.trim()}</span>)}</span>
      </div>
      {/* The room is there from the first beat, so the word stands still. */}
      <p className={cn("mt-[0.8em] text-right text-[1.3em] font-semibold", at < 2 && "invisible")}>{model.tokens.length} tokens</p>
      <Note className="mt-[0.6em]" ms={800}>Other models can cut the word in other places.</Note>
    </div>
  );
  if (at === 7 || at === 8) return (
    <div>
      <Title>Tokens with all 5,000 pages</Title>
      <Bars label="6.5em" room="6.6em" thick="2.2em" gap="1.6em" step={at === 7 ? 300 : 0} rows={[1, 2, 3].map((n) => {
        const cached = at === 8 && n > 1;
        return { ...load(5000, BIG), label: `Question ${n}`, id: `question-${n}`, tone: cached ? ("quiet" as const) : ("ink" as const), text: cached ? <>{round(BIG)}<span className="t-small block">at a lower price</span></> : round(BIG) };
      })} />
    </div>
  );
  if (at === 9) return (
    <div className="mx-auto max-w-[36em]">
      <Field count={240} columns="grid-cols-20 max-[599px]:grid-cols-16 max-[599px]:[&>span:nth-child(n+145)]:hidden" right={122} />
      <p className="sc-fade mt-[0.8em] flex items-center justify-center gap-[0.5em] font-semibold" style={wait(300)}><i aria-hidden="true" className="block h-[1.1em] w-[0.85em] rounded-[0.2em] bg-foreground" />the right page</p>
    </div>
  );
  // The scale grows with the question: first the pages alone, then the limits.
  const scale = at === 3 ? PAGE_COUNT * tokensPerPage * 1.1 : at === 4 ? LIMITS[0]! * 1.15 : LIMITS[1]! * 1.1;
  const limits = at === 4 ? LIMITS.slice(0, 1) : at >= 5 ? LIMITS : [];
  return (
    <div>
      <Title>Tokens in one prompt</Title>
      <div className="min-h-[15.5em]">
        <Bars glide label="6em" room="4.6em" thick="2.2em" gap="2.2em" rows={[load(1, scale), load(PAGE_COUNT, scale), ...(at >= 6 ? [load(5000, scale)] : [])]}>
          {limits.map((limit) => (
            <div key={limit} aria-hidden="true" className="sc-fade absolute -top-[0.6em] -bottom-[1em]" style={{ left: `calc(var(--label) + 1em + (100% - var(--label) - 1em - var(--room)) * ${limit / scale})` }}>
              <span className="absolute inset-y-0 border-l-2 border-dashed border-foreground" style={{ maskImage: BETWEEN }} />
              <span className="t-small absolute top-full mt-[0.4em] -translate-x-1/2 font-semibold whitespace-nowrap">limit {limit.toLocaleString("en-US")}</span>
            </div>
          ))}
        </Bars>
        {at === 3 ? <Note className="mt-[1.8em]" ms={700}>Our model counted the tokens of all the pages.</Note> : null}
      </div>
    </div>
  );
}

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
  return (
    <div className={cn(COLUMN, wrong && "max-[899px]:gap-[0.4em]")}>
      <div {...now(at === 2 || at === 3 || at === 5 || at === 7)}><Frame id="prompt" name={at === 2 ? "Prompt, augmented with the page" : undefined} className={cn("bg-card", wrong && "max-[899px]:pt-[0.45em] max-[899px]:pb-[0.5em]", at === 0 && "min-h-[11.5em] max-[899px]:min-h-[10.5em]")}>
        <div className={cn("flex flex-col gap-[0.6em]", wrong && "max-[899px]:gap-[0.4em]")}>
          {at >= 5 ? <p className="sc-in rounded-lg border bg-card px-[0.7em] py-[0.45em] max-[899px]:py-[0.3em]"><b className="font-semibold">{at === 7 ? "System prompt: " : "Instruction: "}</b>{ASKED_FOR} {at === 5 ? <Mark>{HONEST}</Mark> : HONEST}</p> : null}
          {found ? <div data-flip={`p-${REFUND}`} className="w-1/2 max-[599px]:w-full">{at === 2 ? <Tag>Retrieval found it</Tag> : null}<Mini title={nameOf(REFUND)} on className={WHOLE} /></div> : null}
          {/* On a phone only the title stays when the words leave the text of the page. */}
          {wrong ? <Paper title={nameOf("warranty")} className="sc-in max-[899px]:py-[0.3em]">{phone && at > 3 ? null : GUARANTEE.map((l) => <p key={l}>{l}</p>)}</Paper> : null}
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
      {at >= 4 ? <div {...now(at === 4 || at === 6)} className={cn("sc-soft min-h-[9.5em] max-[899px]:min-h-0", at === 5 && "opacity-40")}><Dots per={10} piles={GUESSED} states={at < 6 ? [piles(model.wrong)] : [piles(model.wrong), piles(model.wrongRule)]} /></div> : null}
    </div>
  );
}
