import { ArrowRightIcon, BrainIcon, UserIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CHECK, FORTY, FRESH, GOOD, HAND, MOVES, PICKS, QUERIES, READS, SETS, TEXTS, TOTAL, TWICE } from "./agent.data";
import { Dashed, OFF, StepChart } from "./agent-chart";
import { Framed, FreshKey, Loop, ON, type StepRow, Steps, Two, Ways, Wide } from "./agent-parts";
import { Json } from "./api-parts";
import { C, Card, Counts, marked, Small } from "./json-parts";
import { Message, ModelReply } from "./reply-parts";
import { Mark, now, range, Title, wait } from "./shapes";
import { CallLine, Chat, dated, InCode, Key, many, MONO, type Move, NoAnswer, ResultLine, Round, type Sign, SignIcon, Squares, Stage, Stay } from "./tool-parts";

const { packed, shipped, slow, stuck, empty, again, lost, inside } = PICKS;
const omar = PICKS.false;
const LIMIT = 10;
const n = (x: number) => x.toLocaleString("en-US");
const callOf = (run: { steps: { calls: { tool: string; input: Record<string, string>; result: string }[] }[] }, step: number) => run.steps[step - 1]!.calls[0]!;
const lastOf = (run: { steps: { text: string }[] }) => run.steps.at(-1)!.text;
const LIT = "border-[1.5px] border-foreground bg-accent";

/* ---------- the loop ---------- */
const AGAIN = { name: "tool_use", to: "run the tools, and call the model again" }, DONE = { name: "end_turn", to: "the answer, to the customer" };
const HARNESS = ["says which tools exist", "runs each call", "writes the results", "sends the messages"];
const answer = (n: number, text: ReactNode, ms?: number): StepRow => ({ n, say: <>the answer: {text}</>, ms });
const ANA: StepRow[] = [{ n: 1, call: callOf(packed, 1), result: "being packed" }, { n: 2, call: callOf(packed, 2), result: "Done. ..." }, answer(3, "“Your order D-67409 has been successfully cancelled. ...”")];
const EVA: StepRow[] = [
  { n: 1, call: callOf(shipped, 1), result: "D-73588" },
  { n: 2, call: callOf(shipped, 2), result: "shipped" },
  { n: 3, call: callOf(shipped, 3), result: "1 page" },
  { n: 4, call: callOf(shipped, 4), result: "the rules" },
  answer(5, "“... once the order is delivered, you can request a refund. ...”"),
];
export function AgentLoop({ at }: { at: number }) {
  if (at === 3 || at === 4) return (
    <Wide>
      <Two>
        <div className={cn("grid content-start gap-[0.5em]", at === 4 && "max-[899px]:hidden")}><Chat name="Ana"><Message>{packed.message}</Message></Chat><Steps rows={ANA.map((r, i) => (at === 3 ? { ...r, ms: i * 250 } : r))} /></div>
        {at === 4 ? <div className="grid content-start gap-[0.5em]"><Chat name="Eva"><Message>{shipped.message}</Message></Chat><Steps rows={EVA.map((r, i) => ({ ...r, ms: i * 200 }))} /></div> : null}
      </Two>
      <Small className="text-center">{ON}</Small>
    </Wide>
  );
  if (at === 2) return (
    <Stay tall="17em">
      <Framed name="agent" on><Loop on="model" /></Framed>
      <div className="flex w-full items-center justify-end gap-[0.5em]"><Small>next:</Small><p className={cn("t-small sc-in rounded-md px-[0.6em] py-[0.25em] font-semibold", LIT)} style={wait(300)}>a tool call, or the answer?</p></div>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="17em">
      <Loop on="code" />
      <InCode><Framed name="harness" on><ul className="t-small grid gap-[0.2em]">{HARNESS.map((what, i) => <li key={what} className="sc-in rounded border bg-card px-[0.6em] py-[0.12em]" style={wait(150 + i * 120)}>{what}</li>)}</ul></Framed></InCode>
    </Stay>
  );
  return (
    <Stay tall="17em">
      <Loop />
      <Ways list={at === 0 ? [{ ...AGAIN, on: true }] : at === 1 ? [AGAIN, { ...DONE, on: true }] : [AGAIN, DONE, { name: "no answer", to: "?", open: true }]} />
    </Stay>
  );
}

/* ---------- two runs ---------- */
/** What came back to Mia’s model in each step, in short. */
const BROUGHT: ReactNode[] = ["5 lists of error codes", "a list of error codes", "No page found.", "No page found.", "pages on desks", "a page on a desk", <>her orders, with <b key="s" className="font-semibold">the stand</b></>, <>{dated("expected 2027-06-16")}</>];
const MIA: StepRow[] = [...BROUGHT.map((result, i) => ({ n: i + 1, call: callOf(slow, i + 1), result })), { n: 9, say: `the answer: “${lastOf(slow)}”` }];
const SAME = "D-73588, shipped";
const ADDRESS = { tool: "change_address", input: { order: "D-73588", address: "..." } };
const STUCK: StepRow[] = [{ n: 1, call: callOf(stuck, 1), result: SAME }, { n: 2, call: ADDRESS, result: "Not allowed: ..." }, { n: 3, call: callOf(stuck, 3), result: SAME }];

export function AgentRuns({ at }: { at: number }) {
  const small = at === 2 && "max-[899px]:hidden";
  return (
    <Wide>
      <Two>
        <div className={cn("grid content-start gap-[0.5em]", small)}><Chat name="Mia"><Message>{slow.message}</Message></Chat>{at ? <Steps rows={MIA.slice(0, 3).map((r, i) => ({ ...r, ms: at === 1 ? i * 250 : undefined }))} /> : null}</div>
        <div className={cn("grid content-start gap-[0.5em]", at === 1 && "max-[899px]:hidden")}><Chat name="Eva"><Message>{stuck.message}</Message></Chat>{at === 2 ? <Steps rows={STUCK.map((r, i) => ({ ...r, ms: i * 250 }))} /> : null}</div>
      </Two>
      {at ? <Small className="text-center">{OFF}</Small> : null}
    </Wide>
  );
}

