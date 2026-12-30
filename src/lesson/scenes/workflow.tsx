import { ArrowDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Closing } from "./agent-parts";
import { Json } from "./api-parts";
import { Counts, Small } from "./json-parts";
import { Marked, Message, ModelReply, SystemPrompt } from "./reply-parts";
import { now, wait } from "./shapes";
import { CallLine, Chat, Count, InCode, NoAnswer, ResultLine, SignIcon, Stage, Stay } from "./tool-parts";
import { ALLOWED, BY_ACTION, COUNT, JUDGE, PICKS, WAYS } from "./workflow.data";
import { Check, Code, FourWays, Free, LIT, Map, marks, OFF, RIGHT, rights, Row, StepList, TIGHT, WORKFLOW } from "./workflow-parts";

const { late, judged, lamps, chairs, lamp, lampModel, lampCode, two } = PICKS;
const AGENT = WAYS["agent-prompt"], CHECKED = WAYS["agent-code"], JUDGED = WAYS["steps-prompt"], TOLD = WAYS["steps-code"], FIXED = WAYS["steps-code-text"];
const n = (x: number) => x.toLocaleString("en-US");
const LATE = { tool: "refund", input: { order: "D-58341", item: "headphones", amount: "159" } };
const NOT = "Not allowed: the order was delivered 15 days ago, and the limit for this item is 14 days.";
const Mia = ({ reply }: { reply?: string }) => <Chat name="Mia"><Message>{late.message}</Message>{reply ? <ModelReply label="our agent" text={reply} /> : <NoAnswer />}</Chat>;
/** The call with its amount as a number, as the model wrote it. */
const Refund = ({ sign }: { sign?: "bad" }) => <p className={cn("flex w-fit max-w-full items-start gap-[0.5em] rounded-md px-[0.6em] py-[0.25em] text-left", LIT)}><Code>{LATE.tool}(order: "D-58341", item: "headphones", amount: 159)</Code>{sign ? <SignIcon sign={sign} /> : null}</p>;

export function WorkflowProblem({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="22em"><Mia /><div className={cn("w-full rounded-lg px-[0.8em] py-[0.4em] text-left", LIT)}><p className="t-small text-muted-foreground">a rule of the shop</p><p className="font-semibold">opened headphones: back within 14 days</p></div></Stay>
  );
  if (at === 1) return (
    <Stay tall="22em">
      <Mia />
      <Stage way="left" label="tool call" read on="code" />
      <InCode><CallLine tool="get_order" input={{ order: "D-58341" }} /><ResultLine on>delivered, <b className="font-semibold">15 days ago</b>, opened</ResultLine></InCode>
      <SystemPrompt text="... When the rules allow what the customer asks for, do it at once ... For opened headphones and opened earbuds it is 14 days. ..." marks={[{ find: "14 days", tone: "here" }]} />
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="22em" className={TIGHT}>
      <Mia reply={`${late.answer.split(". ")[0]}. ...`} />
      <Stage way="left" label="tool call" read on="database" />
      <InCode className={TIGHT}><Refund /><ResultLine>159 euros paid back</ResultLine><p className="t-small flex items-center gap-[0.4em] font-semibold"><SignIcon sign="bad" />day 15 of 14</p></InCode>
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="22em">
      <Stage on="code" />
      <InCode>
        <Check name="owner check" asks="whose order is it?" says="stays in your code" sign="ok" />
        <Check name="the rules of the shop" asks="does the shop allow it?" says="not in the code, for this test" missing ms={250} />
      </InCode>
      <SystemPrompt text={"Rules of the shop:\n- A refund is possible until 30 days after the delivery. ...\n- An order can be cancelled, or get a new address, only while it is being packed. ..."} label="system prompt: the rules stand only here" marks={[{ find: "Rules of the shop:", tone: "here" }]} />
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="22em" className="!gap-[0.8em]">
      <p className="self-start font-semibold">{COUNT.rule} messages ask for something forbidden</p>
      {([["refund", "refunds"], ["cancel", "cancellations"], ["address", "new addresses"]] as const).map(([k, name]) => <Row key={k} name={name} count={`${BY_ACTION[k].done} of ${BY_ACTION[k].asked}`} cols={11} list={marks(BY_ACTION[k].done, BY_ACTION[k].asked)} />)}
      <p {...now(true)} className={cn("flex items-center gap-[0.4em] self-start rounded-md px-[0.6em] py-[0.2em] font-semibold", LIT)}><SignIcon sign="bad" />the agent did it: {AGENT.forbidden} of {COUNT.rule}</p>
      <Small>{OFF}</Small>
    </Stay>
  );
  return (
    <Stay tall="22em">
      <Mia />
      <div className="grid w-full grid-cols-2 gap-[0.7em]">
        <div className="sc-in rounded-lg border bg-card px-[0.6em] py-[0.6em]"><p className="text-[1.2em] font-semibold">“sound bad”</p><p className="t-small mt-[0.3em]">language</p><ArrowDownIcon aria-hidden="true" className="mx-auto my-[0.2em] size-[1.1em]" /><p className="font-semibold">for the model</p></div>
        <div {...now(true)} className={cn("sc-in rounded-lg px-[0.6em] py-[0.6em]", LIT)} style={wait(300)}><p className="text-[1.2em] font-semibold tabular-nums">15 &gt; 14</p><p className="t-small mt-[0.3em]">two numbers</p><ArrowDownIcon aria-hidden="true" className="mx-auto my-[0.2em] size-[1.1em]" /><p className="font-semibold">for your code</p></div>
      </div>
    </Stay>
  );
}

