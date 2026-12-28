import { CheckIcon, ClockIcon, UserRoundIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import data from "../../data/tune.json";
import { BAR, OURS } from "./choose.data";
import { BIG, Down, Labelled, Part } from "./parts";
import { Card, End, Gap } from "./post-parts";
import { Ask, Bars, type BarRow, Mark, now, range, Say, Title, wait } from "./shapes";
import { type Box, Boxes, Col, Falk, Grid, Large, Lock, Looks, n, One, RunKey, RunMark, Runs, LimitKey, Small, Tall, Wide } from "./tune-parts";

const { count: COUNT, safety: SAFETY, base, tokens, row, shown, adapter, leak, furniture, facts } = data;
/** The longest of the three timed runs, in whole minutes rounded up. */
const MINUTES = Math.ceil(Math.max(...data.seconds) / 60);
const EXAMPLES: [team: string, text: string][] = [[row.team, row.text], ...(shown as [string, string][])];
const billion = (x: number) => `${(x / 1e9).toFixed(1)} billion`;

const Lines = ({ count }: { count: number }) => <span aria-hidden="true" className="my-[0.3em] flex flex-col gap-[0.4em]">{range(count).map((i) => <i key={i} className={cn("block h-[0.2rem] rounded-full bg-track", i % 4 === 3 && "w-2/3")} />)}</span>;
/** Right answers of the test, on one scale from 0 to all messages. */
const Right = ({ rows }: { rows: [name: string, right: number, strong?: boolean][] }) => (
  <div className="w-full text-left">
    <Bars track label="7.5em" thick="1.2em" gap="0.45em" step={150} rows={rows.map(([name, right, strong]): BarRow => ({ label: name, value: right / COUNT, text: `${right} of ${COUNT}`, tone: strong ? "ink" : "quiet", strong }))} />
  </div>
);

/* ---------- the same long prompt ---------- */
export function TunePrompt({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.6em]">
      <Card tag="the full prompt" className="w-full"><Lines count={8} /></Card>
      <Ask className="t-small text-left">{row.text}</Ask>
      <Down ms={300} />
      <Part ms={400}>{OURS.name}</Part>
      <p className="sc-fade font-semibold" style={wait(700)}>{OURS.right} of {COUNT} right</p>
    </Col>
  );
  if (at === 1) return (
    <Col className={BIG}>
      <Title className="!mb-0">Parameters</Title>
      <div className="w-full text-left">
        <Bars track label="7.5em" thick="1.6em" gap="0.9em" rows={[
          { label: OURS.name, value: 1, text: billion(OURS.parameters * 1e9), tone: "quiet" },
          { label: "Qwen3-0.6B", value: adapter.model / (OURS.parameters * 1e9), text: billion(adapter.model), strong: true },
        ]} />
      </div>
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.6em]">
      <Title className="!mb-0">Qwen3-0.6B</Title>
      <Small>tokens in each call</Small>
      <div className="w-full text-left">
        <Bars track label="7.5em" thick="1.2em" gap="0.45em" step={150} rows={[
          { label: "full prompt", value: 1, text: n(tokens.full), tone: "quiet" },
          { label: "short prompt", value: tokens.short / tokens.full, text: n(tokens.short), strong: true },
        ]} />
      </div>
      <Small className="mt-[0.6em]">right answers with the full prompt</Small>
      <Right rows={[["full prompt", base.full]]} />
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Card tag="the short prompt, in full" className="w-full" on><p className="whitespace-pre-line">{data.prompt}</p></Card>
      <Small>right answers of Qwen3-0.6B</Small>
      <div data-now="" className="w-full"><Right rows={[["full prompt", base.full], ["short prompt", base.short, true]]} /></div>
    </Col>
  );
  if (at === 4) return (
    <Col className="!gap-[0.45em]">
      {EXAMPLES.map(([team, text], i) => <Labelled key={text} team={team} text={text} ms={i * 150} />)}
      <Down ms={600} />
      <Part ms={700} on>Qwen3-0.6B</Part>
    </Col>
  );
  return (
    <Col className={cn(BIG, "!gap-[0.45em]")}>
      <Part ms={0}>a finished model</Part>
      <Down ms={200} />
      <Part ms={300}>your examples</Part>
      <Down ms={500} />
      <Part ms={600}>training steps</Part>
      <Down ms={800} />
      <Part ms={900} on>the model for your job</Part>
    </Col>
  );
}

