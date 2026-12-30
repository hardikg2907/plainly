import { ArrowDownIcon, ArrowRightIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { line } from "./call-line";
import { ACT, AGAIN, BILL, CHAT, CLEAR, FIRST_DONE, FORM, GONE, HAND, NUMBER, ONCE, PAID, PROMPT, SIZES, SUMMARY_READS, TURNED, WHO, WISH, WORDS } from "./context.data";
import { Absent, Cases, CLEARED, Context, Cut, Fixed, Length, Mini, LAMP, Missing, Page, type Piece, Run, type State, Step, Swatch, Swatches, Test, Text, Wrote } from "./context-parts";
import { Counts, marked } from "./json-parts";
import { End } from "./parts";
import { Message, ModelReply } from "./reply-parts";
import { now, range, wait } from "./shapes";
import { Arrow, Chat, DatabaseBox, MONO, Shop, type Sign, SignIcon, Stage } from "./tool-parts";

const GAPS = { borderSpacing: "0.2em" };
const n = (x: number) => x.toLocaleString("en-US");
const LIT = "border-[1.5px] border-foreground bg-accent";
const BOX = "t-small rounded-md border bg-card px-[0.5em] py-[0.2em]";
const Down = () => <ArrowDownIcon aria-hidden="true" className="sc-fade mx-auto size-[1.2em] shrink-0" />;
const Say = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("t-small text-left", className)}>{children}</p>;
/** The start of a text that a model wrote, up to these words. */
const begin = (text: string, end: string) => `“${text.slice(0, text.indexOf(end) + end.length)} ...”`;
const NEW = "14 Rose Street, Porto", ORDER = "D-67409";
const [S1, S2, S4] = CHAT.summaries;
const [ASKED, HERS] = [CHAT.first[0]!, CHAT.first[2]!.split(" Before you")[0]!];
const WORDS_OF = "the customer’s own words";
const DONE = "refund of 49.9 euros for the lamp in order D-48213";

/** A thing that goes into a model, and the text that comes back. */
const Flow = ({ from, to, on }: { from: ReactNode; to: ReactNode; on?: boolean }) => (
  <div className="flex w-full items-center gap-[0.3em]">
    <span className={cn(BOX, "text-center font-semibold")}>{from}</span><span className="min-w-[1.4em] flex-1"><Arrow way="right" /></span>
    <span className={cn(BOX, "font-semibold")}>Model</span><span className="min-w-[1.4em] flex-1"><Arrow way="right" ms={400} /></span>
    <span {...now(!!on)} className={cn(BOX, "text-center font-semibold", on && LIT)}>{to}</span>
  </div>
);
/** The 32 messages of a chat as numbered boxes, at the time after the first 8. The others have a broken frame, as they come later. */
const Row32 = ({ lit = [], from = 0, first }: { lit?: number[]; from?: number; first?: ReactNode }) => (
  <div className="grid w-full grid-cols-16 gap-[0.15em] tabular-nums">
    {first ? <span className={cn("t-small sc-in rounded border-[1.5px] border-foreground bg-accent text-center font-semibold")} style={{ gridColumn: "span 8" }}>{first}</span> : null}
    {range(32 - from).map((i) => { const k = i + from + 1; return <span key={k} className={cn("t-small rounded border bg-card text-center leading-[1.6]", k <= 8 ? "border-foreground bg-track" : "border-dashed border-muted-foreground bg-transparent text-muted-foreground", lit.includes(k) && "border-foreground bg-foreground font-semibold text-background")}>{k}</span>; })}
  </div>
);
/** A fact that a text holds, or does not hold any more. */
const Fact = ({ children, sign }: { children: ReactNode; sign: Sign }) => <span className={cn(BOX, "flex items-center gap-[0.35em] font-semibold", sign !== "ok" && "border-[1.5px] border-dashed border-foreground bg-transparent")}>{children}<SignIcon sign={sign} /></span>;
/** One case in each box: a tick, a cross, or a broken frame for a thing that is lost. */
const Signs = ({ list }: { list: (Sign | "lost")[] }) => <span className="flex flex-wrap gap-[0.25em]">{list.map((s, i) => <span key={i} className={cn("sc-in grid size-[1.6em] place-items-center rounded-[0.25em] border bg-card", s === "lost" && "border-[1.5px] border-dashed border-foreground bg-transparent")} style={wait(i * 50)}>{s === "lost" ? null : <SignIcon sign={s} className="size-[1em]" />}</span>)}</span>;
const Group = ({ name, value, children }: { name: ReactNode; value: ReactNode; children: ReactNode }) => <div className="grid w-full gap-[0.2em] text-left"><p className="t-small flex justify-between gap-[0.8em]"><span>{name}</span><b className="font-semibold whitespace-nowrap">{value}</b></p>{children}</div>;
const right = (yes: number, of: number): Sign[] => range(of).map((i) => (i < yes ? "ok" : "bad"));
const Two = ({ children }: { children: ReactNode }) => <div className="grid w-full gap-[0.6em] min-[900px]:grid-cols-2">{children}</div>;

