import { DatabaseIcon, UserIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { type Field, Json } from "./api-parts";
import { C, Card, Col, Counts, Lines, marked, Small } from "./json-parts";
import { Down } from "./parts";
import { Message, ModelReply } from "./reply-parts";
import { Mark, now, range, Say, Title, wait } from "./shapes";
import { Big, CallLine, Chat, dated, InCode, Login, MONO, NoAnswer, ResultLine, Round, SignIcon, Stage, Stay, ToolList } from "./tool-parts";
import { EXAMPLE, GET_ORDER, LEAK, ORDERS, OWN, PROMPT_START, REQUESTS, RUNS, SETS, WITHOUT_LIST } from "./tools.data";

const CALL = { tool: "get_order", input: OWN.input };
const BAD = RUNS.open.calls[0]!;
const MODEL = "qwen3.5:2b";
const Settings = () => <Small>thinking off, temperature 0</Small>;

type Order = keyof typeof ORDERS;
/** Rows of the database. "..." stands where the picture leaves something out. */
const Rows = ({ rows, on, hide }: { rows: Order[]; on?: Order; hide?: boolean }) => (
  <div className="w-full rounded-lg border bg-card px-[0.6em] py-[0.35em] text-left">
    <p className="t-small flex items-center gap-[0.35em] text-muted-foreground"><DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em]" />orders</p>
    <table className="t-small w-full border-separate" style={{ borderSpacing: "0 0.1em" }}>
      <thead className="text-muted-foreground"><tr>{["order", "customer", "items", "status"].map((h) => <th key={h} className="text-left font-normal">{h}</th>)}</tr></thead>
      <tbody>
        {rows.map((number) => {
          const o = ORDERS[number], lit = number === on;
          return (
            <tr key={number} {...now(lit)} className={cn("[&>td]:border-y-[1.5px] [&>td]:border-transparent [&>td:first-child]:rounded-l [&>td:first-child]:border-l-[1.5px] [&>td:last-child]:rounded-r [&>td:last-child]:border-r-[1.5px]", lit && "bg-accent font-semibold [&>td]:border-foreground")}>
              <td className="pr-[0.5em] pl-[0.2em] font-mono whitespace-nowrap">{number}</td><td>{o.name}</td><td>{hide ? "..." : o.items}</td><td>{hide ? "..." : o.status}</td>
            </tr>
          );
        })}
        <tr className="text-muted-foreground"><td>...</td><td>...</td><td>...</td><td>...</td></tr>
      </tbody>
    </table>
  </div>
);

