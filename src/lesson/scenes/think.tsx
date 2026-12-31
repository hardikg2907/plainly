import { ArrowDownIcon, ArrowRightIcon, CodeIcon, CpuIcon, FileTextIcon, ListTreeIcon, MessageSquareIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Json } from "./api-parts";
import { Down } from "./parts";
import { Ask, Bars, now, Say, Title, wait } from "./shapes";
import { Sketch } from "./sketch";
import { ASKED, CAL, CHECKED, CHECKED_STEPS, COUNTS, DATE, DATE_STEPS, DATE_THOUGHT, DATE_WRONG, DATE_WRONG_RIGHT, EACH, EXAMPLES, KIND_NAMES, LAMP, LAMP_ANSWER, LAMP_ONLY, LAMP_ONLY_TOKENS, LAMP_SECONDS, LAMP_THOUGHT_TOKENS, LAMP_TOKENS, ONLY, ONLY_RIGHT, OTHER, OURS, READ_ANSWER_TOKENS, RIGHT, STEPS, STEPS_END, STEPS_RIGHT, STEPS_SLIP, SUM, SUM_A, SUM_B, SUM_C, SUM_STEPS_TOKENS, SUM_TOKENS, SUM_WRONG, SUMS2, SUMS3, SUMS_EACH, THOUGHT_CHECK, THOUGHT_DOUBT, THOUGHT_END, THOUGHT_FIRST, THOUGHT_SUM, TOKENS, WALL, WRONG_CHECKS, type Kind } from "./think.data";
import { Answer, BarKey, Box, Calendar, Cells, Col, Digits, Field, Grid, Lines, Looks, Named, One, rightIn, Small, Wall, WallKey, WAY_FILL, type BarWay, type Day } from "./think-parts";

const n = (x: number) => x.toLocaleString("en-US");
const SUMS = `${SUM_A} + ${SUM_B} + ${SUM_C}`;

/* ---------- a total that looks right ---------- */
export function ThinkSum({ at }: { at: number }) {
  if (at === 0) return <Col><Ask className="text-left">{SUM.question}</Ask></Col>;
  if (at === 1) return (
    <Col className="!gap-[0.6em]">
      <Ask className="text-left">{SUM.question}</Ask>
      <Box on className="w-full text-left" ms={200}>{ONLY}</Box>
      <Down ms={400} />
      <Digits text={SUM_WRONG} ms={600} className="text-[1.9em]" />
      <Small ms={1000}>{OURS} wrote {SUM_TOKENS} tokens, one for each digit</Small>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <div className="flex justify-center gap-[2em] text-[2em]">
        <div className="flex flex-col items-center gap-[0.3em]"><Small>it wrote</Small><Digits text={SUM_WRONG} under={3} /><Say tone="bad" className="text-[0.55em]" ms={500}>wrong</Say></div>
        <div className="flex flex-col items-center gap-[0.3em]"><Small>the total</Small><Digits text={SUM.answer} under={3} /><Say tone="ok" className="text-[0.55em]" ms={700}>right</Say></div>
      </div>
      <Small ms={900}>underlined: the last digit is the same</Small>
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.6em]">
      <Title className="!mb-0">{SUMS_EACH} sums of three prices</Title>
      <Grid cols={8} label={`${ONLY_RIGHT[1]} of ${SUMS_EACH} right, and the last digit of each wrong sum`} className="[--cell:1.7em]">
        {SUMS3.map((s, i) => (
          <span key={i} className="sc-fade flex flex-col items-center" style={wait(i * 18)}>
            <Answer ok={s.ok} />
            <b className={cn("t-small leading-tight tabular-nums", s.ok ? "invisible" : s.same && "underline decoration-2 underline-offset-2")}>{s.last}</b>
          </span>
        ))}
      </Grid>
      <p className="sc-fade font-semibold" style={wait(800)}>{ONLY_RIGHT[1]} of {SUMS_EACH} right</p>
      <Small ms={900}>under a wrong sum: its last digit, underlined where it is right</Small>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Title className="!mb-0">{SUMS_EACH} sums of two prices</Title>
      <Grid cols={8} label={`${ONLY_RIGHT[0]} of ${SUMS_EACH} right`} className="[--cell:1.7em]">{SUMS2.map((ok, i) => <Answer key={i} ok={ok} ms={i * 18} />)}</Grid>
      <p className="sc-fade font-semibold" style={wait(800)}>{ONLY_RIGHT[0]} of {SUMS_EACH} right</p>
      <WallKey />
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      <Box ms={0}>the order: {SUM_A}, {SUM_B}, {SUM_C} euros</Box>
      <Down ms={200} />
      <Box on ms={350} className="flex items-center gap-[0.5em]"><CodeIcon aria-hidden="true" className="size-[1.2em]" />your code: <Field>{SUMS}</Field></Box>
      <Down ms={550} />
      <Say tone="ok" ms={700} className="text-[1.4em]">{SUM.answer}</Say>
    </Col>
  );
}

