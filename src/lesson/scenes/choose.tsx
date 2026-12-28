import { ArrowRightIcon, BanIcon, CalendarDaysIcon, CheckIcon, CodeIcon, CoinsIcon, ListChecksIcon, ListOrderedIcon, MessageSquareIcon, MoveRightIcon, PlusIcon, RulerIcon, TrendingDownIcon, UserRoundIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Route } from "./api-parts";
import { BOXED, Down, LARGE, Part } from "./parts";
import { CALLS, Col, Gate, LIMIT_HEADS, Look, Meter, MISTAKES, Six } from "./choose-parts";
import { BAR, CLOSE_PAIR, COUNTED, GEMMA, GRANITE, LLAMA, OURS, PHI, QWEN, ROWS, SAFETY_N, SAFETY_PAIR, CALLED, TEAMS, TESTED } from "./choose.data";
import { Ask, Frame, Note, now, range, Reply, Say, Title, wait } from "./shapes";

const Chip = ({ children, dashed, className, ms }: { children: ReactNode; dashed?: boolean; className?: string; ms?: number }) => (
  <span className={cn("t-small rounded border bg-card px-[0.45em] py-[0.05em] text-center whitespace-nowrap", dashed && "border-dashed border-muted-foreground text-muted-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</span>
);
const Code = ({ children, className }: { children: ReactNode; className?: string }) => <code className={cn("block w-fit max-w-full rounded-md border bg-card px-[0.6em] py-[0.25em] font-mono text-[max(var(--smallest),0.85em)]", className)}>{children}</code>;
const Sheet = ({ tag, children, className, ms }: { tag: string; children: ReactNode; className?: string; ms?: number }) => (
  <div className={cn("w-full rounded-lg border bg-card px-[0.8em] py-[0.45em] text-left", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <p className="t-small text-muted-foreground">{tag}</p>
    {children}
  </div>
);
const Lines = ({ n }: { n: number }) => <span aria-hidden="true" className="my-[0.3em] flex flex-col gap-[0.35em]">{range(n).map((i) => <i key={i} className={cn("block h-[0.2rem] rounded-full bg-track", i === n - 1 && "w-2/3")} />)}</span>;

/* ---------- a list of scores ---------- */
const listScores = (lit?: string[]) => (
  <Col className="!gap-[0.4em]">
    <Title className="!mb-0">MMLU-Pro, scores from 0 to 100</Title>
    <Six cols="1fr" lit={lit} cells={(m, i) => [<Meter quiet={lit && !lit.includes(m.name)} value={m.public} max={100} text={m.public.toFixed(1)} ms={i * 80} />]} />
  </Col>
);
export function ChooseList({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Route way="right" label="message, full prompt" to={CALLED[OURS.name]} />
      <Sheet tag="a teammate’s list: model and score" ms={400}>
        {ROWS.map((m) => <p key={m.name} className="flex items-center justify-between gap-[0.6em]"><span className="t-small">{CALLED[m.name]}</span><span aria-hidden="true" className="block h-[0.3em] w-[40%] rounded-full bg-track" /></p>)}
      </Sheet>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">Say a benchmark</Title>
      {[["C", true], ["F", false], ["A", true]].map(([answer, ok], i) => (
        <div key={i} className="sc-in flex w-full items-center justify-between gap-[0.6em] rounded-lg border bg-card px-[0.8em] py-[0.3em] text-left" style={wait(i * 200)}>
          <span className="t-small">question {i + 1}<span className="text-muted-foreground">, right answer {answer}</span></span>
          <Say tone={ok ? "ok" : "bad"} className="t-small">{ok ? "right" : "wrong"}</Say>
        </div>
      ))}
      <Note>… and many more</Note>
      <Down ms={600} />
      <Part ms={700}>score: the share that is right</Part>
    </Col>
  );
  if (at === 2) return listScores();
  if (at === 3) return listScores([GRANITE.name, OURS.name, LLAMA.name]);
  return (
    <Col className="!gap-[0.4em]">
      <Title className="!mb-0">Our test: {TESTED} messages</Title>
      <Six head={[`right, of ${TESTED}`]} cols="1fr" cells={() => [<span className="rounded-[3px] border-[1.5px] border-dashed border-muted-foreground text-center text-muted-foreground">?</span>]} />
    </Col>
  );
}

/* ---------- why the list and your job differ ---------- */
export function ChooseDiffer({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Sheet tag="MMLU-Pro: a school or university question">
        <Lines n={2} />
        <span className="flex flex-wrap gap-[0.25em]">{[..."ABCDEFGHIJ"].map((o, i) => <Chip key={o} ms={i * 40}>{o}</Chip>)}</span>
      </Sheet>
      <Sheet tag="your job: a message of a customer" ms={500}>
        <Lines n={2} />
        <span className="flex flex-wrap gap-[0.25em]">{TEAMS.map((team) => <Chip key={team}>{team}</Chip>)}</span>
      </Sheet>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Sheet tag="a web page">
        <p className="font-semibold">public questions, with answers</p>
        <Lines n={3} />
      </Sheet>
      <Down ms={300} />
      <Part ms={500} on>the training text of a model</Part>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Title className="!mb-0">One study of school maths</Title>
      <div className="flex w-full items-center justify-center gap-[0.5em]"><Part>public questions</Part><ArrowRightIcon aria-hidden="true" className="size-[1.2em] shrink-0 text-muted-foreground" /><Part ms={200}>new ones, same kind</Part></div>
      <div className="sc-in flex w-full items-center gap-[0.7em] rounded-lg border bg-card px-[0.8em] py-[0.4em] text-left" style={wait(500)}>
        <TrendingDownIcon aria-hidden="true" className="size-[1.6em] shrink-0" />
        <p><b className="font-semibold">some models</b>: the score falls, by up to 8%</p>
      </div>
      <div className="sc-in flex w-full items-center gap-[0.7em] rounded-lg border bg-card px-[0.8em] py-[0.4em] text-left" style={wait(800)}>
        <MoveRightIcon aria-hidden="true" className="size-[1.6em] shrink-0" />
        <p><b className="font-semibold">many others</b>: almost the same score</p>
      </div>
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">Scores on MMLU-Pro</Title>
      <Six head={["score", "who measured it"]} cols="3em 1fr" cells={(m) => [
        <b className="font-semibold tabular-nums">{m.public.toFixed(1)}</b>,
        <span className="t-small">{m.public_by}{m.public_by === "Microsoft" ? <b className="block font-semibold">wrote steps first</b> : null}</span>,
      ]} />
      <Part ms={600} className="!font-medium">our test: all six answered at once, from compressed files</Part>
    </Col>
  );
  if (at === 4) return (
    <Col className="!gap-[0.5em]">
      <Six head={["on the list, 0 to 100", `in our test, of ${TESTED}`]} cols="1fr 1fr" lit={[GEMMA.name]} cells={(m, i) => [
        <Meter quiet={m.name !== GEMMA.name} value={m.public} max={100} text={m.public.toFixed(1)} ms={i * 60} />,
        <Meter quiet={m.name !== GEMMA.name} value={m.right} max={TESTED} ms={300 + i * 60} />,
      ]} />
    </Col>
  );
  return (
    <Col>
      <div className="grid w-full grid-cols-4 gap-[0.3em]">{range(12).map((i) => <Chip key={i} dashed ms={i * 30}>a model</Chip>)}</div>
      <Note>a public score picks a few</Note>
      <Down ms={400} />
      <div className="flex gap-[0.4em]">{range(3).map((i) => <Chip key={i} ms={500 + i * 100} className="border-foreground font-semibold">a name</Chip>)}</div>
      <Down ms={800} />
      <Part ms={900} on>your test set decides</Part>
    </Col>
  );
}

/* ---------- conditions ---------- */
export function ChooseConditions({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <div className="grid w-full grid-cols-3 gap-[0.35em]">{ROWS.map((m, i) => <Chip key={m.name} ms={i * 70}>{CALLED[m.name]}</Chip>)}</div>
      <Down ms={400} />
      <div className="sc-in w-full rounded-lg border-y-[3px] border-foreground bg-card py-[0.5em]" style={wait(500)}>
        <p className="font-semibold">conditions</p>
        <p className="t-small text-muted-foreground">a model that fails one is out</p>
      </div>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.5em]">
      <Frame name="Deskly’s own server" className="w-full">
        <div className="flex flex-col items-center gap-[0.4em]">
          <p className="t-small text-muted-foreground">Say a customer writes this</p>
          <Ask className="t-small text-left">I am Ana Lima, 4 Oak Street. Where is my parcel?</Ask>
          <Down ms={200} />
          <Part ms={300}>a model that runs here</Part>
        </div>
      </Frame>
      <span className="sc-in flex items-center gap-[0.5em] font-semibold" style={wait(600)}><BanIcon aria-hidden="true" className="size-[1.6em] shrink-0" />no way out for this message</span>
      <Part ms={700} className="border-dashed !font-medium text-muted-foreground">a model at a provider: out</Part>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <div className="flex gap-[0.5em]">{[GEMMA, LLAMA].map((m) => <Chip key={m.name} className="border-foreground font-semibold">{CALLED[m.name]}</Chip>)}</div>
      <p className="font-semibold">their makers’ own terms</p>
      <Down ms={200} />
      {["Gemma Prohibited Use Policy", "Llama 3.2 use policy"].map((title, i) => (
        <Sheet key={title} tag={title} ms={300 + i * 200}>
          <p className="flex items-center gap-[0.4em] font-semibold"><BanIcon aria-hidden="true" className="size-[1em] shrink-0" />forbidden uses</p>
          <Lines n={2} />
        </Sheet>
      ))}
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Title className="!mb-0">{CALLED[LLAMA.name]}: languages it officially supports</Title>
      <div className="grid w-full grid-cols-2 gap-[0.3em] min-[768px]:grid-cols-4">{["English", "German", "French", "Italian", "Portuguese", "Hindi", "Spanish", "Thai"].map((l, i) => <Chip key={l} ms={i * 60}>{l}</Chip>)}</div>
      <Note ms={500}>Say a customer of yours writes this:</Note>
      <div className="flex items-center gap-[0.6em]"><Ask className="sc-in">Var är mitt paket?</Ask><b className="sc-in text-[1.8em] font-bold" style={wait(800)}>?</b></div>
    </Col>
  );
  return (
    <Col>
      <Frame name="context window" className="w-full">
        <div className="flex flex-col gap-[0.4em]">
          <Part className="py-[1.2em]">your longest prompt</Part>
          <Part ms={300}>and its answer</Part>
        </div>
      </Frame>
      <Down ms={500} />
      <Part ms={700} on>your code must be able to read the answer</Part>
    </Col>
  );
}

/* ---------- the same test ---------- */
const PERCENT_FROM = 50;
const onPercent = (v: number) => `${(100 * (v - PERCENT_FROM)) / (100 - PERCENT_FROM)}%`;
const PERCENT_HEAD = (
  <span className="flex gap-[0.4em]">
    <span className="relative block h-[1.3em] flex-1">{[50, 75, 100].map((t, i) => <span key={t} className={cn("absolute bottom-0", i === 1 ? "-translate-x-1/2" : i === 2 && "-translate-x-full")} style={{ left: onPercent(t) }}>{t}%</span>)}</span>
    <span className="w-[4.4em] shrink-0" />
  </span>
);
const intervals = (group?: boolean) => (
  <Col className="!gap-[0.35em]">
    <Title className="!mb-0">Right answers, with intervals</Title>
    <Six head={[PERCENT_HEAD]} cols="1fr" lit={group ? undefined : [GRANITE.name, PHI.name]} group={group ? [5, "no clear order among these five"] : undefined} cells={(m, i) => [
      <span className="flex items-center gap-[0.4em]">
        <span aria-hidden="true" className="relative block h-[1em] flex-1">
          <i className="sc-bar absolute top-[0.4em] h-[0.2em] border-x-0 bg-foreground" style={{ left: onPercent(m.interval[0]!), width: `${(100 * (m.interval[1]! - m.interval[0]!)) / (100 - PERCENT_FROM)}%`, ...wait(i * 80) }} />
          <i className="sc-fade absolute top-[0.2em] size-[0.6em] -translate-x-1/2 rounded-full bg-foreground" style={{ left: onPercent(m.percent), ...wait(300) }} />
        </span>
        <span className="w-[4.4em] shrink-0 text-right font-semibold tabular-nums">{m.interval[0]}–{m.interval[1]}%</span>
      </span>,
    ]} />
    {group ? (
      <div className="sc-in w-full rounded-lg border bg-card px-[0.8em] py-[0.25em] text-left" style={wait(600)}>
        <p className="t-small">only {CALLED[GRANITE.name]} right: <b>{CLOSE_PAIR.only_a}</b>, only {CALLED[PHI.name]}: <b>{CLOSE_PAIR.only_b}</b></p>
        <p className="t-small">sign test: p = {CLOSE_PAIR.p.toFixed(2)}, so this can be chance</p>
      </div>
    ) : <p className="t-small text-muted-foreground">dot: our result · line: its interval</p>}
  </Col>
);
export function ChooseSame({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.4em]">
      <Part>{TESTED} messages, the full prompt, temperature 0</Part>
      <Down ms={200} />
      <Six cols="1fr" cells={(_, i) => [<span className="sc-left flex items-center gap-[0.4em] text-muted-foreground" style={wait(300 + i * 80)}><ArrowRightIcon aria-hidden="true" className="size-[1em]" /><span className="t-small">all {TESTED}</span></span>]} />
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Ask className="self-start text-left">{COUNTED.text}</Ask>
      <p className="t-small self-start">its label: <Chip className="border-foreground font-semibold">{COUNTED.team}</Chip></p>
      <div className="sc-in flex flex-col items-end gap-[0.2em] self-end" style={wait(300)}>
        <span className="t-small text-muted-foreground">{CALLED[OURS.name]} wrote</span>
        <Reply tone="ok">{COUNTED.answer}</Reply>
      </div>
      <Say tone="ok" className="self-end" ms={600}>counts</Say>
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.4em]">
      <Title className="!mb-0">Right answers, of {TESTED}</Title>
      <Six cols="1fr" lit={[OURS.name, GEMMA.name]} cells={(m, i) => [<Meter value={m.right} max={TESTED} ms={i * 80} />]} />
    </Col>
  );
  if (at === 3) return intervals();
  if (at === 4) return intervals(true);
  return (
    <Col className="!gap-[0.4em]">
      <Title className="!mb-0">Safety messages found, of {SAFETY_N}</Title>
      <Six cols="1fr" lit={[QWEN.name, LLAMA.name]} cells={(m, i) => [<Meter value={m.safety} max={SAFETY_N} ms={i * 80} />]} />
      <div className="sc-in w-full rounded-lg border bg-card px-[0.8em] py-[0.35em] text-left" style={wait(600)}>
        <p className="t-small">found by one of the two only: {CALLED[QWEN.name]} <b>{SAFETY_PAIR.only_a}</b>, {CALLED[LLAMA.name]} <b>{SAFETY_PAIR.only_b}</b></p>
        <p className="t-small">sign test: p = {SAFETY_PAIR.p.toFixed(2)}</p>
      </div>
    </Col>
  );
}

/* ---------- good enough ---------- */
/** A scale from 0 with the part that passes. */
const Scale = ({ name, least, max, ms }: { name: string; least: number; max: number; ms?: number }) => (
  <div className={cn("w-full text-left", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>
    <p className="font-semibold">{name}: at least {least} of {max}</p>
    <div className="relative mt-[0.2em] h-[1.5em] rounded-[3px] border border-muted-foreground">
      <i aria-hidden="true" className="absolute inset-y-0 right-0 rounded-r-[2px] border-l-[3px] border-foreground bg-foreground/35" style={{ width: `${100 - (100 * least) / max}%` }} />
    </div>
    <div className="relative h-[1.5em] tabular-nums">
      <span className="absolute left-0 text-muted-foreground">0</span>
      <b className="absolute -translate-x-1/2 font-semibold" style={{ left: `${(100 * least) / max}%` }}>{least}</b>
      <span className="absolute right-0 text-muted-foreground">{max}</span>
    </div>
  </div>
);
const RIGHT_FROM = 90, RIGHT_TO = 140, SAFE_FROM = 20, SAFE_TO = 30;
const across = (v: number) => `${(100 * (v - RIGHT_FROM)) / (RIGHT_TO - RIGHT_FROM)}%`;
const up = (v: number) => `${(100 * (SAFE_TO - v)) / (SAFE_TO - SAFE_FROM)}%`;
/** Where each name stands next to its point, so that no name touches a line or another name. */
const BESIDE: Record<string, string> = {
  "qwen3:1.7b": "-ml-[0.2em] -translate-y-full -mt-[1.15em]",
  "phi4-mini:3.8b": "-translate-x-full -translate-y-1/2 -ml-[0.7em]",
  "qwen3.5:2b": "-ml-[0.6em] mt-[1.35em]",
  "granite4.2:3b": "-translate-y-1/2 ml-[0.65em]",
  "llama3.2:3b": "-translate-y-1/2 ml-[0.65em]",
  "gemma3:1b": "-translate-y-1/2 ml-[0.65em]",
};
/** A thin line from a mark to a name that stands a step away. */
const TIES: Record<string, string> = { "qwen3:1.7b": "bottom-[0.45em]", "qwen3.5:2b": "top-[0.45em]" };
const Chart = ({ lit, foot }: { lit?: string[]; foot?: ReactNode }) => (
  <Col className="!gap-[0.3em]">
    <p className="t-small self-start text-muted-foreground">safety messages found, of {SAFETY_N}</p>
    <div role="img" aria-label={`Right answers and safety messages found. ${ROWS.map((m) => `${CALLED[m.name]} ${m.right} and ${m.safety}`).join(", ")}. The limits are ${BAR.right} and ${BAR.safety}.`} className="grid w-full grid-cols-[1.8em_1fr] gap-x-[0.5em] pr-[0.4em] tabular-nums">
      <div className="relative">{[SAFE_FROM, 25, BAR.safety, SAFE_TO].map((v) => <span key={v} className={cn("absolute right-0 -translate-y-1/2", v === BAR.safety ? "font-bold" : "text-muted-foreground")} style={{ top: up(v) }}>{v}</span>)}</div>
      <div className="relative h-[15em] border-b-[1.5px] border-l-[1.5px] border-muted-foreground max-[899px]:h-[13em]">
        <span aria-hidden="true" className="absolute inset-x-0 border-t-[1.5px] border-dashed border-foreground" style={{ top: up(BAR.safety) }} />
        <span aria-hidden="true" className="absolute inset-y-0 border-l-[1.5px] border-dashed border-foreground" style={{ left: across(BAR.right) }} />
        <span className="t-small sc-fade absolute top-0 right-0 font-semibold whitespace-nowrap">passes both</span>
        {ROWS.map((m, i) => {
          const pass = m.passes, Icon = pass ? CheckIcon : XIcon;
          return (
            <span key={m.name} className="sc-fade absolute" style={{ left: across(m.right), top: up(m.safety), ...wait(i * 120) }}>
              <span className="absolute grid size-[0.85em] -translate-1/2 place-items-center rounded-full bg-panel"><Icon aria-hidden="true" strokeWidth={4} className={cn("size-[0.75em]", pass ? "text-good" : "text-bad")} /></span>
              {TIES[m.name] ? <i aria-hidden="true" className={cn("absolute left-0 h-[0.9em] border-l border-foreground", TIES[m.name])} /> : null}
              <span className={cn("absolute whitespace-nowrap", BESIDE[m.name])}><span className={cn("t-small", lit?.includes(m.name) && "font-bold")}>{CALLED[m.name]}</span></span>
            </span>
          );
        })}
      </div>
      <span />
      <div className="relative h-[1.5em]">{[90, 100, 110, BAR.right, 130, RIGHT_TO].map((v) => <span key={v} className={cn("absolute top-[0.15em] -translate-x-1/2", v === BAR.right ? "font-bold" : "text-muted-foreground")} style={{ left: across(v) }}>{v}</span>)}</div>
    </div>
    <p className="t-small text-muted-foreground">right answers, of {TESTED} · dashed: the limits</p>
    {foot}
  </Col>
);
const Both = ({ first }: { first?: boolean }) => (
  <Col className="!gap-[0.4em]">
    <Title className="!mb-0">{first ? "Written down first" : "Six results, two limits"}</Title>
    <Six head={LIMIT_HEADS} cols="1fr 1fr" lit={[first ? OURS.name : QWEN.name]} cells={(m, i) => (first
      ? [m.right, m.safety].map((v) => (m.name === OURS.name ? <b className="font-semibold tabular-nums">{v}</b> : <span className="text-muted-foreground">?</span>))
      : [<Gate value={m.right} least={BAR.right} ms={i * 100} />, <Gate value={m.safety} least={BAR.safety} ms={300 + i * 100} />])} />
    {first ? null : <Note ms={900}>each model alone, without the word check</Note>}
  </Col>
);
export function ChooseEnough({ at }: { at: number }) {
  const scale = <Scale name="right answers" least={BAR.right} max={TESTED} />;
  if (at === 0) return (
    <Col>
      {scale}
      <Note ms={300}>1 message in {TESTED / (TESTED - BAR.right)} is wrong, and a person moves it</Note>
      <div className="sc-in flex items-center gap-[0.5em]" style={wait(500)}>
        {range(TESTED / (TESTED - BAR.right)).map((i) => (i ? <MessageSquareIcon key={i} aria-hidden="true" className="size-[1.6em] text-muted-foreground" /> : null))}
        <span className="relative grid place-items-center"><MessageSquareIcon aria-hidden="true" strokeWidth={2.4} className="size-[1.6em]" /><XIcon aria-hidden="true" strokeWidth={4} className="absolute size-[0.7em] -translate-y-[0.1em]" /></span>
        <ArrowRightIcon aria-hidden="true" className="size-[1.2em]" />
        <UserRoundIcon aria-hidden="true" className="size-[1.9em]" />
      </div>
    </Col>
  );
  if (at === 1) return (
    <Col>
      {scale}
      <Scale name="safety messages" least={BAR.safety} max={SAFETY_N} ms={300} />
      <Note ms={600}>the filled part passes</Note>
    </Col>
  );
  if (at === 2) return <Both first />;
  if (at === 3) return <Both />;
  if (at === 4) return (
    <Chart lit={[QWEN.name, GRANITE.name, OURS.name]} foot={(
      <p className="t-small sc-in w-full rounded-lg border bg-card px-[0.6em] py-[0.3em] text-left" style={wait(700)}>
        {CALLED[GRANITE.name]} and {CALLED[OURS.name]}: {GRANITE.safety}, one short.<br />{CALLED[QWEN.name]}: {QWEN.safety}, none to spare.
      </p>
    )} />
  );
  return (
    <Col>
      <Title className="!mb-0">For one model</Title>
      <Part className="flex w-full items-center justify-center gap-[0.5em]"><Look of={CALLS} />cost of its calls</Part>
      <PlusIcon aria-hidden="true" className="size-[1.2em]" />
      <Part ms={300} className="flex w-full items-center justify-center gap-[0.5em]"><Look of={MISTAKES} />cost of its wrong answers</Part>
      <Down ms={500} />
      <Part ms={700} on>its total cost</Part>
    </Col>
  );
}

/* ---------- the choice does not last ---------- */
const MODEL = "model-a";
const EXACT = "model-a-2026-03-01";
export function ChooseVersion({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Note>Say your code holds this line</Note>
      <Code>model = "{EXACT}"</Code>
      <Down ms={300} />
      <Part ms={500} on>one fixed version</Part>
    </Col>
  );
  if (at === 1) return (
    <Col>
      {[["one day", "version 1"], ["a later day", "version 2"]].map(([day, version], i) => (
        <div key={day} className="sc-in flex w-full flex-col items-center gap-[0.3em] rounded-lg border bg-card px-[0.6em] py-[0.45em]" style={wait(i * 600)}>
          <p className="t-small text-muted-foreground">{day}</p>
          <Code>model = "{MODEL}"</Code>
          <Down ms={200 + i * 600} />
          <span className={cn(BOXED, "font-semibold", i && "border-[1.5px] border-foreground bg-accent")}>{version}</span>
        </div>
      ))}
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Part>announced: deprecation</Part>
      <Down ms={300} />
      <Part ms={400}>later: the version is retired</Part>
      <Down ms={700} />
      <Code className="sc-in">model = "{EXACT}"</Code>
      <Say tone="bad" ms={1000}>the call fails (at Anthropic)</Say>
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.5em]">
      <Note>at Google, one retired name</Note>
      <Code>model = "a retired name"</Code>
      <Down ms={200} />
      <Part ms={300}>a newer model answers</Part>
      <div className="sc-in mt-[0.6em] flex w-full flex-col items-center gap-[0.4em] border-t-[1.5px] border-dashed border-muted-foreground pt-[0.6em]" style={wait(600)}>
        <p className="font-semibold">so keep these two</p>
        <Code>model = "{EXACT}"</Code>
        <Part on>your test set</Part>
      </div>
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      <Part className="flex items-center gap-[0.5em]"><CalendarDaysIcon aria-hidden="true" className="size-[1.2em] shrink-0" />run the test set from time to time</Part>
      <Note ms={300}>a new version passes it. Then:</Note>
      <Part ms={500}>a few real messages</Part>
      <div className="grid w-full grid-cols-2 gap-[0.5em]">
        {["old version", "new version"].map((v, i) => <div key={v} className="flex flex-col items-center gap-[0.3em]"><Down ms={700 + i * 100} /><Part ms={800 + i * 100} on={!!i} className="w-full">{v}</Part></div>)}
      </div>
      <Note ms={1100}>read both answers side by side</Note>
    </Col>
  );
}

/* ---------- the whole picture ---------- */
const STAGES = [
  ["conditions", "drop what you may not use, or what can’t do the job", BanIcon],
  ["public scores", "pick a few names to try", ListOrderedIcon],
  ["your test set", "same prompt and settings for each", ListChecksIcon],
  ["your limits", "right answers, safety, slow calls", RulerIcon],
  ["total cost", "calls and mistakes: the lowest wins", CoinsIcon],
  ["your code", "its exact version, and keep the test set", CodeIcon],
] as const;
/** The limits are the only stage that drops one of our six. */
const LIMITS_AT = 3;
const PASS = ROWS.filter((m) => m.passes);
/** The wait before the models go from the first stage of a thought to the second. */
const STEP = 900;
/** One dot for each of the six, in the order of the rows. An empty one has been dropped. */
const Left = ({ all, ms }: { all: boolean; ms: number }) => (
  <span className="sc-drop flex items-center justify-end gap-[0.5em]" style={wait(ms)}>
    <span aria-hidden="true" className="flex gap-[0.2em]">{ROWS.map((m) => <i key={m.name} className={cn("size-[0.55em] rounded-full border-[1.5px]", all || m.passes ? "border-foreground bg-foreground" : "border-muted-foreground")} />)}</span>
    <span className="t-small whitespace-nowrap tabular-nums">{all ? `${ROWS.length} left` : `${PASS.length} left: ${PASS.map((m) => CALLED[m.name]).join(", ")}`}</span>
  </span>
);
export function ChooseWhole({ at }: { at: number }) {
  return (
    <ol key={at} className={cn("mx-auto flex w-full max-w-[30em] flex-col gap-[0.3em] text-left", LARGE)}>
      {STAGES.map(([name, what, Icon], i) => {
        const first = i === 2 * at, last = i === 2 * at + 1, reached = i <= 2 * at + 1;
        const ms = last ? STEP : 0;
        return (
          <li key={name} {...now(last)} className="relative grid grid-cols-[1fr_auto] items-center gap-x-[0.6em] rounded-lg border bg-card px-[0.7em] py-[0.25em]">
            {first || last ? <span aria-hidden="true" className={cn("pointer-events-none absolute -inset-px rounded-lg border-[2px] border-foreground", first ? "sc-gone" : "sc-fade")} style={wait(STEP)} /> : null}
            <span className="flex items-center gap-[0.45em] font-semibold"><Icon aria-hidden="true" strokeWidth={1.8} className="size-[1.1em] shrink-0" /><span>{name}</span></span>
            {reached ? <Left all={i < LIMITS_AT} ms={ms} /> : null}
            {first || last ? <span className="t-small sc-fade col-span-2" style={wait(ms)}>{what}</span> : null}
          </li>
        );
      })}
    </ol>
  );
}
