import { CloudIcon, CoinsIcon, MonitorIcon, PencilIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import data from "../../data/tune.json";
import { Chart } from "./chart";
import { BAR } from "./choose.data";
import { BIG, Down, Labelled, Part } from "./parts";
import { Card } from "./post-parts";
import { Ask, Bars, Formula, Mark, range, Title, wait } from "./shapes";
import { type Box, Boxes, Col, Falk, Grid, Large, LimitKey, Lock, Looks, n, One, RunKey, RunMark, Runs, Small, Tall, Wide } from "./tune-parts";

const { count: COUNT, safety: SAFETY, row, shown, sizes, safetyFound, missed, two, new: fresh, long, wrongLabels } = data;
const TUNED = sizes.at(-1)!;
const TEAMS = ["delivery", "returns", "repairs", "payments", "safety", "other"];

/* ---------- when not to train ---------- */
const Lines = ({ count }: { count: number }) => <span aria-hidden="true" className="my-[0.3em] flex flex-col gap-[0.4em]">{range(count).map((i) => <i key={i} className={cn("block h-[0.2rem] rounded-full bg-track", i === count - 1 && "w-2/3")} />)}</span>;
const Place = ({ icon: Icon, name, children, ms }: { icon: typeof MonitorIcon; name: string; children: ReactNode; ms: number }) => (
  <div className="sc-in flex min-w-0 flex-1 flex-col items-center gap-[0.25em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.5em] py-[0.45em]" style={wait(ms)}>
    <Icon aria-hidden="true" strokeWidth={1.8} className="size-[1.8em]" />
    <p className="font-semibold leading-tight">{name}</p>
    <p className="t-small flex items-center gap-[0.35em]"><CoinsIcon aria-hidden="true" className="size-[1.1em] shrink-0" />{children}</p>
  </div>
);

const { classifier } = data;
const COUNTS: [name: string, right: number[], safety: number[]][] = [
  ["classifier", classifier.right, classifier.safety],
  ["tuned model", TUNED.right, safetyFound],
  ["classifier + word check", classifier.checked.right, classifier.checked.safety],
];
/** A count under its limit has a cross, a shade and a frame. */
const Count = ({ n, least }: { n: number; least: number }) => (
  <td className={cn("px-[0.3em] text-right whitespace-nowrap tabular-nums", n < least && "rounded-[0.25em] border-[1.5px] border-bad bg-bad-soft font-bold text-bad")}>
    {n < least ? <XIcon role="img" aria-label="under the limit" strokeWidth={4} className="mr-[0.1em] inline size-[0.7em]" /> : null}{n}
  </td>
);
const Scores = () => (
  <div className="flex w-full flex-col items-center gap-[0.3em]">
    <table className="t-small border-separate text-center" style={{ borderSpacing: "0.1em" }}>
      <thead className="text-muted-foreground">
        <tr><th /><th colSpan={3} className="font-medium">right of {COUNT}</th><th className="w-[0.6em]" /><th colSpan={3} className="font-medium">safety of {SAFETY}</th></tr>
        <tr><th />{[0, 1].map((half) => <Fragment key={half}>{half ? <th /> : null}{range(3).map((run) => <th key={run}><RunMark run={run} className="mx-auto" /><span className="sr-only">run {run + 1}</span></th>)}</Fragment>)}</tr>
      </thead>
      <tbody>
        {COUNTS.map(([name, right, safety]) => (
          <tr key={name}>
            <th className="pr-[0.4em] text-left font-semibold">{name}</th>
            {right.map((n, run) => <Count key={run} n={n} least={BAR.right} />)}
            <td />
            {safety.map((n, run) => <Count key={run} n={n} least={BAR.safety} />)}
          </tr>
        ))}
      </tbody>
    </table>
    <p className="t-small text-muted-foreground">limits: {BAR.right} right, {BAR.safety} safety</p>
  </div>
);

export function TuneWhy({ at }: { at: number }) {
  if (at === 3) return <Col><Scores /></Col>;
  if (at === 0) return (
    <Col>
      <Card tag="a prompt" className="w-full" on>
        <Lines count={3} />
        <p className="t-small rounded border bg-background px-[0.5em]">the price list</p>
        <p className="mt-[0.4em] flex items-center gap-[0.4em] font-semibold"><PencilIcon aria-hidden="true" className="size-[1.1em] shrink-0" />read it, change it in a minute</p>
      </Card>
      <Card tag="a training run" className="w-full" ms={500}>
        <p className="font-semibold">needs examples and time</p>
      </Card>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.45em]">
      <Small>labelled messages</Small>
      {(shown as [string, string][]).slice(0, 2).map(([team, text], i) => <Labelled key={text} team={team} text={text} ms={i * 150} />)}
      <Down ms={400} />
      <Small>a place for the model and its adapter</Small>
      <div className="flex w-full items-stretch gap-[0.6em]">
        <Place icon={MonitorIcon} name="your machine" ms={500}>you run it</Place>
        <Place icon={CloudIcon} name="a service" ms={700}>can cost more</Place>
      </div>
    </Col>
  );
  return (
    <Col className="!gap-[0.45em]">
      <Ask className="t-small text-left">{row.text}</Ask>
      <Down ms={300} />
      <Part ms={400} on>a classifier</Part>
      <Down ms={600} />
      <div className="sc-fade flex flex-wrap justify-center gap-[0.35em]" style={wait(700)}>
        {TEAMS.map((team) => <span key={team} className={cn("t-small rounded border bg-card px-[0.5em]", team === row.team && "border-[2px] border-foreground bg-accent font-semibold")}>{team}</span>)}
      </div>
      <Small ms={900}>one of six labels</Small>
    </Col>
  );
}