/* ---------- why longer sums fail ---------- */
/** The layers of the model, as in the lesson on running a model. */
const Layers = ({ ms = 0 }: { ms?: number }) => (
  <Box ms={ms} className="flex w-[14em] flex-col items-center gap-[0.2em] !border-[1.5px] !border-muted-foreground">
    <span className="flex items-center gap-[0.4em] font-semibold"><CpuIcon aria-hidden="true" className="size-[1.1em]" />Model</span>
    {["layer 1", "⋮", "last layer"].map((l) => <span key={l} className={cn("t-small w-full rounded border text-center", l === "⋮" ? "border-transparent leading-[0.9]" : "border-muted-foreground")}>{l}</span>)}
  </Box>
);

interface Read { t: string; w: number; x: number; marked?: boolean }
/** What one forward pass can read, with an arrow from each thing that it needs, and what comes out. */
function Pass({ read, arrows, out, note, caption, label, children }: { read: Read[]; arrows: number[]; out: string; note?: string; caption: string; label: string; children?: ReactNode }) {
  return (
    <Col className="!max-w-[26em]">
      <div className="w-full">
      <Sketch view={{ width: 340, height: 236 }} label={label}>
        {(text) => (
          <>
            <text x={170} y={18} textAnchor="middle" className="fill-muted-foreground" fontSize={text(11)}>the text that this pass reads</text>
            {read.map((r) => (
              <g key={r.x} className="sc-fade">
                <rect x={r.x} y={28} width={r.w} height={28} rx={4} className={r.marked ? "fill-accent stroke-foreground" : "fill-card stroke-muted-foreground"} strokeWidth={r.marked ? 2 : 1} />
                <text x={r.x + r.w / 2} y={46} textAnchor="middle" className="fill-foreground" fontSize={text(12)} fontWeight={r.marked ? 700 : 500}>{r.t}</text>
              </g>
            ))}
            {arrows.map((i, k) => {
              const from = read[i]!.x + read[i]!.w / 2, to = 120 + (k + 0.5) * (100 / arrows.length);
              return (
                <g key={i} className="stroke-foreground">
                  <path d={`M${from} 58L${to} 98`} pathLength={1} className="sc-line" style={wait(300 + k * 100)} strokeWidth={read[i]!.marked ? 2.5 : 1.4} fill="none" />
                </g>
              );
            })}
            <rect x={100} y={100} width={140} height={46} rx={6} className="fill-card stroke-foreground" strokeWidth={1.5} />
            <text x={170} y={120} textAnchor="middle" className="fill-foreground" fontSize={text(12)} fontWeight={600}>one forward pass</text>
            <text x={170} y={136} textAnchor="middle" className="fill-muted-foreground" fontSize={text(11)}>layer 1 ⋯ last layer</text>
            <path d="M170 146V166M165 160l5 7l5 -7" className="stroke-foreground" strokeWidth={1.5} fill="none" />
            <g className="sc-stamp" style={{ ...wait(800), transformOrigin: "170px 186px" }}>
              <rect x={158} y={170} width={24} height={30} rx={4} className="fill-foreground" />
              <text x={170} y={191} textAnchor="middle" className="fill-background" fontSize={text(15)} fontWeight={700}>{out}</text>
            </g>
            {note ? <text x={192} y={191} className="fill-bad sc-fade" style={wait(1100)} fontSize={text(12)} fontWeight={600}>{note}</text> : null}
            <text x={170} y={225} textAnchor="middle" className="fill-foreground sc-fade" style={wait(900)} fontSize={text(12)}>{caption}</text>
          </>
        )}
      </Sketch>
      </div>
      {children}
    </Col>
  );
}

const THREE: Read[] = [{ t: "…", w: 26, x: 8 }, { t: String(SUM_A), w: 46, x: 40, marked: true }, { t: String(SUM_B), w: 46, x: 92, marked: true }, { t: String(SUM_C), w: 46, x: 144, marked: true }, { t: "…", w: 26, x: 196 }];
const WRITTEN = `${SUM_A} + ${SUM_B} = ${SUM_A + SUM_B}`;
/** The digits of the three prices at one place, such as the tens. */
const digitsAt = (place: number) => [SUM_A, SUM_B, SUM_C].map((x) => Math.floor(x / place) % 10);
const total = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);
const HUNDREDS = digitsAt(100), TENS = digitsAt(10);
const CARRY = Math.floor((total(TENS) + Math.floor(total(digitsAt(1)) / 10)) / 10);

