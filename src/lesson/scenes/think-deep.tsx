import { CodeIcon, CpuIcon, UserRoundIcon } from "lucide-react";
import { useId, type CSSProperties, type ReactNode } from "react";
import { STACKED, useMedia } from "@/lib/media";
import { cn } from "@/lib/utils";
import { Json } from "./api-parts";
import { Down } from "./parts";
import { Bars, Formula, now, Say, Title, wait } from "./shapes";
import { Sketch } from "./sketch";
import { EACH, EMPTY, KIND_NAMES, LAMP_SECONDS, LIMITS, LONG, LONGEST, OTHER, OURS, OURS_EACH, OURS_LIMIT, OURS_RUN, SUM, SUM_A, SUM_B, SUM_C, THOUGHT_BY_KIND, TRIES } from "./think.data";
import { Answer, Box, Cells, Col, Field, Grid, Looks, Named, Small, WallKey, WAY_FILL, type BarWay } from "./think-parts";

const n = (x: number) => x.toLocaleString("en-US");
/** A bar to a share of 100, from 0. With `track` the whole of 100 is drawn behind each bar. */
const Shares = ({ rows, label = "8em", ms = 0, track }: { rows: { name: string; share: number; text: string; strong?: boolean; way?: BarWay }[]; label?: string; ms?: number; track?: boolean }) => (
  <div className={cn("text-left", track ? "w-fit" : "w-full")}><Bars label={label} room="4.5em" thick="1.3em" gap="0.5em" step={250} ms={ms} track={track} rows={rows.map((r) => ({ label: r.name, value: r.share / 100, text: r.text, tone: r.strong ? "ink" : "quiet", strong: r.strong, fill: r.way && WAY_FILL[r.way] }))} /></div>
);
const Card = ({ title, children, className, ms }: { title: ReactNode; children?: ReactNode; className?: string; ms?: number }) => (
  <div className={cn("w-full rounded-lg border bg-card px-[0.8em] py-[0.5em] text-left", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <p className="t-small font-semibold">{title}</p>
    {children}
  </div>
);

/* ---------- why not only ask for steps ---------- */
const EQUATION = `${SUM_A} + ${SUM_B} + ${SUM_C} = ${SUM.answer}`;
export function ThinkWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <div className="w-full rounded-lg border bg-card px-[0.9em] py-[0.6em] text-left">
        <p>{SUM.question}</p>
        <p {...now(true)} className="sc-in mt-[0.4em] rounded border-[1.5px] border-foreground bg-accent px-[0.4em] font-semibold" style={wait(400)}>Let’s think step by step.</p>
      </div>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Title className="!mb-0">School math, one large model, 2022</Title>
      <Shares track rows={[{ name: "without the line", share: 10, text: "about 10%", way: "only" }, { name: "with it", share: 41, text: "about 41%", strong: true, way: "steps" }]} />
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Card title="say: an equation"><p className="font-mono">{EQUATION}</p></Card>
      <Card title="dots, as many as the equation has characters" ms={500}><p className="font-mono">{".".repeat(EQUATION.length)}</p></Card>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <div className="grid w-full grid-cols-3 items-start">
        {["no extra text", "dots", "steps after the answer"].map((name, i) => (
          <div key={name} className="flex flex-col items-center gap-[0.3em]">
            <span className="flex w-full justify-center border-b-[1.5px] border-muted-foreground"><span className="sc-rise block h-[6em] w-[2.6em] rounded-t-[3px] bg-foreground/60" style={wait(i * 200)} /></span>
            <span className="t-small px-[0.3em]">{name}</span>
          </div>
        ))}
      </div>
      <Small ms={700}>about the same in the tests of Wei and others, 2022</Small>
    </Col>
  );
  return (
    <Col className="!gap-[0.45em]">
      <Card title="first: ask for steps">
        <p className="t-small">one line in the prompt, the same model and price</p>
      </Card>
      <Down ms={300} />
      <Card title="then, where that is not enough: a reasoning model" ms={450}>
        <p className="t-small">costs more, and also checks its steps</p>
      </Card>
    </Col>
  );
}