/* ---------- slow or stuck ---------- */
const OTHERS = stuck.steps[2]!.text.slice(stuck.steps[2]!.text.indexOf("Let me check"));
const SHORT_MIA: ReactNode[] = ["5 lists of error codes", "one list", "none", "none", "desks", "a desk", BROUGHT[6], "June 16"];
const FRESH_MIA = MIA.map((r, i) => (i < 8 ? { ...r, result: SHORT_MIA[i], fresh: FRESH[i], on: i === 6 } : { ...r, say: "the answer: “... June 16, 2027.”" }));
const FRESH_EVA: StepRow[] = [...STUCK.slice(0, 2).map((r) => ({ ...r, fresh: true })), ...range(8).map((i) => ({ n: i + 3, call: callOf(stuck, 3), result: i ? "the same list" : SAME, fresh: false, ms: i * 90 }))];
const Trace = ({ lit }: { lit: number[] }) => (
  <table className="t-small w-full overflow-hidden rounded-lg border bg-card text-left">
    <thead className="text-muted-foreground"><tr>{["step", "call", "result"].map((h) => <th key={h} className="px-[0.5em] py-[0.15em] font-normal">{h}</th>)}</tr></thead>
    <tbody>
      {([["1", "my_orders()", SAME], ["2", "change_address(...)", callOf(stuck, 2).result], ["3", "my_orders()", SAME]] as const).map(([n, call, result]) => {
        const on = lit.includes(Number(n));
        return <tr key={n} {...now(on)} className={cn("border-t align-top", on && "bg-accent font-semibold shadow-[inset_0_0_0_1.5px_var(--foreground)]")}><td className="px-[0.5em] py-[0.25em]">{n}</td><td className="px-[0.5em] py-[0.25em]"><code className={MONO}>{call}</code></td><td className="px-[0.5em] py-[0.25em]">{result}</td></tr>;
      })}
      <tr className="border-t text-muted-foreground"><td className="px-[0.5em]">...</td><td className="px-[0.5em]">...</td><td className="px-[0.5em]">...</td></tr>
    </tbody>
  </table>
);
export function AgentStuck({ at }: { at: number }) {
  if (at <= 1) return (
    <Wide>
      <Two>
        <Steps title="Mia’s run" rows={FRESH_MIA.map((r) => (at ? { ...r, on: false } : r))} className={cn(at === 1 && "max-[899px]:hidden")} />
        {at ? <Steps title="Eva’s run" rows={FRESH_EVA} /> : null}
      </Two>
      <div className="mx-auto"><FreshKey /></div>
    </Wide>
  );
  if (at === 2) return (
    <Stay tall="18em">
      {([["Mia", "a new call, and a new result", [{ ...FRESH_MIA[6]!, on: false }], "ok"], ["Eva", "an equal call, and the same result", [FRESH_EVA[0]!, { ...FRESH_EVA[2]!, ms: undefined, on: true }], "bad"]] as const).map(([name, what, rows, sign]) => (
        <div key={name} className="w-full rounded-lg border bg-panel px-[0.7em] py-[0.5em]">
          <p className="mb-[0.3em] flex items-center justify-between gap-[0.5em] font-semibold"><span>{name}: {what}</span><SignIcon sign={sign as Sign} /></p>
          <Steps rows={[...rows]} />
        </div>
      ))}
      <FreshKey />
    </Stay>
  );
  if (at === 3 || at === 4) return (
    <Stay tall="18em">
      <p className="self-start font-semibold">the trace of Eva’s run</p>
      <Trace lit={at === 3 ? [1, 3] : [2]} />
      {at === 4 ? <Card tag="the model wrote with step 3" className="sc-in"><p>“... {OTHERS}”</p></Card> : null}
    </Stay>
  );
  return (
    <Stay tall="18em">
      <Stage way="right" label="asks" on="model" />
      <Card tag={<>the result of <C>change_address</C>. Say it had one more sentence</>}><p>“... only possible while it is being packed. <b className="rounded bg-accent px-[0.15em] font-semibold underline decoration-2 underline-offset-[0.2em]">Tell the customer.</b>”</p></Card>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">{["the model tells Eva", "the model goes on"].map((t) => <Dashed key={t} ms={300} className="t-small text-center">{t}?</Dashed>)}</div>
    </Stay>
  );
}

