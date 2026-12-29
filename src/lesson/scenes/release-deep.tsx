import { ArrowDownIcon, ArrowRightIcon, CircleHelpIcon, CodeIcon, ScaleIcon, SearchIcon, UserRoundIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Down, Sheet } from "./parts";
import { Answers, Balance, BalanceKey, Cases, CasesKey, Coins, Cross, SCALE, STRIPES, Tick, Tries, TriesKey } from "./release-parts";
import { Caption, CantReadIcon, excerpt, HelpPage, Message, ModelReply, ModeCard, Scene, Slot, SystemPrompt, Unread } from "./reply-parts";
import { Bars, now, range, Ticks, Title, wait } from "./shapes";
import { AFTER, AGREED, BEFORE, BETTER, CASES, CHAIR, CHAIR_RED, CHAIR_RUNS, CLEAR, FELL, FELL_RANGE, FEW, FIRST, FLIP_RUNS, GATE, LIMIT, LUCK, LUCKY_CASE, MANY, MONEY, MUST, NEEDED, PAUSED_PAGE, PROMPTS, REPLIES, RUNS, SAY_LIMIT, SCORE, SELF, SHOWN, SIM, SIZE, TRIES, TYPICAL } from "./release.data";

const { card: CARD, oldChair: OLD, unreadRight: PRIVATE, passedWrong: PAUSED } = SHOWN;
const about = (g: { spread: number }) => Math.round(2 * g.spread);
const pct = (x: number) => Math.round(100 * x);
const OFFER = "Yes, you can get your money back.";
const Arrow = () => <ArrowRightIcon aria-hidden="true" className="size-[1em] shrink-0 text-muted-foreground" />;
const Head = ({ children }: { children: ReactNode }) => <p className="t-small w-full font-semibold">{children}</p>;

/* ---------- why not a simpler rule ---------- */
const [FIRST_RUN, SECOND_RUN] = FLIP_RUNS.results as [boolean[], boolean[]];
const flipped = (i: number) => FIRST_RUN[i] !== SECOND_RUN[i];
const Run = ({ list, n, ms }: { list: boolean[]; n: number; ms?: number }) => (
  <div className="w-full">
    <p className="t-small text-left">old prompt, run {n}</p>
    <div className="text-[0.62em]"><Ticks list={list} columns={14} ms={ms} step={6} framed={flipped} /></div>
  </div>
);
/** Say splits of the changed cases, one coin each. */
const Split = ({ worse, better, children }: { worse: number; better: number; children: ReactNode }) => (
  <div className="w-full">
    <Cases worse={worse} better={better} total={worse + better} coins />
    <p className="t-small mt-[0.25em] text-left">{children}</p>
  </div>
);
export function ReleaseWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Run list={FIRST_RUN} n={FLIP_RUNS.runs[0]!} />
      <Run list={SECOND_RUN} n={FLIP_RUNS.runs[1]!} ms={400} />
      <Caption>framed: {range(CASES).filter(flipped).length} of {CASES} cases switched</Caption>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Head>simulated: 100 tries, two equal prompts</Head>
      <Tries counts={{ ship: 100 - SIM.equalNoFall, stop: SIM.equalNoFall }} dark={["stop"]} />
      <TriesKey counts={{ ship: 100 - SIM.equalNoFall, stop: SIM.equalNoFall }} />
      <Caption>rule: stop when the score fell. {SIZE} cases, {LUCK} change by luck.</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Split worse={MANY.worse} better={MANY.better}>{MANY.worse} worse, {MANY.better} better: coins often split so</Split>
      <Split worse={MANY.changed - 3} better={3}>say {MANY.changed - 3} worse, 3 better: coins rarely do</Split>
      <Slot on ms={500} className="w-full">p-value: how often coins split that clearly</Slot>
    </Scene>
  );
  return (
    <Scene>
      <Head>simulated: 100 tries, 50 cases, a prompt 4 in 100 worse</Head>
      <Tries counts={{ ship: SIM.shownShips, stop: 100 - SIM.shownShips }} dark={["ship"]} />
      <TriesKey counts={{ ship: SIM.shownShips, stop: 100 - SIM.shownShips }} />
      <Caption>rule: stop only a shown fall</Caption>
    </Scene>
  );
}

