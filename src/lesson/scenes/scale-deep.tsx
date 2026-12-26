import { CheckIcon, HardDriveIcon, MapPinIcon, MemoryStickIcon, XIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { COMPARED, FOUND, HALF, LINK_BYTES, LINKS, LISTS, ONE, OWN, POINTS, SIZE, TRAP, WALK } from "./scale-deep.data";
import { Bars, Note, range, wait } from "./shapes";

const count = (n: number) => n.toLocaleString("en-US");
/** Gigabytes for a million pieces of so many bytes each. */
const GB = (bytes: number) => ((bytes * 1e6) / 1e9).toFixed(1);
/** As large as the window allows, with the words under it. */
const fit = "w-[min(100%,36em,calc((100dvh-22rem)*var(--shape)))] min-w-[min(100%,18rem)] max-[899px]:w-[min(100%,19rem)] max-[899px]:min-w-0 max-[899px]:[@media(max-height:700px)]:w-[15rem]";
const Sum = ({ children, ms = 0 }: { children: ReactNode; ms?: number }) => (
  <p className="sc-in text-center text-[1.6em] leading-snug font-semibold whitespace-nowrap max-[899px]:text-[1.15em]" style={wait(ms)}>{children}</p>
);

interface Name { x: number; y: number; text: ReactNode; side: "above" | "below" | "left" | "right"; ms?: number }
const SHIFT: Record<Name["side"], string> = { above: "-50% -100%", below: "-50% 0", left: "-100% -50%", right: "0 -50%" };
/** A drawing with its names as real text over it, so their size does not change with the drawing. */
function Plane({ box, say, names, children, className = fit }: { box: [number, number, number, number]; say: string; names: Name[]; children: ReactNode; className?: string }) {
  const [x, y, w, h] = box;
  return (
    <div className={cn("relative mx-auto [container-type:inline-size]", className)} style={{ aspectRatio: `${w} / ${h}`, "--shape": w / h } as CSSProperties}>
      <svg viewBox={box.join(" ")} role="img" aria-label={say} className="absolute inset-0 size-full overflow-visible">{children}</svg>
      <div className="absolute inset-0 text-[length:max(var(--smallest),min(1em,4.6cqw))] leading-[1.25]">
        {names.map((n, i) => (
          <span key={i} className="absolute whitespace-nowrap" style={{ left: `${(100 * (n.x - x)) / w}%`, top: `${(100 * (n.y - y)) / h}%`, translate: SHIFT[n.side] }}>
            <span className="sc-fade flex items-center gap-[0.3em] rounded-[0.25rem] bg-panel px-[0.2em] font-semibold" style={wait(n.ms ?? 0)}>{n.text}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** A list of error codes is a square and any other piece is a circle, so colour is not the only sign. */
const Piece = ({ i, strong }: { i: number; strong?: boolean }) => {
  const [x, y] = POINTS[i]!;
  return LISTS[i]
    ? <rect x={x - 1.5} y={y - 1.5} width={3} height={3} className={strong ? "fill-meaning" : "fill-muted-foreground"} />
    : <circle cx={x} cy={y} r={1.6} className="fill-muted-foreground" />;
};
const line = ([a, b]: [number, number]) => `M${POINTS[a]!.join(" ")}L${POINTS[b]!.join(" ")}`;
const STEP = 300;

/** The real pieces, seen as a flat map, with the walk on it. */
function Map58({ show }: { show: "links" | "start" | "walk" | "lists" | "trap" }) {
  const way = show === "trap" ? TRAP : WALK;
  const walks = show === "walk" || show === "trap", marked = walks || show === "start", listed = show === "lists" || show === "trap";
  const [sx, sy] = POINTS[way.path[0]!]!, [bx, by] = POINTS[way.best]!, end = way.path.at(-1)!, [ex, ey] = POINTS[end]!;
  const names: Name[] = [];
  // A name beside its point would cover other points, so it stands clear of them and a line leads to it.
  const out = show === "trap";
  if (marked) {
    names.push({ x: sx, y: out ? 52 : sy - 3, text: "Start", side: out ? "below" : "above" });
    names.push({ x: out ? bx : bx - 10, y: out ? 71 : 72, text: "Closest to the query", side: "below", ms: 200 });
  }
  if (walks) names.push({ x: out ? ex : ex + 16, y: out ? 15 : 72, text: <><XIcon aria-hidden="true" strokeWidth={3} className="size-[1em]" />Stops here</>, side: out ? "above" : "below", ms: (way.path.length - 1) * STEP + 200 });
  if (show === "lists") names.push({ x: 12, y: 16, text: "The lists of error codes", side: "above" });
  return (
    <div>
      <Plane box={[-8, -8, 116, 86]} names={names} className={show === "walk" ? "w-[min(100%,21em,calc((100dvh-30rem)*var(--shape)))] min-w-[min(100%,17rem)]" : undefined}
        say={show === "links" ? "A flat map of the chunks with their links." : listed ? "The lists of error codes are squares, close together." : "The map, with the start and the closest piece."}>
        <path d={LINKS.map(line).join("")} fill="none" strokeWidth={0.25} className="sc-fade stroke-control-border" />
        {listed ? <path d={LINKS.filter(([a, b]) => LISTS[a] && LISTS[b]).map(line).join("")} fill="none" strokeWidth={0.4} className="sc-fade stroke-meaning" /> : null}
        {show === "links" ? OWN.map((l, i) => <path key={i} d={line(l)} fill="none" pathLength={1} strokeWidth={0.9} className="sc-line stroke-foreground" style={wait(300 + i * 150)} />) : null}
        {POINTS.map((_, i) => <Piece key={i} i={i} strong={listed} />)}
        {show === "links" ? <circle cx={sx} cy={sy} r={3.2} fill="none" strokeWidth={0.7} className="sc-fade stroke-foreground" /> : null}
        {walks ? way.path.slice(1).map((b, i) => <path key={b} d={line([way.path[i]!, b])} fill="none" pathLength={1} strokeWidth={1.3} strokeLinecap="round" className="sc-line stroke-foreground" style={wait(i * STEP)} />) : null}
        {walks ? way.path.map((p, i) => <circle key={p} cx={POINTS[p]![0]} cy={POINTS[p]![1]} r={1.3} className="sc-fade fill-foreground" style={wait(i * STEP)} />) : null}
        {marked ? <path d={out ? `M${sx} ${sy + 2.6}V52M${bx - 0.6} ${by + 3.4}L${bx - 3} 71` : `M${bx - 1.5} ${by + 3.2}L${bx - 9} 72`} fill="none" strokeWidth={0.4} className="sc-fade stroke-foreground" /> : null}
        {walks ? <path d={out ? `M${ex} ${ey - 1.3}V15` : `M${ex} ${ey + 1.3}L${ex + 14} 72`} fill="none" strokeWidth={0.4} className="sc-fade stroke-foreground" style={wait((way.path.length - 1) * STEP)} /> : null}
        {marked ? <rect x={sx - 2.6} y={sy - 2.6} width={5.2} height={5.2} fill="none" strokeWidth={0.8} className="sc-fade stroke-foreground" /> : null}
        {marked ? <g className="sc-fade" style={wait(200)}><circle cx={bx} cy={by} r={3.4} fill="none" strokeWidth={0.9} className="stroke-meaning" /><circle cx={bx} cy={by} r={1.6} className="fill-meaning" /></g> : null}
      </Plane>
      <Note className="mt-[1.2em] text-center">
        {listed ? "Squares are lists of error codes." : "Real chunks."} Near points are roughly alike.
      </Note>
    </div>
  );
}

export function Walk({ at }: { at: number }) {
  return <Map58 key={at} show={at === 0 ? "links" : at === 1 ? "start" : "walk"} />;
}

/** New chunk, and three others around it. The places are made up to show the rule. */
function Rule() {
  const self = [42, 30], first = [60, 23], second = [74, 12], third = [6, 50];
  const to = (a: number[], b: number[]) => `M${a.join(" ")}L${b.join(" ")}`;
  const dot = (p: number[]) => <circle cx={p[0]} cy={p[1]} r={2} className="fill-foreground" />;
  const yes = <><CheckIcon aria-hidden="true" strokeWidth={3} className="size-[1em] text-good" />link</>;
  return (
    <Plane box={[0, 0, 100, 60]} say="A new chunk and three others. The first and the third get a link. The second is closer to the first than to the new chunk, and gets none. The third is the farthest from the new chunk."
      names={[
        { x: 42, y: 34, text: "New chunk", side: "below" },
        { x: 62, y: 26, text: <>1st, {yes}</>, side: "below", ms: 300 },
        { x: 11, y: 54, text: <>3rd, {yes}</>, side: "below", ms: 900 },
        { x: 74, y: 9, text: <><XIcon aria-hidden="true" strokeWidth={3} className="size-[1em] text-bad" />2nd, no link</>, side: "above", ms: 600 },
        { x: 69, y: 19, text: <span className="font-medium">closer to the 1st</span>, side: "right", ms: 700 },
      ]}>
      <path d={to(self, first)} pathLength={1} strokeWidth={1} className="sc-line stroke-foreground" style={wait(100)} />
      <path d={to(self, third)} pathLength={1} strokeWidth={1} className="sc-line stroke-foreground" style={wait(700)} />
      <path d={to(second, self)} fill="none" strokeWidth={0.6} strokeDasharray="1.6 1.4" className="sc-fade stroke-muted-foreground" style={wait(500)} />
      <path d={to(second, first)} strokeWidth={1.8} className="sc-fade stroke-meaning" style={wait(500)} />
      <rect x={self[0]! - 2.4} y={self[1]! - 2.4} width={4.8} height={4.8} className="fill-foreground" />
      {dot(first)}{dot(second)}{dot(third)}
    </Plane>
  );
}

const of = (n: number) => `${n} of 100`;
/** One box for each chunk, and the compared ones are marked. */
const Compared = ({ n, of: all }: { n: number; of: number }) => (
  <div className="mx-auto max-w-[30em]">
    <p className="mb-[0.7em] font-semibold">Compared in one walk, on average: {n} of {all} chunks</p>
    <div aria-hidden="true" className="grid grid-cols-10 gap-[0.3em]">
      {range(all).map((i) => <i key={i} className={cn("sc-fade h-[1.7em] rounded-[0.25rem] border", i < n ? "border-foreground bg-foreground" : "border-control-border")} style={wait(i * 12)} />)}
    </div>
    <Note className="mt-[1em]">One layer, not HNSW. efSearch 10, with better links.</Note>
  </div>
);
export function Repair({ at }: { at: number }) {
  if (at === 5) return <Compared n={COMPARED} of={POINTS.length} />;
  if (at < 2) return <Map58 key={at} show={at ? "trap" : "lists"} />;
  if (at === 3) return <Rule />;
  const rows = [
    { id: "one", label: "efSearch 1", value: FOUND.one / 100, text: of(FOUND.one), tone: "quiet" as const },
    { id: "listed", label: "efSearch 10", value: FOUND.listed / 100, text: of(FOUND.listed) },
    { id: "ruled", label: "efSearch 10, better links", value: FOUND.ruled / 100, text: of(FOUND.ruled), strong: true },
  ];
  return (
    <div className="mx-auto max-w-[34em] min-[900px]:text-[1.2em]">
      <p className="mb-[0.9em] font-semibold">Walks that found the closest chunk</p>
      {/* The third bar has its room from the start, so the first two stand still. */}
      <div className={at === 2 ? "[&_li:nth-child(3)]:invisible" : undefined}><Bars rows={rows} label="7.5em" room="6em" step={at === 2 ? 250 : 0} /></div>
      <Note className="mt-[1em]">One layer, 58 chunks, 38 questions, every start.</Note>
    </div>
  );
}

/** The numbers of one piece: one small cell for each. */
function Cells() {
  return (
    <div className="mx-auto max-w-[30em]">
      <p className="sc-fade mb-[0.5em] text-center font-medium">One chunk: {SIZE} numbers</p>
      <svg viewBox="0 0 32 24" role="img" aria-label={`${SIZE} small cells, one for each number.`} className="sc-in mx-auto block w-[min(100%,26em,calc((100dvh-24rem)*1.33))] min-w-[min(100%,14rem)] max-[899px]:w-[min(100%,15rem)] max-[899px]:[@media(max-height:700px)]:w-[11.5rem]">
        {range(SIZE).map((i) => <rect key={i} x={(i % 32) + 0.12} y={Math.floor(i / 32) + 0.12} width={0.76} height={0.76} className="fill-muted-foreground" />)}
      </svg>
      <div className="mt-[0.7em]"><Sum ms={300}>{SIZE} × 4 = {count(ONE)} bytes</Sum></div>
    </div>
  );
}

/** A million such rows as one block, and the links as a thin part next to it. */
function Block({ at }: { at: number }) {
  const linked = at >= 3, halved = at === 4, width = 92, thin = (width * LINK_BYTES) / ONE, shrink = halved ? HALF / ONE : 1;
  return (
    <div className="mx-auto max-w-[30em]">
      <p className="mb-[0.5em] text-center font-medium">A million chunks, one row each</p>
      <svg viewBox="0 0 100 46" role="img" aria-label={halved ? "The block of numbers is half as wide. The thin part for the links stays." : linked ? "A block of numbers, and a thin part for the links next to it." : "A block with many rows."}
        className="mx-auto block w-[min(100%,28em)] max-[899px]:w-[min(100%,17rem)] max-[899px]:[@media(max-height:700px)]:w-[13rem]">
        <rect x={0.5} y={0.5} width={width - 1} height={45} fill="none" strokeWidth={0.4} strokeDasharray="1.5 1.2" className={cn("sc-soft stroke-control-border", !halved && "opacity-0")} />
        <g className="sc-soft" style={{ transform: `scaleX(${shrink})`, ...wait(100) }}>
          <rect x={0} y={0} width={width} height={46} className="fill-muted-foreground" />
          {range(22).map((i) => <rect key={i} x={0} y={2 * i + 2} width={width} height={0.45} className="fill-panel" />)}
        </g>
        {linked ? <g className="sc-soft" style={{ transform: `translateX(${width * shrink + 1.2}px)`, ...wait(100) }}><rect className="sc-fade fill-meaning" x={0} y={0} width={thin} height={46} style={wait(at === 3 ? 200 : 0)} /></g> : null}
      </svg>
      <div className="mt-[0.7em] min-h-[4.4em] max-[899px]:min-h-[3.2em]">
        {at === 2 ? <><Sum ms={200}>{count(ONE)} × 1,000,000</Sum><Sum ms={450}>= {GB(ONE)} GB</Sum></> : null}
        {at === 3 ? <><Sum>numbers: {GB(ONE)} GB</Sum><Sum ms={300}><span className="text-meaning">links: 32 × 4 = {LINK_BYTES} bytes for each chunk</span></Sum></> : null}
        {at === 5 ? <><Sum>numbers and links: {GB(ONE + LINK_BYTES)} GB</Sum><p className="sc-in mt-[0.4em] rounded-md border-[1.5px] border-dashed border-control-border px-[0.7em] py-[0.3em] text-center" style={wait(300)}>A database adds more. Measure how much.</p></> : null}
        {halved ? <><Sum>{SIZE} × 2 = {count(HALF)} bytes</Sum><Sum ms={400}>numbers: {GB(HALF)} GB</Sum></> : null}
      </div>
    </div>
  );
}

const Store = ({ icon: Icon, name, note, className, children }: { icon: typeof HardDriveIcon; name: string; note: string; className?: string; children?: ReactNode }) => (
  <div className={cn("sc-in rounded-xl border-[1.5px] border-muted-foreground px-[1em] py-[0.7em]", className)}>
    <p className="flex items-center gap-[0.5em] font-semibold"><Icon aria-hidden="true" strokeWidth={1.8} className="size-[1.3em] shrink-0" />{name}</p>
    <p className="t-small text-muted-foreground">{note}</p>
    {children}
  </div>
);

export function Bytes({ at }: { at: number }) {
  if (at === 1) return <Cells />;
  if (at > 1) return <Block at={at} />;
  return (
    <div className="mx-auto flex max-w-[28em] flex-col gap-[1em] min-[900px]:text-[1.3em]">
      <Store icon={MemoryStickIcon} name="Memory (RAM)" note="Small, and read very quickly" className="w-[70%]">
        <p className="sc-in mt-[0.5em] rounded-lg border border-meaning bg-meaning-soft px-[0.8em] py-[0.35em] font-semibold" style={wait(350)}>The index</p>
      </Store>
      <Store icon={HardDriveIcon} name="Disk" note="Large, and much slower" className="min-h-[6em]" />
    </div>
  );
}

const ROAD = [{ name: "A", score: 0.1 }, { name: "B", score: 0.5 }, { name: "C", score: 0.3 }, { name: "D", score: 0.9 }];
/** The road of the example. Each column is as high as its score, and the walk stands on A. */
export function Road({ at }: { at: number }) {
  const scored = at >= 1, walking = at !== 1;
  return (
    <div className="mx-auto max-w-[26em] min-[900px]:text-[1.3em]">
      <ul aria-label="A road of four chunks, A to D, each linked to the next." className="grid h-[12em] grid-cols-4 items-end border-b-2 border-muted-foreground max-[899px]:h-[10em] max-[899px]:[@media(max-height:700px)]:h-[8em]">
        {ROAD.map((p, i) => (
          <li key={p.name} className="flex h-full flex-col justify-end px-[0.5em]">
            {walking && i === 0 ? <p className="sc-fade flex items-center justify-center gap-[0.2em] font-semibold"><MapPinIcon aria-hidden="true" strokeWidth={2} className="size-[1.2em] text-primary-ink" />Walk</p> : null}
            <span className={cn("text-center font-semibold", !scored && "invisible")}>{p.score}</span>
            <span className={cn("mt-[0.2em] block rounded-t-[3px]", walking && i === 0 ? "bg-foreground" : "bg-foreground/35", at === 1 && "sc-rise")} style={{ height: `${(scored ? p.score : 0.1) * 70}%`, ...wait(i * 150) }} />
          </li>
        ))}
      </ul>
      <ul aria-hidden="true" className="mt-[0.3em] grid grid-cols-4 text-center">
        {ROAD.map((p) => <li key={p.name} className="text-[1.2em] font-semibold">{p.name}</li>)}
      </ul>
      <p className="t-small grid min-h-[1.4em] grid-cols-4 text-center">{at === 2 ? <span className="sc-fade col-start-2 font-semibold">compare</span> : null}</p>
    </div>
  );
}
