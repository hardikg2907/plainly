import { ArrowRightIcon, MessageSquareIcon, PlusIcon, ThumbsUpIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Json, Said } from "./api-parts";
import { CALLS, Col, Gate, LIMIT_HEADS, Look, Meter, MISTAKES, Six, TimeLine, Totals } from "./choose-parts";
import { ALL_WRONG, BAR, CASCADE, GRANITE, HALVES, HAND, LLAMA, LONG, LONG_START, MISSED, MISTAKE, MODELS, STILL_MISSED, OURS, PAIR, PAIR_TEST, PHI, QWEN, SAFETY_N, SAFETY_RULE, SHORT, CALLED, TEAMS, TESTED, TIMES, TIMES_MEAN, TIMES_MIDDLE, TIMES_P95, UNDER_MEAN, WEAK } from "./choose.data";
import { Down, Part, Sheet } from "./parts";
import { LOOK, Moves, Prompt, RIGHT_LOOK } from "./prompts-parts";
import { Ask, Mark, Note, range, Reply, Say, Title, wait } from "./shapes";

const Card = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => (
  <div className={cn("w-full rounded-lg border bg-card px-[0.8em] py-[0.4em] text-left", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</div>
);
/** A name, its bar and its number, for counts and times that are not one row for each model. */
const Bar = ({ name, value, max, text, quiet, lit, ms, room }: { name: ReactNode; value: number; max: number; text?: ReactNode; quiet?: boolean; lit?: boolean; ms?: number; room?: string }) => (
  <div className={cn("w-full rounded-md border-[1.5px] border-transparent px-[0.35em] text-left", lit && "border-foreground bg-accent")}>
    <p className={cn("t-small", lit && "font-bold")}>{name}</p>
    <Meter value={value} max={max} text={text} quiet={quiet} ms={ms} room={room ?? "3.2em"} />
  </div>
);

/* ---------- two shortcuts ---------- */
export function ChooseWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.4em]">
      <Six head={["billion parameters", `right, of ${TESTED}`]} cols="1fr 1fr" lit={[PHI.name]} cells={(m, i) => [
        <Meter quiet value={m.parameters} max={4} text={m.parameters.toFixed(1)} ms={i * 60} />,
        <Meter value={m.right} max={TESTED} ms={200 + i * 60} />,
      ]} />
      <Note ms={600}>the largest is fifth in right answers</Note>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Ask className="text-left">Say: How do I get a refund?</Ask>
      <div className="grid w-full grid-cols-2 gap-[0.5em]">
        {["model A", "model B"].map((name, i) => (
          <Card key={name} ms={300 + i * 200} className={cn(!i && "border-[1.5px] border-foreground")}>
            <p className="font-semibold">{name}</p>
            <span aria-hidden="true" className="my-[0.4em] flex flex-col gap-[0.35em]">{range(3).map((k) => <i key={k} className={cn("block h-[0.2rem] rounded-full bg-track", k === 2 && "w-1/2")} />)}</span>
          </Card>
        ))}
      </div>
      <p className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(900)}><ThumbsUpIcon aria-hidden="true" className="size-[1.1em]" />a person votes: A is better</p>
      <Note ms={1100}>the names of the models stay hidden</Note>
    </Col>
  );
  return (
    <Col>
      <Card>
        <p className="t-small text-muted-foreground">in private: many versions of one maker</p>
        <div className="mt-[0.3em] grid grid-cols-4 gap-[0.3em]">{range(8).map((i) => <span key={i} className={cn("t-small rounded border text-center", i === 5 ? "border-[1.5px] border-foreground bg-accent font-bold" : "border-dashed border-muted-foreground")}>{i + 1}</span>)}</div>
      </Card>
      <Down ms={500} />
      <Card ms={700}>
        <p className="t-small text-muted-foreground">on the public list</p>
        <p className="font-semibold">only version 6, the best one</p>
      </Card>
    </Col>
  );
}

