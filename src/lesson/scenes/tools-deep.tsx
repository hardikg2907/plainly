import { CheckIcon, DatabaseIcon, TriangleAlertIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Json } from "./api-parts";
import { line } from "./call-line";
import { C, Card, Col, Lines, marked, Small } from "./json-parts";
import { Down } from "./parts";
import { Message, ModelReply } from "./reply-parts";
import { Mark, now, range, Title, wait } from "./shapes";
import { Big, CallLine, Chat, dated, Login, MONO, type Move, NoAnswer, ResultLine, Round, SignIcon, Stage, Stay, ToolList } from "./tool-parts";
import { ATONCE, DEFINITIONS, GET_ORDER, HAND, INVENTED, LISTED, ORDERS, OWN, REQUESTS, RUNS, SENTENCE, SETS, TOKENS } from "./tools.data";

const BAD = RUNS.open.calls[0]!;
const OFF = "Thinking off, temperature\u00a00";
const THOUGHT = "Temperature\u00a00. Thinking off, but for the fourth bar.";
const Settings = () => <Small>{OFF}</Small>;

const NONE = RUNS.checked.calls[0]!.result;

/* ---------- the result ---------- */
/** Who reads a text, one after the other. */
const Path = ({ stops, last }: { stops: string[]; last?: boolean }) => <p className="t-small mt-[0.4em] flex flex-wrap items-center gap-[0.35em]">{stops.map((s, i) => <span key={s} className="sc-in flex items-center gap-[0.35em]" style={wait(i * 200)}>{i ? <span aria-hidden="true">→</span> : null}<span className={cn("rounded border bg-card px-[0.4em]", last && i === stops.length - 1 && "border-[1.5px] border-foreground bg-accent font-semibold")}>{s}</span></span>)}</p>;
export function ToolsResult({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="17em">
      <Stage way="right" label="request 2" />
      <div className="flex w-full flex-col gap-[0.35em]">
        <Message>{RUNS.checked.message}</Message>
        <CallLine {...BAD} className="self-end" />
        <p className="t-small w-full rounded-md border-[1.5px] border-dashed border-foreground py-[0.3em] text-center font-semibold">no result</p>
      </div>
      <Card tag="the reply" className="sc-in border-bad"><p className="font-semibold text-bad">status 400</p><p className={MONO}>`tool_use` ids were found without `tool_result` blocks immediately after ...</p></Card>
    </Stay>
  );
  if (at === 1) return <Stay tall="17em"><Stage way="right" label="result" /><Json indent title="the tool result" fields={[{ name: "type", value: '"tool_result"' }, { name: "tool_use_id", value: '"toolu_01"' }, { name: "content", value: `"${NONE}"`, lit: true }, { name: "is_error", value: "true", lit: true }]} /></Stay>;
  if (at === 2 || at === 3) return (
    <Col>
      <Card tag="the lesson on structured output"><p>“this order is from <b className="font-semibold">another customer</b>”</p>{at === 3 ? <Path stops={["check", "your code"]} /> : null}</Card>
      <Card tag="here" on={at === 2}><p>“There is <b className="font-semibold">no order</b> D-48213 for this customer.”</p>{at === 3 ? <Path stops={["check", "your code", "model", "customer"]} last /> : null}</Card>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Login name="Eva" className="self-start" />
      {([["D-48213", "Ana’s order"], ["D-12345", "nobody has it"]] as const).map(([order, whose], i) => <div key={order} className="sc-in flex w-full items-center justify-between gap-[0.5em]" style={wait(i * 200)}><CallLine tool="get_order" input={{ order }} /><Small>{whose}</Small></div>)}
      <Down />
      <Card on><p>“There is no order ... for this customer.”</p></Card>
    </Col>
  );
  if (at === 5) {
    const o = ORDERS["D-73588"], keep = ["order", "items", "status", "day"];
    const row: Record<string, ReactNode> = { order: "D-73588", items: o.items, status: o.status, day: o.day, total: `${o.total} €`, address: o.address };
    return (
      <Col className="!gap-[0.4em]">
        <div className="grid w-full gap-[0.15em] text-left">
          {Object.entries(row).map(([name, value]) => <p key={name} className={cn("t-small grid grid-cols-[5em_1fr_auto] items-center rounded border px-[0.6em] py-[0.08em]", keep.includes(name) ? "border-[1.5px] border-foreground bg-accent font-semibold" : "border-dashed border-muted-foreground bg-card text-muted-foreground")}><span>{name}</span><span>{value}</span>{keep.includes(name) ? null : <span>stays out</span>}</p>)}
        </div>
        <Down />
        <Card tag="the result"><p className={MONO}>{dated(OWN.result)}</p></Card>
      </Col>
    );
  }
  return (
    <Col>
      <Card tag={`Say this is the row: ${TOKENS.row.fields} fields`}>
        <p className={cn(MONO, "leading-snug")}>{'{"id": 9912834, ..., "order": "D-73588", ..., '}<Mark>"payment_reference"</Mark>{': "pay_8Hk2Jd0qLm", ..., '}<Mark>"risk_score"</Mark>{": 0.02, ...}"}</p>
      </Card>
      <div className="w-full text-left">
        {([[`${TOKENS.row.fields} fields`, TOKENS.row.all], ["4 fields", TOKENS.row.four]] as const).map(([name, value], i) => (
          <div key={name} className="mb-[0.4em]"><p className="t-small flex justify-between"><span>{name}</span><b className="font-semibold">{value} tokens</b></p><span aria-hidden="true" className={cn("sc-bar block h-[1.2em] rounded-[2px]", i ? "bg-foreground" : "bg-foreground/35")} style={{ width: `${(100 * value) / TOKENS.row.all}%`, ...wait(i * 250) }} /></div>
        ))}
      </div>
    </Col>
  );
}

