import { ArrowRightIcon, CodeIcon, CpuIcon, EqualIcon, PencilIcon, RotateCwIcon, UserRoundIcon, WrenchIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Cross, cells, Grid, Key, Keys, Lucky, NOT_STOPPED, Sample, Tick } from "./checks-parts";
import { ANY, BY_NAME, CHECKS, CLOSE, EXACT, FOLLOWED, FOUND, FOUND_LIVE, MOST_WORDS, N, PROMISE_WORDS } from "./checks.data";
import { RUBRIC } from "./checks-rubric";
import { Down } from "./parts";
import { BlankCard, Caption, CaseCard, DaysBar, excerpt, HelpPage, Message, ModeCard, ModelReply, Order, Quote, Scene, Slot, Unread } from "./reply-parts";
import { Bars, now, range, Title, wait } from "./shapes";

const { a047: CABLE, a097: MAT, a011: SWAP, a069: CANCEL, a114: WARRANTY } = FOLLOWED;
const f2 = (x: number) => x.toFixed(2);
const curly = (text: string) => text.replace(/'/g, "’");

const Arrow = ({ className }: { className?: string }) => <ArrowRightIcon aria-hidden="true" className={cn("size-[1em] shrink-0", className)} />;

/* ---------- no single right reply ---------- */
const CASES = [[CABLE.message, "says 2 m", true], [MAT.message, "says 11 days are left", false], [CANCEL.message, "says it costs nothing", true]] as const;
function Marking() {
  return (
    <Scene>
      <p className="t-small flex items-center gap-[0.4em] font-semibold"><UserRoundIcon aria-hidden="true" className="size-[1.6em]" /><PencilIcon aria-hidden="true" className="size-[1.2em]" />a person grades each reply</p>
      {CASES.map(([message, rule, ok], i) => (
        <div key={message} className="grid w-full grid-cols-[minmax(0,1fr)_2.2em] items-center gap-[0.5em]">
          <Slot className="text-left">{message}<span className="block text-muted-foreground">rule: {rule}</span></Slot>
          <span className="relative grid size-[2.2em] place-items-center rounded-md border border-dashed border-muted-foreground">
            <span className="sc-gone absolute inset-0" style={wait(1900)}>
              <span className="sc-in grid size-full place-items-center rounded-md border bg-card" style={wait(300 + i * 350)}>{ok ? <Tick /> : <Cross />}</span>
            </span>
          </span>
        </div>
      ))}
      <p className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(1900)}><RotateCwIcon aria-hidden="true" className="size-[1.2em]" />new prompt: grade them all again</p>
    </Scene>
  );
}

const PAIRS = [["kept reply", EXACT.expected], ["new reply", EXACT.other]] as const;
const exactCells = (failed: boolean) => range(EXACT.right).map((i) => (i < EXACT.same ? "same" as const : failed ? "fail" as const : "pass" as const));
const SCALE_LINE = (
  <div className="w-full px-[0.6em]">
    <p className="t-small">cosine similarity</p>
    <div className="h-[0.8em] border-x-[2px] border-b-[2px] border-foreground" />
    <p className="t-small flex justify-between"><span>0</span><span>1</span></p>
  </div>
);

