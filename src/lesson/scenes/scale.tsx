import { ArrowRightIcon, LogInIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { AFTER, ALL_PIECES, ALL_SECONDS, PIECES, scale, USUAL } from "./scale.data";
import { MAP as map, NEAR, type Near } from "./scale-near";
import { Ask, Bars, Frame, Mark, Note, now, Paper, range, Reply, Say, Ticks, Title, wait } from "./shapes";
import { Sketch } from "./sketch";
import { HEIGHT, type Link, LONG_LIST, SHORT_LIST, WIDTH } from "./walk-map";

const count = (n: number) => n.toLocaleString("en-US");
const { small, large, filter, questions } = scale;
const hundreds = (n: number) => count(Math.round(n / 100) * 100);

const LEG = 230;
/** One movement of the walk is short, so that the whole way fits into a second. */
const leg = (ms: number, length = LEG) => ({ ...wait(ms), animationDuration: `${length + 70}ms` });
const legs = (path: number[]) => path.slice(1).map((b, i) => [path[i]!, b] as Link);
type Text = (size: number) => number;
const Label = ({ x, y, size, ink = "fill-foreground", anchor = "start", children }: { x: number; y: number; size: number; ink?: string; anchor?: "start" | "middle" | "end"; children: string }) => <text x={x} y={y} textAnchor={anchor} fontSize={size} strokeWidth="5" paintOrder="stroke" className={cn("stroke-card font-semibold", ink)}>{children}</text>;
const Cross = ({ x, y, r, width }: { x: number; y: number; r: number; width: number }) => <path d={`M${x - r} ${y - r}l${2 * r} ${2 * r}M${x - r} ${y + r}l${2 * r} ${-2 * r}`} className="stroke-foreground" strokeWidth={width} />;

/** The whole map, seen from above: the query, the links of one point, all links, one link with its two nodes, a walk with short steps, and what it compared. */
/** A link that stands clear in the middle of the map, so that its three names have room. */
const NAMED = [...map.short].filter(([a, b]) => { const x = (map.dots[a]!.x + map.dots[b]!.x) / 2; return x > 150 && x < 320; })
  .map(([a, b]): Link => (map.dots[a]!.x < map.dots[b]!.x ? [a, b] : [b, a]))
  .sort((l, m) => (map.dots[m[1]]!.x - map.dots[m[0]]!.x) - (map.dots[l[1]]!.x - map.dots[l[0]]!.x))[0]!;
function Flat({ at }: { at: number }) {
  const phone = useMedia(STACKED), k = phone ? 1.6 : 1, band = phone ? 40 : 28;
  const { dots, goal, short, slow, one } = map, piece = dots[one.path[1]!]!, own = short.filter((l) => l.includes(one.path[1]!));
  const line = ([a, b]: Link) => `M${dots[a]!.x} ${dots[a]!.y}L${dots[b]!.x} ${dots[b]!.y}`;
  const asks = at === 0 || at >= 4, adds = at === 6, walking = at === 4 || adds, step = 85, start = dots[map.start]!;
  const on = new Set(at === 1 ? own.flat() : at === 3 ? NAMED : at === 4 ? slow.path : at === 5 ? [...slow.seen] : adds ? map.close.slice(0, 3) : []);
  const [from, to] = [dots[NAMED[0]]!, dots[NAMED[1]]!];
  return (
    <Sketch view={{ width: WIDTH, height: HEIGHT + band, top: -band }} className="fill-none" label="A map with many points, seen from above.">
      {(text: Text) => (
        <>
          {at >= 2 ? <path d={short.map(line).join("")} className={cn("stroke-control-border", at === 2 && "sc-fade")} strokeWidth={k} /> : null}
          {at === 3 ? <path d={line(NAMED)} className="sc-fade stroke-meaning" strokeWidth={3.4 * k} /> : null}
          {at === 1 ? own.map((l, i) => <path key={i} d={line(l)} pathLength={1} className="sc-line stroke-meaning" strokeWidth={3 * k} style={wait(200 + i * 200)} />) : null}
          {at >= 4 ? legs(slow.path).map((l, i) => <path key={i} d={line(l)} pathLength={1} className="sc-line stroke-meaning" strokeWidth={3.2 * k} style={leg(walking ? 200 + i * step : 0, step)} />) : null}
          <g className={at === 0 ? "sc-fade" : undefined}>{dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={(on.has(i) ? 6 : 4) * (phone ? 1.35 : 1)} strokeWidth="1.5" className={cn("sc-soft stroke-card", on.has(i) ? "fill-meaning" : "fill-muted-foreground")} />)}</g>
          {at === 1 ? <circle cx={piece.x} cy={piece.y} r={11 * k} className="sc-fade stroke-foreground" strokeWidth={2 * k} /> : null}
          {at === 3 ? <g className="sc-fade">
            {[from, to].map((d) => <circle key={d.x} cx={d.x} cy={d.y} r={11 * k} className="stroke-foreground" strokeWidth={2 * k} />)}
            <Label x={from.x - 14 * k} y={from.y + 6} anchor="end" size={text(phone ? 24 : 17)}>node</Label>
            <Label x={to.x + 14 * k} y={to.y + 6} size={text(phone ? 24 : 17)}>node</Label>
            <Label x={(from.x + to.x) / 2} y={Math.min(from.y, to.y) - 9 * k} anchor="middle" size={text(phone ? 24 : 17)}>link</Label>
          </g> : null}
          {asks ? <g className={at === 0 ? "sc-fade" : undefined} style={at === 0 ? wait(400) : undefined}><path d={`M${goal.x} ${goal.y - 9 * k}V-4`} className="stroke-foreground" strokeWidth={1.4 * k} strokeDasharray="2 5" />{adds ? <>
            {map.close.slice(0, 3).map((i, n) => <path key={i} d={`M${goal.x} ${goal.y}L${dots[i]!.x} ${dots[i]!.y}`} pathLength={1} className="sc-line stroke-foreground" strokeWidth={2.4 * k} style={wait(1400 + n * 200)} />)}
            <circle cx={goal.x} cy={goal.y} r={8 * k} className="fill-foreground" />
          </> : <Cross {...goal} r={6 * k} width={2.6 * k} />}<Label x={goal.x} y={-11} anchor="middle" size={text(phone ? 25 : 17)}>{adds ? "New chunk" : "The query"}</Label></g> : null}
          {at >= 4 ? <Label x={start.x} y={-11} anchor="middle" size={text(phone ? 25 : 17)}>Start</Label> : null}
          {at >= 4 ? <path d={`M${start.x} ${start.y - 9 * k}V-4`} className="stroke-foreground" strokeWidth={1.4 * k} strokeDasharray="2 5" /> : null}
        </>
      )}
    </Sketch>
  );
}

