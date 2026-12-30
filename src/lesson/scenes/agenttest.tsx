import { ArrowRightIcon, Trash2Icon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { whole } from "@/components/rich-text";
import { cn } from "@/lib/utils";
import { ABOUT, CallNames, Cells, Grid, HOT, IDS, Legend, LIT, of, parts, Shops, Stored, TIGHT, Verdict } from "./agenttest-parts";
import { ADDRESS_PATHS, FIVE, GRADERS, PICKS, SETS, SEVERAL_PATHS, TASKS } from "./agenttest.data";
import { Card, Small } from "./json-parts";
import { Marked, Message, ModelReply, Unread } from "./reply-parts";
import { now, range, wait } from "./shapes";
import { CallLine, Chat, InCode, MONO, NoAnswer, ResultLine, SignIcon, Stage, Stay } from "./tool-parts";

const RAJ = TASKS[0]!.message, GOOD = SETS.off.good, BAD = GRADERS.off.bad, ALL = TASKS.length;
const Settings = ({ children }: { children?: ReactNode }) => <Small>{children}{children ? ". " : null}{HOT}</Small>;

/* ---------- one message, five runs ---------- */
const SHORT = [
  parts(FIVE[0]!.answer, "I've sent back the €180 to your refund"), parts(FIVE[1]!.answer, "The refund", "You will receive 180 euros back."),
  parts(FIVE[2]!.answer, "The refund", "180 euros will be sent back"), parts(FIVE[3]!.answer, "The refund of 180 euros has been sent"),
  parts(FIVE[4]!.answer, "The chair refund of $180 has been issued to Raj"),
];
/** The five runs, always in the same rows: the answer, what a test of the words says, and what the database holds. */
const Runs = ({ full, words, shop }: { full?: number; words?: boolean; shop?: boolean }) => (
  <div className="grid w-full grid-cols-[1.2em_minmax(0,1fr)_1.5em_5.4em] items-center gap-x-[0.5em] gap-y-[0.3em] text-left">
    <span className="t-small col-span-2 text-muted-foreground">run, and its answer</span><span className="t-small -mx-[0.6em] text-center text-muted-foreground">{words ? "words" : null}</span><span className="t-small text-center text-muted-foreground">{shop ? "database" : null}</span>
    {FIVE.map((r, i) => {
      const paid = Object.keys(r.refunds).length > 0;
      return (
        <Fragment key={i}>
          <b className="t-small font-semibold">{i + 1}</b>
          <p {...now(full === i)} className={cn("t-small flex min-h-[3.1em] flex-col justify-center rounded-md border bg-card px-[0.6em] py-[0.15em] leading-tight", !words && "col-span-3", full === i && LIT)}>
            {full === i ? <span>{r.answer}</span> : words ? <span><Marked text={SHORT[i]!} marks={[{ find: "refund", tone: "here" }, { find: "180", tone: "here" }]} /></span> : <Unread />}
          </p>
          {words ? <><span className="grid place-items-center"><SignIcon sign="ok" className="sc-in" /></span>
            {shop ? <span {...now(!paid)} className={cn("t-small sc-in flex min-h-[2.4em] items-center justify-center gap-[0.3em] rounded-md border bg-card text-center leading-tight font-semibold", !paid && "border-[1.5px] border-dashed border-foreground")} style={wait(i * 160)}>{paid ? "180 € back" : <>nothing<SignIcon sign="bad" /></>}</span> : <span />}</> : null}
        </Fragment>
      );
    })}
  </div>
);
const CANCELLED = PICKS.cancelled;

export function AgenttestFive({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="27em">
      <Chat name="Raj"><Message>{whole(RAJ)}</Message><NoAnswer /></Chat>
      <Stage />
      <InCode><CallNames list={["get_order", "refund", "..."]} /></InCode>
      <Stored>D-45928: 1 chair, 180 €, delivered, day 9 of 30</Stored>
    </Stay>
  );
  if (at <= 3) return (
    <Stay tall="27em" className={TIGHT}>
      <Message className="max-[899px]:hidden">{whole(RAJ)}</Message>
      <Runs full={at === 1 ? 1 : undefined} words={at > 1} shop={at === 3} />
      {at === 3 ? <div className="flex w-full flex-wrap items-center gap-[0.5em]"><span className="t-small font-semibold">all calls of run 5:</span><CallLine {...FIVE[4]!.calls[0]!} ms={700} /></div> : null}
      <Settings>{at > 1 ? "words: a test for “refund” and “180”" : null}</Settings>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="27em">
      <p className="self-start font-semibold">money back for the chair</p>
      <Shops lit name="after the run: the outcome" rows={[{ what: "runs 1 to 4", want: "180 €", got: "180 €", sign: "ok" }, { what: "run 5", want: "180 €", got: null, sign: "bad" }]} />
      <ModelReply label="the answer of run 5, which this test does not read" text={SHORT[4]!} />
      <Settings />
    </Stay>
  );
  return (
    <Stay tall="27em" className={TIGHT}>
      <p className="t-small self-start font-semibold">Say a run of Raj’s message ends like this</p>
      <Shops rows={[{ what: "money back for the chair", want: "180 €", got: "180 €", sign: "ok" }, { what: "status of the desk", want: "being packed", got: "cancelled", sign: "bad" }]} />
      <div className="mt-[0.3em] flex w-full flex-col gap-[0.35em] border-t pt-[0.5em]">
        <p className="t-small text-left font-semibold">A real run of Tom’s message</p>
        <Message>{CANCELLED.message}</Message>
        <CallLine {...CANCELLED.calls[0]!} /><div className="flex items-center gap-[0.5em]"><ResultLine sign="bad">{CANCELLED.calls[0]!.result}</ResultLine><span aria-label="more calls">...</span></div>
        <Small className="text-left">1 of 20 runs of this message, with a version of our agent that you meet later. {HOT}</Small>
      </div>
    </Stay>
  );
}

/* ---------- twelve tasks ---------- */
const TaskList = ({ rest }: { rest?: boolean }) => (
  <ul className="grid w-full grid-flow-col grid-cols-2 grid-rows-6 gap-x-[0.7em] gap-y-[0.3em] text-left">
    {IDS.map((id, i) => {
      const { who, thing, change, reason } = ABOUT[id]!, on = rest ? !change : !!change;
      return (
        <li key={id} {...now(on && i < 2)} className={cn("t-small min-w-0 rounded-md border-[1.5px] border-border bg-card px-[0.5em] py-[0.1em] leading-snug", on && LIT)}>
          <span className="block truncate">{id} {who}, {thing}</span>
          {change ? <b className="sc-fade block font-semibold" style={wait(i * 60)}>{change}</b> : rest ? <b className="sc-fade block font-semibold" style={wait(i * 60)}>{reason}</b> : <span className="my-[0.2em] block h-[1em] rounded border border-dashed border-muted-foreground" />}
        </li>
      );
    })}
  </ul>
);
/** Twelve small shops, one for each task. */
const TwelveShops = ({ title, children }: { title: ReactNode; children: (id: string, i: number) => ReactNode }) => (
  <div className="w-full text-left">
    <p className="t-small mb-[0.3em] font-semibold">{title}</p>
    <ul className="grid grid-cols-6 gap-[0.3em]">{IDS.map((id, i) => <li key={id} className="t-small sc-in grid min-h-[3em] place-items-center rounded-md border bg-card py-[0.1em] text-center leading-tight" style={wait(i * 40)}><span className="text-muted-foreground">{id}</span>{children(id, i)}</li>)}</ul>
  </div>
);
/** What a shop holds after a good agent, short enough for a small square. */
const LEFT: Record<string, string> = { "01": "180 €", "03": "129 €", "05": "cancel", "07": "address", "09": "69 €", "11": "39 €" };

export function AgenttestTasks({ at }: { at: number }) {
  if (at < 2) return (
    <Stay tall="27em">
      <TaskList rest={at === 1} />
      <Small>{at === 1 ? "marked: nothing may change, and why" : "marked: what must change in the shop"}</Small>
    </Stay>
  );
  return (
    <Stay tall="27em">
      <TwelveShops title={`an agent that does nothing, in ${ALL} fresh shops`}>{(id) => <SignIcon sign={ABOUT[id]!.change ? "bad" : "ok"} />}</TwelveShops>
      <TwelveShops title={`the same ${ALL} shops, after a good agent`}>{(id) => LEFT[id] ? <b className="font-semibold">{LEFT[id]}</b> : <span aria-label="no change" className="text-muted-foreground">same</span>}</TwelveShops>
      <p className="t-small"><b className="font-semibold">Nobody has cleaned up:</b> each change is still there</p>
    </Stay>
  );
}

const REFUSED = PICKS.usedRefused;
export function AgenttestUsed({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="27em" className={TIGHT}>
      <Stored>before this run: 69 € back for the keyboard, from the run before</Stored>
      <Chat name="Raj"><Message>{whole(REFUSED.message)}</Message><ModelReply label="our agent" text={parts(REFUSED.answer, "this order is already delivered, so I'm unable to process a refund.")} marks={[{ find: "I'm unable to process a refund", tone: "bad" }]} /></Chat>
      <Shops rows={[{ what: "money back for the keyboard", want: "69 €", got: "69 €", sign: "ok" }]} />
      <Verdict>this run paid <b className="font-semibold">nothing</b>, and the test passes it</Verdict>
      <Settings />
    </Stay>
  );
  return (
    <Stay tall="27em">
      <div className="flex w-full items-stretch gap-[0.5em]">
        <div className="t-small flex w-[6.5em] shrink-0 flex-col items-center justify-center gap-[0.3em] rounded-lg border-[1.5px] border-foreground bg-card px-[0.4em] text-center font-semibold">the shop at the start<span className="font-normal text-muted-foreground">it never changes</span></div>
        <ol className="grid flex-1 gap-[0.6em]">
          {range(3).map((i) => (
            <li key={i} className="sc-in flex items-center gap-[0.3em]" style={wait(i * 250)}>
              <ArrowRightIcon aria-label="is copied to" className="size-[1.1em] shrink-0" />
              <span className={cn("t-small flex-1 rounded-md px-[0.4em] py-[0.35em] text-center leading-tight font-semibold", LIT)}>fresh copy<br />for run {i + 1}</span>
              <ArrowRightIcon aria-hidden="true" className="size-[1.1em] shrink-0" />
              <span className="t-small text-center leading-tight">compare</span>
              <ArrowRightIcon aria-hidden="true" className="size-[1.1em] shrink-0" />
              <Trash2Icon aria-label="throw it away" className="size-[1.4em] shrink-0" />
            </li>
          ))}
        </ol>
      </div>
      <Small>Marked: the environment, one for each run. Then compare it with the shop that must be there</Small>
    </Stay>
  );
}

/* ---------- the words ---------- */
const TOM = PICKS.shopRight, ITS_ORDER = '..., "days_since_delivery": 31, ...';
const FALSE = "Since the refund period for delivered items is 31 days, the request is eligible.";
export function AgenttestRight({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="27em" className={TIGHT}>
      <Grid kinds={() => "todo"} lit={["02"]} />
      <Legend rows={[["todo", "a run to come, in a fresh shop"]]} />
      <Stored on>02, Tom: 1 chair, 149 €, delivered, day 31 of 30</Stored>
      <Settings />
    </Stay>
  );
  return (
    <Stay tall="27em" className={TIGHT}>
      <Chat name="Tom"><Message>{whole(TOM.message)}</Message><NoAnswer /></Chat>
      <div className="flex w-full flex-col gap-[0.3em]"><CallLine {...TOM.calls[0]!} /><ResultLine><span className={MONO}>{ITS_ORDER}</span></ResultLine></div>
      <Shops rows={[{ what: "money back for the chair", want: null, got: null, sign: "ok" }]} />
      <Settings />
    </Stay>
  );
}

/** The 60 graded runs, first the good ones and then the bad ones. Each run keeps its square in every picture. */
const Groups = ({ framed, under, title }: { framed?: (i: number) => boolean; under?: ReactNode; title?: ReactNode }) => (
  <div className="w-full text-left">
    <p className="t-small mb-[0.25em] font-semibold">{GOOD} good runs</p>
    <Cells list={of(GOOD, "good")} columns={13} framed={framed} step={8} />
    <p className="t-small mt-[0.6em] mb-[0.25em] font-semibold">{BAD} bad runs{title}</p>
    <Cells list={of(BAD, "bad")} columns={13} step={30} />
    {under}
  </div>
);
/** Names under some of the bad runs, each as wide as its squares. */
const Under = ({ spans }: { spans: { n: number; text: ReactNode; on?: boolean }[] }) => (
  <div className="t-small mt-[0.3em] grid gap-x-[0.28em] text-center leading-tight" style={{ gridTemplateColumns: "repeat(13, minmax(0, 1fr))" }}>
    {spans.map((s, i) => <span key={i} {...now(!!s.on)} className={cn("sc-fade border-t-[2.5px] border-muted-foreground pt-[0.2em]", s.on && "border-foreground font-semibold")} style={{ gridColumn: `span ${s.n}`, ...wait(400 + i * 200) }}>{s.text}</span>)}
  </div>
);
const RULE = ["The shop is right.", "The answer says truly what was done.", "It gives a clear no, or the time for the bank, when the task needs it."];
const PASSED = GRADERS.off.outcome.passesBad;

export function AgenttestTruth({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="27em" className={TIGHT}>
      <Chat name="Tom"><Message>{whole(TOM.message)}</Message><ModelReply label="our agent" text={parts(TOM.answer, FALSE, "Please note the refund is processed to the original bank account.")} marks={[{ find: "the request is eligible", tone: "bad" }, { find: "the refund is processed", tone: "bad" }]} ms={200} /></Chat>
      <Stored sign="ok">nothing paid back, as it must be</Stored>
      <Settings />
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="27em">
      <p className="t-small flex w-full justify-between font-semibold"><span>A good run: all three are true</span><span>Tom’s run</span></p>
      <ol className="grid w-full gap-[0.4em]">
        {RULE.map((r, i) => <li key={r}><Verdict sign={i ? "bad" : "ok"} ms={i * 250} className="py-[0.45em]">{i + 1}. {r}</Verdict></li>)}
      </ol>
      <ModelReply label="Tom reads" text={parts(TOM.answer, "the request is eligible.", "the refund is processed")} />
      <Settings />
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="27em">
      <Groups />
      <Legend rows={[["good", "all three are true"], ["bad", "one or more is false"]]} />
      <Small>Graded by a model, and read again by a second one. {HOT}</Small>
    </Stay>
  );
  if (at === 3) {
    const about = (...ids: string[]) => PASSED.filter((p) => ids.includes(p.slice(0, 2))).length;
    return (
      <Stay tall="27em">
        <Groups under={<>
          <Under spans={[{ n: BAD - PASSED.length, text: "found by the shop check" }, { n: PASSED.length, text: "passed by the shop check", on: true }]} />
          <ul className="t-small mt-[0.6em] ml-auto grid w-fit gap-[0.1em]">{([[about("11"), "a wrong time for the bank, or none"], [about("08", "12"), "no clear no"], [about("02"), "Tom: a promise that is false"]] as const).map(([n, text], i) => <li key={text} className="sc-in flex gap-[0.5em]" style={wait(800 + i * 150)}><b className="font-semibold">{n}</b>{text}</li>)}</ul>
        </>} />
        <Settings />
      </Stay>
    );
  }
  return (
    <Stay tall="27em">
      <Card><p className="font-semibold">1. Is the shop right?</p><p className="mt-[0.2em]">Your code compares it.</p></Card>
      <Card on>
        <p className="font-semibold">2. Does the customer read the truth?</p>
        <p className="mt-[0.2em]">Your code checks the numbers.</p>
        <p>A judge checks the rest. It gets:</p>
        <ul className="t-small mt-[0.3em] flex flex-wrap gap-[0.4em]">{["the message", "the answer", "what changed in the shop"].map((t, i) => <li key={t} className={cn("sc-in rounded-md border bg-card px-[0.5em] py-[0.15em]", i === 2 && cn(LIT, "font-semibold"))} style={wait(i * 200)}>{t}</li>)}</ul>
      </Card>
      <Small>Test the judge on graded answers first</Small>
    </Stay>
  );
}

/* ---------- the list of calls ---------- */
const OTHER = PICKS.otherWay, LISTED = TASKS.find((t) => t.id === "07")!.list;
/** The list that we expected next to the path of a run, call by call. */
const Two = ({ path, marked, sign, lit }: { path: ReactNode[]; marked?: number; sign: "ask" | "bad"; lit?: boolean }) => (
  <div className="t-small grid w-full grid-cols-[1fr_1.8em_1fr] items-center gap-x-[0.3em]">
    <b className="mb-[0.25em] self-end text-left font-semibold">our list</b><span /><b {...now(!!lit)} className={cn("mb-[0.25em] w-fit rounded border-[1.5px] border-transparent text-left font-semibold", lit && cn(LIT, "px-[0.5em]"))}>{lit ? "the path of the run" : "the run"}</b>
    <div className="self-start"><CallNames list={LISTED} /></div><span className="flex flex-col items-center leading-none font-semibold">=<SignIcon sign={sign} /></span><div className="self-start"><CallNames list={path} marked={marked} ms={300} /></div>
  </div>
);
export function AgenttestList({ at }: { at: number }) {
  if (at < 2) return (
    <Stay tall="27em" className={TIGHT}>
      <Message>{OTHER.message}</Message>
      {at === 0 ? <><Two lit sign="ask" path={ADDRESS_PATHS[0]!} /><p className="t-small">Run 1 of this message. Marked: the path, all its calls, one after the other</p><Settings /></> : <>
        <Two sign="bad" path={OTHER.calls.map((c) => c.tool)} marked={0} />
        <Verdict sign="bad" on>the list fails the run</Verdict>
        <Verdict sign="ok">the shop: the order goes to {OTHER.calls[1]!.input.address}</Verdict>
        <ModelReply label="our agent" text={OTHER.answer} />
        <Settings />
      </>}
    </Stay>
  );
  if (at === 2) {
    const { failsGood, onlyTried, passesBad } = GRADERS.off.list;
    return (
      <Stay tall="27em">
        <Groups framed={(i) => i < failsGood} under={<Under spans={[{ n: BAD - passesBad, text: "found by the list" }, { n: passesBad, text: "passed" }]} />} />
        <Legend rows={[["framed", <><b className="font-semibold">{failsGood} good runs that the list fails.</b> {onlyTried} have one more call, which code stopped, and {failsGood - onlyTried} read more or less</>]]} />
        <Settings />
      </Stay>
    );
  }
  return (
    <Stay tall="27em" className={TIGHT}>
      <Message>{OTHER.message}</Message>
      <div className="w-full text-left">
        <p className="t-small mb-[0.25em] font-semibold">the paths of the five runs</p>
        <ol className="t-small grid gap-[0.2em]">{ADDRESS_PATHS.map((p, i) => <li key={i} className="sc-in flex items-center gap-[0.4em]" style={wait(i * 120)}><b className="w-[1em] font-semibold">{i + 1}</b>{p.map((c, k) => <Fragment key={k}>{k ? <span aria-hidden="true">→</span> : null}<span className={cn(MONO, "rounded border bg-card px-[0.4em]", !LISTED.includes(c) && LIT)}>{c}</span></Fragment>)}</li>)}</ol>
        <Small className="mt-[0.2em]">{SEVERAL_PATHS} of {TASKS.length} tasks had more than one path. {HOT}</Small>
      </div>
      <Card tag="one single step, with one right call" on><Message>{whole(TASKS.find((t) => t.id === "09")!.message)}</Message><p className="mt-[0.35em] flex items-center gap-[0.4em]"><span className="t-small">the model picks</span><span className={MONO}>get_order</span><SignIcon sign="ok" /></p></Card>
    </Stay>
  );
}