/* ---------- count, and the product by hand ---------- */
/** The locked large table between its two thin ones, with the size of each. `across` is a bracket on the width of each thin table. */
const Sized = ({ tall, wide, large, tallSize, wideSize, largeSize, across }: { tall: ReactNode; wide: ReactNode; large: ReactNode; tallSize: ReactNode; wideSize: ReactNode; largeSize: ReactNode; across?: ReactNode }) => (
  <div className="grid w-fit grid-cols-[auto_auto] items-start justify-items-center gap-x-[0.5em] gap-y-[0.3em]">
    <span /><p className="t-small">{wideSize}</p>
    {across ? (
      <span className="t-small flex items-stretch gap-[0.25em] ml-auto self-stretch">
        <b className="self-center">{across}</b><i aria-hidden="true" className="w-[0.5em] rounded-l-[3px] border-y-[1.5px] border-l-[1.5px] border-foreground" />
      </span>
    ) : <span />}
    {wide}
    {tall}{large}
    {across ? (
      <>
        <span className="t-small flex w-full flex-col items-center">
          <i aria-hidden="true" className="h-[0.5em] w-full rounded-b-[3px] border-x-[1.5px] border-b-[1.5px] border-foreground" /><b>{across}</b>
        </span>
        <span />
      </>
    ) : null}
    <p className="t-small">{tallSize}</p><p className="t-small">{largeSize}</p>
  </div>
);
const Num = ({ children }: { children: ReactNode }) => <Mark>{children}</Mark>;
const VALUE = "2.2em";
const Vals = ({ rows, cols, values, kind = "plain", marked, label }: { rows: number; cols: number; values: (string | number)[]; kind?: "plain" | "trained" | "frozen"; marked?: number[]; label: string }) => <Grid rows={rows} cols={cols} values={values.some((v) => v !== "") ? values : undefined} kind={kind} marked={marked} cell={VALUE} gap="0.2em" label={label} />;
/** The tall table at the left, the wide one above, and their product where row and column meet. */
const Product = ({ tall, wide, product, mark }: { tall: (string | number)[]; wide: (string | number)[]; product: (string | number)[]; mark?: [tall: number[], wide: number[], product: number[]] }) => (
  <Falk
    tall={<Vals rows={2} cols={tall.length / 2} values={tall} kind="trained" marked={mark?.[0]} label={`the tall table: ${tall.join(", ")}`} />}
    wide={<Vals rows={wide.length / 2} cols={2} values={wide} kind="trained" marked={mark?.[1]} label={`the wide table: ${wide.join(", ")}`} />}
    middle={<Vals rows={2} cols={2} values={product} marked={mark?.[2]} label={`the product: ${product.join(", ")}`} />}
  />
);
const Term = ({ name, children }: { name: string; children: ReactNode }) => <span className="flex w-min min-w-fit flex-col items-center gap-[0.3em]">{children}<span className="t-small leading-tight text-muted-foreground">{name}</span></span>;
const Op = ({ children }: { children: ReactNode }) => <b className="text-[1.4em] leading-[2.9]">{children}</b>;
const ONES = [1, 1, 1, 1], PRODUCT = [3, 0, 6, 0];
const Added = ({ plus, sum, name }: { plus: number[]; sum: number[]; name: string }) => (
  <div className="flex items-start justify-center gap-[0.45em]">
    <Term name="large, stays"><Vals rows={2} cols={2} values={ONES} kind="frozen" label="the large table: four ones" /></Term>
    <Op>+</Op>
    <Term name={name}><Vals rows={2} cols={2} values={plus} label={`${name}: ${plus.join(", ")}`} /></Term>
    <Op>=</Op>
    <Term name="the sum: the model uses it"><Vals rows={2} cols={2} values={sum} label={`the sum: ${sum.join(", ")}`} /></Term>
  </div>
);

