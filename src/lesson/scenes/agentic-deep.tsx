import { ArrowDownIcon, ArrowUpIcon, FileTextIcon, GavelIcon, UserIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { whole } from "@/components/rich-text";
import { cn } from "@/lib/utils";
import { ALWAYS, CHECKS, COST, EARLY, HAND, PAGES, RULED, RUNS, SINGLE, SUM, TABLE } from "./agentic.data";
import { Answer, Flow, Hits, type Kind, Kinds, LIT, of, OFF, Page, Runs, tied } from "./agentic-parts";
import { Dashed } from "./agent-chart";
import { Closing, Framed, Loop, Steps } from "./agent-parts";
import { C, Card, marked, Small } from "./json-parts";
import { Sheet } from "./parts";
import { Marked, Message, Slot } from "./reply-parts";
import { Bars, now, range, Title, wait } from "./shapes";
import { Chat, InCode, MONO, type Move, NoAnswer, Round, type Sign, SignIcon, Stage, Stay, ToolList } from "./tool-parts";

const { nord, fjord, wren, shipping, session, late, ember } = RUNS;
type Run = typeof nord;
const n = (x: number) => x.toLocaleString("en-US");
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const callOf = (run: Run, step: number) => { const { name, input } = run.replies[step - 1]!.calls[0]!; return { tool: name, input }; };
const said = (run: Run, step: number) => run.replies[step - 1]!.text;
const noteOf = (run: Run) => run.replies.find((r) => r.note)!.note!;
const lastOf = (run: Run) => run.replies.at(-1)!.text;
const { two: HARD, one: EASY } = EARLY;
const NOT_FOUND = "I could not find this on our pages. A colleague will write to you.";
const MISSING = "border-[1.5px] border-dashed border-foreground";
const Share = ({ name, count, all = 30 }: { name: ReactNode; count: number; all?: number }) => <><span>{name}</span><span className="whitespace-nowrap">{count} of {all}</span></>;
const Down = ({ children }: { children?: ReactNode }) => <p className="t-small flex items-center gap-[0.35em] self-center font-semibold"><ArrowDownIcon aria-hidden="true" strokeWidth={2.2} className="size-[1.1em]" />{children}</p>;

/* ---------- search as a tool ---------- */
const TOOLS = [{ name: "search_help", text: "gives back titles" }, { name: "read_page", text: "gives back the text of one page" }];
export function AgenticSearch({ at }: { at: number }) {
  const ana = (reply?: boolean) => <Chat name="Ana"><Message>{fjord.question}</Message>{reply ? <Answer text={lastOf(fjord)} marks={[{ find: "282 kg", tone: "ok" }]} ms={300} /> : <NoAnswer />}</Chat>;
  if (at === 0) return <Stay tall="20em"><Loop read bottom="tool call" /><InCode><ToolList title="its tools" tools={TOOLS} /></InCode></Stay>;
  if (at === 1) return (
    <Stay tall="20em">
      {ana()}
      <Steps rows={[{ n: 1, call: callOf(fjord, 1), result: "5 titles" }, { n: 2, call: callOf(fjord, 2), result: "this page", ms: 250 }]} />
      <Page page={PAGES["desk-fjord"]} marks={[{ find: "M-18", tone: "here" }]} className="sc-in" />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em">
      <Chat name="Ana"><Message>{fjord.question}</Message></Chat>
      <Page page={PAGES["desk-fjord"].replace(/The Fjord is .*?\. /, "... ")} tag="opened in step 2" marks={[{ find: "M-18", tone: "here" }]} />
      <Down>M-18</Down>
      <Card tag="step 3: a new query" on className="sc-in"><p className={MONO}>{marked(callOf(fjord, 3).input.query!, "M-18")}</p></Card>
      <Hits title="it brings 5 titles. The first 3:" list={["Fjord standing desk", "Motor M-18", "Brio standing desk"].map((title, i) => ({ rank: i + 1, title, on: i === 1 }))} />
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="20em">
      {ana(true)}
      <Steps rows={[{ n: 4, call: callOf(fjord, 4), result: "this page" }]} />
      <Page page={PAGES["motor-m-18"]} marks={[{ find: "282 kg", tone: "here" }]} />
      <Small>Step 5 is the answer. {OFF}</Small>
    </Stay>
  );
  return (
    <Stay tall="20em" className="!gap-[1.2em]">
      <div className="grid w-full gap-[0.5em] rounded-lg border bg-panel px-[0.6em] py-[0.6em]"><p className="text-left font-semibold">one fixed search</p><Flow parts={["question", "search", "prompt", "model", "answer"].map((text) => ({ text }))} /></div>
      <div className="grid w-full gap-[0.5em] rounded-lg border-[1.5px] border-foreground bg-panel px-[0.6em] py-[0.6em]">
        <p className="text-left font-semibold">agentic search</p>
        <Flow parts={[{ text: "question" }, { text: "model", on: true }, { text: "answer" }]} />
        <div className="t-small mx-auto grid w-fit grid-cols-[auto_auto] items-center gap-x-[1.6em] text-center">
          <span className="flex items-center gap-[0.3em]"><ArrowDownIcon aria-hidden="true" className="size-[1.2em]" />“I need more”</span><span className="flex items-center gap-[0.3em]"><ArrowUpIcon aria-hidden="true" className="size-[1.2em]" />titles, a page</span>
          <span className={cn("col-span-2 mt-[0.2em] rounded-md border bg-card px-[0.7em] py-[0.25em] font-semibold")}>search, or open a page</span>
        </div>
        <Small>the answer comes when the model has enough</Small>
      </div>
    </Stay>
  );
}

/* ---------- which question needs which way ---------- */
const TRIED = [["", 0], ["", 0], ["Gas spring G-72", 1], ["", 0], ["", 0], ["Motor M-18", 1], ["", 0], ["", 0]] as const;
const Needs = ({ question, find, pages }: { question: string; find: string; pages: [string, boolean][] }) => (
  <div className="grid w-full gap-[0.35em] rounded-lg border bg-panel px-[0.7em] py-[0.5em]">
    <Message><Marked text={question} marks={[{ find, tone: "here" }]} inline /></Message>
    <p className="t-small text-left text-muted-foreground">needs</p>
    {pages.map(([title, has]) => <p key={title} className={cn("t-small flex items-center justify-between gap-[0.6em] rounded-md border bg-card px-[0.6em] py-[0.25em] text-left", !has && MISSING)}><b className="font-semibold">{title}</b><span className="flex items-center gap-[0.35em]">{has ? <>a word of it is there<SignIcon sign="ok" /></> : <>no word of it<SignIcon sign="bad" /></>}</span></p>)}
  </div>
);
export function AgenticSort({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="20em">
      <Chat name="Eva"><Message>{shipping.question}</Message><Answer text={lastOf(shipping)} ms={700} /></Chat>
      <Steps title="our agent: 3 steps" rows={[{ n: 1, call: callOf(shipping, 1), result: "5 titles", ms: 0 }, { n: 2, call: callOf(shipping, 2), result: "“Shipping is free above 50 euros. ...”", ms: 250 }, { n: 3, say: "the answer", ms: 500 }]} />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="20em">
      <Message><Marked text={shipping.question} marks={[{ find: "shipping", tone: "here" }, { find: "free", tone: "here" }]} inline /></Message>
      <Page page={PAGES["shipping-costs"]} only={["Standard shipping"]} marks={[{ find: "Shipping", tone: "here" }, { find: "free", tone: "here" }]} />
      <Runs name={<Share name="one fixed search, best 3 pages" count={TABLE.fixed3.one.right} />} list={of(TABLE.fixed3.one.right, "right")} />
      <Kinds rows={[["right", "a right answer"]]} />
      <Small>{TABLE.fixed3.one.runs} questions with the answer on one page. {OFF}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em">
      <Needs question="Which gas spring is in the Opal chair?" find="Opal" pages={[["Opal office chair", true]]} />
      <Needs question={nord.question} find="Nord" pages={[["Nord office chair", true], ["Gas spring G-72", false]]} />
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="20em">
      <Title className="!mb-0">How our shop is built</Title>
      <div className="w-full"><Small className="mb-[0.2em] text-left">the page of a product names its part</Small><Page page={PAGES["chair-nord"]} marks={[{ find: "G-72", tone: "here" }]} /></div>
      <Down />
      <div className="sc-in w-full" style={wait(250)}><Small className="mb-[0.2em] text-left">only the page of the part has the kilos</Small><Page page={PAGES["spring-g-72"]} marks={[{ find: "156 kg", tone: "here" }]} /></div>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="20em" className="!gap-[0.35em]">
      <Title className="!mb-0">Say 8 real questions, one fixed search</Title>
      <ul className="grid w-full gap-[0.25em] text-left">
        {TRIED.map(([page, bad], i) => (
          <li key={i} {...now(!!bad)} className={cn("t-small sc-in flex items-center justify-between gap-[0.6em] rounded-md border bg-card px-[0.6em] py-[0.18em]", bad && LIT)} style={wait(i * 90)}><span>question {i + 1}</span><span className="flex items-center gap-[0.4em]">{bad ? <>missing in the prompt: <b className="font-semibold">{page}</b></> : "a right answer"}<SignIcon sign={bad ? "bad" : "ok"} /></span></li>
        ))}
      </ul>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="20em">
      <Message>{nord.question}</Message>
      <Card tag="a fixed way in your code"><pre className={cn(MONO, "whitespace-pre-wrap")}>{"page = open_page(\"Nord office chair\")\npart = part_number(page)  # G-72\npage = open_page(\"Gas spring \" + part)"}</pre></Card>
      <Flow parts={[{ text: "chair" }, { text: "gas spring" }, { text: "kilos" }]} />
      <Small>the path is the same for each chair, so no model decides</Small>
    </Stay>
  );
  return (
    <Stay tall="20em">
      <Small className="self-start">Say Ben writes</Small>
      <Message>My desk stops halfway up. What can I do?</Message>
      <Down />
      <p className={cn("t-small rounded-md px-[0.8em] py-[0.3em] font-semibold", LIT)}>the page “Desk problems” names one of these</p>
      <div className="grid w-full grid-cols-3 gap-[0.5em]">{["the motor", "a cable", "an error code"].map((t, i) => <div key={t} className="sc-in grid place-items-center gap-[0.2em]" style={wait(200 + i * 150)}><ArrowDownIcon aria-hidden="true" className="size-[1.2em]" /><p className="t-small grid w-full place-items-center gap-[0.2em] rounded-lg border bg-card py-[0.5em] font-semibold"><FileTextIcon aria-hidden="true" strokeWidth={1.8} className="size-[1.3em]" />{t}</p><ArrowDownIcon aria-hidden="true" className="size-[1.2em]" /><p className={cn("t-small w-full rounded-lg py-[0.3em] text-center font-semibold", MISSING)}>?</p></div>)}</div>
      <Small>?: a page that nobody knows before</Small>
    </Stay>
  );
}

/* ---------- it stops too early ---------- */
const WAY = ["search", "open a page", "search again", "open a page", "answer"];
const DID: [string, (string | null)[]][] = [["Ana", ["titles", "Fjord desk", "M-18", "Motor M-18", "282 kg"]], ["Ben", ["titles", "Nord chair", null, null, "no kilos"]]];
const OUTCOME: Kind[] = [...of(TABLE.agent.two.right, "right"), ...of(HARD.noNumber, "none"), ...of(HARD.invented, "false"), ...of(HARD.limit, "limit")];
const NONE = EASY.noPage - EASY.noPageRight - EASY.noPageFalse;
const Lane = ({ name, steps, end, stop }: { name: string; steps: number; end: ReactNode; stop?: boolean }) => (
  <div className="w-full text-left">
    <p className="t-small mb-[0.2em] flex justify-between gap-[0.6em]"><b className="font-semibold">{name}</b><span>{end}</span></p>
    <div aria-hidden="true" className="relative grid grid-cols-10 gap-[0.2em]">{range(10).map((i) => <span key={i} className={cn("sc-in t-small grid h-[1.7em] place-items-center rounded-[0.22em] border", i < steps ? "border-foreground bg-foreground font-semibold text-background" : "border-muted-foreground")} style={wait(i * 70)}>{i + 1}</span>)}{stop ? <span className="sc-fade absolute -inset-y-[0.35em] -right-[0.35em] w-[3px] bg-foreground" style={wait(700)} /> : null}</div>
  </div>
);
export function AgenticEarly({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="19em" className="!gap-[1em]">
      {DID.map(([name, did], k) => (
        <div key={name} className="w-full rounded-lg border bg-panel px-[0.6em] py-[0.5em] text-left">
          <p className="mb-[0.35em] font-semibold">{name}: {did.filter(Boolean).length} steps</p>
          <ol className="grid grid-cols-5 gap-[0.3em]">{did.map((what, i) => <li key={i} className={cn("t-small sc-in rounded-md border bg-card px-[0.2em] py-[0.3em] text-center leading-tight break-words", !what && cn(MISSING, "font-semibold"))} style={wait(k * 500 + i * 100)}><span className={cn("block", what && "text-muted-foreground")}>{WAY[i]}</span><b className="font-semibold">{what ?? "never"}</b></li>)}</ol>
        </div>
      ))}
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="19em">
      {(["a chair → its gas spring → kilos", "a desk → its motor → kilos", "a lamp → its bulb → lumens"]).map((name) => <Runs key={name} name={name} list={of(10, "ask")} />)}
      <Kinds rows={[["ask", "our agent: not known yet"]]} />
      <Small>{TABLE.agent.two.runs} questions that need two pages</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="19em">
      <Runs name={<Share name="our agent, right answers" count={TABLE.agent.two.right} />} list={OUTCOME} />
      <Kinds rows={[["right", `${TABLE.agent.two.right}: right`], ["none", `${HARD.noNumber}: an answer without the number`], ["false", `${HARD.invented}: a false number`], ["limit", `${HARD.limit}: no answer after 10 steps`]]} />
      <p className={cn("t-small w-full rounded-md px-[0.7em] py-[0.3em] font-semibold", LIT)}>the second page was opened in {HARD.readSecond} of these {HARD.wrong}</p>
      <Small>{TABLE.agent.two.runs} questions that need two pages. {OFF}</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="19em" className="!gap-[1.3em]">
      <Lane name="a run that goes on" steps={10} stop end="stopped by the step limit" />
      <Lane name="Ben’s run" steps={3} end="ends by itself, and no limit sees it" />
      <Small>steps 1 to 10. The line at the right is the step limit</Small>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="19em">
      <Runs name={<Share name="one fixed search, right answers" count={TABLE.fixed3.one.right} />} className="!grid-cols-15 [&>i]:!h-[1.15em]" list={of(TABLE.fixed3.one.right, "right")} />
      <Runs name={<Share name="our agent, right answers" count={TABLE.agent.one.right} />} className="!grid-cols-15 [&>i]:!h-[1.15em]" list={of(TABLE.agent.one.right - EASY.noPageRight, "right")} />
      <div className="sc-in w-full rounded-lg border-[1.5px] border-foreground bg-accent px-[0.6em] pt-[0.3em] pb-[0.5em]" style={wait(400)}><Runs name={`${EASY.noPage} of its runs opened no page`} list={[...of(EASY.noPageRight, "right"), ...of(EASY.noPageFalse, "false"), ...of(NONE, "none")]} /></div>
      <Kinds rows={[["right", `right: ${EASY.noPageRight} of these ${EASY.noPage}`], ["false", `false: ${EASY.noPageFalse}`], ["none", `an answer that says nothing: ${NONE}`]]} />
      <Small>{TABLE.agent.one.runs} questions with the answer on one page. {OFF}</Small>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="19em">
      <Chat name="Eva"><Message>{session.question}</Message><Answer text={said(session, 1)} label="our agent, in step 1" marks={[{ find: "15 minutes", tone: "bad" }]} /></Chat>
      <Page page={PAGES["signed-out"]} only={["Why you need to sign in again"]} tag="never opened" marks={[{ find: "30 minutes", tone: "here" }]} className={cn("sc-in", MISSING)} />
      <Small>{OFF}</Small>
    </Stay>
  );
  return (
    <Stay tall="19em">
      <Card tag="two rules in our system prompt"><p className="t-small">{marked(tied("A refund is possible until 30 days after the delivery. For opened headphones and opened earbuds it is 14 days."), tied("30 days"), tied("14 days"))}</p></Card>
      <Down>no page was opened</Down>
      <Answer label="“How many days do I have to return opened earbuds?”" text={EASY.earbuds} marks={[{ find: "14 days", tone: "ok" }]} />
      <Answer label="“How many working days does a bank need at most to show a refund?”" text={BANK} marks={[{ find: "30 working days", tone: "bad" }]} />
      <Small>{OFF}</Small>
    </Stay>
  );
}
const BANK = "A bank can take up to 30 working days to show a refund ...";

/* ---------- the checks ---------- */
const CHECK = ["A page was opened", "Each number stands on one", "Each part number was looked up"];
/** The three checks in your code, in their order. A check has a sign when it has run, and `why` says what it found. */
const Checks = ({ signs = [], why = [], lit, ms = 0, only }: { signs?: (Sign | undefined)[]; why?: (string | undefined)[]; lit?: number; ms?: number; only?: number }) => (
  <ol className="grid w-full gap-[0.25em] text-left">
    {CHECK.map((name, i) => (only !== undefined && only !== i ? null : (
      <li key={name} {...now(lit === i)} className={cn("t-small flex items-center gap-[0.5em] rounded-md border bg-card px-[0.6em] py-[0.2em]", (lit === i || signs[i] === "bad") && cn(LIT, "font-semibold"))}>
        <span className="font-semibold">{i + 1}</span><span className="min-w-0 flex-1">{name}{why[i] ? <>: {whole(why[i])}</> : null}</span>{signs[i] ? <span className="sc-stamp flex" style={wait(ms + i * 200)}><SignIcon sign={signs[i]!} /></span> : null}
      </li>
    )))}
  </ol>
);
export function AgenticCheck({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="19em">
      <Chat name="Ben"><Message>{nord.question}</Message><NoAnswer /></Chat>
      <Stage way="left" label="answer" on="code" />
      <InCode>
        <div className="grid w-full grid-cols-[1fr_auto_1.2fr] items-center gap-[0.4em] rounded-lg border bg-panel px-[0.5em] py-[0.5em]">
          <p className={cn("t-small rounded-md px-[0.5em] py-[0.5em] text-center font-semibold", LIT)}>the answer</p><b aria-label="is compared with" className="text-[1.2em] font-semibold">?</b>
          <p className="t-small rounded-md border bg-card px-[0.5em] py-[0.3em] leading-snug"><span className="block text-muted-foreground">opened, from the trace</span><b className="font-semibold">Nord office chair</b></p>
        </div>
      </InCode>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="19em">
      <Chat name="Eva"><Message>{wren.question}</Message><Answer text={said(wren, 3)} marks={[{ find: "120 kg", tone: "bad" }]} /></Chat>
      <Page page={PAGES["chair-wren"]} tag="the one opened page" />
      <Slot on ms={300} className="flex items-center gap-[0.4em]">120 stands on this page<SignIcon sign="bad" /></Slot>
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="19em">
      <Runs name={<Share name="found by the check for numbers" count={SINGLE.numbers.flags} all={HARD.wrong} />} list={[...of(HARD.invented, "false"), ...of(HARD.noNumber, "none"), ...of(HARD.limit, "limit")]} framed={(i) => i < SINGLE.numbers.flags} className="!grid-cols-9" />
      <Kinds rows={[["framed", "found"], ["false", "a false number"], ["none", "an answer without the number"], ["limit", "no answer after 10 steps"]]} />
      <Answer label="Ben’s answer" text="... For the exact weight capacity, I recommend checking the product page ..." />
      <Slot className="flex items-center gap-[0.4em]" ms={300}>no number, so this check finds nothing<SignIcon sign="ok" /></Slot>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="19em">
      <Page page={PAGES["chair-nord"]} tag="the one opened page" marks={[{ find: "G-72", tone: "here" }]} />
      <Down>G-72</Down>
      <Dashed ms={300} className="w-full"><span className="t-small block font-normal">an opened page with G-72 in its title</span>none</Dashed>
      <Small>Ben’s run</Small>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="19em">
      <Runs name={<><span>questions that need two pages</span><span className="whitespace-nowrap">{SINGLE.lead.flags} found</span></>} className="!grid-cols-15 !gap-x-[0.55em] !gap-y-[0.6em] [&>i]:!h-[1.15em]" list={OUTCOME} framed={(i) => i >= TABLE.agent.two.right} />
      <Runs name={<><span>answer on one page</span><span className="whitespace-nowrap">{EASY.unread} found, all right</span></>} className="!grid-cols-15 !gap-x-[0.55em] !gap-y-[0.6em] [&>i]:!h-[1.15em]" list={[...of(TABLE.agent.one.right, "right"), ...of(EASY.noPageFalse, "false"), ...of(NONE, "none")]} framed={(i) => i < EASY.unread} />
      <Kinds rows={[["framed", "found by the check for part numbers"], ["right", "a right answer"], ["false", "a false answer"], ["none", "no answer to the question"], ["limit", "no answer after 10 steps"]]} />
      <Small>Our agent. {OFF}</Small>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="19em">
      <Small>what our check does with a line from a page</Small>
      {([["It works with gas spring G-72.", "G-72", "it counts", "a page has G-72 in its title"], ["E-205: the file is too large.", "E-205", "it does not count", "no page has E-205 in its title"], ["You find this in room 214.", "room 214", "our check does not see it", "the number of a room has another form"]] as const).map(([text, find, does, why], i) => (
        <div key={find} {...now(!i)} className={cn("sc-in w-full rounded-lg border bg-card px-[0.8em] py-[0.4em] text-left", !i && LIT, i === 2 && MISSING)} style={wait(i * 250)}><p className="t-small">{i === 2 ? "Say " : ""}“{marked(text, find)}”</p><p className="font-semibold">{does}</p><p className="t-small">{why}</p></div>
      ))}
    </Stay>
  );
  return (
    <Stay tall="19em">
      <Title className="!mb-0">Three questions, before an answer goes out</Title>
      <Checks lit={0} signs={["bad"]} />
      <Dashed ms={300} className="w-full"><span className="t-small block font-normal">opened pages in the trace</span>none</Dashed>
      <Small>Then the answer goes back, and checks 2 and 3 have nothing to compare</Small>
    </Stay>
  );
}

/* ---------- send it back ---------- */
const Bar60 = ({ name, parts }: { name: string; parts: [number, Kind, string][] }) => (
  <div className="w-full text-left"><p className="mb-[0.25em] font-semibold">{name}</p>
    <div aria-hidden="true" className="flex h-[1.9em] w-full gap-[2px]">{parts.map(([count, kind], i) => <span key={i} className={cn("sc-in grid place-items-center overflow-hidden rounded-[0.2em] border-[1.5px]", kind === "right" ? "border-foreground bg-foreground text-background" : kind === "false" ? "border-bad bg-bad-soft text-bad" : "border-dashed border-foreground bg-card")} style={{ width: `${(100 * count) / 60}%`, ...wait(i * 200) }}>{count > 3 ? <b className="t-small font-semibold">{count}</b> : null}</span>)}</div>
    <p className="t-small mt-[0.2em] flex flex-wrap gap-x-[1em]">{parts.map(([count, , text]) => <span key={text}><b className="font-semibold">{count}</b> {text}</span>)}</p>
  </div>
);
export function AgenticBack({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="20em">
      <Chat name="Ben"><Message>{nord.question}</Message><NoAnswer /></Chat>
      <Stage way="right" label="sent back" on="code" />
      <InCode><p {...now(true)} className={cn("t-small flex w-full items-center justify-between rounded-md px-[0.6em] py-[0.2em] text-left font-semibold", LIT)}><span>check 3: {whole("G-72")} not looked up</span><SignIcon sign="bad" /></p><Card tag="your code writes to the model" on><p className="t-small">“{whole(noteOf(nord))}”</p></Card></InCode>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="20em">
      <Chat name="Ben"><Message>{nord.question}</Message><Answer text={lastOf(nord)} marks={[{ find: "156 kg", tone: "ok" }]} ms={900} /></Chat>
      <Steps rows={[{ n: 4, call: callOf(nord, 4), result: "5 titles", ms: 0 }, { n: 5, call: callOf(nord, 5), result: "“... up to 156 kg.”", ms: 250 }, { n: 6, say: "the answer", ms: 500 }]} />
      <Slot className="flex items-center gap-[0.4em]" ms={700}>the three checks find nothing<SignIcon sign="ok" /></Slot>
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em">
      <Round moves={[
        { kind: "reply", text: "first answer" }, { kind: "run", only: true, text: <span className="flex items-center gap-[0.4em]">the checks <SignIcon sign="bad" /></span> },
        { kind: "ask", text: "sent back, once" },
        { kind: "reply", text: "second answer" }, { kind: "run", only: true, on: true, text: <span className="flex items-center gap-[0.4em]">the checks <SignIcon sign="bad" /> it is over</span> },
      ]} />
      <div className="flex w-full flex-col"><Closing text={`“${NOT_FOUND}”`} ms={500} /></div>
      <Small>this is what the customer reads</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="20em" className="!gap-[1.1em]">
      <Bar60 name="without the checks" parts={[[CHECKS.before, "right", "right"], [CHECKS.falseBefore, "false", "false"], [60 - CHECKS.before - CHECKS.falseBefore, "none", "no answer to the question"]]} />
      <Bar60 name="with the checks" parts={[[CHECKS.right, "right", "right"], [CHECKS.wrong.length, "false", "false"], [CHECKS.notFound, "none", "“I could not find this”"]]} />
      <Small>All 60 questions. {OFF}</Small>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="20em" className="!gap-[0.9em]">
      {([["the checks", ["1st answer", "checks", "2nd answer", "checks"], CHECKS.right, CHECKS.calls], ["asking every time", ["1st answer", "2nd answer"], ALWAYS.right, ALWAYS.calls]] as const).map(([name, way, right, calls], i) => (
        <div key={name} {...now(!!i)} className={cn("grid w-full gap-[0.5em] rounded-lg border bg-panel px-[0.6em] py-[0.55em]", i && "sc-in border-[1.5px] border-foreground")}>
          <p className="text-left font-semibold">{name}</p><Flow parts={[...way.map((text) => ({ text, on: text === "checks" })), { text: <UserIcon aria-label="the customer" className="size-[1.2em]" /> }]} />
          <p className="t-small flex justify-between"><span><b className="font-semibold">{right}</b> of 60 right</span><span><b className="font-semibold">{calls}</b> more calls</span></p>
        </div>
      ))}
      <Small>With the checks, only an answer with a finding goes back. {OFF}</Small>
    </Stay>
  );
  return (
    <Stay tall="20em">
      <Title className="!mb-0">The 60 questions</Title>
      <Sheet head={["", "right", "right only here", "false answers sent"]} rows={[["the checks", CHECKS.right, ALWAYS.onlyChecks, CHECKS.wrong.length], ["asking every time", ALWAYS.right, ALWAYS.onlyHere, 0]]} />
      <Small>“Right” counts right answers that went out. {OFF}</Small>
    </Stay>
  );
}

/* ---------- the whole ---------- */
const go = (run: Run, step: number) => <C>{`${callOf(run, step).tool}(...)`}</C>;
const PATH: Move[] = [
  { kind: "ask", text: "question + tools", count: 1 }, { kind: "reply", text: go(wren, 1) }, { kind: "run", text: "5 titles" },
  { kind: "ask", text: "everything + titles", count: 2 }, { kind: "reply", text: go(wren, 2) }, { kind: "run", text: "“... gas spring G-57.”" },
  { kind: "ask", text: "everything + page", count: 3 }, { kind: "reply", text: "“... 120 kg.”" }, { kind: "run", only: true, text: <span className="flex items-center gap-[0.35em]">limits <SignIcon sign="ok" /> checks <SignIcon sign="bad" /></span> },
  { kind: "ask", text: "sent back", count: 4 }, { kind: "reply", text: go(wren, 4) }, { kind: "run", text: "5 titles" },
  { kind: "ask", text: "everything + titles", count: 5 }, { kind: "reply", text: go(wren, 5) }, { kind: "run", text: "“... up to 102 kg.”" },
  { kind: "ask", text: "everything + page", count: 6 }, { kind: "reply", text: "“... 102 kg.”" }, { kind: "run", only: true, text: <span className="flex items-center gap-[0.35em]">limits <SignIcon sign="ok" /> checks <SignIcon sign="ok" /></span> },
];
const SEEN = [0, 6, 10, 15, 18], FROM = [0, 0, 6, 10, 15];
/** The first moves are folded when the next ones come, so that the way keeps its height. */
const FOLDED: Move = { kind: "run", only: true, text: "steps 1 and 2, as before" };
const Opened = ({ pages }: { pages: [string, string][] }) => (
  <div className="w-full rounded-lg border bg-panel px-[0.6em] py-[0.35em] text-left"><Small>opened pages, in the trace</Small>
    <div className="grid content-start min-[900px]:min-h-[4.6em] gap-[0.25em] pt-[0.2em]">{pages.length ? pages.map(([title, text]) => <p key={title} className="t-small rounded-md border bg-card px-[0.5em] py-[0.15em]"><b className="font-semibold">{title}</b>: “{text}”</p>) : <Dashed className="t-small w-fit py-0">none yet</Dashed>}</div>
  </div>
);
const CHAIR: [string, string] = ["Wren office chair", "... gas spring G-57."], SPRING: [string, string] = ["Gas spring G-57", "... up to 102 kg."];
export function AgenticWhole({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="20em">
      <Chat name="Eva"><Message>{wren.question}</Message><NoAnswer /></Chat>
      <Down />
      <div className="grid w-full grid-cols-2 gap-[0.7em]">
        <div className="rounded-lg border bg-card px-[0.6em] py-[0.6em]"><p className="font-semibold">one fixed search</p><p className="t-small">the question names each page</p></div>
        <div {...now(true)} className={cn("sc-in rounded-lg px-[0.6em] py-[0.6em]", LIT)} style={wait(300)}><p className="font-semibold">agentic search</p><p className="t-small">a page names the next page</p></div>
      </div>
    </Stay>
  );
  return (
    <div data-stay className="mx-auto grid min-h-[40vh] w-full max-w-[54em] content-start items-start gap-[0.35em] min-[900px]:min-h-[min(26em,64vh)] min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-[900px]:gap-[2em]">
      <div className="grid gap-[0.35em] min-[900px]:gap-[0.6em]">
        {at < 4 ? <div className="grid min-[900px]:hidden"><Message>{wren.question}</Message></div> : null}
        <Chat name="Eva" className={at < 4 ? "max-[899px]:hidden" : undefined}><Message>{wren.question}</Message>{at === 4 ? <Answer text={lastOf(wren)} marks={[{ find: "102 kg", tone: "ok" }]} ms={300} /> : null}</Chat>
        <div className={cn("grid", at % 2 === 0 && "max-[899px]:hidden")}><Opened pages={at < 3 ? [CHAIR] : [CHAIR, SPRING]} /></div>
        <div className={cn("grid", at % 2 === 1 && "max-[899px]:hidden")}><Checks signs={at === 2 ? ["ok", "bad", "bad"] : at === 4 ? ["ok", "ok", "ok"] : []} why={at === 2 ? [undefined, "not 120", "not G-57"] : []} ms={200} /></div>
      </div>
      <Round className="[&>div:last-child]:gap-[0.15em] min-[900px]:text-[0.94em] max-[899px]:hidden" moves={at < 3 ? PATH.slice(0, SEEN[at]).map((m, i) => ({ ...m, on: i >= FROM[at]! })) : [FOLDED, ...PATH.slice(6, SEEN[at]).map((m, i) => ({ ...m, on: i + 6 >= FROM[at]! }))]} />
      {at < 4 ? <Round className="[&>div:last-child]:gap-[0.1em] min-[900px]:hidden" moves={PATH.slice(FROM[at], SEEN[at]).map((m) => ({ ...m, on: true }))} /> : null}
    </div>
  );
}

/* ---------- the search below an agent ---------- */
const POINTS = { small: [["the agent that opens files", 87.1], ["one keyword search", 81.3]], large: [["the agent that opens files", 36.9], ["one keyword search", 54.8]] } as const;
const Points = ({ rows, lit }: { rows: readonly (readonly [string, number])[]; lit?: number }) => <div className="w-full text-left"><Bars label="9em" room="2.6em" thick="1.2em" gap="0.4em" step={120} track rows={rows.map(([label, value], i) => ({ label, value: value / 100, text: value.toFixed(1), tone: i === lit ? "ink" : "quiet", strong: i === lit }))} /></div>;
export function AgenticWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="18em">
      <p className="self-start font-semibold">about 1,000 documents</p><Points rows={POINTS.small} />
      <p className="mt-[0.5em] self-start font-semibold">about 500,000 documents</p><Points rows={POINTS.large} lit={0} />
      <Small>Points of 100, for 150 questions. A wrong answer gets 0, and a right one gets points for its facts</Small>
    </Stay>
  );
  return (
    <Stay tall="18em">
      <p className="self-start font-semibold">about 500,000 documents, points of 100</p>
      <Points rows={[...POINTS.large, ["the agent with this search", 69.4]]} lit={2} />
      <p className="mt-[0.5em] self-start font-semibold">tokens for one question</p>
      <div className="w-full text-left"><Bars label="9em" room="4.8em" thick="1.2em" gap="0.4em" track rows={[{ label: "one keyword search", value: 5.8 / 101, text: "5,800", tone: "quiet" }, { label: "the agent with this search", value: 1, text: "101,000", tone: "ink", strong: true }]} /></div>
    </Stay>
  );
}