export function ThinkPass({ at }: { at: number }) {
  if (at === 8) return (
    <Col className="!gap-[0.45em]">
      <Box ms={0} className="w-full text-left"><Field>reason</Field>: the things cost 64 euros</Box>
      <Down ms={300} />
      <Box on ms={450} className="w-full text-left"><Field>allowed</Field>: true</Box>
      <Small ms={800}>the sum is written before the decision</Small>
    </Col>
  );
  if (at === 0) return (
    <Col className="!gap-[0.45em]">
      <Box>{SUM_A} · {SUM_B} · {SUM_C}</Box>
      <Down ms={200} />
      <Layers ms={300} />
      <Down ms={600} />
      <Digits text={SUM_WRONG[0]!} ms={750} className="text-[1.5em]" />
      <Small ms={900}>one token, one forward pass</Small>
    </Col>
  );
  if (at === 1) return (
    <Pass read={[...THREE, { t: SUM_WRONG[0]!, w: 26, x: 240 }]} arrows={[1, 2, 3]} out={SUM_WRONG[1]!} note={`should be ${SUM.answer[1]}`}
      caption="Left of the 5: the question and a 1, and no sum."
      label={`The pass that writes the second digit of ${SUM_WRONG} reads the three prices and the digit 1`}>
      <div className="sc-fade t-small border-t pt-[0.3em] text-center tabular-nums" style={wait(1400)}>
        <p>hundreds: {HUNDREDS.join(" + ")} = {total(HUNDREDS)}</p>
        <p>tens: {TENS.join(" + ")} = {total(TENS)}, so {CARRY} more</p>
        <p className="font-semibold">{total(HUNDREDS)} + {CARRY} = {total(HUNDREDS) + CARRY}: the digit is {(total(HUNDREDS) + CARRY) % 10}</p>
      </div>
    </Pass>
  );
  if (at === 2) return (
    <Col>
      {[3, 4, 5].map((count, r) => (
        <div key={count} className="sc-in grid w-full grid-cols-[minmax(0,1fr)_7em_7em] items-center gap-[0.3em]" style={wait(r * 250)}>
          <span className="flex flex-col gap-[0.2em] text-left">
            <span className="t-small font-semibold">{count} prices</span>
            <span className="flex gap-[0.15em]">{Array.from({ length: count }, (_, i) => <i key={i} className="h-[1em] w-[1.15em] rounded-[0.2em] border border-muted-foreground bg-card" />)}</span>
          </span>
          {["first", "second"].map((which, i) => (
            <span key={which} className="flex flex-col items-center gap-[0.2em]">
              <span className="flex items-center gap-[0.25em]">
                <CpuIcon role="img" aria-label="one forward pass" className="size-[1.8em] rounded border border-foreground p-[0.25em]" />
                <ArrowRightIcon aria-hidden="true" className="size-[0.9em] text-muted-foreground" />
                <b className="grid h-[1.6em] w-[1.2em] place-items-center rounded-[0.2em] bg-foreground text-background">{count === 3 ? SUM_WRONG[i] : ""}</b>
              </span>
              <span className="t-small whitespace-nowrap text-muted-foreground">{count === 3 ? `pass for the ${SUM_WRONG[i]}` : `${which} digit`}</span>
            </span>
          ))}
        </div>
      ))}
      <Small ms={900}>more work, the same few passes</Small>
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">The prompt</Title>
      <div className="w-full rounded-lg border bg-card px-[0.9em] py-[0.6em] text-left">
        <p>{SUM.question}</p>
        <p className="mt-[0.5em] text-muted-foreground line-through">{ONLY}</p>
        <p {...now(true)} className="sc-in mt-[0.3em] rounded border-[1.5px] border-foreground bg-accent px-[0.4em] font-semibold" style={wait(400)}>{STEPS}</p>
      </div>
    </Col>
  );
  if (at === 4) return (
    <Col className="!gap-[0.45em]">
      <Small>the answer, the lines with the sums</Small>
      <Box ms={100} className="flex w-full items-center gap-[0.5em]"><One look="think" /><Field>{WRITTEN}</Field></Box>
      <Down ms={350} />
      <Box ms={500} className="flex w-full items-center gap-[0.5em]"><One look="think" /><Field>{SUM_A + SUM_B} + {SUM_C} = {SUM.answer}</Field></Box>
      <Down ms={750} />
      <Say tone="ok" ms={900} className="text-[1.4em]">{SUM.answer}</Say>
    </Col>
  );
  if (at === 5) return (
    <Pass read={[{ t: "…", w: 24, x: 6 }, { t: WRITTEN, w: 150, x: 34, marked: true }, { t: "…", w: 24, x: 188 }, { t: `${SUM_A + SUM_B} + ${SUM_C} =`, w: 118, x: 216 }]} arrows={[1]} out={SUM.answer[0]!}
      caption={`A later pass reads ${SUM_A + SUM_B}. It need not find it again.`}
      label={`A later pass reads the written line ${WRITTEN}`} />
  );
  if (at === 6) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">Right of {SUMS_EACH} sums</Title>
      {COUNTS.map((count, i) => (
        <div key={count} className="grid w-full grid-cols-[4.6em_minmax(0,1fr)] items-center gap-[0.5em] text-left">
          <span className="t-small font-semibold">{count} prices</span>
          <span className="flex flex-col gap-[0.15em]">
            {([["only", ONLY_RIGHT[i]!], ["steps", STEPS_RIGHT[i]!]] as const).map(([way, right]) => (
              <span key={way} className="flex items-center gap-[0.5em]">
                <span className="relative block h-[0.85em] flex-1">
                  <i className="sc-bar absolute inset-y-0 left-0 block rounded-[2px] border border-foreground" style={{ width: `${(100 * right) / SUMS_EACH}%`, ...WAY_FILL[way], ...wait(i * 150 + (way === "only" ? 0 : 250)) }} />
                </span>
                <b className="t-small w-[1.8em] tabular-nums">{right}</b>
              </span>
            ))}
          </span>
        </div>
      ))}
      <BarKey ways={[["only", "only the answer"], ["steps", "steps first"]]} />
    </Col>
  );
  return (
    <Col className="!max-w-[30em]">
      <Named name={`only the answer: ${SUM_TOKENS} output tokens`}><Cells runs={[{ look: "out", n: SUM_TOKENS }]} columns={30} cell={0.55} label={`${SUM_TOKENS} tokens`} /></Named>
      <Named name={`steps first: ${SUM_STEPS_TOKENS}`}><Cells runs={[{ look: "think", n: SUM_STEPS_TOKENS }]} columns={30} cell={0.55} label={`${SUM_STEPS_TOKENS} tokens`} ms={300} /></Named>
      <Looks names={{ out: "answer", think: "written steps, with the answer in the last line" }} />
      <Small>one box for each token of a typical reply</Small>
    </Col>
  );
}