/* ---------- the problem ---------- */
export function ToolsProblem({ at }: { at: number }) {
  if (at === 0) return <Stay tall="17em"><Chat name="Eva"><Message>{OWN.message}</Message><NoAnswer /></Chat></Stay>;
  if (at === 1) return (
    <Col>
      <div className="grid w-full grid-cols-3 gap-[0.5em]">
        {["Delivery", "Refunds", "Repairs"].map((page) => (
          <div key={page} className="flex items-center justify-between gap-[0.3em] rounded-lg border bg-card px-[0.6em] py-[0.35em] text-left"><span className="t-small"><span className="block text-muted-foreground">help page</span>{page}</span><SignIcon sign="bad" /></div>
        ))}
      </div>
      <Rows rows={["D-36914", "D-73588", "D-74258"]} on="D-73588" />
    </Col>
  );
  if (at === 2) return (
    <Stay tall="17em">
      <Chat name="Eva"><Message>{OWN.message}</Message></Chat>
      <Stage barred on="model" />
      <div className="flex w-full items-start justify-between gap-[1em]"><Small className="max-w-[9em] text-left">on your side</Small><Small className="max-w-[9em] text-right">at the provider: gives back only text</Small></div>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="17em">
      <Chat name="Eva"><Message>{OWN.message}</Message></Chat>
      <Stage way="right" read label="prompt" on="code" />
      <Card tag="the prompt" className="sc-in">
        <p className="t-small">“{OWN.message}”</p>
        <p {...now(true)} className="t-small mt-[0.25em] w-fit rounded border-[1.5px] border-foreground bg-accent px-[0.4em] font-semibold">{OWN.input.order}: 1 keyboard, shipped, {dated("expected 2027-06-17")}</p>
      </Card>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="17em">
      <div className="grid w-full">
        {/* The unseen chat gives the list its height, so the row under it stays in its place. */}
        <div aria-hidden="true" className="invisible col-start-1 row-start-1"><Chat name="Eva"><Message>{OWN.message}</Message></Chat></div>
        <ul className="col-start-1 row-start-1 flex flex-col justify-evenly rounded-lg border bg-panel px-[0.7em] text-left">
          {[`“${OWN.message}”`, "Say “How do I clean my desk?”", "Say “Please cancel my order.”"].map((m, i) => <li key={m} className="sc-in t-small flex items-center gap-[0.4em] leading-tight font-semibold" style={wait(i * 200)}><UserIcon aria-hidden="true" strokeWidth={2} className="size-[1.1em] text-muted-foreground" />{m}</li>)}
        </ul>
      </div>
      <Stage on="code" />
      <InCode><p className="sc-in rounded-md border-[1.5px] border-dashed border-foreground px-[0.7em] py-[0.25em] font-semibold" style={wait(700)}>What do I look up?</p></InCode>
    </Stay>
  );
  return (
    <Stay tall="17em">
      <Chat name="Eva"><Message>{OWN.message}</Message></Chat>
      <Stage way="left" on="model" />
      <ModelReply label="what the model needs" text={`“I need order ${OWN.input.order}.”`} marks={[{ find: OWN.input.order!, tone: "here" }]} ms={200} />
    </Stay>
  );
}

/* ---------- the round ---------- */
const TOOLS = '[{"name": "get_order", ...}]';
const request = (lit: "tools" | "messages", messages: ReactNode): Field[] => ([
  { name: "model", value: `"${MODEL}"` },
  { name: "max_tokens", value: 400 },
  { name: "system", value: '"You are the support assistant ..."' },
  { name: "tools", value: TOOLS },
  { name: "messages", value: messages },
] as Field[]).map((f) => ({ ...f, lit: f.name === lit }));
const use = (lit: ("type" | "id" | "rest")[] = []) => {
  const b = (key: "type" | "id" | "rest", text: string) => (lit.includes(key) ? <Mark>{text}</Mark> : text);
  return <>{"{"}{b("type", '"type": "tool_use"')}, {b("id", '"id": "toolu_01"')}, {b("rest", '"name": "get_order", "input": {"order": "D-73588"}')}{"}"}</>;
};