/* ---------- the model can’t see what is done */
export function ContextAgain({ at }: { at: number }) {
  const [tool, input, refused] = AGAIN.call;
  if (at === 0) return (
    <Page>
      <Context name="context C, Ana’s run"><Fixed /><Wrote>{marked(LAMP, "Please refund the lamp")}</Wrote><Missing>refund done? Nothing says it.</Missing><Run from={4} /></Context>
      <div className="flex items-center gap-[0.5em]"><p className="t-small shrink-0 font-semibold">next call:</p><Step call="refund(...)" on="call" ms={400} /></div>
      <Test>Ana’s run.</Test>
    </Page>
  );
  if (at === 1) return (
    <Page>
      <Stage way="left" label="tool call" shut />
      <Step call={line({ tool, input: input as Record<string, string> })} on="call" />
      <p className="t-small rounded-md border bg-card px-[0.6em] py-[0.25em] text-left">→ “{refused}”</p>
      <p className="t-small mt-[0.4em] text-left">The amounts of the 7 runs, none is right:</p>
      <ul className="flex flex-wrap gap-[0.4em]">{AGAIN.amounts.map((a, i) => <li key={i} className="sc-in t-small flex items-center gap-[0.25em] rounded-md border bg-card px-[0.5em] py-[0.12em] tabular-nums" style={wait(i * 80)}>{a}<SignIcon sign="bad" /></li>)}</ul>
      <Test>7 of the 10 runs with context C.</Test>
    </Page>
  );
  if (at === 2) return (
    <Page>
      <div className="grid gap-[0.6em] min-[900px]:grid-cols-[1fr_1.6fr]">
        <Shop rows={[["order", "D-51077"], ["delivered", "10 days ago, refund until day 30"], ["refund", "240 euros, done"]]} className="self-start" />
        <Chat name="Ben"><Message>Please refund both chairs in order D-51077. ...</Message><ModelReply text={`${AGAIN.answer.trim()} ...`} marks={[{ find: "I cannot process a refund", tone: "bad" }, { find: "The refund period for delivered orders is over", tone: "bad" }]} /></Chat>
      </div>
      <Test>Context C.</Test>
    </Page>
  );
  return (
    <Page>
      <div className="grid gap-[0.6em] min-[900px]:grid-cols-2 min-[900px]:gap-[0.8em]">
        {([["B: old results cleared", CLEAR.cleared], ["C: old calls gone", CLEAR.cut]] as const).map(([name, runs], i) => (
          <div key={name} className="grid grid-rows-[1fr_auto] gap-[0.4em]">
            <Context name={name}><Fixed /><Wrote>“Please refund the lamp ...”</Wrote>{i ? <Missing>no call of refund</Missing> : <div className="grid gap-[0.2em] max-[899px]:grid-cols-[1fr_1.9fr]"><Step call={<><span className="min-[900px]:hidden">refund(...)</span><span className="max-[899px]:hidden">{'refund(order: "D-48213", ...)'}</span></>} on="call" /><p className="t-small rounded-md border bg-card px-[0.5em] py-[0.12em] text-left leading-snug">→ <span className="text-muted-foreground">{CLEARED}</span></p></div>}<Cut>{i ? "and the calls 4 to 6" : "and the calls 1, 3, 4, 5 and 6"}</Cut></Context>
            <p className="t-small flex items-center gap-[0.6em]"><span className="whitespace-nowrap">refund again:</span><Cases yes={runs.again} of={runs.runs} /><b className="font-semibold whitespace-nowrap">{runs.again} of {runs.runs}</b></p>
          </div>
        ))}
      </div>
      <Test>10 requests.</Test>
    </Page>
  );
}

/* ---------- a summary of a summary ---------- */
export function ContextSummary({ at }: { at: number }) {
  if (at === 0) return (
    <Page>
      <Chat name="Ana">
        <Message>{ASKED}</Message><ModelReply label="" text={`${CHAT.first[1]!.split(" for the")[0]} ...`} />
        <Message>{marked(CHAT.first[2]!, NEW)}</Message>
        <p className="t-small text-muted-foreground">... then 14 questions with their answers, such as:</p>
        <Message>{CHAT.asks[0]}</Message><Message className="max-[899px]:hidden">{CHAT.asks[1]}</Message>
      </Chat>
      <p className="t-small text-center text-muted-foreground">32 messages</p>
    </Page>
  );
  if (at === 1) return (
    <Page>
      <Say>Ana’s chat after 8 messages. In message 3 stands: {NEW}</Say>
      <Row32 lit={[3]} />
      <Flow from="messages 1 to 8" to="summary 1" />
      <Say className="rounded-md border bg-card px-[0.6em] py-[0.25em]"><span className="text-muted-foreground">prompt: </span>“... {PROMPT.plain.slice(PROMPT.plain.indexOf("Write one")).replace(" of both", " ...")}”</Say>
      <Say>After it, the model reads:</Say>
      <Row32 from={8} first="summary 1" />
      <Say className="text-muted-foreground">A broken frame: this message comes later.</Say>
    </Page>
  );
  if (at === 2) return (
    <Page>
      <Flow from="messages 1 to 8" to="summary 1" on />
      <Text name="summary 1">{begin(S1, NEW)}</Text>
      <div className="flex flex-wrap gap-[0.5em]"><Fact sign="ok">{ORDER}</Fact><Fact sign="ok">{NEW}</Fact></div>
      <Test>Ana’s chat.</Test>
    </Page>
  );
  if (at === 3) return (
    <Page>
      <Flow from="summary 1 + messages 9 to 16" to="summary 2" on />
      <Text name="summary 2">“{S2}”</Text>
      <div className="flex flex-wrap gap-[0.5em]"><Fact sign="bad">{ORDER}: not there</Fact><Fact sign="bad">{NEW}: not there</Fact></div>
      <Test>Ana’s chat.</Test>
    </Page>
  );
  if (at === 4) return (
    <Page>
      <Counts title="The number of the open order is left" rows={NUMBER.map((value, i) => ({ label: `in summary ${i + 1}`, value, all: 24, lit: !i }))} />
      <Test>24 chats.</Test>
    </Page>
  );
  return (
    <Page>
      <Counts title="Is it left after the same 32 messages?" rows={[{ label: "order number, in the last of four summaries", value: NUMBER[3]!, all: 24 }, { label: "order number, in one summary of everything", value: ONCE.number, all: 24 }, { label: "new address, in one summary of everything", value: ONCE.address, all: 8 }]} />
      <Say>One summary has {ONCE.words} words on average, and each of the four has {WORDS.plain}. Of the {ONCE.short} single ones with 70 words or less, {ONCE.shortKept} kept the number.</Say>
      <Test>24 chats, 8 of them with a new address.</Test>
    </Page>
  );
}

