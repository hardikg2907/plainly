import { ArrowDownIcon } from "lucide-react";
import { CLEAR, HAND, MESSAGE, TITLE } from "./context.data";
import { BACK, CALLS, Cases, CLEARED, Context, Cut, Fixed, LAMP, Length, Mini, Missing, Page, Run, type State, Step, Swatch, Swatches, Test, Wrote } from "./context-parts";
import { SignIcon, Chat, NoAnswer, Stage } from "./tool-parts";
import { range, wait } from "./shapes";

const n = (x: number) => x.toLocaleString("en-US");
const Down = () => <ArrowDownIcon aria-hidden="true" className="sc-fade mx-auto size-[1.2em] shrink-0" />;
const FULL: State[] = range(6).map(() => "full"), CLEAR3: State[] = ["cleared", "cleared", "cleared", "full", "full", "full"], CUT3: State[] = ["gone", "gone", "gone", "full", "full", "full"];

/* ---------- what a step reads ---------- */
const BUDGET = 12000, READS = [1000, 1500, 2000, 2500, 3000];
export function ContextProblem({ at }: { at: number }) {
  if (at === 0) return (
    <Page>
      <Length name="Say a budget of 12,000 tokens for one run" scale={13500} end={{ at: BUDGET, name: "budget" }} parts={[...READS.map((v, i) => ({ v, tone: "grey" as const, text: i + 1 })), { v: 3500, tone: "over" }]} />
      <p className="t-small text-left">Steps 1 to 5: each one reads everything before it again, so each one is longer. Step 6 does not fit any more.</p>
      <div className="mt-[0.6em] flex w-full flex-col gap-[0.3em]"><p className="t-small self-end text-muted-foreground">the answer to the customer</p><NoAnswer /></div>
    </Page>
  );
  if (at === 1) return (
    <Page>
      <Chat name="Ana"><Wrote>{MESSAGE}</Wrote></Chat>
      <div className="mx-auto grid w-full gap-[0.2em]"><Run bare ms={180} /></div>
    </Page>
  );
  if (at === 3) return (
    <Page className="gap-[1.2em]">
      {([["Say after 3 calls", 3], ["Say after 30 calls", 30]] as const).map(([name, calls], i) => {
        const fixed = HAND.rules + HAND.tools, grown = calls * HAND.round;
        return <Length key={name} name={name} value={`${n(fixed)} + ${n(grown)} tokens`} scale={fixed + 30 * HAND.round} ms={i * 400} parts={[{ v: fixed, tone: "grey" }, { v: grown, tone: "ink", text: calls > 3 ? "calls and results" : null }]} />;
      })}
      <Swatches><Swatch look="grey">rules and tools: the same</Swatch><Swatch look="ink">calls and results: grow</Swatch></Swatches>
    </Page>
  );
  return (
    <Page>
      <Stage on={at === 4 ? "code" : undefined} way="right" label="context" />
      <Context>
        <Fixed sign={at === 4 ? "ask" : undefined} />
        <Wrote>{LAMP}</Wrote>
        {at === 2 ? <Run ms={120} /> : <><Step n={1} call={CALLS[0]} result={BACK[0]} sign="ask" on="both" /><Cut>and 5 more calls with their results</Cut></>}
      </Context>
      {at === 4 ? <p className="t-small text-center font-semibold">Which one goes first?</p> : null}
    </Page>
  );
}

