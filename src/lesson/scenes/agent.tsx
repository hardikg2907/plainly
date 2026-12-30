import { Fragment } from "react";
import { cn } from "@/lib/utils";
import { FORTY, PICKS } from "./agent.data";
import { OFF, StepChart } from "./agent-chart";
import { C, Card, Small } from "./json-parts";
import { Message } from "./reply-parts";
import { wait } from "./shapes";
import { CallLine, Chat, Dashed, MONO, ResultLine, Round, SignIcon, Stay } from "./tool-parts";

const { packed } = PICKS;
const LIT = "border-[1.5px] border-foreground bg-accent";

/* ---------- the problem ---------- */
export function AgentProblem({ at }: { at: number }) {
  if (at === 0) return (
    <Stay tall="19em">
      <Round moves={[
        { kind: "ask", text: "“On which day does my desk come?”", count: 1 },
        { kind: "reply", text: <C>my_orders()</C> },
        { kind: "ask", text: "everything + result", count: 2 },
        { kind: "reply", text: <C>get_order(order: "D-36914")</C> },
        { kind: "ask", text: "everything + result", count: 3 },
        { kind: "reply", text: "the answer" },
      ]} />
      <Small>Ben’s question: 3 calls to the model. {OFF}</Small>
    </Stay>
  );
  const chat = <Chat name="Ana"><Message>{packed.message}</Message></Chat>;
  if (at === 1) return <Stay tall="19em">{chat}<Dashed ms={300}>calls to the model: ?</Dashed></Stay>;
  if (at === 2) return (
    <Stay tall="19em">
      {chat}
      <CallLine {...packed.steps[0]!.calls[0]!} />
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        {([["being packed", <C key="a">cancel_order(...)</C>, "the order is cancelled"], ["shipped", <C key="b">read_page(...)</C>, "how to send it back"]] as const).map(([status, next, what], i) => (
          <div key={status} className="sc-in flex flex-col items-center gap-[0.25em]" style={wait(200 + i * 250)}>
            <ResultLine>{status}</ResultLine><span aria-hidden="true">↓</span>
            <p className={cn("w-full rounded-lg px-[0.5em] py-[0.35em]", LIT)}>{next}<span className="t-small block">{what}</span></p>
          </div>
        ))}
      </div>
    </Stay>
  );
  if (at === 3) return (
    <Stay tall="19em">
      {chat}
      <Card tag="your code"><div className="flex items-start justify-between gap-[0.5em]"><pre className={cn(MONO, "whitespace-pre-wrap")}><b className="font-bold">if</b>{" order[\"status\"] == \"being packed\":\n    cancel_order(number)\n"}<b className="font-bold">else</b>{":\n    show_page(\"cancel-order\")"}</pre><SignIcon sign="ok" /></div></Card>
      <Small>no model decides here</Small>
    </Stay>
  );
  if (at === 4) return (
    <Stay tall="19em">
      <div className="grid w-full gap-[0.45em] text-left">
        <div className="grid grid-cols-[1fr_6.4em] items-end gap-[0.6em]"><Small>a customer writes</Small><p className="rounded-lg border bg-card py-[0.25em] text-center font-semibold">Your code</p></div>
        {([[`“${packed.message}”`, true], ["“Where is my lamp? And cancel the desk, if it is not packed yet.”", false], ["“Can I still send back a gift for my sister?”", false]] as const).map(([text, path], i) => (
          <Fragment key={text}>
          {i === 1 ? <Small>a customer writes, say</Small> : null}
          <div className="sc-in grid grid-cols-[1fr_6.4em] items-center gap-[0.6em]" style={wait(i * 200)}>
            <Message className="!max-w-full">{text}</Message>
            {path ? <p className={cn("t-small flex items-center justify-center gap-[0.3em] rounded-md py-[0.35em] font-semibold", LIT)}>a path <SignIcon sign="ok" /></p> : <p className="t-small rounded-md border-[1.5px] border-dashed border-foreground py-[0.35em] text-center font-semibold">no path</p>}
          </div>
          </Fragment>
        ))}
      </div>
    </Stay>
  );
  return (
    <Stay tall="19em">
      <StepChart counts={FORTY.steps} open={FORTY.limit} lit={at === 6} tall={16} />
      <Small>calls to the model for each of {FORTY.requests} requests. ?: not finished after 10</Small>
      {at === 6 ? <p className={cn(MONO, "sc-in rounded-md border bg-card px-[0.7em] py-[0.2em]")}>for call in range(<span className="mx-[0.15em] rounded border-[1.5px] border-dashed border-foreground px-[0.6em] font-bold">?</span>):</p> : null}
      <Small>{OFF}</Small>
    </Stay>
  );
}
