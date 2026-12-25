import { answered, data, rightScore, wordsSent } from "@/lib/search";
import { cn } from "@/lib/utils";
import { marked, sections } from "../panels/parts";
import { Bars, bodyOf, Mark, Note, now, Paper, range, Say, Ticks, Title, wait } from "./shapes";
import { Sketch } from "./sketch";

const PAGE = "refund-policy";
const parts = sections(bodyOf(PAGE));
export const tiny = data.sets.tiny.chunks.filter((c) => c.page === PAGE).map((c) => c.text);
const near = [tiny.findIndex((t) => t.includes("earbuds")), tiny.findIndex((t) => t.includes("14 days"))];

/** Where each topic would land. A drawing, not a measured map. */
const SPOTS: [number, number][] = [[62, 62], [236, 68], [68, 208], [238, 204]];
const TOPICS = ["how long", "opened items", "money back", "no refund"];
export function Topics({ at }: { at: number }) {
  const cut = at >= 2;
  return (
    <div className="grid items-start gap-[1.6em] @lg:grid-cols-[1.2fr_1fr]">
      <div className={cn("flex flex-col rounded-lg", cut ? "gap-[0.7em]" : "border bg-card py-[0.4em]")}>
        {parts.map((s, i) => (
          <div key={s.head} data-flip={`part-${i}`} data-wait={i * 90} className={cn("px-[0.95em] py-[0.55em]", cut && "rounded-lg border bg-card")}>
            <p className="font-semibold">{s.head}</p>
            <p className="t-small line-clamp-2 text-muted-foreground">{s.text}</p>
          </div>
        ))}
      </div>
      {at >= 1 ? (
        <figure data-now>
          <figcaption className="mb-[0.6em] font-semibold">{cut ? "Four pieces, four points" : "One page, one point"}</figcaption>
          <Sketch view={{ width: 300, height: 260 }} className="sc-fade" label={cut ? "Four points, each at its own topic." : "One point in the middle, between four topics."}>
            {(text) => parts.map((s, i) => {
              const [x, y] = SPOTS[i]!;
              return (
                <g key={s.head}>
                  {cut ? null : <line x1={x} y1={y} x2="150" y2="134" pathLength={1} className="sc-line stroke-foreground/40" style={wait(200 + i * 120)} />}
                  <text x={x} y={y > 130 ? y + 28 : y - 18} textAnchor="middle" fontSize={text(15.5)} className="fill-muted-foreground font-medium">{TOPICS[i]}</text>
                  {/* The one point splits, and each part goes to its topic. */}
                  <circle cx={cut ? x : 150} cy={cut ? y : 134} r="8" className="sc-in fill-meaning" style={wait(cut ? 300 + i * 150 : 700)} />
                </g>
              );
            })}
          </Sketch>
          <Note className="mt-[0.5em]">A drawing, to show the idea.</Note>
        </figure>
      ) : null}
    </div>
  );
}

const score = { tiny: answered("tiny"), section: answered("section"), page: answered("page") };
const Marks = ({ name, hits, n, ms }: { name: string; hits: number; n: number; ms: number }) => (
  <div>
    <p className="mb-[0.5em] flex items-baseline justify-between"><span className="font-medium">{name}</span><b className="text-[1.3em] leading-none font-semibold">{hits} of {n}</b></p>
    <Ticks list={range(n).map((i) => i < hits)} columns={n} ms={ms} step={50} />
  </div>
);
export function Shatter({ at }: { at: number }) {
  if (at === 3) return (
    <div className="flex flex-col gap-[1.6em]">
      <Title className="!mb-0">Answers that search found</Title>
      <Marks name="Pieces of 12 words" {...score.tiny} ms={0} />
      <Marks name="One piece for each section" {...score.section} ms={700} />
      <Note>{score.tiny.n} questions on Deskly’s pages. A tick means that the answer was in the three pieces that search found. We measured this. Many sections are short too, but each one is a complete rule. They also carry the page title. We tried the title on the small pieces too, and the sections still won.</Note>
    </div>
  );
  return (
    <div className="flex flex-col gap-[0.9em]">
      {at === 0 ? <Paper tag="Help page" title="Refund policy"><div className="mt-[0.5em] flex flex-col gap-[0.6em]">{parts.map((s) => <p key={s.head}><b className="font-semibold">{s.head}.</b> {s.text}</p>)}</div></Paper> : (
        <ol className="grid grid-cols-2 gap-[0.3em] @lg:grid-cols-3 @lg:gap-[0.45em]">
          {tiny.map((t, i) => {
            const on = near.includes(i);
            return <li key={t} {...now(at === 1 || on)} className={cn("t-small sc-in sc-soft rounded-md border bg-card px-[0.5em] py-[0.2em] @lg:px-[0.7em] @lg:py-[0.5em]", at === 2 && (on ? "border-foreground font-medium" : "opacity-35"))} style={wait(at === 1 ? i * 60 : 0)}>{at === 2 && on ? marked(t, ["earbuds", "14 days"], "plain") : t}</li>;
          })}
        </ol>
      )}
      {at === 2 ? (
        <p data-now className="sc-in flex flex-wrap gap-x-[1.6em] font-medium" style={wait(500)}><span>Who is it about? Only in piece {near[0]! + 1}.</span><span>How many days? Only in piece {near[1]! + 1}.</span></p>
      ) : <Note>{at === 0 ? "One help page, before the cut." : `The same page in ${tiny.length} pieces of 12 words.`}</Note>}
    </div>
  );
}