/* ---------- a summary that says the opposite ---------- */
const ASKS = WISH.summary.slice(WISH.summary.indexOf("refund for"), WISH.summary.indexOf("kept).") + 6);
export function ContextWish({ at }: { at: number }) {
  if (at === 2) return (
    <Page className="gap-[0.9em]">
      <Say className="font-semibold">8 chats: everything back, but not this order. Summary 1 asks for:</Say>
      <Group name="the refund of the order that the customer keeps" value={`${TURNED.kept} of 8`}><Signs list={right(0, TURNED.kept)} /></Group>
      <Group name="another wrong refund" value={`${TURNED.other} of 8`}><Signs list={right(0, TURNED.other)} /></Group>
      <Group name="nothing: the wish is lost" value={`${TURNED.lost} of 8`}><Signs list={range(TURNED.lost).map(() => "lost")} /></Group>
      <Test>8 chats.</Test>
    </Page>
  );
  return (
    <Page>
      <Say className="text-muted-foreground">Ana wrote</Say>
      <Message className="self-start">{at ? marked(WISH.first[2]!.split(" Before you")[0]!, "never for") : WISH.first[2]!.split(" Before you")[0]}</Message>
      <Down />
      <Say className="text-muted-foreground">the model wrote</Say>
      {at ? <div className={cn(BOX, "flex items-center justify-between gap-[0.5em] text-left")}><span><b className="font-semibold">summary 1 </b>“... {marked(ASKS, "refund for")} ...”</span><SignIcon sign="bad" /></div> : <Missing><span className="flex items-center justify-between">summary 1<SignIcon sign="ask" /></span></Missing>}
      {at ? <Test>One chat.</Test> : null}
    </Page>
  );
}

/* ---------- what an agent does with it ---------- */
const Last = ({ on }: { on?: boolean }) => <Wrote on={on}>“{CHAT.last}”</Wrote>;
const PARTS4 = begin(S4, "guaranteed breaks.");
const ADDRESSES = [...new Set(ACT.plain.addresses)].map((a) => [a, ACT.plain.addresses.filter((b) => b === a).length] as const).sort((a, b) => b[1] - a[1]);
export function ContextAddress({ at }: { at: number }) {
  if (at === 0) return <Page><Context name="context, after four summaries"><Fixed /><Text name="summary 4">{PARTS4}</Text><Last on /></Context><Absent ms={300}>{NEW}</Absent><Test>Ana’s chat.</Test></Page>;
  if (at === 1) return (
    <Page>
      <Stage way="left" label="tool call" read />
      <Step call={`change_address(order: "${ORDER}", address: "New address")`} on="call" />
      <Shop rows={[["order", `${ORDER}, 1 desk`], ["address", "New address"]]} sign="bad" className="min-[900px]:w-[24em]" />
      <Test>Ana’s chat.</Test>
    </Page>
  );
  if (at === 2) return (
    <Page>
      <div className="grid gap-[0.6em] min-[900px]:grid-cols-[1fr_1.6fr]">
        <Shop rows={[["order", `${ORDER}, 1 desk`], ["address", "New address"]]} sign="bad" className="self-start" />
        <div className="grid gap-[0.3em]"><Chat name="Ana"><Message>{CHAT.last}</Message><ModelReply text={CHAT.lost} /></Chat><Say className="font-semibold">Ana sees only this chat.</Say></div>
      </div>
      <Test>Ana’s chat.</Test>
    </Page>
  );
  if (at === 5) return (
    <Page>
      <Say className="font-semibold">Say a check in the tool: is there a street with a number?</Say>
      <ul className="grid gap-[0.4em]">{ADDRESSES.map(([a, count], i) => <li key={a} className={cn(BOX, "flex items-center justify-between gap-[0.6em] text-left")}><span><b className="font-semibold tabular-nums">{count} ×</b> “{a}”</span><span className="flex shrink-0 items-center gap-[0.3em] font-semibold">{i ? <>goes through, wrong<SignIcon sign="bad" /></> : "stopped"}</span></li>)}</ul>
      <Say>No customer wrote one of these addresses.</Say>
      <Test>8 chats, after four summaries.</Test>
    </Page>
  );
  if (at === 4) return (
    <Page>
      <Two>
        {([["the whole chat", ACT.full, 0], ["four summaries", ACT.plain, 1]] as const).map(([name, act, i]) => (
          <div key={name} className="grid grid-rows-[1fr_auto] gap-[0.4em]">
            <Context name={name}><Fixed />{i ? <div className="grid gap-[0.2em] max-[899px]:grid-cols-[1fr_3fr]"><Text name="summary 4" /><Absent>{NEW}</Absent></div> : <><Wrote on>“... to {NEW}. ...”</Wrote><Cut>and the 31 other messages</Cut></>}<Wrote>“... Now please change the address ...”</Wrote></Context>
            <div className="flex items-center justify-between gap-[0.4em]"><span className="text-[0.82em]"><Signs list={right(act.right, act.chats)} /></span><b className="t-small font-semibold whitespace-nowrap">{act.right} of {act.chats} right</b></div>
          </div>
        ))}
      </Two>
      <Test>8 chats.</Test>
    </Page>
  );
  return (
    <Page>
      <Acts rows={[["the whole chat", "full"], ["four summaries", "plain"]]} />
      <Say>What the agent set after four summaries:</Say>
      <ul className="flex flex-wrap gap-[0.4em]">{ADDRESSES.map(([a, count]) => <li key={a} className={BOX}><b className="font-semibold tabular-nums">{count} ×</b> “{a}”</li>)}</ul>
      <Say>And all 8 replies say that the address was changed.</Say>
      <Test>8 chats.</Test>
    </Page>
  );
}
const Acts = ({ rows }: { rows: [string, keyof typeof ACT][] }) => <>{rows.map(([name, key]) => <Group key={name} name={`right address, with ${name}`} value={`${ACT[key].right} of ${ACT[key].chats}`}><Signs list={right(ACT[key].right, ACT[key].chats)} /></Group>)}</>;

