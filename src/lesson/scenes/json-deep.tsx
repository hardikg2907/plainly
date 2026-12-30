import { ArrowRightIcon, CheckIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { AGAIN, CASE, COUNTS, CUT, DATES, KEYBOARD, PROMPTS, ROWS, SEEN, TOTAL, WRONG_BUT_POSSIBLE, WRONG_BUT_POSSIBLE_ANSWER } from "./json.data";
import { Answer, Gate, Step, Tokens, Program, Wrong } from "./json-check-parts";
import { C, Card, Col, Counts, Lines, marked, Msg, Raw, Small } from "./json-parts";
import { BOXED, Down, Sheet } from "./parts";
import { now, range, Say, wait } from "./shapes";

const N = COUNTS.messages;
const { cut, inPrompt, retry, checks, allGiven, sameInput } = COUNTS;
const { cost, days } = COUNTS.decide;
const MISSING = COUNTS.sets.no_order;
const Pass = ({ ok, children, ms }: { ok: boolean; children: ReactNode; ms?: number }) => <p className={cn(BOXED, "w-full text-left", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}><Say tone={ok ? "ok" : "bad"}>{children}</Say></p>;

/* ---------- why a schema ---------- */
export function JsonWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Card tag="a pattern"><p className="font-semibold">“D-” and five digits</p></Card>
      <Pass ok ms={300}>order D-48213: found</Pass>
      <Pass ok={false} ms={700}>my order 48213: missed</Pass>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.3em]">
      <Msg>a message in free words</Msg>
      {["model", "JSON in the answer", "repair code", "your code"].map((part, i) => (
        <div key={part} className="flex w-full flex-col items-center gap-[0.3em]"><Down ms={i * 250} /><Step on={part === "repair code"} ms={i * 250 + 100}>{part}</Step></div>
      ))}
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Raw tag="say JSON mode: valid, but any fields">{"{\"order_id\": \"D-48213\", \"product\": \"lamp\"}"}</Raw>
      <Raw tag="with a schema: these four fields" on>{"{\"order\": \"D-48213\", \"item\": \"lamp\", \"quantity\": 1, \"price\": 49.9}"}</Raw>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Lines tag="a pattern in the schema" lines={[{ text: "\"order\": {" }, { text: "\"type\": \"string\",", indent: 1 }, { text: "\"pattern\": \"^D-\\\\d{5}$\"", indent: 1, lit: true }, { text: "}" }]} />
      <Pass ok ms={400}>D-12345 fits the pattern</Pass>
      <Wrong ms={800}>invented, and it has the right form</Wrong>
    </Col>
  );
  if (at === 4) return (
    <Col>
      {([["APIs that take a schema", ["OpenAI", "Claude", "Gemini", "Ollama: format"]], ["libraries for open models", ["XGrammar", "Outlines"]]] as const).map(([name, tools], g) => (
        <Card key={name} tag={name} ms={g * 400}>
          <p className="flex flex-wrap gap-[0.4em]">{tools.map((t) => <span key={t} className="rounded border-[1.5px] border-muted-foreground px-[0.5em] font-semibold">{t}</span>)}</p>
        </Card>
      ))}
    </Col>
  );
  if (at === 5) return (
    <Col>
      <Raw tag="your type, with Pydantic">{"class Return(BaseModel):\n    quantity: int"}</Raw>
      <Down ms={300} />
      <Raw tag="the schema from it">{"{\"quantity\": {\"type\": \"integer\"}}"}</Raw>
      <Down ms={600} />
      <Step ms={800}>the answer is checked against <C>Return</C></Step>
    </Col>
  );
  return (
    <Col>
      {([["Pydantic as it is", <><C>"2"</C> becomes <C>2</C></>, true], ["strict mode", <><C>"2"</C> is an error</>, false]] as const).map(([mode, out, ok], i) => (
        <div key={mode} className="flex w-full items-center gap-[0.5em]">
          <span className="shrink-0 rounded-md border bg-card px-[0.5em] py-[0.2em] font-mono font-semibold">"2"</span>
          <ArrowRightIcon aria-hidden="true" className="size-[1.2em] shrink-0 text-muted-foreground" />
          <Card tag={mode} ms={i * 500} on={!i}><Say tone={ok ? "ok" : "bad"}>{out}</Say></Card>
        </div>
      ))}
    </Col>
  );
}