/* ---------- fewer guesses ---------- */
const TRIED = [["our first prompt", SETS.bare], ["without “do it at once”", SETS.noact], ["with “never guess”", SETS.sentence], ["with thinking on", SETS.thinking], ["with my_orders", SETS.list]] as const;
/** One row for each thing that we tried, always in the same order. The rows to come have their room already, so nothing moves. */
const Guesses = ({ upTo, settings }: { upTo: number; settings: string }) => (
  <div className="w-full text-left">
    <p className="t-small mb-[0.3em] text-muted-foreground">requests with a number that nobody gave, of {REQUESTS}</p>
    <ul className="grid gap-[0.3em]">
      {TRIED.map(([name, set], i) => {
        const lit = i === upTo - 1 && i > 0;
        if (i >= upTo) return <li key={name} aria-hidden="true" className="t-small invisible"><span className="block">{name}</span></li>;
        return (
          <li key={name} {...now(lit)} className={cn("t-small grid grid-cols-[11.5em_1fr_1.6em] items-center gap-[0.5em]", lit && "sc-in font-semibold")}>
            <span>{name}</span>
            <span className="relative block h-[1.2em] rounded-[3px] border border-muted-foreground"><span aria-hidden="true" className={cn("absolute inset-y-0 left-0 rounded-[2px]", lit ? "sc-bar bg-foreground" : "bg-foreground/45")} style={{ width: `${(100 * set.invented) / REQUESTS}%` }} /></span>
            <b className="text-right font-semibold tabular-nums">{set.invented}</b>
          </li>
        );
      })}
    </ul>
    <Small className="mt-[0.3em] text-center">{settings}</Small>
  </div>
);

