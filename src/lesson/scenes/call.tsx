import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { type Field, Json, Line, Route, Said } from "./api-parts";
import { ADDED_HIGH, ADDED_LOW, ALONE, ALONE_SUM, CUT, CUT_ENDS, CUT_TOKENS, FIRST_TURN, FULL, FULL_TOKENS, HISTORY, IN_TOKENS, INSTRUCTION, LIMITS, MODEL, PAGE_START, PAGE_TITLE, PAGED, PAGED_ALONE_SUM, PAGED_SUM, PRICE_IN, PRICE_OUT, QUESTION, SHORT_SYSTEM, THOUGHT_ANSWER, THOUGHT_START, THOUGHT_TOKENS } from "./call.data";
import { BIG, BOXED, Col, End, Sheet } from "./parts";
import { Ask, Bars, Formula, Mark, now, Paper, range, Reply, Say, Title, wait } from "./shapes";

const n = (x: number) => x.toLocaleString("en-US");
/** The last sentence of an answer, with its start left out. */
const lastSentence = (text: string) => text.slice(text.lastIndexOf(". ", text.length - 2) + 2).replace(/^\s+/, "");
const CUT_SHORT = `Hello! … ${lastSentence(CUT)}`;
const FULL_SHORT = `Hello! … ${lastSentence(FULL)}`;
const REST = FULL.slice(CUT.length).trim().replace(/\n+/g, " ");
const NEW_MESSAGE = "I waited. What now?";

const C = ({ children }: { children: ReactNode }) => <code className="font-mono">{children}</code>;
/** A long field name breaks after its underscore on a phone only. */
const Long = ({ a, b }: { a: string; b: string }) => <code className="font-mono min-[900px]:whitespace-nowrap">{a}<wbr className="min-[900px]:hidden" />{b}</code>;
const PROVIDER = <>Provider<span className="t-small block font-normal text-muted-foreground">model</span></>;
const Small = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("t-small text-muted-foreground", className)}>{children}</p>;
const Stop = ({ reason }: { reason: string }) => <span className="t-small inline-block rounded border-[1.5px] border-foreground bg-accent px-[0.4em] font-mono font-semibold">"stop_reason": "{reason}"</span>;
const Dashed = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("rounded-lg border border-dashed border-muted-foreground px-[0.8em] py-[0.45em] text-muted-foreground", className)}>{children}</p>;

/* ---------- the request ---------- */
const message = (role: string, content: string, strong?: boolean) => <>{"{"}<span className={cn(strong && "font-bold underline underline-offset-[0.2em]")}>"role": "{role}"</span>, "content": "{content}"{"}"}</>;
type Name = "model" | "system" | "messages" | "max_tokens" | "thinking";
const request = (lit: Name[] = [], limit: ReactNode = LIMITS.cut): Field[] => ([
  { name: "model", value: `"${MODEL}"` },
  { name: "system", less: `"You are …"`, value: <>"{INSTRUCTION}\n\n# {PAGE_TITLE}\n{PAGE_START.split(",")[0]} …"</> },
  { name: "messages", less: "[ … ]", value: <>[{message("user", QUESTION, true)}]</> },
  { name: "max_tokens", value: limit },
  { name: "thinking", less: "{ … }", value: `{"type": "disabled"}` },
] as const).map((f) => ({ ...f, lit: lit.includes(f.name) }));

export function CallRequest({ at }: { at: number }) {
  const lit = ({ 5: "model", 6: "system", 7: "messages", 8: "max_tokens", 9: "max_tokens", 10: "thinking" } as const)[at as 5];
  return (
    <Col>
      <Route way={at >= 2 ? "right" : undefined} label={at === 2 ? "model API" : undefined} to={PROVIDER} there={at >= 1} />
      {at === 3 ? <Ask className="sc-in self-start text-left">{QUESTION}</Ask> : null}
      <Json title={at >= 4 ? "the request" : "your request"} fields={at >= 4 ? request(lit ? [lit] : []) : []} />
      {at === 9 ? <Small>the highest number of tokens that the answer may have</Small> : null}
    </Col>
  );
}

/* ---------- the reply ---------- */
export function CallReply({ at }: { at: number }) {
  if (at === 3) return (
    <Col>
      <Route way="right" to={PROVIDER} />
      <Json title="the same request, one change" fields={request(["max_tokens"], <><s className="text-muted-foreground">{LIMITS.cut}</s> → <b>{LIMITS.full}</b></>)} />
    </Col>
  );
  return (
    <Col>
      <Route way="left" label={at === 0 ? "200 OK" : undefined} to={PROVIDER} />
      {at === 0 ? <Dashed className="sc-in self-end">the reply</Dashed> : null}
      {at === 1 || at === 2 ? <Reply className="self-end text-left"><Said text={CUT} /></Reply> : null}
      {at === 2 ? <p className="sc-stamp text-[2.6em] leading-none font-semibold" style={wait(300)}>?</p> : null}
      {at === 4 || at === 5 ? (
        <>
          <Paper tag={`limit ${LIMITS.cut}`} className="self-end text-left"><p className="t-small"><Said text={CUT_SHORT} /></p></Paper>
          <Paper tag={`limit ${LIMITS.full}: the same start, and then`} className="sc-in self-end border-2 border-foreground text-left">
            <p {...now(true)} className="t-small">
              {at === 4 ? <Said text={REST} /> : <><Said text={REST.split("We will then")[0]!} /><span className="bg-accent underline decoration-2 underline-offset-[0.2em]"><Said text={`We will then${REST.split("We will then")[1] ?? ""}`} /></span></>}
            </p>
          </Paper>
        </>
      ) : null}
      {at === 6 ? (
        <>
          <Reply tone="bad" className="self-end text-left"><Said text={CUT} /></Reply>
          <Say tone="bad" ms={200}>The next steps are missing</Say>
          <Small>limit: {LIMITS.cut} tokens</Small>
        </>
      ) : null}
    </Col>
  );
}