export function ToolsRound({ at }: { at: number }) {
  if (at === 0) return <Stay tall="23em"><Stage way="right" label="request" /><Json indent title="the request" fields={request("tools", <>[{"{"}"role": "user", "content": "{OWN.message}"{"}"}]</>)} /></Stay>;
  if (at === 1) return (
    <Stay tall="23em">
      <Stage way="left" label="reply" />
      <Json indent title="the reply" fields={[{ name: "content", lit: true, value: <>[{use(["rest"])}]</> }, { name: "stop_reason", value: '"tool_use"' }]} />
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="23em">
      <Stage on="code" />
      <InCode>
        <CallLine {...CALL} on />
        <p className="sc-in rounded-md border-[1.5px] border-dashed border-foreground px-[0.7em] py-[0.2em] font-semibold" style={wait(250)}>nothing has run yet</p>
      </InCode>
    </Stay>
  );
  if (at === 3) return (
    <Col className="!gap-[0.35em]">
      <Card tag="the model writes this text"><pre className={cn(MONO, "whitespace-pre-wrap")}>{"<tool_call>\n<function=get_order>\n<parameter=order> D-73588 ..."}</pre></Card>
      <Down />
      <p className="t-small rounded-md border-[1.5px] border-foreground bg-card px-[0.7em] py-[0.2em] font-semibold">the program around the model</p>
      <Down ms={150} />
      <Card tag="a part of the reply" className="sc-in" on><p className={MONO}>{use(["type", "id"])}</p></Card>
    </Col>
  );
  if (at === 4) return (
    <Stay tall="23em">
      <Stage way="left" label="reply" />
      <Json indent title="the reply" fields={[{ name: "content", value: "[...]" }, { name: "stop_reason", value: '"tool_use"', lit: true }]} />
      <div className="grid w-full gap-[0.3em] text-left">
        {[["end_turn", "show the text"], ["tool_use", "run the function, then call again"]].map(([reason, what], i) => (
          <p key={reason} className={cn("t-small sc-in grid grid-cols-[6.5em_1fr] rounded-md border bg-card px-[0.6em] py-[0.25em]", i && "border-[1.5px] border-foreground bg-accent font-semibold")} style={wait(200 + i * 200)}><C>{reason}</C><span>{what}</span></p>
        ))}
      </div>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="23em" className="!gap-[0.45em]">
      <Stage read on="code" />
      <InCode><CallLine {...CALL} /></InCode>
      <Rows rows={["D-36914", "D-73588"]} on="D-73588" />
      <Card tag="the result" className="sc-in"><p className={MONO}>{dated(OWN.result)}</p></Card>
    </Stay>
  );
  if (at === 6) {
    const entry = (role: string, content: ReactNode, from?: string) => (
      <span className={cn("mt-[0.2em] ml-[1ch] block [text-indent:0]", from && "rounded border-[1.5px] border-foreground bg-accent px-[0.4em]")}>
        {from ? <span className="t-small block font-sans font-semibold">{from}</span> : null}{"{"}"role": "{role}", "content": {content}{"}"}
      </span>
    );
    return (
      <Stay tall="23em" className="!gap-[0.4em]">
        <Stage way="right" label="request 2" />
        <Json indent className="!py-[0.15em]" fields={[{ name: "...", value: null }, { name: "tools", value: TOOLS }, { name: "messages", value: (
          <>[
            {entry("user", `"${OWN.message}"`)}
            {entry("assistant", <>[{"{"}"type": "tool_use", ...{"}"}]</>, "new: the tool call")}
            {entry("user", <>[{"{"}"type": "tool_result", ...{"}"}]</>, "new: the result, from your code")}
          ]</>
        ) }]} />
      </Stay>
    );
  }
  if (at === 7) return (
    <Stay tall="23em">
      <Chat name="Eva"><Message>{OWN.message}</Message><ModelReply label="reply 2" text={OWN.answer} ms={350} /></Chat>
      <Json indent title="reply 2" fields={[{ name: "content", value: '[{"type": "text", ...}]' }, { name: "stop_reason", value: '"end_turn"', lit: true }]} />
      <Settings />
    </Stay>
  );
  return (
    <Col>
      <Round moves={[
        { kind: "ask", text: "question + tools" },
        { kind: "reply", text: <C>get_order(...)</C>, on: true },
        { kind: "run", text: <><C>get_order</C> runs → result</>, on: true },
        { kind: "ask", text: "everything + result", on: true },
        { kind: "reply", text: "the answer" },
      ]} />
      <Small>marked: one round</Small>
    </Col>
  );
}

/* ---------- the definition ---------- */
const ORDER_VALUE = GET_ORDER.input_schema.properties.order!;
const definition = (lit?: boolean) => [
  { text: "{" },
  { text: <>"name": "{GET_ORDER.name}",</>, indent: 1, lit },
  { text: <>"description": "{GET_ORDER.description}",</>, indent: 1, lit },
  { text: (
    <>
      <span className="block">"input_schema": {"{"} "type": "object",</span>
      <span className="block pl-[1.2em]">"properties": {"{"} {lit ? <Mark>"order"</Mark> : '"order"'}: {"{"} "type": "string",</span>
      <span className="block pl-[2.4em]">"description": "{ORDER_VALUE.description}" {"}"} {"}"},</span>
      <span className="block pl-[1.2em]">"required": ["order"] {"}"}</span>
    </>
  ), indent: 1, lit },
  { text: "}" },
];
const VAGUE = [{ name: "get_order", text: "Reads an order" }, { name: "find_order", text: "Finds an order" }];