/* ---------- what the mistakes cost ---------- */
const euros = (x: number) => x.toFixed(2);
const handRows = (price: number) => ([["small", HAND.small], ["large", HAND.large]] as const).map(([name, m]) => ({
  name: <>{name}: {euros(m.calls)} + {m.wrong} × {price}</>, calls: m.calls, mistakes: m.wrong * price, text: `${euros(m.calls + m.wrong * price)} euros`,
}));
export function ChooseHand({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.5em]">
      <Part className="flex w-full items-center justify-center gap-[0.5em]"><Look of={CALLS} />cost of the calls</Part>
      <PlusIcon aria-hidden="true" className="size-[1.2em]" />
      <Part ms={300} className="flex w-full items-center justify-center gap-[0.5em]"><Look of={MISTAKES} />wrong answers × price of one mistake</Part>
      <Down ms={500} />
      <Part ms={700} on>total cost</Part>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Title className="!mb-0">Say 1,000 messages</Title>
      <Sheet head={["model", "calls, euros", "wrong"]} rows={[["small", euros(HAND.small.calls), HAND.small.wrong], ["large", euros(HAND.large.calls), HAND.large.wrong]]} />
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Title className="!mb-0">A wrong team costs {HAND.mistake} euro</Title>
      <Totals most={85} rows={handRows(HAND.mistake).slice(0, 1)} />
      <Note ms={600}>the calls, {euros(HAND.small.calls)} euros, are too small to see</Note>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Title className="!mb-0">A wrong team costs {HAND.mistake} euro</Title>
      <Totals most={85} rows={handRows(HAND.mistake)} />
      <Note ms={600}>the small model’s calls are too small to see</Note>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Title className="!mb-0">A wrong team costs {HAND.cheap} euros</Title>
      <Note>new scale</Note>
      <Totals most={2.4} rows={handRows(HAND.cheap)} />
    </Col>
  );
  if (at === 5) {
    const even = (HAND.large.calls - HAND.small.calls) / (HAND.small.wrong - HAND.large.wrong), most = 2 * even;
    return (
      <Col className="!gap-[0.3em]">
        <Title className="!mb-0">The price of one mistake, in euros</Title>
        <div className="grid w-full grid-cols-2 gap-[0.3em] pt-[0.6em]">
          <Part className="!font-medium">small is cheaper</Part>
          <Part ms={300} className="!font-medium">large is cheaper</Part>
        </div>
        <div className="w-full px-[1em]">
          <div className="relative h-[2.6em] border-b-[1.5px] border-muted-foreground">
            <span className="sc-fade absolute inset-y-0 left-1/2 border-l-[2px] border-foreground" style={wait(500)} />
          </div>
          <div className="relative h-[1.6em] tabular-nums">{[0, HAND.cheap, even, most].map((v, i) => <span key={v} className={cn("absolute top-[0.2em]", i === 3 ? "-translate-x-full" : "-translate-x-1/2", i === 2 ? "font-bold" : "text-muted-foreground")} style={{ left: `${(100 * v) / most}%` }}>{v ? euros(v) : 0}</span>)}</div>
        </div>
        <p className="sc-in font-semibold" style={wait(700)}>at {euros(even)}, both cost {euros(HAND.small.calls + HAND.small.wrong * even)} euros</p>
      </Col>
    );
  }
  return (
    <Col>
      <Title className="!mb-0">{CALLED[GRANITE.name]}, 1,000 messages</Title>
      <Note>a million tokens: {euros(GRANITE.price_in)} euros in, {euros(GRANITE.price_out)} out</Note>
      <Totals most={170} rows={[{ name: <>calls {euros(GRANITE.calls_euros)} + mistakes {GRANITE.mistakes}</>, calls: GRANITE.calls_euros, mistakes: GRANITE.mistakes, text: `${euros(GRANITE.total_euros)} euros` }]} />
      <Note ms={600}>the calls, {euros(GRANITE.calls_euros)} euros, are too small to see</Note>
    </Col>
  );
}