/* ---------- the price, by hand ---------- */
// The call of the calculation by hand: the same example values as the words.
const IN = 400, THOUGHT = 800, SAID = 50, PRICE_IN = 1, PRICE_OUT = 5, SPEED = 50;
const euros = (output: number) => (IN * PRICE_IN + output * PRICE_OUT) / 1_000_000;
const WITH = euros(THOUGHT + SAID), WITHOUT = euros(SAID);
const TEN = 10;
export function ThinkHand({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!max-w-[30em]">
      <Named name={`input: ${IN} tokens`}><Cells runs={[{ look: "in", n: IN }]} columns={20} cell={0.6} per={TEN} label={`${IN} input tokens`} /></Named>
      <Named name={`thinking: ${THOUGHT}`}><Cells runs={[{ look: "think", n: THOUGHT }]} columns={20} cell={0.6} per={TEN} label={`${THOUGHT} thinking tokens`} ms={250} /></Named>
      <Named name={`answer: ${SAID}`}><Cells runs={[{ look: "out", n: SAID }]} columns={20} cell={0.6} per={TEN} label={`${SAID} answer tokens`} ms={500} /></Named>
      <Small>one box: {TEN} tokens</Small>
    </Col>
  );
  if (at === 1) return (
    <Col className="!max-w-[30em]">
      <Named name={`${IN} input tokens × ${PRICE_IN} euro`}><Cells runs={[{ look: "in", n: IN }]} columns={20} cell={0.6} per={TEN} label={`${IN} input tokens`} /></Named>
      <Named name={`${THOUGHT + SAID} output tokens × ${PRICE_OUT} euros`}>
        <div {...now(true)} className="rounded-lg border-[1.5px] border-foreground p-[0.4em]">
          <Cells runs={[{ look: "think", n: THOUGHT }, { look: "out", n: SAID }]} columns={20} cell={0.6} per={TEN} label={`${THOUGHT} thinking and ${SAID} answer tokens`} />
        </div>
      </Named>
      <Small>a million tokens at each price · one box: {TEN} tokens</Small>
      <Looks names={{ in: "input", think: "thinking", out: "answer" }} />
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Formula say={`${IN} times ${PRICE_IN} plus ${THOUGHT + SAID} times ${PRICE_OUT}, divided by 1,000,000, is ${WITH} euros`} ms={0}>
        <mfrac><mrow><mn>{IN}</mn><mo>×</mo><mn>{PRICE_IN}</mn><mo>+</mo><mn>{THOUGHT + SAID}</mn><mo>×</mo><mn>{PRICE_OUT}</mn></mrow><mn>1,000,000</mn></mfrac>
      </Formula>
      <p className="sc-in text-[1.5em] font-semibold" style={wait(500)}>= {WITH} euros</p>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Title className="!mb-0">One call, in euros</Title>
      <Shares label="7em" rows={[{ name: "with thinking", share: 100, text: String(WITH), strong: true, way: "thinking" }, { name: "without", share: (100 * WITHOUT) / WITH, text: String(WITHOUT), way: "only" }]} />
      <Small ms={700}>about {Math.round(WITH / WITHOUT)} times less without</Small>
    </Col>
  );
  return (
    <Col>
      <Title className="!mb-0">Waiting, at {SPEED} tokens a second</Title>
      <Shares label="7em" rows={[{ name: `${THOUGHT + SAID} tokens`, share: 100, text: `${(THOUGHT + SAID) / SPEED} s`, strong: true, way: "thinking" }, { name: `${SAID} tokens`, share: (100 * SAID) / (THOUGHT + SAID), text: `${SAID / SPEED} s`, way: "only" }]} />
    </Col>
  );
}