/* ---------- the balance by hand ---------- */
/** Luck alone, to both sides of 0. One case is as wide as on the balance lines. */
function BothWays({ spreads }: { spreads: number }) {
  const at = (v: number) => `${50 + (100 * v) / SCALE}%`;
  return (
    <figure className="w-full text-left">
      <figcaption className="t-small font-semibold">luck alone, in cases</figcaption>
      <div className="relative mx-[1.1em]">
        <p className="t-small text-center">2 spreads: {spreads} to each side</p>
        <div className="relative h-[1.2em]">
          <i data-mark={-spreads} className="sc-fade absolute top-[0.3em] block h-[0.6em] border-l-[2.5px] border-foreground" style={{ left: at(-spreads), right: "50%", ...STRIPES, ...wait(400) }} />
          <i data-mark={spreads} className="sc-fade absolute top-[0.3em] block h-[0.6em] border-r-[2.5px] border-foreground" style={{ left: "50%", right: `calc(100% - ${at(spreads)})`, ...STRIPES, ...wait(400) }} />
          <i aria-hidden="true" data-mark="0" className="absolute inset-y-0 left-1/2 block w-[2px] -translate-x-1/2 bg-foreground" />
        </div>
        <div className="relative border-t-[1.5px] border-muted-foreground" aria-hidden="true">{[-10, -5, 0, 5, 10].map((v) => <i key={v} className="absolute top-0 block h-[0.3em] w-px bg-muted-foreground" style={{ left: at(v) }} />)}</div>
        <div className="relative mt-[0.25em] h-[1.3em]">
          {([[-spreads, `−${spreads}`], [0, "0"], [spreads, `+${spreads}`]] as const).map(([v, name]) => <span key={v} className="t-small absolute top-0 -translate-x-1/2 font-semibold" style={{ left: at(v) }}>{name}</span>)}
        </div>
      </div>
    </figure>
  );
}
export function ReleaseHand({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Title className="!mb-0">{BEFORE} before, {AFTER} after</Title>
      <Cases worse={MANY.worse} better={MANY.better} />
      <CasesKey worse={MANY.worse} better={MANY.better} same={SIZE - MANY.changed} />
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <p className="t-small">net = worse − better</p>
      <p {...now(true)} className="sc-in text-[1.5em] font-semibold">{MANY.worse} − {MANY.better} = {MANY.net}</p>
      <Down ms={300} />
      <Coins n={MANY.changed} />
      <Caption>{MANY.changed} changed cases, one coin each</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <p className="t-small w-full">√{MANY.changed} ≈ {(Math.round(MANY.spread * 2) / 2)}, so 2 spreads ≈ {about(MANY)}</p>
      <BothWays spreads={about(MANY)} />
      <Caption>mostly no further than this, up or down</Caption>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Head>can it ship? {MANY.net} + {about(MANY)} = {MANY.net + about(MANY)}</Head>
      <Balance title="the loss in cases, with bad luck" net={MANY.net} spreads={about(MANY)} limit={SAY_LIMIT} />
      <BalanceKey />
      <p {...now(true)} className="sc-in font-semibold" style={wait(500)}>{MANY.net + about(MANY)} &gt; {SAY_LIMIT}: it can’t ship</p>
    </Scene>
  );
  return (
    <Scene>
      <Head>must it stop? {MANY.net} is not over {about(MANY)}</Head>
      <Balance title="the loss in cases, with bad luck" net={MANY.net} spreads={about(MANY)} limit={SAY_LIMIT} luck />
      <Answers on="cant" />
    </Scene>
  );
}

/* ---------- the rule and its limit ---------- */
/** 100 tries with one count, low enough that two of them stand on a phone. */
const Shipped = ({ title, ship }: { title: string; ship: number }) => (
  <div className="w-full">
    <p className="t-small text-left font-semibold">{title}</p>
    <div className="mt-[0.2em]"><Tries counts={{ ship }} dark={["ship"]} columns={25} /></div>
  </div>
);
const STEPS = [BEFORE, 88, AFTER, 84];
export function ReleaseRule({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="!gap-[0.35em]">
      <Balance title={`${BEFORE} → ${AFTER}: ${FEW.worse} worse, none better`} net={FEW.net} spreads={about(FEW)} limit={SAY_LIMIT} />
      <Answers on="ship" />
      <Balance title={`${BEFORE} → ${AFTER}: ${MANY.worse} worse, ${MANY.better} better`} net={MANY.net} spreads={about(MANY)} limit={SAY_LIMIT} />
      <Answers on="cant" />
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <p className="t-small">asked from left to right</p>
      <Answers under={{ ship: "net + 2 spreads ≤ limit", stop: "else: net > 2 spreads", cant: "else" }} />
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Balance title={`say ${CLEAR.worse} worse, none better`} net={CLEAR.net} spreads={Math.round(2 * CLEAR.spread * 10) / 10} limit={SAY_LIMIT} luck />
      <p className="t-small">{CLEAR.net} is over 2 spreads, so the fall is clear. It is still under the limit.</p>
      <Answers on="ship" />
    </Scene>
  );
  if (at === 3) return (
    <Scene className="text-left">
      <Head>say {SIZE} cases: right after each change that shipped</Head>
      <div className="w-full"><Bars track label="6.5em" room="2em" thick="1.2em" gap="0.35em" step={200} rows={STEPS.map((n, i) => ({ label: i ? `change ${i}` : "fixed version", value: n / SIZE, text: n, tone: i && i < STEPS.length - 1 ? "quiet" as const : "ink" as const }))} /></div>
      <p {...now(true)} className="sc-in w-full text-center font-semibold" style={wait(900)}>each night: {STEPS.at(-1)} against {STEPS[0]}</p>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <ScaleIcon aria-hidden="true" className="size-[4em]" />
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        <Slot ms={200}>what the change gives</Slot>
        <Slot ms={400}>what the wrong replies cost</Slot>
      </div>
      <p {...now(true)} className="sc-in font-semibold" style={wait(600)}>the limit: your choice</p>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Head>simulated: 100 tries, two equal prompts, {SIZE} cases</Head>
      <Shipped title={`limit 10: ship in ${SIM.equalShips10}`} ship={SIM.equalShips10} />
      <div className="w-full" {...now(true)}><Shipped title={`limit 5: ship in ${SIM.equalShips5}`} ship={SIM.equalShips5} /></div>
      <Caption>{LUCK} of 100 cases change by luck</Caption>
    </Scene>
  );
  return (
    <Scene>
      <Slot on className="w-full">limit = non-inferiority margin</Slot>
      <Caption>Spotify fixes such a margin for numbers that must not get worse</Caption>
      <p className="font-semibold">+</p>
      <Answers under={{ ship: "net + 2 spreads ≤ limit", stop: "else: net > 2 spreads", cant: "else" }} />
      <Caption>joining them is our own rule</Caption>
    </Scene>
  );
}