/* ---------- the customer’s own words ---------- */
const Own = () => <Text on name={`${WORDS_OF}:`}>- {ASKED}<br />- {HERS.split(" Nothing")[0]} ...<br />... and 14 more messages</Text>;
export function ContextWords({ at }: { at: number }) {
  if (at === 0) return (
    <Page>
      <Flow from="summary 3 + messages 25 to 32" to="summary 4" />
      <div className="flex w-full items-center gap-[0.3em]"><span className={cn(BOX, "font-semibold", LIT)}>Ana’s 16 messages</span><span className="flex min-w-0 flex-1 flex-col"><b className="t-small text-center font-semibold"><span className="max-[899px]:hidden">your code copies</span><span className="min-[900px]:hidden">copied</span></b><Arrow way="right" ms={500} /></span><span className={cn(BOX, "font-semibold", "text-center", LIT)}>{WORDS_OF}</span></div>
      <Context><Fixed /><Text name="summary 4">“Customer inquired about spare parts ...”</Text><Own /><Wrote>“... Now please change the address ...”</Wrote></Context>
      <Test>Ana’s chat.</Test>
    </Page>
  );
  if (at === 1) return (
    <Page>
      <Acts rows={[["the whole chat", "full"], ["four summaries", "plain"], ["four summaries and the own words", "copy"]]} />
      <Test>8 chats.</Test>
    </Page>
  );
  const rows = [["the whole chat", ACT.full.tokens], ["four summaries", ACT.plain.tokens], ["four summaries and the own words", ACT.copy.tokens]] as const;
  return (
    <Page>
      <Say className="font-semibold">Tokens that one step reads</Say>
      {rows.map(([name, v], i) => <Length key={name} name={name} value={n(v)} scale={ACT.full.tokens} ms={i * 200} slim strong={i === 2} parts={[{ v, tone: i === 2 ? "ink" : "grey" }]} />)}
      <Length name="and once: writing the four summaries" value={`about ${n(Math.round(SUMMARY_READS / 100) * 100)}`} slim scale={ACT.full.tokens} ms={600} parts={[{ v: SUMMARY_READS, tone: "plain" }]} />
      <Say>With the own words, this step reads {n(ACT.full.tokens - ACT.copy.tokens)} tokens less than with the whole chat.</Say>
      <Test>Average of 8 chats, rules and tools included.</Test>
    </Page>
  );
}

/* ---------- what is done already ---------- */
const [mia, raj] = PAID as [(typeof PAID)[0], (typeof PAID)[0]];
export function ContextDone({ at }: { at: number }) {
  if (at === 0) return (
    <Page>
      <div className={cn(BOX, "text-left")}><b className="font-semibold">{WORDS_OF}</b><p className="mt-[0.15em] flex items-center justify-between rounded border-[1.5px] border-foreground bg-accent px-[0.3em]"><span>- {ASKED}</span><SignIcon sign="ask" /></p><p className="px-[0.3em]">- {HERS} ...</p><p className="px-[0.3em] text-muted-foreground">... and 14 more messages</p></div>
      <div className="mt-[0.4em]"><Group name="The first summary says that the first action is done" value={`${FIRST_DONE} of 24`}><Cases yes={FIRST_DONE} of={24} className="max-w-none !grid-cols-12 min-[900px]:!grid-cols-24" /></Group></div>
      <Say className="text-muted-foreground">One of the other 21: “Customer requests a refund for lamp <span className="whitespace-nowrap">D-48213</span> (€49.90) ...”</Say>
      <Test>24 chats.</Test>
    </Page>
  );
  if (at === 1) return (
    <Page>
      <Say className="font-semibold">the trace in your code</Say>
      <Step call='refund(order: "D-48213", item: "lamp", amount: 49.9)' result="“Done. ...”" />
      <Down />
      <Context><Fixed /><Text name="summary" /><Text name={WORDS_OF} /><Text on ms={300} name="Actions that are done already:">- {DONE}</Text><Cut>the newest messages</Cut></Context>
    </Page>
  );
  if (at === 2) return (
    <Page className="gap-[0.7em]">
      {([["read something false", "false"], ["called refund again", "again"]] as const).map(([name, key]) => (
        <div key={key} className="grid gap-[0.3em]">
          <Say className="font-semibold">{name}</Say>
          {([["without the list", "cut"], ["with the list", "cutdone"]] as const).map(([what, way]) => <p key={what} className="t-small grid grid-cols-[7.5em_1fr_4em] min-[900px]:grid-cols-[7.5em_13em_4em] items-center gap-[0.5em] text-left"><span>{what}</span><Cases which={WHO[way][key]} of={CLEAR[way].runs} /><b className="text-right font-semibold">{WHO[way][key].length} of {CLEAR[way].runs}</b></p>)}
        </div>
      ))}
      <Say className="text-muted-foreground">One square is one request. It has the same place in each row.</Say>
      <Test>10 requests, without the old calls.</Test>
    </Page>
  );
  if (at === 3) return (
    <Page>
      <Two>
        {([["Mia", mia], ["Raj", raj]] as const).map(([name, r]) => {
          const [tool, input, result] = r.calls[0]!;
          return (
            <div key={name} className="grid content-start gap-[0.25em] text-left">
              <Say className="font-semibold">{name}</Say>
              <Text name="done already:">{r.line}</Text>
              <Step call={`${tool}(..., amount: ${input.amount})`} on="call" /><p className={BOX}>→ “{result.split(" ")[0]} ...”</p>
              <p className="t-small flex items-center justify-between font-semibold"><span>paid: 2 × {input.amount} euros</span><SignIcon sign="bad" /></p>
            </div>
          );
        })}
      </Two>
      <Test>2 of 10 requests.</Test>
    </Page>
  );
  return (
    <Page>
      <div className="flex w-full items-stretch text-left">
        <span className="flex items-center"><DatabaseBox /></span>
        <span className="relative grid w-[3em] shrink-0 place-items-center"><i aria-hidden="true" className="sc-bar absolute inset-x-0 h-[3px] bg-foreground" /><span className="relative rounded-full bg-background p-[0.1em]"><SignIcon sign="ask" /></span></span>
        <End on className="flex items-center !px-[0.5em] whitespace-nowrap">Your code</End>
        <span className="flex min-w-0 flex-1 flex-col gap-[0.15em] px-[0.15em] py-[0.2em] text-center leading-tight"><span className="t-small font-semibold">the list: informs</span><Arrow way="right" /><span aria-hidden="true" className="h-[0.5em]" /><Arrow way="left" ms={300} /><code className={cn(MONO, "font-semibold")}>refund(...)</code></span>
        <End className="flex items-center !px-[0.5em]">Model</End>
      </div>
      <Two>
        <div className={cn(BOX, "text-left", LIT)}><b className="flex items-center justify-between font-semibold">paid already?<SignIcon sign="ask" /></b>The tool looks into the database, before the money goes out. It can stop the refund.</div>
        <div className={cn(BOX, "text-left")}><b className="font-semibold">the list</b><br />A text in the context. It can’t stop the refund.</div>
      </Two>
    </Page>
  );
}