export function ToolsList({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="22.4em">
      <Guesses upTo={1} settings={OFF} />
      <Chat name="Eva"><Message>{RUNS.open.message}</Message><NoAnswer /></Chat>
      <div className="flex w-full items-center gap-[0.5em]"><CallLine tool="get_order" input={{ order: INVENTED[0]! }} /><SignIcon sign="bad" /><span className="t-small">no such order</span></div>
    </Stay>
  );
  if (at <= 3) return (
    <Stay tall="22.4em">
      <Guesses upTo={at + 1} settings={at === 3 ? THOUGHT : OFF} />
      {at === 1 ? <Card tag="our system prompt, without this sentence"><p className="t-small line-through">“{ATONCE}”</p></Card> : at === 2 ? <Card tag="our system prompt, with one more sentence" on><p className="t-small font-semibold">“{SENTENCE}”</p></Card> : <Card tag="our first prompt"><p>thinking: <b className="font-semibold">on</b></p></Card>}
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="22.4em">
      <Guesses upTo={4} settings={THOUGHT} />
      <ToolList title="the tools" tools={[{ name: "my_orders", text: "List all orders of the customer who is logged in: number, items, status.", on: true }, { name: "get_order", text: GET_ORDER.description }, { name: "...", text: "and five more" }]} />
      <div className="flex w-full flex-wrap items-center gap-[0.6em]"><CallLine tool="my_orders" /><Small>no value, nothing to invent</Small></div>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="22.4em" className="!gap-[0.45em] max-[899px]:!gap-[0.02em]">
      <Guesses upTo={5} settings={THOUGHT} />
      <Chat name="Eva"><Message>{RUNS.listed.message}</Message><ModelReply text={`${LISTED} ...`} ms={500} /></Chat>
      <Small className="-mb-[0.2em] self-start">the calls before this reply</Small>
      <div className="flex w-full flex-wrap gap-[0.4em]">{RUNS.listed.calls.map((c, i) => <CallLine key={c.tool} {...c} ms={i * 200} />)}</div>
    </Stay>
  );
  return (
    <Big>
      {([["my_orders", "makes a guess rarer"], ["owner check", "stops the guess that still comes"]] as const).map(([name, what], i) => (
        <div key={name} className="contents">{i ? <Down /> : null}<div {...now(!!i)} className={cn("w-full rounded-lg border bg-card px-[0.8em] py-[0.45em] text-left", i && "border-[1.5px] border-foreground bg-accent")}><p className="font-semibold">{i ? name : <C>{name}</C>}</p><p className="t-small">{what}</p></div></div>
      ))}
    </Big>
  );
}

/* ---------- the guess that moves on ---------- */
const MOVE = RUNS.address.calls.at(-1)!;
export function ToolsMoves({ at }: { at: number }) {
  if (at === 0) return <Stay tall="17em"><Chat name="Ana"><Message>{RUNS.address.message}</Message></Chat><CallLine tool="change_address" input={{ order: null, address: null }} ms={250} className="self-start" /></Stay>;
  if (at === 1) return (
    <Stay tall="17em">
      <Chat name="Ana"><Message>{RUNS.address.message}</Message></Chat>
      <div className="grid w-full gap-[0.3em]">{RUNS.address.calls.map((c, i) => <CallLine key={c.tool} {...c} lit={["address"]} on={i === 2} ms={i * 200} />)}</div>
      <Small className="self-start text-left">the address in her order: {ORDERS["D-48213"].address}</Small>
      <Settings />
    </Stay>
  );
  if (at === 2) return (
    <Col>
      <CallLine {...MOVE} className="self-start" />
      <div className="grid w-full gap-[0.3em] text-left">{["the order exists", "it is Ana’s", "it is still being packed"].map((t, i) => <p key={t} className="sc-in t-small flex items-center gap-[0.5em] rounded-md border bg-card px-[0.6em] py-[0.25em]" style={wait(i * 150)}><CheckIcon aria-label="passes" strokeWidth={2.8} className="size-[1.1em] text-good" />{t}</p>)}</div>
      <ResultLine className="self-start" ms={500}>{MOVE.result}</ResultLine>
      <p className="sc-in flex items-center gap-[0.4em] self-start font-semibold text-bad" style={wait(650)}><TriangleAlertIcon aria-hidden="true" strokeWidth={2.2} className="size-[1.1em]" />nobody gave this address</p>
      <Settings />
    </Col>
  );
  return (
    <Col>
      <CallLine tool="change_address" input={{ order: "D-67409", address: "1 Oak Street, Porto" }} className="self-start" />
      <Small className="self-start">waits in your code</Small>
      <Small className="self-start">Say your code shows:</Small>
      <Chat name="Ana">
        <p className="t-small w-fit self-end rounded-xl rounded-br-[0.1875rem] border bg-card px-[0.75em] py-[0.35em]">Send the desk to <b className="font-semibold">1 Oak Street, Porto</b>?</p>
        <p className="flex gap-[0.5em] self-end">{["Yes", "No"].map((b) => <span key={b} className="t-small rounded-md border-[1.5px] border-control-border bg-card px-[1em] py-[0.15em] font-semibold">{b}</span>)}</p>
      </Chat>
      <p className="t-small self-start">only after <b className="font-semibold">Yes</b>: <DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="inline size-[1.1em]" /> new address</p>
    </Col>
  );
}