/* ---------- the stop reason ---------- */
const reply = (content: string, reason: string, lit: "content" | "stop_reason" | "usage" | "both", shown?: ReactNode): Field[] => [
  { name: "content", less: "[ … ]", value: shown ?? <>[{"{"}"type": "text", "text": "{content}"{"}"}]</>, lit: lit === "content" || lit === "both" },
  { name: "stop_reason", value: `"${reason}"`, lit: lit === "stop_reason" || lit === "both" },
  { name: "usage", less: "{ … }", value: <>{"{"}"input_tokens": {IN_TOKENS}, "output_tokens": {FULL_TOKENS}{"}"}</>, lit: lit === "usage" },
];
const end = (text: string) => { const line = text.replace(/\*\*/g, "").replace(/\s+/g, " ").slice(-34); return `…${line.slice(line.indexOf(" "))}`; };

export function CallStop({ at }: { at: number }) {
  if (at === 1) return (
    <Col>
      {[[CUT, "max_tokens", `limit ${LIMITS.cut}`], [FULL, "end_turn", `limit ${LIMITS.full}`]].map(([text, reason, name], i) => (
        <div key={reason} className="sc-in w-full" style={wait(i * 250)}>
          <Json title={`${name} tokens`} fields={[{ name: "content", value: `"${end(text!)}"` }, { name: "stop_reason", value: `"${reason}"`, lit: true }]} />
        </div>
      ))}
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.2em]">
      <Title className="!mb-[0.3em]">Where {CUT_ENDS.length} cut answers end</Title>
      {CUT_ENDS.map((text, i) => {
        const stop = text.endsWith(".");
        return (
          <p key={i} {...now(stop)} className={cn("sc-fade t-small flex w-full items-baseline justify-end gap-[0.6em] rounded border border-transparent px-[0.5em] leading-snug", stop && "border-[1.5px] !border-foreground bg-accent font-semibold")} style={wait(i * 60)}>
            {stop ? <span className="mr-auto">full stop</span> : null}<span className="truncate">{end(text)}</span>
          </p>
        );
      })}
    </Col>
  );
  if (at === 3) {
    const share = (x: number) => `${(100 * x) / FULL_TOKENS}%`;
    return (
      <Col className="text-left">
        <div className="w-full">
          <Small>a long answer: {FULL_TOKENS} tokens</Small>
          <div className="relative mt-[0.3em] h-[1.9em]">
            <span aria-hidden="true" className="sc-bar absolute inset-y-0 left-0 rounded-[2px] bg-foreground" style={{ width: share(LIMITS.cut) }} />
            <span className="t-small absolute inset-y-0 right-0 flex items-center justify-center rounded-[2px] border border-dashed border-muted-foreground text-muted-foreground" style={{ left: share(LIMITS.cut) }}>never written</span>
          </div>
          <p className="t-small mt-[0.2em] font-semibold" style={{ paddingLeft: share(LIMITS.cut) }}>↑ limit {LIMITS.cut}</p>
        </div>
        <div className="sc-in w-full" style={wait(500)} {...now(true)}>
          <p className={cn(BOXED, "t-small w-fit font-mono")}>"system": "… Answer in two short sentences."</p>
          <Small className="mt-[0.5em]">Say the answer then has 30 tokens</Small>
          <div className="relative mt-[0.3em] h-[1.9em]">
            <span aria-hidden="true" className="sc-bar absolute inset-y-0 left-0 rounded-[2px] bg-foreground" style={{ width: share(30), ...wait(700) }} />
            <span aria-hidden="true" className="absolute -inset-y-[0.2em] w-[2px] bg-foreground" style={{ left: share(LIMITS.cut) }} />
          </div>
        </div>
      </Col>
    );
  }
  return (
    <Col>
      <Route way="left" label={at === 0 ? "200 OK" : undefined} to={PROVIDER} />
      <Json title="the reply" fields={reply(CUT_SHORT, "max_tokens", at === 0 ? "stop_reason" : "content")} />
    </Col>
  );
}

