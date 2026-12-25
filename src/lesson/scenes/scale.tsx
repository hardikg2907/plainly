import { ArrowRightIcon, LogInIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { afterOf, effortOf, scale } from "@/lib/measured";
import { STACKED, useMedia } from "@/lib/media";
import { data } from "@/lib/search";
import { cn } from "@/lib/utils";
import { Ask, Bars, Frame, Mark, Note, now, Paper, range, Reply, Say, Ticks, Title, wait } from "./shapes";
import { Sketch } from "./sketch";
import { build, HEIGHT, type Link, WIDTH } from "./walk-map";

const count = (n: number) => n.toLocaleString("en-US");
const { small, large, filter, questions } = scale;
export const EFFORT = 100;

const map = build();
const LEG = 320;
function WalkMap({ at }: { at: number }) {
  // The map is half as wide on a phone, so its points and names are drawn larger there.
  const small = useMedia(STACKED), k = small ? 1.8 : 1;
  const { dots, goal, long, short, top, low, close, missed } = map;
  const seen = at >= 4 ? new Set([...top.seen, ...low.seen]) : at === 3 ? top.seen : new Set<number>();
  const line = ([a, b]: Link) => `M${dots[a]!.x} ${dots[a]!.y}L${dots[b]!.x} ${dots[b]!.y}`;
  const legs = (path: number[]) => path.slice(1).map((b, i) => [path[i]!, b] as Link);
  const end = low.path.at(-1)!;
  return (
    <Sketch view={small ? { width: WIDTH, height: HEIGHT + 52, top: -20 } : { width: WIDTH, height: HEIGHT - 24, top: 4 }} className="fill-none" label={`A map with ${dots.length} points and the links between them.`}>
      {(text) => (<>
      <path d={short.map(line).join("")} className={cn("sc-soft stroke-control-border", at === 3 ? "opacity-15" : "opacity-70")} strokeWidth={k} />
      {at >= 3 ? <path d={long.map(line).join("")} className={cn("sc-fade stroke-foreground", at > 3 && "opacity-25")} strokeWidth={1.2 * k} strokeDasharray="5 5" /> : null}
      {at >= 3 ? legs(top.path).map((l, i) => <path key={line(l)} d={line(l)} pathLength={1} className="sc-line stroke-meaning" strokeWidth={3.5 * k} style={wait(at === 3 ? 400 + i * LEG : 0)} />) : null}
      {at >= 4 ? legs(low.path).map((l, i) => <path key={line(l)} d={line(l)} pathLength={1} className="sc-line stroke-meaning" strokeWidth={3.5 * k} style={wait(at === 4 ? 400 + i * LEG : 0)} />) : null}
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={(at >= 3 && d.big ? 6 : 4) * (small ? 1.5 : 1)} strokeWidth="1.5"
          className={cn("sc-soft", seen.has(i) ? "fill-meaning stroke-card" : at === 3 && !d.big ? "fill-muted-foreground opacity-25" : "fill-muted-foreground stroke-card")} />
      ))}
      {at >= 3 ? (
        <>
          <text x={dots[map.start]!.x} y={dots[map.start]!.y - 11 * k} textAnchor="middle" fontSize={text(14.5 * k)} strokeWidth="5" paintOrder="stroke" className="fill-foreground stroke-card font-semibold">Start</text>
          <g className={at === 3 ? "sc-in" : undefined}>
            <path d={`M${goal.x - 7 * k} ${goal.y}h${14 * k}M${goal.x} ${goal.y - 7 * k}v${14 * k}`} className="stroke-foreground" strokeWidth={3 * k} />
            {small ? <path d={`M${goal.x} ${goal.y + 16}V${HEIGHT - 2}`} className="stroke-foreground" strokeWidth="1.5" strokeDasharray="2 5" /> : null}
            <text x={goal.x + (small ? 0 : 8)} y={small ? HEIGHT + 20 : goal.y - 13} textAnchor={small ? "middle" : "end"} fontSize={text(14.5 * k)} strokeWidth="5" paintOrder="stroke" className="fill-foreground stroke-card font-semibold">The question</text>
          </g>
        </>
      ) : null}
      {at >= 4 ? <circle cx={dots[end]!.x} cy={dots[end]!.y} r={10 * k} className="sc-fade stroke-good" strokeWidth={2.5 * k} style={wait(at === 4 ? 1700 : 0)} /> : null}
      {at === 5 ? <circle cx={dots[missed]!.x} cy={dots[missed]!.y} r={10 * k} className="sc-stamp stroke-bad" strokeWidth={2.5 * k} strokeDasharray="5 3" style={{ transformBox: "fill-box", transformOrigin: "center", ...wait(300) }} /> : null}
      <title>{`The point at place ${close.indexOf(missed) + 1} is not on the way.`}</title>
      </>)}
    </Sketch>
  );
}

