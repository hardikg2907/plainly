import { ArrowDownIcon, ArrowRightIcon, ArrowUpIcon, DatabaseIcon, FileTextIcon, UserIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Closing } from "./agent-parts";
import { Flow, Page } from "./agentic-parts";
import { Small } from "./json-parts";
import { Message, ModelReply, Unread } from "./reply-parts";
import { now, range, wait } from "./shapes";
import { Arrow, Chat, NoAnswer, SignIcon, Stay } from "./tool-parts";
import answers from "../../data/workflow.json";
import { End } from "./parts";
import { ALONE, CACHED, COUNT, GROUP, HAND, LATER, PICKS, QUESTIONS, ROUTERS, STUDY, TEAM, TOGETHER } from "./workflow.data";
import { Back, Check, Code, LIT, Link, Map, type MapProps, marks, OFF, rights, Row, TIGHT } from "./workflow-parts";

const { late, lateSteps, chairs, two, both, parcel, misread } = PICKS;
const n = (x: number) => x.toLocaleString("en-US");
const DASHED = "border-[1.5px] border-dashed border-foreground";
const Down = ({ className }: { className?: string }) => <ArrowDownIcon aria-hidden="true" strokeWidth={2.2} className={cn("mx-auto size-[1.1em]", className)} />;
const Box = ({ children, on, className, ms }: { children: ReactNode; on?: boolean; className?: string; ms?: number }) => <div {...now(!!on)} className={cn("t-small rounded-md border bg-card px-[0.6em] py-[0.25em] text-center", on && LIT, ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</div>;

/* ---------- the shapes ---------- */
const PARCEL = answers.parcelPage;
const LIST = [["yes or no", "asks: “Is there a second wish?”"], ["list first", "lists all wishes first"]] as const;
/** The four shapes, far away. */
const Shape = ({ name, children }: { name: string; children: ReactNode }) => <div className="grid place-items-center gap-[0.2em] rounded-lg border bg-card px-[0.4em] py-[0.4em]"><svg viewBox="0 0 120 60" aria-hidden="true" className="h-[4.4em] w-full" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{children}</svg><p className="t-small font-semibold">{name}</p></div>;
const at4 = (x: number, y: number, w = 20) => <rect key={`${x}-${y}`} x={x} y={y - 7} width={w} height="14" rx="3" />;
const tip = (x: number, y: number) => <path key={`t${x}-${y}`} d={`M${x - 4} ${y - 3.5}l4 3.5-4 3.5`} />;
export function WorkflowShapes({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="24em">
      <Message>{parcel.message}</Message>
      <Flow parts={[{ text: "the model reads: a question", on: true }, { text: "your code finds the page" }, { text: "the model answers", on: true }]} />
      <Page page={PARCEL} only={["The largest parcel we ship"]} marks={[{ find: "30 kg", tone: "here" }]} />
      <ModelReply label="the answer" text={parcel.answer} marks={[{ find: "30 kg", tone: "ok" }]} />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="24em">
      <Message>{misread.message}</Message>
      <Flow parts={["the model reads: a new address", "your code asks the rule", "your code answers"].map((t, i) => ({ text: <span className="inline-flex items-center gap-[0.2em]"><span>{t}</span><SignIcon sign="bad" /></span>, on: !i }))} />
      <Closing text={`${misread.answer.split(". ")[0]}. ...`} />
      <p className="self-start font-semibold">{QUESTIONS.all} plain questions, right:</p>
      <Row name="the workflow" count={`${QUESTIONS.steps} of ${QUESTIONS.all}`} cols={QUESTIONS.all!} list={rights(QUESTIONS.steps!, QUESTIONS.all!)} on />
      <Row name="the agent with the rule in code" count={`${QUESTIONS.agent} of ${QUESTIONS.all}`} cols={QUESTIONS.all!} list={rights(QUESTIONS.agent!, QUESTIONS.all!)} />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="24em">
      <Map way="both" two={[<Message key="b">{chairs.message}</Message>, <Message key="r">{two.message}</Message>]} router={{ state: "on", text: "one planned wish, or something else?" }} steps={{ text: "one refund" }} agent={{ text: "two wishes" }} room="3em" />
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="24em" className="!gap-[0.5em]">
      {LIST.map(([k, what], i) => (
        <div key={k} className="grid w-full gap-[0.4em] rounded-lg border bg-card px-[0.7em] pt-[0.35em] pb-[0.55em] text-left">
          <p className="t-small"><b className="font-semibold">router {i + 1}</b> {what}</p>
          <Row name="second wishes lost" count={`${COUNT.twoWishes - ROUTERS[k].found} of ${COUNT.twoWishes}`} cols={COUNT.twoWishes} list={marks(COUNT.twoWishes - ROUTERS[k].found, COUNT.twoWishes)} on={!i} />
          <Row name="sent to the agent for nothing" count={`${ROUTERS[k].forNothing} of ${ROUTERS[k].others}`} cols={ROUTERS[k].others / 2} list={marks(ROUTERS[k].forNothing, ROUTERS[k].others)} on={!!i} />
        </div>
      ))}
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="24em">
      <p className="font-semibold">say 40 contracts</p>
      <div className="grid w-full grid-cols-10 gap-[0.35em] rounded-lg border-[1.5px] border-foreground bg-card px-[0.6em] py-[0.5em]">{range(40).map((i) => <span key={i} className="grid place-items-center"><FileTextIcon aria-hidden="true" strokeWidth={1.6} className="size-[1.4em]" /></span>)}</div>
      <Down />
      <Box on className="w-full">40 calls of the model, <b className="font-semibold">all at the same time</b></Box>
      <Down />
      <div className="t-small w-full rounded-lg border bg-card px-[0.8em] py-[0.35em] text-left"><p className="text-muted-foreground">your code joins the 40 dates in one table</p>{["contract 1", "contract 2", "..."].map((t) => <p key={t} className="flex justify-between"><span>{t}</span>{t === "..." ? null : <span>its end date</span>}</p>)}</div>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="24em">
      <Message>say “This is the third time!”</Message>
      <div className="relative grid w-full gap-[0.35em] pr-[6.4em]">
        <Box className="font-semibold">the model writes an answer</Box><Down />
        <Box on className="font-semibold" ms={250}>another call checks it with your rules for the tone</Box>
        <Back side="right" className="right-[5.1em]" />
        <p className="sc-in t-small absolute top-1/2 right-0 w-[4.6em] -translate-y-1/2 text-left leading-snug" style={wait(500)}>say <b className="font-semibold">“too cold”</b><br />at most 2 times</p>
      </div>
      <div className="grid w-full gap-[0.35em] pr-[6.4em]">
        <p className="t-small flex items-center justify-center gap-[0.4em]"><ArrowDownIcon aria-hidden="true" strokeWidth={2.2} className="size-[1.3em]" />good, or after 2 times</p>
        <Box className="font-semibold" ms={700}>it goes to the customer</Box>
      </div>
    </Stay>
  );
  return (
    <Stay tall="24em">
      <div className="relative mt-[0.8em] w-full rounded-xl border-[1.5px] border-foreground px-[0.7em] pt-[1.1em] pb-[0.7em]">
        <b className="absolute -top-[0.75em] left-[0.8em] bg-background px-[0.4em] font-semibold">your code holds the paths</b>
        <div className="grid grid-cols-2 gap-[0.6em]">
          <Shape name="chain">{[at4(8, 30), at4(50, 30), at4(92, 30)]}<path d="M28 30h22M70 30h22" />{tip(50, 30)}{tip(92, 30)}</Shape>
          <Shape name="router">{[at4(8, 30), at4(84, 14), at4(84, 46)]}<path d="M28 30h20M48 30c14 0 12-16 36-16M48 30c14 0 12 16 36 16" />{tip(84, 14)}{tip(84, 46)}</Shape>
          <Shape name="calls side by side">{[at4(50, 12), at4(50, 30), at4(50, 48)]}<path d="M14 30h14M28 12v36M28 12h22M28 30h22M28 48h22M70 12h22M70 30h22M70 48h22M92 12v36M92 30h14" />{tip(50, 12)}{tip(50, 30)}{tip(50, 48)}{tip(106, 30)}</Shape>
          <Shape name="check that sends back">{[at4(14, 38, 26), at4(70, 38, 26)]}<path d="M40 38h30M96 38h16M83 31c0-18-56-18-56 0" />{tip(70, 38)}{tip(112, 38)}<path d="M23.5 27l3.5 4 3.5-4" /></Shape>
        </div>
      </div>
    </Stay>
  );
}

/* ---------- several agents ---------- */
const HEAPS = ["reviews", "repair reports", "emails"];
const Sheet = () => <span className="block w-[3.6em] rounded border bg-card px-[0.4em] py-[0.35em]"><Unread n={2} /></span>;
/** What one agent has read so far, as a frame with its parts. */
const Context = ({ name, parts, on }: { name: string; parts: string[]; on?: boolean }) => (
  <div {...now(!!on)} className={cn("w-full rounded-lg border-[1.5px] bg-card px-[0.4em] pt-[0.2em] pb-[0.4em]", on && LIT)}>
    <p className="t-small font-semibold">{name}</p>
    <div className={cn("mt-[0.15em] grid gap-[0.25em]", on ? "grid-cols-1" : "grid-cols-4")}>{parts.map((p, i) => <span key={i} className={cn("t-small grid place-items-center rounded border bg-card px-[0.2em] leading-tight", !i && "border-foreground font-semibold")}>{p}</span>)}</div>
  </div>
);
const WRONG: { find: string; tone: "bad" }[] = ["4.90 euros", "10.90 euros", "6.00"].map((find) => ({ find, tone: "bad" }));
const FIRST = "What does a customer pay for the delivery of a chair for 180 euros to Norway, and at the border?";
/** Both pictures keep each thing in its place. The line in the middle belongs to the lead. */
const Both = ({ repaired }: { repaired?: boolean }) => (
  <div className="grid w-full gap-[0.5em]">
    <Message>say “I move on Friday, to 9 Mill Street, Oslo.”</Message>
    <div className="w-full">
      <Box on={repaired} className="mx-auto grid min-h-[3.3em] w-[14em] max-w-full place-items-center content-center"><b className="font-semibold">the lead</b>{repaired ? <p>decides alone</p> : null}</Box>
      <div className="grid grid-cols-[minmax(0,1fr)_1.4em_minmax(0,1fr)]">
        <span className={cn("relative col-start-2 row-span-3 row-start-1", !repaired && "invisible")}><Link on ms={500} className="h-full max-[899px]:h-full" /></span>
        {([["subagent 1", "change_address(...)", "reads when Ana moves", "col-start-1"], ["subagent 2", "cancel_order(...)", "reads when the desk comes", "col-start-3"]] as const).map(([name, call, reads, col], i) => (
          <Fragment key={name}>
            <span className={cn("t-small row-start-1 flex h-[1.9em] items-center justify-center gap-[0.3em]", col)}>{repaired ? <ArrowUpIcon aria-hidden="true" strokeWidth={2.4} className="size-[1.1em]" /> : <ArrowDownIcon aria-hidden="true" strokeWidth={2.4} className="size-[1.1em]" />}{repaired ? "a short text" : "a task"}</span>
            <Box className={cn("row-start-2 min-h-[4.6em] !px-[0.2em]", col)}><b className="font-semibold">{name}</b><p>{repaired ? reads : <Code>{call}</Code>}</p></Box>
            <span className={cn("row-start-3 h-[1.9em]", col)}>{repaired ? (i ? <span className="t-small sc-in grid h-full place-items-center leading-tight" style={wait(500)}>the lead makes one call</span> : null) : <Link on ms={300 + i * 300} className="h-full max-[899px]:h-full" />}</span>
          </Fragment>
        ))}
      </div>
      <Box on className="w-full"><b className="flex items-center justify-center gap-[0.35em] font-semibold"><DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em]" />Database: Ana’s desk</b><p className="flex items-center justify-center gap-[0.35em]"><SignIcon sign={repaired ? "ok" : "bad"} />{repaired ? "one change" : "a new address, and cancelled"}</p></Box>
    </div>
  </div>
);
export function WorkflowTeam({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="22em">
      <Message>Why did so many desks come back in May?</Message>
      <div className="grid w-full grid-cols-3 gap-[0.6em]">
        {HEAPS.map((h, i) => <div key={h} className="sc-in grid place-items-center gap-[0.15em] rounded-lg border bg-panel px-[0.3em] py-[0.4em]" style={wait(i * 200)}><p className="t-small font-semibold">{h}</p><Sheet /><Down /><Sheet /><Down /><span className={cn("grid h-[2em] w-[3.6em] place-items-center rounded font-semibold", DASHED)}>?</span></div>)}
      </div>
      <Small>Inside a heap, the last text decides what to read next. No heap needs another heap.</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="22em">
      <Context name="the lead" parts={["the question", "short text", "short text", "short text"]} />
      <div className="grid w-full grid-cols-3 gap-[0.5em]">
        {["review", "report", "email"].map((text, i) => (
          <div key={text} className="grid content-start gap-[0.35em]">
            <div className="t-small grid place-items-center leading-snug"><span className="flex items-center gap-[0.2em]"><ArrowDownIcon aria-hidden="true" strokeWidth={2.4} className="size-[1.1em]" />a task</span><span className="sc-in flex items-center gap-[0.2em] font-semibold" style={wait(700 + i * 150)}><ArrowUpIcon aria-hidden="true" strokeWidth={2.4} className="size-[1.1em]" />a short text</span></div>
            <Context on name="subagent" parts={["its task", text, text, text]} />
          </div>
        ))}
      </div>
      <Small>Each frame is one context.</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="22em" className={TIGHT}>
      <Box className="w-full !py-[0.15em] text-left">the task: “{FIRST}”</Box>
      <Page page={answers.teamPages[0]!} only={["Standard shipping"]} />
      <Page page={answers.teamPages[1]!} only={["Customs"]} />
      <ModelReply label="the short text of the subagent" text={TEAM.first} marks={WRONG} />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="22em">
      <div className="relative grid w-full gap-[0.45em] pl-[1.7em]">
        <ModelReply className="!w-full" label="the subagent wrote" text={TEAM.first} marks={WRONG} />
        <Down />
        <p className="font-semibold">your code: does each number stand on a page?</p>
        <div className="grid w-full grid-cols-2 gap-[0.6em]">
          <Box on className="grid content-start gap-[0.2em]"><b className="text-[1.3em] font-semibold">10.90</b><span>on no page</span><span className="font-semibold">back to the subagent</span></Box>
          <Box className="grid content-start gap-[0.2em]"><b className="text-[1.3em] font-semibold">4.90</b><span>on a page, for orders below 50 euros</span><span className="flex items-center justify-center gap-[0.3em] font-semibold"><SignIcon sign="bad" />the check lets it pass</span></Box>
        </div>
        <Back side="left" />
      </div>
      <div className="grid w-full place-items-center pl-[1.7em]"><p className="t-small flex items-center gap-[0.4em]"><Link className="!mx-0" />only when each number is on a page</p><Box className="w-[14em] border-dashed border-foreground font-semibold">the lead</Box></div>
    </Stay>
  );
  return (
    <Stay tall="22em">
      <Both repaired={at === 5} />
      {at === 5 ? <p className="t-small w-full rounded-md border-[1.5px] border-dashed border-foreground px-[0.5em] py-[0.1em] text-left"><b className="font-semibold">still open:</b> an instruction from an email can come along in a short text</p> : null}
    </Stay>
  );
}

/* ---------- the whole picture ---------- */
/** Without the name line and the frame, so that the map fits under it on a phone. */
const NARROW = "max-[899px]:border-0 max-[899px]:bg-transparent max-[899px]:p-0 max-[899px]:[&>p]:hidden";
export function WorkflowWhole({ at }: { at: number }) {
  const mia = at < 3, last = at === 4;
  const map: MapProps = {
    router: { state: at === 0 ? "on" : "idle", text: last ? "sorts each message" : mia ? at === 2 ? "the only call of the model" : "one wish: a refund" : "two wishes" },
    steps: { state: at === 2 || last ? "on" : "idle", text: last ? <b className="font-semibold">Can I write down the steps?</b> : mia && at > 0 ? at === 2 ? "write the answer" : "D-58341, headphones" : "your code holds the steps" },
    agent: { state: last ? "on" : "idle", text: last ? <b className="font-semibold">what is left</b> : mia ? "the model chooses" : <Code>cancel_order(...)</Code> },
    rule: { state: at === 1 || at === 3 || last ? "on" : "idle", ...(last ? { text: <b className="font-semibold">Can I write down the rule?</b> } : at === 1 || at === 2 ? { text: "day 15 of 14", sign: "bad" } : at === 3 ? { text: "still being packed", sign: "ok" } : { text: "does the shop allow it?" }) },
    base: { text: at === 3 ? "D-67409 is cancelled" : at === 1 || at === 2 ? "no money moves" : undefined },
  };
  const answer = at === 2 ? <><Closing text={lateSteps.answer} /><Small className="self-center min-[900px]:hidden">{OFF}</Small></> : at === 3 ? <ModelReply label="our agent, thinking off, temperature 0" text={both.answer} /> : null;
  // On a phone, the message stands over the map and the answer under it, as it comes last.
  return (
    <div data-stay className="mx-auto grid min-h-[40vh] w-full max-w-[50em] content-start items-start min-[900px]:min-h-[min(17em,48vh)] min-[900px]:text-[1.35em] min-[900px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] min-[900px]:gap-[2em]">
      <div className="grid gap-[0.6em]">
        {last ? <p className="text-left font-semibold max-[899px]:hidden">Ask at each place, before you build:</p> : <Chat name={mia ? "Mia" : "Ana"} className={NARROW}><Message>{(mia ? late : both).message}</Message><div className="flex flex-col max-[899px]:hidden">{answer ?? <NoAnswer />}</div></Chat>}
        {at === 2 ? <Small className="max-[899px]:hidden">{OFF}</Small> : null}
      </div>
      <Map flat {...map} way={last ? "both" : mia ? "steps" : "agent"} to={at === 0 ? "way" : "base"} room="4.4em" />
      {answer ? <div className="mt-[0.15em] flex flex-col min-[900px]:hidden">{answer}</div> : null}
    </div>
  );
}

/* ---------- which shape first ---------- */
const STAIR = ["plain code", "one call", "fixed steps", "one agent", "several agents"];
const Lane = ({ steps, broken }: { steps: string[]; broken?: number }) => <div className="flex w-full items-center gap-[0.2em]">{steps.map((s, i) => <Fragment key={i}>{i ? <ArrowRightIcon aria-hidden="true" className="size-[0.8em] shrink-0" /> : null}<Box className={cn("min-w-0 !px-[0.35em]", broken === i && LIT)}><span className="flex items-center gap-[0.2em]">{s}{broken === i ? <SignIcon sign="bad" /> : null}</span></Box></Fragment>)}</div>;
const Person = () => <span className="grid shrink-0 place-items-center"><UserIcon aria-hidden="true" className="size-[1.7em]" /><span className="t-small">customer</span></span>;
/** The customer and an agent talk, so an arrow goes each way. */
const Talk = () => <span className="min-w-0 flex-1"><Arrow way="left" /><Arrow way="right" ms={400} /></span>;
export function WorkflowWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="20em">
      <div className="flex w-full items-end gap-[0.35em]">{STAIR.map((s, i) => <span key={s} {...now(i === 1)} className={cn("sc-in t-small grid min-w-0 flex-1 content-start place-items-center rounded-t-md border-[1.5px] border-b-0 bg-card px-[0.2em] pt-[0.4em] text-center leading-tight font-semibold", i === 1 ? "border-foreground bg-accent" : "border-border")} style={{ height: `${3.4 + i * 2.4}em`, ...wait(i * 200) }}>{s}</span>)}</div>
      <div className="w-full border-t-[1.5px] border-foreground pt-[0.3em]"><Arrow way="right" /><p className="t-small text-right font-semibold">more calls, and harder to test</p></div>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="20em" className="!gap-[0.8em]">
      <div className="grid w-full gap-[0.35em]"><p className="text-left font-semibold">The workflow: the same path each time</p>{range(3).map((i) => <Lane key={i} steps={["read", "order", "rule", "pay"]} broken={i === 2 ? 0 : undefined} />)}<p className="t-small text-left">third run: the message says 2 chairs, and the model read 1</p></div>
      <div className="grid w-full gap-[0.35em]"><p className="text-left font-semibold">The agent: say three runs</p><Lane steps={["order", "refund"]} /><Lane steps={["all orders", "order", "refund"]} /><Lane steps={["refund", "order"]} broken={0} /></div>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em">
      <div className="flex w-full items-center gap-[0.3em]">
        <End className="grid place-items-center !px-[0.4em]"><DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.4em]" /><span className="t-small">Database</span></End><span className="flex-1"><Arrow way="left" ms={600} /></span>
        <Box on className="!py-[0.8em] max-[899px]:!px-[0.3em]"><b className="font-semibold">your code</b><p>holds the rules</p></Box><span className="flex-1"><Arrow way="left" ms={300} /></span>
        <Box className="!py-[0.8em] max-[899px]:!px-[0.3em]"><b className="font-semibold">the agent</b><p>talks</p></Box><Talk /><Person />
      </div>
      <div className="grid w-full gap-[0.4em] text-left"><Check name="Anthropic, on support" asks="“This is a natural fit for more open-ended agents”" ms={800} /><Check name="The same article" asks="“Actions such as issuing refunds or updating tickets can be handled programmatically”" ms={1000} /></div>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="20em">
      <Check name="the rule in your code" asks="day 32 of 30" says="no refund" sign="bad" />
      <Message>say “I was in hospital.”</Message>
      <Down />
      <Box className="w-full"><b className="font-semibold">the agent</b> proposes a fair exception</Box>
      <Down />
      <div className="flex w-full items-stretch gap-[0.6em]"><Box on className="grid flex-1 place-items-center" ms={400}><span className="flex items-center gap-[0.4em] font-semibold"><UserIcon aria-hidden="true" className="size-[1.4em]" />a person decides</span></Box><Box className="flex-1 text-left"><p className="text-muted-foreground">the order</p><p>delivered 32 days ago</p></Box></div>
    </Stay>
  );
  return (
    <Stay tall="20em">
      {LIST.map(([k, what], i) => { const all = i ? TOGETHER.careful : TOGETHER.cheap; const line = "t-small flex justify-between"; return (
        <div key={k} {...now(!i)} className={cn("grid w-full gap-[0.15em] rounded-lg border-[1.5px] bg-card px-[0.8em] py-[0.35em] text-left", !i && LIT)}>
          <p className="t-small"><b className="font-semibold">router {i + 1}</b> {what}</p>
          <p className={line}><span>right messages</span><b className="font-semibold">{all.right} of {COUNT.messages}</b></p>
          <span aria-hidden="true" className="block h-[0.8em] rounded-[3px] border border-muted-foreground"><span className="sc-bar block h-full rounded-[2px] bg-foreground" style={{ width: `${(100 * all.right) / COUNT.messages}%` }} /></span>
          <p className={line}><span>second wishes lost</span><b className="font-semibold">{COUNT.twoWishes - ROUTERS[k].found} of {COUNT.twoWishes}</b></p>
          <p className={line}><span>messages with two wishes, right</span><b className="font-semibold">{all.twoWishes} of {COUNT.twoWishes}</b></p>
          <p className={line}><span>input tokens for a message</span><b className="font-semibold">{n(all.tokens)}</b></p>
          <span aria-hidden="true" className="block h-[0.8em]"><span className="sc-bar block h-full rounded-[2px] bg-foreground" style={{ width: `${(100 * all.tokens) / TOGETHER.careful.tokens}%` }} /></span>
        </div>); })}
      <Small>Joined from the stored runs. {OFF}</Small>
    </Stay>
  );
}