/* ---------- one step by hand ---------- */
const HAND = [["\"", 50], ["null", 20], ["unknown", 20], ["the", 10]] as const;
const ALLOWED = 2;
const LEFT = HAND.slice(0, ALLOWED).reduce((sum, [, p]) => sum + p, 0);
const hand = (step: number) => HAND.map(([token, p], i) => {
  const out = step > 0 && i >= ALLOWED, q = step === 2 && i < ALLOWED ? (100 * p) / LEFT : p;
  return { token, p: out ? 0 : q / 100, out, lit: step === 2 && i < ALLOWED, text: out ? "0%" : `${Number(q.toFixed(1))}%` };
});

export function JsonHand({ at }: { at: number }) {
  if (at <= 2) return (
    <Col>
      <Raw tag="say the answer so far">{"{\"order\":"}</Raw>
      <Program on={at > 0} rule={at === 0 ? "the next tokens" : <>allows: a text or <C>null</C></>}><Tokens rows={hand(at)} /></Program>
      {at === 2 ? (
        <div className="flex flex-col gap-[0.2em] font-semibold tabular-nums" {...now(true)}>
          <p className="sc-in" style={wait(400)}><C>"</C>: {HAND[0][1]} ÷ {LEFT} = {((100 * HAND[0][1]) / LEFT).toFixed(1)}%</p>
          <p className="sc-in" style={wait(700)}><C>null</C>: {HAND[1][1]} ÷ {LEFT} = {((100 * HAND[1][1]) / LEFT).toFixed(1)}%</p>
        </div>
      ) : null}
    </Col>
  );
  return (
    <Col>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        <Card tag={<>top-k removes</>} ms={0}><p className="font-semibold">unlikely tokens</p></Card>
        <Card tag="a schema removes" ms={300} on><p className="font-semibold">tokens that break the form</p></Card>
      </div>
      <div className="grid w-full grid-cols-2 gap-[0.6em]"><Down ms={600} /><Down ms={600} /></div>
      <Step ms={800}>divide by the new total</Step>
    </Col>
  );
}

/* ---------- what is allowed next ---------- */
const State = ({ children, on }: { children: ReactNode; on?: boolean }) => <span className={cn("block w-full rounded-md border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.2em] text-center font-semibold whitespace-nowrap", on && "border-foreground bg-accent")}>{children}</span>;
/** An arrow down, from one box to the next. Its name stands above the line, not on it. */
const Fall = ({ label, ms = 0, long }: { label?: ReactNode; ms?: number; long?: boolean }) => (
  <span className={cn("sc-fade flex flex-col items-center", long && "flex-1")} style={wait(ms)}>
    {label ? <span className="t-small font-semibold whitespace-nowrap">{label}</span> : null}
    <span aria-hidden="true" className={cn("min-h-[0.9em] w-[2px] bg-foreground", long && "flex-1")} />
    <span aria-hidden="true" className="size-0 rotate-90 border-y-[0.3em] border-l-[0.5em] border-y-transparent border-l-foreground" />
  </span>
);
/** The places inside a whole number. The first screen shows the three main ones, and the next adds the way over a minus sign. */
const Places = ({ minus }: { minus?: boolean }) => (
  <div className="flex w-full flex-col items-center gap-[0.15em]">
    <State on>start</State>
    <div className="grid min-h-[7em] w-full grid-cols-2 gap-[0.6em]">
      {minus ? (
        <>
          <div className="flex flex-col items-center gap-[0.15em]"><Fall label={<C>-</C>} /><State>after <C>-</C></State><Fall label="a digit" ms={700} long /></div>
          <div className="flex flex-col items-center"><Fall label="a digit" ms={300} long /></div>
        </>
      ) : <div className="col-span-2 flex flex-col items-center"><Fall long /></div>}
    </div>
    <State>inside</State>
    <Fall label={minus ? <C>,</C> : undefined} ms={minus ? 1000 : 400} />
    <State>done</State>
  </div>
);
const Next = ({ token, ok, children, ms }: { token: string; ok: boolean; children: ReactNode; ms: number }) => (
  <li className={cn("sc-in grid grid-cols-[5em_1.2em_minmax(0,1fr)] items-center gap-[0.6em] rounded border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.25em]", !ok && "border-dashed")} style={wait(ms)}>
    <code className="text-right font-mono font-semibold">{token}</code>
    {ok ? <CheckIcon aria-label="fits" className="size-[1.1em] text-good" /> : <XIcon aria-label="does not fit" className="size-[1.1em] text-bad" />}
    <span className="text-left">{children}</span>
  </li>
);