/* ---------- by hand ---------- */
const [FIXED, AGENT] = [sum(HAND.one[0]!), HAND.one[1]!];
const Pieces = ({ name, parts, all, total, on, sum }: { name: string; parts: [number, string][]; all: number; total: string; on?: boolean; sum?: string }) => (
  <div {...now(!!on)} className="w-full text-left"><p className="mb-[0.2em] flex justify-between gap-[0.6em]"><span className={cn(on && "font-semibold")}>{name}</span><b className="font-semibold tabular-nums">{total}</b></p>
    <div className="flex h-[1.9em]">{parts.map(([size, text], i) => <span key={i} className={cn("sc-in t-small grid place-items-center overflow-hidden border-[1.5px] border-foreground font-semibold whitespace-nowrap", i && "border-l-0", on ? "bg-foreground text-background [&:not(:first-child)]:border-l-background [&:not(:first-child)]:border-l-[1.5px]" : "bg-foreground/20")} style={{ width: `${(100 * size) / all}%`, ...wait(i * 180) }}>{text}</span>)}</div>
    {sum ? <p className="t-small mt-[0.15em] tabular-nums">{sum}</p> : null}
  </div>
);
export function AgenticHand({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="18em">
      <Message>{shipping.question}</Message>
      <Pieces name="one fixed search" parts={[[FIXED, n(FIXED)]]} all={sum(AGENT)} total={n(FIXED)} />
      <Pieces name="our agent, 3 steps" parts={AGENT.map((x) => [x, n(x)])} all={sum(AGENT)} total={n(sum(AGENT))} on />
      <Small>Input tokens, on one scale. Both answers say 50 euros. {OFF}</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="18em">
      <Runs name={<Share name="one fixed search, best 3 pages" count={TABLE.fixed3.one.right} />} className="!grid-cols-15 [&>i]:!h-[1.15em]" list={of(TABLE.fixed3.one.right, "right")} />
      <Runs name={<Share name="our agent, with our checks" count={CHECKS.one} />} className="!grid-cols-15 [&>i]:!h-[1.15em]" list={[...of(CHECKS.one, "right"), ...of(30 - CHECKS.one, "no")]} />
      <Kinds rows={[["right", "a right answer that went out"], ["no", "none that went out"]]} />
      <Small>{TABLE.fixed3.one.runs} questions with the answer on one page. {OFF}</Small>
    </Stay>
  );
  if (at <= 3) return (
    <Stay tall="18em">
      <Title className="!mb-0">Say 100 questions</Title>
      <Pieces name="all go to the agent" parts={[[80 * COST.easy, "80 easy"], [20 * COST.hard, "20 hard"]]} sum={`80 × ${n(COST.easy)} + 20 × ${n(COST.hard)}`} all={SUM.all80} total={n(SUM.all80)} on={at === 2} />
      <div className={cn("w-full", at === 2 && "invisible")}><Pieces name="sorted first" parts={[[80 * COST.fixed, "easy"], [20 * COST.hard, "20 hard"]]} sum={`80 × ${COST.fixed} + 20 × ${n(COST.hard)}`} all={SUM.all80} total={n(SUM.sorted80)} on /></div>
      <Small>Input tokens, on one scale. Hard: a question that needs two searches</Small>
    </Stay>
  );
  return (
    <Stay tall="18em">
      <Message>{nord.question}</Message>
      <Card tag="the prompt of the sorting call, in short"><p className="t-small">“Label the question: one page, or two pages. <b className="rounded bg-accent px-[0.15em] font-semibold underline decoration-2 underline-offset-[0.2em]">The kilos of a part stand only on the page of the part.</b>”</p></Card>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        {([["two pages", "agentic search", "looks for G-72", "ok"], ["one page", "one fixed search", "“... 150 kilograms.”", "bad"]] as const).map(([label, way, end, sign], i) => (
          <div key={label} className={cn("sc-in grid place-items-center gap-[0.25em] rounded-lg border bg-card px-[0.4em] py-[0.5em]", !i && LIT)} style={wait(200 + i * 300)}><Small>the label</Small><p className="font-semibold">{label}</p><ArrowDownIcon aria-hidden="true" className="size-[1.1em]" /><p className="t-small font-semibold">{way}</p><p className="t-small flex items-center gap-[0.3em]">{end}<SignIcon sign={sign} /></p></div>
        ))}
      </div>
    </Stay>
  );
}