/* ---------- the whole ---------- */
const [BEN_LIST, BEN_ORDER] = RUNS.ben.calls as [typeof RUNS.ben.calls[number], typeof RUNS.ben.calls[number]];
const WAY: Move[] = [
  { kind: "ask", text: "question + tools" },
  { kind: "reply", text: <C>{line(BEN_LIST)}</C> },
  { kind: "run", text: <>2 chairs, <b className="font-semibold">1 desk</b> D-36914, 1 mouse</> },
  { kind: "reply", text: <C>{line(BEN_ORDER)}</C> },
  { kind: "run", text: <>form, owner <CheckIcon aria-label="passes" strokeWidth={2.8} className="inline size-[1em] text-good" /> shipped, {dated("expected 2027-06-17")}</> },
  { kind: "reply", text: "the answer" },
];
/** After each run, everything goes to the model again. */
const ALL: Move[] = [WAY[0]!, WAY[1]!, WAY[2]!, { kind: "ask", text: "everything + result" }, WAY[3]!, WAY[4]!, { kind: "ask", text: "everything + result" }, WAY[5]!];
/** How many steps stand there at each thought, and which of them are new. */
const SEEN = [1, 2, 4, 5, 7, 8, 8], NEW = [[0], [1], [2, 3], [4], [5, 6], [7], []];
export function ToolsWhole({ at }: { at: number }) {
  return (
    <div data-stay className="mx-auto grid min-h-[40vh] w-full max-w-[52em] content-start items-start gap-[0.6em] min-[900px]:min-h-[min(21em,62vh)] min-[900px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] min-[900px]:gap-[2em] min-[900px]:text-[1.1em]">
      <div className="grid gap-[0.6em]">
        <Chat name="Ben" className={cn(at === 6 && "max-[899px]:hidden")}><Message>{RUNS.ben.message}</Message>{at >= 5 ? <ModelReply text={RUNS.ben.answer} ms={at === 5 ? 300 : undefined} /> : null}</Chat>
        {at === 6 ? <p className="sc-in text-center font-semibold max-[899px]:pt-[1.2em]">3 calls to the model, 2 runs of your code</p> : null}
        {at >= 5 ? <Settings /> : null}
      </div>
      <Round fold={at === 5 ? 4 : 0} moves={ALL.slice(0, SEEN[at]).map((m, i) => ({ ...m, on: at === 6 ? m.kind === "run" : NEW[at]!.includes(i), count: at === 6 && m.kind === "ask" ? ALL.slice(0, i + 1).filter((a) => a.kind === "ask").length : undefined }))} />
    </div>
  );
}

const n = (x: number) => x.toLocaleString("en-US");
const { tools: SEVEN, each: EACH, calls: CALLS, later: LATER } = HAND;
const NUMBER = GET_ORDER.input_schema.properties.order!.description;

