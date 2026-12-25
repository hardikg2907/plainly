import model from "@/data/model.json";
import { data, placeOf, rank, tokens } from "@/lib/search";
import { cn } from "@/lib/utils";
import { MapDrawing, mapLabel, shortTitle } from "../panels/map";
import { marked, sections } from "../panels/parts";
import { STACKED, useMedia } from "@/lib/media";
import { Ask, bodyOf, nameOf, Note, now, Paper, Say, wait } from "./shapes";
import { Sketch } from "./sketch";

const PARCEL = 0, LAMP = 5;
const asked = data.questions[PARCEL]!.question;
const LOST = "lost-deliveries", SIZE = "parcel-size";
const timesIn = (id: string, word: string) => tokens(`${nameOf(id)} ${bodyOf(id)}`).filter((t) => t === tokens(word)[0]).length;

export function Words({ at }: { at: number }) {
  const look = (text: string, on: boolean) => (on ? marked(text, ["parcel", "parcels"]) : text);
  const card = (id: string, looked: boolean) => (
    <Paper title={look(nameOf(id), looked)} tag="Help page" className={cn("h-full transition-none", at >= 2 && id === LOST && "border-good")}>
      <div className="mt-[0.4em] flex flex-col gap-[0.5em] text-[max(var(--smallest),0.94em)]">{sections(bodyOf(id)).map((s) => <p key={s.head}><b className="font-semibold">{look(s.head, looked)}.</b> {look(s.text, looked)}</p>)}</div>
      <p key={String(looked)} className={cn("mt-[0.4em] min-h-[1.5em] font-semibold", looked && "sc-in")} style={wait(400)}>
        {looked ? (timesIn(id, "parcel") ? `“parcel”: ${timesIn(id, "parcel")} times` : <Say tone="bad">“parcel”: not once</Say>) : null}
      </p>
    </Paper>
  );
  return (
    <div className="flex flex-col gap-[0.8em] short:gap-[0.55em]">
      <div className="flex flex-wrap items-center justify-between gap-x-[1em] gap-y-[0.5em]"><div className="text-[1.1em]"><Ask>{asked}</Ask></div>{at >= 2 ? <Say tone="ok" ms={700}>This is the page that helps the customer</Say> : null}</div>
      <div className="grid gap-[0.9em] @lg:grid-cols-2">
        <div {...now(at === 1)} className="sc-in" style={wait(150)}>{card(SIZE, at >= 1)}</div>
        <div {...now(at === 2)} className="sc-in" style={wait(300)}>{card(LOST, at >= 2)}</div>
      </div>
    </div>
  );
}

const Row = ({ from, ms = 0 }: { from: string; ms?: number }) => (
  <div className="flex flex-wrap items-center gap-x-[0.8em] gap-y-[0.5em]">
    <span className="rounded-lg border bg-card px-[0.8em] py-[0.35em] font-semibold">{from}</span>
    <span aria-hidden="true" className="text-muted-foreground">→</span>
    <span className="flex flex-wrap items-center gap-[0.3em]">
      {model.vector.first.slice(0, 5).map((n, i) => <span key={i} className={cn("t-small sc-in rounded border bg-card px-[0.45em] py-[0.2em] font-mono", i > 2 && "hidden @lg:inline")} style={wait(ms + i * 110)}>{n.toFixed(3)}</span>)}
      <span className="t-small sc-in px-[0.2em]" style={wait(ms + 600)}>… {model.vector.size} numbers</span>
    </span>
  </div>
);