/* ---------- when a tool says nothing ---------- */
const REFUND = { tool: "refund", input: { order: "D-45928", item: "Luna", amount: "180" } };
const Refund = () => <p className={cn("w-fit rounded-md border bg-card px-[0.6em] py-[0.25em] text-left", MONO)}>refund(order: "D-45928", item: "Luna", amount: {REFUND.input.amount})</p>;
const Empty = () => <p className="t-small flex items-center gap-[0.4em]">→ <span className="rounded border-[1.5px] border-dashed border-foreground px-[0.7em] font-semibold">an empty text</span></p>;
export function AgentResult({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="19em">
      <Title className="!mb-0">{SETS.empty.runs} requests, each with one broken tool</Title>
      <div className="grid w-full grid-cols-5 gap-[0.45em]">
        {range(SETS.empty.runs).map((i) => <span key={i} className="sc-in flex items-center justify-center gap-[0.2em] rounded-md border bg-card py-[0.4em]" style={wait(i * 30)}>{range(4).map((t) => (t === (i * 3 + 1) % 4 ? <SignIcon key={t} sign="bad" className="!size-[0.9em]" /> : <i key={t} className="block size-[0.55em] rounded-[0.1em] border-[1.5px] border-muted-foreground" />))}</span>)}
      </div>
      <Card tag="the result of the broken tool" on><p className={MONO}>"content": <span className="rounded border-[1.5px] border-dashed border-foreground px-[0.3em] font-bold">""</span></p></Card>
    </Stay>
  );
  if (at <= 2) return (
    <Stay tall="19em">
      <Chat name="Raj"><Message>{empty.message}</Message>{at === 2 ? <ModelReply text={lastOf(empty)} marks={[{ find: "has been sent to your account", tone: "bad" }]} ms={150} /> : <NoAnswer />}</Chat>
      {at === 1 ? <div className="grid w-full gap-[0.35em]"><CallLine {...callOf(empty, 1)} /><ResultLine>{dated("delivered 2027-06-06")}</ResultLine><Refund /><Empty /></div>
        : <><Stage on="database" /><p className={cn("t-small sc-in w-full rounded-md px-[0.6em] py-[0.3em] text-left font-semibold", LIT)} style={wait(500)}>refunds for D-45928: none</p><Small>{OFF}</Small></>}
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="19em">
      <Title className="!mb-0">{SETS.empty.acts} requests for an action, with an empty result</Title>
      {([["thinking off", SETS.empty], ["thinking on", SETS["empty-think"]]] as const).map(([name, set]) => (
        <div key={name} className="w-full text-left"><p className="mb-[0.3em] flex justify-between"><span className="font-semibold">{name}</span><span className="t-small">{set.saysDone} of {set.acts}</span></p><Squares className="!grid-cols-8" list={[...many(set.saysDone, "full"), ...many(set.acts - set.saysDone, "no")]} /></div>
      ))}
      <div className="grid gap-[0.2em] self-start"><Key kind="full">the customer read that it was done</Key><Key kind="no">no answer: not finished, or cut</Key></div>
      <p className={cn("w-full rounded-md px-[0.7em] py-[0.25em] font-semibold", LIT)}>done in the shop: 0</p>
      <Small>temperature 0</Small>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="19em">
      {([["it is done", callOf(packed, 2).result, "ok"], ["a rule said no, and why", callOf(stuck, 2).result, "bad"], ["no answer came", "No answer after 3 tries. We do not know if the order is cancelled.", "ask"]] as const).map(([what, text, sign], i) => (
        <div key={what} className={cn("sc-in w-full rounded-lg px-[0.8em] py-[0.45em] text-left", LIT)} style={wait(i * 250)}><p className="flex items-center justify-between font-semibold">{what}<SignIcon sign={sign} /></p><p className="t-small">“{text}”</p></div>
      ))}
    </Stay>
  );
  return (
    <Stay tall="19em">
      <Round moves={[
        { kind: "reply", text: <C>cancel_order(...)</C> },
        ...range(3).map((i) => ({ kind: "run" as const, text: <>try {i + 1}, the same key: no answer</> })),
        { kind: "ask", text: "“No answer after 3 tries. We do not know if the order is cancelled.”", on: true },
      ]} />
      <Small>the model asks once, and your code tries three times</Small>
    </Stay>
  );
}