/* ---------- why ---------- */
export function ToolsWhy({ at }: { at: number }) {
  if (at <= 1) return (
    <Stay tall="15em">
      <Card tag="Say our system prompt had this"><p>“When you need an order, write <b className="font-semibold">LOOKUP</b> and its number.”</p></Card>
      <Stage way="left" label="text" on="code" />
      <p className="t-small self-start">Your code searches for <C>LOOKUP</C>:</p>
      <div className="grid w-full gap-[0.4em]">
        {["LOOKUP D-73588", "I will look up D-73588 for you."].slice(0, at + 1).map((text, i) => (
          <p key={text} {...now(i === at)} className={cn("flex w-full items-center justify-between gap-[0.5em] rounded-md border bg-card px-[0.7em] py-[0.3em] text-left", i === at && "sc-in border-[1.5px] border-foreground")}><span>Say “{text}”</span><SignIcon sign={i ? "bad" : "ok"} /></p>
        ))}
      </div>
    </Stay>
  );
  if (at === 2) return (
    <Col>
      <Card tag="Say a system prompt that explains the form"><p className="t-small">“Answer in JSON. <C>action</C> is <C>lookup</C> when you need an order, and <C>answer</C> when ... For <C>lookup</C>, give ...”</p></Card>
      <Small className="self-start">a lookup</Small>
      <Card><p className={MONO}>{'{"action": "lookup", "order": "D-73588"}'}</p></Card>
      <Small className="self-start">an answer</Small>
      <Card><p className={MONO}>{'{"action": "answer", "text": "..."}'}</p></Card>
    </Col>
  );
  if (at === 3) return (
    <Big>
      <Title className="!mb-0">Trained for two things</Title>
      {["see when a function is needed", "write JSON that fits this function"].map((t, i) => <p key={t} className="sc-in w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.5em] font-semibold" style={wait(i * 250)}>{t}</p>)}
      <Small>OpenAI, June 2023</Small>
    </Big>
  );
  if (at === 4) return (
    <Col>
      <div className="grid w-full gap-[0.5em] text-left">
        {([["the schema", "input_schema", "parameters"], ["the call", "tool_use", "function_call"], ["the result", "tool_result", "function_call_output"]] as const).map(([what, a, b], i) => (
          <div key={what} {...now(i === 2)} className={cn("sc-in rounded-lg border bg-card px-[0.7em] py-[0.35em]", i === 2 && "border-[1.5px] border-foreground bg-accent")} style={wait(i * 120)}>
            <p className="font-semibold">{what}</p>
            <div className="t-small grid grid-cols-[4fr_5fr] gap-[0.5em]"><p><span className="block text-muted-foreground">Anthropic</span><C>{a}</C></p><p><span className="block text-muted-foreground">OpenAI, Responses API</span><C>{b}</C></p></div>
          </div>
        ))}
      </div>
    </Col>
  );
  return (
    <Col>
      <Stage />
      <div className="grid w-full grid-cols-2 gap-[0.8em]">
        <Card tag="runs in your code" className="sc-in" on><p><C>get_order</C></p><p className="t-small">your function</p></Card>
        <Card tag="runs at the provider" className="sc-in"><p><C>web_search</C></p><p className="t-small">a tool of the provider</p></Card>
      </div>
    </Col>
  );
}

