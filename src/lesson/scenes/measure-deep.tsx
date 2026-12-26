import { CheckIcon, type LucideIcon, Undo2Icon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BAG, BAG_HIGH, BAG_LOW, CHANGED, CODES, END, FOUND, HUNDRED, MRR, NEW, OLD, PAIRS, PLACES, QUESTIONS, RECALL, SORTED, STROKES, TEN, TYPED, UNTYPED } from "./measure-deep.data";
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
function Cloud() {
  const across = Math.ceil(QUESTIONS / 5);
  return (
    <figure className="sc-in">
      <svg viewBox={`0 0 ${CLOUD.columns * 10} ${CLOUD.rows * 10}`} role="img" aria-label={`Many points for all the questions that customers can ask. ${QUESTIONS} of them, in a frame, are ours.`} className="mx-auto block w-[min(100%,24em)]">
        {range(CLOUD.columns * CLOUD.rows).map((i) => {
          const x = i % CLOUD.columns, y = Math.floor(i / CLOUD.columns);
          const ours = x >= CLOUD.from && x < CLOUD.from + across && y >= CLOUD.to && (y - CLOUD.to) * across + (x - CLOUD.from) < QUESTIONS;
          return <circle key={i} cx={x * 10 + 5} cy={y * 10 + 5} r={ours ? 3 : 2} className={ours ? "fill-foreground" : "fill-muted-foreground opacity-45"} />;
        })}
        <rect x={CLOUD.from * 10 - 2} y={CLOUD.to * 10 - 2} width={across * 10 + 4} height={Math.ceil(QUESTIONS / across) * 10 + 4} rx={4} fill="none" strokeWidth={1.5} className="sc-fade stroke-foreground" style={wait(400)} />
      </svg>
      <figcaption className="mt-[0.8em] flex justify-center gap-[1.4em] font-medium">
        <span className="flex items-center gap-[0.4em]"><i aria-hidden="true" className="block size-[0.6em] rounded-full bg-foreground" />Our {QUESTIONS}</span>
        <span className={cn("flex items-center gap-[0.4em]", QUIET)}><i aria-hidden="true" className="block size-[0.45em] rounded-full bg-muted-foreground opacity-45" />All that customers can ask</span>
      </figcaption>
    </figure>
  );
}

