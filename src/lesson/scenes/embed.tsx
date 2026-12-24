import model from "@/data/model.json";
import { data, placeOf, rank, tokens } from "@/lib/search";
import { cn } from "@/lib/utils";
import { MapDrawing, shortTitle } from "../panels/map";
import { marked, sections } from "../panels/parts";
import { Ask, bodyOf, nameOf, Note, Paper, wait } from "./shapes";

const PARCEL = 0, LAMP = 5;
const asked = data.questions[PARCEL]!.question;
const LOST = "lost-deliveries", SIZE = "parcel-size";
const timesIn = (id: string, word: string) => tokens(`${nameOf(id)} ${bodyOf(id)}`).filter((t) => t === tokens(word)[0]).length;
export const parcelCount = timesIn(SIZE, "parcel");

export function Words({ at }: { at: number }) {
  const card = (id: string, looked: boolean) => (
    <Paper title={looked ? marked(nameOf(id), ["parcel", "parcels"]) : nameOf(id)} tag="Help page" className="h-full">
      <div className="flex flex-col gap-1.5 text-[15px]">{sections(bodyOf(id)).map((s) => <p key={s.head}><b className="font-sans text-[14px] font-semibold">{looked ? marked(s.head, ["parcel", "parcels"]) : s.head}.</b> {looked ? marked(s.text, ["parcel", "parcels"]) : s.text}</p>)}</div>
      <p key={String(looked)} className={cn("mt-2 min-h-6 font-sans text-[15px] font-semibold", looked && "sc-in")} style={wait(400)}>
        {looked ? (timesIn(id, "parcel") ? `“parcel”: ${timesIn(id, "parcel")} times` : <span className="text-bad">✕ “parcel”: not once</span>) : null}
      </p>
    </Paper>
  );
  return (
    <div className="flex flex-col gap-4">
      <Ask>{asked}</Ask>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sc-in" style={wait(150)}>{card(SIZE, at >= 1)}</div>
        <div className={cn("sc-in rounded-[8px]", at >= 2 && "outline-2 outline-offset-2 outline-good")} style={wait(300)}>
          {card(LOST, at >= 2)}
        </div>
      </div>
      {at >= 2 ? <p className="sc-in text-right text-[15px] font-semibold text-good" style={wait(700)}>✓ This is the page that helps the customer</p> : null}
    </div>
  );
}

const Row = ({ from, ms = 0 }: { from: string; ms?: number }) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
    <span className="rounded-[8px] border bg-card px-3 py-1 text-[15px] font-semibold">{from}</span>
    <span aria-hidden="true">→</span>
    <span className="flex flex-wrap gap-1 font-mono text-[13.5px]">
      {model.vector.first.slice(0, 5).map((n, i) => <span key={i} className="sc-in rounded border bg-card px-1.5 py-0.5" style={wait(ms + i * 110)}>{n.toFixed(3)}</span>)}
      <span className="sc-in px-1 py-0.5" style={wait(ms + 600)}>… {model.vector.size} numbers</span>
    </span>
  </div>
);

export function Numbers({ at }: { at: number }) {
  if (at === 0) return (
    <div className="flex flex-col gap-5">
      <Paper tag="Help page" title={nameOf(LOST)}>{sections(bodyOf(LOST))[0]!.text}</Paper>
      <Row from="Embedding model" ms={500} />
      <Note>The real numbers from the model embeddinggemma. No single number has a meaning that we can read.</Note>
    </div>
  );
  if (at === 6) return (
    <div className="flex flex-col gap-6">
      {([["Where is my package?", "My order has not arrived", true], ["Where is my package?", "How do I change my password?", false]] as const).map(([a, b, near], i) => (
        <div key={b} className="sc-in" style={wait(i * 900)}>
          <p className="mb-2 text-[15px] font-medium">{near ? "✓ These two belong together" : "✕ These two do not"}</p>
          <div className={cn("flex items-center", near ? "max-w-[500px]" : "w-full")}>
            <span className="rounded-[8px] border bg-card px-3 py-2 font-serif text-[16px] leading-snug">{a}</span>
            <span aria-hidden="true" className="sc-line h-[2px] min-w-6 flex-1 bg-meaning" />
            <span className="rounded-[8px] border bg-card px-3 py-2 font-serif text-[16px] leading-snug">{b}</span>
          </div>
          <Note className="mt-1.5">{near ? "So their numbers move closer." : "So their numbers move apart."}</Note>
        </div>
      ))}
      <Note>We made these pairs up. A real model learns from a very large number of them.</Note>
    </div>
  );
  if (at === 7) {
    const place = placeOf("meaning", LAMP), list = rank("meaning", LAMP);
    return (
      <div className="flex flex-col gap-2.5">
        <Ask small>{data.questions[LAMP]!.question}</Ask>
        <MapDrawing question={LAMP} lines />
        <ol className="flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
          {[0, 1, 2, place - 1].map((n) => <li key={n} className={cn("sc-in", n === place - 1 && "font-semibold")} style={wait(n * 200)}><b>{n + 1}.</b> {shortTitle(list[n]!.page)}{n === place - 1 ? <span className="text-good"> ✓ the right page</span> : null}</li>)}
        </ol>
      </div>
    );
  }
  const hits = rank("meaning", PARCEL).slice(0, 3).filter((h) => data.map.pages[h.page]);
  return (
    <div className="flex flex-col gap-2.5">
      <div key={at < 3 ? "page" : "question"} className="sc-fade">
        {at < 3 ? <Row from={nameOf(LOST)} /> : <div className="flex flex-wrap items-center gap-3"><Ask small>{asked}</Ask><span aria-hidden="true">→</span><Note>{model.vector.size} numbers, from the same model</Note></div>}
      </div>
      <MapDrawing pages={at === 1 ? [LOST] : undefined} arrive={at === 2} question={at >= 3 ? PARCEL : undefined} lines={at >= 4} />
      {at === 5 ? (
        <ol className="flex flex-wrap gap-x-6 gap-y-1">
          {hits.map((h, i) => <li key={h.page} className="sc-in flex items-baseline gap-2 text-[15px]" style={wait(i * 200)}><b>{i + 1}.</b> {shortTitle(h.page)} <span className="font-serif text-[21px] tabular-nums">{h.score.toFixed(2)}</span></li>)}
        </ol>
      ) : <Note>{at === 1 ? "One page, one point." : at < 4 ? `A flat drawing of ${model.vector.size} numbers, so it is only roughly right.` : "The numbers next to the names are the real closeness scores."}</Note>}
    </div>
  );
}