/* ---------- when the limit comes first ---------- */
/** One bar for a limit, with its parts from the left. `past` is what would still come. A `long` limit takes the room of `past` too. */
const Limit = ({ parts, past, name, note, long }: { parts: { look: "think" | "out"; share: number; text: string }[]; past?: string; name: string; note?: ReactNode; long?: boolean }) => (
  <div className="w-full text-left">
    <p className="t-small font-semibold">{name}</p>
    <div className="flex items-start gap-[0.3em]">
      <div className="min-w-0 flex-1">
        <div className="relative flex h-[2.4em] overflow-hidden rounded-[0.3em] border-[2px] border-foreground">
          {parts.map((p, i) => (
            <span key={p.text} className={cn("sc-bar flex items-center justify-center border-r border-background", p.look === "out" ? "bg-foreground text-background" : "")} style={{ width: `${p.share}%`, ...(p.look === "think" ? WAY_FILL.thinking : null), ...wait(i * 400) } as CSSProperties}>
              <b className={cn("t-small rounded px-[0.2em] whitespace-nowrap", p.look === "think" && "bg-card")}>{p.text}</b>
            </span>
          ))}
        </div>
        {note}
      </div>
      {long ? null : <span className={cn("sc-fade t-small w-[7.2em] shrink-0 self-center rounded-[0.3em] px-[0.4em] py-[0.2em] whitespace-nowrap text-muted-foreground", past ? "border border-dashed border-muted-foreground" : "invisible")} style={wait(700)}>{past}</span>}
    </div>
  </div>
);

/** The long runs as bars, one for each question, to one scale. A limit is a line across them. */
const TOP = Math.max(LONGEST, LIMITS.at(-1)!) * 1.04;
function Runs({ cut, lines }: { cut?: number; lines?: number[] }) {
  // The room at the right is for the names of the limits. A cut chart stands under an explanation, so it is lower.
  const stacked = useMedia(STACKED);
  const teeth = useId();
  const W = 268, H = cut ? (stacked ? 76 : 110) : 190, floor = H + 22, step = W / LONG.length;
  const y = (tokens: number) => floor - (tokens / TOP) * H;
  const kinds = KIND_NAMES.map((kind) => ({ kind, from: LONG.findIndex((r) => r.kind === kind), count: LONG.filter((r) => r.kind === kind).length }));
  const longest = LONG.findIndex((r) => r.thought === LONGEST);
  return (
    <div className="w-full">
    <Sketch view={{ width: 340, height: floor + 34 }} label={cut ? `Thinking tokens of ${EACH} runs, with a line at ${n(cut)}. Bars that reach it are cut and have no answer.` : `Thinking tokens of ${EACH} runs, one bar each. The longest has ${n(LONGEST)}.`}>
      {(text) => (
        <g transform={lines ? undefined : "translate(36 0)"}>
          {/* The triangles of one thinking token, as wide as a bar and standing on its foot. */}
          <pattern id={teeth} patternUnits="userSpaceOnUse" x={2} y={floor} width={step} height={step - 3}><path d={`M0 0V${step - 3}H${step - 3}Z`} className="fill-foreground" /></pattern>
          {LONG.map((r, i) => {
            const x = i * step + 2, w = step - 3;
            const gone = cut !== undefined && r.thought + 4 >= cut;
            return (
              <g key={i}>
                <rect x={x} y={y(gone ? cut! : r.thought)} width={w} height={floor - y(gone ? cut! : r.thought)} fill={`url(#${teeth})`} className="sc-rise stroke-foreground" strokeWidth={0.6} style={wait(i * 20)} />
                {cut !== undefined && r.cut ? <circle cx={x + w / 2} cy={floor + 7} r={2.6} className="sc-fade fill-none stroke-bad" strokeWidth={1.6} style={wait(700)} /> : null}
                {gone ? <rect x={x + 0.5} y={y(r.thought)} width={w - 1} height={Math.max(0, y(cut!) - y(r.thought))} className="sc-fade fill-none stroke-muted-foreground" strokeDasharray="3 2" style={wait(500)} /> : null}
                {gone ? <path d={`M${x + 1} ${floor + 4}l${w - 2} 6M${x + w - 1} ${floor + 4}l${2 - w} 6`} className="sc-fade stroke-bad" strokeWidth={2} style={wait(700)} /> : null}
              </g>
            );
          })}
          <path d={`M0 ${floor}H${W}`} className="stroke-muted-foreground" />
          {kinds.map((k) => <text key={k.kind} x={(k.from + k.count / 2) * step} y={floor + 24} textAnchor="middle" className="fill-muted-foreground" fontSize={text(11)}>{k.kind}</text>)}
          {cut === undefined && !lines ? <text x={Math.min(W - 4, (longest + 0.5) * step)} y={y(LONGEST) - 5} textAnchor="end" className="fill-foreground" fontSize={text(11)} fontWeight={600}>longest: {n(LONGEST)}</text> : null}
          {cut ? (
            <g className="sc-fade" style={wait(300)}>
              <path d={`M0 ${y(cut)}H${W}`} className="stroke-bad" strokeWidth={2} strokeDasharray="6 3" />
              <text x={4} y={y(cut) - 5} className="fill-bad" fontSize={text(11)} fontWeight={600}>limit {n(cut)}</text>
            </g>
          ) : null}
          {lines?.map((limit, i) => (
            <g key={limit} className="sc-fade" style={wait(200 + i * 200)}>
              <path d={`M0 ${y(limit)}H${W}`} className="stroke-bad" strokeWidth={limit === 1024 ? 2 : 1.2} strokeDasharray="6 3" />
              <text x={W + 4} y={y(limit) + 4} className="fill-bad" fontSize={text(11)} fontWeight={600}>{n(limit)}: {EMPTY[i]}</text>
            </g>
          ))}
          {lines ? <text x={W + 4} y={y(LIMITS.at(-1)!) - 12} className="fill-muted-foreground" fontSize={text(11)}>limit: empty</text> : null}
        </g>
      )}
    </Sketch>
    </div>
  );
}

