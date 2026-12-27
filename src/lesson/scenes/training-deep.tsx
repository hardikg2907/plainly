import { CpuIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logits, Table } from "./parts";
import { Vec } from "./vector";
import { Bars, Formula, Frame, Mini, Note, Paper, range, Say, Title, wait } from "./shapes";
import { Tok } from "./tokens";
import { BACKOFF, BETTER, BLIND, FAR, FAR_BEFORE, GRADIENT, KNESER_NEY, LM_BEST, LM_TRAIN, LONGER, LOSS, NEAR, NEW_LOGITS, NEW_LOSS, NEW_PROBS, NUDGE, OTHER_LOSS, PAIRS, POWERS, PROBS, RATE_1, RATE_10, RATE_ONE, TOTAL, UNSEEN } from "./training.data";
import { Box, Chart, Col, Down, Hidden, Losses, one, percent, Right, signed, Start, two, Up, WIDE } from "./training-parts";

const WORDS = ["be", "arrive", "ship"], LOGITS = [2, 1, 0];
const thousands = `${Math.round(PAIRS / 1000)},000`;
const share = (x: number) => `${Math.round(x * 100)}%`;

/** A table with one column of names at the left. `lit` marks one row. */
const Sheet = ({ head, rows, lit }: { head: string[]; rows: (string | number)[][]; lit?: number }) => (
  <table className="border-separate text-center tabular-nums" style={{ borderSpacing: "0.2em" }}>
    <thead><tr>{head.map((h, i) => <th key={i} className="t-small px-[0.3em] align-bottom font-medium text-muted-foreground">{h}</th>)}</tr></thead>
    <tbody>
      {rows.map((row, r) => (
        <tr key={r} className={cn("sc-fade", lit === r && "font-semibold")} style={wait(r * 90)}>
          {row.map((cell, c) => <td key={c} className={cn("rounded-[0.25em] border bg-card px-[0.45em] py-[0.15em]", !c && "text-right", lit === r && "border-[1.5px] border-foreground bg-accent")}>{cell}</td>)}
        </tr>
      ))}
    </tbody>
  </table>
);

const Chances = ({ probs, lit }: { probs: number[]; lit: string }) => (
  <div className="w-full text-left">
    <Bars label="4em" room="3.6em" thick="1.1em" gap="0.35em" step={90} rows={WORDS.map((w, i) => ({ label: w, value: probs[i]!, text: percent(probs[i]!), tone: w === lit ? "ink" : "quiet", strong: w === lit }))} />
  </div>
);