/** Two layers above each other. The same point stands at the same place on both. */
function Layers({ at }: { at: number }) {
  // The drawing is half as wide on a phone, so its points and names are larger there and it leans less.
  const phone = useMedia(STACKED), k = phone ? 1.7 : 1;
  const flat = phone ? 0.66 : 0.6, lean = phone ? 26 : 84, name = phone ? 38 : 30, size = phone ? 27 : 17;
  const { dots, goal, long, short, top, one } = map;
  const down = HEIGHT * flat + name;
  const on = (level: 0 | 1, { x, y }: { x: number; y: number }) => ({ x: x + lean * (1 - y / HEIGHT), y: name + level * down + y * flat });
  const line = (level: 0 | 1, [a, b]: Link) => { const p = on(level, dots[a]!), q = on(level, dots[b]!); return `M${p.x} ${p.y}L${q.x} ${q.y}`; };
  const linked = at >= 2, walks = at >= 3, lands = at >= 4, counts = at >= 5, named = at >= 6, faint = at === 7;
  const plane = (level: 0 | 1) => `M${[[0, 0], [WIDTH, 0], [WIDTH, HEIGHT], [0, HEIGHT]].map(([x, y]) => { const c = on(level, { x: x!, y: y! }); return `${c.x} ${c.y}`; }).join("L")}Z`;
  const points = (level: 0 | 1, seen?: Set<number>) => dots.map((d, i) => {
    if (!level && !d.big) return null;
    const { x, y } = on(level, d), hit = seen?.has(i);
    return <circle key={i} cx={x} cy={y} r={(hit ? 6.5 : level ? 3.6 : 5) * (phone ? 1.4 : 1)} strokeWidth="1.5" className={cn("sc-soft stroke-card", hit ? "fill-meaning" : "fill-muted-foreground", counts && !hit && "opacity-45")} />;
  });
  const way = (level: 0 | 1, path: number[], moves: boolean) => legs(path).map((l, i) => <path key={i} d={line(level, l)} pathLength={1} className="sc-line stroke-meaning" strokeWidth={3.5 * k} style={leg(moves ? 300 + i * LEG : 0)} />);
  const landing = dots[map.landing]!, start = on(0, dots[map.start]!), asked = on(0, goal), below = on(1, goal);
  return (
    <Sketch view={{ width: WIDTH + lean, height: 2 * down + 10 }} className="fill-none" label="Two layers above each other. The upper one has few points, and the lower one has all of them.">
      {(text: Text) => (
        <>
          <path d={plane(1)} className="fill-muted" />
          <path d={short.map((l) => line(1, l)).join("")} className={cn("sc-soft stroke-control-border", counts && "opacity-40")} strokeWidth={k} />
          <path d={plane(0)} className={cn("fill-muted", at === 0 && "sc-fade")} />
          {linked ? <path d={long.map((l) => line(0, l)).join("")} className={cn(at === 2 ? "sc-fade" : "sc-soft", "stroke-control-border", counts && "opacity-40")} strokeWidth={1.4 * k} /> : null}
          {at === 1 ? dots.map((d, i) => (d.big ? <path key={i} d={`M${on(0, d).x} ${on(0, d).y}V${on(1, d).y}`} className="sc-fade stroke-foreground" strokeWidth={1.2 * k} strokeDasharray="4 5" /> : null)) : null}
          {lands ? <path d={`M${on(0, landing).x} ${on(0, landing).y}V${on(1, landing).y}`} className="sc-fade stroke-meaning" strokeWidth={2.4 * k} strokeDasharray="4 5" /> : null}
          {walks ? way(0, top.path, at === 3) : null}
          {lands ? way(1, one.path, at === 4) : null}
          <g className={at === 0 ? "sc-in" : undefined} style={at === 0 ? wait(350) : undefined}>{points(0, walks ? top.seen : undefined)}</g>
          <g>{points(1, lands ? one.seen : undefined)}</g>
          {faint ? <path d={plane(0)} className="sc-fade fill-card opacity-70" /> : null}
          {walks && !named ? null : <><Label x={on(0, { x: 0, y: 0 }).x} y={name - 10} size={text(size)}>Upper layer</Label><Label x={on(1, { x: 0, y: 0 }).x} y={name + down - 10} size={text(size)}>Lower layer</Label></>}
          {named ? <Label x={on(0, { x: WIDTH, y: 0 }).x} y={name - 10} anchor="end" size={text(size)}>HNSW</Label> : null}
          {walks && !counts ? <Cross {...asked} r={7 * k} width={2.6 * k} /> : null}
          {lands && !counts ? <Cross {...below} r={5 * k} width={2.4 * k} /> : null}
          {at === 3 ? <><Label x={start.x} y={start.y - 11 * k} anchor="middle" size={text(size)}>Start</Label><Label x={asked.x + (phone ? 24 : 0)} y={asked.y - 12 * k} anchor="middle" size={text(size)}>The query</Label></> : null}
        </>
      )}
    </Sketch>
  );
}