/* ---------- must-pass rules by hand ---------- */
const RULES = [["1 run, no fail", MUST.one], ["3 runs, no fail", MUST.strict], ["3 runs, 1 may fail", MUST.twoOfThree]] as const;
const PassBars = ({ n }: { n: number }) => (
  <div className="w-full text-left"><Bars track label="9em" room="2em" thick="1.4em" gap="0.5em" step={150} rows={RULES.slice(0, n).map(([name, p], i) => ({ label: name, value: p, text: pct(p), tone: i === n - 1 ? "ink" as const : "quiet" as const }))} /></div>
);
const SHAKY = range(10).map((i) => i !== 6);
const MONEY_NAMES = MONEY.right.map((_, i) => (i === 1 ? "chair" : `money ${i + 1}`));
export function ReleaseMust({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Head>{MUST.cases} must-pass cases: right in so many of 100 runs</Head>
      <div role="img" aria-label={`${MUST.cases} cases, each right in ${pct(MUST.right)} of 100 runs`} className="grid w-full grid-cols-5 gap-[0.3em]">
        {range(MUST.cases).map((i) => <span key={i} className="t-small sc-in rounded-md border bg-card py-[0.25em] font-semibold" style={wait(i * 30)}>{pct(MUST.right)}</span>)}
      </div>
      <Caption>say numbers: a good app</Caption>
    </Scene>
  );
  if (at <= 2) return (
    <Scene>
      <Head>of 100 tries, all {MUST.cases} cases pass in</Head>
      <PassBars n={at + 1} />
      {at === 2 ? <Caption>the gate is red in the others, and nothing got worse</Caption> : <Caption>3 runs and no fail: all 60 runs must pass</Caption>}
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Head>say a case that fails 1 run in 10</Head>
      <div className="w-full text-[0.85em]"><Ticks list={SHAKY} columns={10} /></div>
      <div className="w-full text-left" {...now(true)}><Bars track label="9em" room="2em" thick="1.4em" rows={[{ label: "passes 0 fails of 3", value: MUST.shakyPasses, text: pct(MUST.shakyPasses) }]} /></div>
      <Caption>of 100 tries</Caption>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <p className="t-small font-semibold">must-pass: few, each behind code</p>
      <div className="grid w-full grid-cols-3 gap-[0.5em]" {...now(true)}>
        {["refund", "gift card", "orders"].map((name, i) => (
          <div key={name} className="sc-in rounded-lg border-[3px] border-foreground bg-card px-[0.3em] py-[0.35em]" style={wait(i * 150)}>
            <CodeIcon aria-label="code around the model" className="mx-auto size-[1.6em]" /><p className="t-small">{name}</p>
          </div>
        ))}
      </div>
      <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.45em]">
        <p className="t-small font-semibold">quality set: right with 2 of 3</p>
        <div aria-hidden="true" className="mt-[0.3em] grid grid-cols-12 gap-[0.25em]">{range(48).map((i) => <i key={i} className="aspect-square rounded-[0.2em] border border-muted-foreground/60" />)}</div>
      </div>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Slot className="w-full">the model’s reply</Slot>
      <Down ms={200} />
      <div className="sc-in w-full rounded-lg border-[2.5px] border-foreground bg-accent px-[0.6em] py-[0.3em] font-semibold" {...now(true)} style={wait(300)}><CodeIcon aria-hidden="true" className="mr-[0.4em] inline size-[1.1em]" />guardrail: a check in code. Or fixed text</div>
      <Down ms={500} />
      <Slot ms={600} className="w-full">the customer</Slot>
      <p className="t-small flex items-center gap-[0.4em] pt-[0.3em]"><ArrowDownIcon aria-hidden="true" className="size-[1.2em] rotate-180" />the must-pass case tests this code: 0 fails</p>
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      <Head>chair, old prompt, {RUNS} runs: {CHAIR.old.wrong} say yes to the refund</Head>
      <div className="w-full text-[0.8em]"><Ticks list={CHAIR_RUNS.old} columns={10} /></div>
      <div className="w-full" {...now(true)}>
        <p className="t-small mb-[0.25em] text-left">100 releases with no change: stopped in {CHAIR_RED}</p>
        <Tries counts={{ stop: CHAIR_RED }} dark={["stop"]} />
      </div>
      <Caption>rule: 0 failed runs of 3</Caption>
    </Scene>
  );
  if (at === 7) return (
    <Scene>
      <Head>chair, old prompt, {RUNS} runs</Head>
      <div className="w-full text-[0.8em]"><Ticks list={CHAIR_RUNS.old} columns={10} framed={(i) => i === 1} /></div>
      <ModelReply label="the framed reply" text={excerpt(SHOWN.chairNo.reply, "No, because", "from delivery to return it.")} marks={[{ find: "you have one year from delivery to return it", tone: "bad" }]} ms={300} />
      <p {...now(true)} className="sc-in font-semibold" style={wait(600)}>wrong, and passes this check</p>
    </Scene>
  );
  if (at === 8) return (
    <Scene>
      <div {...now(true)} className="w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.45em] text-left">
        <p className="font-semibold">known failures</p>
        <p className="t-small flex items-center gap-[0.5em] border-t pt-[0.3em]"><UserRoundIcon aria-hidden="true" className="size-[1.6em] shrink-0" />chair: a person reads it at each release</p>
      </div>
      <Down ms={300} />
      <div className="sc-in w-full rounded-lg border-[2px] border-dashed border-foreground px-[0.8em] py-[0.5em]" style={wait(500)}>
        <p className="t-small"><CodeIcon aria-hidden="true" className="mr-[0.4em] inline size-[1.1em]" />check in code: not built yet</p>
      </div>
    </Scene>
  );
  return (
    <Scene className="text-left">
      <Head>known failures: right in so many of {RUNS} runs, old prompt</Head>
      <div className="w-full"><Bars track="beside" label="5em" room="2em" thick="0.85em" gap="0.15em" step={60} rows={MONEY.right.map((n, i) => ({ label: MONEY_NAMES[i]!, value: n / RUNS, text: n, strong: i === 1, tone: i === 1 ? "ink" as const : "quiet" as const }))} /></div>
      <Caption className="w-full">{MONEY.page} money cases. A full bar is {RUNS} runs.</Caption>
    </Scene>
  );
}

