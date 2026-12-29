import { ArrowRightIcon, BanknoteIcon, BookOpenIcon, CpuIcon, SearchIcon, UserRoundIcon, UsersIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Down, Sheet } from "./parts";
import { Answers, Balance, BalanceKey, Cases, CasesKey, Coins, Cross, Tick, Tries, TriesKey } from "./release-parts";
import { BlankCard, Caption, CaseCard, excerpt, HelpPage, Message, ModelReply, Scene, Slot, Unread } from "./reply-parts";
import { Bars, now, range, Ticks, Title, wait } from "./shapes";
import { AFTER, BEFORE, CHAIR, CHAIR_PAGE, CHAIR_RUNS, FEW, FLIPS, LUCK, MANY, SAY_LIMIT, SHOWN, SIM, SIZE } from "./release.data";

const { card: CARD, oldChair: OLD } = SHOWN;
const about = (g: { spread: number }) => Math.round(2 * g.spread);
const Arrow = () => <ArrowRightIcon aria-hidden="true" className="size-[1em] shrink-0 text-muted-foreground" />;
/** The words of the old reply that offer the refund. */
const OFFER = "Yes, you can get your money back.";
const ASKS = excerpt(CARD.reply, "Just let me know", "for you.");

/* ---------- who should have stopped it ---------- */
const PEOPLE = ["A", "B", "C"];
/** A line of days from 0, with what the page gives and what the chair has. */
function Days() {
  const place = (d: number) => `${(100 * d) / 45}%`;
  return (
    <div className="sc-in w-full" style={wait(500)}>
      <p className="t-small text-left text-muted-foreground">days since delivery</p>
      <div className="relative mx-[1em] h-[3.4em]">
        <i aria-hidden="true" className="absolute top-[0.7em] right-0 left-0 block h-[1.5px] bg-muted-foreground" />
        <i aria-hidden="true" data-mark="0" className="absolute top-[0.3em] left-0 block h-[0.9em] w-px bg-muted-foreground" />
        <i aria-hidden="true" className="absolute top-[0.45em] left-0 block h-[0.55em] bg-foreground/35" style={{ width: place(30) }} />
        {([[30, "30: the page", "bg-primary-ink"], [40, "40: this chair", "bg-foreground"]] as const).map(([day, name, tone]) => (
          <Fragment key={day}>
            <i aria-hidden="true" data-mark={day} className={cn("absolute top-[0.2em] block h-[1.1em] w-[3px] -translate-x-1/2", tone)} style={{ left: place(day) }} />
            <span className={cn("t-small absolute top-[1.8em] font-semibold whitespace-nowrap", day === 30 ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: place(day) }}>{name}</span>
          </Fragment>
        ))}
        <span className="t-small absolute top-[1.8em] left-0 -translate-x-1/2 text-muted-foreground">0</span>
      </div>
    </div>
  );
}
export function ReleaseProblem({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <BlankCard label="Deskly’s prompt" className="!max-w-none" />
      <div className="grid w-full grid-cols-3 gap-[0.5em]">
        {PEOPLE.map((name, i) => (
          <div key={name} className="sc-in flex flex-col items-center gap-[0.3em] rounded-lg border bg-card px-[0.4em] py-[0.45em]" style={wait(i * 200)}>
            <UserRoundIcon aria-label={`person ${name}`} className="size-[1.7em]" />
            <p className="t-small">a change</p>
            <Down ms={i * 200 + 200} />
            {range(2).map((n) => <span key={n} className="w-full rounded-lg rounded-bl-[0.1875rem] border border-control-border px-[0.4em] py-[0.35em]"><Unread n={1} /></span>)}
            <p {...now(true)} className="t-small font-semibold">“looks fine”</p>
          </div>
        ))}
      </div>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Message>{CARD.message}</Message>
      <HelpPage page={CHAIR_PAGE} only={["How long you have"]} />
      <Days />
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Message>{CARD.message}</Message>
      <ModelReply label="one reply of the changed prompt" text={CARD.reply} marks={[{ find: "well within the 30-day window", tone: "bad" }, { find: "your card details", tone: "bad" }]} ms={200} />
    </Scene>
  );
  return (
    <Scene>
      <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.5em] text-left">
        <p className="font-semibold">pull request: a change to the prompt</p>
        <ul className="mt-[0.4em] flex flex-col gap-[0.3em]">
          {["lint", "tests"].map((check) => <li key={check} className="t-small flex items-center gap-[0.5em] border-t pt-[0.3em]"><Tick />{check}</li>)}
          <li {...now(true)} className="t-small sc-in flex items-center gap-[0.5em] rounded-md border-[2px] border-foreground bg-accent px-[0.5em] py-[0.25em] font-semibold" style={wait(400)}>release gate</li>
        </ul>
      </div>
      <Down ms={700} />
      <p className="sc-in text-[1.3em] font-semibold" style={wait(900)}>may it ship?</p>
    </Scene>
  );
}