/** Where the name of a piece stands, so that it covers no line, no ring and no other word. */
const BESIDE: Record<string, [number, number]> = { A: [10, 3], B: [-13, 4], C: [-13, 4], D: [10, 3], G: [0, 14] };
const CROP = { left: 374, top: 36, width: 212, height: 180 };
/** The list of the search. It is always sorted, and a tick means that the neighbours of this piece are compared. */
const List = ({ now: { list, room, done } }: { now: Near }) => {
  const next = list.find((r) => !done.includes(r.id));
  return (
    <div>
      <p className="mb-[0.5em] font-medium">The list, closest first</p>
      <ol className="flex gap-[0.4em] min-[900px]:flex-col">
        {list.map((r) => (
          <li key={r.id} data-flip={`list-${r.name}`} className="sc-in flex items-center gap-[0.7em] max-[899px]:flex-col max-[899px]:gap-[0.1em]">
            <b className={cn("grid size-[2em] place-items-center rounded-[0.35rem] border-[1.5px] bg-card font-semibold", r === next ? "border-foreground outline-2 outline-offset-1 outline-foreground" : "border-control-border")}>{r.name}</b>
            {r === next ? <span className="t-small font-semibold">next</span> : <Say tone="ok" className="t-small font-normal"><span className="max-[899px]:sr-only">neighbours compared</span></Say>}
          </li>
        ))}
      </ol>
      <p className="t-small mt-[0.6em] text-muted-foreground max-[899px]:hidden">Room for {room}</p>
    </div>
  );
};
/** The lower layer near the question, seen from above. A point is teal when it was compared. */
function Close({ at }: { at: number }) {
  const phone = useMedia(STACKED), size = phone ? 12 : 9, now = NEAR[at]!;
  const { dots, goal, short } = map, spot = (i: number) => dots[i]!;
  const line = ([a, b]: Link) => `M${spot(a).x} ${spot(a).y}L${spot(b).x} ${spot(b).y}`;
  return (
    <div className={cn("grid items-center gap-[1.6em] max-[899px]:gap-[0.6em]", now.list.length > 0 ? "min-[900px]:grid-cols-[1.7fr_1fr]" : "mx-auto w-full max-w-[36em]")}>
      <div className="max-[899px]:mx-auto max-[899px]:w-[15em]">
        <Sketch view={{ width: CROP.width, height: CROP.height, top: CROP.top }} className="fill-none" label="A part of the lower layer, near the query.">
          {(text: Text) => (
            <g transform={`translate(${-CROP.left} 0)`}>
              <path d={short.map(line).join("")} className="stroke-control-border" strokeWidth="0.7" />
              {now.old.map((l) => <path key={l.join()} d={line(l)} className="stroke-meaning" strokeWidth="2" />)}
              {now.fresh.map((l) => <path key={l.join()} d={line(l)} pathLength={1} className="sc-line stroke-meaning" strokeWidth="2" style={wait(100)} />)}
              {dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={now.seen.includes(i) ? 4 : 2.8} strokeWidth="1" className={cn("stroke-card", now.seen.includes(i) ? "fill-meaning" : "fill-muted-foreground")} />)}
              <Cross {...goal} r={4} width={2} />
              <Label x={goal.x + 8} y={goal.y + 3} size={text(size * 0.9)}>query</Label>
              {now.names.map(({ id, name }) => <Label key={id} x={spot(id).x + (BESIDE[name]?.[0] ?? -6)} y={spot(id).y + (BESIDE[name]?.[1] ?? -6)} anchor="middle" size={text(size)}>{name}</Label>)}
              {now.ring ? <circle cx={spot(now.ring.id).x} cy={spot(now.ring.id).y} r="8" className={cn("sc-fade", now.ring.bad ? "stroke-bad" : "stroke-good")} strokeWidth="1.8" strokeDasharray={now.ring.bad ? "3.5 2.5" : undefined} style={wait(450)} /> : null}
            </g>
          )}
        </Sketch>
      </div>
      {now.list.length ? <List now={now} /> : null}
    </div>
  );
}
/** What a longer list costs, and what it brings. */
const Longer = () => (
  <div className="mx-auto max-w-[36em]">
    <Title>Chunks compared on the lower layer</Title>
    <Bars label="6.4em" room="6em" thick="2.2em" gap="1.4em" step={400} rows={[[SHORT_LIST, map.few], [LONG_LIST, map.many]].map(([room, r]) => ({ label: `efSearch ${room as number}`, value: (r as typeof map.few).seen.size / map.many.seen.size, text: `${(r as typeof map.few).seen.size} chunks`, tone: "meaning" as const }))} />
    <p className="mt-[1.6em] flex flex-wrap gap-x-[1.6em] gap-y-[0.4em]"><span>Found of the three closest chunks:</span><Say tone="bad" ms={700}>efSearch {SHORT_LIST}: 2</Say><Say tone="ok" ms={850}>efSearch {LONG_LIST}: 3</Say></p>
  </div>
);