export function TrCount({ at }: { at: number }) {
  if (at === 0) {
    return (
      <Col>
        <p className="t-small text-muted-foreground">Say this is counted from your text</p>
        <Sheet head={["after", "order", "lamp", "will"]} rows={[["your", 6, 2, 0], ["lamp", 0, 0, 5], ["the", 3, 4, 0]]} />
        <Note>each number: how often this next token came</Note>
      </Col>
    );
  }
  if (at === 1) {
    return (
      <Col>
        <Sheet head={["after", "order", "lamp", "together"]} rows={[["your", 6, 2, 8]]} />
        <Down />
        <div className="w-full max-w-[18em] text-left"><Bars label="4em" room="3em" thick="1.2em" gap="0.35em" rows={[{ label: "order", value: 6 / 8, text: "75%", strong: true }, { label: "lamp", value: 2 / 8, text: "25%", tone: "quiet" }]} /></div>
      </Col>
    );
  }
  if (at === 2) {
    return (
      <Col className="!flex-row justify-center gap-[0.8em]">
        <Tok t="the" on />
        <Right />
        <ul className="flex max-w-[14em] flex-wrap gap-[0.3em] text-left">{["lamp", "order", "price", "box", "page", "model", "day", "shop", "answer", "parcel", "return", "…"].map((w, i) => <li key={w} className="sc-fade" style={wait(i * 50)}><Tok t={w} /></li>)}</ul>
      </Col>
    );
  }
  if (at === 3) {
    return (
      <Col>
        <Sheet head={["after", "order", "lamp", "will"]} rows={[["your", 6, 2, 0], ["track your", 4, 0, 0], ["is your", 1, 2, 0], ["where is your", 1, 0, 0], ["check your", 0, 0, 0], ["on your", 0, 0, 0]]} />
        <Note>Say these counts. One row for each group, and many more rows: ⋮</Note>
      </Col>
    );
  }
  if (at === 4) {
    return (
      <Col className="!flex-row items-center justify-center gap-[1.5em]">
        <div className="flex flex-col items-center gap-[0.3em]">{range(3).map((i) => <Mini key={i} title="Lesson" className="w-[8em] text-left" />)}<span className="t-small">counted: {thousands} tokens</span></div>
        <div className="flex flex-col items-center gap-[0.3em]"><Paper title="Document parsing" tag="kept aside" className="max-w-[11em] text-left"><span className="flex items-center gap-[0.25em]"><span aria-hidden="true">…</span><Hidden /><span className="rounded border-[1.5px] border-foreground bg-accent px-[0.4em] font-semibold">?</span><span aria-hidden="true">…</span></span></Paper><span className="t-small">one position marked</span></div>
      </Col>
    );
  }
  if (at <= 6) {
    const rows = [{ label: "1 token before", value: NEAR, text: share(NEAR), strong: at === 5 }, { label: `${FAR_BEFORE} tokens before`, value: FAR, text: share(FAR), strong: true }].slice(0, at - 4);
    return (
      <Col>
        <p className="t-small text-muted-foreground">positions of the lesson with a group that was never counted</p>
        <div className="w-full text-left"><Bars label="8em" room="3em" thick="1.3em" gap="0.6em" rows={rows} /></div>
        <Note>a full bar would be all positions</Note>
      </Col>
    );
  }
  return (
    <Col>
      <Sheet head={["4 tokens before", "next", "count", "probability"]} rows={[[UNSEEN.slice(0, -1).join(" "), UNSEEN.at(-1)!, 0, "0%"]]} lit={0} />
      <Down />
      <Paper tag="in the lesson “Document parsing”" className="text-left">… {UNSEEN.join(" ")} …</Paper>
      <Say tone="bad" ms={400}>“impossible” is wrong</Say>
    </Col>
  );
}

const count3 = ["counts for 2 tokens before", "counts for 1 token before", "counts for no token before"];
export function TrShare({ at }: { at: number }) {
  if (at === 0) {
    return (
      <Col>
        <p className="t-small text-muted-foreground">Say the long group was never counted</p>
        <Sheet head={["after", "count of “order”"]} rows={[["check your", 0]]} />
        <Down />
        <p className="font-semibold">use a shorter group instead</p>
        <Sheet head={["after", "count of “order”"]} rows={[["your", 6]]} lit={0} />
      </Col>
    );
  }
  if (at === 1) {
    return (
      <Col className="gap-[0.4em]">
        {count3.map((t, i) => <Box key={t} className="w-full max-w-[17em]" ms={i * 150}>{t}</Box>)}
        <Down />
        <Box on ms={450}>one probability</Box>
        <p className="sc-in font-semibold" style={wait(650)}>validation loss {one(BACKOFF)}</p>
      </Col>
    );
  }
  if (at === 2) {
    const rows: [string, number, string?, boolean?][] = [["blind guess", BLIND], ["up to 2 tokens", BACKOFF, undefined, true], ...LONGER.map(([before, loss]): [string, number] => [`up to ${before}`, loss!])];
    return <Col><Losses name="counting, loss on “Document parsing”: a shorter bar is better" rows={rows} /></Col>;
  }
  if (at <= 4) {
    const rows: [string, number, string?, boolean?][] = [["blind guess", BLIND], ["counting, mixed", BACKOFF]];
    if (at >= 3) rows.push(["small transformer", LM_BEST, undefined, at === 3], ["other settings", BETTER, undefined, at === 3]);
    if (at >= 4) rows.push(["better counting", KNESER_NEY, undefined, true]);
    return <Col><Losses name="validation loss on “Document parsing”: a shorter bar is better" rows={rows} /></Col>;
  }
  if (at === 5) {
    return (
      <Col>
        <Paper tag="a new sentence" className="w-full max-w-[18em] border-foreground text-left">The parcel for my sister is late.</Paper>
        <div className="flex w-full max-w-[18em] flex-col gap-[0.3em] border-t pt-[0.6em] text-left"><p className="t-small text-muted-foreground">training text</p>{["The parcel is late.", "My order is late.", "A gift for my sister."].map((t) => <Paper key={t} className="!py-[0.3em]">{t}</Paper>)}</div>
        <Note>no line there is the same</Note>
      </Col>
    );
  }
  if (at === 6) {
    return (
      <Col>
        <Paper className="w-full max-w-[16em] text-left">The parcel is late.</Paper>
        <Paper className="w-full max-w-[16em] text-left">The package is late.</Paper>
        <Down />
        <Frame name="the same parameters" className="text-center [&>p]:justify-center"><div className="flex gap-[0.6em]"><Table seed={2} /><Table seed={5} /></div></Frame>
      </Col>
    );
  }
  if (at === 7) {
    return (
      <Col className="gap-[1em]">
        <p className="t-small text-muted-foreground">in a transformer: vectors that are near</p>
        <div className="flex justify-center gap-[1.5em]">{([["parcel", [3, 1, 0, 2]], ["package", [3, 1, 1, 2]]] as const).map(([t, of]) => <span key={t} className="flex flex-col items-center gap-[0.3em]"><Tok t={t} /><Vec of={[...of]} /></span>)}</div>
        <div className="flex flex-col items-center gap-[0.4em] border-t pt-[0.8em]"><p className="t-small text-muted-foreground">in a count table: two rows that share nothing</p><Sheet head={["after", "is", "was"]} rows={[["parcel", 4, 1], ["package", 0, 0]]} /></div>
      </Col>
    );
  }
  return (
    <Col className="!flex-row items-end justify-center gap-[1.5em]">
      <div className="flex w-[7em] flex-col items-center gap-[0.4em]"><span aria-hidden="true" className="block size-[0.7em] bg-foreground" /><span className="t-small">Say this square is our text</span></div>
      <div className="flex flex-col items-center gap-[0.4em]"><span role="img" aria-label="an area that goes on past the picture" className="sc-fade block h-[11em] w-[13em]" style={{ backgroundImage: "linear-gradient(to bottom right, color-mix(in srgb, var(--foreground) 60%, transparent), transparent)" }} /><span className="t-small max-w-[13em]">then a large model’s text goes far past this area</span></div>
    </Col>
  );
}