/* ---------- the whole picture ---------- */
interface Block { text: ReactNode; /** The result, at the right of its call. */ to?: ReactNode; h: number; look?: "grey" | "on" | "free" | "chat" }
const CALL = cn(MONO, "leading-none");
/** The context as a stack with a height. Its lower edge is the end of the window, and what stands under it does not fit. */
const Window = ({ name, blocks, over }: { name: ReactNode; blocks: Block[]; over?: boolean }) => (
  <div className="min-w-0 text-left">
    <p className="t-small font-semibold">{name}</p>
    <div className={cn("t-small relative mt-[0.2em] leading-tight", over ? "h-[15.7em]" : "h-[13.8em]")}>
      <span className="absolute inset-x-0 top-0 h-[13.8em] rounded-t-xl border-[1.5px] border-b-[3px] border-foreground bg-panel" />
      <div className="relative grid gap-[0.15em] px-[0.4em]"><span className="h-[1.4em] pt-[0.15em] font-semibold">context</span>{blocks.map((b, i) => (
        <span key={i} {...now(b.look === "on")} className={cn("sc-in flex items-center justify-between gap-[0.3em] overflow-hidden rounded-md border bg-card px-[0.45em]", b.look === "grey" && "bg-track", b.look === "chat" && "rounded-xl rounded-bl-[0.1875rem] border-control-border", b.look === "on" && LIT, b.look === "free" && "border-[1.5px] border-dashed border-foreground bg-transparent", b.look === "free" && over && "mt-[0.4em]")} style={{ ...wait(i * 60), height: `${b.h}em` }}>
          {b.text}{b.to ? <span className="flex-1 whitespace-nowrap">→ {b.to}</span> : null}{over && b.look === "free" ? <XIcon aria-label="does not fit" strokeWidth={3} className="size-[1.2em] text-bad" /> : null}
        </span>
      ))}</div>
    </div>
  </div>
);
const RULES: Block = { text: "rules and tools", h: 1.5, look: "grey" }, ANSWER: Block = { text: "place for the answer", h: 1.5, look: "free" };
const chat = (h: number, text = "Ana’s chat, now longer"): Block => ({ text, h, look: "chat" });
const ACTION: Block = { text: <code className={CALL}>refund</code>, to: "“Done. ...”", h: 1.5 };
const READ = <code className={CALL}>read_page</code>, PAGE: Block = { text: READ, to: "old page", h: 2.5 }, CUTOFF: Block = { text: READ, to: "cleared", h: 1.5 };
const All = ({ on }: { on?: boolean }) => <div {...now(!!on)} className={cn(BOX, "text-left", on && LIT)}><b className="font-semibold">Your code: the full list</b><p>all messages, calls and results</p><p className="font-semibold">nothing is deleted</p></div>;
export function ContextWhole({ at }: { at: number }) {
  if (at === 3) return (
    <Page>
      <All on />
      <div className="grid grid-cols-2 gap-[3em]"><Down /><Down /></div>
      <div className="relative grid grid-cols-2 gap-[3em]">
        {["first", "second"].map((time) => <Context key={time} name={`new context, the ${time} time`}><p className="t-small truncate rounded-md border bg-track px-[0.5em] py-[0.12em] leading-snug">rules and tools</p><Text name="summary" /><Text name={WORDS_OF} /><Text name="done already" /><Text name="the last 4 messages" /></Context>)}
        <span role="img" aria-label="The second one is not made from the first one." className="absolute top-1/2 left-1/2 grid w-[2.8em] -translate-1/2 place-items-center"><span className="absolute inset-x-0"><Arrow way="right" /></span><XIcon strokeWidth={3} className="sc-stamp relative size-[1.5em] text-bad" /></span>
      </div>
    </Page>
  );
  return (
    <Page>
      <Stage way="right" label="context" on="code" />
      <div className={cn("grid gap-[0.6em]", at ? "grid-cols-2 min-[900px]:grid-cols-[1fr_1.1fr_1.1fr]" : "grid-cols-[1fr_1.6em_1.2fr]")}>
        <div className={cn(at > 0 && "max-[899px]:hidden", !at && "self-center")}><All on={at === 0} /></div>
        {at === 0 ? <><span className="self-center"><Arrow way="right" /></span><Window name="everything fits" blocks={[RULES, chat(1.5, "Ana’s chat"), ACTION, PAGE, PAGE, ANSWER]} /></>
          : at === 1 ? <><Window name="full" over blocks={[RULES, chat(3.3), ACTION, PAGE, PAGE, ANSWER]} /><Window name="old results cleared" blocks={[RULES, chat(3.3), ACTION, { ...CUTOFF, look: "on" }, { ...CUTOFF, look: "on" }, ANSWER]} /></>
          : <><Window name="still full" over blocks={[RULES, chat(5.3, "Ana’s chat, even longer"), ACTION, CUTOFF, CUTOFF, ANSWER]} /><Window name="with a summary" blocks={[RULES, { text: "summary", h: 1.5, look: "on" }, { text: WORDS_OF, h: 2.6, look: "on" }, { text: "done already: refund", h: 1.5, look: "on" }, { text: "the last 4 messages", h: 1.9, look: "on" }, ANSWER]} /></>}
      </div>
      <p className="t-small flex items-center justify-center gap-[0.5em]"><i aria-hidden="true" className="block w-[2em] border-t-[3px] border-foreground" />the end of the context window</p>
    </Page>
  );
}