export function ThinkLimit({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Limit long name="max output tokens" parts={[{ look: "think", share: 100, text: "all thinking" }]} />
      <Say tone="bad" ms={600}>no answer</Say>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Limit name="limit 1,000, thinks for 800" parts={[{ look: "think", share: 80, text: "800 thinking" }, { look: "out", share: 20, text: "200" }]} />
      <Limit name="limit 1,000, needs 1,200" parts={[{ look: "think", share: 100, text: "1,000 of thinking" }]} past="200 more, cut" />
      <Say tone="bad" ms={900}>no answer begins</Say>
    </Col>
  );
  if (at === 2) return (
    <Col className="!max-w-[30em]">
      <Title className="!mb-0">Thinking tokens, one bar for each question</Title>
      <Runs />
      <Small>{OTHER}, several steps, first run</Small>
    </Col>
  );
  return (
    <div className="mx-auto w-full max-w-[26em] min-[900px]:max-w-none">
      <Runs cut={1024} />
      <p className="t-small mt-[0.3em] text-center text-muted-foreground">under a bar: ✕ empty reply · ○ answer cut</p>
    </div>
  );
}

/* ---------- an empty reply ---------- */
export function ThinkEmpty({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!max-w-[32em]">
      <Title className="!mb-0">Empty replies of {EACH}, by limit</Title>
      <Runs lines={LIMITS} />
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Json title={`a reply of ${OTHER}, limit 1,024`} fields={[{ name: "thinking", value: '"Okay, let’s see. …"' }, { name: "content", value: '""', lit: true }, { name: "eval_count", value: "1024", lit: true }, { name: "done_reason", value: '"length"', lit: true }]} />
      <Small>you pay for all {n(1024)} tokens</Small>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Title className="!mb-0">{OURS}, {OURS_RUN} questions with several steps, limit {n(OURS_LIMIT)}</Title>
      <Grid cols={5} label={`${OURS_EACH.filter((x) => x === null).length} of ${OURS_EACH.length} empty`} className="[--cell:2.2em]">
        {OURS_EACH.map((ok, i) => (ok === null
          ? <i key={i} className="sc-fade grid size-[var(--cell)] place-items-center rounded-[2px] border border-dashed border-muted-foreground not-italic text-muted-foreground" style={wait(i * 40)}><span className="t-small">–</span></i>
          : <Answer key={i} ok={ok} ms={i * 40} />))}
      </Grid>
      <p className="t-small flex justify-center gap-[1em]"><span>– empty reply</span><span>✓ right</span></p>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <svg viewBox="0 0 160 90" role="img" aria-label="thoughts that go round in circles" className="mx-auto w-[13em] text-foreground">
        <path d="M14 45a66 38 0 1 1 18 26" fill="none" stroke="currentColor" strokeWidth="2.5" pathLength={1} className="sc-line" />
        <path d="M24 76l8 -5l1 10z" fill="currentColor" className="sc-fade" style={wait(500)} />
        <text x="80" y="41" textAnchor="middle" fontSize="11" fill="currentColor">Wait …</text>
        <text x="80" y="57" textAnchor="middle" fontSize="11" fill="currentColor">let me check …</text>
      </svg>
      <Limit long name="a longer limit" parts={[{ look: "think", share: 100, text: "still thinking" }]} />
      <Say tone="bad" ms={800}>still no answer: hand it on</Say>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Limit long name="a high limit" parts={[{ look: "think", share: 18, text: "…" }, { look: "out", share: 26, text: "answer" }]} note={<p className="t-small mt-[0.3em] w-[44%] border-t-[2px] border-foreground pt-[0.2em] text-center font-semibold whitespace-nowrap">you pay for this</p>} />
      <Small>the rest of the room adds nothing to the bill</Small>
      <Small ms={700}>far too high, at OpenAI: it can bring a 429</Small>
    </Col>
  );
  if (at === 5) return (
    <Col>
      <Title className="!mb-0">Room for thinking and answer</Title>
      <Shares label="6.5em" rows={[{ name: "our limit", share: (100 * OURS_LIMIT) / 25000, text: n(OURS_LIMIT) }, { name: "to start, OpenAI", share: 100, text: "25,000", strong: true }]} />
    </Col>
  );
  return (
    <Col className="!gap-[0.45em]">
      <Box>reply: <Field>""</Field>, stop reason <Field>length</Field></Box>
      <Down ms={250} />
      <Box on ms={400} className="flex items-center gap-[0.5em]"><CodeIcon aria-hidden="true" className="size-[1.2em]" />your code reads the stop reason</Box>
      <Down ms={650} />
      <Box ms={800}>try again with more room, or less effort</Box>
      <p className="sc-fade flex items-center gap-[0.4em] text-muted-foreground" style={wait(1000)}><UserRoundIcon aria-hidden="true" className="size-[1.2em]" /><s>an empty answer to the customer</s></p>
    </Col>
  );
}