const Probabilities = () => <Chances probs={PROBS} lit="arrive" />;
/** The three points that the words name: probability in percent, and its loss. */
const COSTS = [1, 50, 100].map((p) => [p, -Math.log(p / 100)]);
const curve = (f: (p: number) => number) => range(100).map((i) => [i + 1, f((i + 1) / 100)]);
const EQUAL = ({ n }: { n: number }) => <span role="img" aria-label={`${n} bars of the same height`} className="flex h-[3em] items-end justify-center gap-[2px]">{range(n).map((i) => <i key={i} className="block h-full w-[0.3em] rounded-[1px] bg-foreground/55" />)}</span>;

export function TrHand({ at }: { at: number }) {
  if (at === 0) return <Col className="max-w-[22em]"><Logits /></Col>;
  if (at === 1) {
    return (
      <Col className="max-w-[22em]">
        <p className="t-small text-muted-foreground">e to each logit</p>
        <div className="w-full text-left"><Bars label="8.5em" room="3em" thick="1.2em" gap="0.35em" step={90} rows={WORDS.map((w, i) => ({ label: `${w}, logit ${LOGITS[i]}`, value: POWERS[i]! / POWERS[0]!, text: i === 2 ? "1" : two(POWERS[i]!), tone: "quiet" }))} /></div>
      </Col>
    );
  }
  if (at === 2) return <Col className="max-w-[22em]"><Note>each one divided by {two(TOTAL)}</Note><Chances probs={PROBS} lit="" /></Col>;
  if (at === 3) return <Col className="max-w-[22em]"><Probabilities /><p className="sc-in font-semibold tabular-nums" style={wait(500)}>loss = −ln {PROBS[1]!.toFixed(3)} = {two(LOSS)}</p></Col>;
  if (at === 4) {
    return (
      <Col className="text-[1.15em] tabular-nums">
        <p>e<sup>−{two(LOSS)}</sup> = {PROBS[1]!.toFixed(3)}</p>
        <Note>so</Note>
        <p className="sc-in font-semibold" style={wait(300)}>ln {PROBS[1]!.toFixed(3)} = −{two(LOSS)}</p>
      </Col>
    );
  }
  if (at === 5) {
    return (
      <div className={WIDE}>
        <Chart xMax={100} ticks={[0, 50, 100]} xName="probability of the right token, in %" dots={COSTS} lines={[{ points: curve((p) => -Math.log(p)) }, { points: curve((p) => 1 - p), dashed: true }]}
          tags={[{ x: 5, y: 4.7, text: "4.6" }, { x: 12, y: 3.2, text: "−ln p" }, { x: 35, y: 2.2, text: "dashed: 1 − p" }, { x: 53, y: 1.15, text: "0.69" }, { x: 100, y: 0.45, text: "0", end: true }]} />
      </div>
    );
  }
  if (at === 6) {
    return (
      <Col>
        <Formula say="loss equals minus ln p" className="!text-[2em]"><mi>loss</mi><mo>=</mo><mo>−</mo><mi>ln</mi><mi>p</mi></Formula>
        <p className="tabular-nums">“arrive”: −ln {PROBS[1]!.toFixed(3)} = {two(LOSS)}</p>
        <Note>cross-entropy loss</Note>
      </Col>
    );
  }
  if (at === 7) {
    return (
      <Col>
        <EQUAL n={12} />
        <Note>V tokens, each with the probability 1 ÷ V</Note>
        <p className="sc-in font-semibold" style={wait(400)}>loss = ln V</p>
      </Col>
    );
  }
  const loss = one(LM_BEST), many = Math.round(Math.exp(Number(loss)));
  return (
    <Col>
      <p className="font-semibold">loss {loss}</p>
      <Down />
      <p className="sc-in tabular-nums" style={wait(250)}>e<sup>{loss}</sup> ≈ {many}: the perplexity</p>
      <Down />
      <EQUAL n={many} />
      <Note>{many} equally likely tokens</Note>
    </Col>
  );
}