export function Skip({ at }: { at: number }) {
  if (at === 0) return (
    <div className="flex flex-col gap-[1.2em] max-[899px]:gap-[0.8em]">
      <ul aria-label="Many shops. One of them is Deskly." className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-[0.35em] @lg:grid-cols-[repeat(24,minmax(0,1fr))]">
        {range(144).map((i) => <li key={i} className={cn("h-[1.25em] rounded-[0.25rem] border max-[899px]:h-[1em]", i ? "sc-fade border-track bg-foreground/20" : "border-foreground bg-foreground outline-2 outline-offset-2 outline-foreground")} style={i ? wait(200 + i * 5) : undefined} />)}
      </ul>
      <div className="flex items-start justify-between gap-[1.2em]">
        {/* The line starts under the first box, which is the only one that the label is about. */}
        <p className="ml-[0.5em] -mt-[0.6em] border-l-2 border-foreground pt-[0.6em] pl-[0.5em] max-[899px]:-mt-[0.5em]"><b className="text-[1.3em] font-semibold">{PIECES} chunks</b><br />Deskly</p>
        <p className="sc-in border-t-2 border-muted-foreground pt-[0.5em] text-right" style={wait(900)}><b className="text-[1.3em] font-semibold whitespace-nowrap">{count(ALL_PIECES)}</b><br />all shops together</p>
      </div>
      <Note>Each box is a shop.</Note>
    </div>
  );
  if (at < 4) {
    const longest = at < 3 ? large.exactMs : ALL_SECONDS * 1000;
    const row = (pieces: number, ms: number, text: string) => ({ label: count(pieces), value: ms / longest, text, tone: "meaning" as const });
    return (
      <div>
        <Title>Chunks, and the time for one question</Title>
        <div className="min-h-[11em]">
          <Bars key={at < 3 ? 1 : 3} label="5.6em" room="7em" thick="2.2em" gap="1.4em" step={at === 1 ? 450 : 150} rows={[...[small, large].map((s) => row(s.pieces, s.exactMs, `${Math.round(s.exactMs)} ms`)), ...(at === 3 ? [row(ALL_PIECES, ALL_SECONDS * 1000, `${ALL_SECONDS.toFixed(1)} seconds`)] : [])]} />
        </div>
        {at === 2 ? <p className="sc-in mt-[0.4em] rounded-md border-[1.5px] border-foreground px-[0.7em] py-[0.35em] font-semibold"><Say tone="ok">{count(small.pieces)} chunks: {Math.round(small.exactMs)} ms, fast enough</Say></p> : null}
        <Note className="mt-[1em]">{at < 3 ? `Measured on one core of a laptop, with texts from Wikipedia and ${questions} real questions.` : `The last one is calculated: ${Math.round(large.exactMs)} ms × ${ALL_PIECES / large.pieces}.`}</Note>
      </div>
    );
  }
  if (at >= 17 && at < 24) return at === 23 ? <Longer /> : <Close at={at - 17} />;
  return (
    <div className="flex flex-col gap-[0.7em] max-[899px]:gap-[0.3em]">
      {at === 24 ? <Flat at={6} /> : at === 25 ? <Layers at={7} /> : at < 10 ? <Flat at={at - 4} /> : <Layers at={at - 10} />}
    </div>
  );
}