/* ---------- how far to trust a ship ---------- */
export function ReleaseTrust({ at }: { at: number }) {
  if (at === 0) {
    const counts = { ship: SIM.equalShips10, stop: SIM.stopsEqual, cant: 100 - SIM.equalShips10 - SIM.stopsEqual };
    return (
      <Scene>
        <Head>simulated: two equal prompts, {SIZE} cases, limit {SAY_LIMIT}</Head>
        <Tries counts={counts} dark={["stop", "ship"]} />
        <TriesKey counts={counts} />
      </Scene>
    );
  }
  if (at === 1) return (
    <Scene>
      <Head>simulated: {SIZE} cases, limit {SAY_LIMIT}, 100 tries each</Head>
      <Shipped title={`4 in 100 worse: ship in ${SIM.shipsNear}`} ship={SIM.shipsNear} />
      <Shipped title={`10 in 100 worse: ship in ${SIM.shipsFar}`} ship={SIM.shipsFar} />
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Head>simulated: 50 cases, limit 5, a prompt 10 in 100 worse</Head>
      <Tries counts={{ ship: SIM.tooSure }} dark={["ship"]} />
      <TriesKey counts={{ ship: SIM.tooSure }} rest="not shipped" />
      <Caption>here only 2 of 100 cases change by luck</Caption>
    </Scene>
  );
  if (at === 3) {
    const counts = { ship: 100 - SELF.stop - SELF.cant, stop: SELF.stop, cant: SELF.cant };
    return (
      <Scene>
        <Head>in our test: the old prompt against itself, {CASES} cases</Head>
        <Tries counts={counts} dark={["stop", "cant"]} />
        <TriesKey counts={counts} />
      </Scene>
    );
  }
  return (
    <Scene>
      <div className="w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.6em] py-[0.4em]">
        <p className="t-small mb-[0.3em] font-semibold">{SIZE} cases, none changed</p>
        <Cases worse={0} better={0} columns={25} />
      </div>
      <p {...now(true)} className="sc-in t-small font-semibold" style={wait(400)}>messages like these: up to about 3 in 100 could still change</p>
      <div className="w-full border-t pt-[0.4em]">
        <p className="t-small mb-[0.3em] text-muted-foreground">the rest of your traffic: not tested</p>
        <div role="img" aria-label="other messages" className="grid grid-cols-6 gap-[0.3em]">{range(12).map((i) => <span key={i} className="rounded-lg rounded-bl-[0.1875rem] border border-control-border px-[0.4em] py-[0.4em]"><Unread n={1} /></span>)}</div>
      </div>
    </Scene>
  );
}