const normal = data.pages.filter((p) => !p.id.startsWith("errors-")).length;
const HANDBOOK = ["Holidays", "Sick days", "Laptops", "Travel costs", "Security", "Parental leave", "Training", "Salaries"];
export function Large({ at }: { at: number }) {
  const section = wordsSent("section"), page = wordsSent("page");
  if (at === 0) return (
    <div>
      <Title>Words sent for one question</Title>
      <Bars label="8.6em" room="6em" thick="2.4em" gap="1.8em" step={400} rows={[{ label: "Three sections", value: section / page, text: `${section} words` }, { label: "Three whole pages", value: 1, text: `${page} words` }]} />
      <Note className="mt-[1.8em]">The average for our questions. We measured this. Both ways found {score.page.hits} of {score.page.n} answers.</Note>
    </div>
  );
  if (at === 1) return (
    <div>
      <Title>How close the text is to the question</Title>
      <Bars label="9.6em" room="3.6em" thick="2.4em" gap="1.8em" step={400} rows={[{ label: "The right section", value: rightScore("section"), text: rightScore("section").toFixed(2), tone: "meaning" }, { label: `All ${normal} normal pages in one piece`, value: rightScore("joined"), text: rightScore("joined").toFixed(2), tone: "meaning" }]} />
      <Note className="mt-[1.8em]">The average for our {score.page.n} questions. We measured this. 1 is the highest score.</Note>
    </div>
  );
  return (
    <div>
      <Sketch view={{ width: 640, height: 300 }} label="Eight topics around one point in the middle. The point is far from each topic.">
        {(text) => <>
        {HANDBOOK.map((t, i) => {
          const a = (i / HANDBOOK.length) * 2 * Math.PI, x = 320 + 240 * Math.cos(a), y = 146 + 116 * Math.sin(a);
          return <g key={t}><line x1={x} y1={y} x2="320" y2="146" pathLength={1} className="sc-line stroke-foreground/35" style={wait(i * 90)} /><text x={x} y={y + 6} textAnchor="middle" fontSize={text(18)} paintOrder="stroke" strokeWidth="12" className="fill-muted-foreground stroke-card font-medium">{t}</text></g>;
        })}
        <g className="sc-in" style={wait(900)}><circle cx="320" cy="146" r="10" className="fill-meaning" /><text x="320" y="180" textAnchor="middle" fontSize={text(18)} paintOrder="stroke" strokeWidth="8" className="fill-foreground stroke-card font-semibold">the whole handbook</text></g>
        </>}
      </Sketch>
      <Note className="mt-[0.6em]">A made-up handbook with 50 pages, as one point.</Note>
    </div>
  );
}

export function Stamp({ at }: { at: number }) {
  if (at === 0) return (
    <ol className="flex flex-col gap-[0.7em]">
      {parts.map((s, i) => <li key={s.head} className="sc-in rounded-lg border bg-card px-[0.95em] py-[0.65em]" style={wait(i * 180)}><p className="font-semibold">{s.head}</p><p className="t-small line-clamp-2 text-muted-foreground">{s.text}</p></li>)}
    </ol>
  );
  if (at === 3) {
    const a = "Switch the lamp off and let it cool down. ", both = "The new bulb must have 5 watts.", b = " A stronger one damages the lamp.";
    return (
      <div className="flex flex-col gap-[1.2em]">
        <Paper tag="Piece 1"><span className="text-[1.15em]">{a}<Mark>{both}</Mark></span></Paper>
        <div className="sc-in @lg:ml-[4em]" style={wait(350)}><Paper tag="Piece 2"><span className="text-[1.15em]"><Mark>{both}</Mark>{b}</span></Paper></div>
        <Note>The marked sentence is in both pieces. Without it, piece 2 would only say “a stronger one”. The text is made up.</Note>
      </div>
    );
  }
  if (at === 4) return (
    <div>
      <Title>Tokens in one piece</Title>
      <Bars label="6em" room="9.5em" thick="2.2em" gap="1.4em" step={200} rows={([["Smaller", 256, "test this"], ["Start here", 512, "about 380 words"], ["Larger", 1024, "test this"]] as const).map(([name, n, note], i) => ({
        label: name, value: n / 1024, strong: i === 1, tone: i === 1 ? "ink" as const : "quiet" as const,
        text: <>{n.toLocaleString("en-US")}<span className="t-small font-normal text-muted-foreground"> {note}</span></>,
      }))} />
      <Note className="mt-[1.8em]">The start size is from Microsoft’s guide for Azure AI Search. It also starts with 25% overlap, and says that the best amount depends on your texts.</Note>
    </div>
  );
  return (
    <div className="flex flex-col gap-[1.2em]">
      <div className="sc-in rounded-lg border bg-card px-[1.4em] py-[1.2em]">
        {at === 2 ? <p className="sc-stamp mb-[0.7em] w-fit rounded-md border-[1.5px] border-foreground px-[0.6em] py-[0.25em] text-[1.05em] font-semibold">SKU-4417 desk lamp, black › Stock</p> : null}
        <p data-flip="stock" className="w-fit text-[1.4em] leading-snug font-medium">We expect the next stock in six weeks.</p>
      </div>
      <p key={at} className="text-[1.1em]">{at === 1 ? <Say tone="bad" ms={500}><span className="text-foreground">The stock of what?</span></Say> : <Say tone="ok" ms={500}><span className="text-foreground">Now search can find it with “SKU-4417” and with “desk lamp”.</span></Say>}</p>
      <Note>{at === 1 ? "One sentence from Deskly’s pages." : "SKU-4417 is the shop’s number for this lamp."}</Note>
    </div>
  );
}