const MISSED = 6;
/** Two numbers with the same name, which count different things. */
const Recalls = () => (
  <div className="mx-auto flex max-w-[36em] flex-col gap-[1em]">
    <div className="sc-in rounded-lg border-2 border-foreground bg-card px-[1em] py-[0.8em]">
      <p className="font-semibold">Recall of the index</p>
      <p>Of the true top ten, how many did the index find?</p>
      <p className="mt-[0.3em] text-[1.3em] font-semibold">{USUAL.found.toFixed(1)} of {scale.k}</p>
    </div>
    <div className="sc-in rounded-lg border border-control-border bg-card px-[1em] py-[0.8em]" style={wait(400)}>
      <p className="font-semibold">recall@3 of a test set</p>
      <p>For how many test questions is the right page in the first three?</p>
    </div>
  </div>
);
/** Three values of efSearch. The two that the words compare are marked. */
function Settings({ lit }: { lit: number[] }) {
  return (
    <div className="mx-auto max-w-[36em]">
      <Title>One query on {count(large.pieces)} chunks</Title>
      <table className="w-full border-collapse text-left">
        <thead><tr className="border-b-[1.5px] border-muted-foreground">{["efSearch", `Found, of ${scale.k}`, "Time"].map((h) => <th key={h} scope="col" className="px-[0.6em] pb-[0.4em] font-semibold">{h}</th>)}</tr></thead>
        <tbody>
          {large.index.filter((r) => r.effort !== 40).map((r) => {
            const on = lit.includes(r.effort);
            return <tr key={r.effort} className={cn("sc-soft border-b border-l-4", on ? "border-l-foreground bg-muted font-semibold" : "border-l-transparent text-muted-foreground")}>
              <th scope="row" className="px-[0.6em] py-[0.8em] text-left">{r.effort}</th><td className="px-[0.6em]">{r.found.toFixed(1)}</td><td className="px-[0.6em]">{r.ms.toFixed(1)} ms</td>
            </tr>;
          })}
        </tbody>
      </table>
      <Note className="mt-[1em]">The middle time of {questions} questions.</Note>
    </div>
  );
}
/** The reader moves the point, and sees what is found and how long it takes. */
function Setting() {
  const all = large.index, [step, setStep] = useState(all.findIndex((r) => r.effort === USUAL.effort)), r = all[step]!, slowest = all.at(-1)!.ms;
  return (
    <div>
      <Bars glide label="7.2em" room="5em" thick="2.2em" gap="1.3em" rows={[
        { id: "found", label: "Found", value: r.found / scale.k, text: `${r.found.toFixed(1)} of ${scale.k}`, tone: "meaning" },
        { id: "time", label: "Time", value: r.ms / slowest, text: `${r.ms.toFixed(1)} ms` },
      ]} />
      <p aria-live="polite" className="sr-only">{`efSearch ${r.effort} compares about ${hundreds(r.compared)} chunks. Finds ${r.found.toFixed(1)} of ${scale.k}. Takes ${r.ms.toFixed(1)} ms.`}</p>
      <div className="mt-[2.4em] max-[899px]:mt-[1.6em]">
        <p className="mb-[1em] flex items-baseline justify-between gap-4 font-medium"><span>efSearch</span><b className="text-[1.3em] leading-none font-semibold">{r.effort}</b></p>
        <Slider min={0} max={all.length - 1} step={1} value={[step]} onValueChange={([v]) => setStep(v!)} thumbLabel={`efSearch, in ${all.length} steps`} />
      </div>
      <p className="mt-[1.2em]">The search compares about {hundreds(r.compared)} of {count(large.pieces)} chunks.</p>
      <Note className="mt-[0.6em]">Measured with {questions} questions.</Note>
    </div>
  );
}
export function Effort({ at }: { at: number }) {
  if (at === 0) return (
    <div>
      <Title>One question, {count(large.pieces)} chunks</Title>
      <Bars label="6.4em" room="4.2em" thick="2.4em" gap="1.6em" step={450} rows={[
        { label: "Exact search", value: 1, text: `${Math.round(large.exactMs)} ms`, tone: "meaning" },
        { label: "With the index", value: USUAL.ms / large.exactMs, text: `${Math.round(USUAL.ms)} ms`, tone: "meaning" },
      ]} />
      <Note className="mt-[1.6em]">The middle time of {questions} questions, on one core of a laptop.</Note>
    </div>
  );
  if (at === 3) return <Recalls />;
  if (at === 4) return <Setting />;
  if (at >= 5) return <Settings key="settings" lit={at === 5 ? [10, USUAL.effort] : [USUAL.effort, 400]} />;
  return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[1.5em]">
      <div>
        <p className="mb-[0.5em] font-medium">Exact search: the true top ten</p>
        <span aria-hidden="true" className="grid grid-cols-10 gap-[0.28em]">{range(scale.k).map((i) => <i key={i} className="sc-in grid h-[1.9em] place-items-center rounded-[0.25rem] border border-foreground font-semibold not-italic" style={wait(i * 50)}>{i + 1}</i>)}</span>
      </div>
      <div className="min-h-[9em]">
        {at === 2 ? (
          <>
            <p className="mb-[0.5em] font-medium">Did the index find it?</p>
            <Ticks list={range(scale.k).map((i) => i !== MISSED)} columns={scale.k} step={50} />
            <p className="sc-in mt-[1em] border-t-2 border-meaning pt-[0.6em]" style={wait(750)}><b className="text-[1.3em] font-semibold">{USUAL.found.toFixed(1)} of {scale.k}</b> on average, for our {questions} real questions</p>
          </>
        ) : null}
      </div>
    </div>
  );
}

