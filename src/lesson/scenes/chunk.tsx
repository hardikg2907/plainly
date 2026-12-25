import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { marked, sections } from "../panels/parts";
import { Reach } from "../space/reach";
import { BODY, RIGHT_SCORE, SCORE as score, SENT, TINY } from "./chunk.data";
import { Bars, Mark, Note, now, Paper, range, Ticks, Title, wait } from "./shapes";
import { Sketch } from "./sketch";

const parts = sections(BODY);
export const tiny = TINY;
const near = [tiny.findIndex((t) => t.includes("earbuds")), tiny.findIndex((t) => t.includes("14 days"))];

/** Where each topic would land. A drawing, not a measured map. */
const SPOTS: [number, number][] = [[62, 62], [236, 68], [68, 208], [238, 204]];
const TOPICS = ["how long", "opened items", "money back", "no refund"];
const TopicMap = ({ cut }: { cut: boolean }) => (
  <figure>
    <Sketch view={{ width: 300, height: 260 }} label={cut ? "Four points, each at its own topic. The question stands next to “opened items”." : "One point in the middle, between four topics."}>
      {(text) => (
        <>
          {parts.map((s, i) => {
            const [x, y] = SPOTS[i]!;
            return (
              <g key={s.head}>
                {cut ? null : <line x1={x} y1={y} x2="150" y2="134" pathLength={1} className="sc-line stroke-foreground/40" style={wait(200 + i * 120)} />}
                <text x={x} y={y > 130 ? y + 28 : y - 18} textAnchor="middle" fontSize={text(15.5)} className="fill-muted-foreground font-medium">{TOPICS[i]}</text>
                {/* The one point splits, and each part goes to its topic. */}
                <circle key={cut ? "piece" : "page"} r="8" cx={cut ? x : 150} cy={cut ? y : 134} className="sc-in fill-meaning" style={wait(cut ? 200 + i * 130 : 700)} />
              </g>
            );
          })}
          {cut ? <g className="sc-in" style={wait(1000)}><circle cx="196" cy="96" r="7" strokeWidth="3" className="fill-card stroke-meaning" /><text x="196" y="124" textAnchor="middle" fontSize={text(15.5)} className="fill-meaning font-semibold">the question</text></g> : null}
        </>
      )}
    </Sketch>
    <Note className="mt-[0.5em]">We made up the places in this drawing.</Note>
  </figure>
);
export function Topics({ at }: { at: number }) {
  // A phone has room for one of the two: the page, or the map.
  const stacked = useMedia(STACKED), apart = at >= 2, map = at === 1 || at === 3 || (at === 2 && !stacked);
  const page = (
    <div className={cn("flex flex-col rounded-lg", apart ? "gap-[0.7em] max-[899px]:gap-[0.4em]" : "border bg-card py-[0.4em]")}>
      {apart ? null : <p className="px-[0.95em] pt-[0.4em] text-[1.1em] font-semibold">Refund policy</p>}
      {parts.map((s, i) => (
        <div key={s.head} data-flip={`part-${i}`} data-wait={i * 90} className={cn("px-[0.95em] py-[0.55em] max-[899px]:py-[0.45em]", apart && "rounded-lg border bg-card")}>
          <p className="font-semibold">{s.head}</p>
          <p className="t-small line-clamp-2 text-muted-foreground">{s.text}</p>
        </div>
      ))}
    </div>
  );
  if (at === 0) return <div className="sc-in mx-auto max-w-[27em]">{page}</div>;
  return (
    <div className="grid items-center gap-[1.6em] @lg:grid-cols-[1fr_1.1fr]">
      {stacked && map ? null : page}
      {map ? <TopicMap cut={at === 3} /> : null}
    </div>
  );
}