export function JsonStates({ at }: { at: number }) {
  if (at <= 1) return (
    <Col>
      <Raw tag="say the answer so far">{"\"quantity\":"}</Raw>
      <Places minus={at === 1} />
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Raw tag="say the answer so far">{"\"quantity\": 5"}</Raw>
      <Program on rule="allows: a whole number">
        <ul className="flex w-full flex-col gap-[0.35em]">
          <Next token="a digit" ok ms={0}>stays inside</Next>
          <Next token="," ok ms={300}>done: on to <C>price</C></Next>
          <Next token="}" ok={false} ms={600}><C>price</C> is still missing</Next>
        </ul>
      </Program>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Raw tag="say the answer so far">{"\"quantity\":"}</Raw>
      <Program on rule="allows: a whole number">
        <ul className="flex w-full flex-col gap-[0.35em]">
          <Next token="12" ok ms={0}><C>1</C> fits, then <C>2</C> fits</Next>
          <Next token="12," ok ms={300}>all three characters fit</Next>
          <Next token="5}" ok={false} ms={600}><C>5</C> fits, and <C>{"}"}</C> does not</Next>
        </ul>
      </Program>
    </Col>
  );
  return (
    <Col>
      <Card tag="the vocabulary: each token is checked">
        <div aria-hidden="true" className="grid grid-cols-[repeat(24,minmax(0,1fr))] gap-[2px]">{range(120).map((i) => <i key={i} className="sc-in block aspect-square rounded-[1px] bg-foreground/35" style={wait(i * 4)} />)}</div>
      </Card>
      <Small>lists that are ready for each place</Small>
      {([["start", "0 1 2 … 9 -"], [<>after <C>-</C></>, "0 1 2 … 9"], ["inside", "0 1 2 … 9 ,"]] as const).map(([place, tokens], i) => (
        <div key={tokens} className="flex w-full items-center gap-[0.6em]">
          <span className="w-[4.5em] shrink-0"><State>{place}</State></span>
          <span className="sc-in flex-1 rounded-md border bg-card px-[0.6em] py-[0.25em] text-left font-mono font-semibold" style={wait(500 + i * 300)}>{tokens}</span>
        </div>
      ))}
    </Col>
  );
}

/* ---------- does the model see the schema ---------- */
export function JsonSees({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Small>the lamp message, sent twice</Small>
      <div className="grid w-full grid-cols-2 items-stretch gap-[0.6em]">
        {([["without the schema", SEEN.without], ["with the schema", SEEN.with]] as const).map(([name, tokens], i) => (
          <Card key={name} tag={name} ms={i * 400}><p className="text-[1.6em] leading-tight font-semibold tabular-nums">{tokens}</p><p className="t-small">input tokens</p></Card>
        ))}
      </div>
      <Counts rows={[{ label: "messages with the same count both times", value: sameInput.ours, all: N, lit: true }]} />
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Card tag="Anthropic"><p>the provider adds <b>its own lines</b> about the format to the system prompt</p></Card>
      <Card tag="Ollama" ms={400} on><p><b>you</b> write the schema into the prompt</p></Card>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Lines tag="say a field with a rule" lines={[{ text: "\"price\": {" }, { text: "\"type\": \"number\",", indent: 1 }, { text: "\"description\": \"for one item\"", indent: 1, lit: true }, { text: "}" }]} />
      <div className="grid w-full grid-cols-2 items-stretch gap-[0.6em]">
        <Card tag="some providers" ms={300}><p className="font-semibold">the model reads it</p></Card>
        <Card tag="Ollama, in our test" ms={600} on><p className="font-semibold">the model got no part of the schema</p></Card>
      </div>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Counts title="The schema written into the prompt" rows={[
        { label: <>no price, and <C>price</C> was <C>null</C></>, value: inPrompt.price!.null, all: COUNTS.sets.no_price },
        { label: <>no order number, and <C>order</C> was <C>null</C></>, value: inPrompt.order!.null, all: MISSING, lit: true },
      ]} />
      <Small>“only the JSON” and the schema in the prompt, without the sentence about <C>null</C> · schema with <C>null</C> · temperature 0</Small>
    </Col>
  );
  return null;
}