export function Numbers({ at }: { at: number }) {
  if (at === 0) return (
    <div className="flex flex-col gap-[1.4em]">
      <Paper tag="Help page" title={nameOf(LOST)}><span className="text-[1.05em]">{sections(bodyOf(LOST))[0]!.text}</span></Paper>
      <Row from="Embedding model" ms={500} />
      <Note>The real numbers from the model embeddinggemma. No single number has a meaning that we can read.</Note>
    </div>
  );
  if (at === 6) return (
    <div className="flex flex-col gap-[1.8em]">
      {([["Where is my package?", "My order has not arrived", true], ["Where is my package?", "How do I change my password?", false]] as const).map(([a, b, near], i) => (
        <div key={b} className="sc-in" style={wait(i * 900)}>
          <p className="mb-[0.6em]"><Say tone={near ? "ok" : "bad"}>{near ? "These two belong together" : "These two do not"}</Say></p>
          <div className={cn("flex items-center", near ? "@lg:max-w-[70%]" : "w-full")}>
            <span className="rounded-lg border bg-card px-[0.8em] py-[0.55em]">{a}</span>
            <span aria-hidden="true" className="h-[2px] min-w-6 flex-1 bg-meaning" />
            <span className="rounded-lg border bg-card px-[0.8em] py-[0.55em]">{b}</span>
          </div>
          <Note className="mt-[0.5em]">{near ? "So their numbers move closer." : "So their numbers move apart."}</Note>
        </div>
      ))}
      <Note>We made these pairs up. A real model learns from a very large number of them.</Note>
    </div>
  );
  if (at === 7) {
    const place = placeOf("meaning", LAMP), list = rank("meaning", LAMP);
    return (
      <div className="flex flex-col gap-[0.8em]">
        <Ask>{data.questions[LAMP]!.question}</Ask>
        <MapDrawing question={LAMP} lines />
        <ol data-now className="flex flex-wrap gap-x-[1.3em] gap-y-[0.3em]">
          {[0, 1, 2, place - 1].map((n) => <li key={n} className={cn("sc-in", n === place - 1 && "font-semibold")} style={wait(n * 200)}><b className="font-semibold">{n + 1}.</b> {mapLabel(list[n]!.page, true)} {n === place - 1 ? <Say tone="ok">the right page</Say> : null}</li>)}
        </ol>
      </div>
    );
  }
  const hits = rank("meaning", PARCEL).slice(0, 3).filter((h) => data.map.pages[h.page]);
  return (
    <div className="flex flex-col gap-[0.8em]">
      <div key={at < 3 ? "page" : "question"} className="sc-fade">
        {at < 3 ? <Row from={nameOf(LOST)} /> : <div className="flex flex-wrap items-center gap-x-[0.8em] gap-y-[0.4em]"><Ask>{asked}</Ask><span aria-hidden="true" className="text-muted-foreground">→</span><Note>{model.vector.size} numbers, from the same model</Note></div>}
      </div>
      <MapDrawing pages={at === 1 ? [LOST] : undefined} arrive={at === 2} question={at >= 3 ? PARCEL : undefined} lines={at >= 4} />
      {at === 5 ? (
        <ol data-now className="flex flex-wrap gap-x-[1.6em] gap-y-[0.3em]">
          {hits.map((h, i) => <li key={h.page} className="sc-in flex items-baseline gap-[0.5em]" style={wait(i * 200)}><b className="font-semibold">{i + 1}.</b> {shortTitle(h.page)} <b className="text-[1.25em] leading-none font-semibold text-meaning">{h.score.toFixed(2)}</b></li>)}
        </ol>
      ) : <div data-now><Note>{at === 1 ? "One page, one point." : at < 4 ? `A flat drawing of ${model.vector.size} numbers, so it is only roughly right.` : "The numbers next to the names are the real closeness scores."}</Note></div>}
    </div>
  );
}