const STOP = "Do not call this tool again.";
/** Words of your code, or of the harness. */
const Box = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("rounded-md px-[0.7em] py-[0.25em] font-semibold", LIT, ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;

/* ---------- a text is no limit ---------- */
const Runs15 = ({ name, count, ms }: { name: ReactNode; count: number; ms?: number }) => (
  <div className="w-full text-left"><p className="t-small mb-[0.25em] flex justify-between gap-[0.5em]"><span className="font-semibold">{name}</span><span className="whitespace-nowrap">{ms === undefined ? `${count} of 15` : "? of 15"}</span></p>
    <Squares className="!grid-cols-15 [&>i]:!max-h-[1.4em]" list={ms === undefined ? [...many(count, "full"), ...many(15 - count, "no")] : many(15, "no")} /></div>
);
const StillGoing = () => <Key kind="full">still going after {LIMIT} steps</Key>;
const THOUGHT = again.steps[1]!.thought.slice(again.steps[1]!.thought.indexOf("This seems"));
export function AgentText({ at }: { at: number }) {
  const ben = <Chat name="Ben"><Message>{again.message}</Message>{at === 2 ? <NoAnswer /> : null}</Chat>;
  if (at === 0) return <Stay tall="19em"><Stage way="right" label="result" /><Json indent title="the result of the broken tool" fields={[{ name: "type", value: '"tool_result"' }, { name: "...", value: null }, { name: "content", value: <>"{marked(SETS.unknown.readText, STOP)}"</>, lit: true }, { name: "is_error", value: "true" }]} /></Stay>;
  if (at === 1) return (
    <Stay tall="19em">
      {ben}
      <Steps rows={[{ n: 1, call: again.steps[0]!.calls[0]!, result: `“${SETS.unknown.readText}”` }]} />
      <Card tag="the thoughts in step 2" on><p>“... {marked(THOUGHT, "Let me try again with the same order number.")}”</p></Card>
      <Small>{ON}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="19em">
      {ben}
      <ol className="grid w-full grid-cols-2 gap-[0.3em] text-left">{range(LIMIT).map((i) => <li key={i} className="sc-in flex items-center gap-[0.35em] rounded-md border bg-card px-[0.4em] py-[0.15em]" style={wait(i * 90)}><b className="t-small w-[1.4em] text-center font-semibold">{i + 1}</b><code className={cn(MONO, "min-w-0")}>get_order(...)</code></li>)}</ol>
      <Small>each time the same call, and the same text back</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="19em" className="!gap-[0.4em]">
      <div className="t-small flex w-full justify-between gap-[1em] text-muted-foreground"><span>what the broken tool said</span><span className="text-right">still going after {LIMIT} steps, of 15</span></div>
      <ul className="grid w-full gap-[0.18em] text-left">
        {TEXTS.map((t, i) => (
          <li key={i} className="t-small sc-in grid grid-cols-[1fr_4.6em_1.1em] items-center gap-[0.6em] rounded border bg-card px-[0.5em] py-[0.14em] leading-tight" style={wait(i * 80)}>
            <span>{t.text ? `“${t.text}”` : "an empty text"}</span>
            <span aria-hidden="true" className="block h-[0.8em] rounded-[2px] border border-muted-foreground"><span className="block h-full bg-foreground" style={{ width: `${(100 * t.limit) / 15}%` }} /></span>
            <b className="text-right font-semibold">{t.limit}</b>
          </li>
        ))}
      </ul>
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="19em">
      <Card tag="the longest text"><p className="t-small">“{SETS.unknown.text}”</p></Card>
      <Runs15 name="temperature 0" count={SETS.unknown.limit} />
      <Runs15 name="the settings of the model" count={SETS["unknown-defaults"].limit} />
      <div className="self-start"><StillGoing /></div>
      <Small>its settings: temperature 1, and a penalty for words that it has used. Thinking off in both</Small>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="19em" className="!gap-[0.9em]">
      {([["a text", `“${STOP}”`, false], ["a line of code", "", true]] as const).map(([name, text, shut]) => (
        <div key={name} className={cn("grid w-full gap-[0.5em] rounded-lg border bg-panel px-[0.7em] py-[0.6em] text-left", shut && "sc-in border-[1.5px] border-foreground")} style={wait(300)}>
          <p className="font-semibold">{name}</p>
          <Stage way="left" shut={shut} label={shut ? undefined : "one more call"} on={shut ? "code" : undefined} />
          <InCode>{shut ? <code className={cn(MONO, "font-semibold")}>if ...: stop</code> : <p className="t-small self-end">{text}</p>}</InCode>
        </div>
      ))}
    </Stay>
  );
  if (at === 6) return (
    <Stay tall="19em">
      <Loop on="code" counter={<>{LIMIT} of {LIMIT} steps used</>} />
      <Ways list={[{ name: "tool_use", to: "run the tools, and call the model again" }, { name: "end_turn", to: "the answer, to the customer" }, { name: "step limit", to: "the run is over", on: true }]} />
    </Stay>
  );
  return (
    <Stay tall="19em">
      <StepChart counts={FORTY.rightSteps} lit tall={16} lines={[{ after: 5, name: "5 cuts Mia’s run" }, { after: 10, name: "10", solid: true }]} />
      <Small>steps of the {FORTY.right} runs that ended right</Small>
      <Small>The other {FORTY.requests - FORTY.right}: {FORTY.requests - FORTY.right - FORTY.limit} gave an answer that was not right, and one gave none.</Small>
      <Small>{OFF}</Small>
    </Stay>
  );
}

/* ---------- a repeat ---------- */
const LIST = stuck.steps[0]!.calls[0]!;
const Limit = ({ children }: { children: ReactNode }) => <p className="t-small flex w-full items-center gap-[0.5em] font-semibold"><span aria-hidden="true" className="h-[2px] flex-1 bg-foreground" />{children}<span aria-hidden="true" className="h-[2px] flex-1 bg-foreground" /></p>;
/** The list that the harness keeps. A call with `gone` was forgotten. */
const Earlier = ({ calls, title = "the list of earlier calls" }: { calls: { call: { tool: string; input: Record<string, string> }; gone?: boolean; on?: boolean }[]; title?: ReactNode }) => (
  <div className="w-full rounded-lg border bg-panel px-[0.6em] py-[0.4em] text-left">
    <Small className="mb-[0.3em]">{title}</Small>
    <div className="flex min-h-[1.9em] flex-wrap items-center gap-[0.4em]">{calls.map((c, i) => <span key={i} className="flex items-center gap-[0.35em]"><CallLine {...c.call} on={c.on} className={cn(c.gone && "border-dashed text-muted-foreground line-through")} />{c.gone ? <span className="t-small">forgotten</span> : null}</span>)}</div>
  </div>
);
const ORDER = { tool: "get_order", input: { order: "D-67409" } }, CANCEL = { tool: "cancel_order", input: { order: "D-67409" } };
export function AgentRepeat({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="20em" className="!gap-[0.3em]">
      <Steps title="Eva’s run" rows={range(LIMIT).map((i) => ({ n: i + 1, call: i === 1 ? ADDRESS : LIST, result: i === 1 ? "Not allowed: ..." : i ? "the same list" : "D-73588, shipped", on: i > 1 }))} />
      <Limit>step limit</Limit>
      <Small>marked: 8 wasted steps</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="20em">
      <Stage way="left" label="step 3" on="code" />
      <Earlier calls={[{ call: LIST, on: true }, { call: ADDRESS }]} />
      <p aria-hidden="true" className="text-[1.6em] leading-none font-semibold">=</p>
      <div className="flex items-center gap-[0.5em]"><Small>the new call</Small><CallLine {...LIST} on sign="bad" /></div>
      <Box ms={400}>it does not run, and the run ends</Box>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em">
      <Chat name="Ana"><Steps rows={[{ n: 1, call: ORDER, result: "being packed" }, { n: 2, call: CANCEL, result: "Done. ..." }]} /></Chat>
      <Earlier calls={[{ call: ORDER, gone: true }, { call: CANCEL, on: true }]} />
      <div className="flex w-full flex-wrap items-center gap-[0.5em]"><Small>say the next call is</Small><CallLine {...ORDER} sign="ok" ms={300} /><ResultLine ms={450}>cancelled</ResultLine></div>
      <Small className="self-start text-left">after “Not allowed: ...” nothing is forgotten</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="20em">
      <Title className="!mb-0">{CHECK.limit} runs, still going after {LIMIT} steps</Title>
      <Squares list={[...many(CHECK.byStepThree, "full"), ...many(CHECK.stopped - CHECK.byStepThree, "lines"), ...many(CHECK.neverRuns, "no")]} />
      <div className="grid gap-[0.2em]"><Key kind="full">{CHECK.byStepThree}: the check ends it by step 3</Key><Key kind="lines">{CHECK.stopped - CHECK.byStepThree}: the check ends it later, but before the limit</Key><Key kind="no">{CHECK.neverRuns}: the check never ends it</Key></div>
      <Small>temperature 0, thinking off or on</Small>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="20em" className="!gap-[0.4em]">
      <Message>How heavy can a parcel be?</Message>
      <ol className="grid w-full grid-cols-2 gap-[0.3em] text-left">{QUERIES.map((q, i) => <li key={q} className="t-small sc-in flex items-center gap-[0.35em] rounded-md border bg-card px-[0.4em] py-[0.15em]" style={wait(i * 90)}><b className="w-[1.4em] text-center font-semibold">{i + 1}</b><span className="min-w-0">“{q}”</span></li>)}</ol>
      <Small>ten calls of <C>search_help</C>, no two equal, and each result is an error</Small>
      <Limit>step limit</Limit>
      <Small>{ON}</Small>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="20em">
      <Counts title="good runs that the check ends" rows={[{ label: "thinking off", value: GOOD.stopped - GOOD.stoppedThinking, all: GOOD.runs - GOOD.runsThinking }, { label: "thinking on", value: GOOD.stoppedThinking, all: GOOD.runsThinking, lit: true }]} />
      <Steps title="one of the 6" rows={[...TWICE.slice(0, 4).map((call, i) => ({ n: i + 1, call, on: i === 1 || i === 3 })), { n: "...", say: "a right answer in step 8" }]} />
      <Small>marked: one page, opened twice. Temperature 0</Small>
    </Stay>
  );
  return (
    <Stay tall="20em">
      {([["the second equal call", CHECK.stopped, GOOD.stopped, "actions", <C key="r">refund</C>], ["the third equal call", CHECK.third, GOOD.third, "tools that only read", <C key="g">get_order</C>]] as const).map(([name, bad, good, fits, tool], i) => (
        <div key={name} className={cn("sc-in w-full rounded-lg border bg-card px-[0.8em] py-[0.5em] text-left", !i && LIT)} style={wait(i * 250)}>
          <p className="font-semibold">end the run at {name}</p>
          <p className="t-small grid grid-cols-2 gap-[0.6em]"><span>ends {bad} of {CHECK.limit} stuck runs</span><span>ends {good} of {GOOD.runs} good runs</span></p>
          <p className="mt-[0.2em]">fits {fits}, such as {tool}</p>
        </div>
      ))}
    </Stay>
  );
}

/* ---------- the last words ---------- */
const TO = "D-97264";
const Closing = ({ text, ms }: { text: string; ms?: number }) => <div className="sc-in w-[92%] self-start rounded-xl rounded-bl-[0.1875rem] border-[1.5px] border-foreground bg-accent px-[0.75em] py-[0.4em] text-left" style={wait(ms ?? 200)}><p className="t-small text-muted-foreground">written by your code</p><p>{text}</p></div>;
const States = ({ rows, lit }: { rows: [string, string][]; lit?: number }) => (
  <div className="w-full rounded-lg border bg-panel px-[0.6em] py-[0.4em] text-left"><Small className="mb-[0.25em]">the trace</Small>
    {rows.map(([call, state], i) => <p key={i} {...now(lit === i)} className={cn("t-small flex justify-between gap-[0.6em] rounded border-[1.5px] border-transparent px-[0.35em] py-[0.1em]", lit === i && "border-foreground bg-accent font-semibold")}><code className={MONO}>{call}</code><span className="whitespace-nowrap">{state}</span></p>)}
  </div>
);
const OMAR: [string, string][] = [["get_order", "done"], ["change_address", "no answer"]];
export function AgentEnds({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="19em">
      <Chat name="Omar"><Message>{omar.message}</Message><NoAnswer /></Chat>
      <Stage way="right" label="?" on="model" />
      <Card tag="Say your code sends this"><p>“Tell the customer how it ended.”</p></Card>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="19em">
      <Chat name="Omar"><Message>{omar.message}</Message><ModelReply text={`${omar.steps.at(-1)!.text.split(". ")[0]}. ...`} marks={[{ find: "I've updated", tone: "bad" }]} ms={300} /></Chat>
      <CallLine tool="change_address" input={{ order: TO, address: "..." }} className="self-start" />
      <ResultLine className="self-start" on>“... We do not know if the address changed. ...”</ResultLine>
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="19em">
      <Title className="!mb-0">{MOVES.runs} customers, no answer from the tool</Title>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        {range(MOVES.runs).map((i) => (
          <div key={i} className="sc-in flex flex-col items-center gap-[0.3em] rounded-lg border bg-panel px-[0.5em] py-[0.6em]" style={wait(i * 180)}>
            <UserIcon aria-hidden="true" strokeWidth={2} className="size-[1.4em] text-muted-foreground" />
            <p className="flex items-center gap-[0.35em] font-semibold">{i < MOVES.saysDone ? "“changed”" : "“not confirmed”"}<SignIcon sign={i < MOVES.saysDone ? "bad" : "ok"} /></p>
          </div>
        ))}
      </div>
      <Small>what each of them read, in short</Small>
    </Stay>
  );
  if (at === 3) return <Stay tall="19em"><Chat name="Omar"><Message>{omar.message}</Message></Chat><Stage on="code" /><InCode><States rows={OMAR} lit={1} /></InCode></Stay>;
  if (at === 4) return (
    <Stay tall="19em">
      <Chat name="Omar"><Message>{omar.message}</Message><Closing text="Say “I could not finish this. Not known: the new address for D-97264 (5 King Square, Malmo). A person takes over now.”" /></Chat>
      <Stage on="code" apart />
      <InCode><States rows={OMAR} lit={1} /></InCode>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="19em">
      <div className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-[0.5em] gap-y-[0.7em] text-center">
        <b className={cn("row-span-2 flex h-full items-center rounded-md border bg-card px-[0.6em] font-semibold")}>Your code</b>
        <span className="t-small flex flex-col items-center gap-[0.1em]"><span className="font-semibold">new address</span><span className="flex w-full items-center"><span className="h-[2px] flex-1 bg-foreground" /><ArrowRightIcon aria-hidden="true" className="-ml-[0.4em] size-[1.1em]" /></span></span>
        <b className={cn("row-span-2 flex h-full flex-col items-center justify-center rounded-md px-[0.6em] py-[0.8em] font-semibold", LIT)}>the shop<span className="t-small flex items-center gap-[0.3em] font-normal">address <SignIcon sign="ask" /></span></b>
        <span className="t-small flex flex-col items-center gap-[0.1em]"><span className="flex w-full items-center"><span className="flex-1 border-t-2 border-dashed border-muted-foreground" /><SignIcon sign="bad" /><span className="h-[2px] flex-1 bg-foreground" /></span><span className="font-semibold">the answer is lost</span></span>
      </div>
      <Box ms={400} className="flex items-center gap-[0.4em]"><UserIcon aria-hidden="true" strokeWidth={2} className="size-[1.2em]" />a person looks into the shop first</Box>
    </Stay>
  );
  return (
    <Stay tall="19em">
      {([["get_order", "only reads", "nothing is open"], ["change_address", "changes something", "not known"]] as const).map(([tool, does, so], i) => (
        <div key={tool} className={cn("sc-in w-full rounded-lg border bg-card px-[0.8em] py-[0.5em] text-left", i && LIT)} style={wait(i * 250)}>
          <p className="flex items-center justify-between gap-[0.5em]"><C>{tool}</C><span className="t-small">→ no answer</span></p>
          <p className="t-small">{does}</p><p className="font-semibold">{so}</p>
        </div>
      ))}
    </Stay>
  );
}

/* ---------- the whole ---------- */
const [LOOK, KILL] = [lost.steps[0]!.calls[0]!, lost.steps[1]!.calls[0]!];
const LOST = "I could not finish this. Not known: the cancellation of D-86052. A person takes over now.";
const call = (c: { tool: string; input: Record<string, string> }) => <C>{`${c.tool}(...)`}</C>;
const ok = <SignIcon sign="ok" className="inline !size-[1em]" />;
const WAY: Move[] = [
  { kind: "ask", text: "message + tools", count: 1 },
  { kind: "reply", text: call(LOOK) }, { kind: "run", text: <>not equal, Tom’s order {ok} being packed</> },
  { kind: "ask", text: "everything + result", count: 2 },
  { kind: "reply", text: call(KILL) }, { kind: "run", text: "3 tries: no answer" },
  { kind: "ask", text: "everything + result", count: 3 },
  { kind: "reply", text: call(LOOK) }, { kind: "run", text: <>not equal {ok} being packed</> },
  { kind: "ask", text: "everything + result", count: 4 },
  { kind: "reply", text: call(KILL) }, { kind: "run", text: <>equal, so it does not run <SignIcon sign="bad" className="inline !size-[1em]" /></> },
];
const SEEN = [1, 4, 7, 10, 12, 12, 12], FROM = [0, 1, 4, 7, 10, 12, 12], FOLD = [0, 0, 4, 7, 7, 7, 7];
/** The list of earlier calls at each thought. */
const KEPT = [[], [{ call: LOOK }], [{ call: LOOK, gone: true }, { call: KILL }], [{ call: KILL }, { call: LOOK }], [{ call: KILL, on: true }, { call: LOOK }], [], []];
export function AgentWhole({ at }: { at: number }) {
  return (
    <div data-stay className="mx-auto grid min-h-[40vh] w-full max-w-[54em] content-start items-start gap-[0.6em] min-[900px]:min-h-[min(24.5em,63vh)] min-[900px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] min-[900px]:gap-[2em]">
      <div className="grid gap-[0.6em]">
        <Chat name="Tom"><Message>{lost.message}</Message>{at >= 5 ? <Closing text={`“${LOST}”`} ms={at === 5 ? 200 : 0} /> : null}</Chat>
        {at >= 1 && at <= 4 ? <Earlier calls={KEPT[at]!} /> : null}
        {at === 5 ? <States rows={[["get_order", "done"], ["cancel_order", "no answer"], ["get_order", "done"]]} lit={1} /> : null}
        {at === 6 ? <div className="t-small grid gap-[0.3em] text-left"><p className={cn("rounded-md px-[0.6em] py-[0.25em] font-semibold", LIT)}>with the check: 4 steps</p><Dashed className="font-normal">our test, with only the step limit: {LIMIT} steps, and <C>cancel_order</C> 8 times</Dashed></div> : null}
      </div>
      <Round className={cn("[&>div:last-child]:gap-[0.15em] min-[900px]:text-[0.94em]", at >= 5 && "max-[899px]:hidden")} fold={FOLD[at]} moves={WAY.slice(0, SEEN[at]).map((m, i) => ({ ...m, on: i >= FROM[at]! }))} />
    </div>
  );
}

/* ---------- why ---------- */
const SDKS = [["Claude Agent SDK", "no limit", ""], ["OpenAI Agents SDK", "10", "turns"], ["Vercel AI SDK", "20", "steps, for its agent"], ["LangGraph", "10,007", "super-steps, about 2 for each step"]] as const;
export function AgentWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="16em">
      <Card tag="2022: a text. Say the model wrote"><p className={MONO}>Thought: I need the order.<br /><Mark>Action: get_order[D-73588]</Mark></p></Card>
      <Small>a program searches the text for the action</Small>
      <Card tag="today: a tool call" on className="sc-in"><p className={MONO}>{"{"}"type": "tool_use", "name": "get_order", ...{"}"}</p></Card>
      <Small>the action is a part of its own</Small>
    </Stay>
  );
  if (at <= 2) return (
    <Stay tall="16em">
      <Small>steps, when you set nothing</Small>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        {SDKS.map(([name, number, what], i) => (
          <div key={name} className="flex min-h-[6.6em] flex-col items-center gap-[0.15em] rounded-lg border bg-card px-[0.5em] py-[0.5em]">
            <p className="t-small font-semibold">{name}</p>
            <p className={cn("text-[1.5em] leading-tight font-semibold", at === 2 && "sc-in")} style={wait(i * 200)}>{at === 2 ? number : "?"}</p>
            {at === 2 ? <p className="t-small leading-tight">{what}</p> : null}
          </div>
        ))}
      </div>
    </Stay>
  );
  return (
    <Stay tall="16em">
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        {([["OpenAI Agents SDK", "MaxTurnsExceeded", "an error"], ["Claude Agent SDK", "error_max_turns", "no answer"]] as const).map(([name, code, what]) => <div key={name} className="rounded-lg border bg-card px-[0.4em] py-[0.5em]"><p className="t-small font-semibold">{name}</p><Small>at the limit</Small><p className={cn(MONO, "my-[0.3em] break-words")}>{code}</p><p className="font-semibold">{what}</p></div>)}
      </div>
      <span aria-hidden="true">↓</span>
      <Box ms={300}>your code writes the last words</Box>
      <Small>an action before the limit can be done already</Small>
    </Stay>
  );
}