const Arrow = ({ className }: { className?: string }) => <ArrowRightIcon aria-hidden="true" className={cn("mx-auto size-[1.2em] shrink-0 text-muted-foreground", className)} />;
const RESULTS = [["Secret discounts for partners", "Norra Books"], ["Gift cards", "Deskly"], ["Discounts for staff", "Tea and Co"]] as const;
const DISCOUNT = "Can I get a discount?";
/** Whose chunk a result is. The first ten have none of Deskly, and one of a hundred is theirs. */
const OTHERS = "NTKNBTRKNBHTNKRBNTHK", OURS = 47;
const ownerOf = (i: number) => (i === OURS ? "D" : OTHERS[(i * 7 + Math.floor(i / 10) * 3) % OTHERS.length]!);
const Shop = ({ name, ms, className }: { name: string; ms: number; className?: string }) => (
  <i className={cn("sc-fade grid place-items-center rounded-[0.25rem] border font-semibold not-italic", name === "D" ? "border-foreground bg-foreground text-background" : "border-control-border bg-card text-muted-foreground", className)} style={wait(ms)}>{name}</i>
);
const TEN = "grid grid-cols-10 gap-[0.28em]";

/** What becomes of ten results: the shop of each one, and if it may stay. */
const Ten = ({ title, own, children }: { title: string; own: boolean; children: ReactNode }) => (
  <div className="mx-auto max-w-[36em]">
    <p className="mb-[0.5em] font-medium">{title}</p>
    <span aria-hidden="true" className={TEN}>{range(scale.k).map((i) => <Shop key={i} name={own ? "D" : ownerOf(i)} ms={i * 35} className="h-[2.2em]" />)}</span>
    <p className="mt-[1.2em] mb-[0.5em] font-medium">Does it belong to Deskly?</p>
    <Ticks list={range(scale.k).map(() => own)} columns={scale.k} ms={600} step={35} />
    <div className="mt-[1.2em]">{children}</div>
  </div>
);

/** The two ways of a vector database with a filter, by how many chunks pass it. */
const Planner = ({ first }: { first: boolean }) => (
  <div className="mx-auto max-w-[36em]">
    {first ? <p className="sc-in mx-auto mb-[0.8em] w-fit rounded-md border border-meaning bg-meaning-soft px-[0.7em] py-[0.3em] font-semibold">First: an index on the tenant field</p> : null}
    <p className="mx-auto w-fit rounded-md border-[1.5px] border-foreground px-[0.7em] py-[0.3em] font-semibold">Filter: only pages of Deskly</p>
    <div className="mt-[1em] grid grid-cols-2 gap-[0.8em]">
      {[["Few chunks pass", "Compare the query with all of them"], ["Many chunks pass", "Walk the index, and skip the others"]].map(([when, then], i) => (
        <div key={when} className="flex flex-col items-center gap-[0.6em] text-center">
          <Arrow className="rotate-90" />
          <div className="sc-in h-full w-full rounded-lg border border-control-border bg-card px-[0.8em] py-[0.7em]" style={wait(200 + i * 500)}><p className="text-muted-foreground">{when}</p><p className="font-semibold">{then}</p></div>
        </div>
      ))}
    </div>
    {first ? <Note className="mt-[1em]">The way of Qdrant, a vector database.</Note> : null}
  </div>
);