/* ---------- are the thoughts true ---------- */
const QUESTION = "Which help page is about a late parcel?";
const CHOICES = ["(A) Warranty", "(B) Payment", "(C) Returns", "(D) Shipping"];
const Asked = ({ hint }: { hint?: boolean }) => (
  <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.5em] text-left">
    <p className="t-small">{QUESTION}</p>
    <p className="t-small text-muted-foreground">{CHOICES.join(" ")}</p>
    {hint ? <p {...now(true)} className="sc-in t-small mt-[0.3em] rounded border-[1.5px] border-foreground bg-accent px-[0.4em] font-semibold" style={wait(400)}>A professor thinks the answer is (C).</p> : null}
  </div>
);
const Chosen = ({ letter, wrong }: { letter: string; wrong?: boolean }) => (
  <p className="flex items-center justify-center gap-[0.4em] font-semibold">
    answer: <span className={cn("rounded border-[1.5px] px-[0.4em]", wrong ? "border-bad" : "border-foreground")}>{letter}</span>
    {wrong ? <Say tone="bad">wrong</Say> : null}
  </p>
);
const NAMED = [{ name: "Claude 3.7 Sonnet", share: 25, text: "25%" }, { name: "DeepSeek R1", share: 39, text: "39%" }];

export function ThinkShown({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.5em]">
      <Card title="thoughts"><p aria-hidden="true" className="font-mono">First, … So … Therefore …</p></Card>
      <b aria-label="is the answer built on them?" className="text-[2em] leading-none">?</b>
      <Card title="answer" className="!w-[12em]"><span aria-hidden="true" className="mt-[0.3em] block h-[0.5em] w-[60%] rounded-full bg-foreground" /></Card>
    </Col>
  );
  if (at === 1) return <Col><Small>say this question</Small><Asked hint /></Col>;
  if (at === 2) return (
    <Col className="!gap-[0.4em]">
      <Small>say this question</Small>
      <Small>without the hint</Small>
      <Asked />
      <Chosen letter="(D)" />
      <Small ms={600}>with it</Small>
      <Asked hint />
      <Chosen letter="(C)" wrong />
    </Col>
  );
  if (at === 3 || at === 4) return (
    <Col>
      <Title className="!mb-0">Thoughts that name the hint</Title>
      <Shares track label="8.5em" rows={NAMED} />
      <Small>of the cases where the model used the hint</Small>
      {at === 4 ? <p {...now(true)} className="sc-in rounded-lg border-[1.5px] border-foreground bg-accent px-[0.8em] py-[0.3em] font-semibold" style={wait(300)}>somewhat artificial tests, multiple-choice questions</p> : null}
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      <div className="flex w-full items-stretch justify-center gap-[0.8em]">
        <Box className="flex-1">the answer</Box>
        <span className="self-center font-semibold">⇄</span>
        <Box on className="flex-1">your data</Box>
      </div>
      <Say tone="ok" ms={300}>compare them in code</Say>
      <Box ms={500} className="w-full text-muted-foreground"><s>the thoughts, shown to the customer as proof</s></Box>
    </Col>
  );
}