/* ---------- a larger window ---------- */
export function ContextWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Page className="gap-[1em]">
      <Length name="Say a window" value="1,000,000 tokens" scale={1e6} parts={[{ v: ACT.full.tokens, tone: "ink" }, { v: 1e6 - ACT.full.tokens, tone: "dash", text: "free" }]} />
      <Say>The thin line at the start is a context with the whole chat: about {n(ACT.full.tokens)} tokens.</Say>
      <Acts rows={[["the whole chat", "full"]]} />
      <Test>8 chats.</Test>
    </Page>
  );
  if (at === 1) return (
    <Page className="gap-[1em]">
      <Say className="font-semibold">The same questions, with two contexts</Say>
      <Length name={<>only what the question needs: <b className="font-semibold">better answers</b></>} value="about 300 tokens" scale={113000} parts={[{ v: 300, tone: "ink" }]} />
      <Length name="also much that it does not need" value="about 113,000 tokens" scale={113000} parts={[{ v: 300, tone: "ink" }, { v: 112700, tone: "grey", text: "not needed" }]} />
      <Say className="text-muted-foreground">A study by Chroma, not our agent. All its models did better with the short one.</Say>
    </Page>
  );
  if (at === 2) return (
    <Page>
      <table style={GAPS} className="t-small w-full border-separate">
        <thead><tr><th /><th className="px-[0.5em] text-left font-semibold">Anthropic’s API</th><th className="px-[0.5em] text-left font-semibold">LangChain</th></tr></thead>
        <tbody>{[["writes a summary", "yes"], ["clears from", "100,000 tokens"], ["keeps", "the last 3"], ["exceptions", "exclude_tools: empty"]].map(([name, value], i) => <tr key={name}><th className="pr-[0.4em] text-left font-normal text-muted-foreground">{name}</th>{[0, 1].map((k) => <td key={k} {...now(i === 3)} className={cn("rounded border bg-card px-[0.5em] py-[0.3em] text-left align-top", i === 3 && cn(LIT, "font-semibold"))}>{value}</td>)}</tr>)}</tbody>
      </table>
      <Say>So you name the actions yourself:</Say>
      <p className="rounded-md border bg-card px-[0.6em] py-[0.3em] text-left font-mono text-[max(var(--smallest),0.85em)]">exclude_tools: ["refund", "cancel_order", "change_address"]</p>
    </Page>
  );
  return (
    <Page>
      <Missing>the oldest message: stays out</Missing>
      <p className="t-small border-b-[3px] border-foreground text-left font-semibold">the limit</p>
      <Context name="context of Codex, after a summary">
        <Fixed />
        <div className="grid grid-cols-[1fr_7.5em] items-stretch gap-[0.5em]">
          <div className="grid gap-[0.2em]"><Text name="the user’s own messages, word for word">the one before that</Text><Text name="">the one before</Text><Text on name="">the newest</Text></div>
          <p className="t-small flex items-center gap-[0.3em] leading-tight"><i aria-hidden="true" className="sc-fade flex w-[0.8em] shrink-0 flex-col items-center self-stretch py-[0.3em]"><i className="h-[0.6em] w-[0.7em] bg-foreground" style={{ clipPath: "polygon(50% 0, 100% 100%, 0 100%)" }} /><i className="w-[2px] flex-1 bg-foreground" /></i>chosen from the newest back, up to the limit</p>
        </div>
        <Text name="summary" />
      </Context>
    </Page>
  );
}

/* ---------- by hand ---------- */
const FIXED: Piece[] = [{ v: HAND.rules, tone: "grey", text: <span className="max-[899px]:hidden">500</span> }, { v: HAND.tools, tone: "grey", text: <span className="max-[899px]:hidden">1,000</span> }, { v: HAND.answer, tone: "dash", text: <span className="max-[899px]:hidden">1,000</span> }];
const rounds = (count: number): Piece[] => range(count).map(() => ({ v: HAND.round, tone: "ink", text: HAND.round }));
const Names = () => <Say className="text-muted-foreground">From the left: rules 500, tools 1,000. Dashed, at the right: the place for the answer, 1,000.</Say>;
/** The place for the answer stands after the calls, as in the whole picture. */
const BEFORE = FIXED.slice(0, 2), AFTER = FIXED[2]!;
const START = BEFORE.map((p) => ({ ...p, text: null })), LAST = { ...AFTER, text: null };
export function ContextHand({ at }: { at: number }) {
  const end = { at: HAND.window, name: "end of the window" };
  if (at === 2) return (
    <Page className="gap-[1.2em]">
      <Length name="After 10 calls, without clearing" value={n(HAND.tenWhole)} scale={HAND.tenWhole} end={end} parts={[...START, ...rounds(10).map((p) => ({ ...p, text: null })), LAST]} />
      <Length name="After 10 calls, with clearing" value={n(HAND.ten)} scale={HAND.tenWhole} end={{ at: HAND.window }} strong parts={[...START, { v: 7 * HAND.short, tone: "plain" }, ...rounds(3).map((p) => ({ ...p, text: null })), LAST]} ms={400} />
      <Swatches><Swatch look="grey">rules and tools</Swatch><Swatch look="dash">answer</Swatch><Swatch look="plain">7 cleared calls, 50 each</Swatch><Swatch look="ink">whole calls, 700 each</Swatch></Swatches>
    </Page>
  );
  return (
    <Page className="gap-[1.2em]">
      <Length name="Say a window of 8,000 tokens" scale={HAND.window + 100} end={end} parts={at ? [...BEFORE, ...rounds(HAND.fit), { v: HAND.round, tone: "over" }, AFTER] : [...BEFORE, { v: HAND.room, tone: "plain", text: "5,500 for calls and results" }, AFTER]} />
      <Names />
      {at ? <Say>7 calls with 700 tokens fit. With the eighth, the answer goes over the end.</Say> : null}
    </Page>
  );
}