/* ---------- the examples ---------- */
const PILES: [name: string, count: number, look: string][] = [
  ["training", data.data.train, "bg-foreground"],
  ["validation set", data.data.val, "bg-foreground/35"],
  ["test set", COUNT, "border-[2.5px] border-foreground bg-card"],
];

const COPY = "border border-foreground [background-image:repeating-linear-gradient(45deg,transparent_0_2px,var(--foreground)_2px_3.5px)]";
/** A count of right answers inside a frame as long as all messages of its group. */
const Track = ({ parts, of, ms }: { parts: [count: number, look: string][]; of: number; ms: number }) => (
  <span aria-hidden="true" className="flex h-[0.95em] min-w-0 overflow-hidden rounded-[3px] border border-muted-foreground">
    {parts.map(([count, look], i) => <i key={i} className={cn("sc-bar block h-full", look)} style={{ width: `${(100 * count) / of}%`, ...wait(ms) }} />)}
  </span>
);
/** The size of the training pile of the runs with and without copies. */
const PILE = 100;
const WAYS = ["clean", "with copies"];
function Leak({ total }: { total?: boolean }) {
  const copied = leak.of, others = COUNT - copied;
  const columns = total ? "5.6em minmax(0,1fr) 2.2em" : `5.6em 1.5em minmax(0,${copied}fr) 2.2em minmax(0,${others}fr)`;
  return (
    <Col className="!gap-[0.45em]">
      <Title className="!mb-0">{total ? `Right, of all ${COUNT}` : "Right answers"}</Title>
      <Small>three runs, each trained on {PILE} messages</Small>
      {total ? (
        <p className="t-small flex flex-wrap items-center justify-center gap-x-[1.2em]">
          <span className="inline-flex items-center gap-[0.35em]"><i aria-hidden="true" className="inline-block size-[0.85em] bg-foreground/35" />of the {others} others</span>
          <span className="inline-flex items-center gap-[0.35em]"><One look="framed" />from the {copied} copied</span>
        </p>
      ) : (
        <div aria-hidden="true" className="t-small grid w-full gap-x-[0.35em] text-left text-muted-foreground" style={{ gridTemplateColumns: columns }}>
          <span />
          <span className="col-span-2 whitespace-nowrap">{copied} copied</span>
          <span className="col-span-2 pl-[1.2em]">{others} others</span>
        </div>
      )}
      {range(3).map((run) => (
        <div key={run} className="w-full text-left">
          <p className="t-small flex items-center gap-[0.4em] text-muted-foreground"><RunMark run={run} className="text-foreground" />run {run + 1}</p>
          {WAYS.map((way, w) => (
            <div key={way} className="grid items-center gap-x-[0.35em]" style={{ gridTemplateColumns: columns }} {...now(!!total && w === 1 && run === 1)}>
              <span className={cn("t-small whitespace-nowrap", w && "font-semibold")}>{way}</span>
              {total ? (
                <>
                  <Track of={COUNT} ms={run * 120} parts={[[leak.others[run]![w]!, "bg-foreground/35"], [leak.copied[run]![w]!, COPY]]} />
                  <b className="t-small text-right tabular-nums">{leak.total[run]![w]}</b>
                </>
              ) : (
                <>
                  <b className="t-small text-right tabular-nums">{leak.copied[run]![w]}</b>
                  <Track of={copied} ms={run * 120} parts={[[leak.copied[run]![w]!, COPY]]} />
                  <b className="t-small text-right tabular-nums">{leak.others[run]![w]}</b>
                  <Track of={others} ms={run * 120} parts={[[leak.others[run]![w]!, "bg-foreground/35"]]} />
                </>
              )}
            </div>
          ))}
        </div>
      ))}
    </Col>
  );
}

