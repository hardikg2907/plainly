import { answered, data, rightScore, wordsSent } from "@/lib/search";
import { cn } from "@/lib/utils";
import { marked, sections } from "../panels/parts";
import { Bar, bodyOf, Note, Paper, range, wait } from "./shapes";

const PAGE = "refund-policy";
const parts = sections(bodyOf(PAGE));
export const tiny = data.sets.tiny.chunks.filter((c) => c.page === PAGE).map((c) => c.text);
const near = [tiny.findIndex((t) => t.includes("earbuds")), tiny.findIndex((t) => t.includes("14 days"))];

/** Where each topic would land. A drawing, not a measured map. */
const SPOTS: [number, number][] = [[52, 40], [226, 46], [60, 150], [232, 146]];
export function Topics({ at }: { at: number }) {
  const cut = at >= 2;
  return (
    <div className="grid items-center gap-6 sm:grid-cols-[1.25fr_1fr]">
      <div className={cn("flex flex-col rounded-[10px]", cut ? "gap-3" : "border bg-card py-1")}>
        {parts.map((s, i) => (
          <div key={s.head} data-flip={`part-${i}`} data-wait={i * 90} className={cn("px-3.5 py-2", cut && "rounded-[8px] border bg-card")}>
            <p className="text-[15px] font-semibold">{s.head}</p>
            <p className="line-clamp-2 font-serif text-[15px] leading-snug text-muted-foreground">{s.text}</p>
          </div>
        ))}
      </div>
      {at >= 1 ? (
        <figure>
          <figcaption className="mb-1 text-[15px] font-medium">{cut ? "Four pieces, four points" : "One page, one point"}</figcaption>
          <svg viewBox="0 0 290 190" className="sc-fade w-full rounded-[10px] border bg-card font-sans" role="img" aria-label={cut ? "Four points, each at its own topic." : "One point in the middle, between four topics."}>
            {parts.map((s, i) => {
              const [x, y] = SPOTS[i]!;
              return (
                <g key={s.head}>
                  {cut ? null : <line x1={x} y1={y} x2="145" y2="95" pathLength={1} className="sc-line stroke-foreground/40" style={wait(200 + i * 120)} />}
                  <text x={x} y={y > 95 ? y + 24 : y - 14} textAnchor="middle" fontSize="13.5" className="fill-muted-foreground">{["how long", "opened items", "money back", "no refund"][i]}</text>
                  {/* The one point splits, and each part goes to its topic. */}
                  <circle cx={cut ? x : 145} cy={cut ? y : 95} r="7" className="sc-in fill-foreground" style={wait(cut ? 300 + i * 150 : 700)} />
                </g>
              );
            })}
          </svg>
          <Note className="mt-2">A drawing, to show the idea.</Note>
        </figure>
      ) : null}
    </div>
  );
}