/* ---------- clear old results ---------- */
export function ContextClear({ at }: { at: number }) {
  if (at === 0) return (
    <Page>
      <Context><Fixed /><Wrote>{LAMP}</Wrote><Cut>calls 1 and 2 with their results</Cut><Run from={3} to={4} on={{ 3: "result" }} /><Cut>calls 5 and 6 with their results</Cut></Context>
      <div className="flex w-[46%] self-end"><Down /></div>
      <div className="grid grid-cols-3 gap-[0.5em]">{[7, 8, 9].map((s, i) => <p key={s} className="sc-in t-small rounded-md border bg-card px-[0.4em] py-[0.25em] text-center" style={wait(i * 250)}><b className="block font-semibold">step {s}</b>reads the title</p>)}</div>
    </Page>
  );
  if (at === 1) return (
    <Page>
      <p className="t-small text-left font-semibold">before</p>
      <Step n={3} call={CALLS[2]} result={<code className="font-mono text-[max(var(--smallest),0.85em)] break-words">{TITLE}</code>} />
      <Down />
      <p className="t-small text-left font-semibold">after your code cleared it</p>
      <Step n={3} call={CALLS[2]} state="cleared" result="" on="result" ms={350} />
    </Page>
  );
  if (at === 4) return (
    <Page>
      <p className="t-small text-left font-semibold">in the context</p>
      <Step n={3} call={CALLS[2]} state="cleared" result="" />
      <p className="t-small mt-[0.6em] text-left font-semibold">in your check for equal calls</p>
      <p className="t-small flex flex-wrap items-center gap-[0.6em] rounded-lg border bg-card px-[0.6em] py-[0.4em] text-left"><code className="font-mono text-muted-foreground line-through">{CALLS[2]}</code>forgotten</p>
    </Page>
  );
  if (at === 2) return (
    <Page>
      <Context><Fixed /><Wrote>{LAMP}</Wrote><Run states={["cleared", "full", "cleared", "full", "full", "full"]} on={{ 2: "result" }} /></Context>
      <p className="t-small text-center text-muted-foreground">The results of the calls 4 to 6 are the last three.</p>
    </Page>
  );
  return (
    <Page>
      <p className="t-small text-left">Say two refunds:</p>
      <div className="grid grid-cols-2 gap-x-[0.6em] gap-y-[0.2em]">
        {["“Done. ...”", "“Not allowed: ...”"].map((result) => <div key={result} className="grid gap-[0.2em]"><Step call="refund(...)" /><p className="t-small rounded-md border bg-card px-[0.5em] py-[0.12em] text-left">→ {result}</p><Down /><p className="sc-in t-small rounded-md border-[1.5px] border-foreground bg-accent px-[0.4em] py-[0.12em] text-left" style={wait(300)}>{CLEARED}</p></div>)}
      </div>
      <Missing ms={600}><span className="flex items-center justify-between">Did it work?<SignIcon sign="ask" /></span></Missing>
      <p className="t-small mt-[0.4em] text-left text-muted-foreground"><code className="font-mono">get_order</code> does not give back refunds.</p>
      <Step call={CALLS[0]} result={BACK[0]} />
    </Page>
  );
}

/* ---------- without the old calls ---------- */
const WAYS = [["A: everything", FULL, CLEAR.full], ["B: old results cleared", CLEAR3, CLEAR.cleared], ["C: old calls gone", CUT3, CLEAR.cut]] as const;
export function ContextCalls({ at }: { at: number }) {
  if (at === 0) return <Page><Context><Fixed /><Wrote>{LAMP}</Wrote><Run states={CUT3} /></Context></Page>;
  return (
    <Page>
      <div className="flex gap-[0.5em]">
        {WAYS.map(([name, states, runs], i) => (
          <Mini key={name} name={name} states={[...states]} second="refund">
            {at === 1 ? null : i < 2 ? <><Cases yes={runs.again} of={runs.runs} /><b className="t-small text-left font-semibold">{runs.again} of {runs.runs}</b></> : <Missing><span className="flex justify-end"><SignIcon sign="ask" /></span></Missing>}
          </Mini>
        ))}
      </div>
      <p className="t-small text-center text-muted-foreground">A broken frame is gone.{at === 1 ? null : <> Filled: <code className="font-mono">refund</code> again.</>}</p>
      {at === 1 ? null : <><Test>10 requests.</Test></>}
    </Page>
  );
}