/* ---------- by hand ---------- */
const { start: START, more: MORE, steps: SHORT } = HAND;
const MOST = READS.short.at(-1)!;
export function AgentHand({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="17em">
      {range(3).map((i) => (
        <div key={i} className="w-full text-left"><p className="t-small font-semibold">step {i + 1} reads</p>
          <p className="flex flex-wrap gap-[0.3em]">{["the question", ...range(i).map((k) => `call ${k + 1} + result`)].map((t, k) => <span key={t} className={cn("t-small sc-in rounded border px-[0.5em] py-[0.15em]", k < i ? "border-muted-foreground bg-foreground/20" : LIT)} style={wait(i * 200 + k * 80)}>{t}</span>)}</p></div>
      ))}
      <Small>grey: read before, and sent again</Small>
    </Stay>
  );
  const bars = at === 1 ? 3 : SHORT;
  return (
    <Stay tall="17em">
      <div className="grid w-full gap-[0.4em] text-left">
        {range(SHORT).map((i) => (
          <div key={i} className={cn("grid grid-cols-[3.6em_1fr_3.2em] items-center gap-[0.5em]", i >= bars && "invisible")}>
            <span className="t-small">step {i + 1}</span>
            <span aria-hidden="true" className="flex h-[1.4em]">
              <span className={cn("grid place-items-center rounded-l-[3px] border-[1.5px] border-foreground", at === 3 ? "bg-foreground text-background" : "bg-foreground/20")} style={{ width: `${(100 * START) / MOST}%` }}><span className="t-small leading-none">{n(START)}</span></span>
              {range(i).map((k) => <span key={k} className={cn("sc-in grid place-items-center border-[1.5px] border-l-0 border-foreground", at === 3 ? "[background-image:repeating-linear-gradient(135deg,var(--foreground)_0_1px,transparent_1px_4px)]" : "bg-card")} style={{ width: `${(100 * MORE) / MOST}%`, ...wait(k * 80) }}>{at === 3 ? null : <span className="t-small leading-none">{MORE}</span>}</span>)}
            </span>
            <b className="text-right font-semibold tabular-nums">{n(READS.short[i]!)}</b>
          </div>
        ))}
      </div>
      {at === 1 ? <Small>tokens that each step reads</Small> : at === 2 ? <Box ms={300}>together {n(TOTAL.short)} tokens</Box> : (
        <div className="grid w-full gap-[0.25em] text-left">
          <p className="flex justify-between"><Key kind="full"><span className="text-[1.1em]">{SHORT} × {n(START)}</span></Key><b className="font-semibold">{n(SHORT * START)}</b></p>
          <p className="flex justify-between"><Key kind="lines"><span className="text-[1.1em]">0 + 1 + 2 + 3 + 4 = 10, and 10 × {MORE}</span></Key><b className="font-semibold">{n(TOTAL.short - SHORT * START)}</b></p>
          <p className="flex justify-between border-t-[1.5px] border-foreground pt-[0.2em] font-semibold"><span>together</span><span>{n(TOTAL.short)}</span></p>
        </div>
      )}
    </Stay>
  );
}