const Marks = ({ name, hits, n, ms }: { name: string; hits: number; n: number; ms: number }) => (
  <div>
    <p className="mb-[0.5em] flex items-baseline justify-between"><span className="font-medium">{name}</span><b className="text-[1.3em] leading-none font-semibold">{hits} of {n}</b></p>
    <Ticks list={range(n).map((i) => i < hits)} columns={n} ms={ms} step={50} />
  </div>
);
const Score = ({ second }: { second: "section" | "page" | null }) => (
  <div className="flex flex-col gap-[1.6em]">
    <Title className="!mb-0">Answer in the best three pieces</Title>
    {second === "page" ? null : <Marks name="Pieces of 12 words" {...score.tiny} ms={0} />}
    {second === "section" ? <Marks name="Pieces of 48 words" {...score.longer} ms={0} /> : null}
    {second ? <Marks key={second} name="One piece for each section" {...score.section} ms={second === "section" ? 500 : 0} /> : null}
    {second === "page" ? <Marks name="Whole pages" {...score.page} ms={400} /> : null}
    {/* The room of the other rows and of the note is there from the start. */}
    {second ? null : <div className="h-[9.5em]" />}
    {second === "page" ? null : <div className="min-h-[2.8em]">{second ? <Note>This is a small test. Only the sections have the title of their page. Without it, they find 1 fewer.</Note> : null}</div>}
  </div>
);
export function Shatter({ at }: { at: number }) {
  if (at >= 3) return <Score second={at === 3 ? null : "section"} />;
  if (at === 0) return <Paper title="Refund policy" className="sc-in mx-auto max-w-[34em] max-[899px]:py-[0.4em]"><div className="mt-[0.5em] flex flex-col gap-[0.6em] max-[899px]:mt-0 max-[899px]:gap-[0.25em] max-[899px]:text-[0.93em] max-[899px]:leading-[1.35]">{parts.map((s) => <p key={s.head}><b className="font-semibold">{s.head}.</b> {s.text}</p>)}</div></Paper>;
  return (
    <ol className="grid grid-cols-2 gap-[0.3em] @lg:grid-cols-3 @lg:gap-[0.45em]">
      {tiny.map((t, i) => {
        const on = near.includes(i);
        return <li key={t} {...now(at === 1 || on)} className={cn("t-small sc-in sc-soft rounded-md border bg-card px-[0.5em] py-[0.1em] max-[899px]:leading-[1.22]! @lg:px-[0.7em] @lg:py-[0.5em]", at === 2 && (on ? "border-foreground font-medium" : "opacity-35"))} style={wait(at === 1 ? i * 60 : 0)}>{at === 2 && on ? marked(t, ["earbuds", "14 days"], "plain") : t}</li>;
      })}
    </ol>
  );
}

const HANDBOOK = ["Holidays", "Sick days", "Laptops", "Travel costs", "Security", "Parental leave", "Training", "Salaries"];
export function Large({ at }: { at: number }) {
  // The circle is narrower on a phone, so that its names stay large enough.
  const width = useMedia(STACKED) ? 360 : 640, middle = width / 2, far = width > 400 ? 240 : middle - 58;
  const { section, page } = SENT;
  if (at === 0) return <Score second="page" />;
  if (at === 1) return (
    <div>
      <Title>Words sent for one question</Title>
      <Bars label="8.6em" room="6em" thick="2.4em" gap="1.8em" step={400} rows={[{ label: "Three sections", value: section / page, text: `${section} words` }, { label: "Three whole pages", value: 1, text: `${page} words` }]} />
      <Note className="mt-[1.8em]">The average for our questions.</Note>
    </div>
  );
  if (at === 2) return <Reach label="The question, the right section and one long text, at their measured distance." note={`The average for our ${score.page.n} questions.`} items={[{ name: "The right section", score: RIGHT_SCORE.section }, { name: "The long text", score: RIGHT_SCORE.joined, bad: true }]} />;
  return (
    <div>
      <Sketch view={{ width, height: 300 }} label="Eight topics around one point in the middle. The point is far from each topic.">
        {(text) => <>
        {HANDBOOK.map((t, i) => {
          const a = (i / HANDBOOK.length) * 2 * Math.PI, x = middle + far * Math.cos(a), y = 146 + 116 * Math.sin(a);
          return <g key={t}><line x1={x} y1={y} x2={middle} y2="146" pathLength={1} className="sc-line stroke-foreground/35" style={wait(i * 90)} /><text x={x} y={y + 6} textAnchor="middle" fontSize={width > 400 ? text(18) : 15} paintOrder="stroke" strokeWidth="12" className="fill-muted-foreground stroke-card font-medium">{t}</text></g>;
        })}
        <g className="sc-in" style={wait(900)}><circle cx={middle} cy="146" r="10" className="fill-meaning" /><text x={middle} y="180" textAnchor="middle" fontSize={width > 400 ? text(18) : 15} paintOrder="stroke" strokeWidth="8" className="fill-foreground stroke-card font-semibold">the whole handbook</text></g>
        </>}
      </Sketch>
      <Note className="mt-[0.6em]">We made this handbook up.</Note>
    </div>
  );
}

