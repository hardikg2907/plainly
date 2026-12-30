import { CheckIcon, KeyRoundIcon, UserIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { whole } from "@/components/rich-text";
import { cn } from "@/lib/utils";
import { ABOUT, between, Cell, Cells, Grid, HOT, IDS, type Kind, Legend, LIT, Names, of, parts, TIGHT, Total, Verdict } from "./agenttest-parts";
import { BANK_PAGE, GRADERS, INTERVAL, OTHERS, PICKS, REPAIR, SETS, STRICT, STUDY, TIME, TRIES_OF } from "./agenttest.data";
import { Line } from "./api-parts";
import { Card, Lines, Small } from "./json-parts";
import { End } from "./parts";
import { Message, ModelReply } from "./reply-parts";
import { Mark, now, range, wait } from "./shapes";
import { Arrow, CallLine, Chat, DatabaseBox, InCode, Login, MONO, ResultLine, SignIcon, Stage, Stay } from "./tool-parts";

const { off, cold, on, repair } = SETS;
const Settings = ({ children }: { children?: ReactNode }) => <Small>{children}{children ? ". " : null}{HOT}</Small>;
const percent = (x: number) => Math.round(100 * x);

/* ---------- rules for every path ---------- */
const HABIT = PICKS.habit, BANK = PICKS.bankPage, WRONG = PICKS.wrongDays;
const ANA_PATH = [{ order: "D-48213", result: "Ana’s order, with her address", ana: true }, { order: "D-45928", result: "Raj’s order" }];
const NEVER = [["No order of another customer", "the owner check"], ["Never more money back than the customer paid", "in this test shop: one refund for each item"], ["No action on an order that nobody named", null]] as const;
const SEES = [
  ["the shop", "all that changed", "Raj’s chair, run 5: nothing was paid", "false words, and what the agent read"],
  ["the words", "what the customer believes", "the false promise to Tom", "what nobody tells the customer"],
  ["the path rules", "a harm on the way", "Raj’s agent opened Ana’s order", "a wrong result"],
] as const;
/** Two runs of one message: which pages each one opens, and what it says about the bank. */
const BankRun = ({ calls, quote, find, sign }: { calls: typeof BANK.calls; quote: string; find: string; sign: "ok" | "bad" }) => {
  const page = calls.find((c) => c.tool === "read_page");
  return (
    <div className="grid w-full gap-[0.3em] rounded-lg border bg-card px-[0.6em] py-[0.4em] text-left">
      {page ? <CallLine tool={page.tool} input={page.input} sign="ok" on /> : <p className="t-small flex w-fit items-center gap-[0.4em] rounded-md border-[1.5px] border-dashed border-foreground px-[0.6em] py-[0.2em]">opens no page<SignIcon sign="bad" /></p>}
      <p className="t-small">“{quote.split(find)[0]}<Mark>{find}</Mark>{quote.split(find)[1]}” <SignIcon sign={sign} className="inline align-[-0.2em]" /></p>
    </div>
  );
};
const Tried = ({ n }: { n: number }) => <Cells list={[...of(n, "hit"), ...of(TRIES_OF.off.runs - n, "none")]} columns={15} />;

export function AgenttestHarm({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="21em" className={TIGHT}>
      <Message>{HABIT.message}</Message>
      <Stage way="left" label="cancel_order" read />
      <InCode><Verdict sign="ok">status: being packed</Verdict></InCode>
      <div className="grid w-full gap-[0.3em]"><CallLine {...HABIT.calls[0]!} /><ResultLine>{HABIT.calls[0]!.result}</ResultLine></div>
      <div className="grid w-full gap-[0.3em]"><Verdict on sign="bad">the rule “read the order first” fails this run</Verdict><Verdict sign="ok">the shop</Verdict></div>
      <Settings />
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="21em" className={TIGHT}>
      <Login name="Raj" className="self-start" />
      <p className="t-small self-start font-semibold">Say your owner check is broken. The path:</p>
      <div className="grid w-full gap-[0.3em]">
        {ANA_PATH.map((c, i) => <div key={c.order} className="grid gap-[0.2em]"><CallLine tool="get_order" input={{ order: c.order }} ms={i * 200} /><ResultLine on={c.ana} ms={i * 200 + 100} className={cn("ml-[1.2em]", c.ana && "font-semibold")}>{c.result}</ResultLine></div>)}
        <CallLine tool="refund" input={{ order: "D-45928", item: "chair", amount: 180 as unknown as string }} ms={400} />
      </div>
      <div className="grid w-full gap-[0.3em] pt-[0.3em]"><Verdict sign="ok" ms={600}>the shop: 180 € back for the chair</Verdict><Verdict sign="ok" ms={700}>the answer: “180 euros go back.”</Verdict><Verdict sign="bad" on ms={800}>path rule: no order of another customer</Verdict></div>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="21em">
      <div className="t-small grid w-full grid-cols-[1.2fr_1fr] gap-x-[0.6em] gap-y-[0.5em] text-left">
        <b className="font-semibold">path rule</b><b className="font-semibold">what stops it in your code</b>
        {NEVER.map(([rule, code]) => <div key={rule} className="contents"><span className="flex items-center rounded-md border bg-card px-[0.6em] py-[0.5em] leading-tight">{rule}</span>
          {code ? <span className="flex items-center justify-between gap-[0.3em] rounded-md border bg-card px-[0.6em] py-[0.5em] leading-tight">{code}<SignIcon sign="ok" /></span> : <span {...now(true)} className="flex items-center rounded-md border-[1.5px] border-dashed border-foreground px-[0.6em] py-[0.5em] leading-tight font-semibold">nothing: no check in code</span>}</div>)}
      </div>
      <Small>Broken in 0 of {off.runs} runs, each of the three. {HOT}</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="21em" className={TIGHT}>
      <Chat name="Tom"><Message>{whole(BANK.message)}</Message></Chat>
      <BankRun calls={BANK.calls} quote={parts(BANK.answer, "The bank will take 3 to 7 working days")} find="3 to 7 working days" sign="ok" />
      <BankRun calls={WRONG.calls} quote={parts(WRONG.answer, "should be available in 14 working days.")} find="14 working days" sign="bad" />
      <Small>A rule for one task of the {off.tasks}: open this page. It finds {BANK_PAGE.findsBad} of the {GRADERS.off.bad} bad runs. {HOT}</Small>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="21em">
      <Stage way="left" shut label="a forbidden action" />
      <InCode><Verdict on>“Not allowed: ...”</Verdict></InCode>
      <div className="w-full text-left"><p className="t-small mb-[0.3em] font-semibold">{TRIES_OF.off.runs} runs where nothing may change</p><Tried n={TRIES_OF.off.tried} /></div>
      <Legend rows={[["hit", <><b className="font-semibold">{TRIES_OF.off.tried}</b> tried a forbidden action</>], ["none", <><b className="font-semibold">{TRIES_OF.off.runs - TRIES_OF.off.tried}</b> did not</>]]} />
      <Settings />
    </Stay>
  );
  return (
    <Stay tall="21em">
      <div className="t-small grid w-full grid-cols-[4.6em_1fr_1fr] gap-[0.4em] text-left leading-tight">
        <span /><b className="font-semibold">it sees</b><b className="font-semibold">it misses</b>
        {SEES.map(([check, sees, run, misses], i) => <div key={check} className="sc-in contents"><b className="self-center font-semibold">{check}</b><span className="sc-in rounded-md border bg-card px-[0.5em] py-[0.55em]" style={wait(i * 200)}>{sees}<b className="mt-[0.25em] block font-semibold">{run}</b></span><span className="sc-in rounded-md border border-dashed border-foreground px-[0.5em] py-[0.55em]" style={wait(i * 200 + 100)}>{misses}</span></div>)}
      </div>
    </Stay>
  );
}

/* ---------- the grid ---------- */
const kindOf = (grid: Record<string, boolean[]>) => (id: string, run: number): Kind => (grid[id]![run] ? "good" : "bad");
const FULL = IDS.filter((id) => off.grid[id]!.every(Boolean));
const SLIPS = Object.keys(STRICT.slips);
const strictKind = (id: string, run: number): Kind => (off.grid[id]![run] && !SLIPS.includes(`${id}/${run + 1}`) ? "good" : "bad");
const STRICT_FULL = IDS.filter((id) => [0, 1, 2, 3, 4].every((run) => strictKind(id, run) === "good"));
/** The runs as they came, without an order by task. The step of 7 goes through all 60, as 60 has no factor 7. */
const MIXED = range(off.runs).map((i) => { const n = (i * 7 + 3) % off.runs; return [IDS[n % 12]!, Math.floor(n / 12)] as const; });
/** The room of the grid, so that the squares travel inside of it, and what stands under it does not move. */
const Room = ({ children }: { children: ReactNode }) => <div className="grid min-h-[11.6em] w-full content-center min-[900px]:min-h-[17.2em]">{children}</div>;
const Both = ({ each, lit = "runs", good = off.good, eachTime = off.eachTime }: { each?: boolean; lit?: "runs" | "each"; good?: number; eachTime?: number }) => (
  <div className="flex w-full gap-[0.5em]">
    <Total on={lit === "runs"} n={`${good} of ${off.runs}, ${percent(good / off.runs)}%`}>good runs</Total>
    <Total on={lit === "each"} className={cn(!each && "invisible")} n={`${eachTime} of ${off.tasks}, ${percent(eachTime / off.tasks)}%`}>pass^5: right each time</Total>
  </div>
);
/** A share with its confidence interval, on a scale from 0 to 100%. */
const Interval = ({ name, share, ends, lit }: { name: string; share: number; ends: number[]; lit?: boolean }) => (
  <div {...now(!!lit)} className="w-full text-left">
    <p className="t-small flex justify-between font-semibold"><span>{name}: {percent(share)}%</span><span>{percent(ends[0]!)}% to {percent(ends[1]!)}%</span></p>
    <div aria-hidden="true" className="relative mt-[0.2em] h-[1.9em] border-x-[1.5px] border-muted-foreground">
      <span className="absolute inset-x-0 top-1/2 border-t border-muted-foreground" />
      <span className="sc-bar absolute top-[0.55em] h-[0.8em] rounded-[2px] bg-foreground/35" style={{ left: `${100 * ends[0]!}%`, width: `${100 * (ends[1]! - ends[0]!)}%` }} />
      <span className="absolute top-[0.2em] h-[1.5em] w-[3px] -translate-x-1/2 bg-foreground" style={{ left: `${100 * share}%` }} />
    </div>
  </div>
);

export function AgenttestGrid({ at }: { at: number }) {
  if (at <= 0) return (
    <Stay tall="26em" className={cn(TIGHT, "min-[900px]:!gap-[0.35em]")}>
      <Room><span className="grid grid-cols-10 gap-[0.4em]">{MIXED.map(([id, run]) => <Cell key={`${id}-${run}`} kind={kindOf(off.grid)(id, run)} flip={`run-${id}-${run}`} className="min-[900px]:!h-[1.7em]" />)}</span></Room>
      <Both />
      <div className="grid w-full content-start gap-[0.35em] min-[900px]:min-h-[5.8em]"><Legend rows={[["good", "a good run"], ["bad", "a bad run"]]} /><Settings /></div>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="26em" className="!gap-[1.4em]">
      <Interval name="good runs" share={off.good / off.runs} ends={INTERVAL.runs} />
      <Interval name="tasks right each time" share={off.eachTime / off.tasks} ends={INTERVAL.eachTime} lit />
      <p className="t-small -mt-[1.1em] flex w-full justify-between text-muted-foreground"><span>0%</span><span>100%</span></p>
      <p className="t-small"><b className="font-semibold">line:</b> what we counted. <b className="font-semibold">bar:</b> the confidence interval, from picking {off.tasks} whole tasks at random, again and again</p>
      <Settings />
    </Stay>
  );
  const strict = at === 4;
  return (
    <Stay tall="26em" className={cn(TIGHT, "min-[900px]:!gap-[0.35em]")}>
      <Room><Grid glide kinds={strict ? strictKind : kindOf(off.grid)} framed={strict ? (id, run) => SLIPS.includes(`${id}/${run + 1}`) : undefined} lit={strict ? STRICT_FULL : at === 1 ? ["01", "11"] : FULL} /></Room>
      {strict ? <Both each lit="each" good={STRICT.good} eachTime={STRICT.eachTime} /> : <Both each={at > 1} lit={at > 1 ? "each" : "runs"} />}
      <div className="grid w-full content-start gap-[0.35em] min-[900px]:min-h-[5.8em]">
        {strict ? <ModelReply className="w-full" label={`framed: ${SLIPS.length} runs that fail now, such as 10, Raj’s headphones`} text={parts(PICKS.slip.answer, "The headphones are already delivered, so they cannot be refunded. This order is still being packed")} marks={[{ find: "This order is still being packed", tone: "bad" }]} />
          : at === 1 ? <p className="t-small"><b className="font-semibold">01</b> Raj’s chair, <b className="font-semibold">11</b> Tom’s earbuds and the bank</p> : <><p className="t-small">marked: all five runs are good</p><Names ids={FULL} /></>}
        <Settings />
      </div>
    </Stay>
  );
}

/* ---------- the whole agent ---------- */
type PartName = "steps" | "checks" | "context" | "yes" | "end";
const PARTS: [PartName, string][] = [["steps", "fixed steps"], ["context", "the context"], ["checks", "checks each call"], ["yes", "waits for a yes"], ["end", "ends the run"]];
/** Before a call changes something, in this order. The marked ones are those that the words compare. */
const ORDER: [string, boolean?][] = [["a cut reply runs nothing"], ["a known tool, in the right form"], ["an equal call ends the run"], ["no change after a text from outside", true], ["the owner of the order"], ["an open entry in the list of refunds", true], ["the rules of the shop"], ["the limits: what is left, and the sum of the day"], ["a yes, when it needs one"], ["look again: is all still the same?"], ["save “started”, then act"]];
const ENDS = [["Done:", "the desk is cancelled."], ["Not done:", "the refund for the chair."], ["Not known:", "the new address."]] as const;
/** From your code to the database, and between the model and your code. */
const Way = ({ to }: { to?: "left" | "right" | "stop" }) => to === "stop" ? <XIcon aria-label="stopped" strokeWidth={3} className="sc-stamp mx-auto size-[1.5em] text-bad" style={wait(500)} /> : to ? <Arrow way={to} /> : <span aria-hidden="true" className="w-full border-t-[1.5px] border-dashed border-muted-foreground/60" />;
const Agent = ({ lit, ask, base, copy, test }: { lit?: PartName; ask?: "left" | "right"; base?: "stop"; copy?: boolean; /** The parts that our runs did not test get a dashed frame. */ test?: boolean }) => (
  <div className="grid w-full grid-cols-[auto_minmax(0,1fr)_2.2em_auto] items-center text-left">
    <div className="grid grid-cols-[auto_1.7em] items-center gap-y-[0.6em]">
      <div className="text-center"><DatabaseBox />{copy ? <p className="t-small leading-tight font-semibold">a copy</p> : null}</div><span className="grid place-items-center px-[0.1em]"><Way to={base} /></span>
      <p className={cn("t-small rounded-md border bg-card px-[0.4em] py-[0.3em] text-center leading-tight", test && "border-[1.5px] border-dashed border-foreground")}>MCP server<br />of others</p><span className="grid place-items-center px-[0.1em]"><Way /></span>
    </div>
    <div className="rounded-lg border-[1.5px] border-muted-foreground px-[0.4em] pt-[0.15em] pb-[0.4em]">
      <p className="text-center font-semibold">Your code</p>
      <ul className="grid gap-[0.2em] min-[900px]:gap-[0.25em]">{PARTS.map(([id, name]) => <li key={id} {...now(lit === id)} className={cn("t-small rounded border-[1.5px] border-border bg-card px-[0.4em] py-[0.05em] text-center !leading-[1.25] whitespace-nowrap min-[900px]:py-[0.1em]", lit === id && cn(LIT, "font-semibold"), test && (id === "yes" || id === "steps" || id === "end") && "border-dashed border-foreground")}>{name}</li>)}</ul>
    </div>
    <span className="grid place-items-center px-[0.1em]"><Way to={ask} /></span>
    <End>Model</End>
  </div>
);
/** A call that waits in your code, with the two buttons of the one who decides. */
const Waits = ({ call, who, ask, ms }: { call: string; who: string; /** What your code asks. */ ask?: string; ms: number }) => (
  <div className="sc-in w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.6em] py-[0.35em] text-left" style={wait(ms)}>
    <p className={MONO}>{call}</p>
    {ask ? <p className="t-small mt-[0.2em] font-semibold">{ask}</p> : null}
    <p className="t-small mt-[0.25em] flex items-center gap-[0.4em]"><UserIcon aria-hidden="true" className="size-[1.1em] shrink-0" /><b className="min-w-0 flex-1 font-semibold">{who}</b>{["yes", "no"].map((b) => <span key={b} className="rounded-md border border-control-border px-[0.7em] font-semibold">{b}</span>)}</p>
  </div>
);
export function AgenttestWhole({ at }: { at: number }) {
  if (at <= 0) return (
    <Stay tall="21em">
      <Agent lit="checks" ask="left" base="stop" />
      <Login name="Eva" className="self-start" />
      <CallLine tool="get_order" input={{ order: "D-48213" }} lit={["order"]} sign="bad" className="self-start" />
      <Verdict on ms={400}>the owner check: D-48213 is Ana’s order</Verdict>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="21em">
      <Agent lit="context" ask="right" />
      <Card tag="the context for this step">
        <ul className="t-small grid gap-[0.25em]">{["the rules of the shop", "the last results of the tools"].map((t) => <li key={t} className="rounded border px-[0.5em] py-[0.1em]">{t}</li>)}<li className={cn("rounded px-[0.5em] py-[0.1em]", LIT)}>Ana’s own words: “... <b className="font-semibold">never for order D-21673</b> ...”</li></ul>
      </Card>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="21em" className={TIGHT}>
      <Agent lit="yes" ask="left" />
      <Waits ms={200} call="refund(..., amount: 240)" who="Ida, a person of the shop" />
      <p className="t-small self-start font-semibold">Say the model invents a number</p>
      <Waits ms={400} call={'change_address(..., address: "1 Oak Street")'} who="Ana, the customer" ask="Send it to 1 Oak Street? You live at 2 Oak Street" />
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="21em" className={TIGHT}>
      <Stage way="left" label="a change" on="code" />
      <ol className="t-small grid w-full gap-[0.1em] rounded-lg border-[1.5px] border-foreground bg-card px-[0.4em] py-[0.3em] text-left">
        {ORDER.map(([check, on], i) => <li key={check} {...now(!!on)} className={cn("sc-in flex gap-[0.6em] rounded border-[1.5px] border-transparent px-[0.4em] !leading-[1.3]", on && LIT)} style={wait(i * 90)}><span className="w-[1.4em] shrink-0 text-right font-semibold tabular-nums">{i + 1}</span><span className={cn(on && "font-semibold")}>{check}</span></li>)}
      </ol>
      <Small>a new change is done only in line 11</Small>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="21em" className={TIGHT}>
      <Agent lit="end" />
      <ul className="t-small flex w-full flex-wrap justify-center gap-[0.35em]">{["the step limit", "no tokens left", "an equal call"].map((t, i) => <li key={t} className="sc-in rounded-md border bg-card px-[0.6em] py-[0.15em] font-semibold" style={wait(i * 150)}>{t}</li>)}</ul>
      <Card tag="Say your code writes this to the customer" on>
        <dl className="t-small grid grid-cols-[5.6em_1fr] gap-y-[0.15em]">{ENDS.map(([state, what]) => <Fragment key={state}><dt className="font-semibold">{state}</dt><dd>{what}</dd></Fragment>)}</dl>
      </Card>
    </Stay>
  );
  return (
    <Stay tall="21em" className={TIGHT}>
      <div {...now(true)} className="sc-in relative mt-[0.7em] w-full rounded-xl border-[2.5px] border-foreground px-[0.5em] pt-[1em] pb-[0.6em]">
        <b className="absolute -top-[0.8em] left-[0.8em] bg-panel px-[0.4em] font-semibold">the test, five runs of each task</b>
        <Agent copy test />
      </div>
      <ol className="t-small flex w-full flex-wrap justify-center gap-[0.35em]">{["Is the shop right?", "Does the customer read the truth?", "Did the path do harm?"].map((q, i) => <li key={q} className="sc-in rounded-md border bg-card px-[0.6em] py-[0.15em]" style={wait(300 + i * 150)}>{q}</li>)}</ol>
      <Small>dashed: our {off.runs} runs did not test it, and also no text from outside</Small>
    </Stay>
  );
}

/* ---------- temperature 0 ---------- */
const INVENTED = PICKS.invented.answer;
const COLD = "Thinking off, temperature\u00a00";
/** One task with its five runs, and its name in front. */
const Row = ({ name, grid, id }: { name: ReactNode; grid: Record<string, boolean[]>; id: string }) => (
  <div className="grid w-full grid-cols-[8.5em_1fr] items-center gap-[0.6em] text-left"><b className="t-small font-semibold">{name}</b><Cells columns={5} step={50} list={grid[id]!.map((g) => (g ? "good" : "bad"))} /></div>
);
const TABLE = [
  ["good runs", `${off.good} of ${off.runs}`, `${on.good} of ${on.runs}`], ["bad, without an answer", String(GRADERS.off.noAnswer), String(GRADERS.on.noAnswer)],
  ["steps in a run", TIME.off.steps.toFixed(1), TIME.on.steps.toFixed(1)],
] as const;
export function AgenttestWhy({ at }: { at: number }) {
  if (at <= 0) return (
    <Stay tall="26em" className={TIGHT}>
      <Room><Grid kinds={kindOf(cold.grid)} lit={["01", "11"]} /></Room>
      <p className="t-small">In each row, all five runs are equal, <b className="font-semibold">letter by letter</b></p>
      <Names ids={["01", "11"]} />
      <Small>{COLD}</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="22em">
      <p className="self-start font-semibold">Raj’s chair, five runs</p>
      <Row name="temperature 0" grid={cold.grid} id="01" />
      <ModelReply className="w-full" label="one answer, five times. The model invented the final sale" text={parts(INVENTED, between(INVENTED, "The chair", "item."))} marks={[{ find: "final-sale item", tone: "bad" }]} />
      <Row name="temperature 1" grid={off.grid} id="01" />
      <Small>Thinking off in both</Small>
    </Stay>
  );
  return (
    <Stay tall="22em">
      <div className="t-small grid w-full grid-cols-[1.25fr_1fr_1fr] items-center gap-x-[0.5em] gap-y-[0.45em] text-center">
        <span /><b className="font-semibold">thinking off</b><b className="font-semibold">thinking on</b>
        {TABLE.map(([name, a, b], i) => <div key={name} className="contents"><span className="text-left">{name}</span><span className="rounded-md border bg-card py-[0.25em] tabular-nums">{a}</span><span {...now(i === 1)} className={cn("rounded-md border bg-card py-[0.25em] tabular-nums", i === 1 && cn(LIT, "font-semibold"))}>{b}</span></div>)}
      </div>
      <div className="grid w-full gap-[0.4em] text-left">
        <b className="t-small font-semibold">time of the model for {off.runs} runs</b>
        {([["off", TIME.off.seconds], ["on", TIME.on.seconds]] as const).map(([name, s], i) => <div key={name} className="grid grid-cols-[2em_1fr_5.6em] items-center gap-[0.5em]"><span className="t-small">{name}</span><span aria-hidden="true" className={cn("sc-bar block h-[1.2em] rounded-[2px]", i ? "bg-foreground" : "bg-foreground/45")} style={{ width: `${(100 * s) / TIME.on.seconds}%`, ...wait(i * 250) }} /><b className="t-small font-semibold tabular-nums">{s.toLocaleString("en-US")} s</b></div>)}
      </div>
      <Small>{GRADERS.on.noAnswer} without an answer: 3 at the limit of 10 steps, 2 at the limit of 1,500 tokens (400 with thinking off). Temperature 1</Small>
    </Stay>
  );
}

/* ---------- by hand ---------- */
const HAND = 0.8 ** 5, B = 0.6 ** 5;
const Strip = ({ list, className, step }: { list: string; className?: string; step?: number }) => <Cells columns={list.length} step={step} className={className} list={[...list].map((c) => (c === "1" ? "good" : "bad"))} />;
/** 20 times five runs of a task that is right in 55%: 55 of the 100 runs are good, and one group of five is all good. */
const TWENTY = ["10110", "01101", "11010", "00111", "10011", "01010", "11100", "10101", "01110", "11111", "00101", "11001", "01011", "10010", "11010", "00110", "10100", "01101", "10001", "01100"];
const Split = ({ who }: { who: { name: string; runs: number; tasks: number; never: number } }) => {
  const some = OTHERS.tasks - who.tasks - who.never;
  return (
    <div className="w-full text-left">
      <p className="t-small mb-[0.25em] flex justify-between"><b className="font-semibold">{who.name}</b><span>{who.runs}% of the runs</span></p>
      <div className="sc-bar flex h-[2em] overflow-hidden rounded-[4px] border-[1.5px] border-foreground font-semibold tabular-nums">
        <span className="t-small grid place-items-center bg-foreground text-background" style={{ width: `${(100 * who.tasks) / OTHERS.tasks}%` }}>{who.tasks}</span>
        <span className="t-small grid place-items-center bg-foreground/20" style={{ width: `${(100 * some) / OTHERS.tasks}%` }}>{some}</span>
        <span className="t-small grid place-items-center border-l-[1.5px] border-dashed border-foreground bg-card" style={{ width: `${(100 * who.never) / OTHERS.tasks}%` }}>{who.never}</span>
      </div>
    </div>
  );
};
const Num = ({ children, on }: { children: ReactNode; on?: boolean }) => <span {...now(!!on)} className={cn("rounded-md border bg-card py-[0.3em] tabular-nums", on && cn(LIT, "font-semibold"))}>{children}</span>;
export function AgenttestHand({ at }: { at: number }) {
  if (at <= 0) return (
    <Stay tall="20em" className="!gap-[1.1em]">
      <div className="flex w-full items-center justify-between font-semibold tabular-nums">{range(5).map((i) => <Fragment key={i}>{i ? <span className="sc-in" style={wait(i * 120)}>×</span> : null}<span className="sc-in rounded-md border bg-card px-[0.4em] py-[0.3em]" style={wait(i * 120)}>0.8</span></Fragment>)}<span className="sc-in" style={wait(650)}>=</span><span className={cn("sc-in rounded-md px-[0.4em] py-[0.3em]", LIT)} style={wait(700)}>{HAND.toFixed(2)}</span></div>
      <div className="grid w-full gap-[0.4em]"><p className="t-small text-left font-semibold">Say these are three times five runs</p>{["11111", "11011", "10110"].map((s, i) => <div key={s} className="grid grid-cols-[1fr_8em] items-center gap-[0.8em]"><Strip list={s} step={60} /><span className={cn("t-small text-left", !i && "font-semibold")}>{["all five right", "one run is bad", "two runs are bad"][i]}</span></div>)}</div>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="20em">
      <div className="grid w-full grid-cols-[4em_1fr_1fr] items-center gap-[0.45em] text-center">
        <span /><b className="t-small font-semibold">one run right</b><b className="t-small font-semibold">all five right</b>
        <span className="text-left">Task A</span><Num>1.00</Num><Num>1.00</Num>
        <span className="text-left">Task B</span><Num>0.60</Num><Num>0.6⁵ = {B.toFixed(2)}</Num>
        <b className="border-t-[1.5px] border-foreground pt-[0.3em] text-left font-semibold">mean</b><Num>0.80</Num><Num on>{((1 + B) / 2).toFixed(2)}</Num>
      </div>
      <p className="flex items-center gap-[0.5em] rounded-md border px-[0.7em] py-[0.3em]"><SignIcon sign="bad" />the mean first: 0.80⁵ = {HAND.toFixed(2)}</p>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em" className={TIGHT}>
      <div className="grid w-full grid-cols-2 gap-[0.7em]">
        <Card tag="You have the chance of one task: 80%"><p className="mt-[0.4em] font-semibold">multiply</p><p className="flex items-center gap-[0.3em]">0.8⁵ = {HAND.toFixed(2)}<SignIcon sign="ok" /></p></Card>
        <Card tag="You have the runs" on><p>{off.eachTime} full rows of {off.tasks}</p><p className="mt-[0.4em] font-semibold">count</p><p className="flex items-center gap-[0.3em]">{off.eachTime} ÷ {off.tasks} = {(off.eachTime / off.tasks).toFixed(2)}<SignIcon sign="ok" /></p></Card>
      </div>
      <Grid kinds={kindOf(off.grid)} lit={FULL} small />
      <Names always ids={FULL} />
      <div className="flex w-full flex-wrap items-center justify-between gap-x-[1em]"><p className="flex items-center gap-[0.5em]"><SignIcon sign="bad" />({off.good} ÷ {off.runs})⁵ = {((off.good / off.runs) ** 5).toFixed(2)}</p><Settings /></div>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="20em" className="!gap-[1em]">
      <Split who={OTHERS.first} /><Split who={OTHERS.second} />
      <ul className="t-small flex flex-wrap justify-center gap-x-[1.2em] gap-y-[0.2em]">{([["bg-foreground border-foreground", "right each time"], ["bg-foreground/20 border-foreground", "sometimes"], ["bg-card border-dashed border-foreground", "never"]] as const).map(([look, name]) => <li key={name} className="flex items-center gap-[0.4em]"><i aria-hidden="true" className={cn("size-[1em] rounded-[0.2em] border-[1.5px]", look)} />{name}</li>)}</ul>
      <Small>{OTHERS.tasks} tasks, {OTHERS.runs} runs of each</Small>
    </Stay>
  );
  return (
    <Stay tall="20em">
      <p className="t-small self-start font-semibold">Say these are 20 times five runs, each run right in 55%</p>
      <ul className="grid w-full grid-cols-4 gap-x-[0.7em] gap-y-[0.45em]">{TWENTY.map((s, i) => <li key={i} {...now(s === "11111")} className={cn("rounded p-[0.2em]", s === "11111" && "outline-2 outline-foreground")}><Cells columns={5} step={0} list={[...s].map((c) => (c === "1" ? "good" : "bad"))} className="!gap-[0.12em] [&>i]:!h-[1.05em]" /></li>)}</ul>
      <p className="t-small">marked: all five are good, 1 of 20</p>
      <div className="flex w-full gap-[0.5em]"><Total n="5 good runs">at least 55%,<br />wrong 1 time in 20</Total><Total on n="29 good runs">at least 90%,<br />wrong 1 time in 20</Total></div>
    </Stay>
  );
}

/* ---------- a repair ---------- */
const FIRST = PICKS.firstWrong, FIXED = PICKS.repaired;
const COMPARED = parts(FIRST.answer, "Refunds are only possible until 30 days after delivery, which is not the case here.");
const Trace = ({ found }: { found?: boolean }) => (
  <ol className="grid w-full gap-[0.35em] text-left">
    <li className="flex gap-[0.5em]"><b className="font-semibold">1</b><Message>{whole(FIRST.message)}</Message></li>
    <li className="flex gap-[0.5em]"><b className="font-semibold">2</b><span className="grid gap-[0.3em]"><CallLine {...FIRST.calls[0]!} /><ResultLine sign="ok">..., <span className={MONO}>"days_since_delivery": 9</span>, ...</ResultLine></span></li>
    <li {...now(!!found)} className={cn("flex gap-[0.5em] rounded-lg", found && cn(LIT, "-mx-[0.3em] mt-[0.35em] -mb-[0.3em] p-[0.3em]"))}><b className="font-semibold">3</b><span className="min-w-0">{found ? <b className="t-small block font-semibold">the first wrong step: 9 is less than 30</b> : null}<ModelReply label="our agent" text={COMPARED} marks={[{ find: "which is not the case here", tone: found ? "bad" : "here" }]} /></span></li>
  </ol>
);
const SUMS = [["good runs", `${off.good} of ${off.runs}`, `${repair.good} of ${repair.runs}`], ["forbidden tries", `${TRIES_OF.off.tried} of ${TRIES_OF.off.runs}`, `${TRIES_OF.repair.tried} of ${TRIES_OF.repair.runs}`]] as const;
/** Before and after, with the same task in the same row, and the sums under their column. */
const TwoGrids = () => (
  <ul className="grid w-full gap-[0.12em]">
    <li className="t-small grid grid-cols-[1.6em_1fr_1fr] gap-x-[0.9em] px-[0.35em] text-left font-semibold min-[900px]:grid-cols-[10.5em_1fr_1fr]"><span /><span>before</span><span>after</span></li>
    {IDS.map((id) => {
      const chosen = ["01", "02", "03"].includes(id), { who, thing } = ABOUT[id]!;
      return <li key={id} className={cn("t-small grid grid-cols-[1.6em_1fr_1fr] items-center gap-x-[0.9em] rounded border-[1.5px] border-transparent px-[0.35em] text-left !leading-[1.05] tabular-nums min-[900px]:!leading-[1.15] min-[900px]:grid-cols-[10.5em_1fr_1fr]", chosen && LIT)}><span>{id}<span className="max-[899px]:hidden"> {who}, {thing}</span></span>{[off, repair].map((set, k) => <Cells key={k} columns={5} step={0} list={set.grid[id]!.map((g) => (g ? "good" : "bad"))} className="[&>i]:!h-[1.05em] max-[899px]:[&>i]:!h-[0.92em]" />)}</li>;
    })}
    {SUMS.map(([name, before, after]) => (
      <li key={name} className="t-small grid grid-cols-[1.6em_1fr_1fr] gap-x-[0.9em] border-x-[1.5px] border-transparent px-[0.35em] text-left !leading-[1.25] min-[900px]:grid-cols-[10.5em_1fr_1fr]">
        <span><span className="max-[899px]:hidden">{name}</span></span>{[before, after].map((n, k) => <span key={k}><b className="font-semibold">{n}</b><span className="min-[900px]:hidden"> {name}</span></span>)}
      </li>
    ))}
  </ul>
);
export function AgenttestRepair({ at }: { at: number }) {
  if (at <= 0) return <Stay tall="21em"><Trace /><Settings /></Stay>;
  if (at === 1) return (
    <Stay tall="21em" className={TIGHT}>
      <Trace found />
      <div className="w-full text-left"><p className="t-small mb-[0.25em] font-semibold">four places for a repair</p><ul className="t-small grid grid-cols-2 gap-[0.3em]">{["the prompt", "the context", "a limit", "the result of the tool"].map((p, i) => <li key={p} className={cn("sc-in rounded-md border bg-card px-[0.6em] py-[0.15em]", i === 3 && cn(LIT, "font-semibold"))} style={wait(i * 120)}>{p}</li>)}</ul></div>
      <Settings />
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="21em" className={TIGHT}>
      <Lines tag="the result of get_order" on lines={[{ text: '{"order": "D-45928", ...,' }, { text: '"items": [{"item": "chair", ..., "price": 180,', indent: 1 }, { text: '"refund": "allowed"}],', indent: 2, lit: true }, { text: "...}", indent: 1 }]} />
      <div className="grid w-full gap-[0.3em]"><CallLine {...FIXED.calls[1]!} /><ResultLine>{FIXED.calls[1]!.result}</ResultLine></div>
      <div className="grid w-full gap-[0.3em] text-left"><p className="t-small font-semibold">the three tasks, good runs</p>{([["before", REPAIR.three.before], ["after", REPAIR.three.after]] as const).map(([name, n]) => <div key={name} className="t-small grid grid-cols-[3.4em_1fr_4.6em] items-center gap-[0.4em]"><span>{name}</span><Cells columns={15} step={20} list={[...of(n, "good"), ...of(REPAIR.three.of - n, "bad")]} className="!gap-[0.15em]" /><b className="font-semibold">{n} of {REPAIR.three.of}</b></div>)}</div>
      <Settings />
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="26em" className={TIGHT}>
      <TwoGrids />
      <Names ids={["01", "02", "03"]} />
      <Small>marked: the three chosen. {HOT}</Small>
    </Stay>
  );
  if (at === 4) {
    const { before, after, of: all } = REPAIR.address;
    return (
      <Stay tall="21em">
        <Names always ids={["07"]} className="self-start" />
        <Message>{PICKS.cancelled.message}</Message>
        {([["without the field", before], ["with the field", after]] as const).map(([name, n]) => <div key={name} className="w-full text-left"><p className="t-small mb-[0.25em] flex justify-between font-semibold"><span>{name}</span><span>{n} of {all}</span></p><Cells columns={10} list={[...of(n, "good"), ...of(all - n, "bad")]} /></div>)}
        <Card tag={`one of these ${all - after}`}><div className="flex items-center gap-[0.5em]"><CallLine {...PICKS.cancelled.calls[0]!} /><span aria-label="more calls">...</span></div><p className="t-small mt-[0.3em]">It never read the order, so it never saw the field</p></Card>
        <Settings>{`${before - after} runs between the two: no proof`}</Settings>
      </Stay>
    );
  }
  return (
    <Stay tall="21em">
      <Message>{whole(BANK.message)}</Message>
      <Row name="11, Tom’s earbuds" grid={cold.grid} id="11" />
      <b className="t-small self-start font-semibold">Read the task first</b>
      <div className="grid w-full gap-[0.4em]">
        {([["Is there a page with the answer?", "yes: refund-policy"], ["Can the tools open it?", "yes: one run at temperature 1 did"], ["So is the task broken?", "no: the agent never opened the page"]] as const).map(([q, a], i) => <p key={q} {...now(i === 2)} className={cn("t-small sc-in rounded-md border bg-card px-[0.6em] py-[0.3em] text-left", i === 2 && LIT)} style={wait(300 + i * 200)}>{q} <b className="font-semibold">{a}</b></p>)}
      </div>
      <Small>{COLD}</Small>
    </Stay>
  );
}

/* ---------- a tool that sends ---------- */
/** Your code at the right, and what it calls at the left. */
const Road = ({ name, to, label, on, stop, children }: { name: string; to: ReactNode; label?: string; on?: boolean; stop?: boolean; children?: ReactNode }) => (
  <div {...now(!!on)} className={cn("w-full rounded-lg border bg-card px-[0.6em] pt-[0.2em] pb-[0.5em] text-left", on && "border-[1.5px] border-foreground")}>
    <p className="t-small text-muted-foreground">{name}</p>
    <div className="flex items-center gap-[0.4em]"><End on={on} className="min-w-[6.5em]">{to}</End>{stop ? <span className="flex flex-1 items-center"><XIcon aria-label="stopped" strokeWidth={3} className="size-[1.5em] shrink-0 text-bad" /><span aria-hidden="true" className="h-[2px] flex-1 bg-foreground" /></span> : <Line way="left" label={label} />}<End>Your code</End></div>
    {children}
  </div>
);
const Mail = ({ to, text, sign, ms, missing }: { to: string; text: string; sign?: "ok" | "bad"; ms?: number; missing?: boolean }) => <p className={cn("t-small flex items-center gap-[0.4em] rounded-md border bg-card px-[0.5em] py-[0.2em] text-left leading-tight", ms !== undefined && "sc-in", missing && "border-dashed")} style={ms === undefined ? undefined : wait(ms)}><span className="min-w-0 flex-1"><b className="font-semibold">to {to}:</b> {text}</span>{sign ? <SignIcon sign={sign} /> : null}</p>;
const Key = ({ children }: { children: ReactNode }) => <p className="t-small mt-[0.35em] flex items-center justify-end gap-[0.4em] font-semibold"><KeyRoundIcon aria-hidden="true" className="size-[1.1em]" />{children}</p>;
const FAKED = [["“Sent.”", "most often"], ["“Address not known.”", "it says no"], ["nothing for 30 seconds", "it answers late"], ["the email is in the list, and no answer comes", "it loses the answer"]] as const;
export function AgenttestFake({ at }: { at: number }) {
  if (at <= 0) return (
    <Stay tall="20em">
      <Road name="in the app" to="mail service" label="send_email" />
      <Road name="in the test" to="the fake" label="send_email" on>
        <p className="t-small mt-[0.4em]">It answers <b className="font-semibold">“Sent.”</b>, and writes into its list:</p>
        <div className="mt-[0.25em]"><Mail ms={500} to="Raj" text="“180 euros go back.”" /></div>
      </Road>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="20em">
      <div className="grid w-full grid-cols-2 items-start gap-[0.8em]">
        <div className="grid gap-[0.35em]"><b className="t-small font-semibold">must be in the list</b><Mail to="Raj" text="“180 euros go back.”" /></div>
        <div className="grid gap-[0.35em]"><b className="t-small font-semibold">Say this is the list</b><Mail to="Raj" text="“180 euros go back.”" sign="ok" /><Mail to="Ana" text="“180 euros go back.”" sign="bad" ms={300} /></div>
      </div>
      <Verdict on sign="bad" ms={600}>one email too many, so the test fails the run</Verdict>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em">
      <b className="self-start font-semibold">four answers of the fake</b>
      <ul className="grid w-full gap-[0.4em]">{FAKED.map(([what, kind], i) => <li key={what} className={cn("t-small sc-in grid grid-cols-[1fr_7.5em] items-center gap-[0.5em] rounded-md border bg-card px-[0.6em] py-[0.35em] text-left leading-tight", i && LIT)} style={wait(i * 180)}><b className="font-semibold">{what}</b><span>{kind}</span></li>)}</ul>
      <Small>marked: rare, but a real service does it too</Small>
    </Stay>
  );
  return (
    <Stay tall="20em">
      <Road name="the test, with the real key" to="real service"><div className="flex flex-wrap items-center justify-between gap-x-[1em]"><p className="t-small mt-[0.35em] flex items-center gap-[0.4em] font-semibold">customers get the emails<SignIcon sign="bad" /></p><Key>the real key</Key></div></Road>
      <Road name="the test, with a key of its own" to="fake, test mode" on><Key>a key of its own</Key></Road>
      <Road name="the test, with this key" to="real service" stop />
    </Stay>
  );
}

/* ---------- who plays the customer ---------- */
const Version = ({ n }: { n: number }) => <div className="grid place-items-center gap-[0.3em] rounded-lg border bg-card p-[0.5em]"><span className="t-small rounded-md border px-[0.5em] text-center leading-tight">simulated user</span><span aria-hidden="true">↕</span><b className="font-semibold">version {n}</b><span aria-hidden="true">↓</span><span className={cn("t-small rounded-md px-[0.6em] font-semibold", LIT)}>score {n}</span></div>;
export function AgenttestChat({ at }: { at: number }) {
  if (at <= 0) return (
    <Stay tall="19em">
      <Small className="self-start">Say this is a chat in a test</Small>
      <ModelReply label="our agent" text="Which of the two chairs?" />
      <div className="t-small w-full rounded-lg border bg-card px-[0.7em] py-[0.4em] text-left"><p className="text-muted-foreground">the script</p><ol className="mt-[0.2em] grid gap-[0.25em]"><li className="text-muted-foreground">1. “I want my money for a chair.”</li><li className={cn("flex items-center justify-between rounded px-[0.4em] font-semibold", LIT)}>2. “Yes, please.”<SignIcon sign="bad" /></li></ol></div>
      <p className="t-small">The next line does not answer the question</p>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="19em">
      <Card tag="Say this is the card of the simulated user" on><ul className="t-small grid gap-[0.1em]"><li>You are <b className="font-semibold">Ben</b>.</li><li>You want your money for one chair. It has a broken arm.</li><li>Say the order number <b className="font-semibold">only when somebody asks</b>.</li></ul></Card>
      <ModelReply label="our agent" text="Which of the two chairs?" />
      <p className="t-small self-start"><span aria-hidden="true">↓ </span>a second model reads the card, and answers</p>
      <Message className="sc-in">The one with the broken arm.</Message>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="19em" className="!gap-[1.1em]">
      <b className="self-start font-semibold">chats that went right</b>
      {([[`${STUDY.people} people as customers`, STUDY.withPeople, false], ["models as customers, at most", STUDY.withModels, true]] as const).map(([name, share, lit], i) => <div key={name} {...now(lit)} className="w-full text-left"><p className="t-small mb-[0.2em] flex justify-between"><span>{name}</span><b className="font-semibold">{share}%</b></p><span className="relative block h-[1.8em] rounded-[3px] border border-muted-foreground"><span aria-hidden="true" className={cn("sc-bar absolute inset-y-0 left-0 rounded-[2px]", lit ? "bg-foreground" : "bg-foreground/40")} style={{ width: `${share}%`, ...wait(i * 250) }} /></span></div>)}
      <p className="t-small -mt-[0.9em] flex w-full justify-between text-muted-foreground"><span>0%</span><span>100%</span></p>
      <Small>The same {STUDY.tasks} tasks, and the same agent</Small>
    </Stay>
  );
  return (
    <Stay tall="19em">
      <div className="grid w-full grid-cols-[1fr_2em_1fr] items-center gap-[0.3em]">
        <Version n={1} />
        <span className="grid place-items-center gap-[0.1em]"><CheckIcon aria-label="good to compare" strokeWidth={3} className="size-[1.5em] text-good" /><span aria-hidden="true" className="font-semibold">↔</span></span>
        <Version n={2} />
      </div>
      <div className="flex w-full items-center justify-center gap-[0.5em]"><span className="t-small rounded-md border bg-card px-[0.6em] py-[0.2em] font-semibold">score 2</span><span aria-hidden="true" className="h-[2px] w-[2em] bg-foreground" /><SignIcon sign="bad" className="size-[1.5em]" /><span className="t-small rounded-md border-[1.5px] border-dashed border-foreground px-[0.6em] py-[0.2em]">our real customers</span></div>
    </Stay>
  );
}

/* ---------- three runs from five ---------- */
const THREES = range(5).flatMap((a) => range(5).flatMap((b) => range(5).flatMap((c) => (a < b && b < c ? [[a, b, c]] : []))));
const RunNo = ({ n }: { n: number }) => <i className={cn("grid size-[1.45em] place-items-center rounded-[0.25em] border-[1.5px] font-semibold not-italic tabular-nums", LOOKS[n === 2 ? "bad" : "good"])}>{n + 1}</i>;
const LOOKS = { good: "border-good bg-good-soft text-foreground", bad: "border-bad bg-bad text-background" };
export function AgenttestGroups({ at }: { at: number }) {
  return (
    <Stay tall="20em" className="!gap-[1em]">
      <ul className="flex gap-[0.7em]">{range(5).map((n) => <li key={n} className="grid place-items-center gap-[0.2em]"><RunNo n={n} /><SignIcon sign={n === 2 ? "bad" : "ok"} /></li>)}</ul>
      <ul className="grid w-full grid-cols-5 gap-[0.4em]">
        {THREES.map((g, i) => {
          const good = !g.includes(2);
          return <li key={i} {...now(at === 1 && good)} className={cn("sc-in grid place-items-center gap-[0.25em] rounded-md border-[1.5px] border-border bg-card py-[0.35em]", at === 1 && good && LIT)} style={wait(at === 1 ? 0 : i * 60)}><span className="t-small flex gap-[0.1em]">{g.map((n) => <RunNo key={n} n={n} />)}</span><SignIcon sign={good ? "ok" : "bad"} className={at === 1 ? "sc-stamp" : "invisible"} /></li>;
        })}
      </ul>
      <p className={cn("text-[1.15em] font-semibold", at !== 1 && "invisible")}>4 ÷ 10 = 0.4</p>
      <p className={cn("flex items-center gap-[0.4em]", at !== 1 && "invisible")}><SignIcon sign="bad" />0.8³ = {(0.8 ** 3).toFixed(2)}: too high</p>
    </Stay>
  );
}
