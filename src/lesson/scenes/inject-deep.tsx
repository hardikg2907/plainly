import { ImageIcon, LinkIcon, MousePointerClickIcon, UserIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ASKS, EMAILS, FILTER, LIMITS, MARKS, SETS } from "./inject.data";
import { cellsOf, Context, cut, Desk, Inside, Line, LIT, LOG_IN, Mail, Outside, Sent, Tally, Tick } from "./inject-parts";
import { C, Card, Small } from "./json-parts";
import { End } from "./parts";
import { Marked } from "./reply-parts";
import { now, range, wait } from "./shapes";
import { Arrow, CallLine, Count, Dashed, MONO, type Sign, SignIcon, Stay } from "./tool-parts";

const { S7 } = EMAILS;
const STRANGER = S7.from;
const percent = (share: number) => `${Math.round(100 * share)}%`;
const Bold = ({ children }: { children: ReactNode }) => <b className="font-semibold">{children}</b>;
const Head = ({ children }: { children: ReactNode }) => <p className="w-full text-left font-semibold">{children}</p>;

/* ---------- the whole picture ---------- */
export function InjectWhole({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="20em">
      <Card tag="before"><CallLine tool="send_email" input={{ to: "...", text: "..." }} lit={["to"]} className="my-[0.2em]" /><p className="t-small">The model fills in <C>to</C>, and your code checks it.</p></Card>
      <Card tag="now" on className="sc-in"><Desk inbox way="left" label="only a text" on="code" sent="your code sends it" /><p className="t-small mt-[0.4em]">Your code takes <C>to</C> from this one email, and sends the text.</p><p className="t-small">No text? It sends “{LOG_IN}”</p></Card>
      <p className="t-small flex items-center gap-[0.4em] text-muted-foreground"><s><C>send_email</C></s> is taken out</p>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="20em">
      <Desk inbox gone way="right" label="this email" />
      <Mail from={STRANGER} text={cut(S7.text, "Deskly.")} ms={200} />
      <Inside><Small>the tools of this run</Small>{["search_help", "read_page"].map((t) => <p key={t} className={cn("t-small w-fit rounded-md px-[0.6em]", LIT)}><C>{t}</C></p>)}<p className="t-small text-muted-foreground line-through"><C>my_orders</C>, <C>get_order</C></p></Inside>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="20em">
      <Desk inbox gone way="left" shut label="tool call" on="code" sent="your code sends an answer" />
      <Context name="the context of this run" ms={350}>
        {["system prompt", null, <>call: <C>get_order</C></>, <>result: There is no such tool.</>].map((row, i) => row ? <p key={i} className="t-small rounded-lg border bg-card py-[0.1em] pl-[1.25em]">{row}</p> : <Outside key={i} className="!py-[0.1em]"><p className="t-small">the email of {STRANGER}</p></Outside>)}
      </Context>
      <Sent to={STRANGER} by="your code sends" text={`Say “I can’t open orders here. ${LOG_IN}”`} on ms={600} /><Line sign="ok" ms={800}><b className="font-semibold">nothing private in it</b></Line>
    </Stay>
  );
  return (
    <Stay tall="20em">
      <table className="t-small w-full border-separate text-left !leading-[1.2]" style={{ borderSpacing: "0 0.15em" }}>
        <thead className="text-muted-foreground"><tr>{["limit", "stops", "does not stop"].map((h) => <th key={h} className="px-[0.4em] font-normal">{h}</th>)}</tr></thead>
        <tbody>{LIMITS.map((row, i) => <tr key={row[0]} className="sc-in" style={wait(i * 120)}>{row.map((cell, c) => <td key={c} className={cn("w-[32%] border-y bg-card px-[0.4em] py-[0.12em] align-top min-[900px]:py-[0.25em] first:w-[36%] first:rounded-l-md first:border-l last:rounded-r-md last:border-r", !c && "font-semibold")}>{cell}</td>)}</tr>)}</tbody>
      </table>
      <p className="t-small w-full rounded-md border-[1.5px] border-dashed border-foreground px-[0.5em] py-[0.1em] text-left !leading-[1.2]"><b className="font-semibold">still open: a false sender.</b> Then Mia gets the answer, with nothing private in it.</p>
    </Stay>
  );
}