const score = { tiny: answered("tiny"), section: answered("section"), page: answered("page") };
const Marks = ({ name, hits, n, ms }: { name: string; hits: number; n: number; ms: number }) => (
  <div>
    <p className="mb-1 flex justify-between text-[15px]"><span>{name}</span><b className="font-serif text-[21px] leading-none">{hits} of {n}</b></p>
    <span aria-hidden="true" className="flex gap-1.5">
      {range(n).map((i) => <i key={i} className={cn("sc-in grid h-6 flex-1 place-items-center rounded-md border text-[13px] font-bold not-italic", i < hits ? "border-good bg-good-soft text-good" : "border-bad bg-bad-soft text-bad")} style={wait(ms + i * 50)}>{i < hits ? "✓" : "✕"}</i>)}
    </span>
  </div>
);
export function Shatter({ at }: { at: number }) {
  if (at === 3) return (
    <div className="flex flex-col gap-6">
      <Marks name="Pieces of 12 words" {...score.tiny} ms={0} />
      <Marks name="One piece for each section" {...score.section} ms={700} />
      <Note>{score.tiny.n} questions on Deskly’s pages. ✓ means that the answer was in the three pieces that search found. We measured this. Many sections are short too, but each one is a complete rule. They also carry the page title. We tried the title on the small pieces too, and the sections still won.</Note>
    </div>
  );
  const list = at === 0 ? [bodyOf(PAGE).replace(/^## /gm, "")] : tiny;
  return (
    <div className="flex flex-col gap-3">
      {at === 0 ? <Paper tag="Help page" title="Refund policy"><div className="flex flex-col gap-1.5">{parts.map((s) => <p key={s.head}><b>{s.head}.</b> {s.text}</p>)}</div></Paper> : (
        <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {list.map((t, i) => {
            const on = near.includes(i);
            return <li key={t} className={cn("sc-in sc-soft rounded-[6px] border bg-card px-2.5 py-1.5 font-serif text-[15px] leading-snug", at === 2 && (on ? "border-[1.5px] border-foreground" : "opacity-25"))} style={wait(at === 1 ? i * 60 : 0)}>{at === 2 && on ? marked(t, ["earbuds", "14 days"]) : t}</li>;
          })}
        </ol>
      )}
      {at === 2 ? (
        <p className="sc-in flex flex-wrap gap-x-6 text-[15px]" style={wait(500)}><span>Who is it about? Only in piece {near[0]! + 1}.</span><span>How many days? Only in piece {near[1]! + 1}.</span></p>
      ) : <Note>{at === 0 ? "One help page, before the cut." : `The same page in ${tiny.length} pieces of 12 words.`}</Note>}
    </div>
  );
}

const normal = data.pages.filter((p) => !p.id.startsWith("errors-")).length;
export function Large({ at }: { at: number }) {
  const rows = [["Three sections", wordsSent("section")], ["Three whole pages", wordsSent("page")]] as const;
  if (at === 0) return (
    <div className="flex flex-col gap-6">
      {rows.map(([name, n], i) => (
        <div key={name} className="sc-in" style={wait(i * 400)}><p className="mb-1.5 flex justify-between text-[15px]"><span>{name}</span><b className="font-serif text-[21px] leading-none">{n} words</b></p><Bar value={n / rows[1][1]} ms={200 + i * 400} /></div>
      ))}
      <Note>Average text that goes to the model for one question. We measured this. Both ways found {score.page.hits} of {score.page.n} answers.</Note>
    </div>
  );
  if (at === 1) return (
    <div className="flex flex-col gap-6">
      {([["The right section", rightScore("section")], [`All ${normal} normal pages in one piece`, rightScore("joined")]] as const).map(([name, n], i) => (
        <div key={name} className="sc-in" style={wait(i * 400)}><p className="mb-1.5 flex justify-between text-[15px]"><span>{name}</span><b className="font-serif text-[21px] leading-none">{n.toFixed(2)}</b></p><Bar value={n} ms={200 + i * 400} /></div>
      ))}
      <Note>How close the text is to the question, on average for our {score.page.n} questions. We measured this. 1 is the highest score.</Note>
    </div>
  );
  const topics = ["Holidays", "Sick days", "Laptops", "Travel costs", "Security", "Parental leave", "Training", "Salaries"];
  return (
    <div>
      <svg viewBox="0 0 600 290" className="w-full rounded-[10px] border bg-card font-sans" role="img" aria-label="Eight topics around one point in the middle. The point is far from each topic.">
        {topics.map((t, i) => {
          const a = (i / topics.length) * 2 * Math.PI, x = 300 + 225 * Math.cos(a), y = 145 + 108 * Math.sin(a);
          return <g key={t}><line x1={x} y1={y} x2="300" y2="145" pathLength={1} className="sc-line stroke-foreground/35" style={wait(i * 90)} /><text x={x} y={y + 5} textAnchor="middle" fontSize="17" paintOrder="stroke" strokeWidth="10" className="fill-muted-foreground stroke-card">{t}</text></g>;
        })}
        <g className="sc-in" style={wait(900)}><circle cx="300" cy="145" r="9" className="fill-foreground" /><text x="300" y="176" textAnchor="middle" fontSize="17" paintOrder="stroke" strokeWidth="6" className="fill-foreground stroke-card font-semibold">the whole handbook</text></g>
      </svg>
      <Note className="mt-2">A made-up handbook with 50 pages, as one point.</Note>
    </div>
  );
}

export function Stamp({ at }: { at: number }) {
  if (at === 0) return (
    <ol className="flex flex-col gap-2.5">
      {parts.map((s, i) => <li key={s.head} className="sc-in rounded-[8px] border bg-card px-3.5 py-2" style={wait(i * 180)}><p className="text-[15px] font-semibold">{s.head}</p><p className="line-clamp-2 font-serif text-[15px] leading-snug text-muted-foreground">{s.text}</p></li>)}
    </ol>
  );
  if (at === 3) {
    const a = "Switch the lamp off and let it cool down. ", both = "The new bulb must have 5 watts. ", b = "A stronger one damages the lamp.";
    return (
      <div className="flex flex-col gap-4 font-serif text-[18px] leading-snug">
        <Paper tag="Piece 1"><span className="text-[18px]">{a}<b className="rounded-sm bg-accent underline decoration-2 underline-offset-2">{both}</b></span></Paper>
        <div className="sc-in sm:ml-14" style={wait(350)}><Paper tag="Piece 2"><span className="text-[18px]"><b className="rounded-sm bg-accent underline decoration-2 underline-offset-2">{both}</b>{b}</span></Paper></div>
        <Note>The marked sentence is in both pieces. Without it, piece 2 would only say “a stronger one”. The text is made up.</Note>
      </div>
    );
  }
  if (at === 4) return (
    <div className="flex flex-col gap-4">
      {([["Smaller", 256, "test this"], ["Start here", 512, "about 380 words"], ["Larger", 1024, "test this"]] as const).map(([name, n, note], i) => (
        <div key={name} className="sc-in" style={wait(i === 1 ? 0 : 500 + i * 200)}>
          <p className="mb-1.5 flex justify-between gap-3 text-[15px]"><span className={cn(i === 1 && "font-semibold")}>{name}: {n.toLocaleString("en-US")} tokens</span><span className="text-muted-foreground">{note}</span></p>
          <Bar value={n / 1024} className={cn(i !== 1 && "bg-foreground/40")} ms={150} />
        </div>
      ))}
      <Note>The start size is from Microsoft’s guide for Azure AI Search. It also starts with 25% overlap, and says that the best amount depends on your texts.</Note>
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="sc-in rounded-[8px] border bg-card px-5 py-4">
        {at === 2 ? <p className="sc-stamp mb-2 w-fit rounded-md border-[1.5px] border-foreground px-2.5 py-1 text-[17px] font-semibold">SKU-4417 desk lamp, black › Stock</p> : null}
        <p data-flip="stock" className="w-fit font-serif text-[21px] leading-snug">We expect the next stock in six weeks.</p>
      </div>
      <p key={at} className="sc-in text-[16px]" style={wait(500)}>{at === 1 ? <><b className="text-bad">✕ </b>The stock of what?</> : <><b className="text-good">✓ </b>Now search can find it with “SKU-4417” and with “desk lamp”.</>}</p>
      <Note>{at === 1 ? "One sentence from Deskly’s pages." : "SKU-4417 is the shop’s number for this lamp."}</Note>
    </div>
  );
}