/* ---------- the answer can end early ---------- */
export function JsonCut({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Raw>{CUT.answer}<span className="sc-fade ml-[0.3em] rounded border-[1.5px] border-dashed border-foreground px-[0.4em] font-sans font-semibold" style={wait(500)}>stops here</span></Raw>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Msg>{CUT.message}</Msg>
      <Raw tag="at a limit of 30 tokens">{CUT.answer}</Raw>
      <Counts rows={[
        { label: "stopped at the limit", value: cut.atLimit, all: cut.n },
        { label: "parsed", value: cut.atOnce, all: cut.n, lit: true },
      ]} />
    </Col>
  );
  if (at === 2) return (
    <Col>
      {([["a whole answer", "end_turn", true, "to the parser"], ["a cut answer", "max_tokens", false, "not parsed"], ["a refusal", "refusal", false, "not parsed"]] as const).map(([name, reason, ok, then], i) => (
        <Card key={name} tag={name} ms={i * 300}>
          <p className="flex flex-wrap items-center justify-between gap-[0.4em]"><span className="t-small rounded border bg-accent px-[0.4em] font-mono font-semibold">{reason}</span><Say tone={ok ? "ok" : "bad"}>{then}</Say></p>
        </Card>
      ))}
      <Small>stop reasons of Anthropic’s API</Small>
    </Col>
  );
  return (
    <Col>
      <Raw tag="say the text is cut here">{"\"price\": 12"}</Raw>
      <Down ms={300} />
      <Raw tag="your code adds a bracket">{marked("\"price\": 12}", "}")}</Raw>
      <Pass ok ms={600}>it parses, and 12 is a number</Pass>
      <Wrong ms={1000}>wrong: the price was 120</Wrong>
    </Col>
  );
}

/* ---------- which field comes first ---------- */
const DECIDED = CASE.allowedFirst!;
export function JsonOrder({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Card tag="the rule of the shop"><p className="font-semibold">more than 50 euros together: the shop pays the return</p></Card>
      <Lines tag="the schema" lines={[{ text: "\"allowed\": {\"type\": \"boolean\"}", lit: true }, { text: "\"reason\": {\"type\": \"string\"}" }]} />
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Msg>{CASE.message}</Msg>
      <Raw>{marked(DECIDED, "false", "exceeds")}</Raw>
      <Wrong ms={600}>the reason says yes, the decision says no</Wrong>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Raw tag="written first" on>{marked("\"allowed\": false,", "false")}</Raw>
      <Down ms={300} />
      <Card tag="written after it" ms={600}><pre className="font-mono text-[max(var(--smallest),0.82em)] whitespace-pre-wrap">"reason": "… {marked("64 euros, which exceeds the 50 euro threshold.", "64 euros")}"</pre></Card>
    </Col>
  );
  return (
    <Col>
      <Counts title={<><C>allowed</C> first: cases that were right</>} rows={[
        { label: "cases where the answer is yes", value: 0, all: cost.yes },
        { label: "cases where the answer is no", value: cost.n - cost.yes, all: cost.n - cost.yes },
        { label: "all cases", value: cost.allowedFirst.right, all: cost.n, lit: true },
      ]} />
      <Small>the model said <C>false</C> to each of the {cost.n}</Small>
    </Col>
  );
}

/* ---------- reason first ---------- */
const Order = ({ names, label, on, ms }: { names: string[]; label: ReactNode; on?: boolean; ms?: number }) => (
  <Card tag={label} on={on} ms={ms}>
    <p className="flex items-center gap-[0.5em]">
      {names.map((name, i) => <span key={name} className="flex items-center gap-[0.5em]">{i ? <ArrowRightIcon aria-hidden="true" className="size-[1.1em] text-muted-foreground" /> : null}<span className="rounded border-[1.5px] border-muted-foreground px-[0.5em] font-mono font-semibold">{name}</span></span>)}
    </p>
  </Card>
);