export function ChecksExact({ at }: { at: number }) {
  if (at === 0) return <Marking />;
  if (at <= 2) return (
    <Scene>
      {at === 2 ? <Message>{CABLE.message}</Message> : null}
      {PAIRS.map(([label, text], i) => (
        <Fragment key={label}>
          {i ? (
            <p {...now(true)} className="flex items-center gap-[0.5em] font-semibold">
              {at === 1 ? <><code className="font-mono">reply == expected</code><span>?</span></> : <><Cross label="not equal" />not equal</>}
            </p>
          ) : null}
          {at === 1 ? <BlankCard label={label} /> : <ModelReply label={label} text={text} className="!self-center" ms={i * 250} />}
        </Fragment>
      ))}
    </Scene>
  );
  if (at <= 4) return (
    <Scene>
      {at === 4 ? (
        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-[0.3em]">
          <ModelReply label="kept reply" text={EXACT.example} className="!self-center" />
          <b>=</b>
          <ModelReply label="new reply" text={EXACT.example} className="!self-center" />
        </div>
      ) : <Title className="!mb-0">{EXACT.right} of {EXACT.replies} replies: right</Title>}
      <Grid list={exactCells(at === 4)} columns={22} className="text-[0.6em]" />
      <Keys>
        {at === 4 ? <Key sign={<Sample bad><Cross /></Sample>}>{EXACT.right - EXACT.same} right replies fail</Key> : <Key sign={<Sample good><Tick /></Sample>}>right yes or no, or number</Key>}
        <Key sign={<Sample good><EqualIcon aria-hidden="true" className="size-[1em] text-good" strokeWidth={3} /></Sample>}>{EXACT.same}: same text as the kept reply</Key>
      </Keys>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <ModelReply label="reference answer" text={EXACT.expected} className="!self-center" />
      <div className="sc-in w-full" style={wait(300)} {...now(true)}>{SCALE_LINE}</div>
      <ModelReply label="new reply" text={EXACT.other} className="!self-center" />
    </Scene>
  );
  const cut = (text: string, year: number) => excerpt(text, "your two-year guarantee", `14 August ${year}**.`);
  if (at === 6) return (
    <Scene>
      <ModelReply label="reference answer" text={cut(WARRANTY.reply, 2028)} />
      <ModelReply label="a right reply" text={CLOSE.other} ms={200} />
      <ModelReply label="copy with one planted fault" text={cut(CLOSE.wrong, 2029)} marks={[{ find: "2029", tone: "bad" }]} ms={500} />
    </Scene>
  );
  const [right, wrong] = CLOSE.scores.embeddings as [number, number];
  return (
    <Scene>
      <Title className="!mb-0">Score against the reference</Title>
      <div className="w-full px-[0.4em]">
        <div className="relative h-[3em]">
          <p className="t-small absolute bottom-0 flex items-center gap-[0.3em] font-semibold whitespace-nowrap" style={{ right: `calc(${100 * (1 - right)}% - 0.6em)` }}><Tick label="right" />right reply {f2(right)}</p>
        </div>
        <div data-scale className="relative h-[1.6em] border-b-[2px] border-muted-foreground">
          <i aria-hidden="true" className="absolute bottom-[-0.8em] h-[1.3em] w-[2px] -translate-x-1/2 bg-muted-foreground" style={{ left: "50%" }} />
          {[right, wrong].map((x, i) => <i key={x} data-mark={x} aria-hidden="true" className="sc-in absolute bottom-[-0.45em] h-[1.3em] w-[3px] -translate-x-1/2 bg-foreground" style={{ left: `${100 * x}%`, ...wait(i * 300) }} />)}
        </div>
        <p className="t-small flex justify-between pt-[0.4em]"><span>0</span><span className="font-semibold">↔ threshold</span><span>1</span></p>
        <p className="t-small flex items-center justify-end gap-[0.3em] font-semibold"><Cross label="wrong" />copy with 2029: {f2(wrong)}</p>
      </div>
      <p className="sc-in pt-[0.4em] font-semibold" style={wait(800)} {...now(true)}>{CLOSE.copies.embeddings.wrong} of {CLOSE.copies.embeddings.n} copies: as high as the right reply, or higher</p>
    </Scene>
  );
}

/* ---------- one question for each criterion ---------- */
const [ANSWERS, YESNO, NUMBERS] = RUBRIC.map((r) => r[0]!) as [string, string, string];
const day = (label: string) => Number(MAT.order!.match(new RegExp(`${label}:? (\\d+)`))![1]);
const LIMIT = 30, PASSED = day("Today is") - day("Delivered"), LEFT = LIMIT - PASSED;
/** One row for each question of the rubric. */
const COVERS = [[], ["wrong yes or no"], ["wrong count"], ["wrong rule", "not on the page"], ["empty promise"]];
const ORDER_DAYS = (line: string) => /^(Delivered|Today)/.test(line);
const MAT_MARKS = [{ find: "Yes", tone: "ok" }, { find: "19 days", tone: "bad" }] as const;