export function TuneHand({ at }: { at: number }) {
  if (at === 0) return (
    <Col className={cn(BIG, "!gap-[0.4em]")}>
      <p className="t-small">1,000 columns</p>
      <div className="flex items-center justify-center gap-[0.4em] pr-[1.6em]">
        <p className="t-small rotate-180 [writing-mode:vertical-rl]">1,000 rows</p>
        <Large cell="1.2em" />
      </div>
      <p className="font-semibold">1,000 × 1,000 = 1,000,000 numbers</p>
    </Col>
  );
  if (at === 1 || at === 2) {
    const rank = at === 2 ? <Num>8</Num> : "8";
    return (
      <Col className={BIG}>
        <Sized tall={<Tall cell="1.1em" rank={8} thin="0.32em" />} wide={<Wide cell="1.1em" rank={8} thin="0.32em" />} large={<Large cell="1.1em" />} across={rank}
          tallSize={<>1,000 × {rank}</>} wideSize={<>{rank} × 1,000</>} largeSize="1,000 × 1,000" />
        {at === 2 ? <p className="font-semibold">8 is the rank</p> : <Looks />}
      </Col>
    );
  }
  if (at === 3) return (
    <Col className={BIG}>
      <Title className="!mb-0">Numbers</Title>
      <div className="w-full text-left">
        <Bars track label="7.5em" thick="1.5em" gap="0.7em" rows={[
          { label: "large table", value: 1, text: n(1_000_000), tone: "quiet" },
          { label: "thin tables", value: 0.016, text: n(16_000), strong: true },
        ]} />
      </div>
      <p className="t-small">rows × rank + rank × columns</p>
      <p className="font-semibold">1,000 × 8 + 8 × 1,000 = 16,000</p>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Title className="!mb-0">Rank 1</Title>
      <Sized tall={<Vals rows={2} cols={1} values={["", ""]} kind="trained" label="the tall table, 2 by 1" />} wide={<Vals rows={1} cols={2} values={["", ""]} kind="trained" label="the wide table, 1 by 2" />}
        large={<Vals rows={2} cols={2} values={["", "", "", ""]} kind="frozen" label="the large table, 2 by 2" />} tallSize="2 × 1" wideSize="1 × 2" largeSize={<span className="inline-flex items-center gap-[0.3em]">2 × 2<Lock /></span>} />
      <Looks />
    </Col>
  );
  if (at === 5) return (
    <Col className={BIG}>
      <Product tall={[1, 2]} wide={[3, 0]} product={["", "", "", ""]} />
      <Small>the column 1, 2 and the row 3, 0</Small>
    </Col>
  );
  if (at === 6) return (
    <Col className={BIG}>
      <Product tall={[1, 2]} wide={[3, 0]} product={["", "", 6, ""]} mark={[[1], [0], [2]]} />
      <p className="sc-fade font-semibold" style={wait(400)}>row 2, column 1: 2 × 3 = 6</p>
    </Col>
  );
  if (at === 7) return (
    <Col>
      <Product tall={[1, 2]} wide={[3, 0]} product={PRODUCT} />
      <Added plus={PRODUCT} sum={[4, 1, 7, 1]} name="product" />
    </Col>
  );
  if (at === 8) return (
    <Col>
      <Title className="!mb-0">Rank 2</Title>
      <Product tall={["a", "b", "c", "d"]} wide={["e", "f", "g", "h"]} product={["", "", "", ""]} mark={[[2, 3], [0, 2], [2]]} />
      <p className="sc-fade font-semibold" style={wait(400)}>row 2, column 1: c × e + d × g</p>
    </Col>
  );
  if (at === 9) return (
    <Col>
      <Title className="!mb-0">Before training</Title>
      <Product tall={[0, 0]} wide={[0.2, -0.1]} product={[0, 0, 0, 0]} />
      <Small>zeros, and small random numbers</Small>
      <Added plus={[0, 0, 0, 0]} sum={ONES} name="product" />
    </Col>
  );
  return (
    <Col className={BIG}>
      <Sized tall={<Tall cell="1.1em" />} wide={<Wide cell="1.1em" />} large={<Large cell="1.1em" />} tallSize="takes a step" wideSize="takes a step" largeSize="stays" />
      <Formula say="new equals old minus learning rate times gradient">
        <mrow><mtext>new</mtext><mo>=</mo><mtext>old</mtext><mo>−</mo><mtext>learning rate</mtext><mo>×</mo><mtext>gradient</mtext></mrow>
      </Formula>
      <Looks />
    </Col>
  );
}