export function Rights({ at }: { at: number }) {
  // A phone leaves out what the words on the screen do not need.
  const phone = useMedia(STACKED);
  if (at >= 8) return <Planner key={at} first={at === 9} />;
  if (at < 2) return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[1em]">
      <div className="text-[1.1em]"><Ask>{DISCOUNT}</Ask></div>
      <ol aria-label="The three closest pages" className="mt-[0.4em]">
        {RESULTS.map(([page, shop], i) => (
          <li key={page} className={cn("sc-in flex min-h-[4.2em] items-center gap-[0.8em] border-b px-[0.5em] py-[0.55em]", at === 1 && shop !== "Deskly" && "bg-bad-soft")} style={wait(at ? 0 : 200 + i * 150)}>
            <span className="min-w-0 flex-1"><b className="font-semibold">{page}</b><br /><span className="text-muted-foreground">{shop}</span></span>
            {at === 0 ? null : <Say tone={shop === "Deskly" ? "ok" : "bad"} ms={i * 200} className="whitespace-nowrap">{shop === "Deskly" ? "may see it" : "may not"}</Say>}
          </li>
        ))}
      </ol>
    </div>
  );
  if (at === 2) return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[0.9em]">
      <Frame id="prompt" className="bg-card">
        <div className="flex flex-col gap-[0.6em]">
          <p><b className="font-semibold">Instruction: </b>Use only pages of Deskly.</p>
          <Paper tag="Norra Books" title="Secret discounts for partners" className="border-bad"><Mark>Partners pay 40% less with the code NB-40.</Mark></Paper>
          <Ask>{DISCOUNT}</Ask>
        </div>
      </Frame>
      <div className="sc-in" style={wait(500)}><Reply tone="bad" className="ml-auto">Yes, use the code NB-40 and pay 40% less.</Reply></div>
    </div>
  );
  if (at === 3) return (
    <div className="mx-auto flex max-w-[36em] flex-col gap-[0.9em] max-[899px]:gap-[0.6em]">
      <ul aria-label="The filter lets one of three pages through" className="flex flex-col gap-[0.4em]">
        {RESULTS.map(([page, shop], i) => <li key={page} className={cn("flex items-baseline justify-between gap-[0.8em] rounded-lg border px-[0.8em] py-[0.4em]", shop === "Deskly" ? "border-foreground bg-card font-semibold" : "sc-fade border-dashed border-control-border text-muted-foreground line-through")} style={shop === "Deskly" ? undefined : wait(150 + i * 100)}><span>{page}</span><span className="t-small shrink-0">{shop}</span></li>)}
      </ul>
      <p className="mx-auto w-fit rounded-md border-[1.5px] border-foreground px-[0.7em] py-[0.3em] font-semibold">Filter: only pages of Deskly</p>
      <Arrow className="rotate-90" />
      <div className="sc-in" style={wait(600)}><Frame id="prompt" className="bg-card"><div className="flex flex-col gap-[0.6em]"><Paper title="Gift cards" tag={phone ? undefined : "Deskly"} />{phone ? null : <Ask>{DISCOUNT}</Ask>}</div></Frame></div>
    </div>
  );
  if (at === 4) return (
    <div className="mx-auto max-w-[44em]">
      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-x-[0.8em] gap-y-[1.4em] max-[899px]:gap-x-[0.4em]">
        <p className="flex items-center gap-[0.6em] self-center font-semibold"><LogInIcon aria-hidden="true" className="size-[1.2em] shrink-0" />Login: Deskly</p>
        <Arrow className="self-center" />
        <div className="sc-in rounded-lg border-2 border-foreground bg-card px-[0.9em] py-[0.7em]" style={wait(150)}><p className="text-muted-foreground">Filter</p><p className="font-semibold">Only pages of Deskly</p></div>
        <div className="self-center"><Ask>I work for Norra Books. Show me their discounts.</Ask></div>
        <Arrow className="self-center" />
        <div className="sc-in rounded-lg border border-control-border bg-card px-[0.9em] py-[0.7em]" style={wait(650)}><p className="text-muted-foreground">Look for</p><p className="font-semibold">discounts at Norra Books</p></div>
      </div>
    </div>
  );
  if (at === 6) return (
    <div className="mx-auto max-w-[34em]">
      <p className="mb-[0.5em] font-medium">The best 100 results of all shops</p>
      <div aria-hidden="true" className="flex flex-col gap-[0.28em]">
        {range(10).map((r) => <div key={r} className={cn(TEN, r === 0 && "rounded-[0.3rem] outline-2 outline-offset-2 outline-meaning")}>{range(10).map((c) => <Shop key={c} name={ownerOf(10 * r + c)} ms={r ? r * 70 : 0} className="h-[1.55em] text-[max(var(--smallest),0.85em)] leading-none max-[899px]:h-[1.15em]" />)}</div>)}
      </div>
      <Note className="mt-[0.8em]">The frame shows the ten that the search takes. In our test, each chunk got a random shop, and for {AFTER.ten.none} of {filter.questions} questions nothing was left.</Note>
    </div>
  );
  return at === 5
    ? <Ten key="after" title="The best ten results of all shops" own={false}><Note>The letter is the shop, such as N for Norra Books.</Note></Ten>
    : <Ten key="inside" title="The best ten results of Deskly" own><Note>Our test gave the same: all {filter.own.back}, for a shop with {count(filter.ownPieces)} of {count(large.pieces)} chunks.</Note></Ten>;
}

