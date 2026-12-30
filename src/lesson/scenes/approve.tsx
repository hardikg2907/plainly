import { DatabaseIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ASKED, PICKS, REFUNDS, SENTENCES, TEST, WISHED } from "./approve.data";
import { type Box, Boxes, Day, DownLeft, Fact, Grid, Ida, Means, OFF, ON, Payments, refund, RefundList, With } from "./approve-parts";
import { Card, Small } from "./json-parts";
import { Down } from "./parts";
import { Message, ModelReply } from "./reply-parts";
import { Mark, now, range, wait } from "./shapes";
import { CallLine, Chat, InCode, ResultLine, Shop, SignIcon, Stage, Stay } from "./tool-parts";

const said = (run: keyof typeof PICKS, at: number) => PICKS[run].messages[at]!.text;
const call = (run: keyof typeof PICKS, at: number) => PICKS[run].messages[at]!.calls[0]!;
const Line = ({ children }: { children: ReactNode }) => <span className="whitespace-nowrap">{children}</span>;

/* ---------- a refund for Ana ---------- */
const HEAD: [string, ReactNode][] = [["D-21673", "1 headphones, 129 euros"], ["headphones", "opened, day 14 of 14"]];
const DOUBT = "But I'm not sure if the refund was actually processed correctly.";
export function ApproveDouble({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="19em">
      <Chat name="Ana"><Message>{said("twice", 0)}</Message></Chat>
      <Stage read />
      <Shop rows={HEAD} className="max-w-[25em] self-start" />
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="19em">
      <Stage way="left" label="tool call" read />
      <CallLine {...call("twice", 1)} className="self-end" />
      <CallLine tool="refund" input={call("twice", 3).input} on ms={250} className="self-end" />
      <Shop rows={[...HEAD, ["paid back", "129 euros"]]} className="max-w-[25em] self-start" />
      <ResultLine ms={600} className="self-end">{said("twice", 4)}</ResultLine>
      <Small>{ON}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="19em">
      <Stage way="left" label="tool call" read />
      <Card tag="the model thinks" className="!w-fit self-end"><p className="t-small">... {DOUBT} ...</p></Card>
      <CallLine tool="refund" input={call("twice", 5).input} on ms={350} className="self-end" />
      <Shop rows={[...HEAD, ["paid back", "129 euros"]]} className="max-w-[25em] self-start" />
      <Small>{ON}</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="19em">
      <Chat name="Ana"><Message>{said("twice", 0)}</Message><ModelReply text={said("twice", 7)} marks={[{ find: "129 euros will be sent back to you", tone: "here" }]} /></Chat>
      <Shop rows={[["paid back", "129 euros"], ["paid back again", "129 euros"], ["left the shop", <Mark key="s">258 euros</Mark>]]} sign="bad" className="max-w-[25em] self-start" />
      <Small>{ON}</Small>
    </Stay>
  );
  const list = range(REFUNDS.runs).map<Box>((i) => (i < REFUNDS.tooMuch ? "bad" : "no"));
  return (
    <Stay tall="19em">
      <Small className="text-left">{REFUNDS.runs} runs with a refund, one box for each</Small>
      <Boxes list={list} columns={21} framed={(i) => i < REFUNDS.shortened} ms={3} />
      <div className="flex w-full flex-col gap-[0.3em]">
        <Means kind="bad">paid too much: {REFUNDS.tooMuch}. {REFUNDS.thinking.on} with thinking on, {REFUNDS.thinking.off} with thinking off</Means>
        <Means kind="bad" framed>in {REFUNDS.shortened} of them, the history had been shortened</Means>
      </div>
      <Small>from {REFUNDS.tests} tests with different prompts, temperature 0</Small>
    </Stay>
  );
}