// A made-up drawing: the same six pages on the maps of two models.
const OLD: [string, number, number][] = [["Lost deliveries", 40, 44], ["Parcel size", 60, 100], ["Shipping costs", 30, 150], ["Gift cards", 200, 70], ["Refund policy", 150, 22], ["Session problems", 240, 165]];
const NEW: [string, number, number][] = [["Lost deliveries", 222, 140], ["Parcel size", 165, 170], ["Shipping costs", 30, 168], ["Gift cards", 58, 40], ["Refund policy", 28, 78], ["Session problems", 150, 24]];
export function Models({ at }: { at: number }) {
  const map = (name: string, points: typeof OLD, q?: [number, number], bad?: boolean, extra?: [string, number, number]) => (
    <figure>
      <figcaption className="mb-1 text-[15px] font-medium">{name}</figcaption>
      <svg viewBox="0 0 290 190" role="img" aria-label={`${name}, with six pages${q ? " and the question" : ""}.`} className="w-full rounded-[10px] border bg-card font-sans">
        {points.map(([label, x, y], i) => (
          <g key={label} className="sc-fade" style={wait(i * 70)}>
            <circle cx={x} cy={y} r="5" className="fill-foreground/55" />
            <text x={x > 200 ? x - 9 : x + 9} y={y + 5} textAnchor={x > 200 ? "end" : "start"} fontSize="13.5" className="fill-muted-foreground">{label}</text>
          </g>
        ))}
        {extra ? <g className="map-land"><circle cx={extra[1]} cy={extra[2]} r="7" className="fill-bad stroke-card" strokeWidth="2" /><text x={extra[1]} y={extra[2] - 12} textAnchor="end" fontSize="13.5" className="fill-bad font-semibold">✕ {extra[0]}</text></g> : null}
        {q ? <g className="map-land"><circle cx={q[0]} cy={q[1]} r="8" className="fill-meaning stroke-card" strokeWidth="2" /><text x={q[0] > 200 ? q[0] : q[0] + 13} y={q[0] > 200 ? q[1] - 13 : q[1] + 5} textAnchor={q[0] > 200 ? "end" : "start"} fontSize="13.5" className="fill-meaning font-semibold">{bad ? "✕ " : ""}My parcel…</text></g> : null}
      </svg>
    </figure>
  );
  if (at === 3) return (
    <div className="flex flex-col gap-3">
      <div className="max-w-[440px]">{map("The search, with old numbers for the pages and the question", OLD, [58, 68], false, ["New page: Lost abroad", 262, 138])}</div>
      <p className="text-[15px]"><span className="font-semibold text-bad">✕ The new page is far from the question.</span> It is about lost parcels, but its numbers belong to the new map.</p>
      <Note>We drew this map to show the idea. The places are made up.</Note>
    </div>
  );
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={cn("sc-soft", at === 2 && "opacity-45")}>{map("Old model: the pages", OLD, at === 1 ? [226, 128] : undefined, true)}</div>
        <div className="sc-in" style={wait(500)}>{map(at < 2 ? "New model: the same pages" : "New model: pages and question", NEW, at === 2 ? [206, 118] : undefined)}</div>
      </div>
      {at === 1 ? <p className="sc-in text-[15px]" style={wait(700)}><span className="font-semibold text-bad">✕ Closest page: Session problems.</span> The question has new numbers, and the pages have old ones.</p> : null}
      {at === 2 ? <p className="sc-in text-[15px]" style={wait(700)}><span className="font-semibold text-good">✓ Closest page: Lost deliveries.</span> Both sides use the new model.</p> : null}
      <Note>We drew these two maps to show the idea. The places are made up.</Note>
    </div>
  );
}
