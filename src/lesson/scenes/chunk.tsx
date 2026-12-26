import { ScissorsIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { marked, sections } from "../panels/parts";
import { Reach } from "../space/reach";
import { BODY, QUESTION, RIGHT_SCORE, ROW, SCORE as score, SENT, TINY, TITLES } from "./chunk.data";
import { Ask, Bars, Mark, Note, now, Paper, range, Ticks, Title, wait } from "./shapes";
import { Sketch } from "./sketch";

const parts = sections(BODY);
export const tiny = TINY;
const near = [tiny.findIndex((t) => t.includes("earbuds")), tiny.findIndex((t) => t.includes("14 days"))];

/** Where each topic would land. A drawing, not a measured map. */
const SPOTS: [number, number][] = [[105, 62], [295, 68], [105, 208], [295, 204]];
const TopicMap = ({ cut }: { cut: boolean }) => (
    <Sketch view={{ width: 400, height: 260 }} label={cut ? "Four points, each at its own topic. The query stands next to “Opened items”." : "One point in the middle, between four topics."}>
      {(text) => (
        <>
          {parts.map((s, i) => {
            const [x, y] = SPOTS[i]!;
            return (
              <g key={s.head}>
                {cut ? null : <line x1={x} y1={y} x2="200" y2="134" pathLength={1} className="sc-line stroke-foreground/40" style={wait(200 + i * 120)} />}
                <text x={x} y={y > 130 ? y + 30 : y - 18} textAnchor="middle" fontSize={text(15)} className="fill-muted-foreground font-medium">{s.head}</text>
                {/* The one point splits, and each part goes to its topic. */}
                <circle key={cut ? "piece" : "page"} r="8" cx={cut ? x : 200} cy={cut ? y : 134} className="sc-in fill-meaning" style={wait(cut ? 200 + i * 130 : 700)} />
              </g>
            );
          })}
          {cut ? <g className="sc-in" style={wait(1000)}><circle cx="262" cy="100" r="7" strokeWidth="3" className="fill-card stroke-meaning" /><text x="262" y="126" textAnchor="middle" fontSize={text(15)} className="fill-meaning font-semibold">the query</text></g> : null}
        </>
      )}
    </Sketch>
);
const One = ({ name, children, ms }: { name: string; children: ReactNode; ms: number }) => (
  <div className="sc-in flex flex-col gap-[0.6em] max-[899px]:gap-[0.3em]" style={wait(ms)}>
    <Paper title={name} className="flex-1">{children}</Paper>
    <p className="flex items-center justify-center gap-[0.5em] font-semibold"><i aria-hidden="true" className="size-[0.8em] rounded-full bg-meaning" />One embedding</p>
  </div>
);
export function Topics({ at }: { at: number }) {
  // A phone has room for one of the two: the page, or the map.
  const stacked = useMedia(STACKED), apart = at >= 3, map = at === 2 || at === 4 || (at === 3 && !stacked);
  if (at === 0) return (
    <div className="mx-auto grid max-w-[38em] items-stretch gap-[1.2em] max-[899px]:gap-[0.7em] @lg:grid-cols-2">
      <One name="One row of the price list" ms={0}>
        <dl className="t-small grid grid-cols-[1fr_auto] gap-x-[0.8em] max-[899px]:grid-cols-[1fr_auto_1fr_auto]">{ROW.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
      </One>
      <One name="The page “Refund policy”" ms={250}>
        <ul className="t-small flex flex-col gap-[0.2em]">{parts.map((s) => <li key={s.head}><b className="font-semibold">{s.head}.</b> <span className="line-clamp-2 text-muted-foreground max-[899px]:hidden">{s.text}</span></li>)}</ul>
      </One>
    </div>
  );
  const page = (
    <div className={cn("flex flex-col rounded-lg", apart ? "gap-[0.7em] max-[899px]:gap-[0.4em]" : "border bg-card py-[0.4em] max-[899px]:py-[0.2em]")}>
      {apart ? null : <p className="px-[0.95em] pt-[0.4em] text-[1.1em] font-semibold max-[899px]:pt-[0.1em]">Refund policy</p>}
      {parts.map((s, i) => (
        <div key={s.head} data-flip={`part-${i}`} data-wait={i * 90} className={cn("px-[0.95em] py-[0.55em] max-[899px]:py-[0.25em]", apart && "rounded-lg border bg-card")}>
          <p className="font-semibold">{at === 1 && i === 1 ? <Mark>{s.head}</Mark> : s.head}</p>
          <p className={cn("t-small text-muted-foreground", at === 1 ? "line-clamp-2 max-[899px]:line-clamp-1" : "line-clamp-2")}>{s.text}</p>
        </div>
      ))}
    </div>
  );
  if (at === 1) return (
    <div className="mx-auto flex max-w-[27em] flex-col gap-[0.8em] max-[899px]:gap-[0.4em]">
      <div className="sc-in">{page}</div>
      <div className="sc-in" style={wait(500)}><Ask>{QUESTION}</Ask></div>
    </div>
  );
  return (
    <div className="grid items-center gap-[1.6em] @lg:grid-cols-[1fr_1.1fr]">
      {stacked && map ? null : page}
      {map ? <TopicMap cut={at === 4} /> : null}
    </div>
  );
}

const Marks = ({ name, hits, n, ms, picked }: { name: string; hits: number; n: number; ms: number; picked?: boolean }) => (
  <div {...now(!!picked)} className={cn(picked && "-m-[0.5em] rounded-lg border-[1.5px] border-foreground p-[0.5em]")}>
    <p className="mb-[0.5em] flex items-baseline justify-between"><span className="font-medium">{name}</span><b className="text-[1.3em] leading-none font-semibold">{hits} of {n}</b></p>
    <Ticks list={range(n).map((i) => i < hits)} columns={n} ms={ms} step={50} />
  </div>
);
const Score = ({ second, picked }: { second: "section" | "page" | null; picked?: boolean }) => (
  <div className="flex flex-col gap-[1.6em] max-[899px]:gap-[1.1em]">
    <Title className="!mb-0">Answer in the top 3 chunks</Title>
    {second === "page" ? null : <Marks name="Chunks of 12 words" {...score.tiny} ms={0} />}
    {second === "section" ? <Marks name="Chunks of 48 words" {...score.longer} ms={0} /> : null}
    {second === "section" ? <Marks name="One chunk for each section" {...score.section} ms={500} picked={picked} /> : null}
    {second === "page" ? <><Marks name="One chunk for each section" {...score.section} ms={0} /><Marks name="Whole pages" {...score.page} ms={400} /></> : null}
    {/* The room of the other rows is there from the start. */}
    {second ? null : <div className="h-[8.6em]" />}
  </div>
);
const WANTED = ["earbuds", "14 days"];
export function Shatter({ at }: { at: number }) {
  if (at >= 4) return <Score second={at === 4 ? null : "section"} picked={at === 6} />;
  if (at === 0) return <Paper title="Refund policy" className="sc-in mx-auto max-w-[34em] max-[899px]:py-[0.4em]"><div className="mt-[0.5em] flex flex-col gap-[0.6em] max-[899px]:mt-0 max-[899px]:gap-[0.25em] max-[899px]:text-[0.93em] max-[899px]:leading-[1.35]">{parts.map((s) => <p key={s.head}><b className="font-semibold">{s.head}.</b> {s.text}</p>)}</div></Paper>;
  if (at === 3) return (
    <div className="mx-auto flex max-w-[30em] flex-col gap-[1.2em]">
      {near.map((n, i) => (
        <div key={n} className="sc-in" style={wait(i * 300)}>
          <Paper><span className="text-[1.15em]">{marked(tiny[n]!, [WANTED[i]!], "plain")}</span></Paper>
          <p className="mt-[0.4em] flex items-center gap-[0.4em] font-semibold text-bad"><XIcon aria-hidden="true" strokeWidth={2.5} className="size-[1.1em]" />{["No number of days", "No product"][i]}</p>
        </div>
      ))}
    </div>
  );
  return (
    <div>
      <ol className="grid grid-cols-2 gap-[0.3em] @lg:grid-cols-3 @lg:gap-[0.45em]">
        {tiny.map((t, i) => {
          const on = near.includes(i), mid = i < tiny.length - 1 && !t.endsWith(".");
          return <li key={t} {...now(at === 1 || on)} className={cn("t-small sc-in sc-soft rounded-md border bg-card px-[0.5em] py-[0.1em] max-[899px]:py-0 max-[899px]:text-[0.8125rem] max-[899px]:leading-[1.15]! @lg:px-[0.7em] @lg:py-[0.5em]", at === 2 && (on ? "border-foreground font-medium" : "opacity-35"))} style={wait(at === 1 ? i * 60 : 0)}>{at === 2 && on ? marked(t, WANTED, "plain") : t}{at === 1 && mid ? <b className="ml-[0.2em] rounded-[0.2rem] bg-bad-soft px-[0.25em] font-semibold text-bad">…</b> : null}</li>;
        })}
      </ol>
      <p className={cn("t-small mt-[0.6em] text-muted-foreground max-[899px]:mt-[0.2em]", at !== 1 && "invisible")}><b className="rounded-[0.2rem] bg-bad-soft px-[0.25em] font-semibold text-bad">…</b> Not the end of a sentence</p>
    </div>
  );
}

/** Eight of the pages in the long text. The longest names stand at the top and the bottom of the circle. */
const AROUND = ["Gift cards", "Refund policy", "Two-year guarantee", "Shipping costs", "Spare parts", "Cancel an order", "Lost deliveries", "Session problems"];
export function Large({ at }: { at: number }) {
  // The circle is narrower on a phone, so that its names stay large enough.
  const width = useMedia(STACKED) ? 360 : 640, middle = width / 2, far = width > 400 ? 230 : 122;
  const { section, page } = SENT;
  if (at === 0) return <Score second="page" />;
  if (at === 1) return (
    <div>
      <Title>Words sent for one question</Title>
      <Bars label="8.6em" room="6em" thick="2.4em" gap="1.8em" step={400} rows={[{ label: "Three sections", value: section / page, text: `${section} words` }, { label: "Three whole pages", value: 1, text: `${page} words` }]} />
      <Note className="mt-[1.8em]">The average for our questions.</Note>
    </div>
  );
  if (at === 2) return (
    <div className="mx-auto max-w-[36em]">
      <div className="sc-in rounded-lg border-[1.5px] border-foreground bg-card px-[0.9em] py-[0.8em]">
        <p className="mb-[0.6em] font-semibold">One long text: {TITLES.length} help pages</p>
        <ul className="t-small grid grid-cols-2 gap-x-[1em] gap-y-[0.2em] text-muted-foreground">{TITLES.map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
      <p className="sc-in mt-[0.8em] flex items-center justify-center gap-[0.5em] font-semibold" style={wait(500)}><i aria-hidden="true" className="size-[0.8em] rounded-full bg-meaning" />One embedding</p>
    </div>
  );
  if (at === 3) return <Reach label="The query, the right section and one long text, at their measured distance." note={`Cosine similarity, on average for our ${score.page.n} questions.`} items={[{ name: "The right section", score: RIGHT_SCORE.section }, { name: "The long text", score: RIGHT_SCORE.joined, bad: true }]} />;
  return (
    <Sketch view={{ width, height: 300 }} label="Eight topics around one point in the middle. The point is far from each topic.">
      {(text) => <>
        {AROUND.map((t, i) => {
          const a = (i / AROUND.length) * 2 * Math.PI, x = middle + far * Math.cos(a), y = 146 + 116 * Math.sin(a);
          return <g key={t}><line x1={x} y1={y} x2={middle} y2="146" pathLength={1} className="sc-line stroke-foreground/35" style={wait(i * 90)} /><text x={x} y={y + 6} textAnchor="middle" fontSize={width > 400 ? text(18) : 14} paintOrder="stroke" strokeWidth="12" className="fill-muted-foreground stroke-card font-medium">{t}</text></g>;
        })}
        <g className="sc-in" style={wait(900)}><circle cx={middle} cy="146" r="10" className="fill-meaning" /><text x={middle} y="180" textAnchor="middle" fontSize={width > 400 ? text(18) : 14} paintOrder="stroke" strokeWidth="8" className="fill-foreground stroke-card font-semibold">the long text</text></g>
      </>}
    </Sketch>
  );
}

const SIZES = [256, 512, 1024];
/** Lines of text seen from far away. */
const Lines = ({ n, on }: { n: number; on?: boolean }) => (
  <div aria-hidden="true" className="flex flex-col gap-[0.5em]">{range(n).map((k) => <span key={k} className={cn("h-[0.25em] rounded-full", on ? "bg-foreground/45" : "bg-track", k % 4 === 3 && "w-3/5")} />)}</div>
);
/** One line stands for 64 tokens. */
const Lengths = ({ asked }: { asked: boolean }) => (
  <ul className="mx-auto grid max-w-[34em] grid-cols-3 items-start gap-[1.4em] max-[599px]:gap-[0.8em]">
    {SIZES.map((n, i) => {
      const on = asked || n === 512;
      return (
        <li key={n} className="sc-in" style={wait(i * 200)}>
          <p className={cn("sc-soft mb-[0.6em]", !on && "opacity-60")}><b className="text-[1.25em] font-semibold">{n.toLocaleString("en-US")}</b> <span className="text-muted-foreground">tokens</span></p>
          <div className={cn("rounded-lg border-[1.5px] bg-card p-[0.8em]", on && "border-foreground")}><Lines n={n / 64} on={on} /></div>
          {asked ? <p className="sc-fade mt-[0.6em] font-semibold" style={wait(600)}>Answers found: ?</p> : null}
        </li>
      );
    })}
  </ul>
);
const FIRST = "Switch the lamp off and let it cool down. ", SHARED = "The new bulb must have 5 watts.", REST = "A stronger one damages the lamp.";
const Sent = () => (
  <ol className="mx-auto flex max-w-[26em] flex-col gap-[0.6em]">
    {[1, 2, 3, 4, 5].map((rank) => (
      <Fragment key={rank}>
        {rank === 4 ? <li aria-hidden="true" className="sc-fade border-t-2 border-dashed border-foreground" style={wait(700)} /> : null}
        <li className={cn("sc-in grid grid-cols-[1.2em_minmax(0,1fr)_6.5em] items-center gap-[0.8em] rounded-lg border px-[0.9em] py-[0.7em]", rank < 4 ? "border-foreground bg-card" : "border-dashed text-muted-foreground")} style={wait(rank * 120)}>
          <span className="font-semibold tabular-nums">{rank}</span><Lines n={1} on={rank < 4} /><span className="text-right font-medium">{rank < 4 ? "to the prompt" : "stays out"}</span>
        </li>
      </Fragment>
    ))}
  </ol>
);
export function Sizes({ at }: { at: number }) {
  if (at === 6) return <Sent />;
  if (at >= 4) return <Lengths asked={at === 5} />;
  if (at === 2) return (
    <div className="mx-auto flex max-w-[30em] flex-col gap-[0.6em]">
      <p className="font-semibold">A long price table</p>
      <div className="sc-in rounded-lg border bg-card p-[0.8em]">
        <p className="t-small text-muted-foreground">The top, with the column names</p>
        <p className="mt-[0.2em] font-semibold">{ROW.map(([name]) => name).join(" · ")}</p>
        <div className="mt-[0.5em]"><Lines n={3} /></div>
      </div>
      <p className="sc-fade text-center text-muted-foreground" style={wait(250)}>many rows</p>
      <div className="sc-in rounded-lg border-[1.5px] border-foreground bg-card p-[0.8em]" style={wait(450)}>
        <p className="t-small text-muted-foreground">A row far below</p>
        <p className="mt-[0.2em] font-semibold">{ROW.map(([, value]) => value).join(" · ")}</p>
      </div>
    </div>
  );
  if (at === 3) return (
    <div className="mx-auto flex max-w-[26em] flex-col gap-[0.6em]">
      <p className="font-semibold">One long section</p>
      {[0, 2].map((first, i) => (
        <Fragment key={first}>
          {i ? <p className="sc-fade flex items-center gap-[0.6em] font-semibold" style={wait(500)}><ScissorsIcon aria-hidden="true" strokeWidth={1.8} className="size-[1.2em]" />The cut<i aria-hidden="true" className="flex-1 border-t-2 border-dashed border-foreground" /></p> : null}
          <div className="sc-in grid gap-[0.6em] rounded-lg border bg-card p-[0.8em] max-[899px]:grid-cols-2 max-[899px]:gap-[0.4em] max-[899px]:p-[0.6em]" style={wait(i * 250)}>
            <p className="t-small font-semibold max-[899px]:col-span-2">Chunk {i + 1}</p>
            {[first, first + 1].map((k) => (
              <div key={k} className="rounded-md border border-dashed border-control-border px-[0.6em] py-[0.4em]">
                <p className="t-small mb-[0.3em] text-muted-foreground">Paragraph {k + 1}</p>
                <Lines n={2 + (k % 2)} on />
              </div>
            ))}
          </div>
        </Fragment>
      ))}
    </div>
  );
  return (
    <div className="mx-auto flex max-w-[34em] flex-col gap-[1.2em]">
      <Paper tag="Chunk 1" className={cn(at === 0 && "sc-in")}><span className="text-[1.2em]">{FIRST}{at === 1 ? <Mark>{SHARED}</Mark> : SHARED}</span></Paper>
      <div className={cn(at === 0 && "sc-in")} style={wait(350)}><Paper tag="Chunk 2" className="min-h-[6.4em]"><span className="text-[1.2em]">{at === 1 ? <><span className="sc-drop inline-block"><Mark>{SHARED}</Mark></span> </> : null}{REST}</span></Paper></div>
    </div>
  );
}

const PRODUCT = "SKU-4417 desk lamp, black", STOCK = "We expect the next stock in six weeks.";
const Field = ({ name, value }: { name: string; value: string }) => (
  <div className="flex flex-wrap gap-x-[0.8em]"><dt className="w-[4.5em] text-muted-foreground">{name}</dt><dd className="font-medium">{value}</dd></div>
);
export function Stamp({ at }: { at: number }) {
  if (at === 0) return (
    <ol className="mx-auto flex max-w-[34em] flex-col gap-[0.7em] max-[899px]:gap-[0.4em]">
      {parts.map((s, i) => <li key={s.head} className="sc-in rounded-lg border bg-card px-[0.95em] py-[0.65em] max-[899px]:py-[0.45em]" style={wait(i * 180)}><p className="font-semibold"><Mark>{s.head}</Mark></p><p className="t-small mt-[0.2em] line-clamp-2 text-muted-foreground">{s.text}</p></li>)}
    </ol>
  );
  if (at === 4) return (
    <div className="mx-auto flex max-w-[34em] flex-col gap-[1em]">
      <div className="sc-in"><Paper tag="Text for the embedding"><p className="font-semibold">{PRODUCT} › Stock</p><p>{STOCK}</p></Paper></div>
      <div className="sc-in" style={wait(350)}><Paper tag="Metadata"><dl><Field name="page" value={PRODUCT} /><Field name="section" value="Stock" /></dl></Paper></div>
    </div>
  );
  return (
    <div className="mx-auto max-w-[36em]">
      <div className="mb-[0.8em] min-h-[2.8em]">{at === 2 ? <div className="sc-in"><Ask>Which product?</Ask></div> : null}</div>
      <div className="sc-in flex min-h-[8em] flex-col justify-end rounded-lg border bg-card px-[1.4em] py-[1.2em]">
        <p className="t-small text-muted-foreground">One chunk</p>
        {at === 3 ? <p className="sc-stamp mt-[0.5em] w-fit rounded-md border-[1.5px] border-foreground px-[0.6em] py-[0.25em] text-[1.05em] font-semibold">{PRODUCT} › Stock</p> : <p className="mt-[0.5em] text-[1.2em] font-semibold">Stock</p>}
        <p data-flip="stock" className="mt-[0.3em] w-fit text-[1.4em] leading-snug font-medium">{STOCK}</p>
      </div>
      <div className="mt-[0.8em] min-h-[1.4em]">{at === 3 ? <Note ms={300}>SKU-4417 is the shop’s number for this lamp.</Note> : null}</div>
    </div>
  );
}
