import { ArrowDownIcon, CheckIcon, type LucideIcon, Undo2Icon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { AFTER_REPAIR, AS_TYPED, AS_WRITTEN, BAG, BAG_HIGH, BAG_LOW, CHANGED, CODES, END, FOUND, HUNDRED, NEW, OLD, PAIRS, PLACES, QUESTIONS, RECALL, SORTED, STROKES, TEN, UNTYPED } from "./measure-deep.data";
import { Ask, Note, range, wait } from "./shapes";

/** These pictures have few parts, so they are drawn larger beside the words. */
const BOX = "mx-auto w-full max-w-[30em] min-[900px]:text-[1.55em]";
const QUIET = "text-muted-foreground";

/** Right or wrong, with a sign and not only a colour. */
const Ball = ({ ok, className, ms }: { ok: boolean; className?: string; ms?: number }) => {
  const Icon: LucideIcon = ok ? CheckIcon : XIcon;
  return (
    <i aria-hidden="true" className={cn("grid size-[2em] place-items-center rounded-full border-[1.5px]", ok ? "border-good bg-good-soft text-good" : "border-dashed border-bad bg-bad-soft text-bad", ms !== undefined && "sc-drop", className)} style={ms === undefined ? undefined : wait(ms)}>
      <Icon strokeWidth={3} className="size-[1.1em]" />
    </i>
  );
};
const word = (ok: boolean) => (ok ? "right" : "wrong");

const Score = ({ name, hits, of, ms }: { name: string; hits: number; of: number; ms: number }) => (
  <p className="sc-in rounded-lg border bg-card px-[1em] py-[0.8em] text-center" style={wait(ms)}>
    <span className="block font-medium">{name}</span>
    <b className="text-[2em] leading-tight font-semibold">{hits}</b> of {of}
  </p>
);

/** Many questions as small points. The ones in the frame are ours. */
const CLOUD = { columns: 22, rows: 13, from: 5, to: 2 };
const OTHER = { from: 13, to: 7 };
function Cloud({ second }: { second: boolean }) {
  const across = Math.ceil(QUESTIONS / 5);
  const inside = (x: number, y: number, at: { from: number; to: number }) => x >= at.from && x < at.from + across && y >= at.to && (y - at.to) * across + (x - at.from) < QUESTIONS;
  return (
    <figure className="sc-in">
      <svg viewBox={`0 0 ${CLOUD.columns * 10} ${CLOUD.rows * 10}`} role="img" aria-label={`Many points for all the questions that customers can ask. ${QUESTIONS} of them, in a frame, are yours.`} className="mx-auto block w-[min(100%,24em)]">
        {range(CLOUD.columns * CLOUD.rows).map((i) => {
          const x = i % CLOUD.columns, y = Math.floor(i / CLOUD.columns);
          const ours = inside(x, y, CLOUD), other = second && inside(x, y, OTHER);
          return <circle key={i} cx={x * 10 + 5} cy={y * 10 + 5} r={ours || other ? 3 : 2} strokeWidth={1.4} className={ours ? "fill-foreground" : other ? "fill-none stroke-foreground" : "fill-muted-foreground opacity-45"} />;
        })}
        {(second ? [CLOUD, OTHER] : [CLOUD]).map((at, i) => <rect key={at.from} x={at.from * 10 - 2} y={at.to * 10 - 2} width={across * 10 + 4} height={Math.ceil(QUESTIONS / across) * 10 + 4} rx={4} fill="none" strokeWidth={1.5} strokeDasharray={i ? "4 3" : undefined} className="sc-fade stroke-foreground" style={wait(400)} />)}
      </svg>
      <figcaption className="mt-[0.8em] flex flex-wrap justify-center gap-x-[1.4em] font-medium">
        <span className="flex items-center gap-[0.4em]"><i aria-hidden="true" className="block size-[0.6em] rounded-full bg-foreground" />Your {QUESTIONS}</span>
        {second ? <span className="flex items-center gap-[0.4em]"><i aria-hidden="true" className="block size-[0.6em] rounded-full border-[1.5px] border-foreground" />{QUESTIONS} other ones</span> : null}
        <span className={cn("flex items-center gap-[0.4em]", QUIET)}><i aria-hidden="true" className="block size-[0.45em] rounded-full bg-muted-foreground opacity-45" />All that customers can ask</span>
      </figcaption>
    </figure>
  );
}

const Unsure = ({ name, score, ms }: { name: string; score: string; ms: number }) => (
  <div className="sc-in" style={wait(ms)}>
    <p className="text-center font-medium">{name}: {score}</p>
    <div role="img" aria-label={`A score of ${score} on a line, with a question mark on each side.`} className="relative mt-[0.4em] h-[3em]">
      <span aria-hidden="true" className="absolute inset-x-0 top-[2em] h-[2px] bg-muted-foreground" />
      <span aria-hidden="true" className="absolute top-[1.6em] -ml-[0.45em] size-[0.9em] rounded-full bg-foreground" style={{ left: score }} />
      {[-12, 8].map((d, i) => <b key={d} aria-hidden="true" className="sc-fade absolute top-0 text-[1.4em] font-semibold" style={{ left: `calc(${score} + ${d}%)`, ...wait(ms + 400 + i * 200) }}>?</b>)}
    </div>
  </div>
);
export function Doubt({ at }: { at: number }) {
  if (at === 1 || at === 2) return <div className={BOX}><Cloud second={at === 2} /></div>;
  if (at === 3) return (
    <div className={cn(BOX, "flex flex-col gap-[1.2em]")}>
      <Unsure name="Old search" score={OLD.score} ms={0} />
      <Unsure name="New search" score={NEW.score} ms={200} />
    </div>
  );
  return (
    <div className={cn(BOX, "grid grid-cols-2 gap-[1em]")}>
      <Score name="Old search" hits={OLD.hits} of={OLD.n} ms={0} />
      <Score name="New search" hits={NEW.hits} of={NEW.n} ms={200} />
    </div>
  );
}

const points = (p: number) => (p === 0 ? "0" : p === 1 ? "1" : `1/${p}`);
const RULE = [1, 2, 3, 0];
const counted = (p: number) => p > 0 && p <= 3;
/** Four questions with the place of the right page, and then what each score counts. */
export function Sums({ at }: { at: number }) {
  return (
    <div className={BOX}>
      <ul className="flex flex-col gap-[0.35em]">
        {PLACES.map((p, i) => (
          <li key={i} className="sc-in flex items-center gap-[0.7em] rounded-lg border bg-card px-[0.8em] py-[0.25em]" style={wait(i * 120)}>
            <span className="font-medium">Question {i + 1}</span>
            <span className="ml-auto font-semibold whitespace-nowrap">{p ? `rank ${p}` : "not found"}</span>
            {at === 1 ? <Ball ok={counted(p)} ms={250 + i * 150} className="size-[1.4em]" /> : null}
          </li>
        ))}
      </ul>
      {/* One height for all beats, so the rows stand still. */}
      <div className="mt-[0.9em] flex h-[5.6em] flex-col justify-center">
        {at === 1 ? <p className="sc-fade text-center text-[1.3em]" style={wait(800)}>recall@3 = {FOUND} ÷ {PLACES.length} = <b className="font-semibold">{RECALL}</b></p> : null}
        {at === 2 ? (
          <table className="sc-in mx-auto text-center">
            <tbody>
              <tr><th scope="row" className="pr-[0.8em] text-left font-medium">Rank</th>{RULE.map((p) => <td key={p} className="min-w-[3.6em] border-b px-[0.3em] py-[0.15em]">{p || "not found"}</td>)}</tr>
              <tr><th scope="row" className="pr-[0.8em] text-left font-medium">Points</th>{RULE.map((p, i) => <td key={p} className="sc-fade py-[0.15em] text-[1.3em] font-semibold" style={wait(300 + i * 200)}>{points(p)}</td>)}</tr>
            </tbody>
          </table>
        ) : null}
      </div>
    </div>
  );
}

const Bag = ({ balls, small, children }: { balls: boolean[]; small?: boolean; children?: ReactNode }) => (
  <div className="relative mx-auto w-fit">
    <p className={cn("t-small mb-[0.3em] text-center font-medium", QUIET)}>The bag</p>
    <ul aria-label={`The bag: ${balls.filter(Boolean).length} right and ${balls.filter((b) => !b).length} wrong`} className={cn("flex flex-wrap justify-center gap-[0.35em] rounded-b-[2em] rounded-t-md border-[1.5px] border-t-0 border-muted-foreground bg-card px-[0.9em] py-[0.6em]", small ? "max-w-[18em] gap-[0.2em]" : "max-w-[17em]")}>
      {balls.map((ok, i) => <li key={i}><Ball ok={ok} className={small ? "size-[1.15em]" : undefined} /></li>)}
    </ul>
    {children}
  </div>
);
/** One new test: the result of each draw, in its order. */
const Draws = ({ list, ms, step = 160, small }: { list: boolean[]; ms: number; step?: number; small?: boolean }) => (
  <ol aria-label={`New test: ${list.map(word).join(", ")}`} className="flex justify-center gap-[0.4em]">
    {list.map((ok, i) => <li key={i}><Ball ok={ok} ms={ms + i * step} className={small ? "size-[1.6em]" : undefined} /></li>)}
  </ol>
);
const FIVE = BAG.map(Boolean);
const ONE = [true, false, true, true, true];
const THREE = [[true, true, true, true, true], [true, false, true, true, true], [true, false, true, false, true]];
const Legend = () => (
  <p className="mt-[0.7em] flex justify-center gap-[1.4em] font-medium">
    <span className="flex items-center gap-[0.4em]"><Ball ok className="size-[1.2em]" />right</span>
    <span className="flex items-center gap-[0.4em]"><Ball ok={false} className="size-[1.2em]" />wrong</span>
  </p>
);

/** Six heights, from no right result to all five. */
const Staircase = ({ ends }: { ends: boolean }) => {
  const w = STROKES, h = 100, high = (k: number) => 8 + (k / BAG.length) * 92;
  const cut = (i: number) => ends && (i < END || i >= STROKES - END);
  return (
    <figure className="sc-in">
      <svg viewBox={`-16 -5 ${w + 18} ${h + 7}`} role="img" aria-label={ends ? "Many scores as thin bars, sorted from low to high. The few bars at both ends are cut off, and the middle stays." : "Many scores as thin bars, sorted from low to high."} className="block w-full">
        {range(BAG.length + 1).map((k) => <text key={k} x={-5} y={h - high(k) + 3} textAnchor="end" fontSize={9} className="fill-muted-foreground">{k}</text>)}
        {SORTED.map((k, i) => <rect key={i} x={i} y={h - high(k)} width={0.75} height={high(k)} className={cn("sc-fade", cut(i) ? "fill-bad" : "fill-foreground")} style={wait(Math.min(i * 4, 700))} />)}
        {(ends ? [END, STROKES - END] : []).map((x) => <line key={x} x1={x - 0.1} x2={x - 0.1} y1={-2} y2={h} strokeWidth={1} strokeDasharray="4 3" className="sc-fade stroke-bad" style={wait(900)} />)}
      </svg>
      <p className="mt-[0.4em] flex min-h-[1.6em] justify-between gap-[0.6em] font-semibold">
        {ends ? (
          <>
            <span className="sc-fade text-bad" style={wait(900)}>lowest 2.5%</span>
            <span className="sc-fade" style={wait(1100)}>middle 95%</span>
            <span className="sc-fade text-bad" style={wait(900)}>highest 2.5%</span>
          </>
        ) : null}
      </p>
      <Note className="mt-[0.5em]">Each score is the number of right results, from 0 to {BAG.length}.</Note>
    </figure>
  );
};

export function Draw({ at }: { at: number }) {
  if (at >= 5) return <div className={BOX}><Staircase ends={at === 6} /></div>;
  if (at === 4) return (
    <div className={BOX}>
      <Bag balls={FIVE} />
      <ul className="mt-[1.1em] flex flex-col items-center gap-[0.45em]">
        {THREE.map((list, i) => (
          <li key={i} className="sc-in flex items-center gap-[0.9em]" style={wait(i * 280)}>
            <Draws list={list} ms={i * 280} step={40} small />
            <span className="w-[4em] font-semibold whitespace-nowrap">{list.filter(Boolean).length} right</span>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <div className={BOX}>
      <Bag balls={FIVE} />
      <div className="mt-[0.8em] min-h-[6.6em]">
        {at === 0 ? <Legend /> : null}
        {at === 1 ? <p className="sc-fade text-center text-[1.3em]">right: <b className="font-semibold">{FIVE.filter(Boolean).length} in {FIVE.length}</b></p> : null}
        {at >= 2 ? (
          <>
            <p className="sc-fade flex items-center justify-center gap-[0.45em] font-medium"><Undo2Icon aria-hidden="true" className="size-[1.2em]" />Draw one, write it down, put it back</p>
            <div className="mt-[0.8em]"><Draws list={at === 2 ? ONE.slice(0, 1) : ONE} ms={300} /></div>
            <p className="sc-fade mt-[0.5em] text-center font-semibold" style={wait(at === 2 ? 500 : 1000)}>{at === 2 ? "One draw" : "One new test"}</p>
          </>
        ) : null}
      </div>
    </div>
  );
}

const TICKS = [0, 25, 50, 75, 100];
interface Row { id: string; name: string; score: string; from: string; to: string }
const rowOf = (id: string, name: string, r: { score: string; from: string; to: string }): Row => ({ id, name, score: r.score, from: r.from, to: r.to });
const FIVE_ROW = rowOf("five", `${BAG.filter(Boolean).length} of ${BAG.length}`, { score: `${(100 * BAG.filter(Boolean).length) / BAG.length}%`, from: `${(100 * BAG_LOW) / BAG.length}%`, to: `${(100 * BAG_HIGH) / BAG.length}%` });
const REAL = [rowOf("old", "Old search", OLD), rowOf("new", "New search", NEW)];
const SIZES = [rowOf("ten", `${TEN.hits} of ${TEN.n}`, TEN), rowOf("hundred", `${HUNDRED.hits} of ${HUNDRED.n}`, HUNDRED)];
const wide = (from: string, to: string) => ({ left: from, width: `calc(${to} - ${from})` });

const HATCH = "repeating-linear-gradient(45deg, var(--muted-foreground) 0 2px, transparent 2px 6px)";
/** One range on a line from 0 to 100%. */
const Range = ({ row, shared, ms }: { row: Row; shared?: { from: string; to: string }; ms: number }) => (
  <li className="sc-in" style={wait(ms)}>
    <p className="flex flex-wrap items-baseline justify-between gap-x-[0.8em]">
      <span className="font-semibold">{row.name}: {row.score}</span>
      <span className="whitespace-nowrap">from {row.from} to {row.to}</span>
    </p>
    <div aria-hidden="true" className="relative mt-[0.25em] h-[1.5em]">
      <span className="absolute inset-x-0 top-1/2 h-[2px] bg-border" />
      <span className="sc-bar absolute inset-y-0 min-w-[3px] rounded-[0.25rem] border-[1.5px] border-foreground bg-card" style={{ ...wide(row.from, row.to), ...wait(ms + 250) }} />
      {shared ? <span className="sc-fade absolute inset-y-0 border-x-2 border-foreground" style={{ ...wide(shared.from, shared.to), backgroundImage: HATCH, ...wait(500) }} /> : null}
      <span className="absolute top-1/2 size-[0.7em] -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground" style={{ left: row.score }} />
    </div>
  </li>
);
const Axis = () => (
  <div aria-hidden="true" className="relative mt-[0.4em] h-[1.6em] border-t-[1.5px] border-muted-foreground">
    {TICKS.map((t) => <span key={t} className={cn("t-small absolute top-[0.2em]", QUIET, t === 0 ? "" : t === 100 ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: `${t}%` }}>{t}%</span>)}
  </div>
);

/** A way of working as a row of steps, which stands under each other on a phone. */
const Flow = ({ steps }: { steps: string[] }) => (
  <ol className="flex flex-col items-center gap-[0.5em]">
    {steps.map((step, i) => (
      <li key={step} className="sc-in flex flex-col items-center gap-[0.5em]" style={wait(i * 300)}>
        {i ? <ArrowDownIcon aria-hidden="true" className="size-[1.2em] text-muted-foreground" /> : null}
        <span className="rounded-lg border-[1.5px] border-foreground bg-card px-[1em] py-[0.5em] text-center font-semibold">{step}</span>
      </li>
    ))}
  </ol>
);
export function Bounds({ at }: { at: number }) {
  if (at === 1) return <div className={BOX}><Flow steps={["Draw many new tests from your results", "Sort their scores", "Keep the middle 95%"]} /></div>;
  const rows = at === 0 || at === 2 ? [FIVE_ROW] : at === 3 ? REAL.slice(0, 1) : at === 4 || at === 5 ? REAL : at === 6 ? SIZES.slice(0, 1) : SIZES;
  const shared = at === 5 ? { from: NEW.from, to: OLD.to } : undefined;
  return (
    <div className={BOX}>
      <ul className="flex flex-col gap-[1em]">
        {rows.map((r, i) => <Range key={r.id} row={r} shared={shared} ms={i * 200} />)}
      </ul>
      <Axis />
      <p className="mt-[0.6em] min-h-[1.6em] text-center font-semibold">
        {shared ? <span className="sc-fade" style={wait(600)}>In both intervals: {shared.from} to {shared.to}</span> : at === 2 ? <span className="sc-fade" style={wait(300)}>It could be as low as {FIVE_ROW.from}</span> : null}
      </p>
    </div>
  );
}

const Coin = ({ better, ms }: { better: boolean; ms: number }) => (
  <span className={cn("sc-drop flex size-[3.7em] flex-col items-center justify-center rounded-full border-[1.5px] leading-none", better ? "border-good bg-good-soft text-good" : "border-dashed border-bad bg-bad-soft text-bad")} style={wait(ms)}>
    {better ? <CheckIcon aria-hidden="true" strokeWidth={3} className="size-[1.1em]" /> : <XIcon aria-hidden="true" strokeWidth={3} className="size-[1.1em]" />}
    <b className="t-small mt-[0.1em] font-semibold">{better ? "better" : "worse"}</b>
  </span>
);
const Coins = ({ sides, ms = 0 }: { sides: boolean[]; ms?: number }) => (
  <span role="img" aria-label={`${sides.length} coins: ${sides.map((s) => (s ? "better" : "worse")).join(", ")}`} className="flex flex-wrap justify-center gap-[0.35em]">
    {sides.map((s, i) => <Coin key={i} better={s} ms={ms + i * 70} />)}
  </span>
);
const Calc = ({ children, ms }: { children: ReactNode; ms: number }) => <p className="sc-in mt-[0.8em] text-center text-[1.5em] leading-snug max-[899px]:text-[1.25em]" style={wait(ms)}>{children}</p>;

/** Each question as a pair: the old result above the new one. The same in both can turn pale. */
const Pairs = ({ sorted }: { sorted: boolean }) => (
  <div className="sc-in">
    <ul aria-label={`${PAIRS.length} questions, each with the result of the old and the new search.${sorted ? ` ${CHANGED.all.better} got better and ${CHANGED.all.worse} got worse.` : ""}`} className="grid grid-cols-10 justify-items-center gap-x-[0.3em] gap-y-[0.55em]">
      {PAIRS.map((p, i) => (
        <li key={i} className={cn("sc-soft flex flex-col gap-[0.15em] rounded-md border p-[0.1em]", sorted && p.old !== p.now ? "border-foreground bg-card" : "border-transparent")}>
          <span className={cn("sc-soft flex flex-col gap-[0.15em]", sorted && p.old === p.now && "opacity-25")}><Ball ok={p.old} className="size-[1.25em]" /><Ball ok={p.now} className="size-[1.25em]" /></span>
        </li>
      ))}
    </ul>
    <Note className="mt-[0.7em] text-center">Each pair is one question: the old search above, the new one below.</Note>
  </div>
);
const all = (n: number, better: boolean) => range(n).map(() => better);
const TRIES = [[true, false, true], [false, true, false], [false, false, false], [true, true, false]];

const InTheAir = ({ n }: { n: number }) => (
  <span role="img" aria-label={`${n} coins that can fall on better or on worse`} className="flex justify-center gap-[0.6em]">
    {range(n).map((i) => <span key={i} className="sc-drop flex size-[4.4em] flex-col items-center justify-center rounded-full border-[1.5px] border-foreground bg-card leading-tight" style={wait(i * 150)}><b className="t-small font-semibold">better</b><span className="t-small">or</span><b className="t-small font-semibold">worse</b></span>)}
  </span>
);
/** Where a p-value stands, next to the usual limit. */
const LIMIT = 0.05, END_OF_LINE = 0.3;
const Mark = ({ p, name, ms }: { p: number; name: string; ms: number }) => (
  <span className="sc-fade absolute top-0 flex -translate-x-1/2 flex-col items-center leading-tight whitespace-nowrap" style={{ left: `${(100 * p) / END_OF_LINE}%`, ...wait(ms) }}>
    <span className="t-small">{name}</span><b className="font-semibold">{p.toFixed(p < 0.01 ? 3 : 2)}</b><i aria-hidden="true" className="mt-[0.2em] block size-[0.8em] rounded-full bg-foreground" />
  </span>
);
function Limit({ codes, plain }: { codes: number; plain: number }) {
  return (
    <div role="img" aria-label={`A line of p-values. The limit is ${LIMIT}. The codes, ${codes.toFixed(3)}, are below it. The plain questions, ${plain}, are above it.`} className="mx-[2.2em] mt-[1em]">
      <div className="relative h-[3.9em]">
        <Mark p={codes} name="codes" ms={200} />
        <Mark p={plain} name="plain" ms={500} />
      </div>
      <div aria-hidden="true" className="relative h-[3em] border-t-[1.5px] border-muted-foreground">
        <span className="absolute -top-[3.2em] h-[4em] border-l-2 border-dashed border-foreground" style={{ left: `${(100 * LIMIT) / END_OF_LINE}%` }} />
        <span className="t-small absolute top-[0.9em] -translate-x-1/2 font-semibold whitespace-nowrap" style={{ left: `${(100 * LIMIT) / END_OF_LINE}%` }}>limit {LIMIT}</span>
        <span className="t-small absolute top-[0.3em] left-0 text-muted-foreground">0</span>
        <span className="t-small absolute top-[0.3em] right-0 text-muted-foreground">{END_OF_LINE}</span>
      </div>
    </div>
  );
}

const choose = (n: number, k: number): number => (k === 0 ? 1 : (choose(n, k - 1) * (n - k + 1)) / k);
/** Both sides of the sign test, so a gain and a loss count the same. */
const signTest = (better: number, worse: number) => Math.min(1, (2 * range(Math.min(better, worse) + 1).reduce((sum, k) => sum + choose(better + worse, k), 0)) / 2 ** (better + worse));

export function Flips({ at }: { at: number }) {
  const plain = CHANGED.plain.worse, code = CHANGED.code.better;
  if (at < 2) return <div className={BOX}><Pairs sorted={at === 1} /></div>;
  if (at === 2 || at === 3) return (
    <div className={BOX}>
      <p className="mb-[0.8em] text-center font-semibold">{at === 2 ? "Plain questions that changed" : "If the change did nothing"}</p>
      {at === 2 ? <Coins sides={all(plain, false)} /> : <div className="flex justify-center"><InTheAir n={plain} /></div>}
    </div>
  );
  if (at === 4) return (
    <div className={BOX}>
      <Coins sides={all(plain, false)} />
      <p className="sc-fade mt-[0.4em] flex justify-center gap-[0.35em] font-semibold" style={wait(300)}>{range(plain).map((i) => <span key={i} className="w-[3.7em] text-center">1/2</span>)}</p>
      <Calc ms={600}>1/2 × 1/2 × 1/2 = <b className="font-semibold">{`1/${2 ** plain}`}</b></Calc>
    </div>
  );
  if (at === 5) return (
    <div className={BOX}>
      {[false, true].map((better, i) => (
        <p key={String(better)} className="mt-[0.5em] flex items-center justify-center gap-[0.9em] first:mt-0">
          <Coins sides={all(plain, better)} ms={i * 300} />
          <b className="sc-fade text-[1.4em] font-semibold" style={wait(300 + i * 300)}>{`1/${2 ** plain}`}</b>
        </p>
      ))}
      <Calc ms={800}>2 × {`1/${2 ** plain}`} = <b className="font-semibold">{2 * 0.5 ** plain}</b></Calc>
    </div>
  );
  if (at === 6) return (
    <div className={BOX}>
      <p className="mb-[0.7em] text-center font-semibold">Four throws of {plain} coins</p>
      <ul className="grid grid-cols-2 gap-[0.6em]">
        {TRIES.map((sides, i) => {
          const same = sides.every((s) => s === sides[0]);
          return (
            <li key={i} className={cn("sc-in rounded-lg border-[1.5px] px-[0.4em] py-[0.5em] text-center text-[0.8em]", same ? "border-foreground bg-card" : "border-dashed border-control-border")} style={wait(i * 220)}>
              <Coins sides={sides} ms={i * 220} />
              <span className={cn("mt-[0.4em] block font-semibold", !same && QUIET)}>{same ? "All the same side" : "Mixed"}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-[0.8em] text-center text-[1.3em] font-semibold">p-value = {2 * 0.5 ** plain}</p>
    </div>
  );
  if (at === 7) return <div className={BOX}><Flow steps={["Count: better and worse", "Ask what coins would do", "That probability is the p-value"]} /></div>;
  if (at === 10 || at === 12) return (
    <div className={cn(BOX, "flex flex-col gap-[0.6em]")}>
      {([["Codes", CHANGED.code], ["Plain questions", CHANGED.plain], ["All questions", CHANGED.all]] as const).map(([name, c], i) => {
        const p = signTest(c.better, c.worse), below = p < LIMIT;
        return (
          <p key={name} className={cn("sc-in rounded-lg border-[1.5px] bg-card px-[1em] py-[0.6em]", at === 12 && i !== 1 && "border-foreground")} style={wait(i * 250)}>
            <span className="block font-semibold">{name}: {c.better} better, {c.worse} worse</span>
            <span className="flex flex-wrap justify-between gap-x-[0.8em]"><span>p = {p.toFixed(below ? 3 : 2)}</span><b className={cn("font-semibold", below ? "text-good" : QUIET)}>{below ? "below 0.05: shown" : "above 0.05: not shown"}</b></span>
          </p>
        );
      })}
    </div>
  );
  if (at === 11) return <div className={BOX}><Flow steps={["Look at each group", "Use your customers’ mix", "Add plain questions", "Test again"]} /></div>;
  if (at === 9) return <div className={BOX}><Limit codes={2 * 0.5 ** code} plain={2 * 0.5 ** plain} /></div>;
  return (
    <div className={BOX}>
      <p className="mb-[0.8em] text-center font-semibold">Questions with a code that changed</p>
      <div className="mx-auto max-w-[17em]"><Coins sides={all(code, true)} /></div>
      <Calc ms={800}>p = 2 × (1/2)<sup>{code}</sup> = <b className="font-semibold">{(2 * 0.5 ** code).toFixed(3)}</b></Calc>
    </div>
  );
}

const Boxes = ({ n }: { n: number }) => (
  <ul aria-label={`${n} boxes, all with a tick`} className="grid grid-cols-8 gap-[0.35em]">
    {range(n).map((i) => <li key={i} className="sc-in grid h-[2em] place-items-center rounded-[0.25rem] border border-good bg-good-soft text-good" style={wait(i * 30)}><CheckIcon aria-hidden="true" strokeWidth={3} className="size-[1em]" /></li>)}
  </ul>
);
/** One box for each code question, with a tick or a cross. */
const Typed = ({ label, list, ms }: { label: string; list: boolean[]; ms: number }) => {
  const hits = list.filter(Boolean).length;
  return (
    <section className="sc-in" style={wait(ms)}>
      <p className="flex flex-wrap items-baseline justify-between gap-x-[0.8em]"><span className="font-medium">{label}</span><span className="whitespace-nowrap"><b className="font-semibold">{hits}</b> of {list.length}</span></p>
      <ul aria-label={`${hits} right and ${list.length - hits} wrong`} className="mt-[0.25em] grid grid-cols-12 gap-[0.2em]">
        {list.map((ok, i) => {
          const Icon = ok ? CheckIcon : XIcon;
          return <li key={i} className={cn("grid h-[1.3em] place-items-center rounded-[0.2rem] border", ok ? "border-good bg-good-soft text-good" : "border-dashed border-bad bg-bad-soft text-bad")}><Icon aria-hidden="true" strokeWidth={3} className="size-[0.75em] max-w-full" /></li>;
        })}
      </ul>
    </section>
  );
};
const codeBalls = () => all(CODES.n, true);

const SAFE = 100 - Math.round(300 / CODES.n);
/** The interval of the codes, which only holds right results. */
export function Certain({ at }: { at: number }) {
  if (at === 6) return (
    <div className={cn(BOX, "text-center")}>
      <Bag balls={codeBalls()} small><p className="mt-[0.7em] font-semibold">n = {CODES.n} results, all right</p></Bag>
      <p className="sc-in mt-[1em] text-[1.6em] font-semibold" style={wait(300)}>Share that can still fail: up to 3 ÷ n</p>
    </div>
  );
  if (at === 7) return (
    <div className={BOX}>
      <p className="sc-fade mb-[1em] text-center text-[1.5em]">3 ÷ {CODES.n} ≈ <b className="font-semibold">{100 - SAFE}%</b></p>
      <ul><Range row={rowOf("safe", `${CODES.hits} of ${CODES.n}`, { score: CODES.score, from: `${SAFE}%`, to: "100%" })} ms={300} /></ul>
      <Axis />
    </div>
  );
  if (at === 8) return (
    <div className={cn(BOX, "text-center")}>
      <p className="font-medium">Say 1 in 8 questions fails.</p>
      <p className="mt-[0.4em] font-medium">Then one question is right 7 times in 8.</p>
      <Calc ms={300}>(7/8)<sup>{CODES.n}</sup> ≈ <b className="font-semibold">1/{Math.round(1 / (7 / 8) ** CODES.n)}</b></Calc>
      <p className="mt-[0.5em]">All {CODES.n} right, in a row.</p>
    </div>
  );
  if (at === 0) return (
    <div className={BOX}>
      <p className="mb-[0.7em] text-center font-semibold">Questions with a code: {CODES.hits} of {CODES.n}</p>
      <div className="mx-auto max-w-[20em]"><Boxes n={CODES.n} /></div>
    </div>
  );
  if (at === 1) return <div className={BOX}><Bag balls={codeBalls()} small><p className="mt-[0.7em] text-center font-semibold">{CODES.n} results, all right</p></Bag></div>;
  if (at === 2) return (
    <div className={BOX}>
      <Bag balls={codeBalls()} small />
      <ul className="mt-[1em]"><Range row={rowOf("codes", `${CODES.hits} of ${CODES.n}`, CODES)} ms={200} /></ul>
      <Axis />
    </div>
  );
  if (at === 3 || at === 9) return (
    <div className={cn(BOX, "flex flex-col gap-[0.8em]")}>
      <Typed label="Typed as “E-781”" list={AS_WRITTEN} ms={0} />
      <Typed label="Typed as “E781”, before the repair" list={AS_TYPED} ms={at === 3 ? 300 : 0} />
      {at === 9 ? <Typed label="Typed as “E781”, after the repair" list={AFTER_REPAIR} ms={300} /> : null}
    </div>
  );
  if (at === 4) return (
    <div className={BOX}>
      <Bag balls={codeBalls()} small />
      <p className="sc-fade mt-[0.9em] mb-[0.5em] text-center font-medium" style={wait(300)}>Not in the bag</p>
      <ul className="flex flex-col items-center gap-[0.35em]">{UNTYPED.map((q, i) => <li key={q} className="sc-in" style={wait(400 + i * 250)}><Ask>{q}</Ask></li>)}</ul>
    </div>
  );
  return (
    <div className={cn(BOX, "text-center")}>
      <p className="sc-in text-[3em] leading-none font-semibold">{CODES.score}</p>
      <p className="sc-in mx-auto mt-[0.8em] w-fit rounded-lg border-[1.5px] border-foreground bg-card px-[1em] py-[0.5em] font-semibold" style={wait(400)}>{CODES.hits} of {CODES.n} codes, typed as on the page</p>
    </div>
  );
}