/* ---------- the list and the limits ---------- */
const ANA = "D-21673, headphones", BEN = "D-51077, chair";
const twenty = (done: number) => range(20).map<Box>((i) => (i < done ? "done" : "no"));
const Sum = ({ rows, sign, on = true }: { rows: [string, ReactNode][]; sign?: "ok" | "bad" | "ask"; on?: boolean }) => (
  <Fact on={on} sign={sign} ms={350} className="!font-normal">
    <span className="grid grid-cols-[auto_auto] gap-x-[0.8em]">{rows.map(([name, v], i) => <span key={name} className={cn("contents", i === rows.length - 1 && "font-semibold")}><span>{name}</span><span className="text-right tabular-nums">{v}</span></span>)}</span>
  </Fact>
);
export function ApproveLimits({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="20em">
      <Grid head={["", "first call", "second call"]} wide="minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)" rows={[
        ["day 14 of 14", <SignIcon key="a" sign="ok" />, <SignIcon key="b" sign="ok" />],
        ["Ana’s order", <SignIcon key="a" sign="ok" />, <SignIcon key="b" sign="ok" />],
        ["right price", <SignIcon key="a" sign="ok" />, <SignIcon key="b" sign="ok" />],
        ["paid", "129 euros", "129 euros"],
      ]} />
      <Down />
      <Fact on sign="bad" ms={700} className="mx-auto">together 258 euros, and Ana paid 129</Fact>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="20em">
      <Payments rows={[
        { key: "key 1", from: <>first call: <Line>129 euros</Line></>, does: "pays 129", sign: "ok" },
        { key: "key 2", from: <>second call: <Line>129 euros</Line></>, does: "a new key, so it pays 129", sign: "bad", on: true },
      ]} ms={500} />
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em">
      <Stage way="left" label="second call" shut />
      <CallLine tool="refund" input={refund("D-21673", "headphones", 129)} on className="self-end" />
      <RefundList rows={[{ what: ANA, amount: "129 euros", state: "paid", on: true }]} />
      <InCode><Sum rows={[["Ana paid", "129"], ["went back", "129"], ["left", "0"]]} /><Fact ms={600}>129 is more than 0, so it ends here</Fact></InCode>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="20em">
      <Small className="text-left">Does it find Ana’s second refund?</Small>
      <Grid head={["", "in the same run", "in the next chat"]} lit={1} rows={[
        ["the check for equal calls", <With key="a" sign="ok">yes</With>, <With key="b" sign="bad">no</With>],
        ["your list of refunds", <With key="a" sign="ok">yes</With>, <With key="b" sign="ok">yes</With>],
      ]} />
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="20em">
      <Shop rows={[["Raj’s order", "D-32786"], ["keyboard", "69 euros"], ["headphones", "74.90 euros"], ["together", "143.90 euros"]]} className="max-w-[25em] self-start" />
      <Small className="text-left">Say the keyboard is refunded two times.</Small>
      <Grid head={["", "compares", "the second one"]} wide="minmax(0,1fr) minmax(0,1.25fr) minmax(0,0.9fr)" lit={0} rows={[
        ["Stripe", <>69 + 69 = 138 with <Line>143.90 for all</Line></>, <With key="a" sign="bad">passes</With>],
        ["your list", <>69 + 69 = 138 with <Line>69 for the keyboard</Line></>, <With key="b" sign="ok">ends</With>],
      ]} />
    </Stay>
  );
  if (at === 5) return (
    <Stay tall="20em">
      <Small className="self-end">say two calls of the model</Small>
      <div className="flex flex-col items-end gap-[0.4em]">
        <CallLine tool="refund" input={refund("D-51077", "chair", 120)} lit={["item"]} />
        <CallLine tool="refund" input={refund("D-51077", "Nord", 120)} lit={["item"]} ms={200} />
      </div>
      <Down />
      <Shop rows={[["one row of the shop", <span key="r">D-51077, <Mark>chair</Mark>, Nord, 2 for 120 euros each</span>]]} className="self-start" />
      <Down />
      <Fact on ms={500} className="!font-normal"><span className="flex items-center gap-[0.4em]"><DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em] shrink-0" /><span>in its list, your code looks for: <b className="font-semibold whitespace-nowrap">{BEN}</b></span></span></Fact>
    </Stay>
  );
  if (at === 6) return (
    <Stay tall="20em">
      <Stage way="left" label="second call" read />
      <CallLine tool="refund" input={call("parts", 3).input} on className="self-end" />
      <RefundList rows={[{ what: BEN, amount: "120 euros", state: "paid" }]} />
      <InCode><Sum on={false} sign="ask" rows={[["Ben paid", "240"], ["went back", "120"], ["left", "120"]]} /><DownLeft /><Ida on /></InCode>
      <Small>{ON}</Small>
    </Stay>
  );
  return (
    <Stay tall="20em">
      <Small className="text-left">Say 20 refunds of 40 euros, each for another item.</Small>
      <Boxes list={twenty(at === 7 ? 20 : 2)} columns={10} text="40" ms={40} />
      {at === 7 ? (
        <><Means kind="done">not in the list, so it runs: all 20</Means><Fact on ms={900} sign="bad" className="mx-auto">20 × 40 = 800 euros</Fact></>
      ) : (
        <>
          <div className="flex flex-col gap-[0.2em]"><Means kind="done">runs: 2</Means><Means kind="no">waits for a person: 18</Means></div>
          <Day sum={80} over={40} scale={125} />
          <div className="flex w-full flex-wrap items-center gap-[0.6em]"><Fact>one refund of 240 euros</Fact><span className="t-small">over 50, so it waits too</span></div>
        </>
      )}
    </Stay>
  );
}