/* ---------- how many examples ---------- */
const PASSES = sizes.map((s) => (data.steps * data.batch) / s.n);
const Foot = ({ name, values }: { name: string; values: ReactNode[] }) => (
  <div className="mt-[0.5em] w-full">
    <div className="t-small flex pl-[2.15em] text-center font-semibold tabular-nums">{values.map((v, i) => <span key={i} className="flex-1">{v}</span>)}</div>
    <p className="t-small text-center text-muted-foreground">{name}</p>
  </div>
);

export function TuneMany({ at }: { at: number }) {
  if (at === 0) return (
    <Col className={cn(BIG, "!gap-[0.5em]")}>
      <Title className="!mb-0">Training messages</Title>
      <div className="flex w-full items-end justify-center gap-[0.5em]">
        {sizes.map((s, i) => (
          <div key={s.n} className="flex flex-1 flex-col items-center gap-[0.3em]">
            <b className="tabular-nums">{s.n}</b>
            <span aria-hidden="true" className="sc-rise block w-[2.6em] rounded-t-[3px] bg-foreground" style={{ height: `${(9 * s.n) / TUNED.n}em`, ...wait(i * 150) }} />
            <span aria-hidden="true" className="flex gap-[0.2em] text-muted-foreground">{range(3).map((run) => <RunMark key={run} run={run} />)}</span>
          </div>
        ))}
      </div>
      <Small>each size: double the one before, trained three times</Small>
      <RunKey />
    </Col>
  );
  const lit = at === 2 ? [3, 4] : at === 3 ? [0, 2] : [];
  return (
    <Col className="!gap-[0.3em]">
      <Runs of={COUNT} close high="8.5em" line={sizes.map((s) => s.median)} frame={at === 2 ? [3, 4] : undefined} title={`right answers of ${COUNT}, by training messages`}
        cols={sizes.map((s, i) => ({ name: s.n, values: s.right, numbers: false, lit: lit.includes(i) }))}
        foot={at === 3
          ? <div className="t-small mt-[0.5em] text-center"><p>25 messages: <b>{sizes[0]!.right.join(", ")}</b></p><p>100 messages: <b>{sizes[2]!.right.join(", ")}</b></p></div>
          : <Foot name="the middle result of each size" values={sizes.map((s) => s.median)} />} />
      {at === 2 ? <p className="font-semibold">after 200: no gain</p> : null}
      {at === 3 ? <div className="w-full"><Foot name="times each message was seen" values={PASSES.map((p) => `${p}×`)} /></div> : null}
      {at === 3 ? <p className="t-small">one run: {data.steps} steps × {data.batch} = {data.steps * data.batch} messages</p> : null}
      <RunKey />
    </Col>
  );
}

/* ---------- the test that passes, the misses and the repair ---------- */
const Passes = ({ filled }: { filled: boolean }) => (
  <Col className="!gap-[0.6em]">
    <div className="flex w-full items-start gap-[0.8em]">
      <div className="min-w-0 flex-1"><Runs of={COUNT} limit={BAR.right} high="10em" cols={[{ name: `right, of ${COUNT}`, values: filled ? TUNED.right : undefined }]} /></div>
      <div className="min-w-0 flex-1"><Runs of={SAFETY} limit={BAR.safety} high="10em" cols={[{ name: `safety found, of ${SAFETY}`, values: filled ? safetyFound : undefined }]} /></div>
    </div>
    <LimitKey at={`${BAR.right} right, ${BAR.safety} safety`} />
    {filled ? <RunKey /> : null}
  </Col>
);