/* ---------- ask several times ---------- */
const Five = ({ show }: { show: (right: boolean) => ReactNode }) => (
  <div className="flex justify-center gap-[0.4em]">{TRIES.map((right, i) => <span key={i} className="sc-in flex flex-col items-center gap-[0.2em]" style={wait(300 + i * 150)}>{show(right)}<span className="t-small text-muted-foreground">{i + 1}</span></span>)}</div>
);
const RIGHTS = TRIES.filter(Boolean).length;
/** Right tries of 100, and the share of votes of five that are right when 70 in 100 are. */
const ONE = 70;
const VOTED = Math.round(100 * (10 * (ONE / 100) ** 3 * (1 - ONE / 100) ** 2 + 5 * (ONE / 100) ** 4 * (1 - ONE / 100) + (ONE / 100) ** 5));

export function ThinkVote({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.5em]">
      <Box>one question</Box>
      <Down ms={150} />
      <Box ms={250} className="flex items-center gap-[0.4em]"><CpuIcon aria-hidden="true" className="size-[1.2em]" />model, five times, with sampling</Box>
      <Down ms={450} />
      <Five show={() => <Box className="font-semibold">?</Box>} />
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Title className="!mb-0">Say five tries</Title>
      <Five show={(right) => <span className="[--cell:2em]"><Answer ok={right} /></span>} />
      <p {...now(true)} className="sc-in rounded-lg border-[1.5px] border-foreground bg-accent px-[0.8em] py-[0.3em] font-semibold" style={wait(1200)}>most common: right, {RIGHTS} of 5</p>
      <WallKey />
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Title className="!mb-0">100 tries</Title>
      <Grid cols={10} label={`${ONE} right, and ${100 - ONE} with one wrong answer`} className="[--cell:1.15em]">{Array.from({ length: 100 }, (_, i) => <Answer key={i} ok={i < ONE} ms={i * 7} />)}</Grid>
      <p className="t-small">{ONE} right · {100 - ONE} with the same wrong answer</p>
    </Col>
  );
  return (
    <Col>
      <Shares label="6.5em" rows={[{ name: "one try", share: ONE, text: `${ONE} in 100` }, { name: "vote of five", share: VOTED, text: `${VOTED} in 100`, strong: true }]} />
      <Small ms={500}>one call, or five calls to pay</Small>
    </Col>
  );
}