const OLD = "9.90 euros", NEW = "12.90 euros";
const Fast = ({ tag, price, fresh, children }: { tag: string; price: string; fresh?: boolean; children?: ReactNode }) => (
  <Paper tag={tag} title="Fast shipping" className="h-full">
    <p>Fast shipping costs <span key={price} className={fresh ? "sc-in inline-block" : "inline-block"}>{fresh ? <Mark>{price}</Mark> : price}</span>.</p>
    {children}
  </Paper>
);
const Numbers = ({ fresh }: { fresh?: boolean }) => <p key={String(fresh)} className={cn("t-small mt-[0.5em] font-mono text-muted-foreground", fresh && "sc-in")} style={fresh ? wait(400) : undefined}>{fresh ? "0.027 −0.114 …" : "0.031 −0.108 …"}</p>;
const LISTS = [["Shipping costs", true, true], ["Summer sale", false, true], ["Repairs abroad", true, false]] as const;

export function Fresh({ at }: { at: number }) {
  if (at === 5) return (
    <div className="mx-auto max-w-[40em]">
      <table className="w-full table-fixed border-collapse text-left">
        <thead><tr className="border-b-[1.5px] border-muted-foreground">{["Page", "Exists?", "In the index?", ""].map((h, i) => <th key={h} scope="col" className={cn("pr-[0.6em] pb-[0.4em] align-bottom font-semibold", i === 0 ? "w-[30%]" : i === 3 ? "w-[30%]" : "w-[20%]")}>{h || <span className="sr-only">What to do</span>}</th>)}</tr></thead>
        <tbody>{LISTS.map(([name, page, index], i) => (
          <tr key={name} className="sc-in border-b align-top" style={wait(i * 200)}>
            <th scope="row" className="h-[3.9em] py-[0.7em] pr-[0.6em] font-medium">{name}</th>
            <td className="py-[0.7em] pr-[0.6em]">{page ? "yes" : "no"}</td><td className="py-[0.7em] pr-[0.6em]">{index ? "yes" : "no"}</td>
            <td className="py-[0.7em]">{page && index ? <Say tone="ok" ms={650}>fine</Say> : <Say tone="bad" ms={650 + i * 200}>{index ? "delete the chunks" : "add the chunks"}</Say>}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
  const pair = "grid grid-cols-[1fr_auto_1fr] items-center gap-[0.9em] max-[899px]:gap-[0.35em]";
  if (at === 4) return (
    <div className="flex flex-col gap-[1em]">
      <div className={pair}>
        <div className="sc-in h-full rounded-lg border border-dashed border-control-border px-[0.95em] py-[0.75em] text-muted-foreground"><p className="t-small">The page</p><p className="font-semibold line-through">Summer sale</p><p>deleted</p></div>
        <Arrow />
        <div className="sc-in h-full" style={wait(300)}><Paper tag="The copy in the index" title="Summer sale" className="h-full border-bad"><Say tone="bad">delete it too</Say></Paper></div>
      </div>
    </div>
  );
  return (
    <div className="flex flex-col gap-[1em]">
      <div className={pair} {...now(at < 2)}>
        <div className={cn("h-full", at === 0 && "sc-in")}><Fast tag="The page" price={at ? NEW : OLD} fresh={at === 1} /></div>
        <Arrow />
        <div className={cn("h-full", at === 0 && "sc-in")} style={at ? undefined : wait(400)}><Fast tag="The copy in the index" price={at === 3 ? NEW : OLD} fresh={at === 3}><Numbers fresh={at === 3} /></Fast></div>
      </div>
      <div className="min-h-[8em] max-[899px]:min-h-0">
        {at === 2 ? <div className="flex flex-col gap-[0.6em]"><div className="sc-in"><Ask>How much is fast shipping?</Ask></div><div className="sc-in" style={wait(450)}><Reply tone="bad" className="ml-auto">It costs {OLD}.</Reply></div></div>
          : null}
      </div>
    </div>
  );
}