const SIZES = [256, 512, 1024];
/** Lines of text seen from far away. One line stands for 64 tokens. */
const Sizes = ({ all }: { all: boolean }) => (
  <ul className="mx-auto grid max-w-[34em] grid-cols-3 items-start gap-[1.4em] max-[599px]:gap-[0.8em]">
    {SIZES.map((n, i) => {
      const on = all || n === 512;
      return (
        <li key={n} className="sc-in" style={wait(i * 200)}>
          <p className={cn("sc-soft mb-[0.6em]", !on && "opacity-60")}><b className="text-[1.25em] font-semibold">{n.toLocaleString("en-US")}</b> <span className="text-muted-foreground">tokens</span></p>
          <div aria-hidden="true" className={cn("flex flex-col gap-[0.5em] rounded-lg border-[1.5px] bg-card px-[0.8em] py-[0.8em]", on && "border-foreground")}>
            {range(n / 64).map((k) => <span key={k} className={cn("h-[0.25em] rounded-full", on ? "bg-foreground/45" : "bg-track", k % 4 === 3 && "w-3/5")} />)}
          </div>
        </li>
      );
    })}
  </ul>
);
const FIRST = "Switch the lamp off and let it cool down. ", SHARED = "The new bulb must have 5 watts.", REST = "A stronger one damages the lamp.";
export function Stamp({ at }: { at: number }) {
  if (at === 0) return (
    <ol className="mx-auto flex max-w-[34em] flex-col gap-[0.7em] max-[899px]:gap-[0.4em]">
      {parts.map((s, i) => <li key={s.head} className="sc-in rounded-lg border bg-card px-[0.95em] py-[0.65em] max-[899px]:py-[0.45em]" style={wait(i * 180)}><p className="font-semibold"><Mark>{s.head}</Mark></p><p className="t-small mt-[0.2em] line-clamp-2 text-muted-foreground">{s.text}</p></li>)}
    </ol>
  );
  if (at === 3 || at === 4) return (
    <div className="mx-auto flex max-w-[34em] flex-col gap-[1.2em]">
      <Paper tag="Piece 1" className={cn(at === 3 && "sc-in")}><span className="text-[1.2em]">{FIRST}{at === 4 ? <Mark>{SHARED}</Mark> : SHARED}</span></Paper>
      <div className={cn(at === 3 && "sc-in")} style={wait(350)}><Paper tag="Piece 2" className="min-h-[6.4em]"><span className="text-[1.2em]">{at === 4 ? <><span className="sc-drop inline-block"><Mark>{SHARED}</Mark></span> </> : null}{REST}</span></Paper></div>
      <Note>We made this text up.</Note>
    </div>
  );
  if (at >= 5) return <Sizes all={at === 6} />;
  return (
    <div className="mx-auto max-w-[36em]">
      <div className="sc-in flex min-h-[8em] flex-col justify-end rounded-lg border bg-card px-[1.4em] py-[1.2em]">
        {at === 2 ? <p className="sc-stamp mb-[0.7em] w-fit rounded-md border-[1.5px] border-foreground px-[0.6em] py-[0.25em] text-[1.05em] font-semibold">SKU-4417 desk lamp, black › Stock</p> : null}
        <p data-flip="stock" className="w-fit text-[1.4em] leading-snug font-medium">We expect the next stock in six weeks.</p>
      </div>
      <div className="mt-[0.8em] min-h-[1.4em]">{at === 2 ? <Note ms={300}>SKU-4417 is the shop’s number for this lamp.</Note> : null}</div>
    </div>
  );
}