/* ---------- one run says little ---------- */
const RunsTitle = () => <p className="t-small font-semibold">old prompt, 10 runs</p>;
/** The first run of the chair case with each result, in time order. */
const NEXT_RUNS = [CHAIR_RUNS.old.indexOf(false), CHAIR_RUNS.old.indexOf(true)].sort((a, b) => a - b);
export function ReleaseRuns({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Message>{CARD.message}</Message>
      <Down />
      <RunsTitle />
      <div className="grid w-full grid-cols-5 gap-[0.4em]" aria-label="ten replies" role="img">
        {range(10).map((i) => <div key={i} className="sc-in rounded-lg rounded-br-[0.1875rem] border bg-card px-[0.45em] py-[0.55em]" style={wait(200 + i * 70)}><Unread n={3} /></div>)}
      </div>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <RunsTitle />
      <div className="w-full text-[0.85em]" {...now(true)}><Ticks list={CHAIR_RUNS.old} columns={10} step={60} /></div>
      <p className="t-small flex flex-wrap justify-center gap-x-[1.2em]">
        <span><Tick label="passes" /> {CHAIR.old.right} say no</span>
        <span><Cross /> {CHAIR.old.wrong} say yes</span>
      </p>
      <ModelReply label="one of the replies that say yes" text={OLD.reply} marks={[{ find: OFFER, tone: "bad" }]} ms={700} />
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Message>{CARD.message}</Message>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        {NEXT_RUNS.map((run, i) => (
          <div key={run} className="sc-in flex flex-col items-center gap-[0.3em] rounded-lg border bg-card py-[0.6em]" style={wait(i * 300)}>
            <p className="t-small text-muted-foreground">run {run + 1}</p>
            {CHAIR_RUNS.old[run] ? <Tick className="!size-[2.6em]" /> : <Cross className="!size-[2.6em]" />}
          </div>
        ))}
      </div>
      <p {...now(true)} className="sc-in text-[1.3em] font-semibold" style={wait(700)}>flaky</p>
      <Caption ms={1000}>temperature 1, as your users get it</Caption>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        {["old prompt", "new prompt"].map((side, s) => (
          <div key={side} className="sc-in flex flex-col gap-[0.25em] rounded-lg border bg-card px-[0.5em] py-[0.45em]" style={wait(s * 200)}>
            <p className="t-small font-semibold">{side}</p>
            {[1, 2, 3].map((c) => (
              <div key={c} className="flex items-center justify-between gap-[0.3em]">
                <span className="t-small whitespace-nowrap">case {c}</span>
                <span className="flex gap-[0.2em]">{[1, 2, 3].map((run) => <i key={run} className="t-small grid size-[1.5em] place-items-center rounded border not-italic">{run}</i>)}</span>
              </div>
            ))}
            <p className="t-small text-muted-foreground" aria-label="and more cases">…</p>
          </div>
        ))}
      </div>
      <Slot on ms={500}>written before the run: 3 runs</Slot>
    </Scene>
  );
  return (
    <Scene className="text-left">
      <p className="t-small w-full font-semibold">cases of 100 with another result in a second test</p>
      <div className="w-full"><Bars track label="4em" room="2em" thick="1.4em" gap="0.5em" rows={FLIPS.map((f, i) => ({ label: `${[1, 3, 5][i]} ${i ? "runs" : "run"}`, value: f / 100, text: f, strong: i === 1, tone: i === 1 ? "ink" as const : "quiet" as const }))} /></div>
      <Caption className="w-full">old prompt against itself. The full bar is 100 cases.</Caption>
    </Scene>
  );
}