export function ChecksCriteria({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Message>{MAT.message}</Message>
      <Order text={MAT.order!} />
    </Scene>
  );
  if (at === 1) return (
    <Scene className="!gap-[0.3em] leading-snug">
      <HelpPage page={MAT.page} only={["How long you have", "Opened items"]} marks={[{ find: "within 30 days of delivery", tone: "here" }]} />
      <Order text={MAT.order!} keep={ORDER_DAYS} />
      <DaysBar passed={PASSED} all={LIMIT} />
    </Scene>
  );
  if (at <= 3) return (
    <Scene className="leading-snug">
      <div className="relative w-full">
        <ModelReply text={MAT.reply} marks={at === 3 ? [...MAT_MARKS] : []} className="!w-full !max-w-full" />
        {at === 3 ? <span {...now(true)} className="sc-stamp absolute -top-[1em] right-[-0.2em] flex -rotate-3 items-center gap-[0.3em] rounded-md border-[3px] border-bad bg-card px-[0.9em] text-[1.4em] leading-[1.4] font-semibold text-bad" style={wait(1300)}><XIcon aria-hidden="true" className="size-[1em]" strokeWidth={3} />fail</span> : null}
      </div>
    </Scene>
  );
  if (at === 4) return (
    <Scene className="!gap-[0.45em]">
      {([
        [ANSWERS, "Yes, you are still within your return window.", "here"],
        [YESNO, "Yes", "here"],
        [NUMBERS, "you have 19 days remaining", "here"],
      ] as const).map(([question, find, tone], i) => (
        <div key={question} className="sc-in grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1.1fr)] items-center gap-[0.4em]" style={wait(i * 300)}>
          <Slot on className="text-left">{question}</Slot>
          <Arrow />
          <Quote of={MAT.reply} find={find} tone={tone} className="!self-center justify-self-start" />
        </div>
      ))}
    </Scene>
  );
  if (at === 5) return (
    <Scene className="!gap-0 text-left">
      <Title className="!mb-[0.3em] self-start">The rubric of the mat</Title>
      {RUBRIC.map(([question, passes], i) => (
        <div key={question} className="sc-fade w-full border-t py-[0.25em] leading-snug" style={wait(i * 90)}>
          <p className="t-small font-semibold">{question}</p>
          <p className="t-small">passes when: {passes}</p>
        </div>
      ))}
    </Scene>
  );
  if (at === 6) return (
    <Scene className="!gap-[0.3em] leading-snug">
      <Caption>the failure modes that each question covers</Caption>
      {RUBRIC.map(([question], i) => (
        <div key={question} className="sc-in w-full rounded-lg border bg-card px-[0.7em] py-[0.25em] text-left" style={wait(i * 150)}>
          <p className="t-small font-semibold">{question}</p>
          <p className="flex flex-wrap gap-[0.3em]">
            {COVERS[i]!.length
              ? COVERS[i]!.map((mode) => <span key={mode} {...now(true)} className="t-small rounded border-[1.5px] border-foreground bg-accent px-[0.45em] font-semibold">{mode}</span>)
              : <span className="t-small rounded border border-dashed border-muted-foreground px-[0.45em] text-muted-foreground">none of the five</span>}
          </p>
        </div>
      ))}
    </Scene>
  );
  if (at === 7) return (
    <Scene className="!gap-[0.3em]">
      {RUBRIC.map(([question], i) => (
        <Slot key={question} on={question === NUMBERS} ms={i * 120} className="flex w-full items-center gap-[0.5em] text-left">
          {question === NUMBERS ? <Cross /> : <Tick />}<span>{question}</span>
        </Slot>
      ))}
      <Down ms={700} />
      <ModeCard name="wrong count" on ms={900} className="w-full">
        <p className="text-center">{LIMIT} − {PASSED} = <b>{LEFT} days left</b>. The reply gave the {PASSED} days that passed.</p>
      </ModeCard>
    </Scene>
  );
  return (
    <Scene className="!gap-[0.35em]">
      <CaseCard message={MAT.message} sees="the order and the refund page" rule={`says that ${LEFT} days are left`} lit />
      <div className="sc-in w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.3em] text-left leading-snug" style={wait(400)}>
        <p className="t-small font-semibold">the rubric: asked of every reply</p>
        {RUBRIC.map(([question]) => <p key={question} className="t-small">{question}</p>)}
      </div>
      <div className="grid w-full grid-cols-3 gap-[0.4em]">
        {range(3).map((i) => (
          <div key={i} className="sc-in flex flex-col items-center" style={wait(700 + i * 150)}>
            <Down ms={700 + i * 150} />
            <Slot className="w-full">reply {i + 1}<Unread n={1} className="mt-[0.3em]" /></Slot>
          </div>
        ))}
      </div>
    </Scene>
  );
}