const PER = [NUDGE[0]! / 0.01, NUDGE[1]! / 0.01, NUDGE[2]! / 0.01];
const lossNow = <p className="font-semibold tabular-nums">loss {two(LOSS)}</p>;
const plus = (x: number) => `${x > 0 ? "+" : "−"}${Math.abs(x).toFixed(4)}`;
export function TrNudge({ at }: { at: number }) {
  const rows = (cells: (i: number) => (string | number)[]) => WORDS.map((w, i) => [w, ...cells(i)]);
  if (at === 0) return <Col><Sheet head={["token", "logit", "try"]} rows={rows((i) => [LOGITS[i]!, "+ or −"])} />{lossNow}</Col>;
  if (at === 1) return <Col><Sheet head={["token", "logit", "change of the loss"]} rows={rows((i) => (i === 1 ? ["1 → 1.01", plus(NUDGE[1]!)] : [LOGITS[i]!, ""]))} lit={1} />{lossNow}<Note>“arrive” up by 0.01: the loss falls</Note></Col>;
  if (at === 2) return <Col><Sheet head={["token", "added", "change of the loss"]} rows={rows((i) => ["+0.01", plus(NUDGE[i]!)])} />{lossNow}<Note>+ means that the loss rises</Note></Col>;
  if (at <= 4) return <Col><Sheet head={["token", "change of the loss", at === 4 ? "gradient" : "for each 1 added"]} rows={rows((i) => [plus(NUDGE[i]!), signed(two(PER[i]!))])} /><Note>change of the loss ÷ 0.01</Note></Col>;
  if (at === 5) return <Col><Sheet head={["token", "probability", "wanted"]} rows={rows((i) => [PROBS[i]!.toFixed(3), i === 1 ? 1 : 0])} lit={1} /><Note>gradient = probability − wanted</Note></Col>;
  return <Col><Sheet head={["token", "probability", "wanted", "gradient"]} rows={rows((i) => [PROBS[i]!.toFixed(3), i === 1 ? 1 : 0, signed(GRADIENT[i]!.toFixed(3))])} lit={1} /></Col>;
}