/* ---------- a rule in the prompt ---------- */
const RULE = "When a page names a part, read the page of that part too.";
// Points of right answers: with little thinking, the change by the rule and by the check, and the result with more thinking.
const STUDY = [["HotpotQA", 79.6, 0, 3.2, 90.8, 0], ["2Wiki", 64.4, -2.8, 5.3, 88.8, -7], ["MuSiQue", 34.2, 3.2, 9.4, 67.1, -4]] as const;
const signed = (x: number, digits = 1) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toFixed(digits)}`;
const LOW = 4, WIDE = 14;
const Change = ({ name, value, on, ms }: { name: string; value: number; on?: boolean; ms: number }) => (
  <div className="t-small grid grid-cols-[4.6em_1fr_2.8em] items-center gap-[0.5em]"><span className={cn(on && "font-semibold")}>{name}</span>
    <span aria-hidden="true" className="relative block h-[1.1em]"><span className="absolute inset-y-[-0.2em] border-l-[1.5px] border-foreground" style={{ left: `${(100 * LOW) / WIDE}%` }} />{value ? <span className={cn("sc-bar absolute inset-y-0", value < 0 && "!origin-right", on ? "bg-foreground" : "border-[1.5px] border-foreground bg-foreground/20")} style={{ left: `${(100 * (LOW + Math.min(value, 0))) / WIDE}%`, width: `${(100 * Math.abs(value)) / WIDE}%`, ...wait(ms) }} /> : null}</span>
    <b className="text-right font-semibold tabular-nums">{signed(value)}</b></div>
);
const SECONDS = (x: number) => x.toFixed(1);
const WAYS = [
  ...([["search, 3 pages", "fixed3"], ["search, 10 pages", "fixed10"], ["search, 20 pages", "fixed20"], ["agent", "agent"], ["with thinking", "thinking"], ["with the rule", "sentence"]] as const).map(([name, way]) => [name, TABLE[way].one.right, TABLE[way].two.right, SECONDS(TABLE[way].two.seconds)]),
  ["asking every time", ALWAYS.one, ALWAYS.two, SECONDS(ALWAYS.secondsTwo)], ["with our checks", CHECKS.one, CHECKS.two, SECONDS(CHECKS.secondsTwo)],
];
export function AgenticPrompt({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="19em">
      <Card tag="our system prompt, in short"><p className="t-small">“... Answer in a few short sentences. <b {...now(true)} className="rounded bg-accent px-[0.15em] font-semibold underline decoration-2 underline-offset-[0.2em]">{RULE}</b> ...”</p></Card>
      <Runs name={<Share name="without the rule" count={TABLE.agent.two.right} />} className="!grid-cols-15 [&>i]:!h-[1.15em]" list={[...of(TABLE.agent.two.right, "right"), ...of(30 - TABLE.agent.two.right, "no")]} />
      <Runs name={<Share name="with the rule" count={TABLE.sentence.two.right} />} className="!grid-cols-15 [&>i]:!h-[1.15em]" list={[...of(TABLE.sentence.two.right, "right"), ...of(30 - TABLE.sentence.two.right, "no")]} />
      <Kinds rows={[["right", "a right answer"], ["no", "not right"]]} />
      <Small>Our agent, {TABLE.agent.two.runs} questions that need two pages. {OFF}</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="19em">
      <Message>How many working days does a bank need at most to show a refund?</Message>
      <Answer label="our agent, with the rule" text={RULED.bank} marks={[{ find: "30 working days", tone: "bad" }]} />
      <Checks only={0} signs={["bad"]} ms={300} />
      <Page page={PAGES["refund-policy"]} only={["How the money comes back"]} tag="never opened" marks={[{ find: "3 to 7 working days", tone: "here" }]} className={MISSING} />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="19em">
      <Title className="!mb-0">The change in right answers, in points</Title>
      <div className="grid w-full gap-[0.7em] text-left">{STUDY.map(([name, , rule, check], i) => <div key={name} className="grid gap-[0.25em] rounded-lg border bg-panel px-[0.7em] py-[0.45em]"><p className="font-semibold">{name}</p><Change name="the rule" value={rule} ms={i * 250} on /><Change name="the check" value={check} ms={i * 250 + 100} /></div>)}</div>
      <Small>Three sets of 1,000 questions, gpt-5-mini with little thinking. The line is no change</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="19em" className="!gap-[0.3em]">
      <Title className="!mb-0">Right answers, of 100</Title>
      {STUDY.map(([name, few, , check, more], i) => <div key={name} className="w-full text-left"><p className="t-small font-semibold">{name}</p><Bars track="beside" label="8.4em" room="2.2em" thick="0.8em" gap="0.1em" ms={i * 150} step={60} rows={([["little thinking", few], ["and the check", few + check], ["more thinking", more]] as const).map(([label, value], k) => ({ label: <span className="t-small">{label}</span>, value: value / 100, text: <span className="t-small">{Math.round(value)}</span>, tone: k === 2 ? "ink" : "quiet", strong: k === 2 }))} /></div>)}
      <p className={cn("t-small w-full rounded-md px-[0.6em] py-[0.25em] text-left", LIT)}>the check with more thinking, 100 questions each: {STUDY.map(([name, , , , , x], i) => <Fragment key={name}>{i ? ", " : ""}<span className="whitespace-nowrap">{name} <b className="font-semibold">{x ? signed(x, 0) : 0}</b></span></Fragment>)} points</p>
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="19em" className="!gap-[0.3em] [&_td]:whitespace-nowrap">
      <Title className="!mb-0">Right answers that go out, of 30</Title>
      <Sheet head={["", "one page", "two pages", "seconds"]} rows={WAYS} lit={5} />
      <Small>The seconds are for two pages. {OFF}, except with thinking</Small>
    </Stay>
  );
  return (
    <Stay tall="19em" className="!gap-[0.6em]">
      <Card tag="60 questions that we know"><p className="font-semibold">used to make the rule and the checks</p></Card>
      <Down />
      <Slot on className="!px-[1em]">the rule and the checks</Slot>
      <Down />
      <Dashed ms={300} className="w-full text-left"><span className="t-small block font-normal">questions that nobody has looked at</span>used once, at the end</Dashed>
    </Stay>
  );
}

/* ---------- an answer that passes ---------- */
export function AgenticLate({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="19em">
      <Message>{late.question}</Message>
      <Page page={PAGES["lost-deliveries"]} only={["When an order does not arrive"]} tag="the page with the answer" marks={[{ find: "two working days", tone: "here" }]} />
    </Stay>
  );
  return (
    <Stay tall="19em">
      <Message>{late.question}</Message>
      <Steps rows={[
        { n: 1, say: <>“{said(late, 1)}” <b className="font-semibold">sent back: no page was opened</b></> },
        { n: 2, call: callOf(late, 2), result: "5 titles" },
        { n: 3, call: callOf(late, 3), result: "“... within 30 days of delivery. ... 14 days ...”" },
        { n: 4, say: <>“{lastOf(late)}”</>, on: true, ms: 300 },
      ]} />
      <Small>{OFF}</Small>
    </Stay>
  );
}

const Compared = ({ sign, children }: { sign: Sign; children: ReactNode }) => <p className="t-small flex items-center gap-[0.4em] self-center font-semibold"><span aria-hidden="true">↕</span>{children}<SignIcon sign={sign} /></p>;
export function AgenticBlind({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="20em" className="!gap-[0.35em]">
      <Message>{late.question}</Message>
      <Compared sign="ask">nobody compares these two</Compared>
      <Answer label="the answer" text={lastOf(late)} className="!self-stretch" />
      <Compared sign="ok">30 and 14 stand on the page</Compared>
      <Page page={PAGES["refund-policy"].replace("We count from the day the courier marks the order as delivered.", "...")} only={["How long you have", "Opened items"]} tag="opened page" marks={[{ find: "30 days", tone: "here" }, { find: "14 days", tone: "here" }]} />
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="20em">
      <Framed name="read together" on>
        <div className="grid gap-[0.4em]"><Message>{late.question}</Message><p className="t-small rounded-lg border bg-card px-[0.8em] py-[0.3em] text-left"><span className="text-muted-foreground">opened page: </span><b className="font-semibold">Refund policy</b></p><Answer label="the answer" text={lastOf(late)} /></div>
      </Framed>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">{([[UserIcon, "a person", "a sample"], [GavelIcon, "an LLM judge", "more answers"]] as const).map(([Icon, who, what], i) => <div key={who} className="sc-in grid place-items-center rounded-lg border bg-card py-[0.5em]" style={wait(300 + i * 200)}><Icon aria-hidden="true" strokeWidth={1.8} className="size-[1.5em]" /><p className="font-semibold">{who}</p><p className="t-small">reads {what}</p></div>)}</div>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em">
      <Small className="self-start">Say a customer writes, and the model answers</Small>
      <Message>What do I pay for two parcels?</Message>
      <Answer text="Two parcels cost 9.80 euros." marks={[{ find: "9.80", tone: "here" }]} />
      <Page page={PAGES["shipping-costs"]} only={["Standard shipping"]} tag="opened page" marks={[{ find: "4.90 euros", tone: "here" }]} />
      <Checks only={1} signs={["ok", "bad"]} why={[undefined, "not 9.80"]} />
      <p className={cn(MONO, "sc-in w-full rounded-md border bg-card px-[0.7em] py-[0.25em] text-left")} style={wait(500)}>multiply(a: 4.90, b: 2) → 9.80 <span className="t-small font-sans font-semibold">a tool’s result, so a source</span></p>
    </Stay>
  );
  return (
    <Stay tall="20em" className="!gap-[0.45em]">
      <div className="flex w-full flex-col gap-[0.4em]"><Message>{ember.question}</Message><Closing text={`“${NOT_FOUND}”`} ms={500} /></div>
      <Steps rows={[
        { n: 2, call: callOf(ember, 2), result: <>“... {PAGES["desk-ember"].split(". ").at(-1)}”</> },
        { n: 3, say: <>“{whole(said(ember, 3))}” <b className="font-semibold">{whole("sent back: no page about M-79")}</b></> },
        { n: 4, say: <>“... {whole(lastOf(ember).split("states ")[1]!)}” <b className="font-semibold">not sent</b></> },
      ]} />
      <div className="grid w-full grid-cols-2 gap-[0.6em]">{([[CHECKS.wrong.length, "false answer sent"], [CHECKS.lostRight.length, "right at first, not sent"]] as const).map(([count, what]) => <p key={what} className="t-small rounded-md border bg-card px-[0.6em] py-[0.3em]"><b className="text-[1.4em] leading-tight font-semibold">{count}</b> {what}</p>)}</div>
      <Small>The 60 questions, with our checks. {OFF}</Small>
    </Stay>
  );
}