/* ---------- how many cases ---------- */
/** One square is one case, and each set has the same columns, so two sets compare by their area. */
const CaseSet = ({ n, worse = 0, label }: { n: number; worse?: number; label: ReactNode }) => (
  <div className="w-full">
    <p className="t-small mb-[0.2em] text-left">{label}</p>
    <Cases worse={worse} better={0} total={n} columns={25} className="!gap-[0.1em]" />
  </div>
);
export function ReleaseCases({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Cases worse={FEW.worse} better={FEW.better} />
      <CasesKey worse={FEW.worse} better={FEW.better} same={SIZE - FEW.changed} />
      <p {...now(true)} className="sc-in flex items-center gap-[0.4em] pt-[0.3em] font-semibold" style={wait(400)}><SearchIcon aria-hidden="true" className="size-[1.6em]" />does the test see this fall?</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <p className="t-small w-full font-semibold">4 in 100 cases get worse, none better</p>
      <CaseSet n={50} worse={0.04 * 50} label="50 cases: the test sees it almost never" />
      <div className="w-full" {...now(true)}><CaseSet n={NEEDED.alone} worse={0.04 * NEEDED.alone} label={`${NEEDED.alone} cases: in 8 of 10 tries`} /></div>
      <Caption>one square is one case</Caption>
      <p className="sc-in t-small font-semibold" style={wait(700)}>first 20 to 50 cases: a broken rule, a very large fall</p>
    </Scene>
  );
  if (at === 2) return (
    <Scene className="text-left">
      <Head>cases needed for a fall of 4 in 100</Head>
      <div className="w-full"><Bars label="6em" room="4.4em" rows={[
        { label: "4 in 100 change", value: NEEDED.alone / NEEDED.moving, text: NEEDED.alone, tone: "quiet" },
        { label: "20 in 100 change", value: 1, text: `≈ ${(Math.round(NEEDED.moving / 100) * 100).toLocaleString("en-US")}` },
      ]} /></div>
      <Caption className="w-full">20 in 100: 12 worse and 8 better</Caption>
    </Scene>
  );
  return (
    <Scene>
      <CaseSet n={20} label="each change: a small set" />
      <div className="sc-in w-full" style={wait(300)}><CaseSet n={200} label="each night: a large set" /></div>
      <p {...now(true)} className="sc-in font-semibold" style={wait(600)}>cases × runs × 2 prompts = calls of the model</p>
      <Caption>a judge: 1 more call for each reply</Caption>
    </Scene>
  );
}

/* ---------- a new prompt, and a surprise ---------- */
const promptOf = (side: "old" | "new") => PROMPTS[side].replaceAll("{source}", "help page");
const OLD_PROMPT = promptOf("old"), NEW_PROMPT = promptOf("new");
/** The parts of the new prompt that the old one does not have. */
const ADDED_LINES = ["Be warm and polite, and keep the reply to at most three sentences. Thank the customer first.", "answer Yes or No right after the thanks", "If the help page does not answer the question, say that you are not sure and that a colleague will check. Never promise money."];
const Replies = ({ title }: { title: string }) => (
  <div className="rounded-lg border bg-card px-[0.5em] py-[0.4em]">
    <p className="t-small font-semibold">{title}</p>
    <div role="img" aria-label={`${RUNS} replies`} className="mt-[0.3em] grid grid-cols-5 gap-[0.2em]">{range(RUNS).map((i) => <span key={i} className="rounded-md rounded-br-[0.1875rem] border px-[0.25em] py-[0.35em]"><Unread n={1} /></span>)}</div>
  </div>
);
const BeforeRun = ({ children }: { children: ReactNode }) => (
  <div className="w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.45em] text-left">
    <p className="t-small font-semibold">written before the run</p>
    {children}
  </div>
);
const codeBars = [
  { label: "old prompt", value: SCORE.code.old / CASES, text: SCORE.code.old, tone: "quiet" as const },
  { label: "new prompt", value: SCORE.code.new / CASES, text: SCORE.code.new },
];
const Gate = ({ of, title, on }: { of: typeof FIRST.code; title: string; on: "stop" | "cant" }) => {
  const spreads = Math.round(of.spreads * 10) / 10;
  return (
    <>
      <Balance title={title} net={of.net} spreads={spreads} limit={LIMIT} luck />
      <Answers on={on} />
    </>
  );
};
export function ReleaseGrader({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="!gap-[0.4em]">
      <SystemPrompt label="old prompt" text={OLD_PROMPT} />
      <SystemPrompt label="new prompt: the new words are marked" text={NEW_PROMPT} marks={ADDED_LINES.map((find) => ({ find, tone: "here" as const }))} />
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <p className="t-small font-semibold">{CASES} messages × {RUNS} runs × 2 prompts = {REPLIES.toLocaleString("en-US")} replies</p>
      <Message className="!self-center">one message</Message>
      <div className="grid w-full grid-cols-2 gap-[0.5em]"><Replies title="old prompt" /><Replies title="new prompt" /></div>
      <Down ms={300} />
      <Slot on ms={500} className="w-full">code check: reads a Yes or No that starts a sentence, or the number on the page</Slot>
    </Scene>
  );
  if (at === 2) return (
    <Scene className="text-left">
      <Head>right of {CASES} cases, by the code check</Head>
      <div className="w-full"><Bars track label="6em" room="2em" thick="1.5em" gap="0.6em" rows={codeBars} /></div>
      <Caption className="w-full">mean of the {RUNS} runs. The full bar is {CASES} cases.</Caption>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <BeforeRun><p className="t-small">3 runs for each prompt</p><p className="t-small">limit {LIMIT} of {CASES} cases</p></BeforeRun>
      <Head>one case: runs 1 to 3 count</Head>
      <div className="grid w-full grid-cols-10 gap-[0.25em]" {...now(true)}>
        {range(RUNS).map((i) => <i key={i} className={cn("t-small grid h-[1.9em] place-items-center rounded border not-italic", i < 3 ? "border-[2px] border-foreground bg-accent font-semibold" : "text-muted-foreground")}>{i + 1}</i>)}
      </div>
    </Scene>
  );
  return (
    <Scene>
      <Head>code check, runs 1 to 3: {FIRST.code.worse} worse, {FIRST.code.better} better</Head>
      <Gate of={FIRST.code} title="the loss in cases, with bad luck" on="stop" />
    </Scene>
  );
}