export function TuneData({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.5em]">
      <p className="flex items-center gap-[0.4em] font-semibold"><UserRoundIcon aria-hidden="true" className="size-[1.2em] shrink-0" />a person writes or checks each team</p>
      {(shown as [string, string][]).map(([team, text], i) => <Labelled key={text} team={team} text={text} ms={i * 200} />)}
      <Down ms={700} />
      <p className="sc-in flex items-center gap-[0.5em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.9em] py-[0.4em] font-semibold" style={wait(800)}><ClockIcon aria-hidden="true" className="size-[1.2em] shrink-0" />one training run: just under {MINUTES} minutes</p>
      <Small ms={1000}>writing the examples: longer</Small>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.5em]">
      <Card tag="the short prompt: not counted" className="w-full" ms={0}><p>{data.prompt.split("\n")[0]} …</p></Card>
      <Card tag="a message: not counted" className="w-full" ms={200}><p>{row.text}</p></Card>
      <Card tag="the answer: counted for the loss" className="w-full !border-[2.5px] bg-accent" on ms={400}><p className="flex items-center gap-[0.4em]"><b>{row.team}</b><End /></p></Card>
    </Col>
  );
  if (at === 2) return (
    <Col className={BIG}>
      <div className="flex w-full items-end justify-center gap-[1em] text-center">
        {PILES.map(([name, count, look], i) => (
          <div key={name} className={cn("flex w-[6.5em] flex-col items-center gap-[0.3em]", i === 2 && "border-l-[1.5px] border-dashed border-muted-foreground pl-[1em] !w-[7.5em]")}>
            <b className="tabular-nums">{count}</b>
            <span aria-hidden="true" className={cn("sc-rise block w-[3.6em] rounded-t-[3px]", look)} style={{ height: `${(9 * count) / data.data.train}em`, ...wait(i * 200) }} />
            <span className="t-small leading-tight">{name}</span>
          </div>
        ))}
      </div>
      <Small>messages in each pile</Small>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Card tag="in the test set" className="w-full"><p>{leak.example.test}</p></Card>
      <Card tag="in the training pile" className="w-full" on ms={400}><p>{leak.example.copy.replace(/ now\.$/, "")} <Mark>now</Mark>.</p></Card>
      <p className="sc-fade font-semibold" style={wait(700)}>a near copy: one word more</p>
    </Col>
  );
  return <Leak total={at === 5} />;
}

/* ---------- two thin tables ---------- */
const Stack = ({ cell, count = 3, label }: { cell: string; count?: number; label: string }) => (
  <span className="flex flex-col items-center gap-[0.3em]">
    {range(count).map((i) => <Grid key={i} rows={5} cols={5} kind="trained" cell={cell} label={label} ms={i * 120} />)}
  </span>
);
const Changed = () => <p className="t-small flex items-center justify-center gap-[0.35em]"><One look="framed" />striped: changed by the training</p>;