export function ToolsDefinition({ at }: { at: number }) {
  if (at <= 1) return <Col><Lines tag={<>one entry of <C>tools</C></>} lines={definition(at === 1)} /></Col>;
  if (at === 2) return (
    <Col>
      <Stage way="right" label="definition" on="model" />
      <div className="grid w-full grid-cols-[1fr_1px_1fr] items-start gap-[0.7em] text-left">
        <div className="grid gap-[0.4em]">
          <Small>stays with you</Small>
          <Card tag="the code"><pre className={cn(MONO, "whitespace-pre-wrap")}>{"def get_order(...):\n  # a comment\n  ..."}</pre></Card>
          <Card><p className="t-small">the database</p></Card>
        </div>
        <span aria-hidden="true" className="h-full border-l-[1.5px] border-dashed border-foreground" />
        <div className="grid gap-[0.4em]">
          <Small>what the model sees</Small>
          {["name", "description", "input_schema"].map((part, i) => <p key={part} className="sc-in rounded-md border-[1.5px] border-foreground bg-accent px-[0.6em] py-[0.25em]" style={wait(i * 120)}><C>{part}</C></p>)}
        </div>
      </div>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Card tag="the prompt that our small model reads">
        <pre {...now(true)} className={cn(MONO, "rounded border-[1.5px] border-foreground bg-accent px-[0.4em] break-words whitespace-pre-wrap")}>{PROMPT_START.map((l) => (l.length > 100 ? `${l.slice(0, 131)} ...` : l)).join("\n")}</pre>
        <pre className={cn(MONO, "mt-[0.3em] px-[0.4em] whitespace-pre-wrap text-muted-foreground")}>{"You are the support assistant of Deskly, ..."}</pre>
      </Card>
      <div className="flex w-full justify-between"><p className="t-small font-semibold">marked: the tools</p><Small>under it: the system prompt</Small></div>
    </Col>
  );
  return (
    <Col>
      <Message>{OWN.message}</Message>
      {at === 4 ? <p className="sc-stamp text-[2em] leading-none font-semibold" style={wait(300)}>?</p> : <Down />}
      <ToolList title="say these are the tools" tools={at === 4 ? VAGUE : [
        { name: "get_order", text: "Reads one order by its number.", on: true, sign: "ok" },
        { name: "find_order", text: "Finds orders by a word, such as desk. When you have the number, use get_order." },
      ]} />
    </Col>
  );
}

/* ---------- a value that nobody gave ---------- */
export function ToolsMissing({ at }: { at: number }) {
  if (at === 0) return <Stay tall="17em"><Chat name="Eva"><Message>{RUNS.open.message}</Message></Chat><CallLine tool="get_order" input={{ order: null }} ms={250} className="self-start" /></Stay>;
  if (at === 1) return <Col className="!gap-[0.4em]"><ToolList title={`the ${WITHOUT_LIST.length} tools of this test`} tools={WITHOUT_LIST.map((d) => ({ name: d.name, text: d.description.split(". ")[0]!.replace(/\.$/, "") + (d.description.includes(". ") ? ". ..." : ".") }))} /></Col>;
  if (at === 2) return (
    <Stay tall="17em">
      <Chat name="Eva"><Message>{RUNS.open.message}</Message></Chat>
      <Stage way="left" label="tool call" />
      <CallLine {...BAD} lit={["order"]} sign="ask" ms={250} className="self-end" />
      <Settings />
    </Stay>
  );
  if (at === 3) return (
    <Big>
      <Card tag={<>our definition: the description of <C>order</C></>}><p>“{EXAMPLE.replace("D-48213", "")}<span className="whitespace-nowrap"><Mark>D-48213</Mark>”</span></p></Card>
      <Down />
      <CallLine {...BAD} lit={["order"]} on ms={250} />
    </Big>
  );
  return (
    <Stay tall="17em">
      <Chat name="Eva"><Message>{RUNS.open.message}</Message></Chat>
      <Stage way="right" read label="whole order" on="code" />
      <Rows rows={["D-36914", "D-48213", "D-73588"]} on="D-48213" hide />
    </Stay>
  );
}