export function JsonReason({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Msg>{CASE.message}</Msg>
      <Raw on>{marked(CASE.reasonFirst!, "64 euros", "true")}</Raw>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Order label="decides, then explains" names={["allowed", "reason"]} />
      <Order label="do this: explains, then decides" names={["reason", "allowed"]} on ms={400} />
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Order label="a JSON answer, required fields: your order" names={["reason", "allowed"]} />
      <Card tag="the arguments of a tool call: any order" ms={400} on>
        <p className="font-mono font-semibold">reason, allowed</p>
        <p className="t-small">or</p>
        <p className="font-mono font-semibold">allowed, reason</p>
      </Card>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Raw tag="our model, thinking off: the JSON starts at once">{"{\"reason\": \"…"}</Raw>
      <Raw tag="say a model that thinks first" on>{"thinking: 2 × 32 = 64, more than 50 …\n{\"reason\": \"…\", \"allowed\": true}"}</Raw>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Counts title="Cost questions: cases right" rows={[
        { label: "decision first", value: cost.allowedFirst.right, all: cost.n },
        { label: "reason first", value: cost.reasonFirst.right, all: cost.n },
      ]} />
      <Counts title="Date questions: cases right" rows={[
        { label: "decision first", value: days.allowedFirst.right, all: days.n, lit: true },
        { label: "reason first", value: days.reasonFirst.right, all: days.n, lit: true },
      ]} />
    </Col>
  );
  if (at === 5) return (
    <Col>
      <Msg>{DATES.message}</Msg>
      <Raw on>{marked(DATES.answer, `${DATES.said} days`, "false")}</Raw>
      <Wrong ms={600}>wrong: it is {DATES.days} days</Wrong>
      <Counts rows={[{ label: "date questions: reasons with the right number of days", value: days.reasonFirst.number, all: days.n }]} />
    </Col>
  );
  if (at === 6) return (
    <Col>
      <Raw tag="no room to write first">{"{\"allowed\": …}"}</Raw>
      <Raw tag="room to write first" on>{"{\"reason\": \"…\", \"allowed\": …}"}</Raw>
    </Col>
  );
  if (at === 7) return (
    <Col>
      <Card tag="the study, Tam and others"><p>a format rule made answers <b>worse</b> on tasks that need thinking</p></Card>
      <Card tag="the reply of a company with the name .txt" ms={500} on><p>three of those tasks again, with better prompts: <b>no loss</b></p><p className="t-small mt-[0.2em] text-muted-foreground">they sell tools for schemas</p></Card>
    </Col>
  );
  return (
    <Col>
      <Counts title={`All four values right, of ${allGiven.n} messages that give each one`} rows={[
        { label: "without the schema", value: allGiven.only, all: allGiven.n },
        { label: "with the schema", value: allGiven.typed, all: allGiven.n, lit: true },
      ]} />
      <Small>prompt “only the JSON” · schema without <C>null</C> · temperature 0</Small>
    </Col>
  );
}

/* ---------- ask once more ---------- */
const KEYBOARD_ANSWER = JSON.parse(KEYBOARD.answer) as Record<string, unknown>;
const SECOND = JSON.parse(AGAIN.answer) as Record<string, unknown>;
const Try = ({ name, children, ok }: { name: string; children: ReactNode; ok: boolean }) => (
  <p className="flex items-center justify-between gap-[0.5em]"><span>{name}: {children}</span>{ok ? <CheckIcon aria-label="passes" className="size-[1.1em] shrink-0 text-good" /> : <XIcon aria-label="does not pass" className="size-[1.1em] shrink-0 text-bad" />}</p>
);
const Orders = ({ tag, rows }: { tag: string; rows: ReactNode[][] }) => (
  <Card tag={tag}><div className="t-small flex justify-center"><Sheet even head={["order", "item", "bought"]} rows={rows} /></div></Card>
);
const SHELF = ROWS.find((r) => r.order === "D-84417")!;
const LAMP = ROWS.find((r) => r.order === "D-38847")!;