/* ---------- by hand ---------- */
const { start, page, short, pages, agents, more } = HAND;
type Piece = [size: number, kind: "start" | "pages" | "short" | "new"];
const TONE = { start: "bg-foreground/25", pages: "bg-foreground", short: "[background-image:repeating-linear-gradient(135deg,var(--foreground)_0_1px,transparent_1px_4px)]", new: "bg-card" };
const Tokens = ({ name, calls, total, scale, on, apart }: { name: ReactNode; apart?: boolean; calls: Piece[][]; total: number; scale: number; on?: boolean }) => (
  <div {...now(!!on)} className="w-full text-left">
    <p className="t-small mb-[0.15em] flex justify-between gap-[0.6em]"><span className={cn(on && "font-semibold")}>{name}</span><b className="font-semibold tabular-nums">{n(total)}</b></p>
    <div className={cn("flex h-[1.4em]", apart && "gap-[2px]")}>{calls.map((call, i) => <span key={i} className="sc-in flex border-y-[1.5px] border-l-[1.5px] border-foreground last:border-r-[1.5px]" style={{ width: `${(100 * call.reduce((s, [x]) => s + x, 0)) / scale}%`, ...wait(i * 160) }}>{call.map(([size, kind], j) => <i key={j} className={cn("block h-full", TONE[kind])} style={{ width: `${(100 * size) / call.reduce((s, [x]) => s + x, 0)}%` }} />)}</span>)}</div>
  </div>
);
const Kinds = ({ kinds }: { kinds: (keyof typeof TONE)[] }) => <p className="t-small flex flex-wrap gap-x-[1em] gap-y-[0.1em] self-start">{kinds.map((k) => <span key={k} className="flex items-center gap-[0.35em]"><i aria-hidden="true" className={cn("block size-[1em] border border-foreground", TONE[k])} />{{ start: "start", pages: "pages", short: "short texts", new: "new text" }[k]}</span>)}</p>;
const ONE: Piece[][] = [[[start, "start"]], [[start, "start"], [pages * page, "pages"]]];
const SUB: Piece[][] = [[[start, "start"]], [[start, "start"], [(pages / agents) * page, "pages"]]];
const LEAD: Piece[][] = [[[start, "start"]], [[start, "start"], [agents * short, "short"]]];
const SCALE = 28_000;
const PER_CALL = "Input tokens, on one scale. Each frame is one call.";
const Total = ({ name, value }: { name: string; value: number }) => <p className="t-small flex w-full justify-between border-t-[1.5px] border-foreground pt-[0.1em] font-semibold"><span>{name}</span><span className="tabular-nums">{n(value)}</span></p>;
export function WorkflowHand({ at }: { at: number }) {
  const one = <Tokens name="one agent" calls={ONE} total={ALONE.all} scale={SCALE} on={at === 1} />;
  if (at === 0) return (
    <Stay tall="23em" className="!gap-[0.9em]">
      {([["the start", start, "start"], [`${pages} pages`, pages * page, "pages"], ["one short text", short, "short"]] as [string, number, Piece[1]][]).map(([name, size, kind]) => <Tokens key={name} apart name={name} calls={kind === "pages" ? range(pages).map(() => [[page, "pages"]]) : [[[size, kind]]]} total={size} scale={pages * page} />)}
      <Small>Input tokens, on one scale. Only what the model reads is counted.</Small>
    </Stay>
  );
  if (at <= 3) return (
    <Stay tall="23em" className={at === 3 ? TIGHT : undefined}>
      {one}
      {at >= 2 ? <>{range(agents).map((i) => <Tokens key={i} name={`subagent ${i + 1}`} calls={SUB} total={GROUP.one} scale={SCALE} on={at === 2} />)}<Total name="three subagents" value={GROUP.subs} /></> : null}
      {at === 3 ? <><Tokens name="the lead" calls={LEAD} total={start + GROUP.lead} scale={SCALE} on /><Tokens name="the team in all" calls={[...range(agents).flatMap(() => SUB), ...LEAD]} total={GROUP.all} scale={SCALE} on /></> : null}
      <Kinds kinds={at === 3 ? ["start", "pages", "short"] : ["start", "pages"]} />
      <Small>{at === 1 ? "Input tokens, on a longer scale than before. Each frame is one call." : PER_CALL}</Small>
    </Stay>
  );
  const team = [...range(agents).flatMap(() => SUB), ...LEAD];
  if (at === 4) return (
    <Stay tall="23em" className="!gap-[0.45em]">
      <p className="self-start font-semibold">After the answer</p>
      <Tokens name="one agent" calls={ONE} total={ALONE.all} scale={SCALE} /><Tokens name="the team" calls={team} total={GROUP.all} scale={SCALE} />
      <p className="self-start font-semibold">After one more step with {more} new tokens</p>
      <Tokens name="one agent" calls={[...ONE, [[start, "start"], [pages * page, "pages"], [more, "new"]]]} total={LATER.alone} scale={SCALE} on /><Tokens name="the team" calls={[...team, [[start, "start"], [agents * short, "short"], [more, "new"]]]} total={LATER.group} scale={SCALE} on />
      <Kinds kinds={["start", "pages", "short", "new"]} />
      <p {...now(true)} className={cn("t-small rounded-md px-[0.6em] py-[0.1em] font-semibold", LIT)}>with a prompt cache: the team costs less from about step {CACHED} on</p>
      <Small>{PER_CALL}</Small>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="23em" className="!gap-[0.9em]">
      <Tokens name="one agent, all pages in one reply: 2 calls" calls={ONE} total={ALONE.all} scale={ALONE.slow} on /><Tokens name="the team" calls={team} total={GROUP.all} scale={ALONE.slow} on />
      <Tokens name={`one agent, page by page: ${pages + 1} calls`} calls={range(pages + 1).map((i) => (i ? [[start, "start"], [i * page, "pages"]] : [[start, "start"]]) as Piece[])} total={ALONE.slow} scale={ALONE.slow} />
      <Kinds kinds={["start", "pages", "short"]} />
      <Small>A longer scale than before, up to {n(ALONE.slow)} input tokens. Each frame is one call.</Small>
    </Stay>
  );
  return (
    <Stay tall="23em" className="!gap-[0.9em]">
      {([["one call with six pages", [TEAM.one], false], ["the last call of the lead", [TEAM.lead], false], ["all calls of the team", [...TEAM.subs, TEAM.lead], true]] as [string, number[], boolean][]).map(([name, sizes, on]) => <Tokens key={name} apart name={name} calls={sizes.map((x) => [[x, "pages"]])} total={sizes.reduce((a, b) => a + b, 0)} scale={TEAM.all} on={on} />)}
      <p className="t-small self-end tabular-nums">{TEAM.subs.join(" + ")} + {TEAM.lead} = <b className="font-semibold">{TEAM.all}</b></p>
      <Small>One question. Input tokens, on one scale. {OFF}</Small>
    </Stay>
  );
}