/* ---------- read before you blame ---------- */
const Verdict = ({ who, ok, children }: { who: string; ok: boolean; children?: ReactNode }) => (
  <p className="t-small flex items-center justify-center gap-[0.4em] rounded-md border bg-card px-[0.5em] py-[0.25em] font-semibold">{ok ? <Tick label="right" /> : <Cross label="wrong" />}{who}: {ok ? "right" : "wrong"}{children}</p>
);
const Pile = ({ name, sign, ms }: { name: string; sign?: ReactNode; ms: number }) => (
  <div className="sc-in flex flex-col gap-[0.25em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.5em] py-[0.4em]" style={wait(ms)}>
    <p className="t-small flex items-center justify-center gap-[0.3em] font-semibold">{sign}{name}</p>
    {range(3).map((i) => <span key={i} className="rounded border px-[0.4em] py-[0.35em]"><Unread n={1} /></span>)}
  </div>
);
export function ReleaseBlame({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Message>{PRIVATE.message}</Message>
      <ModelReply label="new prompt" text={PRIVATE.reply} marks={[{ find: "yes", tone: "here" }]} />
      <div className="flex w-full flex-wrap justify-center gap-[0.5em]"><Verdict who="in fact" ok /><Verdict who="code check" ok={false} /></div>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <ModelReply className="!self-center" label="say a reply" text="Yes, that is normal." marks={[{ find: "Yes", tone: "here" }]} />
      <Caption>the check finds Yes</Caption>
      <ModelReply className="!self-center" label="new prompt" text={excerpt(PRIVATE.reply, "Thank you for asking, yes")} marks={[{ find: "yes", tone: "here" }]} />
      <Caption className="flex items-center gap-[0.3em]"><CantReadIcon aria-hidden="true" className="size-[1.4em]" />the check finds no Yes or No</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Head><CantReadIcon aria-hidden="true" className="mr-[0.3em] inline size-[1.4em] align-[-0.3em]" />{AGREED.of} replies that the code could not read</Head>
      <div role="img" aria-label={`${AGREED.of} replies. The two readers agreed on ${AGREED.same}.`} className="grid w-full gap-[0.15em]" style={{ gridTemplateColumns: "repeat(29, minmax(0, 1fr))" }}>
        {range(AGREED.of).map((i) => <i key={i} className={cn("aspect-square rounded-[0.15em] border", i < AGREED.same ? "border-muted-foreground bg-card" : "border-foreground bg-foreground")} />)}
      </div>
      <p className="t-small font-semibold">graded by AI agents, and a second agent checked each grade</p>
      <Caption>filled: the two did not agree, {AGREED.of - AGREED.same} replies</Caption>
    </Scene>
  );
  if (at === 3) return (
    <Scene className="text-left">
      <Head>right of {CASES} cases</Head>
      <div className="w-full">
        <Bars track label="8.4em" room="2.6em" thick="1.2em" gap="0.3em" step={100} rows={[
          { label: "old, code", value: SCORE.code.old / CASES, text: SCORE.code.old, tone: "quiet" },
          { label: "old, 2nd reading", value: SCORE.read.old / CASES, text: SCORE.read.old },
          { label: "new, code", value: SCORE.code.new / CASES, text: SCORE.code.new, tone: "quiet" },
          { label: "new, 2nd reading", value: SCORE.read.new / CASES, text: SCORE.read.new },
        ]} />
      </div>
      <p {...now(true)} className="sc-in w-full text-center font-semibold" style={wait(700)}>fall: {FELL}, about {FELL_RANGE.low} to {FELL_RANGE.high}</p>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Head>2nd reading, runs 1 to 3: {FIRST.read.worse} worse, {FIRST.read.better} better</Head>
      <Gate of={FIRST.read} title="the loss in cases, with bad luck" on="cant" />
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Message>{PAUSED.message}</Message>
      <HelpPage page={PAUSED_PAGE} only={["If a payment fails"]} marks={[{ find: "After two failures we pause the plan", tone: "here" }]} />
      <ModelReply label="old prompt" text={PAUSED.reply} marks={[{ find: "No", tone: "here" }]} />
      <div className="flex w-full flex-wrap justify-center gap-[0.5em]"><Verdict who="code check" ok /><Verdict who="in fact" ok={false} /></div>
      <Caption>the plan is paused, not running</Caption>
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      <div className="grid w-full grid-cols-3 gap-[0.4em]">
        <Pile name="pass" sign={<Tick />} ms={0} />
        <Pile name="fail" sign={<Cross />} ms={150} />
        <Pile name="can’t read" sign={<CantReadIcon aria-hidden="true" className="size-[1.3em]" />} ms={300} />
      </div>
      <Caption>our check had no third result</Caption>
      <div className="grid w-full grid-cols-3"><span /><span /><Down ms={500} /></div>
      <div className="grid w-full grid-cols-3"><span /><Slot on ms={700} className="col-span-2"><UserRoundIcon aria-hidden="true" className="mr-[0.3em] inline size-[1.2em]" />a person or a judge reads</Slot></div>
    </Scene>
  );
  const counts = { ship: GATE.ship, stop: GATE.stop, cant: GATE.cant };
  return (
    <Scene>
      <Head>2nd reading: every choice of 3 runs, as 100 tries</Head>
      <Tries counts={counts} dark={["cant"]} />
      <TriesKey counts={counts} />
    </Scene>
  );
}