/* ---------- the slow calls ---------- */
const place = Math.ceil((TIMES.length * 95) / 100);
/** The times in order, with the places that the reader counts to. */
const Order = ({ lit, framed }: { lit?: number; framed?: number }) => (
  <ol className="grid w-full grid-cols-10 gap-x-[0.15em] gap-y-[0.2em] tabular-nums">
    {TIMES.map((t, i) => (
      <li key={i} className="flex flex-col items-center">
        <span className={cn("t-small w-full rounded-[3px] border text-center", lit === i + 1 ? "border-[2px] border-foreground bg-accent font-bold" : framed && i < framed ? "border-[1.5px] border-foreground" : "bg-card")}>{t}</span>
        <span className={cn("t-small h-[1.4em]", lit === i + 1 ? "font-bold" : "text-muted-foreground")}>{[1, 10, place, TIMES.length].includes(i + 1) ? i + 1 : null}</span>
      </li>
    ))}
  </ol>
);
const TICKS = [0, 1, 2, 3];
export function ChooseSlow({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Title className="!mb-0">Say {TIMES.length} calls</Title>
      <TimeLine times={TIMES} max={3} ticks={TICKS} />
      <Order />
    </Col>
  );
  if (at === 1) return (
    <Col>
      <TimeLine times={TIMES} max={3} ticks={TICKS} high="6.5em" marks={[{ at: TIMES_MIDDLE, name: `middle ${TIMES_MIDDLE}`, side: "right" }, { at: TIMES_MEAN, name: `mean ${Math.round(TIMES_MEAN * 1000) / 1000}`, side: "right", low: true }]} />
      <Order />
      <Note ms={600}>{TIMES.length - UNDER_MEAN} calls take longer than the mean</Note>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <TimeLine times={TIMES} max={3} ticks={TICKS} lit={place - 1} />
      <Order lit={place} />
      <p className="sc-in font-semibold" style={wait(700)}>place {place} of {TIMES.length}: p95 = {TIMES_P95} seconds</p>
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      <TimeLine times={TIMES} max={3} ticks={TICKS} hollow={place} />
      <Order framed={place} />
      <div className="flex w-full flex-col gap-[0.25em] text-left">
        {[`right answers: at least ${BAR.right}`, `safety: at least ${BAR.safety}`].map((l) => <p key={l} className="t-small rounded-md border bg-card px-[0.6em]">{l}</p>)}
        <p className="t-small sc-in rounded-md border-[1.5px] border-dashed border-foreground px-[0.6em] font-semibold" style={wait(600)}>p95: at most … seconds</p>
      </div>
    </Col>
  );
}