export function TuneLora({ at }: { at: number }) {
  if (at === 0) return (
    <Col className={BIG}>
      <Title className="!mb-0">The large tables of a model</Title>
      <div className="flex justify-center gap-[0.8em]">{range(3).map((i) => <Grid key={i} rows={6} cols={6} kind="trained" cell="0.85em" label="a large table, changed" ms={i * 150} />)}</div>
      <Changed />
    </Col>
  );
  if (at === 1) return (
    <Col>
      <div className="flex justify-center gap-[1.4em]">
        {range(3).map((job) => (
          <div key={job} className="flex flex-col items-center gap-[0.4em] rounded-lg border-[1.5px] border-muted-foreground px-[0.6em] py-[0.5em]">
            <p className="t-small font-semibold">job {job + 1}</p>
            <Stack cell="0.6em" label="a copy of a large table, changed" />
          </div>
        ))}
      </div>
      <Small>each job: its own copy of the whole model</Small>
      <Changed />
    </Col>
  );
  if (at === 2) return (
    <Col className={BIG}>
      <Large cell="1.3em" />
      <p className="flex items-center justify-center gap-[0.4em] font-semibold"><Lock />frozen</p>
      <Small>training does not write to it</Small>
    </Col>
  );
  if (at === 3) return (
    <Col className={BIG}>
      <Falk tall={<Tall cell="1.2em" />} wide={<Wide cell="1.2em" />} middle={<Large cell="1.2em" />} />
      <Looks />
    </Col>
  );
  if (at === 4) return (
    <Col>
      <div className="flex items-end justify-center gap-[0.6em]">
        <Falk tall={<Tall cell="0.85em" />} wide={<Wide cell="0.85em" />} middle={<Grid rows={8} cols={8} kind="plain" cell="0.85em" label="the product of the two thin tables" ms={400} />} />
        <b aria-hidden="true" className="self-center text-[1.4em]">+</b>
        <Large cell="0.85em" />
      </div>
      <p className="sc-fade font-semibold" style={wait(600)}>tall × wide, added to the large table</p>
      <Looks />
    </Col>
  );
  const MB = Math.round(adapter.bytes / 1e6), share = adapter.bytes / adapter.modelBytes;
  return (
    <Col className={BIG}>
      <Title className="!mb-0">Files</Title>
      <div className="w-full text-left">
        <Bars track label="7.5em" thick="1.5em" gap="0.7em" rows={[
          { label: "the model", value: 1, text: `${(adapter.modelBytes / 1e9).toFixed(1)} GB`, tone: "quiet" },
          { label: "adapter: sorting", value: share, text: `${MB} MB`, strong: true },
          { label: "adapter: job 2", value: share, text: `${MB} MB`, strong: true },
        ]} />
      </div>
      <Small>one model, and one small file for each job</Small>
    </Col>
  );
}

