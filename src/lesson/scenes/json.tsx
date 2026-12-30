import { CheckIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { whole } from "@/components/rich-text";
import { cn } from "@/lib/utils";
import { Json } from "./api-parts";
import { AS_TEXT, AGAIN, COUNTS, FENCED, FIRST, KEYBOARD, NO_NUMBER, OPENS, PARSES, PROMPTS, ROWS, TWICE, WHOLE } from "./json.data";
import { Answer, Gate, Program, Step, Struck, Tokens, Wrong } from "./json-check-parts";
import { C, Card, Col, Counts, Lines, marked, Msg, Raw, Small } from "./json-parts";
import { BOXED, Down, Sheet } from "./parts";
import { Mark, now, Say, wait } from "./shapes";

const N = COUNTS.messages;
const MISSING = COUNTS.sets.no_order;
const { asked, askedSampled, onlySampled, typedSampled, told, otherTold, nullWhenGiven, priceZero, allGiven } = COUNTS;
const percent = (x: number) => `${(x * 100).toFixed(x > 0.99 ? 2 : 0)}%`;
const tenth = (x: number) => `${(x * 100).toFixed(1)}%`;
const hundredth = (x: number) => `${(x * 100).toFixed(2)}%`;
const BEFORE_NULL = <>prompt “only the JSON” · schema without <C>null</C> · temperature 0</>;
/** The price that the model wrote twice for the chair. Its message gives no price. */
const NOT_GIVEN = "\"129.99\"";
const priced = (text: string) => text.split(NOT_GIVEN).flatMap((part, i) => (i ? [<Mark key={i}>{NOT_GIVEN}</Mark>, part] : [part]));
const lines = (text: string) => text.split("\n");

const Parser = ({ ok, children }: { ok: boolean; children: string }) => (
  <p className={cn(BOXED, "sc-in flex flex-wrap items-center gap-x-[0.7em] self-end")} style={wait(500)}><C>JSON.parse</C><Say tone={ok ? "ok" : "bad"}>{children}</Say></p>
);

/* ---------- code reads the answer ---------- */
export function JsonParse({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Step>Model</Step>
      <Down />
      <Card><p className="text-center font-semibold">the answer</p></Card>
      <Down ms={200} />
      <Step on ms={400}>Your code</Step>
      <div className="grid w-full grid-cols-2 items-stretch gap-[0.8em]">
        <p className="w-full rounded-md border border-dashed border-muted-foreground px-[0.5em] py-[0.3em] text-center text-muted-foreground">1 value: the team<span className="t-small block">last lesson</span></p>
        <p className="sc-in w-full rounded-md border-[1.5px] border-foreground bg-accent px-[0.5em] py-[0.3em] text-center font-semibold" style={wait(700)}>4 values<span className="t-small block font-normal">now</span></p>
      </div>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Card tag="the system prompt">
        <p className="t-small whitespace-pre-line">{PROMPTS.rules}</p>
        <p className="t-small mt-[0.5em] rounded border-[1.5px] border-foreground bg-accent px-[0.3em] font-semibold" {...now(true)}>{PROMPTS.ask}</p>
      </Card>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Msg>{PARSES.message}</Msg>
      <Raw>{PARSES.answer}</Raw>
      <Parser ok>reads it</Parser>
      <Small>thinking off · temperature 1</Small>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Msg>{FENCED.message}</Msg>
      <Raw on>{marked(FENCED.answer, "```json", "\n```").map((part) => part)}</Raw>
      <Parser ok={false}>fails</Parser>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Msg>{AS_TEXT.message}</Msg>
      <Raw tag="without the fence">
        {lines(AS_TEXT.answer).map((line, i) => (
          <span key={i} className="block">
            {line.startsWith("```") ? <span className="text-muted-foreground">{line} ← <s>fence</s></span> : marked(line, "\"19.99\"", "\"14836\"")}
            {line.includes("14836") ? <b className="font-semibold"> ← no D-</b> : line.includes("19.99") ? <b className="font-semibold"> ← a text</b> : null}
          </span>
        ))}
      </Raw>
      <Parser ok>reads it</Parser>
    </Col>
  );
  if (at === 5) {
    const from = TWICE.answer.indexOf("{"), to = TWICE.answer.lastIndexOf("}") + 1;
    return (
      <Col className="!gap-[0.35em]">
        <Msg>{TWICE.message}</Msg>
        <Raw tag="the model wrote · marked: not in the message">
          <span className="relative -mx-[0.3em] block rounded border-[1.5px] border-dashed border-foreground px-[0.3em] leading-[1.15]" {...now(true)}>
            <span className="t-small absolute top-[0.1em] right-[0.3em] text-right font-sans font-semibold">first {"{"}<br />to last {"}"}</span>
            {priced(TWICE.answer.slice(from, to))}
          </span>
          <span className="mt-[0.3em] block leading-[1.15]">{priced(TWICE.answer.slice(to).trim())}</span>
        </Raw>
        <Parser ok={false}>fails</Parser>
      </Col>
    );
  }
  return (
    <Col>
      <Counts title="Answers that parse at once" rows={[
        { label: "“answer as JSON”, temperature 1", value: askedSampled.atOnce, all: N, lit: at === 6 },
        ...(at === 7 ? [{ label: "the same, temperature 0", value: asked.atOnce, all: N, lit: true }] : []),
      ]} />
      {at === 7 ? <Small ms={500}>at temperature 0, {asked.fenced} of {N} had a code fence</Small> : <Small>thinking off</Small>}
    </Col>
  );
}

/* ---------- ask more exactly ---------- */
export function JsonWords({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Card tag="the system prompt">
        <p className="t-small text-muted-foreground">… the same rules, and then:</p>
        <p className="t-small mt-[0.3em] text-muted-foreground line-through">{PROMPTS.ask}</p>
        <p className="sc-in t-small mt-[0.4em] rounded border-[1.5px] border-foreground bg-accent px-[0.3em] font-semibold" style={wait(400)} {...now(true)}>{PROMPTS.only}</p>
      </Card>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Counts title="Answers that parse at once, temperature 1" rows={[
        { label: "“answer as JSON”", value: askedSampled.atOnce, all: N },
        { label: "“only the JSON”", value: onlySampled.atOnce, all: N, lit: true },
      ]} />
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Counts title="“only the JSON”, temperature 1" rows={[
        { label: "parse at once", value: onlySampled.atOnce, all: N },
        { label: "all four fields with the right types", value: onlySampled.types, all: N, lit: true },
      ]} />
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Raw tag="in one answer">{marked("\"price\": \"19.99\"", "\"19.99\"")}</Raw>
      <Down ms={300} />
      <Card tag="your code, in JavaScript" on ms={500}>
        <pre className="font-mono whitespace-pre-wrap">"19.99" + 5</pre>
        <pre className="font-mono font-bold whitespace-pre-wrap">→ "19.995"</pre>
      </Card>
      <Small ms={900}>no error</Small>
    </Col>
  );
  return (
    <Col>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        <Card tag="words in the prompt"><p className="font-semibold">likely</p></Card>
        <Card tag="your code needs it"><p className="font-semibold">every time</p></Card>
      </div>
      <Down ms={300} />
      <Program on rule="runs the model"><p className="sc-stamp text-[2em] leading-none font-semibold" style={wait(600)}>?</p></Program>
    </Col>
  );
}

/* ---------- the schema ---------- */
const FENCE = "```";
const first = (mask: boolean, grown: boolean) => [
  { token: FENCE, p: mask ? 0 : FIRST.fence, text: mask ? "0%" : percent(FIRST.fence), out: mask },
  { token: "{", p: grown ? FIRST.masked : FIRST.brace, text: percent(grown ? FIRST.masked : FIRST.brace), lit: grown },
  ...(grown ? [{ token: "{\"", p: FIRST.quoted, text: `${(FIRST.quoted * 100).toFixed(2)}%` }] : []),
];
const ITEMS = PROMPTS.schema.properties.item.enum;
const Field = ({ name, type }: { name: string; type: string }) => (
  <p className="flex justify-between gap-[1em] rounded border bg-card px-[0.6em] py-[0.15em]"><C>{name}</C><span>{type}</span></p>
);

export function JsonSchema({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Raw tag="say the answer so far">{"{\"quantity\":"}</Raw>
      <Down />
      <Program on rule="sees each next token">
        <Tokens rows={[{ token: " 2", p: 0.6 }, { token: " two", p: 0.3 }, { token: " \"", p: 0.1 }]} />
      </Program>
      <Down ms={400} />
      <Small ms={600}>one token is taken</Small>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Card tag="the schema" on>
        <div className="flex flex-col gap-[0.25em]">
          {Object.entries(PROMPTS.schema.properties).map(([name, field]) => <Field key={name} name={name} type={field.type} />)}
        </div>
      </Card>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Lines tag="the JSON Schema" lines={[
        { text: "{" },
        { text: "\"type\": \"object\",", indent: 1 },
        { text: "\"properties\": {", indent: 1, lit: true },
        ...Object.keys(PROMPTS.schema.properties).map((name, i, all) => ({ text: `"${name}": { … }${i < all.length - 1 ? "," : ""}`, indent: 2 })),
        { text: "},", indent: 1 },
        { text: `"required": ["${PROMPTS.schema.required.join("\", \"")}"],`, indent: 1, lit: true },
        { text: "\"additionalProperties\": false", indent: 1, lit: true },
        { text: "}" },
      ]} />
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Lines tag={<>the field <C>item</C></>} lines={[{ text: "\"item\": {" }, { text: "\"type\": \"string\",", indent: 1 }, { text: "\"enum\": [", indent: 1, lit: true }]} />
      <div className="flex flex-wrap justify-center gap-[0.35em]" {...now(true)}>
        {ITEMS.map((item, i) => <span key={item} className="sc-in rounded border-[1.5px] border-foreground bg-card px-[0.5em] font-mono" style={wait(i * 70)}>"{item}"</span>)}
      </div>
      <Small>the only values that <C>item</C> may have</Small>
      <Small ms={900}>a field <C>team</C> can take an enum of the six teams</Small>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Json title="a request to Anthropic" fields={[
        { name: "model", value: "\"…\"" },
        { name: "max_tokens", value: "…" },
        { name: "messages", value: "[ … ]" },
        { name: "output_config", lit: true, value: <>{"{"}"format": {"{"}"type": "json_schema", "schema": {"{ … }"}{"}"}{"}"}</> },
      ]} />
      <Json title="a request to Ollama" fields={[{ name: "messages", value: "[ … ]" }, { name: "format", lit: true, value: "{ … }" }]} />
    </Col>
  );
  if (at >= 5 && at <= 7) return (
    <Col>
      <Msg>{FENCED.message}</Msg>
      <Program on={at > 5} rule={at === 5 ? "the first token" : "allows: JSON of the schema"}>
        <Tokens rows={first(at > 5, at === 7)} />
      </Program>
      {at === 7 ? <Small ms={500}>the rest is divided by its new total. <C>{"{\""}</C> is one token that also fits.</Small> : at === 5 ? <Small>the first prompt: “answer as JSON”</Small> : <Small>a code fence can’t start JSON</Small>}
    </Col>
  );
  if (at === 8) return (
    <Col>
      <Small>say the first three steps</Small>
      <div className="grid w-full grid-cols-3 gap-[0.4em]">
        {([["{", FENCE], ["\"", "Here"], ["order", "total"]] as const).map(([taken, out], i) => (
          <div key={taken} className="sc-in flex flex-col gap-[0.3em] rounded-lg border-[1.5px] border-muted-foreground p-[0.35em]" style={wait(i * 300)}>
            <p className="t-small">step {i + 1}</p>
            <p className="flex items-center justify-center gap-[0.3em] rounded border bg-card font-mono text-muted-foreground"><Struck>{out}</Struck><XIcon aria-label="removed" className="size-[1em] text-bad" /></p>
            <p className="rounded border-[1.5px] border-foreground bg-accent font-mono font-semibold">{taken}</p>
          </div>
        ))}
      </div>
      <Small ms={900}>marked: the token that is taken</Small>
    </Col>
  );
  if (at === 9) return (
    <Col>
      <Counts title="All four fields with the right types, temperature 1" rows={[
        { label: "“only the JSON”", value: onlySampled.types, all: N },
        { label: "“only the JSON” and the schema", value: typedSampled.types, all: N, lit: true },
      ]} />
    </Col>
  );
  return (
    <Col>
      <Program on rule="holds the schema">
        <div className="flex w-full flex-col gap-[0.35em] text-left">
          {([[true, "the answer ends normally: the form holds"], [false, "cut at the limit"], [false, "a refusal"]] as const).map(([ok, text], i) => (
            <p key={text} className={cn(BOXED, "sc-in")} style={wait(200 + i * 300)}><Say tone={ok ? "ok" : "bad"}>{text}</Say></p>
          ))}
        </div>
      </Program>
    </Col>
  );
}

/* ---------- the right form, a wrong value ---------- */
/** All the messages in one bar, so that a later count of some of them is clear. */
const Sets = () => (
  <div className="w-full text-left">
    <p className="t-small">our {N} messages</p>
    <div className="grid gap-[2px]" style={{ gridTemplateColumns: [MISSING, COUNTS.sets.no_price, allGiven.n].map((n) => `minmax(0,${n}fr)`).join(" ") }}>
      {([[MISSING, "no order number", true], [COUNTS.sets.no_price, "no price", false], [allGiven.n, "all values", false]] as const).map(([n, name, lit]) => (
        <p key={name} className={cn("t-small rounded-[3px] border border-muted-foreground px-[0.3em] leading-tight", lit && "border-[1.5px] border-foreground bg-accent font-semibold")}><b>{n}</b> {name}</p>
      ))}
    </div>
  </div>
);
export function JsonWrong({ at }: { at: number }) {
  if (at <= 1) return (
    <Col>
      <Msg>{KEYBOARD.message}</Msg>
      {at === 0 ? <Lines tag="in the schema" lines={[{ text: "\"quantity\": {\"type\": \"integer\"}" }]} /> : (
        <>
          <Raw on>{marked(KEYBOARD.answer, "45")}</Raw>
          <Gate n={1} state="pass">45 is a whole number</Gate>
          <Wrong ms={700}>wrong: the customer has one keyboard</Wrong>
          <Small>temperature 0</Small>
        </>
      )}
    </Col>
  );
  if (at <= 3) return (
    <Col>
      <Msg>{NO_NUMBER.message}</Msg>
      <Lines tag="in the schema" lines={[{ text: "\"order\": {\"type\": \"string\"}", lit: at === 2 }, { text: "\"required\": [\"order\", …]", lit: at === 2 }]} />
      {at === 3 ? (
        <>
          <Raw on>{marked(NO_NUMBER.answer, "\"D-12345\"")}</Raw>
          <Wrong ms={600}>invented: in no message and in no prompt</Wrong>
        </>
      ) : null}
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Sets />
      <Counts title="Messages without an order number" rows={[
        { label: <>the model wrote <C>D-12345</C></>, value: COUNTS.invented.usual, all: MISSING, lit: true },
        { label: <>the model wrote <C>12345</C></>, value: MISSING - COUNTS.invented.usual, all: MISSING },
      ]} />
      <Wrong ms={600}>all of them invented, and all in a valid form</Wrong>
      <Small>{BEFORE_NULL}</Small>
    </Col>
  );
  return (
    <Col>
      <Lines tag="the schema, changed" lines={[
        { text: <>"order": {"{"}"type": <s className="text-muted-foreground">"string"</s></> },
        { text: "[\"string\", \"null\"]}", indent: 2, lit: true },
        { text: <>"price": {"{"}"type": <s className="text-muted-foreground">"number"</s></> },
        { text: "[\"number\", \"null\"]}", indent: 2, lit: true },
      ]} />
    </Col>
  );
}

/* ---------- tell the model when ---------- */
const Prompt = () => (
  <Card tag="the system prompt">
    <p className="t-small whitespace-pre-line text-muted-foreground">{PROMPTS.rules}</p>
    <p className="t-small mt-[0.4em] text-muted-foreground">{PROMPTS.only}</p>
    <p className="sc-in t-small mt-[0.4em] rounded border-[1.5px] border-foreground bg-accent px-[0.3em] font-semibold" style={wait(300)} {...now(true)}>{PROMPTS.sayNull}</p>
  </Card>
);

export function JsonTold({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <p className="sc-in rounded border-[1.5px] border-foreground bg-card px-[0.7em] py-[0.2em] font-mono font-semibold">"D-12345"</p>
      <Down ms={200} />
      <Program on rule={<>allows: a text</>}>
        <div className="sc-in flex justify-center" style={wait(500)}><Say tone="ok">it is a text, so it fits</Say></div>
      </Program>
      <Wrong ms={900}>invented</Wrong>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <div className="grid w-full grid-cols-2 items-stretch gap-[0.6em]">
        <Card tag="the model reads"><p className="font-semibold">the prompt and the message</p></Card>
        <Card tag="the program has" on><p className="font-semibold">the schema: <C>order</C> may be <C>null</C></p></Card>
      </div>
      <Small>in Ollama, the schema is not in the prompt</Small>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Small>at the place of the order number</Small>
      <Program rule="no schema"><Tokens rows={[{ token: " \"", p: OPENS.free, text: tenth(OPENS.free) }, { token: " null", p: OPENS.nullFree, text: hundredth(OPENS.nullFree) }]} /></Program>
      <Program on rule={<>the schema allows <C>null</C></>}><Tokens rows={[{ token: " \"", p: OPENS.nullable, text: tenth(OPENS.nullable), lit: true }, { token: " null", p: OPENS.nullNullable, text: hundredth(OPENS.nullNullable), lit: true }]} /></Program>
      <Small ms={500}><C>"</C> opens a text</Small>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Counts title={<>Messages without a price, before <C>null</C> was allowed</>} rows={[{ label: <>the model wrote <C>"price": 0</C></>, value: priceZero.zero, all: priceZero.n, lit: true }]} />
      <p className={cn(BOXED, "sc-in")} style={wait(400)}><Say tone="ok">0 is a number</Say></p>
      <Wrong ms={800}>invented, and it looks like a real price</Wrong>
      <Small>{BEFORE_NULL}</Small>
    </Col>
  );
  if (at === 4) return <Col><Prompt /></Col>;
  if (at === 5 || at === 6) return (
    <Col>
      {at === 5 ? (
        <>
          <Counts title={<>With the sentence and the schema</>} rows={[
            { label: <>no order number, and <C>order</C> was <C>null</C></>, value: told.order!.null, all: MISSING, lit: true },
            { label: <>no price, and <C>price</C> was <C>null</C></>, value: told.price!.null, all: COUNTS.sets.no_price },
          ]} />
          <Small>temperature 0 · <C>presence_penalty</C> 0: no lower chance for a token that was used before</Small>
        </>
      ) : (
        <Counts title={<>The two errors of <C>null</C></>} rows={[
          { label: <>no order number, and no <C>null</C></>, value: MISSING - told.order!.null, all: MISSING, lit: true },
          { label: <><C>order</C> in the other {nullWhenGiven.order.n} messages, and still <C>null</C></>, value: nullWhenGiven.order.null, all: nullWhenGiven.order.n },
          { label: <><C>price</C> in the other {nullWhenGiven.price.n} messages, and still <C>null</C></>, value: nullWhenGiven.price.null, all: nullWhenGiven.price.n },
        ]} />
      )}
    </Col>
  );
  if (at === 7) return (
    <Col>
      <p className="text-[1.3em] font-semibold">“I don’t know” = <C>null</C></p>
      <Down />
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        <Card tag="in the prompt" ms={200}><p className="font-semibold">when to write it</p></Card>
        <Card tag="in the schema" ms={500}><p className="font-semibold">that it is allowed</p></Card>
      </div>
    </Col>
  );
  if (at === 8) return (
    <Col>
      <Counts title={<><C>order</C> was <C>null</C>, without an order number</>} rows={[
        { label: "our model", value: told.order!.null, all: MISSING },
        { label: "a second small model", value: otherTold.order!.null, all: MISSING, lit: true },
      ]} />
      <Small>the same sentence and the same schema</Small>
    </Col>
  );
  return (
    <Col>
      <Step ms={0}>1. <C>null</C> in the schema</Step>
      <Down ms={150} />
      <Step ms={300}>2. a sentence in the prompt</Step>
      <Down ms={450} />
      <Step ms={600}>3. a test with your model</Step>
      <Lines tag="an enum needs such a way out too" lines={[{ text: "\"enum\": [\"lamp\", …, \"monitor stand\"," }, { text: "\"other\"]", indent: 1, lit: true }]} />
    </Col>
  );
}

/* ---------- code checks the values ---------- */
const KEYBOARD_ANSWER = JSON.parse(KEYBOARD.answer) as Record<string, unknown>;
const Orders = ({ lit }: { lit?: number }) => (
  <div className="t-small"><Sheet even head={["order", "customer", "item", "bought", "price"]} rows={ROWS.slice(0, 3).map((r) => [r.order, r.customer, r.item, r.bought, r.price])} lit={lit} /></div>
);
const KEYBOARD_ROW = ROWS.findIndex((r) => r.order === KEYBOARD_ANSWER.order);
const CHAIRS = ROWS.find((r) => r.order === (JSON.parse(WHOLE.answer) as { order: string }).order)!;
const Tick = ({ ok = true, children }: { ok?: boolean; children: ReactNode }) => (
  <p className="flex items-center gap-[0.4em]">{ok ? <CheckIcon aria-label="passes" className="size-[1.1em] shrink-0 text-good" /> : <XIcon aria-label="does not pass" className="size-[1.1em] shrink-0 text-bad" />}<span>{children}</span></p>
);

export function JsonChecks({ at }: { at: number }) {
  if (at === 5) return (
    <Col className="!gap-[0.35em]">
      <Msg>{WHOLE.message}</Msg>
      <Answer fields={{ ...(JSON.parse(WHOLE.answer) as Record<string, unknown>), quantity: 1 }} lit="quantity" tag="say the answer" />
      <Down />
      <Gate n={1} state="pass" />
      <Down />
      <Gate n={2} state="pass"><Tick>1 of {CHAIRS.bought} chairs can go back</Tick></Gate>
      <Wrong ms={600}>wrong: the message says both chairs</Wrong>
    </Col>
  );
  if (at === 6) return (
    <Col className="!gap-[0.35em]">
      <Msg>{NO_NUMBER.message}</Msg>
      <Raw>{marked(NO_NUMBER.told, "null")}</Raw>
      <Gate n={1} state="pass" />
      <Down />
      <Step on ms={400}>ask the customer: “What is your order number?”</Step>
    </Col>
  );
  if (at === 7) return (
    <Col>
      <Gate n={2} state="fail">{AGAIN.problem}</Gate>
      <Down />
      <Step ms={300}>ask the model once more, with the error</Step>
      <Down ms={600} />
      <Step ms={700}>a check fails again</Step>
      <Down ms={900} />
      <Step on ms={1000}>give it to a person, who can ask the customer</Step>
    </Col>
  );
  if (at === 8) return (
    <Col>
      <Answer fields={KEYBOARD_ANSWER} struck="price" />
      <Orders lit={KEYBOARD_ROW} />
      <p className="sc-in font-semibold" style={wait(400)} {...now(true)}>your app takes the price from the table</p>
    </Col>
  );
  return (
    <Col className="!gap-[0.35em]">
      <Answer fields={KEYBOARD_ANSWER} lit={at === 4 ? "quantity" : at === 3 ? "order" : undefined} />
      <Down />
      <Gate n={1} on={at === 1} state={at >= 1 ? "pass" : undefined}>
        {at === 1 ? Object.entries({ order: "a text", item: "a text", quantity: "a whole number", price: "a number" }).map(([name, type]) => <Tick key={name}><C>{name}</C>: {type}</Tick>) : null}
      </Gate>
      <Down />
      <Gate n={2} on={at >= 2} state={at === 4 ? "fail" : undefined}>
        {at === 3 ? <><Tick>the order exists</Tick><Tick>its customer, C-120, sent the message</Tick></> : at === 4 ? <><Tick>a keyboard was bought</Tick><Tick ok={false}>45 go back, and 1 was bought</Tick></> : null}
      </Gate>
      {at >= 2 ? <Orders lit={at >= 3 ? KEYBOARD_ROW : undefined} /> : null}
      {at === 0 ? <Small>twice: form, then values</Small> : null}
      {at === 2 ? <Small>the shop’s table of orders</Small> : null}
    </Col>
  );
}

/* ---------- the two checks in the card of the whole diagram ---------- */
export function JsonWhole({ at }: { at: number }) {
  return (
    <div className="flex w-full flex-col gap-[0.4em] text-left">
      <Gate n={1} state="pass" on={at === 0}>{at === 0 ? "four fields, each with an allowed type" : null}</Gate>
      <Gate n={2} state={at ? "pass" : undefined} on={at === 1}>
        {at ? <><Tick>the order exists, and it is theirs</Tick><Tick>{CHAIRS.bought} chairs bought, {CHAIRS.bought} go back</Tick><Tick>the price is the one in the table</Tick></> : null}
      </Gate>
      {at ? <div className="t-small flex justify-center"><Sheet even head={["order", "customer", "item", "bought", "price"]} rows={[[whole(CHAIRS.order), CHAIRS.customer, CHAIRS.item, CHAIRS.bought, CHAIRS.price]]} /></div> : null}
    </div>
  );
}