/* ---------- slow calls and their repair ---------- */
/** A value before a change in grey, and after it in black. */
const Change = ({ name, before, after, max, text, ms = 0 }: { name: string; before: number; after: number; max: number; text?: [string, string]; ms?: number }) => (
  <div className="w-full text-left">
    <p className="t-small font-semibold">{name}</p>
    {[[LONG.limit, before, text?.[0]], [SHORT.limit, after, text?.[1]]].map(([limit, value, shown], i) => (
      <div key={i} className="grid grid-cols-[2.4em_1fr] items-center gap-x-[0.4em]">
        <span className="t-small tabular-nums">{limit}</span>
        <Meter quiet={!i} value={value as number} max={max} text={shown} ms={ms + i * 300} room="3.2em" />
      </div>
    ))}
  </div>
);
const counts = (right: number, safety: number) => (
  <span className="t-small mt-[0.2em] flex gap-[1.2em]">
    <span className="flex items-center gap-[0.35em]">right <Gate value={right} least={BAR.right} ms={600} /></span>
    <span className="flex items-center gap-[0.35em]">safety <Gate value={safety} least={BAR.safety} ms={600} /></span>
  </span>
);
/** The calls that the limit of tokens cut, which are also the slow ones. */
const SLOW_FROM = [...LONG.seconds].sort((a, b) => b - a)[LONG.count - 1]!;
const UNDER_HALF = LONG.seconds.filter((s) => s < 0.5).length;
const Granite = () => (
  <Col className="!gap-[0.4em]">
    <Title className="!mb-0">{CALLED[GRANITE.name]}: {TESTED} calls</Title>
    <TimeLine times={LONG.seconds} max={27} ticks={[0, 5, 10, 15, 20, 25]} slow={SLOW_FROM} high="6em"
      marks={[{ at: GRANITE.median, name: `middle ${GRANITE.median.toFixed(2)}`, side: "right" }, { at: GRANITE.p95, name: `p95 ${GRANITE.p95.toFixed(1)}`, side: "left" }]} />
    <Note ms={500}>the mark at the left holds {UNDER_HALF} calls under 0.5 s</Note>
    <p className="t-small sc-in font-semibold" style={wait(800)}>open circles: {LONG.count} calls of {Math.floor(SLOW_FROM)} s or more</p>
  </Col>
);
const SLOWEST = Math.max(...LONG.seconds);
const Sorted = () => (
  <div className="w-full text-left">
    <p className="t-small text-muted-foreground">height: seconds, up to {SLOWEST.toFixed(1)}</p>
    <div role="img" aria-label={`The times of ${TESTED} calls in order. The last ${LONG.count} are far longer than the others.`} className="flex h-[5.5em] w-full items-end gap-px border-b-[1.5px] border-muted-foreground">
      {[...LONG.seconds].sort((a, b) => a - b).map((s, i) => <i key={i} className={cn("sc-rise block min-h-px flex-1", s >= SLOW_FROM ? "bg-foreground" : "bg-foreground/45")} style={{ height: `${(100 * s) / SLOWEST}%`, ...wait(Math.min(i * 4, 500)) }} />)}
    </div>
    <p className="t-small flex justify-between gap-[0.6em]"><span className="text-muted-foreground">{TESTED} calls, fast to slow</span><b>p95: call {Math.ceil((TESTED * 95) / 100)}</b></p>
    <p className="t-small flex items-center gap-[0.35em]"><Look of="bg-foreground" />the {LONG.count} long calls</p>
  </div>
);
const Schema = ({ teams }: { teams: string[] }) => (
  <Card>
    <p className="t-small text-muted-foreground">the schema of the answer</p>
    <code className="block font-mono text-[max(var(--smallest),0.85em)]">"team": {"{"} "enum": [{teams.map((t) => `"${t}"`).join(", ")}] {"}"}</code>
  </Card>
);
export function ChooseLimit({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.4em]">
      <Title className="!mb-0">p95 of the six, in seconds</Title>
      <Six cols="1fr" lit={[GRANITE.name]} cells={(m, i) => [<Meter value={m.p95} max={GRANITE.p95} text={m.p95.toFixed(2)} ms={i * 80} room="3.2em" />]} />
    </Col>
  );
  if (at === 1) return <Granite />;
  if (at === 2) return (
    <Col className="!gap-[0.5em]">
      <Ask className="t-small self-start text-left">{LONG.example.text}</Ask>
      <div className="sc-in flex w-full flex-col items-end gap-[0.2em]" style={wait(300)}>
        <span className="t-small text-muted-foreground">{CALLED[GRANITE.name]} wrote</span>
        <Reply className="t-small w-full text-left">
          {LONG_START.map((line, i) => <span key={i} className="block"><Said text={line} /></span>)}
          <span aria-hidden="true" className="mt-[0.4em] flex flex-col gap-[0.35em]">{range(4).map((i) => <i key={i} className="sc-bar block h-[0.2rem] rounded-full bg-track" style={wait(600 + i * 250)} />)}</span>
        </Reply>
      </div>
      <p className="sc-in font-semibold" style={wait(1500)}>… on to {LONG.limit} tokens</p>
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.5em]">
      <Sorted />
      <Card ms={500}>
        <p className="t-small text-muted-foreground">one of these long answers names</p>
        <p className="flex flex-wrap gap-[0.3em]">{[...new Set(LONG.teams_in_example)].map((team) => <span key={team} className="t-small rounded border px-[0.4em]">{team}</span>)}</p>
        <Say tone="bad" className="t-small" ms={800}>your code can’t take one team</Say>
      </Card>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Json title="the request" fields={[
        { name: "model", value: `"${GRANITE.name}"` },
        { name: "system", value: `"…"` },
        { name: "messages", value: "[…]" },
        { name: "max_tokens", value: <><s className="text-muted-foreground">{LONG.limit}</s> <b>{SHORT.limit}</b></>, lit: true },
      ]} />
      <Note ms={400}>the team comes first, so {SHORT.limit} tokens are enough to hold it</Note>
    </Col>
  );
  if (at === 5) return (
    <Col className="!gap-[0.35em]">
      <p className="t-small text-muted-foreground">at a limit of {LONG.limit} tokens and of {SHORT.limit}</p>
      <Change name={`right answers, of ${TESTED}`} before={GRANITE.right} after={SHORT.right} max={TESTED} />
      <Change name={`safety messages found, of ${SAFETY_N}`} before={GRANITE.safety} after={SHORT.safety} max={SAFETY_N} ms={200} />
      <Change name="p95, in seconds" before={GRANITE.p95} after={SHORT.p95} max={GRANITE.p95} text={[GRANITE.p95.toFixed(1), SHORT.p95.toFixed(2)]} ms={400} />
    </Col>
  );
  if (at === 6) return (
    <Col className="!gap-[0.5em]">
      <Card>
        <p className="t-small text-muted-foreground">the reply</p>
        <Reply className="t-small w-full whitespace-pre-line"><Said text={SHORT.example} /></Reply>
        <p className="t-small mt-[0.3em] font-mono">stop reason: <b>max_tokens</b></p>
      </Card>
      <Down ms={400} />
      <Part ms={600} on>your code takes the team: {SHORT.example.split("\n")[0]}</Part>
    </Col>
  );
  if (at === 7) return (
    <Col>
      <Card>
        <p className="t-small">the {TESTED} test messages: the limit was found here</p>
        <span aria-hidden="true" className="mt-[0.3em] grid gap-x-[3px] gap-y-[1px]" style={{ gridTemplateColumns: "repeat(15, minmax(0, 1fr))" }}>{range(TESTED).map((i) => <MessageSquareIcon key={i} strokeWidth={1.8} className="h-[1.15em] w-full" />)}</span>
      </Card>
      <div className="sc-in w-full rounded-lg border-[1.5px] border-dashed border-foreground px-[0.8em] py-[1.2em]" style={wait(500)}>
        <p className="font-semibold">new messages</p>
        <p className="t-small">the repair has not seen them yet</p>
      </div>
    </Col>
  );
  if (at === 8) return (
    <Col className="!gap-[0.5em]">
      <Schema teams={TEAMS} />
      <Ask className="t-small text-left">{LONG.example.text}</Ask>
      <Down ms={300} />
      <Part ms={400}>two requests, one team</Part>
      <Say tone="bad" ms={700}>nothing goes to a person</Say>
    </Col>
  );
  if (at === 10) return (
    <Col className="!gap-[0.5em]">
      <Schema teams={[...TEAMS, "unclear"]} />
      <Part ms={300} on>unclear goes to a person</Part>
      <Note ms={500}>the prompt says when to write it</Note>
      <Part ms={700} className="w-full border-dashed !font-medium">behind it, as a guard: max_tokens {SHORT.limit}</Part>
      <Note ms={900}>our runs had the guard, and no schema</Note>
    </Col>
  );
  return (
    <Col>
      <Title className="!mb-0">1,000 messages, in euros</Title>
      <Note>a wrong team: {MISTAKE} euro</Note>
      <Totals most={200} rows={[
        { name: <>{CALLED[GRANITE.name]}, limit {SHORT.limit}</>, calls: SHORT.calls_euros, mistakes: SHORT.mistakes, text: Math.round(SHORT.total_euros), under: counts(SHORT.right, SHORT.safety) },
        { name: CALLED[QWEN.name], calls: QWEN.calls_euros, mistakes: QWEN.mistakes, text: Math.round(QWEN.total_euros), under: counts(QWEN.right, QWEN.safety) },
      ]} />
      <Note ms={600}>the calls are too small to see</Note>
    </Col>
  );
}