/* ---------- a model that writes its steps itself ---------- */
const Card = ({ title, children, className, ms }: { title: ReactNode; children?: ReactNode; className?: string; ms?: number }) => (
  <div className={cn("w-full rounded-lg border bg-card px-[0.8em] py-[0.5em] text-left", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <p className="t-small font-semibold">{title}</p>
    {children}
  </div>
);

export function ThinkModel({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.45em]">
      <Card title="the prompt: the question, and no line about steps"><Lines n={1} className="invisible !h-0" /></Card>
      <Down ms={200} />
      <Card title="steps, by itself" ms={300} className="border-dashed"><Lines n={4} ms={400} className="mt-[0.3em]" /></Card>
      <Down ms={800} />
      <Card title="answer" ms={900} className="!w-[12em]"><span aria-hidden="true" className="mt-[0.3em] block h-[0.5em] w-[60%] rounded-full bg-foreground" /></Card>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Card title={`${OURS}, with thinking on`}>
        <Cells runs={[{ look: "think", n: 60 }]} columns={30} cell={0.5} label="steps that fill the limit" className="my-[0.3em]" />
        <Say tone="bad">often no answer</Say>
      </Card>
      <Card title={OTHER} ms={400} className="border-[1.5px] border-foreground">
        <Cells runs={[{ look: "think", n: 30 }, { look: "out", n: 5 }]} columns={30} cell={0.5} label="steps, and then an answer" className="my-[0.3em]" ms={500} />
        <Say tone="ok">steps, then an answer</Say>
      </Card>
      <Looks names={{ think: "thinking", out: "answer" }} />
    </Col>
  );
  if (at === 2) return (
    <Col>
      <div className="flex items-center gap-[0.6em]" role="img" aria-label="thinking is on; it can be off">
        <span className="font-semibold">thinking</span>
        <span className="flex overflow-hidden rounded-md border border-control-border">
          <span className="px-[0.9em] py-[0.25em] text-muted-foreground">off</span>
          <span {...now(true)} className="bg-foreground px-[0.9em] py-[0.25em] font-semibold text-background">on</span>
        </span>
      </div>
      <Json title="our request, to Ollama" fields={[{ name: "model", value: `"${OTHER}"` }, { name: "think", value: "true", lit: true }, { name: "messages", value: "[…]" }]} />
    </Col>
  );
  if (at === 3) return <Col><Ask className="text-left">{LAMP.question}</Ask></Col>;
  if (at === 4) return (
    <Col>
      <div className="flex flex-wrap items-center justify-center gap-[1.6em] text-[1.3em]">
        <div className="flex flex-col items-center gap-[0.3em]"><Small>thinking off</Small><Box className="font-mono">{LAMP_ONLY}</Box><Say tone="bad" ms={400}>wrong</Say></div>
        <div className="flex flex-col items-center gap-[0.3em]"><Small>two lamps at 36</Small><Box className="font-mono">2 × 36 = {LAMP.answer}</Box><Say tone="ok" ms={600}>right</Say></div>
      </div>
    </Col>
  );
  if (at === 5) return (
    <Col className="!gap-[0.4em]">
      <Card title="thinking: a part of it, as the model wrote it">
        {[THOUGHT_FIRST, THOUGHT_SUM, THOUGHT_DOUBT].map((line, i) => (
          <div key={line}>
            <p aria-hidden="true" className="leading-none text-muted-foreground">⋮</p>
            <p className="sc-in my-[0.2em] rounded border-[1.5px] border-foreground bg-accent px-[0.4em] font-mono text-[max(var(--smallest),0.85em)]" style={wait(200 + i * 350)}>{line}</p>
          </div>
        ))}
        <p aria-hidden="true" className="leading-none text-muted-foreground">⋮</p>
      </Card>
      <Down ms={1200} />
      <Say tone="ok" ms={1300} className="text-[1.3em]">{LAMP_ANSWER.match(/\\boxed\{(\d+)\}/)![1]}</Say>
    </Col>
  );
  if (at === 6) return (
    <Col className="!max-w-[30em]">
      <Named name={`thinking off: ${LAMP_ONLY_TOKENS} output tokens, under a second`}>
        <Cells runs={[{ look: "out", n: LAMP_ONLY_TOKENS }]} columns={40} cell={0.42} label={`${LAMP_ONLY_TOKENS} tokens`} />
      </Named>
      <Named name={`thinking on: ${n(LAMP_TOKENS)}, in ${LAMP_SECONDS} seconds`}>
        <Cells runs={[{ look: "think", n: LAMP_THOUGHT_TOKENS }, { look: "out", n: LAMP_TOKENS - LAMP_THOUGHT_TOKENS }]} columns={40} cell={0.42} label={`${n(LAMP_TOKENS)} tokens, of them ${LAMP_THOUGHT_TOKENS} of thinking`} ms={400} />
      </Named>
      <Looks names={{ think: `thinking, ${LAMP_THOUGHT_TOKENS}`, out: "answer" }} />
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      {([["a summary of the thinking", "“The model counted the lamps that come back …”"], ["no thinking to read", "“”"], ["all of it, as DeepSeek’s", "“Okay, let’s see. First, … Wait, … So …”"]] as const).map(([title, text], i) => (
        <Card key={title} title={title} ms={i * 250}>
          <p className={cn("font-mono text-[max(var(--smallest),0.85em)]", i === 1 && "text-muted-foreground")}>thinking: {text}</p>
        </Card>
      ))}
      <Small>say: the same reply, from three APIs</Small>
    </Col>
  );
}

/* ---------- three groups of question ---------- */
const GROUPS = [["help page", EXAMPLES.read], ["one step", EXAMPLES.one], ["several steps", EXAMPLES.refunds]] as const;
const Pile = ({ n: count, ms = 0 }: { n: number; ms?: number }) => (
  <span aria-hidden="true" className="grid w-fit gap-[2px]" style={{ gridTemplateColumns: "repeat(16, 0.45em)" }}>
    {Array.from({ length: count }, (_, i) => <i key={i} className="sc-fade block size-[0.45em] rounded-[1px] bg-foreground/60" style={wait(ms + i * 8)} />)}
  </span>
);
/** Right answers of one way, as bars to the number of answers. */
const WAY_NAMES: Record<BarWay, string> = { only: "only the answer", steps: "steps first", thinking: "thinking" };
const Scores = ({ rows, ms = 0 }: { rows: { name: string; way: BarWay; right: number; of: number }[]; ms?: number }) => (
  <div className="w-full text-left">
    <Bars label="6.6em" room="5em" thick="1.2em" gap="0.45em" step={200} ms={ms} rows={rows.map((r) => ({ label: r.name, value: r.right / r.of, text: `${r.right} of ${r.of}`, fill: WAY_FILL[r.way], strong: r.way === "thinking" }))} />
  </div>
);

export function ThinkKinds({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.45em]">
      {GROUPS.map(([name, question], i) => (
        <Card key={name} title={`${name}: ${EACH} questions`} ms={i * 250}>
          <p className="t-small text-muted-foreground">“{question}”</p>
        </Card>
      ))}
    </Col>
  );
  if (at === 1) return (
    <Col>
      {GROUPS.map(([name], i) => (
        <div key={name} className="grid w-full grid-cols-[6.6em_auto] items-center gap-[0.8em] text-left">
          <span className={cn("t-small", i === 2 ? "font-semibold" : "text-muted-foreground")}>{name}</span>
          <span className="flex flex-wrap gap-[0.8em]">
            {(i === 2 ? [1, 2] : [1]).map((r) => <span key={r} className="flex flex-col items-center gap-[0.2em]"><Pile n={EACH} ms={(r - 1) * 500} /><span className="t-small text-muted-foreground">run {r}</span></span>)}
          </span>
        </div>
      ))}
      <Small ms={900}>one box: one question<br />several steps: {ASKED.several} answers</Small>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Title className="!mb-0">Right, when asked for only the answer</Title>
      <Scores rows={[{ name: "help page", way: "only", right: RIGHT.only.read, of: ASKED.read }, { name: "one step", way: "only", right: RIGHT.only.one, of: ASKED.one }, { name: "several steps", way: "only", right: RIGHT.only.several, of: ASKED.several }]} />
      <BarKey ways={[["only", WAY_NAMES.only]]} />
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Title className="!mb-0">Help page</Title>
      <Scores rows={[{ name: WAY_NAMES.steps, way: "steps", right: RIGHT.steps.read, of: ASKED.read }, { name: WAY_NAMES.thinking, way: "thinking", right: RIGHT.thinking.read, of: ASKED.read }]} />
      <Small>a typical reply</Small>
      <Named name={`steps first: ${TOKENS.steps.read} tokens`}><Cells runs={[{ look: "think", n: TOKENS.steps.read }]} columns={33} cell={0.55} label={`${TOKENS.steps.read} tokens`} ms={400} /></Named>
      <Named name={`thinking: ${TOKENS.thinking.read}`}><Cells runs={[{ look: "think", n: TOKENS.thinking.read - READ_ANSWER_TOKENS }, { look: "out", n: READ_ANSWER_TOKENS }]} columns={33} cell={0.55} label={`${TOKENS.thinking.read} tokens, of them ${READ_ANSWER_TOKENS} of the answer`} ms={600} /></Named>
      <Looks names={{ think: "steps, asked for or by itself", out: "answer" }} />
      <Small>with steps first, the answer is in the last line</Small>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Title className="!mb-0">One step</Title>
      <Scores rows={[{ name: WAY_NAMES.steps, way: "steps", right: RIGHT.steps.one, of: ASKED.one }, { name: WAY_NAMES.thinking, way: "thinking", right: RIGHT.thinking.one, of: ASKED.one }]} />
      <Small ms={700}>one question more</Small>
    </Col>
  );
  return (
    <Col className="!max-w-[30em] !gap-[0.5em]">
      <Title className="!mb-0">Several steps, {ASKED.several} answers</Title>
      <Wall cell="1.15em" />
      <WallKey />
    </Col>
  );
}