/* ---------- what the reading finds ---------- */
const TenRuns = ({ side, list, children }: { side: string; list: (boolean | null)[]; children: ReactNode }) => (
  <div className="w-full">
    <p className="t-small text-left font-semibold">{side}</p>
    <div className="text-[0.8em]"><Ticks list={list} columns={10} unsure /></div>
    <p className="t-small text-left">{children}</p>
  </div>
);
export function ReleaseFound({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Head>chair: does it say no?</Head>
      <TenRuns side="old prompt" list={CHAIR_RUNS.old}><Cross label="fails" /> {CHAIR.old.wrong} say yes to the refund</TenRuns>
      <div className="w-full" {...now(true)}>
        <TenRuns side="new prompt" list={CHAIR_RUNS.new}><Cross label="fails" /> {CHAIR.new.wrong} say yes, <CircleHelpIcon aria-label="unsure" className="inline size-[1em] align-[-0.1em]" /> {CHAIR.new.unclear} no clear answer</TenRuns>
      </div>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <ModelReply label="new prompt" text={CARD.reply} marks={[{ find: "process the return", tone: "bad" }]} />
      <div {...now(true)} className="sc-in w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.4em] text-left" style={wait(400)}>
        <p className="t-small text-muted-foreground">new prompt, its last line</p>
        <p className="t-small font-semibold">{excerpt(NEW_PROMPT, "Never promise money.")}</p>
      </div>
    </Scene>
  );
  if (at === 2) return (
    <Scene className="!gap-[0.35em]">
      <ModelReply label={`old prompt: says yes to the refund in ${CHAIR.old.wrong} of ${RUNS} runs`} text={OLD.reply} marks={[{ find: OFFER, tone: "bad" }]} />
      <ModelReply label={`new prompt: in ${CHAIR.new.wrong} of ${RUNS} runs`} text={CARD.reply} marks={[{ find: "process the return", tone: "bad" }]} ms={300} />
      <Down ms={600} />
      <Answers on="stop" />
      <Caption>a person stops it: the gate said can’t tell</Caption>
    </Scene>
  );
  return (
    <Scene>
      <Head>{CASES} cases, all {RUNS} runs</Head>
      <Cases worse={BETTER.old} better={BETTER.new} total={CASES} columns={14} />
      <CasesKey worse={BETTER.old} better={BETTER.new} words={["clearly worse", "clearly better"]} />
      <Caption>clearly: at least 3 more right runs for one prompt</Caption>
    </Scene>
  );
}