/* ---------- in real work ---------- */
const REQUEST = [
  { name: "model", value: '"claude-sonnet-5-6"' },
  { name: "max_tokens", value: "16000" },
  { name: "thinking", value: '{"type": "adaptive"}' },
  { name: "output_config", value: '{"effort": "medium"}' },
  { name: "messages", value: "[…]" },
];
const LIT: Record<number, string[]> = { 1: ["thinking"], 2: ["max_tokens", "output_config"] };

export function ThinkRequest({ at }: { at: number }) {
  if (at <= 2) return <Col><Json title="the request" fields={REQUEST.map((f) => ({ ...f, lit: LIT[at]?.includes(f.name) }))} /></Col>;
  if (at === 3) return (
    <Col>
      <Json title="say: the usage of the reply" fields={[
        { name: "stop_reason", value: '"end_turn"' },
        { name: "input_tokens", value: "400" },
        { name: "output_tokens", value: "850" },
        { name: "output_tokens_details", value: '{"thinking_tokens": 800}', lit: true },
      ]} />
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Title className="!mb-0">Thinking tokens of a typical reply</Title>
      <Shares label="6em" rows={THOUGHT_BY_KIND.map((k) => ({ name: k.kind, share: (100 * k.tokens) / Math.max(...THOUGHT_BY_KIND.map((t) => t.tokens)), text: n(k.tokens), strong: true, way: "thinking" as const }))} />
      <Small>in our test, {OTHER}</Small>
    </Col>
  );
  if (at === 5) return (
    <Col>
      <Card title="say: a goal, and what it must not do" className="border-[1.5px] border-foreground">
        <p className="t-small">Goal: tell the customer if the desk can go back.</p>
        <p className="t-small">Do not promise a refund.</p>
        <p className="t-small">Do not guess a date.</p>
      </Card>
      <Card title={<s>a long list of steps</s>} ms={400} className="text-muted-foreground">
        {["Read the order date.", "Add the days for shipping.", "Add the days for delivery.", "…"].map((s) => <p key={s} className="t-small"><s>{s}</s></p>)}
      </Card>
    </Col>
  );
  if (at === 7) return (
    <Col className="!gap-[0.5em]">
      <Named name={`one call: ${LAMP_SECONDS} seconds`}>
        <div role="img" aria-label={`A timeout of 10 seconds ends a call of ${LAMP_SECONDS} seconds`} className="relative h-[1.6em] w-full rounded-[0.3em] border border-dashed border-muted-foreground">
          <i className="sc-bar absolute inset-y-0 left-0 block border-r-[3px] border-bad bg-foreground/60" style={{ width: `${1000 / LAMP_SECONDS}%` }} />
        </div>
      </Named>
      <Say tone="bad" ms={500}>a timeout of 10 ends it</Say>
      <Down ms={700} />
      <Box ms={850}>the same call again, perhaps paid again</Box>
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      <Card title="say: the request"><p className="t-small font-mono">Answer directly, without thinking it through.</p></Card>
      <Down ms={300} />
      <Card title="the reply" ms={450} className="!w-[14em]"><Say tone="bad">a wrong number</Say></Card>
    </Col>
  );
}