/* ---------- a new team ---------- */
const TEAMS = ["delivery", "returns", "repairs", "payments", "safety", "other"];
const Team = ({ children, on, ms }: { children: ReactNode; on?: boolean; ms?: number }) => <span className={cn("rounded-md border bg-card px-[0.55em] py-[0.15em] font-medium", on && "border-[2px] border-foreground bg-accent font-semibold", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>{children}</span>;
const sent = (count: number, of: number, look: Box): Box[] => range(of).map((i) => (i < count ? look : "empty"));

export function TuneCost({ at }: { at: number }) {
  if (at === 0) return (
    <Col className={BIG}>
      <Title className="!mb-0">Deskly’s teams</Title>
      <div className="flex flex-wrap justify-center gap-[0.4em]">{TEAMS.map((team) => <Team key={team}>{team}</Team>)}</div>
      <p className="flex items-center justify-center gap-[0.5em]"><b aria-hidden="true">+</b><Team on ms={400}>furniture</Team></p>
      <Small ms={600}>new: help with assembly</Small>
    </Col>
  );
  if (at === 1) {
    const [before, after] = data.prompt.split("safety and other");
    return (
      <Col className={BIG}>
        <Card tag="the short prompt" className="w-full" on><p className="whitespace-pre-line">{before}safety, other and <Mark>furniture</Mark>{after}</p></Card>
      </Col>
    );
  }
  if (at === 2) return (
    <Col className={BIG}>
      <div className="relative w-full pr-[0.8em] pb-[0.8em]">
        <span aria-hidden="true" className="absolute inset-0 top-[0.8em] left-[0.8em] rounded-xl border border-muted-foreground bg-card" />
        <span aria-hidden="true" className="absolute inset-[0.4em] rounded-xl border border-muted-foreground bg-card" />
        <Ask className="relative !w-full text-left">{data.assembly}</Ask>
      </div>
      <p className="font-semibold">{furniture.of} messages that ask for help with assembly</p>
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">Before the training</Title>
      <p className="t-small">{furniture.of} messages about assembly: <b>{furniture.base}</b> go to furniture</p>
      <Boxes looks={sent(furniture.base, furniture.of, "full")} cols={12} cell="0.8em" label={`${furniture.base} of ${furniture.of} answered furniture, which is right`} />
      <p className="t-small mt-[0.6em]">{COUNT} test messages: <b>{furniture.onTest}</b> go to furniture</p>
      <Boxes looks={sent(furniture.onTest, COUNT, "wrong")} cols={15} cell="0.8em" label={`${furniture.onTest} of ${COUNT} answered furniture, which is wrong`} ms={300} />
      <p className="t-small flex flex-wrap justify-center gap-x-[1.2em] text-muted-foreground">
        <span className="inline-flex items-center gap-[0.4em]"><One look="full" />right: “furniture”</span>
        <span className="inline-flex items-center gap-[0.4em]"><One look="wrong" />wrong: “furniture”</span>
      </p>
    </Col>
  );
}

/* ---------- what training can take away ---------- */
const Runwise = ({ rows }: { rows: [before: ReactNode, value: number, text: string][] }) => (
  <div className="w-full text-left">
    <Bars track label="6em" thick="1.2em" gap="0.45em" step={150} rows={rows.map(([label, value, text], i): BarRow => ({ label, value, text, tone: i ? "ink" : "quiet" }))} />
  </div>
);
const RunName = ({ run }: { run: number }) => <span className="inline-flex items-center gap-[0.4em]"><RunMark run={run} />run {run + 1}</span>;

/** An answer as the model wrote it, without the marks for bold, with a sign for right or wrong. */
const Judged = ({ text, ok }: { text: string; ok: boolean }) => {
  const Icon = ok ? CheckIcon : XIcon;
  return (
    <span className="inline-flex items-center gap-[0.15em]">
      <Icon role="img" aria-label={ok ? "right" : "wrong"} strokeWidth={3} className={cn("size-[1em] shrink-0", ok ? "text-good" : "text-bad")} />
      <span>{text.replaceAll("**", "")}</span>
    </span>
  );
};
const Fact = ({ ask, answers, ok, ms }: { ask: string; answers: string[]; ok: boolean[]; ms: number }) => (
  <div className="sc-in w-full rounded-lg border bg-card px-[0.7em] py-[0.3em] text-left" style={wait(ms)}>
    <p className="t-small font-semibold">{ask}</p>
    <p className="t-small"><span className="text-muted-foreground">before: </span><Judged text={answers[0]!} ok={ok[0]!} /></p>
    <p className="t-small flex flex-wrap items-center gap-x-[0.9em]">
      <span className="text-muted-foreground">after:</span>
      {answers.slice(1).map((answer, run) => <span key={run} className="inline-flex items-center gap-[0.3em]"><RunMark run={run} /><Judged text={answer} ok={ok[run + 1]!} /></span>)}
    </p>
  </div>
);

export function TuneForget({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.5em]">
      <Runs of={furniture.of} high="10em" title={`assembly messages sent to furniture, of ${furniture.of}`} cols={[
        { name: "without new examples", values: furniture.tuned },
        { name: `with ${furniture.added} new examples`, values: furniture.more, lit: true },
      ]} />
      <RunKey />
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.5em]">
      <Runs of={SAFETY} limit={BAR.safety} high="10em" title={`safety messages found, of ${SAFETY}`} cols={[
        { name: "without new examples", values: furniture.safetyBefore },
        { name: `with ${furniture.added} new examples`, values: furniture.safetyAfter, lit: true },
      ]} />
      <LimitKey at={`${BAR.safety}, from model choice`} />
      <RunKey />
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Title className="!mb-0">{facts.of} easy questions, answered right</Title>
      <Runwise rows={facts.right.map((right, i) => [i ? <RunName run={i - 1} /> : "no training", right / facts.of, `${right}`])} />
    </Col>
  );
  if (at === 3) {
    const { italy, mouse, japan } = facts;
    return (
      <Col className="!gap-[0.45em]">
        <Fact ask={italy.ask} ok={italy.ok} ms={0} answers={italy.answers} />
        <Fact ask={mouse.ask} ok={mouse.ok} ms={300} answers={mouse.answers.map((a, i) => (i ? a.replace(/\s+/g, " ") : `${a.split("\n")[0]!.trim()} …`))} />
        <Fact ask={japan.ask} ok={japan.ok} ms={600} answers={japan.answers.map((a, i) => (i ? `… ${a.slice(a.indexOf("capital is"))}` : a))} />
      </Col>
    );
  }
  if (at === 4) return (
    <Col>
      <Title className="!mb-0">Words in a reply, on average</Title>
      <Runwise rows={facts.words.map((words, i) => [i ? <RunName run={i - 1} /> : "no training", words / facts.words[0]!, `${Math.round(words)}`])} />
    </Col>
  );
  return (
    <Col className={cn(BIG, "!gap-[0.5em]")}>
      <Cost name="the training on six teams" learned="sorts into six teams" lost={["the capital of Italy", "longer replies"]} ms={0} />
      <Cost name={`${furniture.added} new examples`} learned="sorts into the new team" lost={["some safety messages"]} ms={400} />
      <p className="sc-fade font-semibold" style={wait(900)}>test these again</p>
    </Col>
  );
}
/** What one training taught, and what it took away. */
const Cost = ({ name, learned, lost, ms }: { name: string; learned: string; lost: string[]; ms: number }) => (
  <div className="sc-in flex w-full flex-col items-start gap-[0.25em] rounded-lg border-[1.5px] border-muted-foreground px-[0.8em] py-[0.45em] text-left" style={wait(ms)}>
    <p className="font-semibold">after {name}</p>
    <Say tone="ok">{learned}</Say>
    {lost.map((thing) => (
      <p key={thing} className="flex w-full items-center gap-[0.4em] rounded border-[1.5px] border-dashed border-muted-foreground px-[0.5em] text-muted-foreground"><span aria-hidden="true">✕</span>lost: {thing}</p>
    ))}
  </div>
);