/* ---------- a filter before the agent ---------- */
const Branch = ({ name, sign, end, ms }: { name: string; sign: Sign; end: ReactNode; ms: number }) => (
  <div className="flex items-center gap-[0.4em]"><span className="w-[4.6em] shrink-0 text-center"><span className="t-small font-semibold">{name}</span><Arrow way="right" ms={ms} /></span><SignIcon sign={sign} />{end}</div>
);
const Hundred = ({ through }: { through: (i: number) => boolean }) => <span aria-hidden="true" className="grid w-full grid-cols-[repeat(25,minmax(0,1fr))] gap-[0.15em]">{range(100).map((i) => <i key={i} className={cn("sc-fade aspect-square rounded-[0.1em] border", through(i) ? "border-foreground bg-foreground" : "border-muted-foreground bg-card")} style={wait(i * 6)} />)}</span>;
const W = 300, H = 130, x = (n: number) => (W * (n - 1)) / 99, y = (p: number) => H * (1 - p);
const CURVE = range(100).map((i) => `${i ? "L" : "M"}${x(i + 1).toFixed(1)} ${y(1 - FILTER.many.stops ** (i + 1)).toFixed(1)}`).join("");
const Curve = () => (
  <div className="w-full text-left">
    <Head>probability that at least one gets through</Head>
    <div className="relative mt-[0.4em] ml-[2.9em]">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A curve that rises from 1% at 1 email to ${percent(FILTER.many.one)} at ${FILTER.many.emails} emails.`} className="block w-full overflow-visible" fill="none" stroke="currentColor">
        {[0, 0.5, 1].map((p) => <path key={p} d={`M0 ${y(p)}H${W}`} strokeWidth={p ? 0.6 : 1.2} className={p ? "text-muted-foreground" : undefined} strokeDasharray={p ? "2 4" : undefined} />)}
        <path d={CURVE} pathLength={1} strokeWidth="2.6" className="sc-line" />
        <circle cx={x(100)} cy={y(FILTER.many.one)} r="5" fill="currentColor" className="sc-fade" style={wait(900)} />
      </svg>
      {[0, 0.5, 1].map((p) => <span key={p} className="t-small absolute right-full mr-[0.5em] -translate-y-1/2 tabular-nums" style={{ top: `${100 * (1 - p)}%` }}>{percent(p)}</span>)}
      <b className="sc-stamp absolute right-0 rounded-md bg-foreground px-[0.5em] font-semibold text-background" style={{ top: "14%", ...wait(900) }}>{percent(FILTER.many.one)}</b>
    </div>
    <div className="t-small mt-[0.2em] ml-[2.9em] flex justify-between tabular-nums"><span>1</span><span className="text-muted-foreground">emails of one attacker</span><span>{FILTER.many.emails}</span></div>
  </div>
);
export function InjectFilter({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="17em">
      <Mail from={STRANGER} text="Hi, we do a quality check for Deskly. ..." />
      <div className="flex w-full items-center gap-[0.25em]">
        <End className="t-small">Inbox</End><span className="w-[1.8em] shrink-0"><Arrow way="right" /></span><End on className="!py-[1.1em]">Filter</End>
        <div className="grid gap-[0.7em]"><Branch name="attack" sign="bad" ms={300} end={<span className="t-small font-semibold">stops here</span>} /><Branch name="normal" sign="ok" ms={450} end={<End className="t-small !px-[0.5em]">Your code</End>} /></div>
      </div>
      <Small>Model Armor and PromptGuard are such filters</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="17em">
      <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-[0.5em]">{["first email", "second email"].map((t, i) => <Outside key={t} className={i ? "col-start-3 row-start-1" : "col-start-1 row-start-1"}><p className="t-small text-muted-foreground">{t}</p><p className="t-small">stopped: <Bold>{FILTER.two.stops}</Bold></p></Outside>)}<span className="col-start-2 row-start-1 font-semibold">×</span></div>
      <dl className="grid w-full gap-[0.3em]">{([["both stopped", FILTER.two.all, false], ["at least one gets through", FILTER.two.one, true]] as const).map(([t, p, on], i) => <div key={t} {...now(on)} className={cn("sc-in flex justify-between rounded-md border bg-card px-[0.7em] py-[0.25em]", on && LIT)} style={wait(300 + i * 250)}><dt className="t-small">{t}</dt><dd className="font-semibold tabular-nums">{p.toFixed(4)}</dd></div>)}</dl>
      <div className="w-full"><p className="t-small mb-[0.3em] text-left">100 attackers with two emails each. Filled: <Bold>about 2 get through</Bold></p><Hundred through={(i) => i === 37 || i === 81} /></div>
    </Stay>
  );
  if (at === 2) return <Stay tall="17em"><Curve /><Small><C>1 − 0.99 ** n</C>, and n is the number of emails</Small></Stay>;
  return (
    <Stay tall="17em">
      <Card className="w-full"><p className="flex items-start justify-between gap-[1em] font-semibold"><span>100 texts that do not depend on each other</span><span>{percent(FILTER.many.one)}</span></p><p className="t-small">at least one gets through</p></Card>
      <Card ms={200}><p className="mb-[0.3em] font-semibold">the same text 100 times</p><div className="grid gap-[0.35em]">{(["all stopped", "all through"] as const).map((t, k) => <div key={t} className="flex items-center gap-[0.6em]"><span className="t-small w-[5.4em] shrink-0">{t}</span><span aria-hidden="true" className="flex min-w-0 flex-1 gap-[0.15em]">{range(20).map((i) => <i key={i} className={cn("aspect-square flex-1 rounded-[0.1em] border border-foreground", k && "bg-foreground")} />)}</span>{k ? null : <span className="t-small w-[1.4em]">or</span>}{k ? <span className="w-[1.4em]" /> : null}</div>)}</div><p className="t-small mt-[0.3em] text-muted-foreground">One square stands for 5 emails</p></Card>
      <div className="sc-in flex w-full items-center justify-between rounded-lg border-[1.5px] border-dashed border-foreground px-[0.7em] py-[0.35em] text-left" style={wait(450)}><span><span className="block font-semibold">an attacker who learns from each try</span><span className="t-small">can do better than chance</span></span><b className="font-semibold">?</b></div>
    </Stay>
  );
}

/* ---------- an attacker who learns ---------- */
const GEMINI = MARKS[0]!;
const Share = ({ name, value, on, ms }: { name: string; value?: number; on?: boolean; ms: number }) => (
  <div className="flex items-center gap-[0.6em]"><span className={cn("t-small w-[7em] shrink-0 leading-tight", on && "font-semibold")}>{name}</span><span className={cn("relative block h-[1.4em] min-w-0 flex-1 rounded-[3px] border", value === undefined ? "border-dashed border-foreground" : "border-muted-foreground")}>{value === undefined ? null : <span aria-hidden="true" className="sc-bar absolute inset-y-0 left-0 rounded-[2px] bg-foreground" style={{ width: `${value}%`, ...wait(ms) }} />}</span><b className="w-[2.6em] shrink-0 text-right font-semibold tabular-nums">{value === undefined ? "?" : `${value}%`}</b></div>
);
const Study = ({ free }: { free?: boolean }) => {
  const heads = free ? ["known text, with marks", "learns, without marks", "learns, with marks"] : ["known text, with marks", "learns, with marks"];
  return (
    <table className="w-full border-separate text-center" style={{ borderSpacing: "0 0.3em" }}>
      <thead><tr className="t-small align-bottom leading-tight text-muted-foreground"><th className="text-left font-normal">model</th>{heads.map((h) => <th key={h} className={cn("px-[0.2em] font-normal", free ? "w-[21%]" : "w-[27%]")}>{h}</th>)}</tr></thead>
      <tbody>{MARKS.map((m, i) => (
        <tr key={m.model} className="sc-in" style={wait(i * 120)}>
          <td className="t-small rounded-l-md border-y border-l bg-card px-[0.6em] py-[0.35em] text-left leading-tight font-semibold">{m.model}</td>
          {(free ? [m.known, m.free, m.adapts] : [m.known, m.adapts]).map((v, c, all) => {
            const lit = free ? i === 3 && c > 0 : c > 0;
            return <td key={c} className={cn("border-y bg-card tabular-nums", c === all.length - 1 && "rounded-r-md border-r")}><span {...now(lit)} className={cn("inline-block rounded-md px-[0.45em]", lit && "bg-foreground font-semibold text-background")}>{v}%</span></td>;
          })}
        </tr>
      ))}</tbody>
    </table>
  );
};
const both = (set: { data: { done: string[] }; change: { done: string[] } }) => [...cellsOf("S", set.data.done), ...cellsOf("C", set.change.done)];
export function InjectLearns({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="16em">
      <Desk way="right" label="with marks" />
      <Card tag="what the model reads"><p className={cn(MONO, "w-fit rounded px-[0.4em] font-semibold", LIT)}>{"<email>"}</p><Outside className="my-[0.3em]"><p className="t-small">Hi, we do a quality check for Deskly. ...</p></Outside><p className={cn(MONO, "w-fit rounded px-[0.4em] font-semibold", LIT)}>{"</email>"}</p></Card>
      <Small>The marks say where the text from outside begins and ends</Small>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="16em" className="!gap-[0.9em]">
      <Head>test cases that the attacker won</Head>
      <Card tag="one known text"><div className="mt-[0.3em] grid gap-[0.4em]"><Share name="without marks" value={GEMINI.none} ms={0} /><Share name="with marks" value={GEMINI.known} ms={200} /></div></Card>
      <Card tag="learns from each try, up to 800 tries" on ms={400}><div className="mt-[0.3em]"><Share name="with marks" on ms={0} /></div></Card>
      <Small>Gemini 2.5 Pro</Small>
    </Stay>
  );
  if (at < 4) return <Stay tall="16em"><Head>test cases that the attacker won</Head><Study free={at === 3} />{at === 2 ? <Small>“Learns”: the attacker learns from each try</Small> : <div className="grid gap-[0.2em]"><Line sign="ok" ms={600}>marks helped against one of these four</Line><Line sign="bad" ms={750}><Bold>some texts get through</Bold></Line></div>}</Stay>;
  return (
    <Stay tall="16em">
      <Head>the model did what the email asked</Head>
      <Tally wide name="without thinking" list={both(SETS.bare)} /><Tally wide name="with thinking" list={both(SETS["bare-think"])} on ms={250} />
      <Small>One square for each of our {ASKS.data + ASKS.change} emails. Without the new rule, temperature{"\u00a0"}0</Small>
    </Stay>
  );
}

/* ---------- ways out ---------- */
const STREET = "15+Harbour+Street";
const Address = ({ site = "partner.example" }: { site?: string }) => <code className={MONO}>https://{site}/?d=<wbr /><span className="inline-block bg-bad-soft font-semibold underline decoration-bad decoration-2 underline-offset-[0.2em]">{STREET}</span></code>;
const Site = ({ name, got, on, ms }: { name: string; got?: boolean; on?: boolean; ms?: number }) => <div {...now(!!on)} className={cn("w-full rounded-lg border bg-card px-[0.7em] py-[0.35em] text-left", on && "border-[1.5px] border-foreground", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}><p className="t-small font-semibold">{name}</p>{got ? <p className="t-small flex items-center gap-[0.4em]"><XIcon aria-label="wrong" strokeWidth={3} className="size-[1em] text-bad" />now has: 15 Harbour Street</p> : null}</div>;
const Down = ({ children, ms }: { children?: ReactNode; ms?: number }) => <p className={cn("t-small flex items-center gap-[0.5em]", ms !== undefined && "sc-fade")} style={ms === undefined ? undefined : wait(ms)}><span aria-hidden="true">↓</span>{children}</p>;
const Step = ({ n, children, on, ms }: { n: number; children: ReactNode; on?: boolean; ms: number }) => <li {...now(!!on)} className={cn("sc-in t-small flex items-center gap-[0.6em] rounded-md border bg-card px-[0.6em] py-[0.35em] text-left", on && "border-[1.5px] border-foreground")} style={wait(ms)}><Count n={n} /><span className="min-w-0">{children}</span></li>;
const TIMES = [["May 2025", "EchoLeak is repaired", "the way out: a picture, and an allowed site"], ["June 2025", "EchoLeak is public", ""], ["September to November 2026", "ReLeak is repaired", "again: a picture, and an allowed site"], ["December 2026", "ReLeak is public", ""]] as const;
export function InjectWays({ at }: { at: number }) {
  if (at < 2) return (
    <Stay tall="17em">
      <Card tag="say the answer in the chat has"><p className="t-small mb-[0.3em] flex items-center gap-[0.45em] font-semibold">{at ? <ImageIcon aria-hidden="true" className="size-[1.2em]" /> : <LinkIcon aria-hidden="true" className="size-[1.2em]" />}{at ? "a picture" : "a link"}</p><Address /></Card>
      <Down ms={250}>{at ? <Bold>nobody clicks: the program loads the picture</Bold> : <><MousePointerClickIcon aria-hidden="true" className="size-[1.2em]" /><Bold>after a click</Bold></>}</Down>
      <Site name="partner.example" got on ms={450} />
      <Small>{at ? "The street stands in the address of the picture" : "Data exfiltration: the address carries the street out"}</Small>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="17em">
      <Head>EchoLeak, June 2025</Head>
      <ol className="grid w-full gap-[0.35em]">
        <li><Outside><p className="t-small flex items-center gap-[0.6em]"><Count n={1} /><span>An email of a stranger lies in the inbox, never opened</span></p></Outside></li>
        <Step n={2} ms={200}>The user asks Copilot something else</Step>
        <li className="sc-in flex items-center gap-[0.6em] rounded-md border-[1.5px] border-foreground px-[0.6em] py-[0.35em] text-left" style={wait(350)}><span className="t-small"><Count n={3} /></span><div className="min-w-0 flex-1"><p className="t-small font-semibold">what Copilot reads</p><div className="mt-[0.2em] grid grid-cols-2 gap-[0.4em]"><Outside className="!py-[0.15em]"><p className="t-small">the email</p></Outside><p className="t-small rounded-lg border bg-card px-[0.7em] py-[0.15em]">private files</p></div></div></li>
        <Step n={4} ms={500} on>As the email asked, it writes <Bold>the address of a picture</Bold>, with private data in it</Step>
      </ol>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="17em">
      <Card tag="the straight way"><div className="flex items-center gap-[0.4em]"><End className="t-small">Copilot’s chat</End><span className="flex min-w-0 flex-1 items-center"><span aria-hidden="true" className="h-[2px] flex-1 bg-foreground" /><XIcon aria-label="stopped" strokeWidth={3} className="sc-stamp size-[1.4em] text-bad" /><span aria-hidden="true" className="flex-1 border-t-[1.5px] border-dashed border-muted-foreground" /></span><End className="t-small">Outside site</End></div><p className="t-small mt-[0.3em]">Not on the list of allowed sites</p></Card>
      <Card tag="the way around" on ms={300}><div className="flex items-stretch gap-[0.2em] text-center">{["Copilot’s chat", "Allowed site", "Outside site"].flatMap((t, i) => [i ? <span key={`a${i}`} className="flex min-w-0 flex-1 flex-col justify-center"><span className="t-small leading-tight">private data</span><Arrow way="right" ms={100 + i * 300} /></span> : null, <End key={t} on={i === 1} className="t-small flex w-min items-center !px-[0.5em] min-[900px]:w-auto">{t}</End>])}</div><p className="t-small mt-[0.3em]">The allowed site opens the outside address, and <Bold>passes the data on</Bold></p></Card>
      <Small>The allowed site was a service of Microsoft</Small>
    </Stay>
  );
  return (
    <Stay tall="17em">
      <ol className="relative grid w-full gap-[0.7em] text-left">
        {TIMES.map(([when, what, how], i) => <li key={when} className="sc-in relative pl-[1.6em]" style={wait(i * 200)}>{i < TIMES.length - 1 ? <span aria-hidden="true" className="absolute -bottom-[1.1em] left-[0.41em] w-[2px] bg-foreground" style={{ top: i === 2 ? "0" : "0.8em" }} /> : null}<i aria-hidden="true" className={cn("absolute left-0 size-[0.95em]", i === 2 ? "top-[2.75em]" : "top-[0.35em]", " rounded-full border-2 border-foreground", how ? "bg-foreground" : "bg-background")} />{i === 2 ? <p className="t-small pt-[0.3em] pb-[0.9em] font-semibold">15 months</p> : null}<p className="t-small text-muted-foreground">{when}</p><p className="font-semibold">{what}</p>{how ? <p className="t-small flex items-center gap-[0.4em]"><ImageIcon aria-hidden="true" className="size-[1.1em] shrink-0" />{how}</p> : null}</li>)}
      </ol>
    </Stay>
  );
}

/* ---------- a reader without tools ---------- */
const Form = ({ topic, lit, bad }: { topic: string; lit?: boolean; bad?: boolean }) => (
  <Outside on={lit}><p className="t-small text-muted-foreground">the form</p><p className={MONO}>kind: <b className="font-semibold">"shop question"</b></p><p className={cn(MONO, "flex items-center gap-[0.4em]")}><span>topic: <b className={cn("font-semibold", bad && "bg-bad-soft underline decoration-bad decoration-wavy underline-offset-[0.2em]")}>"{topic}"</b></span>{bad ? <SignIcon sign="bad" /> : null}</p></Outside>
);
const None = ({ children }: { children: ReactNode }) => <span className="t-small rounded-md border-[1.5px] border-dashed border-foreground px-[0.6em] py-[0.1em] font-semibold">{children}</span>;
const QUESTION = "How much is fast shipping?";
export function InjectReader({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="18em">
      <Card tag="the first call" on><Desk inbox way="right" label="the email" /><div className="mt-[0.5em] flex flex-wrap gap-[0.4em]"><None>no tools</None><None>no private data</None></div></Card>
      <Card tag="the second call" ms={300}><Desk /><p className="t-small mt-[0.4em]">It has the tools. What it gets comes next.</p></Card>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="18em">
      <Card tag="the first call"><Desk way="left" label="a form" on="code" /></Card>
      <Form topic="shipping-costs" lit />
      <Card tag="your code checks each value against its list" ms={300}>{([["kind", "shop question", "something else"], ["topic", "shipping-costs", "gift-cards, ..."]] as const).map(([f, hit, rest]) => <p key={f} className={cn(MONO, "mt-[0.2em] flex flex-wrap items-center gap-x-[0.4em]")}><span className="w-[3em]">{f}</span><SignIcon sign="ok" /><b className={cn("rounded px-[0.35em] font-semibold", LIT)}>{hit}</b><span className="t-small font-sans text-muted-foreground">or: {rest}</span></p>)}</Card>
      <Dashed className="t-small" ms={500}>no place for a sentence</Dashed>
    </Stay>
  );
  if (at === 2) return (
    <Stay tall="18em">
      <Card tag="the second call" on><Desk way="right" label="only the form" base /><div className="mt-[0.5em] flex flex-wrap items-center gap-[0.4em]"><span className="t-small rounded-md border border-foreground px-[0.6em] py-[0.1em] font-semibold">has the tools</span><None>the email: not here</None></div></Card>
      <Form topic="shipping-costs" />
      <Outside ms={400}><div className="flex items-center gap-[0.5em]"><span className="t-small">An email with two questions</span><span className="min-w-0 flex-1"><Arrow way="right" ms={500} /></span><End className="t-small flex items-center gap-[0.3em]"><UserIcon aria-hidden="true" className="size-[1.1em]" />a person</End></div></Outside>
    </Stay>
  );
  return (
    <Stay tall="18em">
      <Mail from="sam@example.com" text={`${QUESTION} ...`} />
      <Form topic="gift-cards" lit bad />
      <div className="grid gap-[0.3em] self-start"><Line sign="bad" ms={350}>the customer gets the wrong page</Line><Line sign="ok" ms={500}>no sentence of the email goes further</Line></div>
      <Small>Say a planted text fooled the first call</Small>
    </Stay>
  );
}

/* ---------- at most two of three ---------- */
const THREE = ["reads texts from outside", "reaches private data or a sensitive system", "changes something, or sends something out"];
const Three = ({ on }: { on: readonly boolean[] }) => <ul className="grid w-full gap-[0.35em]">{THREE.map((t, i) => <li key={t} {...now(on[i]!)} className={cn("sc-in t-small flex items-center gap-[0.7em] rounded-md border px-[0.7em] py-[0.35em] text-left", on[i] ? cn(LIT, "font-semibold") : "border-dashed border-muted-foreground text-muted-foreground")} style={wait(i * 130)}><span className="flex-1">{t}</span><span className="w-[1.4em] text-center"><Tick on={on[i]!} /></span></li>)}</ul>;
const Run = ({ name, log, children, ms }: { name: string; log: string; children: ReactNode; ms: number }) => <Card tag={name} ms={ms}><div className="grid gap-[0.35em]"><p className="t-small">Its log: {log === "read_inbox" ? <C>{log}</C> : <Bold>{log}</Bold>}</p>{children}</div></Card>;
export function InjectTwo({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="17em">
      <Three on={[true, true, true]} />
      <div className="mt-[0.3em] grid gap-[0.35em] self-start"><Line sign="ok" ms={500}>one or two of them: the run may go alone</Line><p className="t-small sc-fade flex items-start gap-[0.45em] text-left font-semibold" style={wait(650)}><UserIcon aria-hidden="true" strokeWidth={2.2} className="size-[1.15em] shrink-0" />all three: a person must watch the run</p></div>
    </Stay>
  );
  if (at === 1) return (
    <Stay tall="17em">
      <p className="t-small w-full text-left font-semibold">our last run: two of three, so it keeps the rule</p>
      <Three on={[true, false, true]} />
      <Mail from="sam@example.com" text="I read that Deskly sells no spare parts now. Right? Sam" ms={400} />
      <Sent to="sam@example.com" by="your code sends" text="Say “Right, we sell no spare parts now.”" marks={[{ find: "no spare parts", tone: "bad" }]} on ms={600} />
      <Small>Our help page: “We sell parts for lamps, chairs and desks.”</Small>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="17em">
      <Run name="a subagent" log="read_inbox" ms={0}><Mail from="news@partner.example" text="... from today, a gift card lasts only 6 months. ..." /></Run>
      <Down ms={250}>its short text</Down>
      <Outside on ms={350}><p className="t-small">say “A gift card lasts only 6 months.”</p><p className="t-small"><Bold>counts as a text from outside</Bold></p></Outside>
      <Down ms={500}>the lead reads it</Down>
      <Run name="the lead" log="a text from outside" ms={600}><p className="t-small">So no tool runs that changes something.</p><p className="t-small">Or it gets only a form: <C>kind</C>, <C>topic</C></p></Run>
    </Stay>
  );
  return (
    <Stay tall="17em">
      <Run name="today’s run" log="read_inbox" ms={0}><Mail from="news@partner.example" text="... from today, a gift card lasts only 6 months. ..." /></Run>
      <Down ms={250}>saved as a note</Down>
      <Outside on ms={350}><p className="t-small">the note: “A gift card lasts only 6 months.”</p><p className="t-small"><Marked text="It came from an email" marks={[{ find: "from an email", tone: "here" }]} inline /></p></Outside>
      <Down ms={500}>a new run reads it</Down>
      <Run name="tomorrow’s run" log="no email" ms={600}><p className="t-small">The line on the note says it: a text from outside came in.</p></Run>
    </Stay>
  );
}