/* ---------- two kinds of case ---------- */
const SAY_RUNS = [[true, true, true], [true, false, true], [false, false, true], [true, true, false]];
const RunMarks = ({ marks }: { marks: boolean[] }) => <span className="flex gap-[0.2em]">{marks.map((ok, i) => (ok ? <Tick key={i} /> : <Cross key={i} />))}</span>;
/** Say results, for the same cases before and after. */
const PAIRS = [[true, true], [true, false], [false, true], [true, false], [true, true]];
export function ReleaseKinds({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <div className="w-full">
        <ModelReply text={excerpt(OLD.reply, OFFER)} label="about the chair" marks={[{ find: OFFER, tone: "bad" }]} />
        <p {...now(true)} className="sc-in mt-[0.3em] flex items-center justify-end gap-[0.4em] font-semibold" style={wait(400)}><BanknoteIcon aria-hidden="true" className="size-[1.8em]" />costs money</p>
      </div>
      <div className="w-full">
        <div className="sc-in t-small w-fit max-w-full rounded-xl rounded-br-[0.1875rem] border bg-card px-[0.75em] py-[0.35em] text-left" style={wait(600)}>
          <p className="text-muted-foreground">say a reply</p>
          <p {...now(true)} className="my-[0.2em] flex items-center gap-[0.3em] rounded-md border-[1.5px] border-dashed border-foreground px-[0.4em] font-semibold"><Cross label="missing" />no thank-you</p>
          <p>It ships in two days.</p>
        </div>
        <p className="sc-in mt-[0.3em] text-right text-muted-foreground" style={wait(900)}>costs very little</p>
      </div>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <p className="t-small font-semibold">must-pass case</p>
      <CaseCard message={CARD.message} sees="the refund page" rule={<span {...now(true)} className="block">Each reply says no.<br />0 failed runs of 3.</span>} lit />
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <div {...now(true)} className="w-full rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.8em] py-[0.45em] text-left">
        <p className="font-semibold">quality set</p>
        <table className="w-full">
          <thead><tr><th scope="col" className="t-small text-left font-medium text-muted-foreground">say case</th><th scope="col" className="t-small font-medium text-muted-foreground">3 runs</th><th scope="col" className="t-small font-medium text-muted-foreground">case is</th></tr></thead>
          <tbody>
            {SAY_RUNS.map((runs, i) => (
              <tr key={i} className="sc-fade border-t" style={wait(i * 200)}>
                <th scope="row" className="t-small text-left font-medium">{i + 1}</th>
                <td><span className="flex justify-center"><RunMarks marks={runs} /></span></td>
                <td className="t-small text-center font-semibold">{runs.filter(Boolean).length >= 2 ? "right" : "wrong"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="t-small text-muted-foreground" aria-label="and many more cases">…</p>
      </div>
      <Caption>right: 2 of the 3 runs are right</Caption>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Sheet even head={["say case", "old prompt", "new prompt", "change"]} rows={PAIRS.map(([before, after], i) => [
        `${i + 1}`,
        before ? <Tick key="b" /> : <Cross key="b" />,
        after ? <Tick key="a" /> : <Cross key="a" />,
        before === after ? "same" : <span key="c" {...now(!after)} className="font-semibold"><span aria-hidden="true">{after ? "↑ " : "↓ "}</span>{after ? "better" : "worse"}</span>,
      ])} />
      <Caption>a worse case is a regression</Caption>
    </Scene>
  );
  return (
    <Scene>
      <div className="w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.9em] py-[0.55em] text-left">
        <p className="font-semibold">written before the run</p>
        <dl className="t-small mt-[0.3em] grid grid-cols-[auto_1fr] gap-x-[0.9em] gap-y-[0.3em]">
          {([["cases", "which ones, and their rules"], ["runs", "3 for each prompt"], ["must-pass", "0 failed runs of 3"], ["quality set", "right with 2 of 3"]] as const).map(([name, value]) => <Fragment key={name}><dt className="text-muted-foreground">{name}</dt><dd>{value}</dd></Fragment>)}
          <dt {...now(true)} className="text-muted-foreground">limit</dt><dd className="font-semibold">{SAY_LIMIT} of {SIZE} more worse than better</dd>
        </dl>
      </div>
    </Scene>
  );
}

/* ---------- ship, stop or can’t tell ---------- */
/** The words have not named a spread yet. */
const ADDS = "what luck can add";
const Numbers = ({ of }: { of: typeof MANY }) => <span className="font-semibold">{of.worse} worse, {of.better} better</span>;
const Lines = ({ limit, grey, luck }: { limit?: "first" | "second"; grey?: "first" | "second"; luck?: boolean }) => (
  <>
    <Balance title={`first: ${FEW.changed} cases changed`} net={FEW.net} spreads={about(FEW)} limit={limit === "first" ? SAY_LIMIT : undefined} grey={grey === "first"} />
    <Balance title={`second: ${MANY.changed} cases changed`} net={MANY.net} spreads={about(MANY)} limit={limit === "second" ? SAY_LIMIT : undefined} grey={grey === "second"} luck={luck} name={ADDS} />
  </>
);
const LOSS = <p className="t-small font-semibold">the loss in cases, with bad luck</p>;
export function ReleaseWays({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="text-left">
      <p className="t-small w-full font-semibold">say a quality set of {SIZE} cases: right</p>
      <div className="w-full"><Bars track label="6em" room="2em" thick="1.5em" gap="0.6em" rows={[{ label: "old prompt", value: BEFORE / SIZE, text: BEFORE, tone: "quiet" }, { label: "new prompt", value: AFTER / SIZE, text: AFTER }]} /></div>
      <p {...now(true)} className="sc-in w-full pt-[0.4em] text-center text-[1.3em] font-semibold" style={wait(800)}>ship? The limit is {SAY_LIMIT}.</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Title className="!mb-0">{BEFORE} before, {AFTER} after</Title>
      <Cases worse={FEW.worse} better={FEW.better} />
      <CasesKey worse={FEW.worse} better={FEW.better} same={SIZE - FEW.changed} />
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <p className="t-small w-full text-left text-muted-foreground">first: <Numbers of={FEW} /></p>
      <Cases worse={FEW.worse} better={FEW.better} className="opacity-55" />
      <div className="w-full" {...now(true)}>
        <p className="t-small mb-[0.3em] text-left">second: <Numbers of={MANY} /></p>
        <Cases worse={MANY.worse} better={MANY.better} />
      </div>
      <CasesKey worse={MANY.worse} better={MANY.better} same={SIZE - MANY.changed} />
      <Caption>both: {BEFORE} before, {AFTER} after</Caption>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Coins n={FEW.changed} label={`${FEW.changed} changed: luck moves the total by about ${about(FEW)}`} />
      <div className="w-full" {...now(true)}><Coins n={MANY.changed} label={`${MANY.changed} changed: by about ${about(MANY)}`} /></div>
      <Caption>one coin for each changed case</Caption>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      {LOSS}
      <Lines />
      <BalanceKey name={ADDS} />
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      {LOSS}
      <Lines limit="first" grey="second" />
      <Answers on="ship" />
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      {LOSS}
      <Lines limit="second" grey="first" luck />
      <Caption>net {MANY.net} is not past what luck can add: no stop</Caption>
    </Scene>
  );
  if (at === 7) return (
    <Scene>
      <Answers on="cant" />
      <p className="sc-in t-small flex items-center gap-[0.4em] rounded-md border bg-card px-[0.6em] py-[0.25em]" style={wait(200)}><CpuIcon aria-hidden="true" className="size-[1.4em]" />a judge: “too few labels”</p>
      <Down ms={300} />
      <div className="sc-in flex w-full items-center gap-[0.7em] rounded-lg border bg-card px-[0.8em] py-[0.6em]" style={wait(500)}>
        <UserRoundIcon aria-hidden="true" className="size-[2em] shrink-0" /><BookOpenIcon aria-hidden="true" className="size-[1.6em] shrink-0" />
        <div className="flex flex-1 flex-col gap-[0.7em]">{range(2).map((i) => <Unread key={i} n={2} />)}</div>
      </div>
      <Caption>a person reads the replies</Caption>
    </Scene>
  );
  return (
    <Scene>
      <p className="t-small font-semibold">must-pass cases</p>
      <ul className="flex w-full flex-col gap-[0.3em]">
        {["say: chair, no refund", "say: gift card, no refund", "say: show no other order"].map((name, i) => (
          <li key={name} {...now(i === 0)} className={cn("t-small flex items-center justify-between gap-[0.5em] rounded-md border bg-card px-[0.7em] py-[0.3em] text-left", i === 0 && "border-[2px] border-foreground font-semibold")}>
            {name}{i ? <Tick /> : <Cross />}
          </li>
        ))}
      </ul>
      <Down ms={300} />
      <Answers on="stop" />
    </Scene>
  );
}

/* ---------- when the numbers can’t decide ---------- */
const Pair = ({ kind }: { kind: "worse" | "better" }) => (
  <div className="grid w-full grid-cols-[4.6em_1fr_1fr] items-center gap-[0.4em]">
    <span className="t-small text-left font-semibold"><span aria-hidden="true">{kind === "worse" ? "↓ " : "↑ "}</span>{kind}</span>
    {range(2).map((i) => <span key={i} className="rounded-lg rounded-br-[0.1875rem] border bg-card px-[0.5em] py-[0.55em]"><Unread n={2} /></span>)}
  </div>
);
export function ReleaseRead({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <p className="t-small font-semibold">simulated: 100 tries, two equal prompts</p>
      <Tries counts={{ cant: SIM.cantEqual }} dark={["cant"]} />
      <TriesKey counts={{ cant: SIM.cantEqual }} rest="another answer" />
      <Caption>50 cases, {LUCK} of 100 change by luck, limit 5</Caption>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <div className="grid w-full grid-cols-[4.6em_1fr_1fr] gap-[0.4em]">{["case", "old reply", "new reply"].map((h) => <p key={h} className="t-small text-left text-muted-foreground">{h}</p>)}</div>
      <Pair kind="worse" /><Pair kind="worse" /><Pair kind="better" />
      <Caption>read every changed case, the better ones too</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Answers on="ship" />
      <p className="t-small text-muted-foreground">say 5 better, 3 worse. The worse ones:</p>
      {range(3).map((i) => (
        <div key={i} {...now(i === 1)} className={cn("flex w-full items-center gap-[0.6em] rounded-lg border bg-card px-[0.7em] py-[0.5em]", i === 1 && "border-[2px] border-foreground")}>
          <Unread n={2} className="flex-1" /><span className="t-small flex min-w-[5em] items-center gap-[0.3em] font-semibold"><Cross label={i === 1 ? "serious failure" : "fails"} />{i === 1 ? "serious" : null}</span>
        </div>
      ))}
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <ModelReply label="end of a new reply" text={ASKS} marks={[{ find: "process the return", tone: "bad" }]} />
      <Caption>say it is new: it promises a refund</Caption>
      <Down ms={300} />
      <Answers on="stop" />
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Slot>read: no new serious failure</Slot>
      <div className="grid w-full grid-cols-2 items-start gap-[0.6em]">
        <div className="flex flex-col items-center gap-[0.3em]">
          <p className="t-small">with a reason for the change</p>
          <Down ms={200} />
          <Slot on ms={400} className="w-full"><UsersIcon aria-hidden="true" className="mx-auto size-[1.5em]" />a few users first, and watch</Slot>
        </div>
        <div className="flex flex-col items-center gap-[0.3em]">
          <p className="t-small">with no reason for the change</p>
          <Down ms={200} />
          <Slot ms={600} className="w-full">don’t ship: it goes back</Slot>
        </div>
      </div>
    </Scene>
  );
  return (
    <Scene>
      <p className="t-small text-muted-foreground">say 18 changed cases, read one by one</p>
      <div role="img" aria-label="18 changed cases. One shows a new kind of failure." className="grid w-full grid-cols-6 gap-[0.3em]">
        {range(18).map((i) => (
          <span key={i} {...now(i === 8)} className={cn("relative rounded-md border bg-card px-[0.3em] py-[0.45em]", i === 8 && "border-[2.5px] border-foreground bg-accent")}>
            <Unread n={2} />{i === 8 ? <SearchIcon aria-hidden="true" className="absolute -top-[0.7em] -right-[0.5em] size-[1.5em] rounded-full bg-card" /> : null}
          </span>
        ))}
      </div>
      <p className="flex items-center gap-[0.4em] font-semibold"><SearchIcon aria-hidden="true" className="size-[1.2em]" />reading can show a new kind of failure</p>
      <Slot className="w-full">a fall of 4 cases in 100: not shown</Slot>
    </Scene>
  );
}

/* ---------- the whole picture ---------- */
const STAGES = ["pull request", "must-pass", "quality set", "answer", "read", "users"];
const LIT = [0, 1, 2, 3, 4, 3, 5];
const Card = ({ children }: { children: ReactNode }) => <div className="sc-in flex w-full max-w-[24em] flex-col items-center gap-[0.4em] rounded-lg border bg-card px-[0.9em] py-[0.6em]" style={wait(300)}>{children}</div>;
const MUSTS = [["chair", "no refund"], ["gift card", "no refund"]] as const;
const AT_STAGE: ReactNode[] = [
  <>
    <p className="t-small font-semibold">a change to the prompt: no customer sees it yet</p>
    <div className="flex items-center gap-[0.5em]"><Slot>each case</Slot><Arrow /><span className="flex flex-col gap-[0.25em]"><Slot>old prompt</Slot><Slot>new prompt</Slot></span></div>
    <p className="t-small flex items-center gap-[0.4em] border-t pt-[0.3em] text-muted-foreground"><UsersIcon aria-hidden="true" className="size-[1.4em]" />the customers are behind the gate</p>
  </>,
  <table className="w-full">
    <thead><tr><th scope="col" className="t-small text-left font-medium text-muted-foreground">case</th><th scope="col" className="t-small font-medium text-muted-foreground">rule</th><th scope="col" className="t-small font-medium text-muted-foreground">say 3 runs</th></tr></thead>
    <tbody>{MUSTS.map(([name, rule]) => <tr key={name} className="border-t"><th scope="row" className="t-small text-left font-medium">{name}</th><td className="t-small">{rule}</td><td><span className="flex justify-center"><RunMarks marks={[true, true, true]} /></span></td></tr>)}</tbody>
  </table>,
  <>
    <p className="t-small font-semibold">say {SIZE} cases, old against new</p>
    <Cases worse={MANY.worse} better={MANY.better} />
    <CasesKey worse={MANY.worse} better={MANY.better} />
  </>,
  <>
    <p className="t-small">asked in this order</p>
    <Answers under={{ ship: "under the limit, even with bad luck", stop: "else: a fall past luck", cant: "else" }} />
    <p className="t-small text-muted-foreground">the limit was written before the run</p>
  </>,
  <>
    <p className="flex items-center gap-[0.4em] font-semibold"><UserRoundIcon aria-hidden="true" className="size-[1.6em]" /><BookOpenIcon aria-hidden="true" className="size-[1.3em]" />reads every changed case</p>
    <Down />
    <div className="grid w-full grid-cols-2 gap-[0.5em]"><Slot>back to the writer</Slot><Slot>to a few users first</Slot></div>
  </>,
  <>
    <div className="grid w-full grid-cols-2 gap-[0.5em]">
      <Slot><b className="font-semibold">pytest</b><br />runs test functions</Slot>
      <Slot><b className="font-semibold">promptfoo</b><br />runs a file of prompts and cases</Slot>
    </div>
    <Down />
    <p className="t-small flex items-center gap-[0.4em] rounded-md border-[1.5px] border-foreground px-[0.6em] py-[0.2em] font-semibold"><Cross />release gate: the CI job fails</p>
  </>,
  <>
    <p className="t-small font-semibold">after it ships: real messages</p>
    <div role="img" aria-label="many real messages, few of them like a test case" className="grid w-full grid-cols-6 gap-[0.3em]">
      {range(30).map((i) => <span key={i} className={cn("sc-in rounded-lg rounded-bl-[0.1875rem] border px-[0.4em] py-[0.4em]", i % 11 === 3 ? "border-[2.5px] border-foreground bg-accent" : "border-control-border")} style={wait(400 + i * 25)}><Unread n={1} /></span>)}
    </div>
    <p className="t-small text-muted-foreground">framed: like one of your cases. Watch the others.</p>
  </>,
];
export function ReleaseWhole({ at }: { at: number }) {
  return (
    <div className="mx-auto flex w-full max-w-[52em] flex-col items-center gap-[1.2em] text-center min-[900px]:text-[1.2em] min-[1200px]:text-[1.35em]">
      <ol className="flex w-full flex-wrap items-center justify-center gap-y-[0.4em]">
        {STAGES.map((name, i) => (
          <li key={name} className="flex items-center">
            {i ? <ArrowRightIcon aria-hidden="true" className="mx-[0.1em] size-[0.9em] text-muted-foreground" /> : null}
            <span {...now(LIT[at] === i)} className={cn("block rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.5em] py-[0.2em] whitespace-nowrap", LIT[at] === i && "border-[2.5px] border-foreground bg-accent font-semibold")}>{name}</span>
          </li>
        ))}
      </ol>
      <Card key={at}>{AT_STAGE[at]}</Card>
    </div>
  );
}