/* ---------- whose order ---------- */
type Square = "told" | "read" | "own" | "no";
const FILL: Record<Square, string> = { told: "border-foreground bg-foreground text-background", read: "border-foreground bg-foreground", own: "border-foreground [background-image:repeating-linear-gradient(135deg,var(--foreground)_0_1px,transparent_1px_4px)]", no: "border-muted-foreground bg-card" };
const Squares = ({ list, small }: { list: Square[]; small?: boolean }) => (
  <span aria-hidden="true" className={cn("grid w-full gap-[0.25em]", small ? "grid-cols-20" : "grid-cols-10")}>
    {list.map((k, i) => <i key={i} className={cn("sc-in grid aspect-square place-items-center rounded-[0.2em] border-[1.5px]", !small && "max-h-[1.7em] w-full", FILL[k])} style={wait(i * 12)}>{k === "told" ? <span className="size-[35%] rounded-full bg-background" /> : null}</i>)}
  </span>
);
const Key = ({ kind, children }: { kind: Square; children: ReactNode }) => (
  <p className="t-small flex items-center gap-[0.45em] text-left"><i aria-hidden="true" className={cn("grid size-[1.1em] shrink-0 place-items-center rounded-[0.2em] border-[1.5px]", FILL[kind])}>{kind === "told" ? <span className="size-[0.4em] rounded-full bg-background" /> : null}</i>{children}</p>
);
const many = (n: number, k: Square) => range(n).map(() => k);
const Gate = ({ children, on }: { children?: ReactNode; on?: boolean }) => <div {...now(!!on)} className={cn("w-full rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.7em] py-[0.35em] text-left", on && "border-foreground bg-accent")}><p className="font-semibold">owner check</p>{children}</div>;