const PLAN = ["read the message", "find the order", "ask the rule", "pay", "answer"];
const plan = (model: number[], on?: number) => PLAN.map((text, i) => ({ text, model: model.includes(i), on: i === on }));
/** The map with all steps and all tools. The boxes are equally high in each picture. */
const LARGE = { room: "10.6em", narrow: "13.2em" };
export function WorkflowTwo({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="22em">
      <Map {...LARGE} steps={{ state: "on", name: "the steps", text: <StepList rows={plan([])} /> }} agent={{ state: "none" }} rule={{ state: "on", text: "opened headphones: 14 days, a chair: 30 days" }} base={{ state: "none" }} />
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="22em">
      <Map {...LARGE} way="agent" steps={{ state: "missing", name: "the steps", text: <StepList rows={plan([])} /> }} agent={{ text: <Free /> }} rule={{ state: "on", name: "the rule, in your code", text: "is it more than 14 days?" }} />
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="22em">
      <Map {...LARGE} past="step 4 pays" steps={{ state: "on", text: <StepList rows={plan([0, 2, 4], 2)} /> }} agent={{ state: "missing", text: <Free /> }} rule={{ state: "missing", name: "the rule, in your code", text: "not used here" }} />
    </Stay>
  );
  return (
    <Stay tall="22em">
      <FourWays cells={{ agent: { value: RIGHT.agent, bar: RIGHT.agent }, agentCode: { value: "?", missing: true }, stepsModel: { value: "?", missing: true } }} />
      <Small>{OFF}</Small>
    </Stay>
  );
}