export function Doubt({ at }: { at: number }) {
  if (at === 1) return <div className={BOX}><Cloud /></div>;
  if (at === 2) return (
    <div className={BOX}>
      <p className="sc-in text-center font-medium">New search</p>
      <div role="img" aria-label={`A score of ${NEW.score} on a line, with a question mark on each side.`} className="relative mt-[0.6em] h-[5.5em]">
        <span aria-hidden="true" className="absolute inset-x-0 top-[2.6em] h-[2px] bg-muted-foreground" />
        <span aria-hidden="true" className="sc-drop absolute top-[2.2em] -ml-[0.45em] size-[0.9em] rounded-full bg-foreground" style={{ left: NEW.score }} />
        <b aria-hidden="true" className="absolute top-[3.6em] -translate-x-1/2 font-semibold" style={{ left: NEW.score }}>{NEW.score}</b>
        {[-12, 8].map((d, i) => <b key={d} aria-hidden="true" className="sc-fade absolute top-[0.2em] text-[1.6em] font-semibold" style={{ left: `calc(${NEW.score} + ${d}%)`, ...wait(400 + i * 200) }}>?</b>)}
      </div>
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
const DIVIDE = "mx-auto w-full border-t-[1.5px] border-foreground pt-[0.15em] text-center";
/** A sum over a line and the number of questions under it. Each term comes from its own place in the rows. */
const Fraction = ({ name, terms, id, value }: { name: string; terms: string[]; id: string; value: string }) => (
  <p className="flex items-center justify-center gap-[0.6em] text-[1.3em]">
    <span className="font-semibold">{name} =</span>
    <span className="inline-flex flex-col items-stretch">
      <span className="flex justify-center gap-[0.35em] pb-[0.1em]">{terms.map((t, i) => <span key={i} className="flex gap-[0.35em]">{i ? <span>+</span> : null}<b data-flip={`${id}${i}`} data-wait={i * 120} className="inline-block font-semibold">{t}</b></span>)}</span>
      <span className={DIVIDE}>{terms.length}</span>
    </span>
    <span className="sc-fade whitespace-nowrap" style={wait(900)}>= {value}</span>
  </p>
);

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
            {at >= 3 ? <b data-flip={`row${i}`} className="w-[2em] text-right font-semibold">{at === 3 ? points(p) : counted(p) ? "1" : "0"}</b> : null}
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
        {at === 3 ? <Fraction name="MRR" terms={PLACES.map(points)} id="term" value={MRR.toFixed(2)} /> : null}
        {at === 4 ? <Fraction name="recall@3" terms={PLACES.map((p) => (counted(p) ? "1" : "0"))} id="mark" value={String(RECALL)} /> : null}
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
const Staircase = () => {
  const w = STROKES, h = 100, high = (k: number) => 8 + (k / BAG.length) * 92;
  const cut = (i: number) => i < END || i >= STROKES - END;
  return (
    <figure className="sc-in">
      <svg viewBox={`-16 -5 ${w + 18} ${h + 7}`} role="img" aria-label="Many scores as thin bars, sorted from low to high. The few bars at both ends are cut off, and the middle stays." className="block w-full">
        {range(BAG.length + 1).map((k) => <text key={k} x={-5} y={h - high(k) + 3} textAnchor="end" fontSize={9} className="fill-muted-foreground">{k}</text>)}
        {SORTED.map((k, i) => <rect key={i} x={i} y={h - high(k)} width={0.75} height={high(k)} className={cn("sc-fade", cut(i) ? "fill-bad" : "fill-foreground")} style={wait(Math.min(i * 4, 700))} />)}
        {[END, STROKES - END].map((x) => <line key={x} x1={x - 0.1} x2={x - 0.1} y1={-2} y2={h} strokeWidth={1} strokeDasharray="4 3" className="sc-fade stroke-bad" style={wait(900)} />)}
      </svg>
      <p className="mt-[0.4em] flex justify-between gap-[0.6em] font-semibold">
        <span className="sc-fade text-bad" style={wait(900)}>lowest 2.5%</span>
        <span className="sc-fade" style={wait(1100)}>middle 95%</span>
        <span className="sc-fade text-bad" style={wait(900)}>highest 2.5%</span>
      </p>
      <Note className="mt-[0.5em]">Each score is the number of right results, from 0 to {BAG.length}.</Note>
    </figure>
  );
};

export function Draw({ at }: { at: number }) {
  if (at === 3) return <div className={BOX}><Staircase /></div>;
  if (at === 2) return (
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
        {at === 0 ? <Legend /> : (
          <>
            <p className="sc-fade flex items-center justify-center gap-[0.45em] font-medium"><Undo2Icon aria-hidden="true" className="size-[1.2em]" />Draw one, write it down, put it back</p>
            <div className="mt-[0.8em]"><Draws list={ONE} ms={300} /></div>
            <p className="sc-fade mt-[0.5em] text-center font-semibold" style={wait(1000)}>One new test</p>
          </>
        )}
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

export function Bounds({ at }: { at: number }) {
  const rows = at === 0 ? [FIVE_ROW] : at === 3 ? SIZES : REAL;
  const shared = at === 2 ? { from: NEW.from, to: OLD.to } : undefined;
  return (
    <div className={BOX}>
      <ul className="flex flex-col gap-[1em]">
        {rows.map((r, i) => <Range key={r.id} row={r} shared={shared} ms={i * 200} />)}
      </ul>
      <Axis />
      <p className="mt-[0.6em] min-h-[1.6em] text-center font-semibold">{shared ? <span className="sc-fade" style={wait(600)}>In both intervals: {shared.from} to {shared.to}</span> : null}</p>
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

/** Each question as a pair: the old result above the new one. The same in both, pale. */
const Pairs = () => (
  <div className="sc-in">
    <ul aria-label={`${PAIRS.length} questions, each with the result of the old and the new search. ${CHANGED.all.better} got better and ${CHANGED.all.worse} got worse.`} className="grid grid-cols-10 justify-items-center gap-x-[0.3em] gap-y-[0.55em]">
      {PAIRS.map((p, i) => (
        <li key={i} className={cn("sc-soft flex flex-col gap-[0.15em] rounded-md border p-[0.1em]", p.old === p.now ? "border-transparent" : "border-foreground bg-card")}>
          <span className={cn("sc-soft flex flex-col gap-[0.15em]", p.old === p.now && "opacity-25")} style={wait(700)}><Ball ok={p.old} className="size-[1.25em]" /><Ball ok={p.now} className="size-[1.25em]" /></span>
        </li>
      ))}
    </ul>
    <Note className="mt-[0.7em] text-center">Each pair is one question: the old search above, the new one below.</Note>
  </div>
);
const all = (n: number, better: boolean) => range(n).map(() => better);
const TRIES = [[true, false, true], [false, true, false], [false, false, false], [true, true, false]];

export function Flips({ at }: { at: number }) {
  const plain = CHANGED.plain.worse, code = CHANGED.code.better;
  if (at === 0) return <div className={BOX}><Pairs /></div>;
  if (at === 1) return (
    <div className={BOX}>
      <p className="mb-[0.8em] text-center font-semibold">Plain questions that changed</p>
      <Coins sides={all(plain, false)} />
    </div>
  );
  if (at === 2) return (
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
  if (at === 3) return (
    <div className={BOX}>
      <p className="mb-[0.7em] text-center font-semibold">Four tries with {plain} coins</p>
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
    </div>
  );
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
const Typed = ({ label, hits, of, ms }: { label: string; hits: number; of: number; ms: number }) => (
  <p className="sc-in flex items-center justify-between gap-[0.8em] rounded-lg border bg-card px-[1em] py-[0.6em]" style={wait(ms)}>
    <span className="font-medium">{label}</span><span className="whitespace-nowrap"><b className="text-[1.6em] font-semibold">{hits}</b> of {of}</span>
  </p>
);
const codeBalls = () => all(CODES.n, true);

/** The range of the codes, which only holds right results. */
export function Certain({ at }: { at: number }) {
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
  if (at === 3) return (
    <div className={cn(BOX, "flex flex-col gap-[0.8em]")}>
      <Typed label="Typed as “E-781”" hits={CODES.hits} of={CODES.n} ms={0} />
      <Typed label="Typed as “E781”" hits={TYPED.hits} of={TYPED.n} ms={300} />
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