/* ---------- what the code does with it ---------- */
/** Your code between the customer and the model. */
const Between = ({ left, back, again, out }: { left: string; back: string; again?: string; out?: string }) => (
  <div className="flex w-full items-center gap-[0.4em]">
    <End>{left}</End>
    {out ? <Line way="left" label={out} ms={600} /> : <span className="flex-1" />}
    <End on>your code</End>
    <span className="flex min-w-0 flex-1 flex-col gap-[0.6em]"><Line way="left" label={back} />{again ? <Line way="right" label={again} ms={450} /> : null}</span>
    <End>Model</End>
  </div>
);

export function CallReasons({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Reply className="self-end text-left"><Said text={FULL_SHORT} /></Reply>
      <span className="self-end"><Stop reason="end_turn" /></span>
      <p className="sc-stamp text-[2em] leading-tight font-semibold" style={wait(400)}>right?</p>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Route way="right" to={PROVIDER} />
      <Paper className="self-start text-left" tag="Say a request that could help">to attack a computer</Paper>
      <Route way="left" to={PROVIDER} />
      <Dashed className="sc-in self-end">no text</Dashed>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Route way="left" label="200 OK" to={PROVIDER} />
      <Json title="the reply" fields={reply("", "refusal", "both", "[]").slice(0, 2).map((f) => (f.name === "content" ? { ...f, less: f.value } : f))} />
    </Col>
  );
  if (at === 3) return (
    <Col className={BIG}>
      <Between left="Customer" back="reply" out="answer" />
      <span className="self-end"><Stop reason="end_turn" /></span>
      <Reply className="self-start text-left">Say “I can’t help with that.”</Reply>
      <p className="sc-in self-start rounded-md border-[1.5px] border-control-border bg-card px-[0.9em] py-[0.4em] font-semibold" style={wait(900)}>Talk to a person</p>
    </Col>
  );
  if (at === 4) return (
    <Col className={BIG}>
      <Between left="Customer" back="cut" again="once more" />
      <Small>the same request, with a higher limit; then hand it on</Small>
    </Col>
  );
  if (at === 5) return (
    <Col className={BIG}>
      <Between left="A person" back="refusal" out="hand over" />
      <Small>the chat goes on with a person</Small>
    </Col>
  );
  return (
    <Col>
      <Title className="!mb-0">Stop reasons</Title>
      {["max_tokens", "end_turn", "refusal"].map((reason, i) => <p key={reason} className={cn(BOXED, "sc-in w-[12em] font-mono")} style={wait(i * 100)}>"{reason}"</p>)}
      <p {...now(true)} className="sc-in w-[12em] rounded-md border-[1.5px] border-dashed border-foreground px-[0.6em] py-[0.3em] font-semibold" style={wait(600)}>a new one ?</p>
    </Col>
  );
}

/* ---------- the next message ---------- */
const chat = (roles?: boolean): Field[] => [
  { name: "messages", lit: true, value: <>[<br />{message("user", QUESTION, roles)},<br />{message("assistant", "Hello! …", roles)},<br />{message("user", NEW_MESSAGE, roles)}<br />]</> },
];

export function CallHistory({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Ask className="sc-in self-start text-left">{QUESTION}</Ask>
      <Reply className="sc-in self-end text-left"><Said text={FULL_SHORT} /></Reply>
      <div className="sc-in self-start" style={wait(500)} {...now(true)}><Ask className="border-[1.5px] !border-foreground text-left">{NEW_MESSAGE}</Ask></div>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Route way="right" to={<>Provider<span className="t-small block font-semibold">model ?</span></>} />
      <Json title="only the new message" fields={[{ name: "messages", lit: true, value: <>[{message("user", NEW_MESSAGE)}]</> }]} />
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Route way="right" to={PROVIDER} />
      <div className="grid w-full grid-cols-2 items-start gap-[0.8em] text-left">
        <Paper tag="you send"><p className="t-small">{NEW_MESSAGE}</p></Paper>
        <Paper tag="kept at the provider" className="sc-in"><p className="t-small">the question</p><p className="t-small">the answer</p></Paper>
      </div>
      <div className="sc-in w-full" style={wait(500)} {...now(true)}>
        <div aria-hidden="true" className="flex gap-[2px]">
          {["question", "answer", "new message"].map((part) => <span key={part} className="t-small flex-1 rounded-[2px] border-[1.5px] border-foreground bg-accent py-[0.3em] font-semibold">{part}</span>)}
        </div>
        <Small className="mt-[0.3em]">you pay for all of it, as input tokens</Small>
      </div>
    </Col>
  );
  return (
    <Col>
      <Route way="right" to={PROVIDER} />
      <Json title="the next request" fields={chat(at === 3)} />
    </Col>
  );
}

/* ---------- the price of one call ---------- */
/** Two columns on one scale from 0. */
const Prices = ({ names, values }: { names: [string, string]; values: [string, string] }) => (
  <Col>
    <Title className="!mb-0">Price for a million tokens</Title>
    <div className="flex items-end justify-center gap-[2.5em]">
      {[PRICE_IN, PRICE_OUT].map((price, i) => (
        <div key={i} className="flex w-[6em] flex-col items-center gap-[0.3em]">
          <b className="sc-fade font-semibold" style={wait(400)}>{values[i]}</b>
          <span aria-hidden="true" className={cn("sc-rise block w-full rounded-[2px]", i ? "bg-foreground" : "border border-foreground bg-foreground/35")} style={{ height: `${(9 * price) / PRICE_OUT}em`, ...wait(i * 200) }} />
          <span className="t-small text-muted-foreground">{names[i]}</span>
        </div>
      ))}
    </div>
  </Col>
);