/* ---------- the four kinds ---------- */
const KIND_EXAMPLE: Record<Kind, string> = { refunds: EXAMPLES.refunds, shipping: EXAMPLES.shipping, dates: EXAMPLES.dates, parcels: EXAMPLES.parcels };
/** The wall, sorted into its kinds. Each box keeps its name, so it moves from its place in the mixed wall. */
const Sorted = () => (
  <div className="flex w-full flex-col [--cell:0.4em] min-[900px]:gap-[0.2em] min-[900px]:pb-[0.4em] min-[900px]:[--cell:0.8em]">
    <div className="grid grid-cols-[4.2em_1fr_1fr] gap-[0.4em]"><span /><p className="t-small text-left font-semibold">steps first</p><p className="t-small text-left font-semibold">thinking</p></div>
    {KIND_NAMES.map((kind) => {
      const list = WALL.filter((w) => w.kind === kind);
      return (
        <div key={kind} {...now(kind === "dates")} className="grid grid-cols-[4.2em_1fr_1fr] items-center gap-[0.4em] border-t pt-[0.1em] min-[900px]:pt-[0.2em]">
          <span className="t-small text-left font-semibold">{kind}</span>
          {(["steps", "thinking"] as const).map((way) => (
            <span key={way} className="flex items-center gap-[0.3em]">
              <Grid cols={Math.min(12, list.length / 2)} label={`${kind}, ${way}: ${rightIn(list, way)} of ${list.length} right`}>
                {list.map((w) => <Answer key={w.key} id={`${way}-${w.key}`} ok={w[way]} />)}
              </Grid>
              <b className="sc-fade t-small tabular-nums" style={wait(900)}>{rightIn(list, way)}/{list.length}</b>
            </span>
          ))}
        </div>
      );
    })}
  </div>
);
/** The first sentence and what is asked, so that four questions fit on a phone. */
const ends = (question: string) => {
  const all = question.split(/(?<=[.?])\s+/);
  return all.length > 2 ? `${all[0]} … ${all.at(-1)}` : question;
};
export function ThinkFour({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.35em]">
      {KIND_NAMES.map((kind, i) => (
        <Card key={kind} title={`${kind}: ${WALL.filter((w) => w.kind === kind).length} answers`} ms={i * 200} className="!py-[0.3em]">
          <p className="t-small text-muted-foreground">“{ends(KIND_EXAMPLE[kind])}”</p>
        </Card>
      ))}
    </Col>
  );
  // The mixed wall is where the movement starts. It shows the same boxes as the picture of the totals.
  if (at === 1) return <Col><Wall cell="0.78em" glide /></Col>;
  return <div className="mx-auto w-full max-w-[26em] min-[900px]:max-w-none"><Sorted /><WallKey /></div>;
}