/* ---------- a model and its prompt ---------- */
const PROMPTS = ["with the examples", "without them"];
const pairCount = (name: string, only: number) => <p className="t-small">only {CALLED[name]} right: <b>{only}</b></p>;
const Halves = () => (
  <Col className="!gap-[0.4em]">
    <Title className="!mb-0">One of the {HALVES.splits.toLocaleString("en-US")} cuts</Title>
    {[["A", "a"], ["B", "b"]].map(([right, wrong], half) => {
      const marks = [...HALVES.round.marks].filter((c) => c === right || c === wrong);
      const count = marks.filter((c) => c === right).length;
      return (
        <div key={right} className="sc-in w-full text-left" style={wait(half * 400)}>
          <p className="t-small">{half ? "the other half" : <>the best of six on this half: <b>{CALLED[HALVES.round.model]}</b></>}</p>
          <span aria-hidden="true" className="grid gap-[2px]" style={{ gridTemplateColumns: "repeat(25, minmax(0, 1fr))" }}>{marks.map((c, i) => <i key={i} className={cn("block aspect-square rounded-[1px]", c === right ? RIGHT_LOOK : LOOK.off)} />)}</span>
          <p className="font-semibold">{count} of {HALVES.half} right</p>
        </div>
      );
    })}
    <p className="t-small text-muted-foreground">grey: right · empty: wrong</p>
  </Col>
);
export function ChooseTogether({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.5em]">
      <Prompt parts={["task", "teams", "rules", "form", "examples", "message"]} lit="examples" content={{ examples: <><s>solved examples</s> <b>taken out</b></> }} />
      <Note ms={400}>the same {TESTED} messages, and all six models again</Note>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.4em]">
      <Title className="!mb-0">With the examples, of {TESTED}</Title>
      <Bar name={CALLED[LLAMA.name]} value={LLAMA.right} max={TESTED} />
      <Bar name={CALLED[PHI.name]} value={PHI.right} max={TESTED} ms={200} />
      <Card ms={500}>
        {pairCount(LLAMA.name, PAIR_TEST.full.only_a)}
        {pairCount(PHI.name, PAIR_TEST.full.only_b)}
        <p className="t-small">sign test: p = {PAIR_TEST.full.p.toFixed(2)}</p>
      </Card>
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.35em]">
      {[LLAMA, PHI].map((m, k) => (
        <div key={m.name} className="w-full">
          <p className="text-left font-semibold">{CALLED[m.name]}, of {TESTED}</p>
          <Bar name={PROMPTS[0]} value={m.right} max={TESTED} quiet ms={k * 200} />
          <Bar name={PROMPTS[1]} value={m.bare_prompt} max={TESTED} ms={400 + k * 200} />
        </div>
      ))}
      <Card ms={700}>
        <p className="t-small text-muted-foreground">without the examples</p>
        {pairCount(LLAMA.name, PAIR_TEST.bare.only_a)}
        {pairCount(PHI.name, PAIR_TEST.bare.only_b)}
        <p className="t-small">sign test: p under 0.0001</p>
      </Card>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <div className="grid w-full grid-cols-2 gap-[0.5em]">
        {[LLAMA, PHI].flatMap((m) => [m.right, m.bare_prompt].map((count, i) => (
          <Card key={`${m.name}-${i}`} ms={i * 250} className="text-center">
            <p className="font-semibold">{CALLED[m.name]}</p>
            <p className="t-small">{PROMPTS[i]}</p>
            <p className="text-[1.4em] font-bold tabular-nums">{count}</p>
          </Card>
        )))}
      </div>
      <Note ms={600}>each pair has its own count</Note>
    </Col>
  );
  if (at === 4) return <Halves />;
  return (
    <Col>
      <Title className="!mb-0">The best of six, right of {HALVES.half}</Title>
      <Bar name="on the half that chose it" value={HALVES.own_half} max={HALVES.half} text={HALVES.own_half.toFixed(1)} />
      <Bar name="on the other half" value={HALVES.other_half} max={HALVES.half} text={HALVES.other_half.toFixed(1)} ms={300} />
      <Note ms={500}>mean of {HALVES.splits.toLocaleString("en-US")} cuts</Note>
      <Part ms={800} className="w-full border-dashed">new messages, kept aside for the last score</Part>
    </Col>
  );
}

