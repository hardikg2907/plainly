import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { Ask, Bars, Dots, Frame, Mark, Mini, nameOf, Note, now, Paper, range, Say, Title, wait } from "./shapes";
import { MODEL as model, PAGE_COUNT, tokensPerPage } from "./rag.data";
import { piles } from "./piles";

const SOURCE = `${model.runs} real answers from a small model, ${model.model}.`;
const PILES = [{ key: "14", label: "14 days", tone: "ok" as const }, { key: "30", label: "30 days", tone: "bad" as const }, { key: "other", label: "other", tone: "bad" as const }, { key: "none", label: "no time" }];
const LUCK = [{ key: "14", label: "14 days, by luck", tone: "bad" as const }, ...PILES.slice(1)];

/** A phone shows the second rule only where it is the subject. */
const Page = ({ other }: { other?: boolean }) => (
  <Paper title="Refund policy" className="max-[899px]:py-[0.5em]">Opened headphones and earbuds have a shorter window of <Mark>14 days</Mark>, because we cannot resell them.<span className={cn(!other && "max-[899px]:hidden")}> All other opened items follow the normal {other ? <Mark>30 days</Mark> : "30 days"}.</span></Paper>
);
/** The prompt stands on top in every beat, and what it gets comes from below. */
const COLUMN = "mx-auto flex max-w-[36em] flex-col gap-[1.2em] max-[899px]:gap-[0.8em]";

export function Days({ at }: { at: number }) {
  // On a phone, the counts leave when the words are about the page, so nothing stands half in view.
  const inside = at >= 5, counts = at >= 2 && !(useMedia(STACKED) && at !== 2 && at !== 6);
  const page = at >= 1 ? <div data-flip="page" className="sc-in relative">
    <div {...now(at === 1 || at === 3 || at === 7)}><Page other={at === 7} /></div>
    {at === 3 ? <p className="sc-stamp t-small absolute -top-[0.9em] right-[0.7em] rounded-md border-[1.5px] border-bad bg-panel px-[0.7em] py-[0.15em]"><Say tone="bad">not in the prompt</Say></p> : null}
  </div> : null;
  return (
    <div className={cn(COLUMN, at === 2 && "max-[899px]:gap-[0.4em]")}>
      <div {...now(at === 0 || at === 5)}><Frame id="prompt" className="bg-card">
        <div className="flex flex-col gap-[0.7em]">{inside ? page : null}<div data-flip="ask"><Ask>{model.question}</Ask></div></div>
      </Frame></div>
      {inside ? null : page}
      {/* The room is there from the start, so the prompt stands still. */}
      <div {...now(at === 2 || at === 6)} className={cn("sc-soft min-h-[9.5em] max-[899px]:min-h-0", (at === 4 || at === 5) && "opacity-40")}>
        {counts ? <><Dots per={10} piles={PILES} states={at < 6 ? [piles(model.none)] : [piles(model.none), piles(model.page)]} />{at === 2 ? <Note className="mt-[0.8em] max-[899px]:mt-0">{SOURCE}</Note> : null}</> : null}
      </div>
    </div>
  );
}