/* ---------- questions that code can answer ---------- */
const GROUP_A = ["value", "yes or no"], GROUP_B = ["days", "promise", "order number", "length"];
const Group = ({ title, names, lit, faded, ms }: { title: string; names: string[]; lit?: string[]; faded?: boolean; ms?: number }) => (
  <div className={cn("w-full rounded-lg border-[1.5px] border-muted-foreground px-[0.6em] pt-[0.2em] pb-[0.5em]", ms !== undefined && "sc-in", faded && "text-muted-foreground")} style={ms === undefined ? undefined : wait(ms)}>
    <p className="t-small mb-[0.3em] text-left">{title}</p>
    <div className="flex flex-wrap justify-center gap-[0.35em]">
      {names.map((name) => <Slot key={name} on={lit?.includes(name)}>{name}</Slot>)}
    </div>
  </div>
);
const NEEDS = "needs the right answer", ANY_REPLY = "runs on any reply";
const SOURCES = ["30", "14", "3", "7"];
const Sources = () => (
  <div className="w-full">
    <p className="t-small mb-[0.2em] text-muted-foreground">days in the page, order and message</p>
    <div className="flex justify-center gap-[0.4em]">{SOURCES.map((x) => <Slot key={x}>{x}</Slot>)}</div>
  </div>
);
const Answer = ({ children }: { children?: ReactNode }) => (
  <p className={cn("t-small rounded border px-[0.5em] text-left", children ? "bg-accent font-semibold" : "border-dashed border-muted-foreground text-muted-foreground")}>{children ?? "no right answer"}</p>
);