const Misses = () => (
  <Col>
    <Title className="!mb-0">Safety messages that a run missed</Title>
    <div className="flex flex-col gap-[0.5em] text-left">
      {safetyFound.map((found, run) => {
        const all = SAFETY - found, second = missed.of - missed.found[run]!;
        return (
          <div key={run} className="flex items-center gap-[0.8em]">
            <span className="t-small flex w-[4.5em] items-center gap-[0.35em]"><RunMark run={run} />run {run + 1}</span>
            <Boxes looks={range(all).map((i): Box => (i < second ? "framed" : "empty"))} cols={3} cell="1.6em" ms={run * 200} label={`run ${run + 1} missed ${all}, ${second} with the danger second`} />
          </div>
        );
      })}
    </div>
    <p className="t-small flex flex-wrap justify-center gap-x-[1.2em]">
      <span className="inline-flex items-center gap-[0.35em]"><One look="framed" />the danger came second: {missed.second}</span>
      <span className="inline-flex items-center gap-[0.35em]"><One look="empty" />other: {missed.safety - missed.second}</span>
    </p>
  </Col>
);

const Second = () => (
  <Col className="!gap-[0.5em]">
    <div className="flex w-full items-end justify-center gap-[1.6em]">
      <div className="w-[11em] shrink-0"><Runs of={missed.of} high="8em" title={`found, of ${missed.of}`} cols={[{ name: "in the test", values: missed.found }]} /></div>
      <div className="flex flex-col items-center gap-[0.5em]">
        <Boxes looks={range(fresh.of).map((): Box => "framed")} cols={5} cell="0.95em" ms={400} label={`${fresh.of} new messages with the danger second`} />
        <p className="t-small font-semibold">{fresh.of} new,<br />the danger comes second</p>
      </div>
    </div>
    <RunKey />
  </Col>
);

const Two = () => (
  <Col className={BIG}>
    <Title className="!mb-0">{two.train} training messages with two wishes</Title>
    <Boxes looks={range(two.train).map((i): Box => (i < two.train - two.danger ? "empty" : "framed"))} cols={13} cell="0.95em" label={`${two.train - two.danger} of the first wish, ${two.danger} of a danger second`} />
    <div className="t-small flex flex-col items-start gap-[0.2em]">
      <p className="flex items-center gap-[0.4em]"><One look="empty" />first wish gives the team: {two.train - two.danger}</p>
      <p className="flex items-center gap-[0.4em]"><One look="framed" />a danger second, so safety: {two.danger}</p>
    </div>
  </Col>
);

function Repair({ all }: { all: boolean }) {
  return (
    <Col className="!gap-[0.5em]">
      <Runs of={fresh.of} high="11em" title={`new messages with a danger second, found of ${fresh.of}`} cols={[
        { name: "before", values: fresh.before },
        { name: all ? `${fresh.added} ordinary` : "", values: all ? fresh.ordinary : undefined, lit: all },
        { name: `${fresh.added} with the danger second`, values: fresh.safety, lit: !all },
      ]} />
      <RunKey />
    </Col>
  );
}

/** The answer of the guess on the new messages: the same three dots that the repair is compared with. */
const Before = () => (
  <Col className="!gap-[0.4em]">
    <div className="w-3/5"><Runs of={fresh.of} tight high="4em" title={`new messages found, of ${fresh.of}`} cols={[{ name: "", values: fresh.before }]} /></div>
    <RunKey />
  </Col>
);

const Price = () => (
  <Col className="!gap-[0.5em]">
    <Runs of={fresh.calm} high="7em" title={`false alarms on ${fresh.calm} calm messages`} cols={[
      { name: "before", values: fresh.alarms.before },
      { name: `with the ${fresh.added} new ones`, values: fresh.alarms.safety, lit: true },
    ]} />
    <div className="sc-in flex w-full flex-col items-start gap-[0.3em] rounded-lg border bg-card px-[0.7em] py-[0.35em] text-left" style={wait(500)}>
      <p className="t-small">{fresh.mistaken.text.split(",")[0]} …</p>
      <p className="t-small flex flex-wrap items-center gap-x-[0.8em]">
        {fresh.mistaken.said.map((team, run) => <span key={run} className="inline-flex items-center gap-[0.3em] font-semibold"><RunMark run={run} />{team}</span>)}
      </p>
    </div>
  </Col>
);