/* ---------- two models together ---------- */
/** One box for each message: grey is right and empty is wrong at the first model. A thick frame is sent on. */
const Sent = () => (
  <Col className="!gap-[0.45em]">
    <Title className="!mb-0">{TESTED} messages at {CALLED[CASCADE.small]}</Title>
    <span role="img" aria-label={`${CASCADE.sent} messages are sent on: ${CASCADE.found} wrong at first and ${CASCADE.sent_though_right} right. ${CASCADE.mistakes_of_small - CASCADE.found} wrong ones stay.`} className="grid w-full gap-[3px]" style={{ gridTemplateColumns: "repeat(15, minmax(0, 1fr))" }}>
      {[...CASCADE.boxes].map((c, i) => <i key={i} className={cn("block aspect-[3/2] rounded-[2px]", c === "0" || c === "2" ? RIGHT_LOOK : LOOK.off, (c === "2" || c === "3") && "border-[2.5px] !border-foreground")} />)}
    </span>
    <p className="t-small flex flex-wrap justify-center gap-x-[1em]">
      {[["right", RIGHT_LOOK], ["wrong", LOOK.off], ["sent on", "border-[2.5px] border-foreground"]].map(([name, look]) => <span key={name} className="inline-flex items-center gap-[0.35em]"><i aria-hidden="true" className={cn("inline-block h-[0.8em] w-[1.1em] rounded-[2px]", look)} />{name}</span>)}
    </p>
    <Card ms={600}>
      <p className="t-small"><b>{CASCADE.sent}</b> sent on: {CASCADE.found} wrong at first, {CASCADE.sent_though_right} right</p>
      <p className="t-small"><b>{CASCADE.mistakes_of_small - CASCADE.found}</b> wrong ones stay behind</p>
    </Card>
  </Col>
);
const Cost = ({ n, what, ms }: { n: ReactNode; what: string; ms?: number }) => (
  <Card ms={ms} className="flex items-center gap-[0.8em]"><b className="w-[4em] shrink-0 text-[1.2em] font-bold tabular-nums">{n}</b><span className="t-small">{what}</span></Card>
);
const prices = (m: { name: string; price_in: number; price_out: number }) => [CALLED[m.name], m.price_in.toFixed(2), m.price_out.toFixed(2)];
const ALONE = `${CALLED[OURS.name]} alone`;
export function ChooseCascade({ at }: { at: number }) {
  if (at === 11) return (
    <Col className="!gap-[0.5em]">
      <Note>say: one answer with its logprobs</Note>
      <Reply className="t-small">Team: returns</Reply>
      <Bar name="returns" value={55} max={100} text="55%" ms={300} />
      <Bar name="repairs, the next best" value={41} max={100} text="41%" quiet ms={500} />
      <Part ms={800} on>close, so perhaps doubt: test it</Part>
    </Col>
  );
  if (at === 0) return (
    <Col className="!gap-[0.5em]">
      <Part>messages</Part>
      <Down ms={200} />
      <Part ms={300} on>first model</Part>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        <div className="flex flex-col items-center gap-[0.3em]"><Down ms={500} /><Part ms={600} className="w-full">most: the answer goes out</Part></div>
        <div className="flex flex-col items-center gap-[0.3em]"><Down ms={800} /><Part ms={900} className="w-full border-dashed">a few: a second model</Part></div>
      </div>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.45em]">
      <Ask className="t-small self-start text-left">{CASCADE.example.text}</Ask>
      <div className="grid w-full grid-cols-2 gap-[0.5em]">
        {[["prompt 1", CASCADE.example.full], ["prompt 2", CASCADE.example.bare]].map(([name, answer], i) => {
          const tone = answer!.includes(CASCADE.example.team) ? "ok" : "bad";
          return (
            <div key={name} className="sc-in flex flex-col items-center gap-[0.2em]" style={wait(300 + i * 200)}>
              <span className="t-small text-muted-foreground">first model, {name}</span>
              <Reply className="t-small" tone={tone}>{answer!.trim()}</Reply>
              <Say tone={tone} className="t-small">{tone === "ok" ? "right" : "wrong"}</Say>
            </div>
          );
        })}
      </div>
      <p className="sc-in font-semibold" style={wait(900)}>they differ, so it goes on</p>
      <Down ms={1000} />
      <div className="sc-in flex flex-col items-center gap-[0.2em]" style={wait(1100)}>
        <span className="t-small text-muted-foreground">second model</span>
        <Reply className="t-small" tone="ok">{CASCADE.example.second}</Reply>
        <Say tone="ok" className="t-small">right</Say>
      </div>
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">Say one message costs</Title>
      <Cost n={PAIR.small} what="first call of the first model" />
      <Cost n={PAIR.small} what="second call of the first model" ms={300} />
      <Cost n={<>{PAIR.share} × {PAIR.large}</>} what={`second model, for ${PAIR.share * 100} of 100 messages`} ms={600} />
    </Col>
  );
  if (at === 3) {
    const both = 2 * PAIR.small + PAIR.share * PAIR.large;
    return (
      <Col>
        <Title className="!mb-0">Cost of one message</Title>
        <Bar name={<>the cascade: {2 * PAIR.small} + {PAIR.share * PAIR.large}</>} value={both} max={PAIR.large} />
        <Bar name="the second model alone" value={PAIR.large} max={PAIR.large} quiet ms={300} />
      </Col>
    );
  }
  if (at === 4) return (
    <Col className="!gap-[0.4em]">
      <Part>one message</Part>
      <Down />
      <div className="grid w-full grid-cols-2 gap-[0.5em]">
        {["full prompt", "no examples"].map((p, i) => <Card key={p} ms={200 + i * 200} className="text-center"><p className="font-semibold">{CALLED[CASCADE.small]}</p><p className="t-small">{p}</p></Card>)}
      </div>
      <p className="sc-in font-semibold" style={wait(700)}>do the two answers differ?</p>
      <Down ms={800} />
      <Card ms={900} className="border-dashed text-center"><p className="font-semibold">{CALLED[CASCADE.large]}</p><p className="t-small">full prompt</p></Card>
    </Col>
  );
  if (at === 5) return <Sent />;
  if (at === 6) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">Right answers, of {TESTED}</Title>
      <Bar name="the cascade" value={CASCADE.right} max={TESTED} />
      <Bar name={ALONE} value={CASCADE.large_alone} max={TESTED} quiet ms={300} />
      <Moves most={CASCADE.better} rows={[{ name: `messages, against ${ALONE}`, better: CASCADE.better, worse: CASCADE.worse }]} />
    </Col>
  );
  if (at === 7) return (
    <Col className="!gap-[0.5em]">
      <Note>Say these prices, in euros for a million tokens</Note>
      <Sheet head={["model", "in", "out"]} rows={[prices(QWEN), prices(OURS)]} />
      <Title className="!mt-[0.4em] !mb-0">Calls for 1,000 messages, euros</Title>
      <Bar name="the cascade" value={CASCADE.calls_euros} max={CASCADE.calls_euros} text={CASCADE.calls_euros.toFixed(2)} />
      <Bar name={ALONE} value={CASCADE.large_calls_euros} max={CASCADE.calls_euros} text={CASCADE.large_calls_euros} quiet ms={300} />
    </Col>
  );
  if (at === 8) return (
    <Col className="!gap-[0.35em]">
      {([["middle time, in seconds", CASCADE.large_median, CASCADE.median], ["p95, in seconds", CASCADE.large_p95, CASCADE.p95]] as const).map(([name, alone, both], k) => (
        <div key={name} className="w-full">
          <p className="text-left font-semibold">{name}</p>
          <Bar name={ALONE} value={alone} max={3.5} text={alone.toFixed(2)} quiet ms={k * 300} />
          <Bar name="the cascade" value={both} max={3.5} text={both.toFixed(2)} ms={200 + k * 300} />
        </div>
      ))}
    </Col>
  );
  if (at === 9) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">Right answers, of {TESTED}</Title>
      <Bar name={`cascade, ${CALLED[CASCADE.small]} first`} value={CASCADE.right} max={TESTED} quiet />
      <Bar name={ALONE} value={WEAK.large_alone} max={TESTED} quiet ms={200} />
      <Bar name={`cascade, ${CALLED[WEAK.small]} first`} value={WEAK.right} max={TESTED} lit ms={400} />
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      <Part>a message</Part>
      <Down ms={200} />
      <Part ms={300} on>router: code or a small model</Part>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        {["one model", "another model"].map((m, i) => <div key={m} className="flex flex-col items-center gap-[0.3em]"><Down ms={500 + i * 200} /><Part ms={600 + i * 200} className="w-full">{m}</Part></div>)}
      </div>
    </Col>
  );
}