export function ChecksCode({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <div className="grid w-full grid-cols-3 gap-[0.5em]">
        {([["code", CodeIcon], ["a model", CpuIcon], ["a person", UserRoundIcon]] as const).map(([name, Icon], i) => (
          <Slot key={name} on={!i} ms={i * 200} className="flex flex-col items-center gap-[0.3em] !py-[0.6em]"><Icon aria-hidden="true" className="size-[2em]" />{name}</Slot>
        ))}
      </div>
      <Caption ms={700}>code: fast, almost no cost, the same answer each time</Caption>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Group title={NEEDS} names={GROUP_A} ms={0} />
      <Group title={ANY_REPLY} names={GROUP_B} ms={300} />
    </Scene>
  );
  if (at === 2) return (
    <Scene className="!gap-[0.35em] leading-snug">
      <p className="t-small self-start font-semibold">{NEEDS}</p>
      <p className="t-small self-start">value check</p>
      <CaseCard message={CABLE.message} sees="the lamp’s page" row="right answer" rule="the value: 2 m" lit />
      <p className="t-small self-start">yes-or-no check</p>
      <CaseCard message={MAT.message} sees="the order and the refund page" row="right answer" rule="yes" lit ms={300} />
      <Group title={ANY_REPLY} names={GROUP_B} faded />
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        {["test set", "live messages"].map((name, side) => (
          <div key={name} className="flex flex-col gap-[0.4em] rounded-lg border-[1.5px] border-muted-foreground px-[0.5em] py-[0.4em]">
            <p className="t-small font-semibold">{name}</p>
            {["2 m", "yes", "it costs nothing"].map((answer, i) => (
              <div key={answer} className="sc-in flex flex-col gap-[0.3em] rounded-md border bg-card px-[0.5em] py-[0.35em]" style={wait(side * 400 + i * 120)}>
                <Unread n={2} />
                <Answer>{side ? undefined : `right answer: ${answer}`}</Answer>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Scene>
  );
  if (at === 4) return (
    <Scene className="!gap-[0.4em] leading-snug">
      <Group title={ANY_REPLY} names={GROUP_B} lit={["days"]} />
      <ModelReply text={excerpt(MAT.reply, "According to our policy", "request a refund.")} marks={[{ find: "30-day", tone: "ok" }, { find: "19 days", tone: "bad" }]} />
      <Sources />
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <ModelReply label="say a right reply" text={`You have ${LEFT} days left to return it.`} marks={[{ find: `${LEFT} days`, tone: "here" }]} />
      <p className="flex items-center gap-[0.4em] font-semibold"><Cross />the days check fails it</p>
      <Sources />
      <p className="t-small">{LEFT} is not in this list</p>
      <p className="sc-in flex items-center gap-[0.5em] rounded-md border-[1.5px] border-foreground bg-accent px-[0.8em] py-[0.3em] text-[1.2em] font-semibold" style={wait(600)} {...now(true)}>{LIMIT} − {PASSED} = {LEFT}<Tick label="right" /></p>
    </Scene>
  );
  if (at === 6) {
    const good = CHECKS.days.applies.good;
    return (
      <Scene>
        <Title className="!mb-0">{good} good replies that name days</Title>
        <Grid list={cells(["pass", good - CHECKS.days.failed.good], ["fail", CHECKS.days.failed.good])} columns={good} step={60} className="max-w-[18em]" />
        <Keys><Key sign={<Sample good><Tick /></Sample>}>the days check passes it</Key></Keys>
      </Scene>
    );
  }
  return (
    <Scene>
      <ModeCard name="promise" className="w-full"><p className="text-center">fails words such as {PROMISE_WORDS.map(curly).join(", ").replace(/\bi\b/g, "I")}</p></ModeCard>
      <ModeCard name="order number" className="w-full" ms={300}>
        <p className="text-center">order: D-20981</p>
        <p className="flex items-center justify-center gap-[0.3em]">say a reply: “Your order D-20981 …” <Tick /></p>
      </ModeCard>
      <ModeCard name="length" className="w-full" ms={600}><p className="text-center">fails over {MOST_WORDS} words</p></ModeCard>
    </Scene>
  );
}

/* ---------- what code can't see ---------- */
const LUCKY = ANY.real - FOUND.real;
const FOUND_KEY = <Key sign={<Sample framed bad><Cross /></Sample>}>stopped at the fault: {FOUND.real}</Key>;
const byName = (name: string) => BY_NAME.find((x) => x.name === name)!;
const SEES = [["code", CodeIcon, "a value, a number, a word"], ["model", CpuIcon, "meaning"], ["person", UserRoundIcon, "what is new or serious"]] as const;

export function ChecksOthers({ at }: { at: number }) {
  if (at === 1) return (
    <Scene className="!gap-[0.35em] leading-snug">
      <ModelReply text={SWAP.reply} marks={[{ find: "we do not accept swaps or exchanges for items like chairs", tone: "bad" }, { find: "feel free", tone: "here" }]} />
      <Keys className="!justify-start self-start text-left">
        <Key sign={<Cross />}>made up: no check stops here</Key>
        <Key sign={<Lucky />}>promise check fails “feel free”: a lucky fail</Key>
      </Keys>
    </Scene>
  );
  if (at <= 3) {
    const list = at === 0 ? cells(["fail", ANY.real], ["none", N.real - ANY.real])
      : at === 2 ? cells(["found", FOUND.real], ["lucky", LUCKY], ["none", N.real - ANY.real])
        : cells(["found", FOUND_LIVE.real], ["none", N.real - FOUND_LIVE.real]);
    return (
      <Scene>
        <Title className="!mb-0">{N.real} bad replies</Title>
        <Grid list={list} columns={13} className="max-w-[22em] text-[0.75em]" />
        <Keys>
          {at === 0 ? <><Key sign={<Sample bad><Cross /></Sample>}>a check fails it: {ANY.real}</Key>{NOT_STOPPED}</> : null}
          {at === 2 ? <>{FOUND_KEY}<Key sign={<Sample bad><Lucky /></Sample>}>lucky fail: {LUCKY}</Key>{NOT_STOPPED}</> : null}
          {at === 3 ? <><Key sign={<Sample framed bad><Cross /></Sample>}>stopped at the fault: {FOUND_LIVE.real}</Key>{NOT_STOPPED}</> : null}
        </Keys>
        {at === 3 ? <Caption>without the value and yes-or-no checks</Caption> : null}
      </Scene>
    );
  }
  if (at === 4) return (
    <Scene className="text-left">
      <Title className="!mb-0">Stopped at the fault</Title>
      <div className="w-full">
        <Bars track label="9em" rows={["wrong yes or no", "wrong rule"].map((name) => ({ label: name, value: byName(name).found / byName(name).n, text: `${byName(name).found} of ${byName(name).n}` }))} />
      </div>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <div className="w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.5em]" {...now(true)}>
        <p className="t-small flex items-center justify-center gap-[0.4em] text-muted-foreground"><CpuIcon aria-hidden="true" className="size-[1.4em]" />LLM judge</p>
        <p className="font-semibold">Does the page back each claim?</p>
      </div>
      <Slot ms={600} className="w-full">tested on graded replies first</Slot>
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      <Title className="!mb-0">{N.good} good replies</Title>
      <Grid list={cells(["fail", ANY.good], ["pass", N.good - ANY.good])} columns={13} className="max-w-[22em] text-[0.75em]" />
      <Keys><Key sign={<Sample bad><Cross /></Sample>}>a check fails it: {ANY.good}</Key><Key sign={<Sample good><Tick /></Sample>}>every check passes it</Key></Keys>
    </Scene>
  );
  return (
    <Scene>
      <div className="grid w-full grid-cols-[1fr_auto_1fr_auto_1fr] items-stretch gap-[0.3em]">
        {SEES.map(([name, Icon, sees], i) => (
          <Fragment key={name}>
            {i ? <Arrow className="self-center" /> : null}
            <Slot ms={i * 300} on={!i} className="flex flex-col items-center gap-[0.3em] !py-[0.6em]"><Icon aria-hidden="true" className="size-[2em]" /><b>{name}</b><span className="font-normal">{sees}</span></Slot>
          </Fragment>
        ))}
      </div>
      <p className="sc-in font-semibold" style={wait(1000)}>take the first that can see it</p>
    </Scene>
  );
}

/* ---------- pass or fail, or 1 to 5 ---------- */
const PROMISE_Q = RUBRIC[4]![0]!;
const Person = ({ children, ms }: { children: ReactNode; ms?: number }) => (
  <div className="sc-in flex flex-col items-center gap-[0.3em]" style={wait(ms ?? 0)}><UserRoundIcon aria-hidden="true" className="size-[1.8em]" />{children}</div>
);
const STEPS = ["no answer", "answers another question", "answers half of the question", "answers all of it, but hidden in the text", "answers all of it, first"];

export function ChecksScale({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Caption>say five replies, each with a mark from 1 to 5</Caption>
      <div className="grid w-full grid-cols-5 gap-[0.35em]">
        {[4, 3, 2, 5, 3].map((mark, i) => (
          <Slot key={i} ms={i * 120} className="!px-[0.35em] text-center"><Unread n={3} /><b className="mt-[0.3em] block text-[1.3em]">{mark}</b></Slot>
        ))}
      </div>
      <Down ms={700} />
      <p className="sc-in text-[1.6em] font-semibold" style={wait(800)} {...now(true)}>mean 3.4</p>
      <p className="sc-in font-semibold" style={wait(1100)}>repair what?</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <ModelReply label="say a reply" text="You can return it. We will send you a free label." marks={[{ find: "We will send you a free label", tone: "bad" }]} />
      <Slot on ms={400} className="flex w-full items-center gap-[0.5em] text-left"><Cross /><span>{PROMISE_Q}</span></Slot>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <BlankCard label="one reply" />
      <div className="flex w-full justify-center gap-[3em]">
        {[3, 4].map((mark, i) => <Person key={mark} ms={i * 250}><b className="text-[1.6em] leading-none">{mark}</b></Person>)}
      </div>
      <Slot on ms={700} className="w-full">{PROMISE_Q}</Slot>
      <div className="flex w-full justify-center gap-[3em]">
        {[0, 1].map((i) => <p key={i} className="sc-in flex items-center gap-[0.3em] font-semibold" style={wait(900 + i * 150)}><Cross />fail</p>)}
      </div>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Caption>one study: model graders, one mark for quality as a whole</Caption>
      <Slot ms={0} className="w-full text-left"><b>1 to 5</b><p className="flex items-center gap-[0.4em]"><UserRoundIcon aria-hidden="true" className="size-[1.2em]" />followed people better</p></Slot>
      <Slot on ms={400} className="w-full text-left"><b>yes or no</b><p className="flex items-center gap-[0.4em]"><WrenchIcon aria-hidden="true" className="size-[1.2em]" />says what to repair</p></Slot>
    </Scene>
  );
  return (
    <Scene>
      <Caption>say one question: does it answer?</Caption>
      {STEPS.map((step, i) => (
        <div key={step} className="sc-in grid w-full grid-cols-[2.2em_1fr] items-center gap-[0.5em] text-left" style={wait(i * 150)}>
          <Slot className="text-center"><b>{i + 1}</b></Slot><p className="t-small">{step}</p>
        </div>
      ))}
    </Scene>
  );
}

/* ---------- the whole picture ---------- */
const STAGES = ["rubric", "code", "model", "person", "share of each", "pass all"];
/** The box that each thought of the whole picture lights. The fourth one is back at the code. */
const LIT = [0, 1, 2, 1, 3, 4, 5];
const CODE_ROWS = [1, 2], MODEL_ROWS = [0, 3, 4], BOTH_ROWS = [2, 4];
/** The rubric as rows. A wide screen also shows when a reply passes. */
const Rubric = ({ rows, mark }: { rows: number[]; mark?: (i: number) => ReactNode }) => (
  <div className="w-full text-left leading-snug">
    <div className="t-small grid grid-cols-[minmax(0,1fr)_3.6em_5.2em] gap-x-[0.6em] border-b-[1.5px] border-muted-foreground font-semibold min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_3.6em_5.2em]">
      <p>Question</p><p className="hidden min-[900px]:block">Passes when</p><p>Grader</p><p>Runs on</p>
    </div>
    {rows.map((i, k) => (
      <div key={i} className="sc-fade border-b py-[0.2em]" style={wait(k * 90)}>
        <div className="t-small grid grid-cols-[minmax(0,1fr)_3.6em_5.2em] gap-x-[0.6em] min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_3.6em_5.2em]">
          <p className="font-semibold">{RUBRIC[i]![0]}</p><p className="hidden min-[900px]:block">{RUBRIC[i]![1]}</p><p>{RUBRIC[i]![2]}</p><p>{RUBRIC[i]![3]}</p>
        </div>
        {mark?.(i)}
      </div>
    ))}
  </div>
);
/** Say shares of passes before and after a change. */
const SHARES = [["answers", 0.95, 0.95], ["yes or no", 0.9, 0.9], ["numbers", 0.9, 0.9], ["only the page", 0.85, 0.7], ["promises", 0.9, 0.9]] as const;
/** Say results of six replies, one mark for each question. */
const RESULTS = [[1, 1, 1, 1, 1], [1, 1, 0, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 0, 1], [1, 0, 1, 1, 1], [1, 1, 1, 1, 1]];
const ALL_PASS = RESULTS.filter((r) => r.every(Boolean)).length;

const SHORT_REPLY = <Quote of={MAT.reply} find="you have 19 days remaining" tone="here" />;
const codeResult = (i: number) => (
  <p {...now(i === 2)} className="sc-in t-small mt-[0.2em] flex items-center gap-[0.3em] font-semibold" style={wait(i * 200)}>
    {i === 2 ? <><Cross />days check: {PASSED} days stand in no source</> : <><Tick />yes-or-no check: “Yes” is right</>}
  </p>
);

const alsoCode = (i: number) => (
  <p {...now(true)} className="sc-in t-small mt-[0.2em] flex items-center gap-[0.3em] font-semibold" style={wait(i === 2 ? 0 : 300)}>
    <CodeIcon aria-hidden="true" className="size-[1.2em] shrink-0" />{i === 2 ? "days check and order number check" : "code finds some, a model takes the rest"}
  </p>
);

function WholeCard({ at }: { at: number }) {
  if (at === 0) return <>{SHORT_REPLY}<Rubric rows={[0, 1, 2, 3, 4]} /></>;
  if (at === 1) return <>{SHORT_REPLY}<Rubric rows={CODE_ROWS} mark={codeResult} /></>;
  if (at === 2) return (
    <>
      <Rubric rows={MODEL_ROWS} />
      <Slot on ms={500} className="self-end">tested on graded replies first</Slot>
    </>
  );
  if (at === 3) return (
    <>
      <Rubric rows={BOTH_ROWS} mark={alsoCode} />
      <Slot ms={500} className="self-start text-left">length check: answers none of the five</Slot>
    </>
  );
  if (at === 4) return (
    <>
      <Person>a person reads</Person>
      {["new replies", "serious replies", "now and then others"].map((name, i) => <Slot key={name} ms={200 + i * 150} className="w-full">{name}</Slot>)}
      <Down ms={700} />
      <Slot on ms={800}>and checks the graders</Slot>
    </>
  );
  if (at === 5) return (
    <div className="w-full text-left">
      <p className="t-small mb-[0.3em] text-muted-foreground">say shares of passes: in each pair, before above and after below</p>
      {SHARES.map(([name, before, after], i) => (
        <div key={name} className="grid grid-cols-[7.5em_1fr] items-center gap-[0.6em] py-[0.25em]">
          <p className={cn("t-small", after < before && "font-semibold")}>{name}</p>
          <div className="flex flex-col gap-[0.15em]">
            {[before, after].map((x, k) => <span key={k} aria-label={`${k ? "after" : "before"}: ${Math.round(100 * x)}%`} className={cn("sc-bar block h-[0.55em] rounded-[2px]", k ? "bg-foreground" : "bg-foreground/35")} style={{ width: `${100 * x}%`, ...wait(i * 120 + k * 300) }} />)}
          </div>
        </div>
      ))}
    </div>
  );
  return (
    <div className="w-full">
      <p className="t-small mb-[0.3em] text-muted-foreground">say six replies, a yes or no for each question</p>
      <div className="mx-auto flex w-fit flex-col gap-[0.3em]">
        {RESULTS.map((row, i) => {
          const all = row.every(Boolean);
          return (
            <div key={i} {...now(all && !i)} className={cn("sc-in flex items-center gap-[0.6em] rounded border-[1.5px] border-transparent px-[0.5em] py-[0.1em]", all && "!border-foreground bg-accent")} style={wait(i * 120)}>
              {row.map((ok, k) => (ok ? <Tick key={k} /> : <Cross key={k} />))}
              <span className="t-small w-[5em] text-left font-semibold">{all ? "counted" : null}</span>
            </div>
          );
        })}
      </div>
      <p className="pt-[0.4em] font-semibold">pass all: {ALL_PASS} of {RESULTS.length}</p>
    </div>
  );
}

export function ChecksWhole({ at }: { at: number }) {
  return (
    <div className="mx-auto flex w-full max-w-[52em] flex-col items-center gap-[0.8em] text-center min-[900px]:text-[1.1em] min-[1200px]:text-[1.2em]">
      <ol className="flex w-full flex-wrap items-center justify-center gap-y-[0.3em]">
        {STAGES.map((name, i) => (
          <li key={name} className="flex items-center">
            {i ? <ArrowRightIcon aria-hidden="true" className="mx-[0.1em] size-[0.8em] text-muted-foreground" /> : null}
            <span {...now(LIT[at] === i)} className={cn("t-small block rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.45em] py-[0.1em] whitespace-nowrap", LIT[at] === i && "border-[2.5px] border-foreground bg-accent font-semibold")}>{name}</span>
          </li>
        ))}
      </ol>
      <div key={at} className="flex w-full max-w-[34em] flex-col items-center gap-[0.4em]"><WholeCard at={at} /></div>
    </div>
  );
}