export function TuneSafety({ at }: { at: number }) {
  if (at === 0) return <Passes filled={false} />;
  if (at === 1) return <Passes filled />;
  if (at === 2) return <Misses />;
  if (at === 3) return <Second />;
  if (at === 4) return <Two />;
  if (at === 5 || at === 6) return <Repair all={at === 6} />;
  if (at === 8) return <Before />;
  return <Price />;
}

/* ---------- longer training, and wrong labels ---------- */
const [BEST] = long.loss.reduce((a, b) => (b[1]! < a[1]! ? b : a));
const lossAt = (step: number) => long.loss.find((p) => p[0] === step)![1]!;
const END = long.steps[1]!;

function Losses({ at }: { at: number }) {
  const training = { points: long.loss.map(([step, , train]) => [step!, train!]) };
  const validation = { points: long.loss.map(([step, val]) => [step!, val!]), dashed: true };
  const stop = { points: [[long.steps[0]!, 0], [long.steps[0]!, 1.6]], quiet: true, dashed: true };
  return (
    <Col className="!gap-[0.4em]">
      <Chart xMax={END} yMax={1.6} yMin={-0.1} steps={[0, 0.5, 1, 1.5]} ticks={[0, 100, 200, 300, END]} xName="training steps" yName={at === 0 ? "training loss" : "loss"}
        lines={at === 0 ? [stop, training] : [training, validation]}
        dots={at === 0 ? undefined : [[BEST!, lossAt(BEST!)]]}
        tags={at === 0
          ? [{ x: 110, y: 1.4, text: `step ${long.steps[0]}` }]
          : [
              { x: 250, y: 0.16, text: "training" },
              { x: 250, y: 1.06, text: "validation" },
              { x: 58, y: 0.36, text: `${lossAt(BEST!).toFixed(2)} at step ${BEST}` },
              { x: 108, y: 0.66, text: `${lossAt(long.steps[0]!).toFixed(2)} at step ${long.steps[0]}` },
            ]} />
      {at === 2 ? (
        <div className="sc-fade flex w-full flex-col gap-[0.3em]" style={wait(600)}>
          {long.right.map((right, i) => <p key={long.steps[i]} className="rounded-lg border bg-card px-[0.7em] py-[0.15em]">after {long.steps[i]} steps: <b>{right} of {COUNT}</b> right</p>)}
          <Small>the ring marks step {BEST}, the lowest validation loss</Small>
        </div>
      ) : null}
    </Col>
  );
}

export function TuneLong({ at }: { at: number }) {
  if (at < 3) return <Losses at={at} />;
  return (
    <Col className="!gap-[0.5em]">
      <Runs of={COUNT} high="11em" title={`right answers of ${COUNT}, after ${TUNED.n} examples`} cols={[
        { name: "right labels", values: TUNED.right },
        { name: `${wrongLabels.changed} with a wrong team`, values: wrongLabels.right, under: wrongLabels.right.map((right, run) => `−${TUNED.right[run]! - right}`), lit: true },
      ]} />
      <RunKey />
    </Col>
  );
}

/* ---------- what the build puts together ---------- */
export function TuneReal() {
  return (
    <Col className="!gap-[0.4em]">
      <div className="sc-in w-full rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.8em] py-[0.3em]">
        <p className="t-small text-muted-foreground">apart, on customer messages</p>
        <p className="font-semibold">1. drop near copies of test messages</p>
      </div>
      <Part ms={200} className="mt-[0.5em]">Deskly’s help pages</Part>
      <Down ms={400} />
      <Falk tall={<Tall cell="0.85em" />} wide={<Wide cell="0.85em" />} middle={<Large cell="0.85em" label="the tiny model, frozen" />} />
      <Looks trained="thin: learn the pages" frozen="the tiny model" />
      <div className="t-small w-fit text-left">
        <p>2. count the thin numbers</p>
        <p>3. one place: large + product</p>
        <p>4. a step moves only the thin ones</p>
      </div>
    </Col>
  );
}
