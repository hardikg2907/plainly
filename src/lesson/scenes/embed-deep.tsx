import { CircleHelpIcon, CpuIcon, FilesIcon, type LucideIcon, MessageSquareIcon } from "lucide-react";
import { createElement, type CSSProperties, type ReactNode, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { ASKED, ASKED_NEXT, ASKED_NUMBERS, FOUND, LAMP, LENGTHS, PAGE_COUNT, ROWS, SAVED } from "./embed-deep.data";
import { arrowsPlot, type Arrow, cosine, dot, HOURS, type Label, learnPlot, length, list, LONG, PAGE, pairs, type Plot, type Point, pointAt, Q, score, SECONDS, SENTENCES, START, turned } from "./embed-deep.math";
import { Ask, Formula, Mark, Note, now, Paper, range, wait } from "./shapes";

const count = (n: number) => n.toLocaleString("en-US");
/** These pictures have few parts, so they are drawn larger beside the words. */
const WIDE = "min-[900px]:text-[1.3em]";
const DOWN = "mx-auto w-[1.5px] bg-muted-foreground";
const Down = ({ ms, className = "h-[1.6em]" }: { ms: number; className?: string }) => <div aria-hidden="true" className={cn(DOWN, "sc-fade", className)} style={wait(ms)} />;
const ModelBox = ({ name, children, className }: { name: string; children?: ReactNode; className?: string }) => (
  <p className={cn("mx-auto flex w-fit items-center gap-[0.5em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[1em] py-[0.55em] font-semibold", className)}>
    <CpuIcon aria-hidden="true" className="size-[1.3em]" strokeWidth={1.8} />{name}{children}
  </p>
);
const Numbers = ({ values }: { values: number[] }) => <>{values.map((n, i) => <span key={i}>{n.toFixed(3).replace("-", "−")}</span>)}<span>…</span></>;

/** Small pages without names, for "all of them". */
const AllPages = () => (
  <ul aria-hidden="true" className="grid grid-cols-10 gap-[0.2em]">
    {range(PAGE_COUNT).map((i) => (
      <li key={i} className="sc-drop h-[1.05em] rounded-[2px] border border-control-border bg-card px-[0.12em] pt-[0.22em]" style={wait(150 + i * 8)}>
        <span className="block h-px bg-muted-foreground" /><span className="mt-[0.18em] block h-px w-2/3 bg-muted-foreground" />
      </li>
    ))}
  </ul>
);

const RING = 40;
const POINTS = range(8).map((i): Point => pointAt(112.5 - 45 * i, RING));
/** Each point with each other one. The lines of the first point come first. */
function EveryPair() {
  return (
    <svg viewBox="-60 -52 120 104" role="img" aria-label="Eight points. A line joins each one with each other one." className={cn("mx-auto block w-[min(100%,22em)] max-[899px]:w-[min(100%,17.5rem)]", WIDE)}>
      {POINTS.map(([x, y], i) => POINTS.slice(i + 1).map(([x2, y2], j) => (
        <line key={`${i}-${j}`} pathLength={1} x1={x} y1={-y} x2={x2} y2={-y2} strokeWidth={i ? 0.35 : 0.9} className={cn("sc-line", i ? "stroke-muted-foreground" : "stroke-foreground")} style={wait(i * 60)} />
      )))}
      {POINTS.map(([x, y], i) => <circle key={i} cx={x} cy={-y} r={2.8} className="fill-foreground" />)}
      {["1st", "2nd", "3rd"].map((name, i) => {
        const [x, y] = pointAt(112.5 - 45 * i, RING + 10);
        return <text key={name} x={x} y={-y} dy="0.35em" textAnchor="middle" fontSize={6.2} className="fill-foreground font-semibold">{name}</text>;
      })}
    </svg>
  );
}

export function Together({ at }: { at: number }) {
  if (at === 2) return <EveryPair />;
  return (
    <div className={cn("mx-auto max-w-[30em]", WIDE)}>
      <div className="grid min-h-[8.5em] grid-cols-2 items-end gap-[1em]">
        <div className="flex h-full flex-col justify-end">
          <div key={at} className="sc-in"><Ask>{at ? ASKED_NEXT : ASKED}</Ask></div>
        </div>
        <div className="flex h-full flex-col justify-end">
          {at ? (
            <div><p className="sc-fade t-small mb-[0.4em] text-muted-foreground">All help pages</p><AllPages /></div>
          ) : <Paper tag="Help page" title={SAVED[0]!.name} />}
        </div>
      </div>
      <div key={at}>
        <div className="grid grid-cols-2 gap-[1em]"><Down ms={at ? 450 : 200} /><Down ms={at ? 450 : 200} /></div>
        <ModelBox name="Model" className="w-full justify-center" />
        <Down ms={at ? 500 : 400} />
        <p className="sc-in mx-auto w-fit rounded-lg border bg-card px-[1em] py-[0.45em] font-semibold" style={wait(at ? 540 : 500)}>{at ? "A score for each page" : "One score"}</p>
      </div>
    </div>
  );
}

const Time = ({ name, value, time, ms }: { name: string; value: number; time: string; ms: number }) => (
  <div>
    <p className="sc-fade mb-[0.4em] font-medium" style={wait(ms)}>{name}</p>
    <div className="flex items-center gap-[0.7em]">
      {/* The same scale for both bars. The short one is still 2 px wide, so it can be seen. */}
      <span aria-hidden="true" className="sc-bar block h-[2.2em] min-w-[2px] rounded-[2px] bg-foreground" style={{ width: `calc((100% - 7em) * ${value})`, ...wait(ms + 100) }} />
      <b className="sc-fade text-[1.25em] font-semibold whitespace-nowrap" style={wait(ms + 450)}>{time}</b>
    </div>
  </div>
);

const TOOLS = [
  { head: "Models that make vectors", items: [["embeddinggemma", "runs on your own machine"], ["OpenAI’s embedding models", "used through an API"]] },
  { head: "Places that store and search them", items: [["pgvector", "added to Postgres"], ["Qdrant", "a vector database"]] },
];
const Tools = () => (
  <div className={cn("mx-auto flex max-w-[28em] flex-col gap-[1.2em] max-[899px]:gap-[0.7em]", WIDE)}>
    {TOOLS.map((group, g) => (
      <div key={group.head} className="sc-in" style={wait(g * 250)}>
        <p className="t-small mb-[0.4em] text-muted-foreground">{group.head}</p>
        <ul className="flex flex-col gap-[0.35em]">
          {group.items.map(([name, is]) => (
            <li key={name} className="flex flex-wrap items-baseline justify-between gap-x-[0.8em] rounded-lg border bg-card px-[0.8em] py-[0.4em] max-[899px]:py-[0.25em]"><b className="font-semibold">{name}</b><span className="t-small text-muted-foreground">{is}</span></li>
          ))}
        </ul>
      </div>
    ))}
  </div>
);

export function Once({ at }: { at: number }) {
  if (at === 3) return <Tools />;
  if (at < 2) return (
    <div className={cn("mx-auto max-w-[34em]", WIDE)}>
      <Time name={`All ${count(pairs(SENTENCES))} pairs, read together`} value={1} time={`${HOURS} hours`} ms={0} />
      {/* Its room is there from the start, so the long bar stands still. */}
      <div className="mt-[1.8em] min-h-[4.2em]">
        {at ? <Time name={`${count(SENTENCES)} sentences, each read once`} value={SECONDS / (HOURS * 3600)} time={`${SECONDS} seconds`} ms={0} /> : null}
      </div>
      <Note className="mt-[1.4em]">Sentence-BERT, 2019</Note>
    </div>
  );
  return (
    <div className={cn("mx-auto max-w-[30em]", WIDE)}>
      <p className="t-small mb-[0.4em] text-muted-foreground max-[899px]:[@media(max-height:700px)]:mb-[0.15em]">Saved vectors of the pages</p>
      <ul className="flex flex-col gap-[0.35em] max-[899px]:[@media(max-height:700px)]:gap-[0.2em]">
        {SAVED.map((p, i) => (
          <li key={p.name} className="sc-in flex flex-wrap items-baseline justify-between gap-x-[0.8em] rounded-lg border bg-card px-[0.8em] py-[0.35em] max-[899px]:[@media(max-height:700px)]:py-[0.15em]" style={wait(i * 60)}>
            <span className="font-semibold">{p.name}</span>
            <span className="t-small flex gap-[0.6em] font-mono"><Numbers values={p.numbers} /></span>
          </li>
        ))}
      </ul>
      <div className="mt-[1.3em] max-[899px]:mt-[0.65em] max-[899px]:[@media(max-height:700px)]:mt-[0.3em]">
        <div className="sc-in mx-auto w-fit" style={wait(200)}><Ask>{ASKED}</Ask></div>
        <Down ms={300} className="h-[1.3em] max-[899px]:[@media(max-height:700px)]:h-[0.45em]" />
        <div className="sc-fade" style={wait(350)}><ModelBox name="Embedding model" className="max-[899px]:[@media(max-height:700px)]:py-[0.3em]" /></div>
        <Down ms={450} className="h-[1.3em] max-[899px]:[@media(max-height:700px)]:h-[0.45em]" />
        <p className="sc-in mx-auto flex w-fit gap-[0.6em] rounded-lg border bg-card px-[0.8em] py-[0.35em] font-mono text-[max(var(--smallest),0.9em)]" style={wait(500)}><Numbers values={ASKED_NUMBERS} /></p>
      </div>
      <Note className="mt-[0.9em] text-center max-[899px]:mt-[0.5em] max-[899px]:[@media(max-height:700px)]:mt-[0.2em]" ms={500}>From the model embeddinggemma.</Note>
    </div>
  );
}

const TONE = {
  question: { stroke: "stroke-meaning", fill: "fill-meaning", text: "text-meaning" },
  page: { stroke: "stroke-foreground", fill: "fill-foreground", text: "text-foreground" },
  quiet: { stroke: "stroke-muted-foreground", fill: "fill-muted-foreground", text: "text-muted-foreground" },
};
const HEAD = 0.55, SQUARE = 1.6;
/** The y of the grid goes up, and the y of the screen goes down. */
const xy = ([x, y]: Point) => `${x},${-y}`;

const ArrowLine = ({ a, still, ms }: { a: Arrow; still?: boolean; ms: number }) => (
  <g className={cn(!still && "sc-soft", a.faded && "opacity-25")} style={{ transform: `rotate(${-a.angle}deg)`, ...wait(ms) }}>
    {a.dashed
      ? <line x1={0} y1={0} x2={a.far - HEAD / 2} y2={0} strokeWidth={0.09} strokeDasharray="0.42 0.22" className={cn("sc-bar", TONE[a.tone].stroke)} />
      : <line x1={0} y1={0} x2={a.far - HEAD / 2} y2={0} pathLength={1} strokeWidth={0.11} className={cn("sc-line", TONE[a.tone].stroke)} />}
    <g className={still ? undefined : "sc-soft"} style={{ transform: `translateX(${a.far}px)` }}>
      <polygon points={`0,0 ${-HEAD},${HEAD / 2} ${-HEAD},${-HEAD / 2}`} className={cn("sc-fade", TONE[a.tone].fill)} style={wait(ms + 450)} />
    </g>
  </g>
);

const SHIFT: Record<Label["side"], string> = { right: "0 -50%", left: "-100% -50%", above: "-50% -100%", below: "-50% 0", on: "-50% -50%" };

/** A name comes in after its arrow. One that travels here from the list can be read on the way. */
function Fades({ travels, className, style, children }: { travels?: boolean; className: string; style: CSSProperties; children: ReactNode }) {
  const [fades] = useState(!travels);
  return <span className={cn(fades && "sc-fade", className)} style={style}>{children}</span>;
}

/** A grid with arrows from its corner. The names are real text over the drawing, so their size does not change with the grid. */
function Grid({ plot, still, travels, ms = 0, say, width, children }: { plot: Plot; still?: boolean; travels?: boolean; ms?: number; say: string; width: string; children?: ReactNode }) {
  const [x0, x1] = plot.view.x, [y0, y1] = plot.view.y, wide = x1 - x0, high = y1 - y0;
  return (
    <div className={cn("relative mx-auto [container-type:inline-size]", width)} style={{ aspectRatio: `${wide} / ${high}`, "--shape": wide / high } as CSSProperties}>
      {children ?? (
        <>
          <svg viewBox={`${x0} ${-y1} ${wide} ${high}`} role="img" aria-label={say} className="absolute inset-0 size-full overflow-visible">
            <g className="sc-fade">
              {range(Math.floor(x1) - Math.ceil(x0) + 1).map((i) => { const x = Math.ceil(x0) + i; return <line key={`x${x}`} x1={x} x2={x} y1={-y1} y2={-y0} vectorEffect="non-scaling-stroke" strokeWidth={x ? 1 : 1.5} className={x ? "stroke-border" : "stroke-control-border"} />; })}
              {range(Math.floor(y1) - Math.ceil(y0) + 1).map((i) => { const y = Math.ceil(y0) + i; return <line key={`y${y}`} x1={x0} x2={x1} y1={-y} y2={-y} vectorEffect="non-scaling-stroke" strokeWidth={y ? 1 : 1.5} className={y ? "stroke-border" : "stroke-control-border"} />; })}
            </g>
            {plot.legs.map(([a, b]) => <line key={`${a} ${b}`} x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} vectorEffect="non-scaling-stroke" strokeWidth={2} strokeDasharray="5 4" className="sc-fade stroke-meaning" />)}
            {plot.arcs.map((a) => <path key={still ? a.radius : `${a.radius} ${a.to}`} d={`M ${xy(pointAt(a.from, a.radius))} A ${a.radius} ${a.radius} 0 0 ${a.to > a.from ? 0 : 1} ${xy(pointAt(a.to, a.radius))}`} fill="none" vectorEffect="non-scaling-stroke" strokeWidth={1.5} className="sc-fade stroke-muted-foreground" style={wait(still ? 0 : 550)} />)}
            {plot.square === undefined ? null : <path d={`M ${xy(pointAt(plot.square, SQUARE))} L ${xy(pointAt(plot.square + 45, SQUARE * Math.SQRT2))} L ${xy(pointAt(plot.square + 90, SQUARE))}`} fill="none" vectorEffect="non-scaling-stroke" strokeWidth={1.5} className="stroke-foreground" />}
            {plot.arrows.map((a) => <ArrowLine key={a.id} a={a} still={still} ms={ms} />)}
            <circle r={0.22} className="fill-foreground" />
          </svg>
          <div className="absolute inset-0 text-[length:max(var(--smallest),min(1em,4.6cqw))] leading-[1.25]">
            {plot.labels.map((l) => {
              const Icon: LucideIcon | undefined = l.named ? (l.tone === "question" ? MessageSquareIcon : FilesIcon) : undefined;
              return (
                <span key={l.id} data-flip={l.id} data-wait={ms} className={cn("absolute whitespace-nowrap", l.tone && TONE[l.tone].text)} style={{ left: `${(100 * (l.x - x0)) / wide}%`, top: `${(100 * (y1 - l.y)) / high}%`, translate: SHIFT[l.side] }}>
                  <Fades key={l.chip ? l.lines[0] : "name"} travels={travels} className={cn("flex items-start gap-[0.3em] rounded-[0.25rem]", l.chip ? "border border-control-border bg-card px-[0.4em] text-foreground" : "bg-panel")} style={wait(l.chip ? 550 : ms + 250)}>
                    {Icon ? <Icon aria-hidden="true" strokeWidth={2} className="mt-[0.12em] size-[1em] shrink-0" /> : null}
                    <span><b className="font-semibold">{l.lines[0]}</b>{l.lines.slice(1).map((t) => <span key={t} className={cn("block", l.named ? "font-medium" : "font-semibold")}>{t}</span>)}</span>
                  </Fades>
                </span>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

const Who = ({ page, children }: { page?: boolean; children: ReactNode }) => {
  const Icon = page ? FilesIcon : MessageSquareIcon;
  return <span className={cn("flex items-center gap-[0.4em] font-semibold", page ? "text-foreground" : "text-meaning")}><Icon aria-hidden="true" strokeWidth={2} className="size-[1.05em] shrink-0" />{children}</span>;
};

/** The multiplication, one column for each place in the lists. */
function Sum({ named }: { named: boolean }) {
  return (
    <div className="mx-auto grid w-fit grid-cols-[auto_auto_auto_auto_auto] items-center gap-x-[0.9em] text-center text-[1.5em] leading-[1.35] max-[899px]:text-[1.05em] max-[899px]:[@media(max-height:700px)]:text-[0.95em] max-[899px]:[@media(max-height:700px)]:leading-[1.25]">
      <Who>Query</Who><b>{Q[0]}</b><span /><b>{Q[1]}</b><span />
      <Who page>Page</Who><b>× {PAGE[0]}</b><span /><b>× {PAGE[1]}</b><span />
      <span />
      <b className="sc-in w-full border-t-[1.5px] border-muted-foreground text-center" style={wait(150)}>{Q[0] * PAGE[0]}</b>
      <span className="sc-fade" style={wait(400)}>+</span>
      <b className="sc-in w-full border-t-[1.5px] border-muted-foreground text-center" style={wait(300)}>{Q[1] * PAGE[1]}</b>
      <b className="sc-in text-left whitespace-nowrap" style={wait(500)}>= {dot(Q, PAGE)}</b>
      <span className="col-span-4" />
      {/* Its room is there before the name comes, so the sum stands still. */}
      <span className={cn("t-small text-right font-semibold whitespace-nowrap", named ? "sc-fade" : "invisible")}>dot product</span>
    </div>
  );
}

const Lines = ({ rows }: { rows: { key: string; who: ReactNode; is: ReactNode }[] }) => (
  <ul className="mx-auto grid w-fit grid-cols-[auto_auto] items-baseline gap-x-[1.2em] gap-y-[0.5em] text-[1.45em] max-[899px]:text-[1em]">
    {rows.map((r, i) => (
      <li key={r.key} className="sc-in contents">
        <span className="sc-fade" style={wait(i * 350)}>{r.who}</span><span className="sc-fade whitespace-nowrap" style={wait(150 + i * 350)}>{r.is}</span>
      </li>
    ))}
  </ul>
);

/** React's types do not know the parts of a MathML table. */
const table = (tag: "mtable" | "mtr" | "mtd", props: object, ...children: ReactNode[]) => createElement(tag, props, ...children);
const cell = (child: ReactNode) => table("mtd", { className: "px-[0.3em] py-[0.1em] max-[899px]:[@media(max-height:700px)]:py-0" }, child);
const bars = (x: string) => <mrow><mo>‖</mo><mi>{x}</mi><mo>‖</mo></mrow>;

function Cosine() {
  const top = dot(Q, PAGE), a = length(Q), b = length(PAGE), result = score(cosine(Q, PAGE));
  return (
    <div>
      <Formula className="sc-in pb-[0.15em] max-[899px]:text-[1.15em] max-[899px]:[@media(max-height:700px)]:text-[1em]" say={`The formula: the dot product of q and p, divided by the length of q times the length of p. In the example: ${top} divided by ${a} times ${b}, which is ${result}.`}>
        {table("mtable", { displaystyle: "true" },
          table("mtr", {}, cell(<mtext>cosine</mtext>), cell(<mo>=</mo>), cell(<mfrac><mrow><mi>q</mi><mo>·</mo><mi>p</mi></mrow><mrow>{bars("q")}<mo>×</mo>{bars("p")}</mrow></mfrac>)),
          table("mtr", {}, cell(<mn>{result}</mn>), cell(<mo>=</mo>), cell(<mfrac><mn>{top}</mn><mrow><mn>{a}</mn><mo>×</mo><mn>{b}</mn></mrow></mfrac>)),
        )}
      </Formula>
      <div className="min-[900px]:text-[1.2em]"><Note className="mt-[0.2em] text-center max-[899px]:[@media(max-height:700px)]:mt-0">q is the query, p is the page, ‖ ‖ is a length.</Note></div>
    </div>
  );
}

function Turn({ turn, onTurn }: { turn: number; onTurn: (turn: number) => void }) {
  const is = score(cosine(Q, turned(turn)));
  return (
    <div className="sc-in mx-auto max-w-[24em] min-[900px]:text-[1.3em]">
      <p className="flex items-baseline justify-between gap-4 font-medium">
        <span>Score <b className="ml-[0.3em] text-[1.8em] leading-none font-semibold">{is}</b></span>
        <span className="text-muted-foreground">Angle {turn}°</span>
      </p>
      <Slider className="mt-[1em]" min={0} max={180} step={1} value={[turn]} onValueChange={([v]) => onTurn(v!)} thumbLabel="Angle between the two arrows, in degrees" />
      <p aria-live="polite" className="sr-only">Score {is}</p>
    </div>
  );
}

const root = (a: Point) => `√(${a[0]} × ${a[0]} + ${a[1]} × ${a[1]}) = √${dot(a, a)} = ${length(a)}`;
const over = (page: Point) => <>{dot(Q, page)} ÷ ({length(Q)} × {length(page)}) = <b className="font-semibold">{score(cosine(Q, page))}</b></>;

function under(at: number, turn: number, onTurn: (turn: number) => void) {
  if (at === 2 || at === 3) return <Sum key="sum" named={at === 3} />;
  if (at === 5) return <Lines key="dots" rows={[PAGE, LONG].map((p, i) => ({ key: list(p), who: <Who page>{i ? "Longer page" : "Page"} {list(p)}</Who>, is: <>dot product <b className="ml-[0.3em] text-[1.3em] font-semibold">{dot(Q, p)}</b></> }))} />;
  if (at === 6) return <Lines key="length" rows={[{ key: "q", who: <Who>Length</Who>, is: root(Q) }]} />;
  if (at === 7) return <Lines key="over" rows={[PAGE, LONG].map((p, i) => ({ key: list(p), who: <Who page>{i ? "Longer page" : "Page"}</Who>, is: over(p) }))} />;
  if (at === 8) return <Cosine key="formula" />;
  if (at === 9) return <Turn key="turn" turn={turn} onTurn={onTurn} />;
  return null;
}

const Given = ({ name, numbers, page }: { name: string; numbers: Point; page?: boolean }) => (
  <p data-flip={page ? "p" : "q"} className="sc-in flex w-[11em] items-center justify-between gap-[0.8em] rounded-lg border bg-card px-[1em] py-[0.6em] text-[1.2em] min-[900px]:text-[1.45em]" style={wait(page ? 150 : 0)}>
    <Who page={page}>{name}</Who><b className="font-semibold whitespace-nowrap">{list(numbers)}</b>
  </p>
);

/** The grid is as large as the window allows with the words and the sum under it. */
const ARROWS = "w-[min(100%,36em,calc((100dvh-25rem)*var(--shape)))] min-w-[min(100%,18rem)] max-[899px]:min-w-[min(100%,16.75rem)] max-[899px]:w-[min(100%,16.75rem)] max-[899px]:[@media(max-height:700px)]:min-w-0 max-[899px]:[@media(max-height:700px)]:w-[13.75rem]";

/** Real vectors of the model, and what their length of 1 does to the formula. */
function Unit() {
  const rows = [{ who: <Who>Query</Who>, numbers: ASKED_NUMBERS, long: LENGTHS.query }, { who: <Who page>Lost deliveries</Who>, numbers: SAVED[0]!.numbers, long: LENGTHS.page }];
  return (
    <div className={cn("mx-auto max-w-[28em]", WIDE)}>
      <ul className="flex flex-col gap-[0.6em]">
        {rows.map((r, i) => (
          <li key={i} className="sc-in rounded-lg border bg-card px-[0.9em] py-[0.5em]" style={wait(i * 150)}>
            {r.who}
            <span className="flex flex-wrap items-baseline justify-between gap-x-[0.8em]">
              <span className="t-small flex gap-[0.6em] font-mono"><Numbers values={r.numbers} /></span>
              <span>length <b className="font-semibold">{r.long.toFixed(2)}</b></span>
            </span>
          </li>
        ))}
      </ul>
      <div className="sc-in mt-[1.2em] text-center" style={wait(450)}>
        <p className="whitespace-nowrap">cosine = q · p ÷ (1 × 1)</p>
        <p className="mt-[0.3em] font-semibold whitespace-nowrap">cosine = q · p</p>
      </div>
      <Note className="mt-[0.8em] text-center" ms={500}>q is the query, p is the page.</Note>
    </div>
  );
}

export function Arrows({ at }: { at: number }) {
  const [turn, setTurn] = useState(START);
  if (at === 10) return <Unit />;
  const plot = arrowsPlot(at, turn), below = under(at, turn, setTurn);
  return (
    <div className="mx-auto max-w-[36em]">
      <Grid key={at === 9 ? "far" : "near"} plot={plot} still={at === 9} travels={at === 1} width={ARROWS} say="A grid with arrows from its corner. Each arrow goes to the place that its two numbers give.">
        {at ? undefined : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-[1em]">
            <Given name="Query" numbers={Q} />
            <Given name="Page" numbers={PAGE} page />
          </div>
        )}
      </Grid>
      {/* One height for all beats, so the grid stands still. */}
      <div {...now(below !== null)} className="mt-[0.9em] h-[10.4em] max-[899px]:mt-[0.25em] max-[899px]:h-[6.2em] max-[899px]:[@media(max-height:700px)]:mt-[0.1em] max-[899px]:[@media(max-height:700px)]:h-[4.75em]">{below}</div>
    </div>
  );
}

/** A dial on the model. The needle moves when training changes the model. */
const Dial = ({ turned: on }: { turned: boolean }) => (
  <svg viewBox="-12 -12 24 24" aria-hidden="true" className="size-[1.7em]">
    <circle r={10.5} fill="none" strokeWidth={1.8} className="stroke-muted-foreground" />
    <line x1={0} y1={0} x2={0} y2={-7.5} strokeWidth={2.4} strokeLinecap="round" className="sc-soft stroke-primary-ink" style={{ transform: `rotate(${on ? 55 : -55}deg)`, ...wait(150) }} />
  </svg>
);

export function Learn({ at }: { at: number }) {
  const model = at === 4;
  return (
    <div className="mx-auto max-w-[36em]">
      {/* Its room is there from the start, so the grid stands still when the model comes. */}
      <div className={model ? "sc-fade" : "invisible"}>
        <ModelBox name="Model" className="max-[899px]:[@media(max-height:700px)]:py-[0.25em]"><Dial turned={model} /></ModelBox>
        <div aria-hidden="true" className={cn(DOWN, "h-[0.9em] max-[899px]:[@media(max-height:700px)]:h-0")} />
      </div>
      <Grid plot={learnPlot(at)} ms={model ? 400 : 0} width="w-[min(100%,36em,calc((100dvh-19rem)*var(--shape)))] min-w-[min(100%,21rem)] max-[899px]:min-w-[min(100%,20rem)] max-[899px]:w-[min(100%,20rem)] max-[899px]:[@media(max-height:700px)]:min-w-0 max-[899px]:[@media(max-height:700px)]:w-[16.75rem]" say="A grid with one arrow for each text. Texts that belong together point in nearly the same direction." />
    </div>
  );
}

const OppositeMark = ({ className }: { className?: string }) => <i aria-hidden="true" className={cn("block size-[0.66em] rotate-45 bg-keyword", className)} />;
const SameMark = ({ className }: { className?: string }) => <i aria-hidden="true" className={cn("block size-[0.72em] rounded-full border-2 border-foreground", className)} />;
/** The row of the sentence from the words: a frame, and not only a colour. */
const LAMP_ROW = "bg-accent outline-1 outline-foreground";
const LOW = 0.5, TICKS = [0.5, 0.6, 0.7, 0.8, 0.9, 1];
const along = (x: number) => `${(100 * (x - LOW)) / (1 - LOW)}%`;

function Rows() {
  return (
    <div className="mx-auto max-w-[32em] min-[900px]:text-[1.2em]">
      <ul className="mb-[0.8em] flex flex-wrap gap-x-[1.4em] gap-y-[0.2em] max-[899px]:[@media(max-height:700px)]:mb-0">
        <li className="flex items-center gap-[0.55em] font-medium"><OppositeMark />The opposite</li>
        <li className="flex items-center gap-[0.55em] font-medium"><SameMark />Same meaning, other words</li>
        <li className="flex items-center gap-[0.55em] font-medium"><i aria-hidden="true" className={cn("block h-[0.9em] w-[1.5em] rounded-[0.25rem] outline", LAMP_ROW)} />The lamp sentence</li>
      </ul>
      <ul>
        {ROWS.map((r, i) => (
          <li key={i} className={cn("rounded-[0.25rem] px-[0.7em]", r.lamp && cn("outline", LAMP_ROW))}>
            <span className="sc-fade relative block h-[1.25em] max-[899px]:h-[1.1em] max-[899px]:[@media(max-height:700px)]:h-[0.95em]" style={wait(i * 45)}>
              <i aria-hidden="true" className="absolute top-1/2 h-[1.5px] -translate-y-1/2 bg-control-border" style={{ left: along(Math.min(r.opposite, r.same)), right: `calc(100% - ${along(Math.max(r.opposite, r.same))})` }} />
              <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: along(r.same) }}><SameMark className="bg-panel" /></span>
              <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: along(r.opposite) }}><OppositeMark /></span>
              <span className="sr-only">{`${r.lamp ? "The lamp sentence: " : ""}the opposite ${score(r.opposite)}, the same meaning ${score(r.same)}`}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="px-[0.7em]">
        <div aria-hidden="true" className="relative h-[1.9em] border-t-[1.5px] border-muted-foreground max-[899px]:[@media(max-height:700px)]:h-[1.35em]">
          {TICKS.map((t) => <span key={t} className="t-small absolute top-[0.25em] -translate-x-1/2 text-muted-foreground" style={{ left: along(t) }}>{t}</span>)}
        </div>
      </div>
      <Note className="mt-[0.3em] text-right max-[899px]:[@media(max-height:700px)]:mt-0">score, from the model embeddinggemma</Note>
    </div>
  );
}

export function Opposite({ at }: { at: number }) {
  if (at === 1) return <Rows />;
  if (at === 0) {
    const [before, after] = LAMP.opposite.split(" not ");
    const scored = (text: ReactNode, value: number, ms: number) => (
      <div className="sc-in" style={wait(ms)}>
        <Paper>{text}.<span className="mt-[0.5em] block w-fit rounded-md border border-meaning bg-meaning-soft px-[0.6em] font-semibold">Score {score(value)}</span></Paper>
      </div>
    );
    return (
      <div className="mx-auto flex max-w-[30em] flex-col gap-[0.7em] text-[1em] min-[900px]:text-[1.25em]">
        <div className="sc-in"><Paper><b className="font-semibold">{LAMP.text}.</b></Paper></div>
        <p className="sc-fade t-small text-muted-foreground" style={wait(250)}>Its score with each of these:</p>
        {scored(<>{before} <Mark>not</Mark> {after}</>, LAMP.toOpposite, 350)}
        {scored(LAMP.same, LAMP.toSame, 600)}
      </div>
    );
  }
  return (
    <div className={cn("mx-auto flex max-w-[34em] flex-col gap-[1.2em] max-[899px]:gap-[0.8em] max-[899px]:[@media(max-height:700px)]:gap-[0.4em]", WIDE)}>
      <div className="sc-in w-fit"><Ask>{FOUND.question}</Ask></div>
      <div className="grid gap-[1.2em] @lg:grid-cols-2 @lg:items-center max-[899px]:gap-[0.8em] max-[899px]:[@media(max-height:700px)]:gap-[0.4em]">
        <div className="sc-in" style={wait(150)}>
          <Paper tag="Help page" title={FOUND.name}>
            <span aria-hidden="true" className="mt-[0.3em] flex flex-col gap-[0.45em]">{[100, 92, 96, 60].map((w) => <i key={w} className="block h-[0.25em] rounded-full bg-track max-[899px]:[@media(max-height:700px)]:nth-[n+3]:hidden" style={{ width: `${w}%` }} />)}</span>
            <p className="mt-[0.7em] w-fit rounded-md border border-meaning bg-meaning-soft px-[0.6em] py-[0.15em] font-semibold">Score {score(FOUND.score)}</p>
          </Paper>
        </div>
        <ul className="flex flex-col gap-[0.6em]">
          {["Is the page right?", "Does it answer the question?"].map((q, i) => (
            <li key={q} className="sc-in flex items-center gap-[0.5em] font-semibold" style={wait(300 + i * 200)}><CircleHelpIcon aria-hidden="true" strokeWidth={2} className="size-[1.3em] shrink-0 text-muted-foreground" />{q}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