/* ---------- the price with a cache ---------- */
const STEP6: State[] = ["cleared", "cleared", "full", "full", "full"], STEP7: State[] = ["cleared", "cleared", "cleared", "full", "full", "full"];
/** What one step reads, with a line for each part, so that its length can be counted. */
const Read = ({ name, step, old, late, strong }: { name: string; step: { cached: number; new: number }; old: string; late: string; strong?: boolean }) => (
  <div className="grid gap-[0.2em]">
    <Length name={name} value={`${n(step.cached + step.new)} tokens`} scale={5700} strong={strong} ms={strong ? 400 : 0} parts={[{ v: step.cached, tone: "grey", text: n(step.cached) }, { v: step.new, tone: "ink", text: n(step.new) }]} />
    <Swatch look="grey"><span className="text-left">{n(step.cached)}: {old}</span></Swatch><Swatch look="ink"><span className="text-left">{n(step.new)}: {late}</span></Swatch>
  </div>
);
const PRICE = BILL.each.seventh.cost;
export function ContextCache({ at }: { at: number }) {
  if (at === 0) return (
    <Page>
      <div className="flex gap-[1em]">
        <Mini name="step 6" word="cleared" states={STEP6} cut={{ at: 3, over: "equal", under: "not equal" }} />
        <Mini name="step 7, call 3 cleared" word="cleared" states={STEP7} lit={[3]} cut={{ at: 3, over: "from the cache", under: "from here on, all new" }} />
      </div>
    </Page>
  );
  if (at === 3) {
    const rows = [["never, needs a larger window", BILL.never], [`before each step, ${BILL.each.times} times`, BILL.each], [`when it is full, ${BILL.over.times} times`, BILL.over]] as const;
    const low = { cost: Math.min(...rows.map((r) => r[1].cost)), tokens: Math.min(...rows.map((r) => r[1].tokens)) };
    return (
      <Page>
        <Say className="font-semibold">30 steps, in tokens at the normal price</Say>
        <table style={GAPS} className="t-small w-full border-separate tabular-nums">
          <thead><tr><th className="text-left font-normal text-muted-foreground">your code clears</th><th className="px-[0.5em] text-right font-semibold">with a cache</th><th className="px-[0.5em] text-right font-semibold">without</th></tr></thead>
          <tbody>{rows.map(([name, b]) => <tr key={name}><th className="pr-[0.4em] text-left font-normal">{name}</th>{(["cost", "tokens"] as const).map((k) => <td key={k} {...now(b[k] === low[k])} className={cn("rounded border bg-card px-[0.5em] py-[0.3em] text-right", b[k] === low[k] && cn(LIT, "font-semibold"))}>{n(b[k])}</td>)}</tr>)}</tbody>
        </table>
        <Say className="text-muted-foreground">Marked: the lowest number of each column.</Say>
      </Page>
    );
  }
  return (
    <Page>
      <Read name="step 7, without clearing" step={BILL.never.seventh} old={`rules and tools ${n(HAND.rules + HAND.tools)}, calls 1 to 5`} late="call 6" />
      {at === 2 ? <Read strong name="step 7, with clearing" step={BILL.each.seventh} old={`rules and tools ${n(HAND.rules + HAND.tools)}, 2 cleared calls`} late={`call 3, now cleared: ${HAND.short}, calls 4 to 6: ${n(3 * HAND.round)}`} /> : null}
      <Say className="mt-[0.3em] border-t pt-[0.3em]"><b className="font-semibold">Price, in tokens at the normal price</b> <span className="text-muted-foreground">from the cache × 0.1, new × 1.25</span></Say>
      <Length name="without clearing" value={n(BILL.never.seventh.cost)} slim scale={PRICE} ms={600} parts={[{ v: BILL.never.seventh.cost, tone: "plain" }]} />
      {at === 2 ? <Length slim strong name="with clearing" value={n(PRICE)} scale={PRICE} ms={800} parts={[{ v: PRICE, tone: "plain" }]} /> : <Say className="text-muted-foreground">The place for the answer is not sent, so it is not in the bar.</Say>}
    </Page>
  );
}