// A made-up drawing: the same six pages on the maps of two models.
const OLD: [string, number, number][] = [["Lost deliveries", 40, 58], ["Parcel size", 60, 118], ["Shipping costs", 30, 178], ["Gift cards", 186, 84], ["Refund policy", 158, 28], ["Session problems", 262, 200]];
const NEW: [string, number, number][] = [["Lost deliveries", 250, 158], ["Parcel size", 176, 202], ["Shipping costs", 26, 196], ["Gift cards", 58, 46], ["Refund policy", 28, 92], ["Session problems", 150, 28]];
export function Models({ at }: { at: number }) {
  // Two maps stand under each other on a phone. Flatter ones fit there together.
  const flat = useMedia(STACKED), down = (y: number) => (flat ? 8 + (y - 8) * 0.72 : y);
  const map = (name: string, points: typeof OLD, q?: [number, number], bad?: boolean, extra?: [string, number, number]) => (
    <figure>
      <figcaption className="mb-[0.5em] font-semibold">{name}</figcaption>
      <Sketch view={{ width: 300, height: flat ? 152 : 210, top: 8 }} label={`${name}, with six pages${q ? " and the question" : ""}.`}>
        {(text) => <>
        {points.map(([label, x, y], i) => (
          <g key={label} className="sc-fade" style={wait(i * 70)}>
            <circle cx={x} cy={down(y)} r="5.5" className="fill-muted-foreground" />
            <text x={x > 200 ? x - 11 : x + 11} y={down(y) + 5} textAnchor={x > 200 ? "end" : "start"} fontSize={text(14.5)} className="fill-muted-foreground">{label}</text>
          </g>
        ))}
        {extra ? <g className="map-land"><circle cx={extra[1]} cy={down(extra[2])} r="7.5" className="fill-bad stroke-card" strokeWidth="2" /><text x={extra[1] + 7} y={down(extra[2]) - 14} textAnchor="end" fontSize={text(14.5)} className="fill-bad font-semibold">✕ {extra[0]}</text></g> : null}
        {q ? <g className="map-land"><circle cx={q[0]} cy={down(q[1])} r="8.5" className="fill-meaning stroke-card" strokeWidth="2" /><text x={q[0] > 200 ? q[0] + 8 : q[0] + 15} y={down(q[1]) + (q[0] > 200 ? -15 : 5)} textAnchor={q[0] > 200 ? "end" : "start"} fontSize={text(14.5)} className="fill-meaning font-semibold">{bad ? "✕ " : ""}My parcel…</text></g> : null}
        </>}
      </Sketch>
    </figure>
  );
  if (at === 3) return (
    <div className="grid items-center gap-[1.4em] @lg:grid-cols-[3fr_2fr]">
      {map("The search, with old numbers for the pages and the question", OLD, [54, 88], false, ["New page: Lost abroad", 280, 152])}
      <div className="flex flex-col gap-[0.9em]">
        <p><Say tone="bad">The new page is far from the question.</Say> It is about lost parcels, but its numbers belong to the new map.</p>
        <Note>We drew this map to show the idea. The places are made up.</Note>
      </div>
    </div>
  );
  const far = at === 1 ? <p className="sc-in" style={wait(700)}><Say tone="bad">Closest page: Session problems.</Say> The question has new numbers, and the pages have old ones.</p> : null;
  return (
    <div className="flex flex-col gap-[0.9em] short:gap-[0.5em]">
      <div className="grid gap-[1.2em] @lg:grid-cols-2">
        <div {...now(at < 2)} className={cn("flex flex-col gap-[0.6em] sc-soft", at === 2 && "opacity-45")}>{map("Old model: the pages", OLD, at === 1 ? [252, 158] : undefined, true)}{flat ? far : null}</div>
        <div {...now(at !== 1)} className="sc-in" style={wait(500)}>{map(at < 2 ? "New model: the same pages" : "New model: pages and question", NEW, at === 2 ? [232, 116] : undefined)}</div>
      </div>
      {flat ? null : far}
      {at === 2 ? <p data-now className="sc-in" style={wait(700)}><Say tone="ok">Closest page: Lost deliveries.</Say> Both sides use the new model.</p> : null}
      <Note>We drew these two maps to show the idea. The places are made up.</Note>
    </div>
  );
}