export function JsonAgain({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Msg>{KEYBOARD.message}</Msg>
      <Raw tag="the first answer">{KEYBOARD.answer}</Raw>
      <Card tag="a new message, from your code" on ms={400}><p className="t-small">A check of this answer failed: {AGAIN.problem}. Read the message again and answer with only the JSON.</p></Card>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Gate n={2} on>
        <Try name="first" ok={false}><C>"quantity": {String(KEYBOARD_ANSWER.quantity)}</C></Try>
        <Try name="second" ok><C>"quantity": {String(SECOND.quantity)}</C></Try>
      </Gate>
      <Counts rows={[{ label: "wrong quantities: right at the second try", value: retry.quantity.right, all: retry.quantity.n, lit: true }]} />
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Msg>{TOTAL.message}</Msg>
      <Gate n={2} on>
        <Try name="first" ok={false}><C>"price": {(JSON.parse(TOTAL.answer) as { price: number }).price}</C></Try>
        <Try name="second" ok={false}><C>"price": {(JSON.parse(TOTAL.again) as { price: number }).price}</C></Try>
        <p>one lamp cost {LAMP.price}</p>
      </Gate>
      <Counts rows={[{ label: "wrong prices: right at the second try", value: retry.price.right, all: retry.price.n, lit: true }]} />
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Counts title="An order number that does not exist" rows={[
        { label: <>invented: <C>null</C> at the second try</>, value: retry.order.inventedNull, all: retry.order.invented },
        { label: <>without <C>D-</C>: fully right at the second try</>, value: retry.order.noPrefixRight, all: retry.order.noPrefix, lit: true },
      ]} />
    </Col>
  );
  if (at === 4) return (
    <Col className="!gap-[0.3em]">
      <Step ms={0}>first answer: a check fails</Step>
      <Down ms={150} />
      <Step ms={300}>ask the model once more</Step>
      <Down ms={450} />
      <Step ms={600}>a check fails again</Step>
      <Down ms={750} />
      <Step on ms={900}>give it to a person, who can ask the customer</Step>
    </Col>
  );
  if (at === 5) {
    const answer = JSON.parse(WRONG_BUT_POSSIBLE_ANSWER) as Record<string, unknown>;
    return (
      <Col>
        <Msg>{WRONG_BUT_POSSIBLE}</Msg>
        <Answer fields={answer} lit="quantity" />
        <Gate n={1} state="pass" />
        <Gate n={2} state="pass" />
        <Wrong ms={600}>wrong: 4 go back, not {String(answer.quantity)}</Wrong>
        <p className="t-small font-semibold">{checks.usedWrong} of {checks.use} answers that passed</p>
        <Small>prompt with the sentence about <C>null</C> · schema with <C>null</C> · temperature 0</Small>
      </Col>
    );
  }
  return (
    <Col>
      <Orders tag="our table: one item" rows={[[SHELF.order, SHELF.item, SHELF.bought]]} />
      <Orders tag="say an order of a real shop" rows={[["D-90311", "shelf", 6], ["D-90311", "lamp", 12], ["D-90311", "chair", 4]]} />
      <Small>more items: more values that are possible</Small>
    </Col>
  );
}

/* ---------- a new field ---------- */
const FIELDS = PROMPTS.schema.required;
const Chips = ({ names, fresh }: { names: string[]; fresh?: string }) => (
  <p className="flex flex-wrap gap-[0.35em]">{names.map((n) => <span key={n} className={cn("rounded border-[1.5px] border-muted-foreground px-[0.45em] font-mono", n === fresh && "border-foreground bg-accent font-semibold")}>{n}</span>)}</p>
);

export function JsonGrow({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Card tag="records of last month"><Chips names={FIELDS} /></Card>
      <Card tag="the new schema" on ms={400}><Chips names={[...FIELDS, "opened"]} fresh="opened" /></Card>
    </Col>
  );
  return (
    <Col>
      <Card tag="1. first: the code that reads"><p>takes a record with or without <C>opened</C></p></Card>
      <Down ms={300} />
      <Lines tag="2. then: the schema in the request" on lines={[{ text: "\"opened\": {\"type\": [\"boolean\", \"null\"]}", lit: true }]} />
    </Col>
  );
}