/* ---------- when a team helps ---------- */
const of100 = (x: number) => Math.round(x);
const Pair = ({ name, alone, team, note, line }: { name?: string; alone: number; team: number | null; note?: ReactNode; line?: boolean }) => (
  <div className="w-full text-left">
    {name ? <p className="t-small font-semibold">{name}</p> : null}
    <div className="grid grid-cols-[5.2em_minmax(0,1fr)_2em] items-center gap-x-[0.5em] gap-y-[0.2em]">
      {([["one agent", alone, false], ["the team", team, true]] as const).map(([who, value, dark]) => (
        <Fragment key={who}>
          <span className="t-small">{who}</span>
          <span className={cn("relative block h-[1.1em] rounded-[3px] border border-muted-foreground", value === null && DASHED)}>
            {value === null ? null : <span className={cn("sc-bar block h-full rounded-[2px]", dark ? "bg-foreground" : "bg-foreground/45")} style={{ width: `${value}%` }} />}
            {line && !dark ? <span className="absolute -top-[0.25em] -bottom-[0.25em] left-[45%] border-l-[2px] border-dashed border-foreground" /> : null}
          </span>
          <b className="t-small font-semibold tabular-nums">{value === null ? "?" : of100(value)}</b>
        </Fragment>
      ))}
    </div>
    {note ? <p className="t-small mt-[0.1em]">{note}</p> : null}
  </div>
);
const Parts = ({ list, chain }: { list: string[]; chain?: boolean }) => <div className="flex w-full items-center justify-center gap-[0.4em]">{list.map((p, i) => <Fragment key={p}>{chain && i ? <ArrowRightIcon aria-hidden="true" strokeWidth={2.2} className="size-[1em] shrink-0" /> : null}<Box className="font-semibold">{p}</Box></Fragment>)}</div>;
const Many = () => <div className="grid place-items-center gap-[0.25em]"><End>lead</End><div className="flex gap-[0.6em]">{range(3).map((i) => <span key={i} className="grid place-items-center gap-[0.15em]"><Down /><End>{i + 1}</End></span>)}</div><span className="t-small font-semibold">three subagents</span></div>;
export function WorkflowStudy({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="17em">
      <div className="grid w-full grid-cols-2 items-end gap-[1em]"><div className="grid place-items-center"><End>one agent</End></div><Many /></div>
      <div className="grid w-full grid-cols-2 gap-[1em]">{range(2).map((i) => <span key={i} className="sc-bar block h-[1.4em] rounded-[3px] bg-foreground" />)}</div>
      <p {...now(true)} className="font-semibold">the same budget of reasoning tokens</p>
    </Stay>
  );
  return (
    <Stay tall="17em">
      <p className="self-start font-semibold">{at === 1 ? "Questions about companies" : "Planning in a game"}</p>
      <Pair alone={at === 1 ? STUDY.finance.alone : STUDY.planning.alone} team={at === 1 ? STUDY.finance.team : null} />
      <Small className="self-start">right answers of 100</Small>
      <Parts list={at === 1 ? ["revenue", "cost", "market"] : ["say wood", "planks", "a table"]} chain={at === 2} />
      <p className="t-small font-semibold">{at === 1 ? "no part needs another one" : "each step needs the one before"}</p>
    </Stay>
  );
}
export function WorkflowSplit({ at }: { at: number }) {
  if (at <= 1) return (
    <Stay tall="23em">
      <Pair line={at === 1} name="Questions about companies" alone={STUDY.finance.alone} team={STUDY.finance.team} note="splits into parts, and one agent is weak" />
      <Pair line={at === 1} name="Planning in a game" alone={STUDY.planning.alone} team={STUDY.planning.team} note="each step needs the one before, and one agent is better" />
      {at ? <Pair line name="Repairs of programs" alone={STUDY.repairs.alone} team={STUDY.repairs.team} note="splits into parts, and one agent is good already" /> : null}
      <Small>Right answers of 100, on one scale.{at ? " Dashed: 45 for one agent." : ""}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="23em">
      <div className="t-small grid w-full grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] gap-x-[0.5em] gap-y-[0.4em] text-left">
        <span /><b className="font-semibold">the desks of May</b><b className="font-semibold">planning in a game</b>
        {([["Can the parts be done apart?", "yes, each heap", "no"], ["Too much for one context, too slow, or other tools?", "yes, too much", "no need to ask"], ["How good is one agent already?", "test it first", "no need to ask"]] as const).map(([q, a, b], i) => <Fragment key={q}><span className={cn("self-center", !i && "font-semibold")}>{q}</span><Box on={!i} className="grid place-items-center">{a}</Box><Box on={!i} className="grid place-items-center">{b}</Box></Fragment>)}
        <span className="self-center font-semibold">So:</span><Box className="font-semibold">try a team, if one agent is not good enough</Box><Box className="grid place-items-center font-semibold">no team</Box>
      </div>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="23em">
      <div className="grid w-full gap-[0.25em] text-left"><p className="t-small">tokens of one agent for a job</p><span className="block h-[1.6em] w-[10%] bg-foreground/45" /><p className="t-small mt-[0.6em] font-semibold">tokens of a team for the same job: 3 to 10 times</p>
        <span className="flex h-[1.6em]"><span className="sc-bar block h-full w-[30%] bg-foreground" /><span className={cn("sc-fade block h-full w-[70%] border-l-0", DASHED)} style={wait(400)} /></span>
        <span className="t-small relative block h-[1.5em]"><span className="absolute left-[30%] -translate-x-1/2">3</span><span className="absolute right-0">10</span></span></div>
      <Box on className="w-full font-semibold">First try a better prompt for one agent</Box>
    </Stay>
  );
  return (
    <Stay tall="23em">
      {([["Subagent: the lead keeps the chat", "subagent", "the lead", false], ["Handoff: the chat moves", "repair agent", "shop agent", true]] as const).map(([name, other, own, moves]) => (
        <div key={name} {...now(moves)} className={cn("w-full rounded-lg border-[1.5px] bg-card px-[0.7em] py-[0.5em] text-left", moves && LIT)}>
          <p className="t-small mb-[0.4em] font-semibold">{name}</p>
          <div className="flex items-center gap-[0.3em]">
            <End on={moves}>{other}</End>
            <span className="t-small min-w-0 flex-1 text-center">{moves ? <>the chat<Arrow way="left" /></> : <><Arrow way="left" ms={200} /><Arrow way="right" ms={400} />a text</>}</span>
            <End className={cn(moves && "border-dashed font-normal text-muted-foreground")}>{own}</End>
            {moves ? <span className="min-w-0 flex-1 border-t-[1.5px] border-dashed border-muted-foreground" /> : <Talk />}
            <Person />
          </div>
          {moves ? <div className="mt-[0.5em] mr-[1.6em] ml-[2.6em]">
            <span aria-hidden="true" className="sc-fade relative block h-[0.9em] border-x-[2px] border-b-[2px] border-foreground" style={wait(700)}>{["-left-[0.4em]", "-right-[0.4em]"].map((side) => <i key={side} className={cn("absolute -top-[0.4em] h-[0.5em] w-[0.7em] bg-foreground [clip-path:polygon(50%_0,100%_100%,0_100%)]", side)} />)}</span>
            <p className="t-small text-center font-semibold">from now on, the customer talks to the repair agent</p>
          </div> : null}
        </div>
      ))}
    </Stay>
  );
}
const SHAPES = ["a chain", "a router", "calls side by side", "a check that sends back"];
export function WorkflowFrame({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="17em">
      <div className="grid w-full grid-cols-2 items-start gap-[0.8em] text-left">
        {([["your own code", SHAPES, []], ["a framework, say LangGraph", SHAPES, ["saved state", "goes on after a crash", "waits for a person"]]] as const).map(([name, has, extra]) => (
          <div key={name} className="grid gap-[0.3em] rounded-lg border bg-card px-[0.6em] py-[0.5em]"><p className="font-semibold">{name}</p>{has.map((x) => <p key={x} className="t-small">{x}</p>)}{extra.map((x, i) => <Box key={x} on={i === 1} ms={300 + i * 200} className="text-left font-semibold">{x}</Box>)}</div>
        ))}
      </div>
    </Stay>
  );
  return (
    <Stay tall="17em">
      <div className="flex w-full items-center gap-[0.3em]">
        <End>Your code</End><span className="min-w-0 flex-1"><Arrow way="right" /></span>
        <Box className="border-[1.5px] !border-foreground"><b className="font-semibold">the framework</b><p className={cn("mt-[0.2em] rounded px-[0.4em]", DASHED)}>the prompt: ?</p></Box><span className="min-w-0 flex-1"><Arrow way="right" ms={300} /></span>
        <End>Model</End>
      </div>
      <Down />
      <div {...now(true)} className={cn("grid w-full gap-[0.35em] rounded-lg px-[0.7em] py-[0.5em] text-left", LIT)}><p className="font-semibold">the messages that it sends</p>{["system prompt: ...", "tools: ...", "messages: ..."].map((t, i) => <Box key={t} ms={i * 200} className="text-left"><Code>{t}</Code></Box>)}</div>
    </Stay>
  );
}