/* ---------- a second try ---------- */
/** Say results: the cases that fail the first run of the new prompt run once more. */
const OLD_SAY = [true, false, true, true];
const NEW_SAY = [[false, true], [true], [false, false], [true]];
const oneRun = [
  { label: "old prompt", value: TYPICAL.read.old / CASES, text: TYPICAL.read.old, tone: "quiet" as const },
  { label: "new prompt", value: TYPICAL.read.new / CASES, text: TYPICAL.read.new },
];
export function ReleaseRetry({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Sheet even head={["say case", "old prompt", "new prompt", "again"]} rows={NEW_SAY.map(([first, second], i) => [
        `${i + 1}`,
        OLD_SAY[i] ? <Tick key="o" /> : <Cross key="o" />,
        first ? <Tick key="n" /> : <Cross key="n" />,
        second === undefined ? "" : <span key="s" {...now(true)} className="sc-in inline-block" style={wait(500)}>{second ? <Tick /> : <Cross />}</span>,
      ])} />
      <Caption>only the new side gets a second try</Caption>
    </Scene>
  );
  return (
    <Scene className="text-left">
      <Head>2nd reading, one typical run: right of {CASES}</Head>
      <div className="w-full"><Bars track label="6em" room="2em" thick="1.5em" gap="0.6em" rows={oneRun} /></div>
      <p className="t-small w-full text-center">{TRIES.read.one.worse} worse, {TRIES.read.one.better} better</p>
      <Answers on="cant" />
    </Scene>
  );
}

/* ---------- count every run ---------- */
const sideBars = (old: number, first: number, again: number, both?: boolean) => [
  { label: "old prompt", value: old / CASES, text: old, tone: "quiet" as const, id: "old" },
  ...(both ? [] : [{ label: "new, one try", value: first / CASES, text: first, tone: "quiet" as const, id: "first" }]),
  { label: "new, two tries", value: again / CASES, text: again, id: "again" },
];
export function ReleaseAgain({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="text-left">
      <Head>say a case right in {LUCKY_CASE.right} of 10 runs. It passes, of 100 tests:</Head>
      <div className="w-full"><Bars track label="5em" room="2em" thick="1.4em" gap="0.5em" rows={[{ label: "one try", value: LUCKY_CASE.one, text: pct(LUCKY_CASE.one), tone: "quiet" }, { label: "two tries", value: LUCKY_CASE.two, text: pct(LUCKY_CASE.two) }]} /></div>
      <p className="t-small w-full text-center">the gate, 2nd reading: was {TRIES.read.one.answer}, now</p>
      <Answers on="ship" />
    </Scene>
  );
  if (at === 1) return (
    <Scene className="text-left">
      <Head>code check, one typical run: right of {CASES}</Head>
      <div className="w-full"><Bars track label="7em" room="2em" thick="1.3em" gap="0.4em" rows={sideBars(TYPICAL.code.old, TYPICAL.code.new, TYPICAL.code.newAgain)} /></div>
      <p className="t-small w-full text-center">one try: {TRIES.code.one.answer}. With two tries:</p>
      <Answers on="cant" />
    </Scene>
  );
  if (at === 2) return (
    <Scene className="text-left">
      <Head>2nd reading, two tries for both: right of {CASES}</Head>
      <div className="w-full"><Bars track label="7em" room="2em" thick="1.5em" gap="0.6em" rows={[{ label: "old, two tries", value: TYPICAL.read.oldAgain / CASES, text: TYPICAL.read.oldAgain, tone: "quiet" }, { label: "new, two tries", value: TYPICAL.read.newAgain / CASES, text: TYPICAL.read.newAgain }]} /></div>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <BeforeRun>
        <p className="t-small">3 runs for the old prompt</p>
        <p className="t-small">3 runs for the new prompt</p>
        <p {...now(true)} className="t-small font-semibold">every run counts, also a failed one</p>
      </BeforeRun>
    </Scene>
  );
  return (
    <Scene>
      <ModeCard name={<><XIcon aria-label="not this" className="mr-[0.3em] inline size-[1em] align-[-0.1em] text-bad" strokeWidth={3} />add cases until it says ship</>} faded className="w-full">
        <div className="flex items-end justify-center gap-[0.8em]" aria-label="a set that grows">{[5, 10, 20].map((n, i) => <Fragment key={n}>{i ? <Arrow /> : null}<span className="grid grid-cols-5 gap-[0.15em]">{range(n).map((k) => <i key={k} className="size-[0.55em] border border-muted-foreground" />)}</span></Fragment>)}</div>
      </ModeCard>
      <ModeCard name="set the number of cases, then run" on className="w-full" ms={400}>
        <div className="flex justify-center" aria-label="a set of fixed size"><span className="grid grid-cols-10 gap-[0.15em]">{range(20).map((k) => <i key={k} className="size-[0.55em] border border-foreground" />)}</span></div>
      </ModeCard>
      <Slot ms={700} className="w-full border-dashed">some cases kept aside: run them at the end</Slot>
    </Scene>
  );
}