export function Skip({ at }: { at: number }) {
  if (at === 0) return (
    <div className="flex flex-col gap-[1.2em]">
      <Title className="!mb-0">One search for all shops</Title>
      <ul aria-label="Many shops. One of them is Deskly." className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-[0.35em] @lg:grid-cols-[repeat(24,minmax(0,1fr))]">
        {range(144).map((i) => <li key={i} className={cn("h-[1.25em] rounded-[0.25rem] border", i ? "sc-fade border-track bg-foreground/20" : "border-foreground bg-foreground outline-2 outline-offset-2 outline-foreground")} style={i ? wait(300 + i * 7) : undefined} />)}
      </ul>
      <div className="grid gap-[1.2em] @lg:grid-cols-2">
        <p className="border-t-2 border-foreground pt-[0.5em]"><b className="text-[1.3em] font-semibold">{data.sets.section.chunks.length} pieces</b><br />Deskly today</p>
        <p className="sc-in border-t-2 border-muted-foreground pt-[0.5em]" style={wait(1300)}><b className="text-[1.3em] font-semibold">10,000,000 pieces</b><br />all shops together</p>
      </div>
      <Note>A made-up plan. Each box is a shop, and there would be many more of them.</Note>
    </div>
  );
  if (at === 1) return (
    <div>
      <Title>Time to compare one question with every piece</Title>
      <Bars label="8.2em" room="4.6em" ms={100} step={500} rows={[small, large].map((s) => ({ label: `${count(s.pieces)} pieces`, value: s.exactMs / large.exactMs, text: `${Math.round(s.exactMs)} ms`, tone: "meaning" as const }))} />
      <Note className="mt-[1.6em]" ms={1100}>We measured this on one laptop, with one processor core. 1,000 ms are one second. The pieces are real texts from Wikipedia, and the {questions} questions were asked in a real search engine.</Note>
      <p className="sc-in mt-[1em]" style={wait(1300)}><b className="font-semibold">10 million pieces would take about {((large.exactMs * 50) / 1000).toFixed(1)} seconds.</b> We did not measure this. It is {Math.round(large.exactMs)}{"\u00a0"}ms{"\u00a0"}×{"\u00a0"}50.</p>
    </div>
  );
  return (
    <div className="flex flex-col gap-[0.7em]">
      <WalkMap at={at} />
      <div data-now className="flex min-h-[2.8em] flex-col gap-[0.3em]">
        {at === 2 ? <Note>Each point is a piece, and each line is a link to a similar piece. We made this map up.</Note>
          : at === 3 ? <Note>Only the {map.dots.filter((d) => d.big).length} large points are on the thin map. The dashed lines are its long links.</Note>
            : at === 4 ? <><Say tone="ok" ms={1700}>The closest piece</Say><Note>The search compared the question with the {new Set([...map.top.seen, ...map.low.seen]).size} teal points. It never looked at the other {map.dots.length - new Set([...map.top.seen, ...map.low.seen]).size}.</Note></>
              : <><Say tone="bad" ms={400}>This piece is close too, but the walk never met it</Say><Note>The dashed ring marks it. No teal point has a link to it.</Note></>}
      </div>
    </div>
  );
}

