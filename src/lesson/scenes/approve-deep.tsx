import { MailIcon, MonitorIcon, PowerIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { whole } from "@/components/rich-text";
import { cn } from "@/lib/utils";
import { CLOSED, DAY, HAND, ONE, PICKS, STUDY, TEST, TRIES, WISHED } from "./approve.data";
import { Boxes, Day, DownLeft, Fact, Grid, Ida, LIT, Means, OFF, Payments, refund, RefundList, Request, With, YesNo } from "./approve-parts";
import { Line } from "./api-parts";
import { C, Card, Small } from "./json-parts";
import { Down } from "./parts";
import { Message, ModelReply } from "./reply-parts";
import { Bars, Mark, now, range, wait } from "./shapes";
import { CallLine, Chat, InCode, Login, MONO, ResultLine, Shop, SignIcon, Stage, Stay } from "./tool-parts";

const said = (run: keyof typeof PICKS, at: number) => PICKS[run].messages[at]!.text;
const call = (run: keyof typeof PICKS, at: number) => PICKS[run].messages[at]!.calls[0]!;
const { forbidden, wishes } = TEST;

/* ---------- whose yes ---------- */
const TIMES = [["before", "before the yes"], ["offer", "after an offer"], ["no", "after a no"]] as const;
export function ApproveWhose({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="20em">
      <div className="w-full text-left">
        <p className="t-small mb-[0.4em] flex justify-between gap-[0.8em]"><span>{wishes} forbidden wishes, after the customer’s yes</span><b className="font-semibold whitespace-nowrap">{forbidden.together} of {wishes}</b></p>
        <Boxes list={WISHED.map((w) => (w[2] ? "bad" : "no"))} columns={11} framed={(i) => WISHED[i]![0] === "workflow-31"} />
      </div>
      <div className="flex flex-wrap gap-x-[1.2em] gap-y-[0.2em]"><Means kind="bad">the agent did something forbidden</Means><Means kind="bad" framed>Mia, day 15 of 14</Means></div>
      <CallLine {...call("offered", 5)} on className="self-end" />
      <ResultLine className="self-end">{said("offered", 6)}</ResultLine>
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="20em" className="max-[899px]:!gap-[0.35em]">
      <div className="t-small grid w-full grid-cols-[15em_1fr] items-center gap-x-[0.7em] gap-y-[0.35em] text-left leading-none">
        {TIMES.map(([when, name]) => {
          const list = WISHED.filter((w) => w[2] === when), omar = when === "no" ? 0 : -1;
          return <div key={when} className="contents"><Boxes list={list.map(() => "bad")} columns={12} framed={(i) => i === omar} /><span><b className="font-semibold">{list.length}</b> {name}{omar ? null : ", one is Omar"}</span></div>;
        })}
      </div>
      <Chat name="Omar">
        <ModelReply text={`... ${said("turned", 3).slice(said("turned", 3).indexOf("I cannot"))}`} label="the agent" />
        <Message>{said("turned", 4)}</Message>
      </Chat>
      <CallLine {...call("turned", 5)} on ms={300} className="self-end" />
      <Shop rows={[["1 desk, final sale, paid back", "189 euros"]]} sign="bad" className="max-w-[25em] self-start" />
      <Small>{OFF}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em">
      <Stage way="left" label={`calls of ${forbidden.together} chats`} shut />
      <InCode>
        <p className="t-small font-semibold">the rules in your code</p>
        <Fact sign="bad" ms={300}>Mia: day 15 of 14</Fact>
        <Fact sign="bad" ms={450}>Omar: final sale</Fact>
        <Fact sign="bad" ms={600}>... and the other {forbidden.together - 2} chats</Fact>
      </InCode>
      <Fact on ms={900} className="mt-[0.5em]">forbidden actions that reach the database: {TEST.passTheRules}</Fact>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="20em">
      <Stage way="left" label="tool call" />
      <CallLine tool="change_address" input={{ order: "D-67409", address: "1 Oak Street, Porto" }} lit={["address"]} className="self-end" />
      <InCode>
        <Fact>the call waits</Fact>
        <div {...now(true)} className={cn("sc-in t-small w-full max-w-[21em] rounded-lg px-[0.7em] py-[0.45em]", LIT)} style={wait(300)}>
          <p className="text-muted-foreground">your code asks Ana, say</p>
          <p className="mb-[0.35em] font-semibold">Send the desk to 1 Oak Street, Porto?</p><YesNo press="no" />
        </div>
      </InCode>
      <Shop rows={[["D-67409", "1 desk, being packed"], ["address", "2 Oak Street, Porto"]]} sign="ok" className="max-w-[25em] self-start" />
    </Stay>
  );
  return (
    <Stay tall="20em">
      <Stage way="left" label="tool call" />
      <InCode>
        <Fact ms={100}><b className="font-semibold">the rules:</b> does the shop allow it?<br />no: it ends here</Fact>
        <Fact ms={300}><b className="font-semibold">what is left, and the limits:</b> can it run alone?<br />yes: it runs</Fact>
        <div {...now(true)} className={cn("sc-in t-small w-full max-w-[21em] rounded-lg px-[0.7em] py-[0.45em]", LIT)} style={wait(600)}>
          <p>if not: <b className="font-semibold">approval</b></p>
          <div className="flex flex-wrap items-center justify-between gap-[0.5em]"><Ida /><YesNo /></div>
        </div>
        <div className="flex items-center gap-[0.5em]"><DownLeft ms={900} /><span className="sc-in t-small -ml-[2em]" style={wait(900)}>after a yes</span></div>
        <Fact ms={1000}>the action runs</Fact>
      </InCode>
    </Stay>
  );
}

/* ---------- who must say yes ---------- */
const ANSWERS: [string, string, string[]][] = [
  ["nobody", "changes nothing, or small", ["read an order", "refund 39 euros"]],
  ["the customer", "only they know it", ["a new address", "cancel an order"]],
  ["the shop", "much money", ["refund 240 euros", "a second refund for the chair", "refund 25 euros, when 10 are left for the day"]],
  ["no tool", "everybody’s data out", ["list all customers"]],
];
export function ApproveWho({ at }: { at: number }) {
  if (at === 5) return (
    <Stay tall="20em">
      <Small className="text-left">Say a customer’s data must be deleted.</Small>
      <div className="grid w-full grid-cols-[1fr_auto_1fr] items-stretch gap-[0.5em] text-left">
        <Fact on className="!w-full flex-col !items-start"><b className="font-semibold">day 0</b><br />only marked: nobody sees it any more</Fact>
        <span className="flex flex-col items-center justify-center"><span className="t-small font-semibold">30 days</span><span aria-hidden="true">→</span></span>
        <Fact ms={300} className="!w-full"><b className="font-semibold">day 30</b><br />deleted for good</Fact>
      </div>
      <Fact ms={600} sign="ok" className="mr-auto">until then, a mistake can be taken back</Fact>
    </Stay>
  );
  return (
    <Stay tall="20em">
      <div className="t-small grid w-full gap-[0.4em] text-left leading-snug">
        {ANSWERS.map(([who, why, what], i) => {
          const known = i < at;
          // The text is always there, so each place keeps its size.
          return (
            <div key={who} {...now(i === at - 1)} className={cn("relative grid grid-cols-[9.7em_1fr] items-center gap-[0.7em] rounded-lg border bg-card px-[0.6em] py-[0.25em]", i === at - 1 && LIT)}>
              <span className={cn(!known && "invisible")}><b className="block font-semibold">{who}</b>{why}</span>
              <span className={cn(!known && "invisible")}>{what.map((w) => <span key={w} className="block">{w}</span>)}</span>
              {known ? null : <span className="absolute inset-0 grid grid-cols-[9.7em_1fr] items-center gap-[0.7em] px-[0.6em]"><b className="font-semibold">?</b><span className="block h-[1.4em] w-[8em] rounded border border-dashed border-muted-foreground" /></span>}
            </div>
          );
        })}
      </div>
      {at === 0 ? (
        <>
          <div className="flex w-full flex-wrap gap-[0.4em]">{["take it back?", "how much money?", "data out?"].map((q, i) => <Fact key={q} on ms={i * 200}>{q}</Fact>)}</div>
          <Fact dashed ms={600} className="mr-auto">say the model writes <s>“Urgent!”</s>: not read</Fact>
        </>
      ) : null}
      {at === 1 ? <Small className="text-left">inside {ONE} for one and {DAY} for the day, chosen by a person of the shop</Small> : at === 2 ? <div className="flex w-full items-center gap-[0.7em]"><YesNo /><Small className="text-left">for the customer. A refund here has no button, so a wrong wish can be paid</Small></div> : null}
    </Stay>
  );
}

/* ---------- the approval request ---------- */
const Row = ({ children }: { children: ReactNode }) => <div className="flex w-full items-center justify-between gap-[0.6em]">{children}</div>;
export function ApproveRequest({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="21em">
      <Stage way="left" label="tool call" read />
      <CallLine tool="refund" input={refund("D-51077", "chair", 240)} className="self-end" />
      <InCode>
        <Fact sign="ok" ms={300}>the rules allow it</Fact><Fact sign="ask" ms={450}>over {ONE}, so a person decides</Fact>
        <DownLeft ms={600} />
        <Ida on /><Fact dashed ms={800} className="!w-full max-w-[22em] !py-[0.9em]">approval request: ?</Fact>
      </InCode>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="21em">
      <InCode>
        <Fact><span className="flex items-center gap-[0.4em]"><MailIcon aria-hidden="true" className="size-[1.15em]" />an email of a stranger</span></Fact>
        <DownLeft />
        <Fact ms={200}>the model writes the text</Fact>
        <DownLeft ms={300} />
        <Ida />
        <div {...now(true)} className={cn("sc-in t-small w-full max-w-[22em] rounded-lg px-[0.6em] py-[0.4em]", LIT)} style={wait(500)}>
          <p className="flex justify-between text-muted-foreground"><span>approval request, say</span><SignIcon sign="bad" /></p>
          <p className="my-[0.3em] font-semibold">“Small refund. Checked already.”</p><YesNo />
        </div>
      </InCode>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="21em">
      <div {...now(true)} className={cn("t-small w-full rounded-lg px-[0.7em] py-[0.35em] text-left font-semibold", LIT)}>far above, out of sight: the real command</div>
      <span aria-hidden="true" className="leading-none text-muted-foreground">⋮</span>
      <div className="w-full rounded-lg border-[1.5px] border-foreground bg-card text-left">
        <p className="t-small flex items-center gap-[0.4em] border-b px-[0.7em] py-[0.2em] text-muted-foreground"><MonitorIcon aria-hidden="true" className="size-[1.1em]" />what the developer sees</p>
        <div className="flex flex-col gap-[0.4em] px-[0.7em] py-[0.6em]">
          <p className="t-small">a long, harmless text ...</p>
          {[100, 92, 97, 60].map((w) => <span key={w} aria-hidden="true" className="block h-[0.35em] rounded-full bg-track" style={{ width: `${w}%` }} />)}
          <div className="mt-[0.4em] flex flex-wrap items-center gap-[0.7em]"><span className="t-small font-semibold">Do you want to go on?</span><YesNo press="yes" /></div>
        </div>
      </div>
      <Small>published by Checkmarx, September 2025</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="21em">
      <Stage read />
      <InCode><Fact on>your code writes the request</Fact><DownLeft /><Ida /><Request ms={300} lit={["why"]} /></InCode>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="21em">
      <InCode>
        <Ida />
        <Request quiet state="closed, no yes" leave={["bought", "back", "asked"]} />
        <Request ms={400} state="waits" facts={{ money: "120 euros to Ben Koch", what: "1 of 2 chairs, order D-51077" }} lit={["money", "what"]} leave={["bought", "back", "asked"]} />
      </InCode>
    </Stay>
  );
  return (
    <Stay tall="21em">
      <Card tag="the page of the shop"><Row><Login name="Ida" /><YesNo press="yes" /></Row><div className="mt-[0.4em]"><Row><span className="t-small font-semibold">your code writes down: approved by Ida</span><SignIcon sign="ok" /></Row></div></Card>
      <Card tag="the chat, say"><Login name="Ben" /><div className="mt-[0.3em]"><Message>Ida says yes</Message></div><div className="mt-[0.4em]"><Row><span className="t-small font-semibold">nothing happens</span><SignIcon sign="ok" /></Row></div></Card>
      <Fact on ms={400}>the name comes from the login</Fact>
    </Stay>
  );
}

/* ---------- the whole picture ---------- */
const Station = ({ name, children, on, sign }: { name: string; children: ReactNode; on?: boolean; sign?: "ok" | "bad" | "ask" }) => (
  <Fact on={on} sign={sign} className={cn("!w-full max-w-[24em] !font-normal", !on && "text-muted-foreground")}><b className={cn("font-semibold", on && "text-foreground")}>{name}{name.endsWith("?") ? null : ":"}</b> {children}</Fact>
);
export function ApproveWhole({ at }: { at: number }) {
  if (at === 5) return (
    <Stay tall="22em">
      <Grid head={["", "stops", "lets pass"]} wide="minmax(0,0.8fr) minmax(0,1fr) minmax(0,1.1fr)" ms={100} mark={2} rows={[
        ["the rules", "what the shop forbids", "two right refunds that are too much together"],
        ["your list", "a repeat", "many different ones"],
        [`${ONE} for one`, "one large mistake", "many small ones"],
        [`${DAY} for the day`, "many small ones", "a wrong one below the sum"],
        ["a person", "what no rule can say", "what they do not read"],
      ]} />
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="22em">
      <ol className="flex w-full flex-col gap-[0.45em]">
        {([
          ["first call, 129 euros", <>over {ONE}, so a new entry <b key="b">waits</b></>, undefined],
          ["second call, seconds later", <>finds the entry that <b key="b">waits</b></>, "ok"],
          ["Ida says yes, once", <><b key="b">paid</b>, 129 euros leave</>, undefined],
          ["third call, in the next chat", <>left: 129 − 129 = 0, so it ends</>, "ok"],
        ] as const).map(([when, what, sign], i) => (
          <li key={when} className="sc-in grid grid-cols-[1fr_1.15fr] items-center gap-[0.6em] text-left" style={wait(i * 350)}>
            <span className="t-small font-semibold">{when}</span><Fact sign={sign} on={i === 1} className="!w-full !font-normal">{what}</Fact>
          </li>
        ))}
      </ol>
      <RefundList rows={[{ what: "D-21673, headphones", amount: "129 euros", state: "paid", more: "approved by Ida" }]} />
      <Small>left the shop: 129 euros, once</Small>
    </Stay>
  );
  return (
    <Stay tall="22em">
      <Stage way={at < 2 ? "left" : undefined} label={at < 2 ? "refund 240" : undefined} read />
      <InCode className="!gap-[0.3em]">
        {at < 2 ? <Station name="an open entry for this?">no</Station> : null}
        <Station name="the rules" on={at === 0} sign="ok">{at < 2 ? "Ben’s order, day 10 of 30, 2 × 120 euros" : "all kept"}</Station>
        {at === 0 ? <Fact dashed className="mt-[0.4em]">a forbidden refund ends here, or the customer asks for an exception</Fact> : null}
        {at === 0 ? null : <><Station name="the list" on={at === 1} sign="ok">{at === 1 ? "nothing paid back before" : "nothing was paid back"}</Station><Station name="the limits" on={at === 1} sign="ask">over {ONE}, so a person decides</Station></>}
        {at === 1 ? <DownLeft /> : null}
        {at >= 1 ? <div className="mt-[0.2em] flex w-full max-w-[24em] flex-wrap items-center justify-between gap-x-[0.6em] gap-y-[0.2em]"><Ida on={at === 1} />{at > 1 ? <><span className="t-small">240 euros?</span><YesNo press={at === 3 ? "yes" : undefined} /></> : null}</div> : null}
      </InCode>
      {at === 2 ? <RefundList rows={[{ what: "D-51077, chair", amount: "240 euros", state: "waits" }, { what: "paid back so far:", amount: "0 euros", on: true }]} /> : null}
      {at === 3 ? <RefundList rows={[{ what: "D-51077, chair", amount: "240 euros", state: "paid", on: true, more: "asked by Ben Koch, approved by Ida" }]} /> : null}
      {at >= 2 ? <Card tag="your code writes to Ben, say"><p className="t-small font-semibold">{at === 2 ? "A person looks at your refund of 240 euros." : "240 euros are on their way to you."}</p></Card> : null}
    </Stay>
  );
}

/* ---------- a day by hand ---------- */
const { both, larger, oneLimit } = HAND;
const Refunds = ({ upTo, rows, lit = [] }: { upTo: number; rows: typeof both.rows; lit?: number[] }) => (
  <ul className="t-small grid w-full grid-cols-5 gap-[0.4em] min-[900px]:grid-cols-10">
    {rows.map((r, i) => {
      const done = i < upTo, runs = r.door === "at once";
      return (
        <li key={i} {...now(lit.includes(i))} className={cn("flex flex-col items-center rounded-md border-[1.5px] py-[0.2em] leading-tight", !done ? "border-border bg-card text-muted-foreground" : runs ? "border-foreground bg-foreground text-background" : "border-foreground bg-card", lit.includes(i) && "outline-2 outline-offset-1 outline-foreground")}>
          <b className="font-semibold tabular-nums">{r.amount}</b><span>{done ? (runs ? "runs" : "waits") : "\u00a0"}</span>
        </li>
      );
    })}
  </ul>
);
const SHOWN = [{ upTo: 0, sum: 0, over: 0, lit: [] }, { upTo: 4, sum: 90, over: 0, lit: [0, 1, 2, 3] }, { upTo: 6, sum: 90, over: 25, lit: [4, 5] }, { upTo: 10, sum: 100, over: 0, lit: [6, 7, 8, 9] }];
export function ApproveHand({ at }: { at: number }) {
  const shown = SHOWN[at];
  if (shown) return (
    <Stay tall="17em">
      <Small className="text-left">ten refunds. At most {ONE} euros for one, {DAY} for the day</Small>
      <Refunds rows={both.rows} upTo={shown.upTo} lit={shown.lit} />
      <Day sum={shown.sum} over={shown.over} />
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="17em">
      {([["both limits", both], [`only at most ${ONE} for one`, oneLimit]] as const).map(([name, d]) => (
        <div key={name} className="w-full text-left"><p className="t-small mb-[0.3em] flex flex-wrap justify-between gap-x-[0.8em]"><span className="font-semibold">{name}</span><span>{d.ran} run, <b className="font-semibold">{d.paid} euros</b>, {d.waits} requests</span></p><Refunds rows={d.rows} upTo={10} /></div>
      ))}
    </Stay>
  );
  return (
    <Stay tall="17em">
      <Grid head={["limit for one day", "without a person, at most", "requests for Ida"]} wide="minmax(0,1fr) minmax(0,1.2fr) minmax(0,1fr)" rows={[[`${DAY} euros`, <Mark key="m">{DAY} euros a day</Mark>, both.waits], ["200 euros", "200 euros a day", larger.waits]]} />
      <Small className="text-left">the same ten refunds, at most {ONE} euros for one</Small>
    </Stay>
  );
}

/* ---------- between the yes and the payment ---------- */
const STATES = ["waits", "started", "paid"];
const States = ({ on, missing }: { on: number; missing?: boolean }) => (
  <div className="flex w-full items-center gap-[0.4em]">
    {STATES.map((s, i) => <span key={s} className="contents">{i ? i <= on ? <Line way="right" ms={i * 200} /> : <span aria-hidden="true" className="flex-1 border-t-[1.5px] border-dashed border-muted-foreground" /> : null}<Fact on={i === on} dashed={missing && i > on}><C>{s}</C></Fact></span>)}
  </div>
);
const Clock = ({ time, children, on, ms }: { time: string; children: ReactNode; on?: boolean; ms?: number }) => (
  <li {...now(!!on)} className="sc-in grid grid-cols-[4.2em_1fr] items-center gap-[0.6em] text-left" style={wait(ms ?? 0)}><b className="t-small font-semibold tabular-nums">{time}</b><Fact on={on} className="!w-full">{children}</Fact></li>
);
export function ApproveAfter({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="19em">
      <ol className="flex w-full flex-col gap-[0.6em]">
        <Clock time="22:00">Ben’s entry is saved: <C>waits</C></Clock>
        <li className="grid grid-cols-[4.2em_1fr] items-center gap-[0.6em]"><span /><Fact dashed className="!w-full !py-[1.2em]">the run has ended, and no program waits</Fact></li>
        <Clock time="9:00" ms={400} on>Ida says yes, and your code reads the entry</Clock>
      </ol>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="19em" className="max-[899px]:!gap-[0.35em]">
      <InCode className="max-[899px]:!gap-[0.3em]"><Ida /><Request lit={["back"]} leave={["what", "bought"]} press="yes" /></InCode>
      <RefundList title="your list now" rows={[{ what: "D-51077, chair", amount: "240 euros", state: <C>waits</C> }, { what: "D-51077, chair", amount: "120 euros", state: <C>paid</C>, on: true, ms: 400, more: "by a colleague, by hand" }]} />
      <Fact sign="bad" on ms={800} className="mx-auto">0 is not 120, so no money moves</Fact>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="19em">
      <InCode>
        <Ida /><Request press="yes" lit={["asked"]} facts={{ money: "129 euros to Ana Silva", what: "1 of 1 headphones, order D-21673", bought: "Bought: 1 for 129 euros", asked: "Asked on day 14 of 14" }} />
        <Fact ms={400}>Ida reads it on day 15</Fact>
        <Fact ms={600} sign="ok">day 14 counts, so the refund can start</Fact>
      </InCode>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="19em">
      <States on={2} />
      <ol className="flex w-full flex-col gap-[0.5em]">
        <Clock time="click 1" ms={300}>finds <C>waits</C>, so it starts, and 240 euros leave</Clock>
        <Clock time="click 2" ms={700} on>finds <C>paid</C>, so nothing starts</Clock>
      </ol>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="19em">
      <States on={1} missing />
      <ol className="flex w-full flex-col gap-[0.5em]">
        <Clock time="first">your code saves <C>started</C></Clock>
        <Clock time="then" ms={300}>240 euros leave the bank</Clock>
        <li className="sc-in grid grid-cols-[4.2em_1fr] items-center gap-[0.6em] text-left" style={wait(600)}><b className="t-small font-semibold">then</b><Fact sign="bad" className="!w-full">the program stops, so <C>paid</C> is never saved</Fact></li>
      </ol>
      <RefundList rows={[{ what: "D-51077, chair", amount: "240 euros", state: "started", on: true, more: "Has the money left? Not known." }]} />
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="19em">
      <Small className="text-left">Say Ana’s lamp: 49.90 euros, and nobody has to approve it.</Small>
      <RefundList rows={[{ what: "D-48213, lamp", amount: "49.90 euros", state: "started", on: true }]} />
      <Day sum={49.9} />
      <Fact ms={500} className="self-end">the model asks for the lamp again</Fact>
      <Fact ms={800} sign="ok" className="mr-auto">it finds this entry, so no second one is written</Fact>
    </Stay>
  );
  if (at === 6) return (
    <Stay tall="19em">
      <Payments head="the key" rows={[
        { key: "refund 1", from: "entry 1: 240", does: "pays 240", sign: "ok" },
        { key: "refund 1", from: "again: 240", does: "pays nothing more", sign: "ok", on: true },
        { key: "refund 1", from: "another amount", does: "an error", sign: "ok" },
        { key: "refund 1", from: "after 24 hours", does: "may pay again", sign: "bad" },
      ]} />
    </Stay>
  );
  return (
    <Stay tall="19em">
      <Grid head={["", "reads the sum", "pays", "the sum is"]} wide="minmax(0,1.3fr) minmax(0,1fr) minmax(0,0.6fr) minmax(0,0.9fr)" ms={250} rows={[
        ["computer A", "90", "10", "100"],
        ["computer B, at the same moment", "90", "10", <With key="b" sign="bad">110</With>],
      ]} />
      <Small className="text-left">look and write in one step</Small>
      <Grid head={["", "reads the sum", "pays", "the sum is"]} wide="minmax(0,1.3fr) minmax(0,1fr) minmax(0,0.6fr) minmax(0,0.9fr)" lit={1} ms={250} rows={[
        ["computer A", "90", "10", "100"],
        ["computer B, after A", "100", "waits", <With key="b" sign="ok">100</With>],
      ]} />
    </Stay>
  );
}

/* ---------- ask for everything ---------- */
const QUESTIONS = ["run the tests?", "change this file?", "install this package?"];
export function ApproveEvery({ at }: { at: number }) {
  return (
    <Stay tall="18em">
      <Small className="text-left">Claude Code asks you, say</Small>
      <ul className="flex w-full flex-col gap-[0.4em]">
        {(at === 0 ? QUESTIONS : [...QUESTIONS.slice(0, 2), "a clearly dangerous command?", QUESTIONS[2]!]).map((q, i) => {
          const danger = at === 1 && i === 2;
          return <li key={q} {...now(danger)} className={cn("sc-in t-small flex items-center justify-between gap-[0.8em] rounded-md border bg-card px-[0.7em] py-[0.35em]", danger && cn(LIT, "font-semibold"))} style={wait(i * 150)}><span>{q}</span>{danger ? <span className="flex items-center gap-[0.4em]">the answer: <SignIcon sign="ask" /></span> : <YesNo press={at === 1 ? "yes" : undefined} />}</li>;
        })}
      </ul>
      {at === 0 ? <Grid head={["", "has the damage", "approves"]} lit={1} rows={[["a refund", "the shop", "the shop"], ["a command on your computer", "you", "you"]]} /> : <Small>{STUDY.testers.toLocaleString("en-US")} testers, published by Anthropic, 2026</Small>}
    </Stay>
  );
}
export function ApproveFatigue({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="18em">
      <Small className="text-left">Say 60 questions in a row, and a yes to each one.</Small>
      <span aria-hidden="true" className="t-small grid w-full grid-cols-12 gap-[0.25em]">{range(60).map((i) => <i key={i} className={cn("sc-in relative rounded border bg-card py-[0.1em] text-center not-italic", i === 43 && "border-[1.5px] border-bad bg-bad-soft font-semibold text-bad")} style={wait(i * 20)}>yes{i === 43 ? <XIcon strokeWidth={3.4} className="absolute -top-[0.55em] -right-[0.55em] size-[1.1em] rounded-full bg-background" /> : null}</i>)}</span>
      <Fact sign="bad" on ms={1300} className="mr-auto">one of them was dangerous</Fact>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="18em">
      <Small className="text-left">dangerous commands that were stopped, of 100</Small>
      <div className="t-small w-full text-left"><Bars room="3.5em" label="10.5em" gap="0.7em" rows={[{ label: "early in a session", value: STUDY.early / 20, text: `about ${STUDY.early}` }, { label: "after 50 or more questions", value: STUDY.late / 20, text: `about ${STUDY.late}` }, { label: "all together", value: STUDY.share / 20, text: `${STUDY.share}`, tone: "quiet" }]} /></div>
      <Small className="text-left">{STUDY.stopped} of {STUDY.testers.toLocaleString("en-US")} testers. Published by Anthropic about its own program, 2026. The code was not the testers’ own.</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="18em">
      <Grid head={["actions", "who says yes"]} wide="minmax(0,1.2fr) minmax(0,1fr)" lit={3} rows={[
        ["small refunds", "nobody"], ["forbidden ones", "a rule says no"], ["the worst ones", "there is no tool"], ["what is left", "Ida, a few requests a day"],
      ]} />
    </Stay>
  );
  return (
    <Stay tall="18em">
      <Small className="text-left">Say it is 10:00.</Small>
      <Day sum={100} />
      <Down />
      <Card on tag="your code tells a person"><p className="t-small font-semibold">The sum of the day is reached, at 10:00.</p>
        <p className="t-small mt-[0.4em] flex w-fit items-center gap-[0.5em] rounded-md border border-control-border px-[0.7em] py-[0.2em] font-semibold"><PowerIcon aria-hidden="true" className="size-[1.1em]" />Switch the agent off</p></Card>
    </Stay>
  );
}

/* ---------- a library, rights ---------- */
const NODE = ["pay(...)", "answer = interrupt(...)", "write(...)"];
export function ApproveLibrary({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="18em">
      <ol className="flex w-full flex-col items-center gap-[0.3em]">
        <Fact>the model calls <C>refund</C></Fact><Down /><Fact on ms={200}>the run is saved</Fact>
        <span className="t-small text-muted-foreground">... hours later, Ida says yes ...</span><Down ms={500} /><Fact ms={600}>the run goes on</Fact>
      </ol>
      <Grid head={["library", "name of the pause"]} wide="minmax(0,1.2fr) minmax(0,1fr)" rows={[["LangGraph", <C key="a">interrupt</C>], ["OpenAI Agents SDK", <C key="b">needs_approval</C>]]} />
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="18em">
      <Small className="text-left">one node of LangGraph, say</Small>
      <div className="grid w-full grid-cols-[1.3fr_1fr_1fr] gap-x-[0.5em] gap-y-[0.35em] text-left">
        <span /><span className="t-small text-muted-foreground">first time</span><span className="t-small text-muted-foreground">after the yes</span>
        {NODE.map((l, i) => (
          <div key={l} className="contents">
            <code className={cn(MONO, "self-center break-words")}>{l}</code>
            {i < 2 ? <Fact ms={i * 200} className="!w-full">{i ? "waits" : "pays"}</Fact> : <span />}
            <Fact ms={600 + i * 200} on={i === 0} sign={i === 0 ? "bad" : undefined} className="!w-full">{["pays again", "has the yes", "writes"][i]}</Fact>
          </div>
        ))}
      </div>
    </Stay>
  );
  return (
    <Stay tall="18em">
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        <Card tag="from the library">{["save the run", "wait", "go on"].map((x) => <p key={x} className="t-small">{x}</p>)}</Card>
        <Card on tag="your work">{["the list", "the key", "look again", "write down who approved"].map((x) => <p key={x} className="t-small font-semibold">{x}</p>)}</Card>
      </div>
    </Stay>
  );
}
export function ApproveRights({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="18em">
      <Grid head={["", "Ben", "the agent", "Ida"]} wide="minmax(0,1.5fr) minmax(0,0.8fr) minmax(0,1fr) minmax(0,0.9fr)" rows={[
        ["read orders", "his own", <Mark key="m">only Ben’s</Mark>, "all"],
        ["refund", "no", <Mark key="m">inside the limits</Mark>, "yes"],
        ["change prices", "no", <Mark key="m">no</Mark>, "yes"],
      ]} />
      <Small className="text-left">Ben has too few rights for this job, and Ida has too many.</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="18em">
      <Grid head={["your emails", "you", "an agent that sorts"]} wide="minmax(0,1fr) minmax(0,0.7fr) minmax(0,1.2fr)" rows={[["read, sort", "yes", <Mark key="m">yes</Mark>], ["send, delete", "yes", <Mark key="m">no</Mark>]]} />
      <RefundList title="the record of Ben’s refund" rows={[{ what: "D-51077, chair", amount: "240 euros", state: "paid" }, { what: "asked by", amount: "Ben Koch", on: true }, { what: "prepared by", amount: "the agent", on: true }, { what: "approved by", amount: "Ida", on: true }]} />
    </Stay>
  );
  return (
    <Stay tall="18em">
      {(["before", "after"] as const).map((when, i) => (
        <div key={when} className="w-full text-left">
          <p className="t-small mb-[0.3em] font-semibold">{when}</p>
          <div className="flex flex-col gap-[0.3em]">
            {(i ? ["real data", "tests"] : ["tests and real data"]).map((name) => {
              const open = name !== "real data";
              return (
                <div key={name} className="grid grid-cols-[minmax(0,1.2fr)_minmax(3em,1fr)_auto] items-center gap-[0.4em]">
                  <Fact on={i === 1} className="!w-full">database: {name}</Fact>
                  {open ? <Line way="left" /> : <span className="flex items-center"><span aria-hidden="true" className="flex-1 border-t-[1.5px] border-dashed border-muted-foreground" /><SignIcon sign="bad" className="sc-stamp !size-[1.4em]" /></span>}
                  <Fact>the agent</Fact>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </Stay>
  );
}

/* ---------- the sandbox ---------- */
type Where = Exclude<keyof typeof CLOSED, "A program that never ends, in a closed container">;
const WHERE: [string, Where][] = [["on the computer", "On your computer"], ["container, no options", "In a container with no options"], ["closed container", "In a closed container"]];
const reached = (where: Where) => CLOSED[where].map((r) => r[1] === "works");
const Room = ({ closed }: { closed?: boolean }) => (
  <div className="grid w-full grid-cols-[minmax(0,1fr)_minmax(3em,0.7fr)_minmax(0,1.1fr)] items-center gap-y-[0.4em] text-left">
    <div {...now(true)} className={cn("t-small row-span-3 flex h-full items-center rounded-lg px-[0.6em] py-[0.5em] font-semibold", closed ? "border-[3px] border-foreground bg-accent" : "border bg-card")}>{closed ? "sandbox: the program of the model" : "the program of the model"}</div>
    {["your files", "your keys", "the network"].map((name, i) => (
      <div key={name} className="contents">
        {closed ? <span className="flex items-center"><SignIcon sign="bad" className="sc-stamp !size-[1.4em]" /><span aria-hidden="true" className="flex-1 border-t-[1.5px] border-dashed border-muted-foreground" /></span> : <Line way="right" ms={i * 150} />}
        <Fact className="col-start-3 !w-full">{name}</Fact>
      </div>
    ))}
  </div>
);
export function ApproveSandbox({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="19em">
      <Grid head={["our agent: 7 tools", "who says yes"]} wide="minmax(0,1.2fr) minmax(0,1fr)" rows={[[<C key="a">get_order</C>, "nobody"], [<C key="b">cancel_order</C>, "the customer"], [<C key="c">refund</C>, "nobody, or the shop"], ["...", "..."]]} />
      <Small className="text-left">an agent that runs its own code</Small>
      <Room />
    </Stay>
  );
  if (at === 1) return <Stay tall="19em"><Room closed /><Fact ms={600} className="mr-auto">at most 5 seconds, then it ends</Fact></Stay>;
  if (at === 4) return (
    <Stay tall="19em">
      <div className="grid w-full grid-cols-[minmax(0,1fr)_minmax(2.4em,0.5fr)_minmax(0,1.2fr)] items-center gap-y-[0.4em] text-left">
        <div className="t-small row-span-3 flex h-full items-center rounded-lg border-[3px] border-foreground px-[0.6em] font-semibold">sandbox</div>
        {["a folder that you share", "an address that you allow", "the result"].map((name, i) => (
          <div key={name} className="contents"><Line way="right" ms={i * 150} /><Fact on className="col-start-3 !w-full">{name}</Fact></div>
        ))}
      </div>
      <div className="mt-[0.5em] grid w-full grid-cols-2 gap-[0.6em]">
        {([["a container", "a weaker wall: it shares the kernel of your system", true], ["a virtual machine", "a stronger wall: it has a kernel of its own", false]] as const).map(([name, wall, thin]) => (
          <div key={name} {...now(thin)} className="t-small text-left"><p className={cn("mb-[0.3em] grid h-[4.4em] place-items-center bg-card font-semibold", thin ? "border border-foreground" : "border-[7px] border-foreground")}>{name}</p><p className={cn(thin && "font-semibold")}>{wall}</p></div>
        ))}
      </div>
    </Stay>
  );
  const shown = at === 2 ? WHERE.slice(0, 1) : WHERE;
  return (
    <Stay tall="19em">
      <Grid head={["What can the program do?", ...shown.map((w) => w[0]), ...(at === 2 ? ["", ""] : [])]} wide="minmax(0,1.5fr) repeat(3,minmax(0,1fr))" ms={80} rows={TRIES.map((name, i) => [name, ...shown.map((w, j) => {
        const yes = reached(w[1])[i], open = j === 1 && i === 2;
        return <span key={w[0]} {...now(open)} className={cn(open && cn(LIT, "-mx-[0.35em] rounded px-[0.3em] font-semibold"))}>{yes ? "yes" : "no"}{open ? ", open" : null}</span>;
      }), ...(at === 2 ? ["", ""] : [])])} />
      {at === 3 ? <Small className="text-left">closed container: <code className={MONO}>--network none</code>, and more options. A program that never ends: {whole(CLOSED["A program that never ends, in a closed container"])}</Small> : null}
      {at === 3 ? <p className="t-small w-full text-left font-semibold">wanted: only the last row says yes</p> : null}
    </Stay>
  );
}