/* ---------- by hand ---------- */
/** The definitions that one call reads, as blocks of the same size. */
const Blocks = ({ count = SEVEN, used, label }: { count?: number; used?: number; label?: ReactNode }) => (
  <div className="w-full text-left">
    {label ? <p className="t-small mb-[0.2em] flex justify-between">{label}</p> : null}
    <span className="flex gap-[0.25em]">{range(count).map((i) => <span key={i} className={cn("sc-in t-small min-w-0 flex-1 rounded-[0.25em] border-[1.5px] border-foreground py-[0.4em] text-center tabular-nums", i === used ? "bg-foreground text-background" : "bg-accent")} style={wait(i * 50)}>{EACH}</span>)}</span>
  </div>
);
export function ToolsHand({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <ToolList title="input tokens, in each call" tools={DEFINITIONS.map((d) => ({ name: d.name, on: false, side: <span className="t-small">{d.name === "get_order" ? <b className="font-semibold">used, and read</b> : "read"}</span> }))} />
    </Col>
  );
  if (at === 1) return <Stay tall="10em"><Blocks label={<><span>one call: {SEVEN} definitions</span><b className="font-semibold">{n(SEVEN * EACH)} tokens</b></>} /></Stay>;
  if (at === 2) return (
    <Stay tall="10em">
      {range(CALLS).map((i) => <Blocks key={i} label={<><span>call {i + 1}</span><b className="font-semibold">{n(SEVEN * EACH)}</b></>} />)}
      <p className="sc-in self-end border-t-[2px] border-foreground pt-[0.2em] font-semibold" style={wait(500)}>{n(SEVEN * EACH * CALLS)} tokens</p>
    </Stay>
  );
  if (at === 3) {
    const rows = [["one call, by hand", SEVEN * EACH], ["one call, our count", TOKENS.seven], ["two calls, by hand", SEVEN * EACH * CALLS], ["two calls, our count", TOKENS.seven * CALLS]] as const;
    return (
      <Col>
        <div className="grid w-full gap-[0.5em] text-left">
          {rows.map(([name, value], i) => <div key={name} className={cn(i === 2 && "mt-[0.4em]")}><p className={cn("t-small flex justify-between", i % 2 && "font-semibold")}><span>{name}</span><span className="tabular-nums">{n(value)} tokens</span></p><span aria-hidden="true" className={cn("sc-bar block h-[1.2em] rounded-[2px]", i % 2 ? "bg-foreground" : "bg-foreground/35")} style={{ width: `${(100 * value) / rows[3][1]}%`, ...wait(i * 150) }} /></div>)}
        </div>
      </Col>
    );
  }
  return (
    <Big>
      <div className="flex w-full items-start justify-center gap-[0.4em] text-center">
        {([["tools", SEVEN], ["×"], ["tokens of one definition", EACH], ["×"], ["calls", CALLS], ["="], ["tokens", n(SEVEN * EACH * CALLS)]] as const).map(([name, value], i) => (value === undefined ? <span key={i} className="text-[1.5em] leading-tight">{name}</span> : <span key={name} className="sc-in max-w-[5.2em]" style={wait(i * 100)}><b className="block text-[1.5em] leading-tight font-semibold tabular-nums">{value}</b><span className="t-small block leading-tight">{name}</span></span>))}
      </div>
    </Big>
  );
}