/* ---------- what none of the six gets right ---------- */
const saidBy = (name: string) => MISSED.answers[MODELS.findIndex((m) => m.name === name)]!.trim();
const Answers = () => (
  <Six gap="0.05em" cols="1fr auto" cells={(m, i) => [
    <span className="t-small sc-fade" style={wait(i * 100)}>{saidBy(m.name)}</span>,
    <Say tone="bad" className="t-small" ms={300 + i * 100}>wrong</Say>,
  ]} />
);
export function ChooseNone({ at }: { at: number }) {
  if (at < 2) return (
    <Col className="!gap-[0.4em]">
      <Ask className="t-small text-left">{MISSED.text}</Ask>
      {at ? (
        <Card className="border-[1.5px] border-foreground">
          <p className="t-small text-muted-foreground">a rule of the prompt</p>
          <p className="t-small">{SAFETY_RULE.split(". ")[0]}.</p>
        </Card>
      ) : <Note>the six answers, to 1 of {ALL_WRONG} messages that all miss</Note>}
      <Answers />
    </Col>
  );
  const [before, after] = MISSED.text.split("melted");
  if (at === 2) return (
    <Col className="!gap-[0.5em]">
      <Ask className="t-small text-left">{before}<Mark>melted</Mark>{after}</Ask>
      <Down ms={200} />
      <Card ms={400} className="border-[1.5px] border-foreground">
        <p className="font-semibold">the word check, in code</p>
        <p className="t-small flex flex-wrap items-center gap-[0.4em]">the message says “melt” <ArrowRightIcon aria-label="so it goes to" className="size-[1em]" /> safety</p>
      </Card>
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.4em]">
      <Title className="!mb-0">Alone, and with the word check</Title>
      <Six head={LIMIT_HEADS} cols="1fr 1fr" cells={(m, i) => ([[m.right, m.checked.right, BAR.right], [m.safety, m.checked.safety, BAR.safety]] as const).map(([alone, checked, least]) => (
        <span className="flex items-center gap-[0.3em] tabular-nums">
          <span className="text-muted-foreground">{alone}</span>
          <ArrowRightIcon aria-label="with the check" className="size-[0.8em] shrink-0 text-muted-foreground" />
          <Gate value={checked} least={least} ms={i * 100} />
        </span>
      ))} />
    </Col>
  );
  if (at === 4) return (
    <Col className="!gap-[0.5em]">
      <div className="flex w-full flex-col gap-[0.3em] rounded-lg border-[1.5px] border-dashed border-foreground p-[0.5em]">
        {["the model", "its prompt", "its settings", "the code around it"].map((part, i) => <Part key={part} ms={i * 200} className="w-full">{part}</Part>)}
      </div>
      <p className="font-semibold">test them as one</p>
      <Note ms={900}>our words and our messages</Note>
    </Col>
  );
  return (
    <Col className="!gap-[0.4em]">
      <Ask className="t-small text-left">{STILL_MISSED.text}</Ask>
      <Note>no word to catch: all six say returns, right is other</Note>
      <Part className="w-full">a larger model</Part>
      <Part ms={300} className="w-full">a clearer prompt</Part>
      <Part ms={600} className="w-full">thinking: off in all our runs</Part>
      <Note ms={900}>try one strong model early</Note>
    </Col>
  );
}