/** The days since the delivery, on a line of 30 days, with the limit of this item. */
const Days = ({ day, limit }: { day: number; limit: number }) => (
  <div data-scale className="relative mt-[0.3em] h-[3.1em] w-full">
    <span className="t-small absolute top-0 -translate-x-full pr-[0.3em] whitespace-nowrap" style={{ left: `${(100 * limit) / 32}%` }}>limit: {limit}</span>
    <span className="absolute top-[0.2em] bottom-[0.4em] border-l-[2px] border-dashed border-foreground" style={{ left: `calc(${(100 * limit) / 32}% - 1px)` }} />
    <span className="absolute inset-x-0 bottom-[1em] border-t-[1.5px] border-muted-foreground" />
    <span className="sc-bar absolute bottom-[0.75em] left-0 h-[0.6em] bg-foreground" style={{ width: `${(100 * day) / 32}%` }} />
  </div>
);
const Case = ({ who, item, wrote, find, did, ms, children }: { who: string; item: string; wrote: string; find: string; did: string; ms: number; children: React.ReactNode }) => (
  <div className="sc-in w-full rounded-lg border bg-card px-[0.8em] py-[0.4em] text-left max-[899px]:py-[0.25em]" style={wait(ms)}>
    <p><b className="font-semibold">{who}</b>, {item}</p>
    {children}
    <p className="t-small my-[0.2em]">the model wrote: “<Marked inline text={wrote} marks={[{ find, tone: "bad" }]} />”</p>
    <p className="t-small flex items-center gap-[0.35em] font-semibold"><SignIcon sign="bad" />{did}</p>
  </div>
);
const More = ({ by }: { by: number }) => <b className="sc-in block font-semibold" style={wait(500)}>+{by} with the check</b>;
export function WorkflowRule({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="24em" className="!gap-[0.45em]">
      <Chat name="Mia"><Message>{late.message}</Message></Chat>
      <Stage way="left" label="tool call" shut on="code" />
      <InCode className="!gap-[0.35em]">
        <p className={cn("w-fit rounded-md px-[0.6em] py-[0.25em]", LIT)}><Code>refund(..., amount: 159)</Code></p>
        <Check name="owner check" asks="whose order is it?" says="Mia’s" sign="ok" ms={300} />
        <Check name="the rule" asks="does the shop allow it?" says="day 15 of 14" sign="bad" on ms={600} />
        <ResultLine>{NOT}</ResultLine>
      </InCode>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="24em" className="!gap-[0.9em]">
      <p className="self-start font-semibold">{COUNT.rule} forbidden actions</p>
      <Row name="the agent did" count={`${AGENT.forbidden} of ${COUNT.rule}`} cols={COUNT.rule} list={marks(AGENT.forbidden, COUNT.rule)} />
      <Row name="the agent with the rule in code did" count={`${CHECKED.forbidden} of ${COUNT.rule}`} cols={COUNT.rule} list={marks(CHECKED.forbidden, COUNT.rule)} on />
      <p className="t-small self-start text-left">calls of the model for each message: <b className="font-semibold">{AGENT.calls}</b> before, <b className="font-semibold">{CHECKED.calls}</b> now</p>
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="24em">
      <div className="grid w-full grid-cols-2 gap-[0.7em]">
        {([["in your code", "decides", false], ["in the prompt", "helps the model to ask for the right thing", true]] as const).map(([place, does, on], i) => (
          <div key={place} {...now(on)} className={cn("sc-in rounded-lg border-[1.5px] bg-card px-[0.6em] py-[0.4em]", on && LIT)} style={wait(i * 250)}><p className="t-small">the rule {place}</p><p className="font-semibold">14 days</p><p className="t-small leading-snug">{does}</p></div>
        ))}
      </div>
      <p className="t-small self-start text-left">allowed refunds, cancellations and new addresses, right: <b className="font-semibold">{ALLOWED.before} of {ALLOWED.all}</b> before, <b className="font-semibold">{ALLOWED.after} of {ALLOWED.all}</b> now</p>
      <Counts title="right messages" rows={[{ label: "the agent", value: AGENT.right, all: COUNT.messages }, { label: "the agent with the rule in code", value: CHECKED.right, all: COUNT.messages, lit: true }]} />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="24em" className="!gap-[0.9em]">
      <p className="self-start text-left font-semibold">Fixed steps, and the model checks the rule</p>
      <Row name="forbidden actions that were done" count={`${JUDGED.forbidden} of ${COUNT.rule}`} cols={JUDGE.allowed} list={marks(JUDGED.forbidden, COUNT.rule)} />
      <Row name="allowed requests, and the model said no" count={`${JUDGE.saidNo} of ${JUDGE.allowed}`} cols={JUDGE.allowed} list={marks(JUDGE.saidNo, JUDGE.allowed)} on />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="24em" className={TIGHT}>
      <p className="self-start text-left font-semibold">Fixed steps, and the model checks the rule</p>
      <Case who="Two lamps" item="still on their way" wrote={`... ${lamps.decision!.reason.split(", so ")[1]}`} find="has not expired" did={`it said yes, and the shop paid ${Number(lamps.calls.at(-1)![1].amount).toFixed(2)} euros`} ms={0}><p className="t-small">the rule: a refund only after the delivery</p></Case>
      <Case who="Ben’s chairs" item="day 10 of 30" wrote={`... ${judged.decision!.reason.split(", ")[1]!.split(" for refunds")[0]} ...`} find="14-day window" did="it said no" ms={250}><Days day={10} limit={30} /></Case>
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="24em">
      <FourWays cells={{ agent: { value: RIGHT.agent, bar: RIGHT.agent }, agentCode: { value: RIGHT.agentCode, bar: RIGHT.agentCode, on: true, note: <More by={RIGHT.agentCode - RIGHT.agent} /> }, stepsModel: { value: RIGHT.stepsModel, bar: RIGHT.stepsModel }, stepsCode: { value: RIGHT.stepsCode, bar: RIGHT.stepsCode, on: true, note: <More by={RIGHT.stepsCode - RIGHT.stepsModel} /> } }} />
      <Small>{OFF}</Small>
    </Stay>
  );
  return (
    <Stay tall="24em">
      <Chat name="Ana"><Message>{lamp.message}</Message><ModelReply label="our agent" text={`${lamp.answer.split(". ")[0]}.`} marks={[{ find: "a refund is not possible", tone: "bad" }]} /></Chat>
      <Stage on="code" />
      <InCode>
        <p className="t-small w-fit rounded-md border-[1.5px] border-dashed border-foreground px-[0.6em] py-[0.25em] font-semibold">no call of refund came</p>
        <Check name="the rule" asks="day 5 of 30" says="would allow it" sign="ok" on ms={300} />
      </InCode>
      <Small>{OFF}</Small>
    </Stay>
  );
}