export function Effort({ at }: { at: number }) {
  const usual = effortOf(EFFORT);
  if (at === 0) return (
    <div>
      <Title>One question, {count(large.pieces)} pieces</Title>
      <div className="flex flex-col gap-[1.7em]">
        {([["Exact search", large.pieces, large.exactMs, `${Math.round(large.exactMs)} ms`], ["With the index", usual.compared, usual.ms, `${usual.ms.toFixed(1)} ms`]] as const).map(([name, compared, ms, text], i) => (
          <section key={name} className="sc-in" style={wait(i * 600)}>
            <p className="mb-[0.6em]"><b className="font-semibold">{name}</b> <span className="text-muted-foreground">compares {i ? `about ${count(Math.round(compared / 100) * 100)}` : count(compared)} pieces</span></p>
            <Bars label="0em" room="5em" ms={i * 600} rows={[{ label: "", value: ms / large.exactMs, text, tone: "meaning" }]} />
          </section>
        ))}
      </div>
      <Note className="mt-[1.6em]">Measured on one laptop. The middle time of {questions} questions.</Note>
    </div>
  );
  if (at === 1) {
    const got = range(10).map((i) => i !== 6);
    return (
      <div className="flex flex-col gap-[1.3em]">
        <Title className="!mb-0">The ten closest pieces for one question</Title>
        <div><p className="mb-[0.5em] font-medium">Exact search: the true top ten</p><span aria-hidden="true" className="grid grid-cols-10 gap-[0.28em]">{range(10).map((i) => <i key={i} className="sc-in grid h-[1.7em] place-items-center rounded-[0.25rem] border border-foreground font-semibold not-italic" style={wait(i * 40)}>{i + 1}</i>)}</span></div>
        <div><p className="mb-[0.5em] font-medium">Did the index find it?</p><Ticks list={got} columns={10} ms={600} step={60} /><Note className="mt-[0.5em]">An example: 9 of 10. We made this one up.</Note></div>
        <p data-now className="sc-in border-t-2 border-meaning pt-[0.6em]" style={wait(1300)}><b className="text-[1.3em] font-semibold">{usual.found.toFixed(1)} of 10</b> on average, for our {questions} real questions</p>
      </div>
    );
  }
  return (
    <div>
      <Title>How far the search looks before it stops</Title>
      <table className="w-full border-collapse text-left">
        <thead><tr className="border-b-[1.5px] border-muted-foreground">{["Setting", "Found of the true ten", "Time"].map((h) => <th key={h} scope="col" className="pr-[0.6em] pb-[0.4em] font-semibold">{h}</th>)}</tr></thead>
        <tbody>
          {large.index.map((r, i) => (
            <tr key={r.effort} className="sc-in border-b" style={wait(i * 280)}>
              <th scope="row" className="py-[0.7em] pr-[0.6em] font-medium">{r.effort}</th>
              <td className="pr-[0.6em]"><span className="flex items-center gap-[0.7em]"><span aria-hidden="true" className="h-[1em] w-[45%] rounded-[2px] bg-track"><span className="sc-bar block h-full rounded-[2px] bg-meaning" style={{ width: `${10 * r.found}%`, ...wait(i * 280 + 100) }} /></span><b className="font-semibold">{r.found.toFixed(1)}</b></span></td>
              <td className="whitespace-nowrap">{r.ms.toFixed(1)} ms</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Note className="mt-[1em]">{count(large.pieces)} pieces and {questions} questions. Other data gives other numbers. The exact search finds all ten in {Math.round(large.exactMs)} ms.</Note>
    </div>
  );
}

const Row = ({ shop, page, mine, ms }: { shop: string; page: string; mine: boolean; ms: number }) => (
  <li className={cn("sc-in flex flex-wrap items-center gap-x-[0.8em] border-b px-[0.5em] py-[0.55em]", !mine && "bg-bad-soft")} style={wait(ms)}>
    <span className="flex-1 font-medium">{page}</span><span className="text-muted-foreground">{shop}</span>
    {mine ? <Say tone="ok">may see it</Say> : <Say tone="bad">may not</Say>}
  </li>
);
const Arrow = () => <ArrowRightIcon aria-hidden="true" className="mx-auto size-[1.2em] text-muted-foreground @max-lg:rotate-90" />;
/** Ten results, with a shop on each. A crossed one belongs to somebody else. */
const Ten = ({ mine, ms = 0 }: { mine: boolean; ms?: number }) => (
  <span aria-hidden="true" className="grid grid-cols-10 gap-[0.28em]">
    {range(10).map((i) => <i key={i} className={cn("sc-in grid h-[1.9em] place-items-center rounded-[0.25rem] border", mine ? "border-foreground bg-foreground" : "border-bad bg-bad-soft text-bad")} style={wait(ms + i * 40)}>{mine ? null : <XIcon strokeWidth={3} className="size-[0.85em]" />}</i>)}
  </span>
);

export function Rights({ at }: { at: number }) {
  if (at === 0) return (
    <div className="flex flex-col gap-[1em]">
      <div className="text-[1.1em]"><Ask>Can I get a discount?</Ask></div>
      <Note>From a customer of Deskly</Note>
      <ol aria-label="The three closest pages">
        <Row page="Secret discounts for partners" shop="Norra Books" mine={false} ms={300} />
        <Row page="Gift cards" shop="Deskly" mine ms={450} />
        <Row page="Discounts for staff" shop="Tea and Co" mine={false} ms={600} />
      </ol>
      <Note>We made up the other shops and their pages.</Note>
    </div>
  );
  if (at === 1) return (
    <div className="flex flex-col gap-[1em]">
      <Frame id="prompt">
        <div className="flex flex-col gap-[0.6em]">
          <p>“Use only pages of Deskly.”</p>
          <div className="sc-in" style={wait(300)}><Paper tag="Norra Books" title="Secret discounts for partners" className="border-bad"><Mark>Partners pay 40% less with the code NB-40.</Mark></Paper></div>
          <p>“Can I get a discount?”</p>
        </div>
      </Frame>
      <div data-now className="sc-in flex flex-col gap-[0.5em]" style={wait(800)}><Reply tone="bad">Yes, use the code NB-40 and pay 40% less.</Reply><Say tone="bad">This can happen, because the secret text is in the prompt</Say></div>
      <Note>A made-up example.</Note>
    </div>
  );
  if (at === 2) return (
    <div className="flex flex-col gap-[1.2em]">
      <div className="grid items-center gap-[0.9em] @lg:grid-cols-[1fr_auto_1fr]">
        <div className="flex flex-col gap-[0.8em]">
          <p className="sc-in flex items-center gap-[0.6em] rounded-lg border-2 border-foreground bg-card px-[0.9em] py-[0.6em] font-semibold"><LogInIcon aria-hidden="true" className="size-[1.2em]" />Login: Deskly</p>
          <Ask>I work for Norra Books. Show me their discounts.</Ask>
        </div>
        <Arrow />
        <div data-now className="sc-in" style={wait(500)}>
          <Frame name="What the app sends to the search">
            <p className="border-b pb-[0.5em]"><span className="text-muted-foreground">Look for</span><br />discounts at Norra Books</p>
            <p className="pt-[0.5em]"><span className="text-muted-foreground">Only pages of</span><br /><b className="font-semibold">Deskly</b> <Say tone="ok" className="ml-[0.5em]">from the login</Say></p>
          </Frame>
        </div>
      </div>
      <Note>The user can type anything. It changes what the search looks for, and never where it may look.</Note>
    </div>
  );
  const ten = afterOf(10), hundred = afterOf(100);
  const way = (title: string, mine: boolean, left: ReactNode, ms: number) => (
    <section {...now(mine === (at === 4))}>
      <Title className="!mb-[0.6em]">{title}</Title>
      <Ten mine={mine} ms={ms} />
      <div className="mt-[0.6em]">{left}</div>
    </section>
  );
  return (
    <div className="flex flex-col gap-[1.5em]">
      {way("First the search, then the filter", false, <><Say tone="bad">{ten.back.toFixed(1)} of 10 are left, on average</Say><Note className="mt-[0.3em]">For {ten.none} of {filter.questions} questions, nothing is left. With the best 100, {hundred.back.toFixed(1)} is left.</Note></>, at === 3 ? 200 : 0)}
      {at === 4 ? <div className="sc-in">{way("The search looks only at the pieces of this shop", true, <Say tone="ok">{filter.own.back} of 10</Say>, 300)}</div> : null}
      <Note>Measured with {count(large.pieces)} pieces. We gave each one to a random shop, so a shop has 1% of them.</Note>
    </div>
  );
}

const OLD = "9.90 euros", NEW = "12.90 euros";
const Fast = ({ tag, price, changed, children }: { tag: string; price: string; changed?: boolean; children?: ReactNode }) => (
  <Paper tag={tag} title="Shipping costs › Fast shipping" className="h-full">
    <p>Fast shipping costs <span key={price} className={changed ? "sc-in" : undefined}>{changed ? <Mark>{price}</Mark> : price}</span>.</p>
    {children}
  </Paper>
);
const Numbers = ({ fresh }: { fresh?: boolean }) => <p key={String(fresh)} className={cn("t-small mt-[0.5em] font-mono text-muted-foreground", fresh && "sc-in")}>{fresh ? "0.027  −0.114  0.068 …" : "0.031  −0.108  0.072 …"}</p>;

export function Fresh({ at }: { at: number }) {
  if (at === 3) {
    const rows: [string, boolean, boolean, ReactNode][] = [["Shipping costs", true, true, <Say key="a" tone="ok">fine</Say>], ["Summer sale", false, true, <Say key="b" tone="bad">delete the pieces</Say>], ["Repairs abroad", true, false, <Say key="c" tone="bad">add the pieces</Say>]];
    return (
      <div>
        <table className="w-full border-collapse text-left">
          <caption className="t-title text-left">Compare the two lists</caption>
          <thead><tr className="border-b-[1.5px] border-muted-foreground">{["Page", "Exists?", "In the index?", ""].map((h) => <th key={h} scope="col" className="pr-[0.6em] pb-[0.4em] font-semibold">{h || <span className="sr-only">What to do</span>}</th>)}</tr></thead>
          <tbody>{rows.map(([name, page, index, what], i) => <tr key={name} className="sc-in border-b align-top" style={wait(i * 350)}><th scope="row" className="py-[0.75em] pr-[0.6em] font-medium">{name}</th><td className="py-[0.75em] pr-[0.6em]">{page ? "yes" : "no"}</td><td className="py-[0.75em] pr-[0.6em]">{index ? "yes" : "no"}</td><td className="py-[0.75em]">{what}</td></tr>)}</tbody>
        </table>
        <Note className="mt-[1em]">A made-up example. To find changed pages, compare the dates too.</Note>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-[1em]">
      <div className="grid items-center gap-[0.9em] @lg:grid-cols-[1fr_auto_1fr]">
        <div className="sc-in h-full" {...now(at === 1)}><Fast tag="The page" price={at ? NEW : OLD} changed={at > 0} /></div>
        <Arrow />
        <div className="sc-in h-full" style={wait(at ? 0 : 500)} {...now(at !== 1)}><Fast tag="The copy in the index" price={at === 2 ? NEW : OLD} changed={at === 2}><Numbers fresh={at === 2} /></Fast></div>
      </div>
      {at === 1 ? <div data-now className="flex flex-col gap-[0.6em]"><Ask>How much is fast shipping?</Ask><div className="sc-in ml-auto flex flex-col items-end gap-[0.4em]" style={wait(700)}><Reply tone="bad">It costs {OLD}.</Reply><Say tone="bad">The old price</Say></div></div> : null}
      {at === 2 ? (
        <div data-now className="sc-in grid items-center gap-[0.9em] @lg:grid-cols-[1fr_auto_1fr]" style={wait(700)}>
          <p className="rounded-lg border border-dashed border-control-border px-[0.95em] py-[0.75em] text-muted-foreground">Summer sale: deleted</p><Arrow />
          <p className="rounded-lg border border-dashed border-control-border px-[0.95em] py-[0.75em] text-muted-foreground">All its pieces: deleted</p>
        </div>
      ) : null}
      <Note>We made up the new price and the numbers.</Note>
    </div>
  );
}