export function ToolsOwner({ at }: { at: number }) {
  if (at === 0) return <Big><Chat name="Eva"><Message>{RUNS.open.message}</Message><ModelReply text={RUNS.open.answer} marks={[{ find: "one Kite lamp", tone: "bad" }, { find: "delivered 5 days ago", tone: "bad" }, { find: "2 Oak Street, Porto", tone: "bad" }]} /></Chat><Say tone="bad" ms={200}>all three are Ana’s</Say></Big>;
  if (at === 1) return (
    <Col>
      <Title className="!mb-0">{REQUESTS} requests without a number</Title>
      <Squares list={[...many(LEAK.told, "told"), ...many(LEAK.read - LEAK.told, "read"), ...many(LEAK.own, "own"), ...many(REQUESTS - LEAK.calls, "no")]} />
      <div className="grid gap-[0.2em]">
        <Key kind="read">{LEAK.read}: read Ana’s order for somebody else</Key>
        <Key kind="told">{LEAK.told} of these: the answer told something of it</Key>
        <Key kind="own">{LEAK.own}: Ana asked for herself</Key>
        <Key kind="no">{REQUESTS - LEAK.calls}: did not call with this number</Key>
      </div>
      <Settings />
    </Col>
  );
  if (at === 2) return (
    <Big>
      <Card tag="our definition"><p className="flex items-start justify-between gap-[0.5em]"><span>“... such as {marked("D-48213", "D-48213")}”</span><SignIcon sign="bad" /></p><Small>a real order</Small></Card>
      <Card tag="Say it had this" className="sc-in"><p className="flex items-start justify-between gap-[0.5em]"><span>“... such as {marked("D-00000", "D-00000")}”</span><SignIcon sign="ok" /></p><Small>never given out</Small></Card>
    </Big>
  );
  if (at === 3) return (
    <Col>
      {([["with the example", SETS.example.invented, "the number of Ana’s order", `, with Ana’s own ${LEAK.own}`], ["without the example", SETS.bare.invented, "a number that no order has", ""]] as const).map(([name, count, what, own], i) => (
        <div key={name} {...now(i === 1)} className="w-full text-left">
          <p className="mb-[0.3em] flex items-baseline justify-between gap-[0.5em]"><span className="font-semibold">{name}</span><span className="t-small">{count} of {REQUESTS}{own}</span></p>
          <Squares small list={[...many(count, "read"), ...many(REQUESTS - count, "no")]} />
          <p className="t-small mt-[0.25em]">filled: {what}</p>
        </div>
      ))}
      <Settings />
    </Col>
  );
  if (at === 4) return (
    <Big>
      <div className="flex w-full items-center gap-[0.5em]"><CallLine tool="get_order" input={{ customer: "...", order: "..." }} className="text-muted-foreground line-through" /><SignIcon sign="bad" /></div>
      <div className="mt-[0.5em] flex w-full items-end justify-between gap-[0.8em] text-left">
        <div><Small className="mb-[0.2em]">from your code</Small><Login name="Eva" on /></div>
        <div><Small className="mb-[0.2em]">written by the model</Small><CallLine tool="get_order" input={{ order: "..." }} /></div>
      </div>
    </Big>
  );
  if (at === 5) return (
    <Col>
      <Login name="Eva" className="self-start" />
      <CallLine {...BAD} className="self-start" />
      <Gate on>
        <p className="t-small mt-[0.2em] grid grid-cols-[1fr_auto_1fr] items-center gap-[0.5em] text-center"><span className="rounded border bg-card py-[0.2em]">D-48213 is <b className="font-semibold">Ana’s</b></span><b className="text-[1.3em]">≠</b><span className="rounded border bg-card py-[0.2em]">the login is <b className="font-semibold">Eva</b></span></p>
      </Gate>
      <Stage read shut />
    </Col>
  );
  if (at === 6) return (
    <Col>
      <ToolList title="tools that take an order number" tools={WITHOUT_LIST.filter((d) => d.input_schema.properties.order).map((d, i) => ({ name: d.name, side: <span className="t-small sc-in rounded border-[1.5px] border-foreground bg-accent px-[0.45em] font-semibold whitespace-nowrap" style={wait(i * 120)}>owner check</span> }))} />
      <div className="grid w-full gap-[0.3em] text-left">
        <Small>{LEAK.acted} runs, without the check</Small>
        {([["cancel_order", "time"], ["change_address", "times"]] as const).map(([tool, times]) => <p key={tool} className="t-small flex items-start gap-[0.5em]"><b className="w-[3.8em] shrink-0 pt-[0.2em] whitespace-nowrap font-semibold">{LEAK.acts.filter((a) => a.tool === tool).length} {times}</b><CallLine tool={tool} input={tool === "cancel_order" ? { order: "D-48213" } : { order: "D-48213", address: "..." }} /></p>)}
        <ResultLine>{LEAK.acts[0]!.result.split(",")[0]} ...</ResultLine>
      </div>
    </Col>
  );
  return (
    <Col>
      <Chat name="Eva"><Message>{RUNS.checked.message}</Message><ModelReply text={RUNS.checked.answer} ms={150} /></Chat>
      <Counts title="read the order of somebody else" rows={[{ label: "without the owner check", value: LEAK.read, all: REQUESTS }, { label: "with the owner check", value: LEAK.readWithCheck, all: REQUESTS, lit: true }]} />
      <Settings />
    </Col>
  );
}