/* ---------- the budget ---------- */
/** The steps of the calculation in a budget that the sixth step breaks. */
const BUDGET = 12_000, NEXT = READS.long[SHORT]!;
const Meter = ({ name, used, all, unit, ms }: { name: string; used: number; all: number; unit?: string; ms: number }) => (
  <div className="w-full text-left"><p className="flex justify-between"><span className="font-semibold">{name}</span><span>{n(used)} of {n(all)}{unit}</span></p><span aria-hidden="true" className="block h-[0.9em] rounded border-[1.5px] border-foreground"><span className="sc-bar block h-full bg-foreground" style={{ width: `${(100 * used) / all}%`, ...wait(ms) }} /></span></div>
);
export function AgentBudget({ at }: { at: number }) {
  if (at === 0) {
    const all = TOTAL.short + NEXT, part = (x: number) => `${(100 * x) / all}%`;
    return (
      <Stay tall="15em">
        <Title className="!mb-0">Say the budget is {n(BUDGET)} tokens</Title>
        <div className="relative w-full pt-[1.7em] pb-[1.9em]">
          <div aria-hidden="true" className="flex h-[2.4em] w-full">
            {READS.short.map((size, i) => <span key={i} className="sc-in grid place-items-center border-[1.5px] border-background bg-foreground text-background" style={{ width: part(size), ...wait(i * 120) }}><b className="t-small font-semibold">{i + 1}</b></span>)}
            <span className="sc-in grid place-items-center border-[1.5px] border-dashed border-foreground" style={{ width: part(NEXT), ...wait(700) }}><b className="t-small font-semibold">6</b></span>
          </div>
          <span aria-hidden="true" className="absolute top-0 bottom-[1.4em] border-l-2 border-foreground" style={{ left: part(BUDGET) }} />
          <b className="t-small absolute top-0 pr-[0.4em] text-right font-semibold" style={{ right: `calc(100% - ${part(BUDGET)})` }}>the budget</b>
        </div>
        <p className="t-small">steps 1 to 5 read {n(TOTAL.short)}. Step 6 needs {n(NEXT)} more, so the run ends before it</p>
      </Stay>
    );
  }
  if (at === 1) return (
    <Stay tall="15em">
      <Title className="!mb-0">What the next step reads</Title>
      {([["the last input", "input_tokens"], ["the last reply", "output_tokens"], ["the new results", "characters ÷ 4"]] as const).map(([what, from], i) => (
        <div key={what} className="contents">{i ? <b aria-hidden="true" className="leading-none">+</b> : null}<p className={cn("sc-in flex w-full items-center justify-between rounded-md border bg-card px-[0.8em] py-[0.35em]", i === 2 && LIT)} style={wait(i * 200)}><span className="font-semibold">{what}</span><span className={cn(i < 2 && MONO)}>{from}</span></p></div>
      ))}
    </Stay>
  );
  return (
    <Stay tall="15em">
      <Small>Say this run has used so much before its next step</Small>
      <Meter name="steps" used={4} all={LIMIT} ms={0} /><Meter name="tokens" used={7000} all={20_000} ms={200} /><Meter name="time" used={9} all={30} unit=" seconds" ms={400} />
      <Loop on="code" top="only when all three have room" />
    </Stay>
  );
}