const WAY = ["↓ down", "↑ up", "↓ down"];
export function TrMove({ at }: { at: number }) {
  if (at <= 1) {
    return (
      <Col>
        {at ? <p className="sc-in font-semibold">learning rate = 1</p> : null}
        <Sheet head={["token", "logit", "gradient", "move"]} rows={WORDS.map((w, i) => [w, LOGITS[i]!, signed(GRADIENT[i]!.toFixed(3)), WAY[i]!])} />
      </Col>
    );
  }
  if (at === 2) return <Col><p className="font-semibold">learning rate = 1</p><Sheet head={["token", "old logit", "gradient", "new logit"]} rows={WORDS.map((w, i) => [w, LOGITS[i]!, signed(GRADIENT[i]!.toFixed(3)), signed(NEW_LOGITS[i]!.toFixed(3))])} /></Col>;
  if (at === 3) {
    return (
      <Col className="max-w-[22em]">
        <p className="t-small text-muted-foreground">before the step</p>
        <Chances probs={PROBS} lit="arrive" />
        <p className="t-small text-muted-foreground">after the step</p>
        <Chances probs={NEW_PROBS} lit="arrive" />
        <p className="sc-in font-semibold tabular-nums" style={wait(500)}>loss {two(LOSS)} → {two(NEW_LOSS)}</p>
      </Col>
    );
  }
  return (
    <Col>
      <p className="text-[1.15em] font-semibold">new = old − learning rate × gradient</p>
      <p className="sc-in tabular-nums" style={wait(300)}>“arrive”: {NEW_LOGITS[1]!.toFixed(3)} = 1 − 1 × ({signed(GRADIENT[1]!.toFixed(3))})</p>
    </Col>
  );
}

const Sentences = () => (
  <div className="flex w-full flex-col items-center gap-[0.5em]">
    {["arrive", "be"].map((next) => <p key={next} className="flex flex-wrap items-center justify-center gap-[0.3em]"><Start words={["Your", "lamp", "will"]} /><Right /><Tok t={next} on /></p>)}
  </div>
);
export function TrLarge({ at }: { at: number }) {
  if (at === 0) {
    return (
      <Col>
        <p className="t-small text-muted-foreground">probability of “arrive” after the one step</p>
        <div className="w-full text-left"><Bars label="7em" room="4.6em" thick="1.3em" gap="0.6em" rows={[{ label: "rate 1", value: RATE_1, text: percent(RATE_1) }, { label: "rate 10", value: RATE_10, text: `${(RATE_10 * 100).toFixed(2)}%`, strong: true }]} /></div>
      </Col>
    );
  }
  if (at === 1) return <Col><p className="t-small text-muted-foreground">Say the text has both</p><Sentences /></Col>;
  return (
    <Col>
      <Sentences />
      <Down />
      <Note>Say this row is in your table: both places use it</Note>
      <Sheet head={["after", "be", "arrive", "ship"]} rows={[["will", ...LOGITS]]} />
      <p className="sc-in font-semibold tabular-nums" style={wait(400)}>before the step, at “be”: loss {two(OTHER_LOSS)}</p>
    </Col>
  );
}

const Layer = ({ name, seed, on }: { name: string; seed: number; on?: boolean }) => (
  <p className={cn("flex w-full max-w-[18em] flex-wrap items-center justify-between gap-[0.6em] rounded-lg border bg-card px-[0.7em] py-[0.2em]", on && "border-[1.5px] border-foreground")}><b>{name}</b><Table seed={seed} /></p>
);
/** What three guesses of a batch ask of one parameter table, as arrows, and their mean. */
const PULLS = [[30, -18], [28, 20], [2, 16]];
const MEAN_PULL = [0, 1].map((k) => PULLS.reduce((sum, p) => sum + p[k]!, 0) / PULLS.length);
const Arrow = ({ to, wide, dashed }: { to: number[]; wide?: boolean; dashed?: boolean }) => {
  const [x, y] = to as [number, number], a = Math.atan2(y, x), head = (turn: number) => `${x - 4 * Math.cos(a + turn)},${y - 4 * Math.sin(a + turn)}`;
  return <g className="sc-fade stroke-foreground" style={wait(wide ? 500 : 100)} strokeWidth={wide ? 1.6 : 0.7} strokeDasharray={dashed ? "2 1.4" : undefined} fill="none"><path d={`M0 0L${x} ${y}`} /><path d={`M${head(0.5)}L${x} ${y}L${head(-0.5)}`} strokeDasharray="none" /></g>;
};