const LIMIT = 200_000, SCALE = 5000 * tokensPerPage;
const round = (n: number) => (Math.round(n / 100) * 100).toLocaleString("en-US");
const load = (pages: number, bad = false) => ({ label: `${pages.toLocaleString("en-US")} ${pages === 1 ? "page" : "pages"}`, value: (pages * tokensPerPage) / SCALE, text: pages === 1 ? String(tokensPerPage) : round(pages * tokensPerPage), tone: bad ? ("bad" as const) : ("ink" as const), id: `load-${pages}` });
/** Pages seen from far away. One of them can be the right one. */
const Field = ({ count, columns, right }: { count: number; columns: string; right?: number }) => (
  <div aria-hidden="true" className={cn("sc-in grid gap-[0.35em]", columns)}>
    {range(count).map((i) => <span key={i} className={cn("h-[1.7em] rounded-[0.2em] border px-[0.2em] pt-[0.35em]", i === right ? "border-foreground bg-foreground" : "border-control-border bg-card")}><i className={cn("block h-[0.15em] rounded-full", i === right ? "bg-card" : "bg-track")} /><i className={cn("mt-[0.2em] block h-[0.15em] w-2/3 rounded-full", i === right ? "bg-card" : "bg-track")} /></span>)}
  </div>
);
export function Stack({ at }: { at: number }) {
  if (at === 0) return <div className="mx-auto max-w-[26em]"><Field count={PAGE_COUNT} columns="grid-cols-10 [&>span]:h-[2.4em]" /></div>;
  if (at === 1) return (
    <div className="mx-auto w-fit">
      <div className="flex flex-wrap items-center gap-x-[0.7em] gap-y-[0.6em] text-[1.6em] font-medium">
        <span>earbuds</span><span aria-hidden="true" className="text-muted-foreground">→</span>
        <span className="flex gap-[0.25em]">{model.tokens.map((t, i) => <span key={t} className="sc-in rounded-md border-[1.5px] border-muted-foreground bg-card px-[0.5em] py-[0.12em] font-mono text-[0.9em]" style={wait(250 + i * 200)}>{t.trim()}</span>)}</span>
      </div>
      <Note className="mt-[1.4em]" ms={800}>Other models can cut the word in other places.</Note>
    </div>
  );
  if (at === 5) return (
    <div>
      <Title>Tokens with all 5,000 pages</Title>
      <Bars label="6.5em" room="4.6em" thick="2.2em" gap="1.6em" step={300} rows={[1, 2, 3].map((n) => ({ ...load(5000, true), label: `Question ${n}`, id: `question-${n}` }))} />
    </div>
  );
  if (at === 6) return <div className="mx-auto max-w-[36em]"><Field count={240} columns="grid-cols-20 max-[599px]:grid-cols-16 max-[599px]:[&>span:nth-child(n+177)]:hidden" right={171} /></div>;
  return (
    <div>
      <Title>Tokens in one prompt</Title>
      <div className="min-h-[15.5em]">
        <Bars label="6em" room="4.6em" thick="2.2em" gap="2.2em" rows={[load(1), load(PAGE_COUNT), ...(at >= 4 ? [load(5000, true)] : [])]}>
          {at >= 3 ? (
            <div aria-hidden="true" className="sc-fade absolute -top-[0.6em] -bottom-[1em]" style={{ left: `calc(var(--label) + 1em + (100% - var(--label) - 1em - var(--room)) * ${LIMIT / SCALE})` }}>
              <span className="absolute inset-y-0 border-l-2 border-dashed border-foreground" />
              <span className="t-small absolute top-full mt-[0.4em] -translate-x-1/2 font-semibold whitespace-nowrap">limit {LIMIT.toLocaleString("en-US")}</span>
            </div>
          ) : null}
        </Bars>
        {at === 2 ? <Note className="mt-[1.8em]" ms={700}>Our model counted the tokens of all the pages.</Note> : null}
      </div>
    </div>
  );
}

const SHELF = ["shipping-costs", "refund-policy", "gift-cards", "warranty", "countries", "spare-parts"];
/** The columns are narrow, so a long title needs a second line. */
const WHOLE = "[&>p]:whitespace-normal max-[899px]:py-[0.35em]";
export function Find({ at }: { at: number }) {
  const sent = at === 0 ? null : at === 1 ? "refund-policy" : "warranty";
  return (
    <div className={cn(COLUMN, at === 4 && "max-[899px]:gap-[0.4em]")}>
      <div {...now(at === 1 || at === 2)}><Frame id="prompt" className={cn("bg-card", at === 4 && "max-[899px]:pt-[0.45em] max-[899px]:pb-[0.5em]", at >= 3 ? "min-h-[14.5em] max-[899px]:min-h-0" : "min-h-[11.5em] max-[899px]:min-h-[10.5em]")}>
        <div className={cn("flex flex-col gap-[0.6em]", at === 4 && "max-[899px]:gap-[0.4em]")}>
          {at === 4 ? <p className="sc-in rounded-lg border bg-card px-[0.7em] py-[0.45em] max-[899px]:py-[0.3em]"><b className="font-semibold">Instruction: </b>{model.rule.replace("'", "’")}</p> : null}
          {sent ? <div key={sent} data-flip={`p-${sent}`} className="w-1/2 max-[599px]:w-full"><Mini title={nameOf(sent)} on className={cn(WHOLE, at === 4 && "max-[899px]:py-[0.35em] max-[899px]:[&>span]:hidden")} /></div> : null}
          <div data-flip="ask"><Ask>{model.question}</Ask></div>
        </div>
      </Frame></div>
      {at < 3 ? (
        <ul aria-label="Help pages" {...now(at === 0)} className="grid min-h-[9.5em] grid-cols-3 content-start gap-[0.6em]">
          {SHELF.map((id, i) => (
            <li key={id} className="min-h-[3.4em]">
              {id === sent ? <span className="block h-full rounded-lg border border-dashed border-control-border" /> : <div data-flip={`p-${id}`} className="sc-in" style={wait(at === 0 ? i * 70 : 0)}><Mini title={nameOf(id)} on={at === 0 && id === "refund-policy"} className={WHOLE} /></div>}
            </li>
          ))}
        </ul>
      ) : <div data-now className="min-h-[9.5em] max-[899px]:min-h-0"><Dots per={10} piles={LUCK} states={at === 3 ? [piles(model.wrong)] : [piles(model.wrong), piles(model.wrongRule)]} /></div>}
    </div>
  );
}
