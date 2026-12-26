import { CpuIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { marked, sections } from "../panels/parts";
import { Drawn } from "../space/drawn";
import { MODELS, PAIRS } from "../space/drawings";
import { Space } from "../space/space";
import { ASKED, BODY, ROWS, VECTOR } from "./embed.data";
import { Ask, nameOf, Note, Paper, Say, wait } from "./shapes";

export { Space };
const LOST = "lost-deliveries", SIZE = "parcel-size";

const Page = ({ id, words = [], other }: { id: keyof typeof BODY; words?: string[]; other?: boolean }) => (
  // Both pages have the same height, so the question above them stands still.
  <Paper title={marked(nameOf(id), words, other ? "other" : "keyword")} tag="Help page" className="min-h-[13.5em]">
    <div className="mt-[0.4em] flex flex-col gap-[0.7em]">{sections(BODY[id]).map((s) => <p key={s.head}><b className="font-semibold">{marked(s.head, words, other ? "other" : "keyword")}.</b> {marked(s.text, words, other ? "other" : "keyword")}</p>)}</div>
  </Paper>
);
export function Words({ at }: { at: number }) {
  return (
    <div className="mx-auto flex max-w-[34em] flex-col gap-[1.4em]">
      <div data-flip="ask" className={cn("w-fit", at === 0 && "text-[1.2em]")}><Ask>{ASKED}</Ask></div>
      {at === 1 ? <div className="sc-in" style={wait(300)}><Page id={SIZE} words={["parcel"]} /></div> : null}
      {at >= 2 ? <div className="sc-in" style={wait(150)}><Page id={LOST} other words={at === 3 ? ["order", "courier", "couriers"] : []} /></div> : null}
    </div>
  );
}

const DOWN = "mx-auto h-[2.2em] short:h-[1.2em] max-[899px]:h-[1.2em] w-[1.5px] bg-muted-foreground";
export function Numbers({ at }: { at: number }) {
  return (
    <div className="mx-auto max-w-[34em]">
      <Paper tag="Help page" title={nameOf(LOST)}>{sections(BODY[LOST])[0]!.text}</Paper>
      <div aria-hidden="true" className={cn(DOWN, "sc-fade max-[899px]:h-[0.6em]")} style={wait(200)} />
      <p className="sc-in mx-auto flex w-fit items-center gap-[0.5em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[1em] py-[0.6em] text-[1.1em] font-semibold max-[899px]:py-[0.3em]" style={wait(300)}><CpuIcon aria-hidden="true" className="size-[1.3em]" strokeWidth={1.8} />Embedding model</p>
      {/* Its room is there from the start, so the page and the model do not move. */}
      <div className={at ? undefined : "invisible"} key={at ? 1 : 0}>
        <div aria-hidden="true" className={cn(DOWN, "sc-fade max-[899px]:h-[0.6em]")} />
        <div className="mx-auto w-fit max-w-full">
        <p className="flex flex-wrap items-center justify-center gap-[0.4em] font-mono">
          {VECTOR.first.map((n, i) => <span key={i} className="sc-in rounded border bg-card px-[0.5em] py-[0.25em] text-[max(var(--smallest),0.9em)] max-[899px]:py-[0.1em]" style={wait(150 + i * 110)}>{n.toFixed(3).replace("-", "−")}</span>)}
          <span className="sc-in font-sans" style={wait(750)}>… {VECTOR.size} {at === 3 ? "dimensions" : "numbers"}</span>
        </p>
        <p key={at > 1 ? "vector" : "embedding"} className="sc-fade mt-[0.6em] border-t-[1.5px] border-muted-foreground pt-[0.3em] text-center font-semibold max-[899px]:mt-[0.3em]" style={wait(at > 1 ? 0 : 750)}>{at > 1 ? "one vector" : "the embedding"}</p>
        </div>
        <Note className="mt-[1em] text-center max-[899px]:mt-0" ms={750}>From the model embeddinggemma.</Note>
      </div>
    </div>
  );
}

const WAY = "absolute font-semibold whitespace-nowrap";
/** First a place on a grid from two numbers. A vector gets no grid, or its first two numbers would look like the place. */
export function Place({ at }: { at: number }) {
  return (
    <div className="relative mx-auto aspect-[4/3] w-full max-w-[28em] min-[900px]:text-[1.15em] max-[899px]:max-w-[18em]">
      <svg viewBox="0 0 8 6" role="img" aria-label={at ? "One point for the page “Lost deliveries”." : "A map with a point 3 squares to the right and 2 squares up."} className="absolute inset-0 size-full">
        {at ? null : <>
        {Array.from({ length: 9 }, (_, x) => <line key={`x${x}`} x1={x} x2={x} y1={0} y2={6} vectorEffect="non-scaling-stroke" strokeWidth={x === 1 ? 1.5 : 1} className={x === 1 ? "stroke-control-border" : "stroke-border"} />)}
        {Array.from({ length: 7 }, (_, y) => <line key={`y${y}`} x1={0} x2={8} y1={y} y2={y} vectorEffect="non-scaling-stroke" strokeWidth={y === 5 ? 1.5 : 1} className={y === 5 ? "stroke-control-border" : "stroke-border"} />)}
        </>}
        {at ? null : <path d="M 1 5 H 4 V 3" fill="none" vectorEffect="non-scaling-stroke" strokeWidth={2} strokeDasharray="5 4" className="sc-fade stroke-meaning" />}
        <circle cx={4} cy={3} r={0.17} className="fill-meaning" />
      </svg>
      {at ? (
        <div key="page" className="sc-fade absolute top-[calc(50%_-_2.2em)] left-1/2 -translate-x-1/2 text-center" style={wait(150)}>
          <b className="rounded bg-panel px-[0.3em] font-semibold whitespace-nowrap">{nameOf(LOST)}</b>
        </div>
      ) : <span className={cn(WAY, "top-[50%] left-[52.5%] -translate-y-full rounded bg-panel px-[0.3em]")}>A place</span>}
      {at ? (
        <p key="numbers" className="sc-in absolute top-[56%] left-1/2 w-max -translate-x-1/2 rounded-lg border bg-card px-[0.7em] py-[0.3em] text-center" style={wait(350)}>
          <span className="block font-mono text-[max(var(--smallest),0.9em)]">{VECTOR.first.slice(0, 3).map((n) => n.toFixed(3).replace("-", "−")).join("  ")} …</span>
          {VECTOR.size} numbers
        </p>
      ) : (
        <>
          <span className={cn(WAY, "sc-fade top-[85%] left-[31.25%] -translate-x-1/2 rounded bg-panel px-[0.3em] text-meaning")}>3 to the right</span>
          <span className={cn(WAY, "sc-fade top-[66.6%] left-[52.5%] -translate-y-1/2 rounded bg-panel px-[0.3em] text-meaning")}>2 up</span>
        </>
      )}
    </div>
  );
}

/** What a vector database holds: each text with its vector. */
export function Store() {
  return (
    <div className="mx-auto max-w-[34em] min-[900px]:text-[1.1em]">
      <div className="sc-in w-fit"><Ask>{ASKED}</Ask></div>
      <p className="sc-fade t-small mt-[1em] mb-[0.4em] text-muted-foreground max-[899px]:mt-[0.6em]">Vector database: each text with its vector</p>
      <ul className="flex flex-col gap-[0.5em] max-[899px]:gap-[0.3em]">
        {ROWS.map((r, i) => (
          <li key={r.name} className={cn("sc-in rounded-lg border bg-card px-[0.8em] py-[0.45em] max-[899px]:py-[0.25em]", !i && "border-meaning outline-1 outline-meaning")} style={wait(150 + i * 100)}>
            <span className="flex flex-wrap items-baseline justify-between gap-x-[0.8em]">
              <b className="font-semibold">{r.name}</b>
              <span className="t-small font-mono">{r.numbers.map((n) => n.toFixed(3).replace("-", "−")).join("  ")} …</span>
            </span>
            <span className="t-small block text-muted-foreground">{r.text}</span>
            {i ? null : <span className="t-small block font-semibold text-meaning">nearest to the query</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A question that no page answers still gets results. */
export function Noanswer() {
  return (
    <div className="mx-auto max-w-[28em] min-[900px]:text-[1.2em]">
      <div className="sc-in w-fit"><Ask>What is the weather today?</Ask></div>
      <p className="sc-fade t-small mt-[1.2em] mb-[0.4em] text-muted-foreground">The top 3 that search returns</p>
      <ol className="flex flex-col gap-[0.4em]">
        {[1, 2, 3].map((n) => (
          <li key={n} className="sc-in flex flex-wrap items-center justify-between gap-x-[0.8em] rounded-lg border bg-card px-[0.8em] py-[0.45em]" style={wait(n * 150)}>
            <b className="font-semibold">{n}. A help page</b>
            <Say tone="bad">No weather in it</Say>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The change to a new model: a second set of vectors, and then one switch. */
export function Newmodel() {
  const set = (name: string, state: string, fresh: boolean, ms: number) => (
    <div className={cn("sc-in rounded-lg border-[1.5px] bg-card px-[0.9em] py-[0.7em]", fresh ? "border-dashed border-primary-ink" : "border-muted-foreground")} style={wait(ms)}>
      <p className="font-semibold">{name}</p>
      <ul className="t-small mt-[0.4em] flex flex-col gap-[0.25em]">{ROWS.map((r) => <li key={r.name}>{r.name}</li>)}</ul>
      <p className={cn("mt-[0.6em] font-medium", fresh && "text-primary-ink")}>{state}</p>
    </div>
  );
  return (
    <div className="mx-auto max-w-[30em] min-[900px]:text-[1.2em]">
      <div className="grid grid-cols-2 gap-[0.8em]">
        {set("Old vectors", "Search uses these", false, 0)}
        {set("New vectors", "Being built", true, 250)}
      </div>
      <p className="sc-in mx-auto mt-[1.2em] w-fit rounded-lg border bg-card px-[1em] py-[0.45em] text-center font-semibold" style={wait(500)}>Then switch pages and queries together</p>
    </div>
  );
}

export const Pairs = ({ at }: { at: number }) => <Drawn drawing={PAIRS[at]!} label="Two texts that belong together, and one that does not, as points." />;

const Tag = ({ children, fresh }: { children: string; fresh: boolean }) => <span className={cn("rounded-md border px-2 py-0.5 text-[max(var(--smallest),0.9375rem)] font-medium whitespace-nowrap max-[599px]:px-1.5 max-[599px]:text-sm", fresh ? "border-primary-ink bg-primary-soft" : "bg-card")}>{children}</span>;
export function Models({ at }: { at: number }) {
  return (
    <Drawn drawing={MODELS[at]!} label="A map with six help pages and the parcel query." head={
      <p className="flex flex-wrap gap-2 max-[599px]:gap-1.5"><Tag fresh={at === 2}>{at === 2 ? "Pages: new model" : "Pages: old model"}</Tag><Tag fresh={at > 0}>{at ? "Query: new model" : "Query: old model"}</Tag></p>
    } />
  );
}