/* ---------- the whole picture ---------- */
const WHOLE: [box: string, card: string][] = [
  ["prompt and test set", "a score to beat"],
  ["examples", "training and validation"],
  ["adapter", "large tables frozen"],
  ["score", "total and each group"],
  ["your app", "loads the adapter"],
];
const WholeRow = ({ i, first, last }: { i: number; first: number; last: number }) => {
  const [name, card] = WHOLE[i]!, on = i >= first && i <= last;
  return (
    <div className="flex min-h-[3em] items-center gap-[0.6em]" {...now(on && i === last)}>
      {i > last
        ? <Gap className="flex min-h-[2.6em] w-[10em] items-center justify-center"> </Gap>
        : <Part on={on} ms={on ? (i - first) * 300 : undefined} className="flex min-h-[2.6em] w-[10em] items-center justify-center !px-[0.4em] leading-tight">{i === 2 ? <span className="inline-flex items-center gap-[0.35em]"><Lock />{name}</span> : name}</Part>}
      <p className="t-small w-[8em] text-left leading-tight">{i > last ? "" : card}</p>
    </div>
  );
};
/** An arrow under the middle of a box, and not of the whole row. */
const Arrow = () => <div className="w-[10em]"><Down /></div>;
export function TuneWhole({ at }: { at: number }) {
  const last = [0, 2, 4][at]!, first = [0, 1, 3][at]!;
  return (
    <Col className={cn(BIG, "!gap-0")}>
      <div className="pl-[1.8em]"><WholeRow i={0} first={first} last={last} /><Arrow /></div>
      <div className="relative pl-[1.8em]">
        {[1, 2, 3, 4].map((i) => <div key={i}>{i > 1 ? <Arrow /> : null}<WholeRow i={i} first={first} last={last} /></div>)}
        {at === 2 ? <span aria-hidden="true" className="sc-fade absolute top-[1.5em] bottom-[1.5em] left-[0.2em] w-[1.4em] rounded-l-lg border-y-[2px] border-l-[2px] border-foreground" style={wait(900)}><span className="absolute -top-[0.55em] -right-[0.05em] leading-none">▶</span></span> : null}
      </div>
      <p className="t-small mt-[0.4em] text-muted-foreground">{at === 2 ? "when the job changes: back to the examples" : "\u00a0"}</p>
    </Col>
  );
}