/* ---------- why thinking did better ---------- */
/** A line of an answer, as the model wrote it. */
const Quote = ({ children, tone, ms }: { children: ReactNode; tone?: "bad" | "good"; ms?: number }) => (
  <p className={cn("w-full rounded-md border bg-card px-[0.6em] py-[0.25em] text-left font-mono text-[max(var(--smallest),0.85em)]", tone === "bad" && "border-[1.5px] border-bad", tone === "good" && "border-[1.5px] border-good", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>{children}</p>
);
const STEP_LINES = DATE_STEPS.split("\n").slice(1, 3);
const FIRST_THOUGHT = /So August 21st plus 3 days would be August 24th\?/.exec(DATE_THOUGHT)![0];
const Marked = ({ all }: { all: boolean }) => (
  <Grid cols={8} label={all ? "all with such words" : "none with such words"}>
    {WALL.map((w, i) => (
      <i key={w.key} className={cn("sc-fade block size-[var(--cell)] rounded-[2px] border", (all ? w.checks : false) ? "border-foreground bg-foreground" : "border-muted-foreground bg-card")} style={wait(i * 8)} />
    ))}
  </Grid>
);
const ARRIVES = CAL.arrives, LAST = CAL.last;
/** Four weeks from the day of the order. All three pictures show them, so that only the marks change. */
const END = CAL.ordered + 27;
const GIVEN: Partial<Record<number, Day>> = { [CAL.ordered]: { text: "order", tone: "plain" }, [CAL.shipped]: { text: "ship", tone: "plain" } };
/** The days after the parcel was shipped, counted up to one day. */
const counted = (to: number): Partial<Record<number, Day>> => Object.fromEntries(Array.from({ length: to - CAL.shipped }, (_, i) => [CAL.shipped + i + 1, { count: i + 1 }]));

export function ThinkChecks({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.5em]">
      <Card title="steps first">{STEP_LINES.map((l) => <p key={l} className="t-small font-mono">{l}</p>)}<p aria-hidden="true">⋮</p></Card>
      <Card title="thinking" ms={350}><p className="t-small font-mono">{FIRST_THOUGHT}</p><p aria-hidden="true">⋮</p></Card>
    </Col>
  );
  if (at === 1) return (
    <Col className="!max-w-[28em] !gap-[0.5em]">
      <Ask className="t-small text-left">{DATE.question}</Ask>
      <Calendar from={CAL.ordered} to={END} days={{ ...GIVEN, [ARRIVES]: { text: "arrive", tone: "plain" }, [LAST]: { text: "last day", tone: "good" } }} />
      <Say tone="ok" ms={500}>{DATE.answer}</Say>
    </Col>
  );
  if (at === 2) return (
    <Col className="!max-w-[28em] !gap-[0.5em]">
      <Small>steps first</Small>
      <Quote tone="bad">{STEPS_SLIP}</Quote>
      <Calendar from={CAL.ordered} to={END} days={{ ...GIVEN, ...counted(CAL.slip), [CAL.slip]: { count: CAL.slip - CAL.shipped, text: "arrive?", tone: "bad" }, [CAL.slipEnd]: { text: "end?", tone: "bad" } }} />
      <Say tone="bad" ms={600}>{STEPS_END}: one day early</Say>
    </Col>
  );
  if (at === 3) return (
    <Col className="!max-w-[28em] !gap-[0.5em]">
      <Small>thinking</Small>
      <Quote tone="good">{THOUGHT_CHECK}</Quote>
      <Calendar from={CAL.ordered} to={END} days={{ ...GIVEN, ...counted(ARRIVES), [ARRIVES]: { count: ARRIVES - CAL.shipped, text: "arrive", tone: "good" }, [LAST]: { text: "last day", tone: "good" } }} />
      <Say tone="ok" ms={1600}>{THOUGHT_END}</Say>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <div className="flex justify-center gap-[1.4em] [--cell:1.05em]">
        {([["steps first", false, CHECKED_STEPS], ["thinking", true, CHECKED]] as const).map(([name, all, count]) => (
          <div key={name} className="flex flex-col items-center gap-[0.35em]">
            <p className="t-small font-semibold">{name}</p>
            <Marked all={all} />
            <p className="font-semibold tabular-nums">{count} of {ASKED.several}</p>
          </div>
        ))}
      </div>
      <Small>a filled box: the answer holds a word such as “wait”</Small>
    </Col>
  );
  return (
    <Col className="!gap-[0.45em]">
      <Small>thinking, another question about dates</Small>
      {WRONG_CHECKS.map((line, i) => <Quote key={line} ms={i * 300}>{line}</Quote>)}
      <Down ms={900} />
      <Say tone="bad" ms={1000} className="text-[1.2em]">{DATE_WRONG}</Say>
      <Small ms={1200}>the right date: {DATE_WRONG_RIGHT}</Small>
    </Col>
  );
}

/* ---------- how much should it think ---------- */
const LEVELS = ["low", "medium", "high"];
const Setting = ({ on, off }: { on: number; off?: "gone" }) => (
  <span role="img" aria-label={`effort: ${LEVELS[on]}${off ? ", and no off" : ""}`} className="flex overflow-hidden rounded-md border border-control-border font-semibold">
    {off ? <span className="border-r border-control-border px-[0.8em] py-[0.3em] font-normal text-muted-foreground line-through">off</span> : null}
    {LEVELS.map((l, i) => <span key={l} {...now(i === on)} className={cn("px-[0.9em] py-[0.3em]", i && "border-l border-control-border", i === on && "bg-foreground text-background")}>{l}</span>)}
  </span>
);
const Switch = ({ on }: { on: boolean }) => (
  <span className="flex shrink-0 items-center gap-[0.35em]">
    <span aria-hidden="true" className={cn("relative block h-[1.1em] w-[2em] rounded-full border-[1.5px] border-foreground", on && "bg-foreground")}><i className={cn("absolute top-[0.1em] size-[0.65em] rounded-full", on ? "right-[0.15em] bg-background" : "left-[0.15em] bg-foreground")} /></span>
    <b className="t-small">{on ? "thinking on" : "off"}</b>
  </span>
);

export function ThinkEffort({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      {([["work with dates", "steps first often wrong", true], ["refunds", "steps first right already", false]] as const).map(([name, why, on], i) => (
        <Card key={name} title={name} ms={i * 300}>
          <div className="flex items-center justify-between gap-[0.6em]"><span className="t-small text-muted-foreground">{why}</span><Switch on={on} /></div>
        </Card>
      ))}
      <Small>in our test</Small>
    </Col>
  );
  if (at === 1) return <Col><Small>reasoning effort</Small><Setting on={1} /></Col>;
  if (at === 2) return (
    <Col>
      <div className="grid w-full grid-cols-2 items-end gap-[1em]">
        {([["low", 2], ["high", 6]] as const).map(([level, rows], k) => (
          <div key={level} className="flex flex-col items-center gap-[0.4em]">
            <Card title="thinking"><Lines n={rows} ms={k * 300} className="mt-[0.3em]" /></Card>
            <Box className="t-small w-full">answer</Box>
            <b>{level}</b>
          </div>
        ))}
      </div>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <table className="w-full border-separate text-center" style={{ borderSpacing: "0.2em" }}>
        <thead><tr><th />{LEVELS.map((l) => <th key={l} className="t-small font-semibold">{l}</th>)}</tr></thead>
        <tbody>
          {["kind 1", "kind 2", "kind 3"].map((kind, r) => (
            <tr key={kind} className="sc-fade" style={wait(r * 200)}>
              <th className="t-small text-left font-medium">your {kind}</th>
              {LEVELS.map((l) => <td key={l} className="rounded border border-dashed border-muted-foreground py-[0.5em] text-muted-foreground">?</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <Small>right answers, tokens and time, from your own test</Small>
    </Col>
  );
  return (
    <Col>
      <Small>some newer models</Small>
      <Setting on={0} off="gone" />
    </Col>
  );
}

/* ---------- the whole picture ---------- */
const Arrow = () => (
  <>
    <ArrowRightIcon aria-hidden="true" className="size-[1.1em] shrink-0 self-center text-muted-foreground max-[899px]:hidden" />
    <ArrowDownIcon aria-hidden="true" className="size-[0.9em] shrink-0 self-center text-muted-foreground min-[900px]:hidden" />
  </>
);
const Stage = ({ name, icon: Icon, at, from, to, children }: { name: string; icon: typeof CpuIcon; at: number; from: number; to: number; children?: ReactNode }) => (
  <div {...now(at >= from && at <= to)} className={cn("flex w-full flex-col gap-[0.25em] rounded-lg border bg-card px-[0.6em] py-[0.3em] text-left max-[899px]:py-[0.15em] max-[899px]:flex-row max-[899px]:flex-wrap max-[899px]:items-baseline max-[899px]:gap-x-[0.8em] min-[900px]:min-h-[14em] min-[900px]:flex-1", at >= from && at <= to && "border-[1.5px] border-foreground bg-accent", at < from && "border-dashed")}>
    <p className="t-small flex items-center gap-[0.35em] font-semibold"><Icon aria-hidden="true" className="size-[1.1em] shrink-0" />{name}</p>
    {at >= from ? <div className={"t-small flex flex-col gap-[0.2em] max-[899px]:flex-row max-[899px]:flex-wrap max-[899px]:items-baseline max-[899px]:gap-x-[0.8em]"}>{children}</div> : null}
  </div>
);

export function ThinkWhole({ at }: { at: number }) {
  return (
    <div className="mx-auto flex w-full max-w-[70em] flex-col items-stretch gap-[0.15em] min-[900px]:flex-row min-[900px]:items-stretch min-[900px]:gap-[0.4em] min-[900px]:text-[1.25em]">
      <Stage name="the message" icon={MessageSquareIcon} at={at} from={0} to={0}>
        <p>“My lamp and my earbuds came 25 days ago, and I opened both. Can they go back?”</p>
      </Stage>
      <Arrow />
      <Stage name="a first call" icon={ListTreeIcon} at={at} from={1} to={1}>
        <p className="sc-in font-mono">{'{"kind": "returns"}'}</p>
      </Stage>
      <Arrow />
      <Stage name="the request" icon={FileTextIcon} at={at} from={2} to={3}>
        <p>return page, message, delivery date</p>
        <p className="sc-in font-mono">effort: high</p>
        {at >= 3 ? <p className="sc-in font-mono">max_tokens: high</p> : null}
      </Stage>
      <Arrow />
      <Stage name="the model" icon={CpuIcon} at={at} from={4} to={4}>
        <Cells runs={[{ look: "think", n: 40 }, { look: "out", n: 8 }]} columns={16} cell={0.55} label="thinking, then the answer" />
        <Looks names={{ think: "thinking", out: "answer" }} />
        <p className="sc-in">say: “Only the lamp. Opened earbuds have 14 days.”</p>
      </Stage>
      <Arrow />
      <Stage name="your code" icon={CodeIcon} at={at} from={5} to={6}>
        <Say tone="ok">stop reason: end_turn</Say>
        {at >= 6 ? <><p className="sc-in">25 days: lamp ≤ 30, earbuds &gt; 14</p><Say tone="ok" ms={350}>agrees</Say></> : null}
      </Stage>
    </div>
  );
}