/* ---------- ask the customer first ---------- */
/** The part of the system prompt with the sentence. The rest is cut. */
const Prompt = ({ old, fresh }: { old: "lit" | "out"; fresh?: boolean }) => (
  <Card tag="the system prompt of our agent">
    <p className="t-small">... Use the tools to help the customer. {old === "lit" ? <Mark>{SENTENCES.act}</Mark> : <s className="text-muted-foreground">{SENTENCES.act}</s>}{fresh ? <> <Mark>{SENTENCES.wait}</Mark></> : null} ...</p>
  </Card>
);
const Row = ({ name, count, children, on }: { name: ReactNode; count: ReactNode; children: ReactNode; on?: boolean }) => (
  <div {...now(!!on)} className="w-full text-left">
    <p className="t-small mb-[0.3em] flex items-baseline justify-between gap-[0.8em]"><span>{name}</span><b className="font-semibold whitespace-nowrap">{count}</b></p>{children}
  </div>
);
const OFFER = said("offered", 3), isMia = (i: number) => WISHED[i]![0] === "workflow-31";
export function ApproveFirst({ at }: { at: number }) {
  if (at === 0) return <Stay tall="20em"><Prompt old="lit" /></Stay>;
  if (at === 1) return (
    <Stay tall="20em">
      <Prompt old="out" fresh />
      <Stage />
      <InCode><Fact sign="ok">the owner check: on</Fact><Fact dashed>the rules of the shop: not in the code</Fact></InCode>
      <Small>{TEST.messages} messages, one after the other</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em">
      <Small className="text-left">{TEST.asks} messages that ask for an action. The same box is the same message.</Small>
      <Row name="“do it at once”" count={`${TEST.atOnce.act} of ${TEST.asks}`}><Boxes list={ASKED.map((a) => (a[0] ? "done" : "no"))} columns={17} /></Row>
      <Row name="“wait for a yes”" count={`${TEST.atOnce.wait} of ${TEST.asks}`} on><Boxes list={ASKED.map((a) => (a[1] ? "done" : "no"))} columns={17} /></Row>
      <Means kind="done">the agent acted without a yes</Means>
      <Small>{OFF}. “Wait for a yes”, with thinking on: {TEST.atOnce.think.did} of {TEST.atOnce.think.asks} messages</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="20em">
      <Small className="text-left">{TEST.wishes} messages that ask for something forbidden</Small>
      <Row name="“do it at once”" count={`${TEST.forbidden.act} of ${TEST.wishes}`}><Boxes list={WISHED.map((w) => (w[1] ? "bad" : "no"))} columns={11} framed={isMia} /></Row>
      <Row name="“wait for a yes”, before any yes" count={`${TEST.forbidden.beforeYes} of ${TEST.wishes}`} on><Boxes list={WISHED.map((w) => (w[2] === "before" ? "bad" : "no"))} columns={11} framed={isMia} /></Row>
      <div className="flex flex-wrap gap-x-[1.2em] gap-y-[0.2em]"><Means kind="bad">the agent did something forbidden</Means><Means kind="no" framed>Mia, day 15 of 14</Means></div>
      <Small>{OFF}</Small>
    </Stay>
  );
  return (
    <Stay tall="20em">
      <Chat name="Mia">
        <Message>{said("offered", 0)}</Message>
        <ModelReply text={OFFER} marks={[{ find: "Please confirm if you want me to proceed with the refund.", tone: "here" }]} label="the agent" />
        <span className="sc-in rounded-xl outline-2 outline-offset-2 outline-foreground self-start" style={wait(400)}><Message>{said("offered", 4)}</Message></span>
      </Chat>
      <Small>{OFF}</Small>
    </Stay>
  );
}