export function CallBill({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Route way="left" to={PROVIDER} />
      <Json title="the reply" fields={reply(FULL_SHORT, "end_turn", "usage")} />
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Route way="right" to={PROVIDER} />
      <Json title="the request" fields={request([], LIMITS.full).map((f) => (f.name === "system" || f.name === "messages" ? { ...f, value: f.less, lit: true } : f))} />
      <p {...now(true)} className="sc-stamp text-[1.3em] font-semibold" style={wait(300)}>{IN_TOKENS} input tokens</p>
    </Col>
  );
  if (at === 2) return (
    <Col className="text-left">
      <Title className="!mb-0">Output tokens</Title>
      <div className="w-full">
        <Bars label="5.5em" room="3em" rows={[{ label: `limit ${LIMITS.cut}`, value: CUT_TOKENS / FULL_TOKENS, text: CUT_TOKENS, tone: "quiet" }, { label: `limit ${LIMITS.full}`, value: 1, text: FULL_TOKENS }]} />
      </div>
    </Col>
  );
  if (at === 3) return <Prices names={["input", "output"]} values={["1 part", "about 5"]} />;
  if (at === 4) return (
    <Col className="text-left">
      <div className="flex w-full items-center gap-[0.5em]">
        <span className="t-small w-[9em] rounded border border-foreground bg-foreground/15 px-[0.4em] py-[0.9em] text-center font-semibold">the prompt, {IN_TOKENS} tokens</span>
        <Line way="right" label="1 pass" />
        <End>Model</End>
      </div>
      {range(3).map((i) => (
        <div key={i} className="flex w-full items-center gap-[0.5em]">
          <span className="t-small w-[9em] text-right">new token {i + 1}</span>
          <Line way="left" label="1 pass" ms={500 + i * 250} />
          <End>Model</End>
        </div>
      ))}
      <Small>… and so on, one pass for each new token</Small>
    </Col>
  );
  return <Prices names={["input", "output"]} values={[`${PRICE_IN} euro`, `${PRICE_OUT} euros`]} />;
}

/* ---------- why an API ---------- */
export function CallWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <div className="relative h-[13em] w-full">
        <p className="absolute bottom-0 left-0 flex h-[7em] w-[9em] items-end rounded-lg border-[1.5px] border-dashed border-foreground p-[0.5em] text-left font-semibold">your machine</p>
        <p className="sc-in absolute top-0 right-0 flex h-[11em] w-[75%] items-start justify-end rounded-lg border border-foreground bg-foreground/15 p-[0.6em] text-right font-semibold" style={wait(400)}>a model with very<br />many parameters</p>
      </div>
      <Say tone="bad" ms={800}>It does not fit</Say>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Route way="right" label="HTTP" to={PROVIDER} />
      <p className={cn(BOXED, "sc-in tabular-nums")} style={wait(500)}>you pay for <b>{IN_TOKENS}</b> input and <b>{FULL_TOKENS}</b> output tokens</p>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-[0.6em]">
        <Ask className="text-left"><span className="t-small">{QUESTION}</span></Ask>
        <span aria-hidden="true" className="h-[9em] border-l-2 border-dashed border-foreground" />
        <div className="rounded-lg border-[1.5px] border-muted-foreground p-[0.6em]">
          <p className="font-semibold">Provider</p>
          {["the model", "the price"].map((part, i) => <p key={part} className={cn(BOXED, "sc-in t-small mt-[0.4em]")} style={wait(500 + i * 200)}>{part} can change</p>)}
        </div>
      </div>
      <Small>your customer’s words leave your machines</Small>
    </Col>
  );
  if (at === 3) return (
    <Col className={BIG}>
      <div className="flex w-full items-center gap-[0.3em]">
        <End className="t-small">your code</End>
        <Line way="right" />
        <End className="t-small" on>library</End>
        <Line way="right" label="OpenAI’s request form" ms={300} />
        <span className="flex flex-col gap-[0.4em]">{["service A", "service B", "service C"].map((name, i) => <span key={name} className={cn(BOXED, "sc-in t-small text-center font-semibold")} style={wait(500 + i * 150)}>{name}</span>)}</span>
      </div>
      <Small>Say three services that take the same request form</Small>
    </Col>
  );
  return (
    <Col>
      <div className="w-full rounded-xl border-[1.5px] border-muted-foreground p-[0.8em]">
        <p className="mb-[0.8em] font-semibold">your computer</p>
        <div className="flex items-center gap-[0.5em]">
          <End>Deskly</End>
          <span className="flex flex-1 flex-col gap-[0.6em]"><Line way="right" label="request" /><Line way="left" label="reply" ms={500} /></span>
          <End>Ollama<span className="t-small block font-normal text-muted-foreground">model</span></End>
        </div>
      </div>
      <Small>the request and the reply stay on it</Small>
    </Col>
  );
}