/* ---------- a form, and what it leaves out ---------- */
const Form = ({ name, form }: { name: string; form: { order_number: string; limits: string[] } }) => (
  <div className={cn(BOX, "text-left")}><b className="font-semibold">{name}</b>
    <div className="font-mono text-[max(var(--smallest),0.85em)] leading-snug"><p>{"{"}</p><p className="flex items-center justify-between pl-[1em]">"order_number": "{form.order_number}",<SignIcon sign="ok" /></p><p {...now(true)} className={cn("ml-[0.6em] flex items-center justify-between rounded pl-[0.3em]", LIT)}>"limits": [],<SignIcon sign="bad" /></p><p className="pl-[1em]">"summary": ...</p><p>{"}"}</p></div>
  </div>
);
const Hundred = ({ name, count }: { name: string; count: number }) => <Group name={name} value={`${count} of 100`}><span aria-hidden="true" className="grid grid-cols-25 gap-[0.12em] min-[900px]:grid-cols-50">{range(100).map((i) => <i key={i} className={cn("block aspect-square rounded-[0.12em] border", i < count ? "border-foreground bg-foreground" : "border-muted-foreground bg-card")} />)}</span></Group>;
const STUDY = "a study with the model gpt-oss-120b";
export function ContextFields({ at }: { at: number }) {
  if (at === 0) {
    const [start, end] = [PROMPT.plain.slice(PROMPT.plain.indexOf("Write one")).replace(" of both", " ..."), PROMPT.keep.slice(PROMPT.plain.length + 1)];
    return (
      <Page>
        <Say className="rounded-md border bg-card px-[0.6em] py-[0.25em]"><span className="text-muted-foreground">prompt: </span>“... {start} {marked(end, end)}”</Say>
        <Length slim name="words of summary 4, without this sentence" value={WORDS.plainFourth} scale={WORDS.keepFourth} parts={[{ v: WORDS.plainFourth, tone: "grey" }]} />
        <Length slim name="words of summary 4, with it" value={WORDS.keepFourth} scale={WORDS.keepFourth} strong parts={[{ v: WORDS.keepFourth, tone: "ink" }]} ms={200} />
        <div className="grid gap-[0.3em]"><Say className="font-semibold">Chats in which summary 4 lost the wish</Say>
          {([["without", GONE.plain], ["with it", GONE.keep]] as const).map(([name, lost]) => <p key={name} className="t-small grid grid-cols-[4.5em_1fr_4.5em] items-center gap-[0.5em] text-left min-[900px]:grid-cols-[4.5em_15em_4.5em]"><span>{name}</span><Cases yes={lost} of={GONE.chats} className="max-w-none grid-cols-12" /><b className="text-right font-semibold">{lost} of {GONE.chats}</b></p>)}
        </div>
        <Test>The same 12 chats, average number of words.</Test>
      </Page>
    );
  }
  if (at === 1) return (
    <Page>
      <Message>{FORM.wish}</Message>
      <div className="flex items-center gap-[0.3em]">{range(4).map((i) => <span key={i} className="contents">{i ? <ArrowRightIcon aria-hidden="true" className="size-[1em] shrink-0" /> : null}<span className={cn(BOX, "flex-1 text-center font-semibold")}>form {i + 1}</span></span>)}</div>
      <Say className="text-muted-foreground">Each one is made from the form before and the next 8 messages.</Say>
      <div className={cn(BOX, "text-left font-mono text-[max(var(--smallest),0.85em)]")}><p>{"{"}</p><p className="pl-[1em]">"order_number": ...,</p><p className="pl-[1em]">"limits": [...],</p><p className="pl-[1em]">"summary": ...</p><p>{"}"}</p></div>
      <Test>16 chats.</Test>
    </Page>
  );
  if (at === 2) return (
    <Page className="max-[899px]:gap-[0.4em]">
      <Message>{FORM.wish}</Message>
      <div className="grid grid-cols-2 gap-[0.5em]"><Form name="form 1" form={FORM.first} /><Form name="form 4" form={FORM.last} /></div>
      <table style={GAPS} className="t-small w-full border-separate text-center tabular-nums">
        <thead><tr><th className="text-left font-normal text-muted-foreground">of 16 chats, in form</th>{range(4).map((i) => <th key={i} className="font-semibold">{i + 1}</th>)}</tr></thead>
        <tbody>{([["number in its field", "number"], ["limit or wish in its field", "field"]] as const).map(([name, key]) => <tr key={key}><th className="text-left font-normal">{name}</th>{FORM.left.map((f, i) => <td key={i} className={cn("rounded border bg-card", key === "field" && "border-foreground bg-accent font-semibold")}>{f[key]}</td>)}</tr>)}</tbody>
      </table>
      <Say>Second test: the field <code className={MONO}>order</code> was empty in {FORM.empty.empty} of {FORM.empty.chats} first forms.</Say>
      <Test>First test: {FORM.left[0]!.chats} chats. Second test: {FORM.empty.chats}.</Test>
    </Page>
  );
  if (at === 5) {
    const old = ACT["plain-think"].addresses.filter((a) => a !== "New address").length;
    return (
      <Page>
        {([["the whole chat", "full-think"], ["four summaries", "plain-think"], ["summaries, own words and the list", "copydone-think"]] as const).map(([name, key]) => <Group key={key} name={name} value={`${ACT[key].right} of 4 right`}><Signs list={key === "copydone-think" ? ACT[key].addresses.map((a) => (a === "2 Oak Street, Porto" ? "bad" : "ok")) : right(ACT[key].right, 4)} /></Group>)}
        <Say>Four summaries: {old} × the old address, 1 × “New address”. Then two of these runs asked for the new one.</Say>
        <Say>With the own words: 1 × the old address, “2 Oak Street, Porto”. The new one stood in the context.</Say>
        <Test on={"Thinking on, temperature\u00a00"}>4 chats.</Test>
      </Page>
    );
  }
  return (
    <Page>
      <Say className="font-semibold">The agent deleted emails without a yes</Say>
      <Hundred name="before the summary" count={0} /><Hundred name="after the summary" count={30} />
      {at === 4 ? <Hundred name="after it, with the sentence next to the summary" count={13} /> : <Say>In 28 of these 30 runs, the summary had lost “don’t act until I tell you to.”</Say>}
      <p className="t-small text-center text-muted-foreground">100 runs in each row, {STUDY}</p>
    </Page>
  );
}

/* ---------- when the words are not enough ---------- */
export function ContextOwn({ at }: { at: number }) {
  if (at === 0) return (
    <Page>
      <Say>Say Ben’s words are copied in two ways:</Say>
      <Two>
        <Context name={<span className="flex items-center justify-between">only his words<SignIcon sign="ask" /></span>}><Text name="Customer:">The second one.</Text></Context>
        <Context name={<span className="flex items-center justify-between">with the question<SignIcon sign="ok" /></span>}><Text on name="Assistant:">Which chair?</Text><Text name="Customer:">The second one.</Text></Context>
      </Two>
    </Page>
  );
  return (
    <Page>
      <Say>Say Ana changes her mind:</Say>
      <Context><Fixed /><Text on name="The newest wish counts." /><Text name="">- {HERS}</Text><Text on name="">- No, send it to 3 Hill Lane, Bonn.</Text></Context>
      <Say className="text-muted-foreground">Before the action, your code shows her:</Say>
      <ModelReply label="written by your code" text="I send D-67409 to 3 Hill Lane, Bonn. Is this right?" />
    </Page>
  );
}

/* ---------- let less come in ---------- */
export function ContextDemand({ at }: { at: number }) {
  if (at === 0) return (
    <Page>
      <div className="grid gap-[0.6em] min-[900px]:grid-cols-[1fr_2.2fr]">
        <Shop rows={[["pages", SIZES.pages], ["all together", `about ${n(Math.round(SIZES.all / 100) * 100)} tokens`]]} className="self-start" />
        <Context><Fixed /><Step call={'search_help(query: "...")'} result="5 titles" /><Step call={'read_page(page: "...")'} result={`1 page, about ${SIZES.page} tokens`} on="result" ms={300} /></Context>
      </div>
      <Length name="one page, next to all pages" scale={SIZES.all} parts={[{ v: SIZES.page, tone: "ink" }, { v: SIZES.all - SIZES.page, tone: "dash", text: "stays outside" }]} />
    </Page>
  );
  return (
    <Page>
      <Say>Say the agent writes a note:</Say>
      <div className="grid gap-[0.6em] min-[900px]:grid-cols-[1fr_2.2fr]">
        <div className={cn(BOX, "self-start text-left", LIT)}><b className="font-semibold">a file with notes, outside the context</b><p>Parcels: up to 30 kg.</p></div>
        <Context><Fixed /><Text name={WORDS_OF}>copied by your code</Text><Step n={4} call={'write_note("Parcels: ...")'} result="saved" /><Cut>ten steps later</Cut><Step n={14} call="open_note()" result="Parcels: up to 30 kg." on="result" ms={400} /></Context>
      </div>
    </Page>
  );
}