/* ---------- many tools ---------- */
const Tiny = ({ lit, kept }: { lit?: (i: number) => boolean; kept?: (i: number) => boolean }) => (
  <span aria-hidden="true" className="grid w-full grid-cols-15 gap-[0.3em]">{range(LATER).map((i) => <i key={i} className={cn("sc-in block h-[1.3em] rounded-[0.2em] border-[1.5px]", lit?.(i) ? "border-foreground bg-foreground" : kept && !kept(i) ? "border-dashed border-muted-foreground" : "border-foreground bg-accent")} style={wait(i * 8)} />)}</span>
);
export function ToolsMany({ at }: { at: number }) {
  if (at === 0) return (
    <Big>
      <Tiny lit={(i) => i === 1} />
      <div className="t-small flex w-full justify-between text-left"><span>filled: used</span><span>all {LATER}: read in each call</span></div>
      <p className="font-semibold">{n(LATER * EACH * CALLS)} tokens in {CALLS} calls</p>
    </Big>
  );
  if (at === 1) return (
    <Col>
      <Card tag="the wrong tool">
        <Message>{OWN.message}</Message>
        <div className="mt-[0.4em]"><ToolList title={<>say it picks <C>find_order</C></>} tools={[{ name: "get_order", text: "Reads an order" }, { name: "find_order", text: "Finds an order", sign: "bad" }]} /></div>
      </Card>
      <Card tag="a wrong value, for Eva" className="sc-in"><CallLine tool="get_order" input={{ order: "D-48213" }} lit={["order"]} sign="bad" /></Card>
    </Col>
  );
  if (at === 2) {
    const place = (x: number) => `${(100 * x) / LATER}%`;
    return (
      <Big>
        <div className="relative h-[9em] w-full">
          <span className="absolute top-[4.2em] h-[1.4em] rounded-[2px] border-[1.5px] border-foreground bg-foreground/35" style={{ left: place(30), width: place(20) }} />
          <span className="t-small absolute top-[0.2em] -translate-x-1/2 text-center leading-tight whitespace-nowrap" style={{ left: place(40) }}><b className="block font-semibold">Anthropic</b>worse over 30 to 50</span>
          <span aria-hidden="true" className="absolute top-[5.6em] left-0 h-[2px] w-full bg-foreground" />
          <span aria-hidden="true" className="absolute top-[3.6em] h-[2em] w-[2px] -translate-x-1/2 bg-foreground" style={{ left: place(20) }} />
          <span className="t-small absolute top-[0.2em] -translate-x-1/2 text-center leading-tight" style={{ left: place(16) }}><b className="block font-semibold">OpenAI</b>fewer than 20</span>
          <span aria-hidden="true" className="absolute top-[5em] h-[0.6em] w-[2px] -translate-x-1/2 bg-foreground" style={{ left: place(SEVEN) }} />
          <span className="t-small absolute top-[7em] -translate-x-1/2 text-center leading-tight" style={{ left: place(SEVEN) }}>our shop: {SEVEN}</span>
          {[20, 30, 50].map((x) => <span key={x} className="t-small absolute top-[7em] -translate-x-1/2 tabular-nums" style={{ left: place(x) }}>{x}</span>)}
          <span className="t-small absolute top-[7em] right-0 tabular-nums">{LATER}</span>
        </div>
        <Small>number of tools in one call</Small>
      </Big>
    );
  }
  if (at === 3) return (
    <Col>
      <Card tag="1. repair"><ToolList tools={[{ name: "get_order", text: "Reads one order by its number.", sign: "ok" }, { name: "find_order", text: <>Finds orders by a word, such as desk. <Mark>When</Mark> you have the number, use <C>get_order</C>.</>, sign: "ok" }]} /></Card>
      <Card tag="2. send fewer" on className="sc-in">
        <Tiny kept={(i) => i < SEVEN} />
        <p className="t-small mt-[0.35em]">sent: only the {SEVEN} for customers</p>
      </Card>
    </Col>
  );
  return (
    <Col>
      <CallLine tool="search_tools" input={{ query: "cancel my order" }} on className="self-start" />
      <Small className="self-start">say this is the one tool that searches the others</Small>
      <Tiny kept={(i) => i < 3} />
      <Down />
      <ToolList title="only these definitions go into the prompt" tools={["get_order", "my_orders", "cancel_order"].map((name) => ({ name }))} />
    </Col>
  );
}

/* ---------- the form ---------- */
export function ToolsForm({ at }: { at: number }) {
  return (
    <Stay tall="16em">
      <Card tag={<>the definition of <C>get_order</C></>}>
        <pre className={cn(MONO, "whitespace-pre-wrap text-muted-foreground")}>{`{ "name": "get_order", ...\n  "properties": { "order": {\n    "type": "string",`}</pre>
        <p {...now(at === 0)} className={cn(MONO, "my-[0.15em] ml-[2ch] rounded border-[1.5px] border-foreground bg-accent px-[0.4em]")}>"description": "{marked(NUMBER, "five digits")}"</p>
        <pre className={cn(MONO, "text-muted-foreground")}>{"  } } ... }"}</pre>
      </Card>
      {at ? (
        <>
          <Down />
          <div className="sc-in flex w-full flex-col items-center gap-[0.3em]" {...now(true)}><CallLine tool="get_order" input={{ order: "D-?" }} on /><p className="font-semibold">{SETS.bare.invented} of {REQUESTS} requests</p><Settings /></div>
        </>
      ) : null}
    </Stay>
  );
}