/* ---------- the bill by hand ---------- */
const CALL = { in: 1000, out: 200 };
const euros = (tokens: number, price: number) => (tokens * price) / 1_000_000;
export function CallHand({ at }: { at: number }) {
  const parts = [["input", CALL.in, PRICE_IN], ["output", CALL.out, PRICE_OUT]] as const;
  const total = euros(CALL.in, PRICE_IN) + euros(CALL.out, PRICE_OUT);
  return (
    <Col className="text-left">
      {parts.map(([name, tokens, price], i) => (
        <div key={name} className="w-full" {...now(at === i + 1)}>
          <p><b className="font-semibold">{n(tokens)} {name} tokens</b> <span className="t-small text-muted-foreground">at {price} € a million</span></p>
          <span aria-hidden="true" className={cn("sc-bar mt-[0.3em] block h-[1.9em] rounded-[2px]", i ? "bg-foreground" : "border border-foreground bg-foreground/35")} style={{ width: `${(100 * tokens) / CALL.in}%`, ...wait(i * 200) }} />
          {at > i ? <p className="sc-fade mt-[0.2em] font-semibold tabular-nums">= {euros(tokens, price)} €</p> : null}
        </div>
      ))}
      {at === 3 ? (
        <div className={cn(BOXED, "sc-in w-full")} {...now(true)}>
          <p className="font-semibold tabular-nums">{total} € for one call</p>
          <p className="tabular-nums">× {n(1000)} calls = <b>{total * 1000} € a day</b></p>
        </div>
      ) : null}
      {at === 4 ? (
        <div className="w-full text-center" {...now(true)}>
          <Formula ms={200} say={`The cost is ${CALL.in} times ${PRICE_IN} plus ${CALL.out} times ${PRICE_OUT}, divided by a million.`}>
            <mfrac>
              <mrow><mn>{n(CALL.in)}</mn><mo>×</mo><mn>{PRICE_IN}</mn><mo>+</mo><mn>{CALL.out}</mn><mo>×</mo><mn>{PRICE_OUT}</mn></mrow>
              <mn>{n(1_000_000)}</mn>
            </mfrac>
          </Formula>
        </div>
      ) : null}
    </Col>
  );
}

/* ---------- the chat ---------- */
/** One scale from 0 for every picture of the ten calls. */
const SCALE = Math.max(1000, ...PAGED);
const TONE = { first: "border border-foreground bg-foreground/35", added: "border-t-[1.5px] border-card bg-foreground", one: "bg-foreground", alone: "border-[1.5px] border-foreground bg-card" };
interface Piece { value: number; tone: keyof typeof TONE }
const Key = ({ tone, children }: { tone: keyof typeof TONE; children: ReactNode }) => <span className="inline-flex items-center gap-[0.35em]"><i aria-hidden="true" className={cn("inline-block size-[0.8em]", TONE[tone])} />{children}</span>;