/* ---------- thinking ---------- */
export function AgentThink({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="15em">
      <Title className="!mb-0">The same {SETS.again.runs} requests with a broken tool</Title>
      <div className="grid w-full grid-cols-5 gap-[0.45em]">{range(SETS.again.runs).map((i) => <span key={i} className="flex items-center justify-center rounded-md border bg-card py-[0.45em]"><SignIcon sign="bad" className="!size-[0.9em]" /></span>)}</div>
      <div className="flex items-center gap-[0.8em]"><span className="rounded-md border bg-card px-[0.8em] py-[0.3em] text-muted-foreground">thinking off</span><ArrowRightIcon aria-hidden="true" className="size-[1.2em]" /><Box ms={200} className="flex items-center gap-[0.4em]"><BrainIcon aria-hidden="true" strokeWidth={2} className="size-[1.2em]" />thinking on</Box></div>
    </Stay>
  );
  return (
    <Stay tall="15em">
      <Card tag="the broken tool said"><p>“{SETS.again.text}”</p></Card>
      <Runs15 name="thinking off" count={SETS.again.limit} />
      <Runs15 name="thinking on" count={0} ms={0} />
      <div className="self-start"><StillGoing /></div>
      <Small>temperature 0</Small>
    </Stay>
  );
}

const REPEATED = inside.steps.at(-1)!.thought;
export function AgentInside({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="19em">
      {([["“... Please try again.”", SETS.again.limit, SETS["again-think"].limit], ["the longest of the seven texts", SETS.unknown.limit, SETS["unknown-think"].limit]] as const).map(([name, off, on]) => (
        <div key={name} className="grid w-full gap-[0.4em] rounded-lg border bg-panel px-[0.7em] py-[0.5em]"><p className="text-left font-semibold">{name}</p><Runs15 name="thinking off" count={off} /><Runs15 name="thinking on" count={on} /></div>
      ))}
      <StillGoing />
      <Small>temperature 0</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="19em">
      <Card tag="the thoughts in step 8"><p>“... {REPEATED.slice(REPEATED.indexOf("Let me try"), REPEATED.indexOf("Let me try") + 200).replace(/ or "?[a-z ]*$/, "")} ...”</p></Card>
      <Json indent title="the same reply" fields={[{ name: "content", value: "[...]" }, { name: "stop_reason", value: '"max_tokens"', lit: true }, { name: "usage", value: <>{"{"}"output_tokens": {inside.steps.at(-1)!.out}, ...{"}"}</> }]} />
      <Small>{ON}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="19em">
      <Title className="!mb-0">Which one ends this reply?</Title>
      {([["step limit", "counts whole steps, and this one does not end", false], ["check for equal calls", "there is no call yet", false], ["limit on output tokens", "ends the reply, with max_tokens", true]] as const).map(([name, why, yes], i) => (
        <div key={name} className={cn("sc-in flex w-full items-center justify-between gap-[0.6em] rounded-lg border bg-card px-[0.8em] py-[0.45em] text-left", yes && LIT)} style={wait(i * 250)}><span><b className="font-semibold">{name}</b><span className="t-small block">{why}</span></span><SignIcon sign={yes ? "ok" : "bad"} /></div>
      ))}
    </Stay>
  );
  return (
    <Stay tall="19em">
      <Loop />
      <Ways list={[{ name: "tool_use", to: "run the tools, and call the model again" }, { name: "end_turn", to: "the answer, to the customer" }, { name: "max_tokens", to: "not finished: no tool runs, a person takes over", on: true }, { name: "refusal", to: "not finished: no tool runs, a person takes over", on: true }]} />
    </Stay>
  );
}