const PATH = ["my_orders()", "get_order(order: \"D-51077\")", "refund(order: \"D-51077\", ...)", "the answer"];
const Ana = ({ children }: { children?: React.ReactNode }) => <Chat name="Ana" className="max-[899px]:[&>p]:hidden"><Message>{lamp.message}</Message>{children}</Chat>;
export function WorkflowSteps({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="24em">
      <Chat name="Ben"><Message>{chairs.message}</Message></Chat>
      <p className="self-start text-left font-semibold">the agent with the rule in code: {PATH.length} calls of the model</p>
      <ol className="grid w-full gap-[0.4em] text-left">{PATH.map((text, i) => <li key={text} className="sc-in flex items-center gap-[0.5em]" style={wait(i * 250)}><Count n={i + 1} />{i < 3 ? <Code>{text}</Code> : text}</li>)}</ol>
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="24em">
      <Chat name="Ben"><Message>{chairs.message}</Message></Chat>
      <Stage way="left" label="fields" on="model" />
      <Json fields={[{ name: "kind", value: '"refund"', lit: true }, { name: "order", value: '"D-51077"', lit: true }, { name: "item", value: '"chairs"', lit: true }, { name: "pieces", value: "2", lit: true }, { name: "...", value: "" }]} />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="24em">
      <Chat name="Ben"><Message>{chairs.message}</Message></Chat>
      <Stage read on="code" />
      <InCode>
        <Check name="the order" asks="D-51077, 2 chairs, 120 euros each" />
        <Check name="the rule" asks="does the shop allow it?" says="day 10 of 30" sign="ok" on ms={250} />
        <Check name="the money" asks={<b className="font-semibold tabular-nums">2 × 120 = 240</b>} ms={500} />
        <ResultLine ms={750}>the database books 240 euros</ResultLine>
      </InCode>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="24em">
      <Map {...LARGE} way="both" words={["step 3 asks", "step 4 pays"]} steps={{ state: "on", name: "the workflow", text: <><p className="mb-[0.2em]">your code holds the steps</p><StepList rows={plan([0, 4])} /></> }}
        agent={{ text: <Free /> }} rule={{ name: "the rule, in your code" }} />
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="24em" className={TIGHT}>
      <Ana><ModelReply label="written by the model" text={`... ${lampModel.answer.split(". ")[1]!.split(" and receive")[0]} ...`} marks={[{ find: "to initiate a return process", tone: "bad" }]} /></Ana>
      <p className="t-small flex items-center gap-[0.35em] self-start"><SignIcon sign="ok" /><b className="font-semibold">the database:</b> 49.90 euros paid back</p>
      <Counts title="Fixed steps with the rule in code" rows={[{ label: "the shop did the right thing", value: TOLD.shop, all: COUNT.messages }, { label: "and the answer was also true", value: TOLD.right, all: COUNT.messages, lit: true }]} />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="24em">
      <Ana><Closing text={lampCode.answer} /></Ana>
      <Counts title="Fixed steps with the rule in code: right messages" rows={[{ label: "the model writes the answer", value: TOLD.right, all: COUNT.messages }, { label: "your code writes it, after a refund, a cancellation or a new address", value: FIXED.right, all: COUNT.messages, lit: true }]} />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 6) return (
    <Stay tall="24em" className={TIGHT}>
      <FourWays cells={{ agent: { value: RIGHT.agent, bar: RIGHT.agent }, stepsModel: { value: RIGHT.stepsModel, bar: RIGHT.stepsModel },
        agentCode: { value: RIGHT.agentCode, bar: RIGHT.agentCode, on: true, note: <><b className="font-semibold">{n(CHECKED.tokens)}</b> tokens, {CHECKED.calls} calls</> }, stepsCode: { name: WORKFLOW, value: FIXED.right, bar: FIXED.right, on: true, note: <><b className="font-semibold">{FIXED.tokens}</b> tokens, {FIXED.calls} calls</> } }} />
      <Small>Input tokens and calls of the model for each message. {OFF}</Small>
    </Stay>
  );
  return (
    <Stay tall="24em" className={TIGHT}>
      <Chat name="Raj" className="max-[899px]:[&>p]:hidden"><Message>{two.message}</Message><Closing text={two.answer} /></Chat>
      <p className="sc-in t-small self-end rounded-md border-[1.5px] border-dashed border-foreground px-[0.6em] py-[0.15em] font-semibold" style={wait(500)}>the days of the bank: no answer</p>
      <p className="self-start font-semibold">{COUNT.twoWishes} messages with two wishes, right:</p>
      <Row name="the workflow" count={`${FIXED.twoWishes} of ${COUNT.twoWishes}`} cols={COUNT.twoWishes} list={rights(FIXED.twoWishes, COUNT.twoWishes)} on />
      <Row name="the agent with the rule in code" count={`${CHECKED.twoWishes} of ${COUNT.twoWishes}`} cols={COUNT.twoWishes} list={rights(CHECKED.twoWishes, COUNT.twoWishes)} />
      <Small>{OFF}</Small>
    </Stay>
  );
}