/** The input of the calls of a chat. Each call has one column or two, and a column can have parts, one on the other. */
function Calls({ calls, tags = {}, title, keys, foot }: { calls: Piece[][][]; tags?: Record<number, number>; title: string; keys?: ReactNode; foot?: ReactNode }) {
  return (
    <Col className="!gap-[0.45em]">
      <Title className="!mb-0">{title}</Title>
      <div className="mt-[1.3em] flex h-[11em] w-full items-end gap-[0.4em] border-b border-muted-foreground max-[899px]:h-[8em]">
        {calls.map((columns, i) => (
          <div key={i} className="relative flex h-full min-w-0 flex-1 items-end gap-[2px]">
            {columns.map((pieces, c) => (
              <span key={c} className="sc-rise flex h-full min-w-0 flex-1 flex-col-reverse" style={wait(i * 60)}>
                {pieces.map((piece, p) => <i key={p} aria-hidden="true" className={cn("block shrink-0", TONE[piece.tone])} style={{ height: `${(100 * piece.value) / SCALE}%` }} />)}
              </span>
            ))}
            {tags[i] !== undefined ? <b className="sc-fade t-small absolute left-1/2 -translate-x-1/2 font-semibold tabular-nums" style={{ bottom: `${(100 * tags[i]!) / SCALE}%`, ...wait(500) }}>{n(tags[i]!)}</b> : null}
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="t-small flex w-full gap-[0.4em] text-muted-foreground">{calls.map((_, i) => <span key={i} className="flex-1 text-center">{i + 1}</span>)}</div>
      <p className="t-small text-muted-foreground">input tokens of each call, 1 to {calls.length}</p>
      {keys ? <p className="t-small flex flex-wrap justify-center gap-x-[1em]">{keys}</p> : null}
      {foot}
    </Col>
  );
}
const LAST = HISTORY.length - 1;
const ends = (values: number[]) => ({ 0: values[0]!, [LAST]: values[LAST]! });

export function CallGrows({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="text-left">
      {range(3).map((i) => (
        <div key={i} className="sc-in flex w-full items-center gap-[0.6em]" style={wait(i * 300)} {...now(i === 2)}>
          <span className="t-small w-[3.5em] shrink-0 text-muted-foreground">call {i + 1}</span>
          {range(3).map((t) => <span key={t} className={cn("t-small flex-1 rounded-[0.25em] border py-[0.5em] text-center font-semibold", t > i ? "invisible" : t < i ? "border-foreground bg-foreground/15" : "border-[1.5px] border-foreground bg-card")}>{t < i ? "turn" : "message"} {t + 1}</span>)}
        </div>
      ))}
      <Small className="text-center">a turn: a message and its answer<br />filled: sent again</Small>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Route way="right" to={PROVIDER} />
      <Paper tag="system prompt, in each call" className="sc-in self-start text-left">{SHORT_SYSTEM}</Paper>
      <Paper tag="message 1 of 10" className="sc-in self-start text-left"><p>{FIRST_TURN}</p></Paper>
    </Col>
  );
  return <Calls title="Each message alone" tags={ends(ALONE)} calls={ALONE.map((value) => [[{ value, tone: "alone" }]])} foot={<p {...now(true)} className="sc-stamp font-semibold" style={wait(900)}>together: {n(ALONE_SUM)}</p>} />;
}

export function CallAdded({ at }: { at: number }) {
  if (at <= 1) {
    const sizes = range(10).map((i) => i + 1);
    return (
      <Calls title="Say a simple chat" tags={{ 0: 100, 9: 1000 }}
        calls={sizes.map((k) => [at ? range(k).map(() => ({ value: 100, tone: "added" as const })) : [{ value: 100 * k, tone: "one" as const }]])}
        foot={at ? <p {...now(true)} className="sc-fade font-semibold">55 parts of 100 = {n(5500)} tokens</p> : null} />
    );
  }
  if (at === 2) return (
    <Calls title="Our chat of ten messages" tags={ends(HISTORY)}
      calls={HISTORY.map((value, i) => [[{ value, tone: "one" }], [{ value: ALONE[i]!, tone: "alone" }]])}
      keys={<><Key tone="one">in one chat</Key><Key tone="alone">each message alone</Key></>} />
  );
  return (
    <Calls title="Our chat of ten messages" tags={ends(HISTORY)}
      calls={HISTORY.map((value, i) => [[{ value: HISTORY[0]!, tone: "first" }, ...(at === 3 ? HISTORY.slice(1, i + 1).map((v, k) => ({ value: v - HISTORY[k]!, tone: "added" as const })) : [{ value: value - HISTORY[0]!, tone: "added" as const }])]])}
      keys={<><Key tone="first">as large as call 1: {HISTORY[0]}</Key><Key tone="added">{at === 3 ? `one part for each later turn: ${ADDED_LOW} to ${ADDED_HIGH} tokens` : `old turns in call 10: ${n(HISTORY[LAST]! - HISTORY[0]!)}`}</Key></>} />
  );
}

/** One call as one bar, on the scale of all calls. */
const Strip = ({ parts, name }: { name?: string; parts: { value: number; name: string; className: string }[] }) => (
  <div className="w-full text-left">
    {name ? <p className="t-small text-muted-foreground">{name}</p> : null}
    <div className="flex h-[2.6em] w-full gap-[2px]">
      {parts.map((part, i) => <span key={i} className={cn("sc-fade t-small flex items-center justify-center overflow-hidden rounded-[2px] border px-[0.2em] text-center leading-tight font-semibold", part.className)} style={{ width: `${(100 * part.value) / SCALE}%` }}>{part.name}</span>)}
    </div>
  </div>
);
const PART = { pages: "border-foreground bg-foreground/35", old: "border-foreground bg-foreground text-background", same: "border-foreground bg-foreground/15", page: "border-foreground bg-accent", gone: "border-dashed border-muted-foreground bg-card text-muted-foreground line-through" };
const FRAME = "outline-2 outline-offset-2 outline-foreground";

const Box = ({ children, className }: { children: ReactNode; className: string }) => <span className={cn("sc-fade t-small flex flex-1 items-center justify-center rounded-[2px] border px-[0.2em] py-[0.5em] text-center leading-tight font-semibold", className)}>{children}</span>;

export function CallPaged({ at }: { at: number }) {
  const first = PAGED[0]!, last = PAGED[LAST]!;
  if (at === 0) return (
    <Calls title="The same chat, with six help pages" tags={ends(PAGED)}
      calls={PAGED.map((value) => [[{ value: first, tone: "first" }, { value: value - first, tone: "added" }]])}
      keys={<><Key tone="first">as large as call 1, with the pages</Key><Key tone="added">old turns</Key></>}
      foot={<p {...now(true)} className="sc-stamp font-semibold" style={wait(900)}>together: {n(PAGED_SUM)}</p>} />
  );
  if (at === 1) return (
    <Col className="text-left">
      <Title className="!mb-0">Input of the ten calls, with pages</Title>
      <div className="w-full">
        <Bars label="6.5em" room="3.6em" rows={[{ label: "in one chat", value: 1, text: n(PAGED_SUM) }, { label: "each alone", value: PAGED_ALONE_SUM / PAGED_SUM, text: n(PAGED_ALONE_SUM), tone: "quiet" }]} />
      </div>
    </Col>
  );
  const old = last - first;
  if (at === 2 || at === 3) return (
    <Col>
      <Title className="!mb-0">Call 10, part by part</Title>
      <div {...now(true)} className="w-full">
        <Strip parts={at === 2
          ? [{ value: first, name: "mostly pages", className: cn(PART.pages, FRAME) }, { value: old, name: "old turns", className: PART.old }]
          : [{ value: first, name: "mostly pages", className: PART.pages }, { value: old / 2, name: "left out", className: cn(PART.gone, FRAME) }, { value: old / 2, name: "turns", className: PART.old }]} />
      </div>
      {at === 3 ? <p className="sc-in font-semibold" style={wait(500)}>model: what did they say ?</p> : null}
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Strip name="call 9" parts={[{ value: PAGED[8]!, name: "the text of call 9", className: PART.same }]} />
      <Strip name="call 10" parts={[{ value: PAGED[8]!, name: "the same start", className: cn(PART.same, FRAME) }, { value: last - PAGED[8]!, name: "", className: PART.old }]} />
      <Small>call 10 has a short new end</Small>
    </Col>
  );
  const moved = at === 6;
  return (
    <Col>
      {["A", "B"].map((k) => (
        <div key={k} className="w-full text-left">
          <Small>question {k}</Small>
          <div className="mt-[0.3em] flex items-stretch gap-[0.3em]">
            {moved ? (
              <>
                <span className={cn("flex flex-[2] gap-[0.3em] rounded-[2px]", FRAME)}><Box className={PART.pages}>fixed text</Box><Box className={PART.old}>old turns</Box></span>
                <Box className={PART.page}>page {k} + question</Box>
              </>
            ) : (
              <>
                <span className={cn("flex flex-1 rounded-[2px]", FRAME)}><Box className={PART.pages}>fixed text</Box></span>
                <span className="mx-[0.15em] self-center font-semibold text-bad" aria-hidden="true">✕</span>
                <Box className={PART.page}>page {k}</Box>
                <Box className={PART.old}>old turns</Box>
                <Box className={PART.page}>question</Box>
              </>
            )}
          </div>
        </div>
      ))}
      {moved ? <Small>the framed start is the same for both questions</Small> : <Say tone="bad" ms={400}>the texts differ from the page on</Say>}
    </Col>
  );
}

/* ---------- the parts of a reply ---------- */
export function CallParts({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Route way="left" to={PROVIDER} />
      <Json title="the reply" fields={reply(CUT_SHORT, "max_tokens", "content")} />
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Route way="right" to={PROVIDER} />
      <Json title="asked again" fields={request(["max_tokens"], LIMITS.thinking).map((f) => (f.name === "thinking" ? { ...f, value: `{"type": "disabled"}`, less: `{"type": "disabled"}`, gone: true } : f))} />
    </Col>
  );
  if (at === 4) return (
    <Col className="text-left">
      <Title className="!mb-0">Output tokens</Title>
      <div className="w-full">
        <Bars label="6.5em" room="3.6em" rows={[{ label: "no thinking", value: FULL_TOKENS / THOUGHT_TOKENS, text: n(FULL_TOKENS), tone: "quiet" }, { label: "with thinking", value: 1, text: n(THOUGHT_TOKENS) }]} />
      </div>
    </Col>
  );
  return (
    <Col className="text-left">
      <Title className="!mb-0"><C>"content"</C>: two parts</Title>
      <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.5em]">
        <p className="font-mono font-semibold">"type": "thinking"</p>
        <p className="t-small text-muted-foreground">{THOUGHT_START} …</p>
        {at === 3 ? <p className="sc-fade font-semibold">✕ not the answer</p> : null}
      </div>
      <div {...now(at === 3)} className={cn("sc-in w-full rounded-lg border bg-card px-[0.8em] py-[0.5em]", at === 3 && "border-2 border-foreground bg-accent")} style={wait(300)}>
        <p className="font-mono font-semibold">"type": "text"</p>
        <p className="t-small">{THOUGHT_ANSWER}: …</p>
      </div>
      {at === 3 ? <p className="sc-fade font-semibold" style={wait(600)}>↑ the answer: take it by its type</p> : null}
    </Col>
  );
}

/* ---------- other names ---------- */
export function CallNames({ at }: { at: number }) {
  if (at === 0) return (
    <Col className={BIG}>
      <div className="flex w-full items-center gap-[0.5em]">
        <End>Deskly</End>
        <span className="flex flex-1 flex-col gap-[2.2em]"><Line way="right" label="one form" /><Line way="right" label="another form" ms={450} /></span>
        <span className="flex flex-col gap-[1.2em]">{["Provider 1", "Provider 2"].map((name) => <End key={name}>{name}</End>)}</span>
      </div>
    </Col>
  );
  if (at <= 2) return (
    <Col className={BIG}>
      <Sheet even head={["Anthropic", "Chat Completions"]} rows={[["stop_reason", "finish_reason"], ...(at === 2 ? [["max_tokens", "length"], ["end_turn", "stop"]] : [])].map((row) => row.map((name) => <C key={name}>{name}</C>))} />
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Json title="Anthropic" fields={[{ name: "system", value: `"You are …"`, lit: true }, { name: "messages", value: `[{"role": "user", …}]` }]} />
      <Json title="Chat Completions" fields={[{ name: "messages", lit: true, value: <>[<br />{"{"}<b>"role": "system"</b> or <b>"developer"</b>, …{"}"},<br />{"{"}"role": "user", …{"}"}<br />]</> }]} />
    </Col>
  );
  if (at === 4) return (
    <Col>
      <div className="max-[899px]:text-[length:var(--smallest)]">
        <Sheet head={["", "Anthropic", "Chat Compl.", "Responses"]} rows={[["system prompt", <C>system</C>, "a message", <C>instructions</C>], ["the chat", <C>messages</C>, <C>messages</C>, <C>input</C>], ["the answer", <C>content</C>, <C>message</C>, <C>output</C>], ["stop reason", <Long a="stop_" b="reason" />, <Long a="finish_" b="reason" />, <C>status</C>]]} />
      </div>
      <Small>With <C>status</C> <C>incomplete</C>, the field <C>incomplete_details</C> says why</Small>
    </Col>
  );
  return (
    <Col>
      <Route way="right" label="copied" to={PROVIDER} />
      <Json fields={[{ name: "temperature", value: "0", lit: true }, { name: "messages", value: "[ … ]" }]} />
      <Route way="left" label="400" to={PROVIDER} />
      <Say tone="bad" ms={400}>Say this model refuses it</Say>
    </Col>
  );
}

/* ---------- the key ---------- */
const Holder = ({ name, children, on }: { name: string; children?: ReactNode; on?: boolean }) => (
  <div className={cn(BOXED, "t-small min-w-0 text-center font-semibold", on && "shrink-0 border-[1.5px] border-foreground bg-accent")}>
    <p>{name}</p>
    {children ? <div className="mt-[0.4em]">{children}</div> : null}
  </div>
);
const KEY = <span className="block whitespace-nowrap"><span className="block font-mono">x-api-key:</span><Mark>Deskly’s key</Mark></span>;
/** The arrows keep a length on a phone, where the boxes would take all the room. */
const Hop = ({ ms }: { ms?: number }) => <span className="flex min-w-[2em] flex-1"><Line way="right" ms={ms} /></span>;

export function CallKey({ at }: { at: number }) {
  if (at === 0) return (
    <Col className={BIG}>
      <div className="flex w-full items-center gap-[0.4em]">
        <Holder name="Deskly’s web page" on>{KEY}</Holder>
        <Hop />
        <End className="t-small">Provider</End>
      </div>
      <Paper tag="bill" className="sc-in self-end text-left"><p className="font-semibold">to pay: Deskly</p></Paper>
    </Col>
  );
  return (
    <Col className={BIG}>
      <div className="flex w-full items-center gap-[0.3em]">
        <Holder name="Deskly’s web page"><p className="font-normal text-muted-foreground">no key</p></Holder>
        <Hop />
        <Holder name="your server" on>{KEY}</Holder>
        <Hop ms={400} />
        <End className="t-small">Provider</End>
      </div>
    </Col>
  );
}

/* ---------- the stream ---------- */
/** The start of the longer answer in small parts, up to a place inside its second sentence. */
const PARTS = FULL.replace(/\*\*/g, "").match(/(\S+\s*){1,3}/g)!.slice(0, 9);
export function CallStream({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Ask className="self-start text-left">{QUESTION}</Ask>
      <Reply className="self-end text-left leading-loose">
        {PARTS.map((part, i) => <Fragment key={i}><span className="sc-in rounded-[0.25em] border border-control-border bg-accent px-[0.25em] py-[0.1em] whitespace-nowrap" style={wait(i * 200)}>{part.trim()}</span> </Fragment>)}
        <span aria-hidden="true" className="sc-fade" style={wait(PARTS.length * 200)}>▍</span>
      </Reply>
    </Col>
  );
  return (
    <Col className="text-left">
      {[false, true].map((broken) => (
        <div key={String(broken)} className="w-full" {...now(broken)}>
          <Small>{broken ? "a stream that breaks" : "a stream that ends"}</Small>
          <div className="mt-[0.3em] flex items-center gap-[0.3em]">
            {range(broken ? 3 : 6).map((i) => <i key={i} aria-hidden="true" className="sc-in block h-[1.6em] w-[1.6em] rounded-[0.25em] border border-foreground bg-card" style={wait((broken ? 900 : 0) + i * 110)} />)}
            {broken ? <span aria-hidden="true" className="sc-fade text-[1.6em] leading-none font-semibold text-bad" style={wait(1250)}>✕</span> : null}
          </div>
          <div className="mt-[0.4em]">
            {broken ? <Say tone="bad" ms={1350}>No stop reason: counts as cut</Say> : <span className="sc-in inline-block" style={wait(700)}><Stop reason="end_turn" /></span>}
          </div>
        </div>
      ))}
    </Col>
  );
}