const Row = ({ value, sign, note, ms }: { value: string; sign: "ok" | "bad"; note?: ReactNode; ms?: number }) => <p className="sc-in flex items-center justify-between gap-[0.6em] rounded-md border bg-card px-[0.6em] py-[0.2em]" style={wait(ms ?? 0)}><code className={MONO}>"{value}"</code><span className="t-small flex items-center gap-[0.4em]">{note}<SignIcon sign={sign} /></span></p>;
export function ToolsStrict({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Card tag="a description: the model can break it"><p className="t-small mb-[0.3em]">“{NUMBER}”</p><Row value={INVENTED[0]!} sign="bad" /></Card>
      <Card tag="a schema in the program: this token can’t come" className="sc-in">
        <p className={MONO}>{'"order": '}<s className="text-bad">7</s>{" "}<span className="rounded border-[1.5px] border-foreground bg-accent px-[0.4em] font-bold">"</span></p>
        <p className="t-small mt-[0.25em]">A text starts with a quote, so a digit is removed.</p>
      </Card>
    </Col>
  );
  if (at === 1) return <Col><Lines tag="our schema" lines={[{ text: '"order": {' }, { text: '"type": "string",', indent: 1, lit: true }, { text: "...", indent: 1 }, { text: "}" }]} /><Down /><div className="w-full text-left"><Row value={INVENTED[0]!} note="is a text" sign="ok" ms={200} /></div></Col>;
  return (
    <Col>
      <div className="grid w-full gap-[0.7em] text-left">
        {([["1. the form: D- and five digits", "ok"], ["2. the owner check, for Eva", "bad"]] as const).map(([name, sign], i) => (
          <Card key={name} tag={name} on={i === 1} className={cn(i && "sc-in")}><div className="mt-[0.25em] grid gap-[0.3em]"><Row value="D-12345" note={i ? "nobody has it" : null} sign={sign} ms={i * 250} /><Row value="D-48213" note={i ? "Ana’s" : null} sign={sign} ms={i * 250 + 100} /></div></Card>
        ))}
      </div>
    </Col>
  );
}

/* ---------- two calls ---------- */
const Bar = ({ tool, from, to, ms = 0 }: { tool: string; from: number; to: number; ms?: number }) => <span className="sc-bar t-small absolute inset-y-0 flex items-center justify-center rounded-[3px] border-[1.5px] border-foreground bg-accent" style={{ left: `${from}%`, width: `${to - from}%`, ...wait(ms) }}><C>{tool}</C></span>;
/** The part above the row has one height on both screens, so the row stays in its place. */
const TOP = "min-h-[5.9em] w-full";
const TWO = [["toolu_01", "D-36914"], ["toolu_02", "D-74258"]] as const;
export function ToolsParallel({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="17em">
      <div className={cn(TOP, "flex flex-col gap-[0.2em]")}><Small className="self-start">Say Ben writes:</Small><Chat name="Ben"><Message>Where are my desk and my mouse?</Message></Chat></div>
      <Stage way="left" label="one reply" />
      <div className="grid gap-[0.4em] self-end">{TWO.map(([id, order], i) => <CallLine key={id} id={id} strongId tool="get_order" input={{ order }} on ms={i * 200} />)}</div>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="17em">
      <div className={cn(TOP, "flex flex-col items-end gap-[0.25em]")}>
        <Small>from the reply before</Small>
        {TWO.map(([id, order]) => <CallLine key={id} old id={id} strongId tool="get_order" input={{ order }} />)}
      </div>
      <Stage way="right" label="one message" />
      <Card tag="your message">
        <div className="mt-[0.2em] grid gap-[0.35em]">{TWO.map(([id, order], i) => <ResultLine key={id} id={id} on ms={300 + i * 200} className="w-full">{ORDERS[order].status}, {ORDERS[order].day}</ResultLine>)}</div>
      </Card>
    </Stay>
  );
  return (
    <Col>
      <div className="grid w-full gap-[0.35em] text-left">
        <p className="t-small font-semibold">both only read: at the same time</p>
        <div className="relative h-[1.9em]"><Bar tool="get_order" from={0} to={45} /></div>
        <div className="relative h-[1.9em]"><Bar tool="get_order" from={0} to={45} /></div>
        <p className="t-small mt-[0.7em] font-semibold" {...now(true)}>one changes something: in order</p>
        <div className="relative h-[1.9em]"><Bar tool="cancel_order" from={0} to={45} ms={300} /></div>
        <div className="relative h-[1.9em]"><Bar tool="get_order" from={50} to={95} ms={700} /></div>
        <p className="t-small mt-[0.2em] border-t-[1.5px] border-muted-foreground pt-[0.15em] text-right text-muted-foreground">time →</p>
      </div>
    </Col>
  );
}