export function TrLayers({ at }: { at: number }) {
  if (at === 0) return <Col><p className="t-small text-muted-foreground">the table: its numbers are the logits</p><Sheet head={["after", "be", "arrive", "ship"]} rows={[["lamp", 0, 0, 0], ["will", 2, 1, 0], ["your", 0, 0, 0]]} lit={1} /></Col>;
  if (at <= 3) {
    // The logits come out above the last layer, as in the lesson before. The way back from the loss goes down.
    return (
      <Col className="gap-[0.4em]">
        {at === 1 ? <><Sheet head={WORDS} rows={[LOGITS]} /><p className="t-small text-muted-foreground">logits come out at the end</p><Up /></> : null}
        {at === 2 ? <><p className="font-semibold">loss</p><Down /></> : null}
        <Frame name="Transformer" className="w-full max-w-[18em] [&>p]:justify-center">
          <div className="flex flex-col items-center gap-[0.35em]">
            <Layer name="last layer" seed={1} on />
            {at === 2 ? <Down /> : <span className="text-muted-foreground">⋮</span>}
            <Layer name="layer 1" seed={3} on />
          </div>
        </Frame>
        {at === 3 ? <p className="sc-in font-semibold" style={wait(300)}>in each layer: old − learning rate × gradient</p> : null}
        {at === 2 ? <Note>backpropagation: a gradient for each parameter, from the loss backwards</Note> : null}
      </Col>
    );
  }
  if (at === 4) {
    return (
      <Col>
        <svg viewBox="-8 -30 50 52" role="img" aria-label="Three thin arrows in different ways, and one thick arrow in their mean way." className="w-[14em]">
          {PULLS.map((p) => <Arrow key={p.join()} to={p} dashed />)}
          <Arrow to={MEAN_PULL} wide />
        </svg>
        <Note>dashed: what each of 3 guesses asks. Solid: their mean, which the step takes.</Note>
      </Col>
    );
  }
  if (at === 5) {
    return (
      <Col>
        <Paper title="PyTorch" className="w-full max-w-[16em] text-left">calculates the gradients</Paper>
        <Paper title="Transformers" className="w-full max-w-[16em] text-left">has a ready training loop</Paper>
      </Col>
    );
  }
  return (
    <div className={WIDE}>
      <Chart xMax={300} yMax={180} ticks={[0, 100, 200, 300]} xName="training steps" yName="training loss of the small transformer" level={[100]} lines={[{ points: LM_TRAIN.slice(0, 4) }, { points: RATE_ONE }]}
        tags={[{ x: 8, y: 108, text: "100" }, { x: 300, y: 150, text: "rate 1", end: true }, { x: 300, y: 16, text: "rate 0.003", end: true }]} />
    </div>
  );
}

export function TrSize({ at }: { at: number }) {
  if (at === 0) {
    return (
      <Col className="gap-[1em] text-left">
        <Title className="!mb-0">Tokens of training text</Title>
        <div className="w-full"><p>our small transformer: <b>{thousands}</b></p><span className="block h-[1.3em] w-full border-l-[1.5px] border-muted-foreground" /><p className="t-small text-muted-foreground">too short to see on this scale</p></div>
        <div className="w-full"><p>DeepSeek-V3: <b>14.8 trillion</b></p><span aria-hidden="true" className="sc-bar block h-[1.3em] w-full rounded-[2px] bg-foreground" /></div>
      </Col>
    );
  }
  if (at === 1) {
    return (
      <Col>
        <span role="img" aria-label="64 chip signs" className="grid grid-cols-16 gap-[0.15em]">{range(64).map((i) => <CpuIcon key={i} aria-hidden="true" className="sc-fade size-[1.1em] text-muted-foreground" style={wait(i * 8)} />)}</span>
        <p className="font-semibold">2,048 chips</p>
        <Note>one sign is 32 chips</Note>
        <Down />
        <p className="flex items-center gap-[0.4em]"><Box>guess</Box><Right /><Box>loss</Box><Right /><Box>step</Box></p>
        <Note>the same loop, again and again</Note>
      </Col>
    );
  }
  return (
    <Col>
      <Box>a finished base model</Box>
      <Down />
      <Box on>fine-tuning</Box>
      <Note>watch its training loss and its validation loss</Note>
    </Col>
  );
}
