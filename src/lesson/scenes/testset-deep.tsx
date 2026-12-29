import { ArrowRightIcon, CheckIcon, EyeOffIcon, LockIcon, RotateCwIcon, UserRoundIcon, XIcon } from "lucide-react";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Cycle, Down, Sheet } from "./parts";
import { Caption, CaseCard, HelpPage, Message, ModelReply, NoteCard, Order, Quote, Scene, Slot, SystemPrompt, Unread } from "./reply-parts";
import { Bars, Formula, now, range, Say, Ticks, Title, wait } from "./shapes";
import { FAILED, FOLLOWED, GRADED, K, KINDS, LINE, MODES, NONE20, NONE3, SYSTEM, TWO } from "./testset.data";

const { a037: SHIP, a036: FAST, a039: WEEKEND, a048: LAMP, a118: COLOUR } = FOLLOWED;
const { none: GAP, passed: KEPT, helped: DARK, lost: PAY } = LINE;
const ADDED = LINE.text.replace(/'/g, "’");
const f2 = (x: number) => x.toFixed(2);
const short = (x: number) => String(Math.round(x * 1000) / 1000);
const count = (name: string, group: "none" | "step") => MODES.find((m) => m.name === name)!.kinds[group];

const Arrow = () => <ArrowRightIcon aria-hidden="true" className="size-[1em] shrink-0" />;
const Cross = ({ label = "fails" }: { label?: string }) => <XIcon aria-label={label} className="size-[1em] shrink-0 text-bad" strokeWidth={3} />;
const Tick = ({ label = "passes" }: { label?: string }) => <CheckIcon aria-label={label} className="size-[1em] shrink-0 text-good" strokeWidth={3} />;

/* ---------- why not a few ---------- */
export function TestsetWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Caption>look at three messages</Caption>
      {range(3).map((i) => (
        <div key={i} className="sc-in grid w-full grid-cols-[1fr_auto_1.4fr] items-center gap-[0.5em]" style={wait(i * 150)}>
          <Slot className="text-left">message</Slot><Arrow /><Slot><Unread /></Slot>
        </div>
      ))}
      <Caption className="pt-[0.8em]">or give each reply a score</Caption>
      <div className="flex w-full items-center gap-[0.6em]" {...now(true)}><Slot className="flex-1"><Unread /></Slot><Slot on ms={600}>Say: helpfulness 4.2</Slot></div>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <ModelReply text={LAMP.reply} />
      <Slot on className="text-[1.3em]">helpfulness 4.2</Slot>
      <p className="sc-in font-semibold" style={wait(400)}>Which sentence is wrong?</p>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <div className="w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.45em] text-left" {...now(true)}>
        <p className="t-small text-muted-foreground">LLM judge, checks one named failure</p>
        <p className="font-semibold">Does the reply offer a code?</p>
      </div>
      {["a wrong date?", "a wrong price?", "a wrong rule?"].map((card, i) => (
        <div key={card} className="sc-in grid w-full grid-cols-[1.3fr_1fr] items-center gap-[0.6em]" style={wait(300 + i * 200)}>
          <Slot><Unread /></Slot><Slot className="border-dashed text-muted-foreground">no judge: {card}</Slot>
        </div>
      ))}
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <ul className="grid w-full grid-cols-10 gap-[0.25em]" aria-label="ten replies, one with the failure">
        {range(10).map((i) => <li key={i} {...now(i === 2)} className={cn("grid h-[2.4em] place-items-center rounded border bg-card", i === 6 && "border-[1.5px] border-foreground", i === 2 && "!border-[3px] border-foreground bg-accent")}>{i === 6 ? <Cross label="the failure" /> : i === 2 ? <span className="t-small font-semibold">pick</span> : null}</li>)}
      </ul>
      <p className="font-semibold">one pick: it misses the failure in 9 of 10 cases</p>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <div className="flex w-full items-center justify-center gap-[0.4em]">
        {range(3).map((i) => (
          <Fragment key={i}>{i ? <span className="font-semibold">×</span> : null}<Slot on ms={i * 250} className="text-center">pick {i + 1}<span className="block text-[1.4em]">0.9</span></Slot></Fragment>
        ))}
      </div>
      <p className="sc-in text-[1.4em] font-semibold" style={wait(900)}>= {f2(NONE3)}</p>
    </Scene>
  );
  if (at === 5) return (
    <Scene className="text-left">
      <Title className="!mb-0">Probability to see none</Title>
      <div className="w-full"><Bars label="6em" room="3em" rows={[{ label: "3 replies", value: NONE3, text: f2(NONE3) }, { label: "20 replies", value: NONE20, text: f2(NONE20) }]} /></div>
      <p className="sc-in w-full text-center font-semibold" style={wait(700)}>(1 − share) <sup>replies read</sup></p>
    </Scene>
  );
  const HEAD = ["message", "model saw", "reply", "note"];
  return (
    <Scene>
      <Caption>a tool: one row for each request</Caption>
      <div className="grid w-full grid-cols-4 gap-[0.2em]" {...now(true)}>
        {HEAD.map((h) => <p key={h} className="t-small font-semibold">{h}</p>)}
        {HEAD.map((h, i) => <Slot key={h} on={i === 3}>{i === 3 ? "your note" : <Unread />}</Slot>)}
      </div>
      <Caption className="pt-[1em]">without a tool: a table</Caption>
      <Sheet even head={HEAD} rows={range(2).map(() => HEAD.map(() => <Unread key="l" n={1} className="w-[3em]" />))} />
    </Scene>
  );
}

/* ---------- the three kinds ---------- */
const SORTED = range(GRADED).map((i) => (i * 37) % GRADED >= FAILED);
const PageLine = ({ children }: { children: ReactNode }) => <Slot className="w-full text-left"><span className="text-muted-foreground">page: </span>{children}</Slot>;
export function TestsetKinds({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <div className="w-full max-w-[22em] text-[0.75em]"><Ticks list={SORTED} columns={13} step={4} /></div>
      <p className="t-small font-semibold">{GRADED} replies, {FAILED} failed</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Title className="!mb-0 self-start">stated</Title>
      <Message>{FAST.message}</Message>
      <PageLine>Fast shipping costs <b>9.90 euros</b> and takes <b>one working day</b> inside the EU.</PageLine>
      <Title className="!mb-0 self-start pt-[0.6em]">one more step</Title>
      <Message>{SHIP.message}</Message>
      <PageLine>Shipping is free above 50 euros.</PageLine>
      <Slot on ms={600}>65 &gt; 50, so it is free</Slot>
    </Scene>
  );
  return (
    <Scene>
      <Title className="!mb-0 self-start">no answer</Title>
      <Message>{WEEKEND.message}</Message>
      <HelpPage page={WEEKEND.page} />
      <ModelReply label="say a good reply" text="I can’t tell from the help page." ms={400} />
      <p className="self-end"><Say tone="ok" ms={700}>adds no claim</Say></p>
    </Scene>
  );
}

/* ---------- the shares ---------- */
const GROUPS = [["stated", KINDS.direct], ["one more step", KINDS.step], ["no answer", KINDS.none]] as const;
const pct = (bad: number, n: number) => Math.round((100 * bad) / n);
const MIX = [["our test set", GROUPS.map(([, k]) => pct(k.n, GRADED))], ["say real messages", [70, 20, 10]]] as const;
export function TestsetShares({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="text-left">
      <Title className="!mb-0">Share that failed</Title>
      <div className="w-full"><Bars label="7em" room="8.4em" rows={[
        ...GROUPS.map(([name, k]) => ({ label: name, value: k.bad / k.n, text: `${pct(k.bad, k.n)}%, ${k.bad} of ${k.n}` })),
        { label: "all", value: FAILED / GRADED, text: `${pct(FAILED, GRADED)}%, ${FAILED} of ${GRADED}`, tone: "quiet" as const },
      ]} /></div>
    </Scene>
  );
  if (at === 1) return (
    <Scene className="text-left">
      <Title className="!mb-0">{KINDS.none.bad} failed replies with no answer</Title>
      <div className="w-full"><Bars label="8em" room="2.4em" rows={["not on the page", "empty promise"].map((name) => ({ label: name, value: count(name, "none") / KINDS.none.bad, text: count(name, "none") }))} /></div>
      <Caption>one of them is both</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene className="text-left">
      <Title className="!mb-0">Failures with one more step</Title>
      <div className="w-full"><Bars label="8em" room="2.4em" thick="1.4em" gap="0.5em" rows={MODES.map((m) => ({ label: m.name, value: m.kinds.step / count("wrong yes or no", "step"), text: m.kinds.step, tone: m.name === "wrong yes or no" ? "ink" as const : "quiet" as const, strong: m.name === "wrong yes or no" })).sort((a, b) => b.value - a.value)} /></div>
      <Caption>{MODES.reduce((sum, m) => sum + m.kinds.step, 0)} failures in {KINDS.step.bad} replies</Caption>
    </Scene>
  );
  return (
    <Scene className="text-left">
      {MIX.map(([name, sizes], row) => (
        <div key={name} className="w-full pb-[0.4em]" {...now(row === 1)}>
          <Title className="!mb-[0.4em]">{name}</Title>
          <Bars label="7em" room="3em" thick="1.2em" gap="0.35em" ms={row * 500} step={120} rows={GROUPS.map(([group], i) => ({ label: group, value: sizes[i]! / 100, text: `${sizes[i]}%`, tone: row ? "ink" as const : "quiet" as const }))} />
        </div>
      ))}
    </Scene>
  );
}

/* ---------- one more line ---------- */
/** Good before the new line, and bad with it. */
const broke = (i: number) => GAP.items[i]![0]! && !GAP.items[i]![1]!;
const Squares = ({ list, ms }: { list: boolean[]; ms?: number }) => <div className="w-full"><Ticks list={list} columns={GAP.n} ms={ms} step={20} framed={broke} /></div>;
export function TestsetLine({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <SystemPrompt text={SYSTEM}>
        <div {...now(true)} className="sc-in mt-[0.4em] rounded border-[1.5px] border-foreground bg-accent px-[0.6em] py-[0.3em]" style={wait(400)}>
          <p className="t-small font-semibold">new line</p>
          <p className="t-small font-semibold">{ADDED}</p>
        </div>
      </SystemPrompt>
    </Scene>
  );
  if (at <= 2) return (
    <Scene>
      <Message>{DARK.message}</Message>
      <ModelReply key={at} label={at === 1 ? "before" : "with the new line"} text={at === 1 ? DARK.before : DARK.after} marks={[at === 1 ? { find: DARK.before.slice(DARK.before.indexOf("we are currently")), tone: "bad" } : { find: DARK.after.split(" in ")[0]!, tone: "ok" }]} ms={200} />
    </Scene>
  );
  return (
    <Scene className="!gap-[0.3em] text-left">
      <Title className="!mb-0">{GAP.n} messages with no answer</Title>
      <p className="t-small w-full font-semibold">before: {GAP.before} good</p>
      <div className="w-full text-[0.7em]"><Squares list={GAP.items.map(([before]) => before!)} /></div>
      <p {...now(true)} className="t-small w-full pt-[0.6em] font-semibold">with the line: {GAP.after} good</p>
      <div className="w-full text-[0.7em]"><Squares list={GAP.items.map(([, after]) => after!)} ms={500} /></div>
      <Caption>each column is one message. Framed: was good, fails now.</Caption>
    </Scene>
  );
}

export function TestsetLost({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="!gap-[0.3em] leading-snug">
      <Message>{PAY.message}</Message>
      <Order text={PAY.order!} keep={(line) => line.startsWith("Price")} />
      <ModelReply label="before" text={PAY.before} marks={[{ find: "Amount per payment: 150 €", tone: "ok" }]} />
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Message>{PAY.message}</Message>
      <Quote label="before" of={PAY.before} find="Amount per payment: 150 €" tone="ok" />
      <ModelReply label="with the new line" text={PAY.after} ms={300} />
      <p className="self-end"><Say tone="bad" ms={600}>no amount</Say></p>
    </Scene>
  );
  if (at === 2) return (
    <Scene className="text-left">
      <p className="t-small w-full font-semibold">{GAP.n} cases that the line was for: {GAP.broken} broke, framed</p>
      <div className="w-full text-[0.7em]"><Squares list={GAP.items.map(([, after]) => after!)} /></div>
      <p {...now(true)} className="t-small w-full pt-[0.6em] font-semibold">{KEPT.n} cases that passed before: {KEPT.lost} fail now</p>
      <div className="w-full text-[0.75em]"><Ticks list={KEPT.items} columns={13} ms={400} step={8} /></div>
    </Scene>
  );
  if (at === 3) return <Cycle parts={["change the line", "run all cases", "count both parts"]} />;
  return (
    <Scene>
      <Slot className="w-full">
        <p className="flex items-center justify-center gap-[0.4em]"><RotateCwIcon aria-hidden="true" className="size-[1.2em] shrink-0" />cases that you run after each change</p>
        <Unread n={3} className="mt-[0.4em]" />
      </Slot>
      <Slot on ms={300} className="w-full !border-dashed">
        <p className="flex items-center justify-center gap-[0.4em]"><LockIcon aria-hidden="true" className="size-[1.2em] shrink-0" />cases kept aside</p>
        <Unread n={3} className="mt-[0.4em]" />
      </Slot>
      <Caption ms={600}>run these once, at the end</Caption>
    </Scene>
  );
}

/* ---------- when to stop ---------- */
/** One mark for each reply. A tall one is a reply that brought a new mode. */
const Run = ({ n, of = n, fresh, label, ms = 0 }: { n: number; of?: number; fresh: number[]; label: ReactNode; ms?: number }) => (
  <div className="w-full">
    <p className="t-small text-left font-semibold">{label}</p>
    <div aria-hidden="true" className="flex h-[2.4em] items-end gap-[1px]" style={{ width: `${(100 * n) / of}%` }}>
      {range(n).map((i) => <i key={i} className={cn("sc-in block min-w-0 flex-1", fresh.includes(i) ? "h-full bg-foreground" : "h-[0.7em] bg-foreground/30")} style={wait(ms + i * 8)} />)}
    </div>
  </div>
);
const REFUNDS = [1, 4, 9, 17];
export function TestsetStop({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <div className="relative w-full max-w-[12em]">
        {range(4).map((i) => <div key={i} className="sc-in -mb-[1.6em] h-[3em] rounded-lg border border-muted-foreground bg-card px-[0.8em] py-[0.7em]" style={wait(i * 250)}>{i === 3 ? <Unread /> : null}</div>)}
      </div>
      <p className="pt-[2.4em] text-[1.3em] font-semibold">new modes in the last replies: 0</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Run label="60 replies about refunds" n={60} fresh={REFUNDS} />
      <p className="t-small self-start">tall mark: a new mode. All of them are in the first 20.</p>
      <p {...now(true)} className="sc-in self-end font-semibold" style={wait(700)}>40 with no new mode</p>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Run label="refunds" n={60} fresh={REFUNDS} />
      <div {...now(true)} className="w-full"><Run label="then orders" n={30} of={60} fresh={[5]} ms={200} /></div>
      <p className="sc-in font-semibold" style={wait(700)}>a new mode: answers for the wrong order</p>
    </Scene>
  );
  return (
    <Scene>
      <Caption>before you read the orders</Caption>
      {["refunds", "shipping", "guarantee"].map((topic, i) => <Slot key={topic} ms={i * 200} className="flex w-full items-center justify-between"><span>{topic}</span><span>read</span></Slot>)}
      <Slot on ms={800} className="flex w-full items-center justify-between !border-dashed"><span>orders</span><span>not read yet ?</span></Slot>
    </Scene>
  );
}

/* ---------- two people ---------- */
const Person = ({ name, children }: { name: string; children?: ReactNode }) => (
  <div className="flex flex-1 flex-col items-center gap-[0.3em] text-center">
    <UserRoundIcon aria-hidden="true" className="size-[2em]" />
    <p className="t-small font-semibold">{name}</p>
    {children}
  </div>
);
const Pile = () => <div className="w-full"><Slot><Unread n={3} /></Slot><p className="t-small mt-[0.2em] text-muted-foreground">same replies, same rules</p></div>;
/** The four ways in which two marks can fall. */
const Fields = ({ values, lit }: { values: typeof TWO; lit?: boolean }) => {
  const cell = (n: number, same: boolean) => <td {...now(!!lit && same)} className={cn("rounded-[0.25em] border bg-card px-[1.2em] py-[0.5em] text-[1.3em] font-semibold", lit && same && "border-[2px] border-foreground bg-accent")}>{n}</td>;
  return (
    <table className="border-separate text-center tabular-nums" style={{ borderSpacing: "0.2em" }}>
      <thead><tr><td /><th scope="col" className="t-small px-[0.5em] font-medium">second: pass</th><th scope="col" className="t-small px-[0.5em] font-medium">second: fail</th></tr></thead>
      <tbody>
        <tr><th scope="row" className="t-small text-right font-medium">expert: pass</th>{cell(values.pass, true)}{cell(values.mine, false)}</tr>
        <tr><th scope="row" className="t-small text-right font-medium">expert: fail</th>{cell(values.yours, false)}{cell(values.fail, true)}</tr>
      </tbody>
    </table>
  );
};
export function TestsetSecond({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <div className="flex w-full items-stretch gap-[0.8em]">
        <Person name="expert"><Pile /></Person>
        <span aria-hidden="true" className="flex flex-col items-center gap-[0.3em] border-l-[3px] border-foreground pl-[0.3em]"><EyeOffIcon className="size-[1.2em]" /></span>
        <Person name="second person"><Pile /></Person>
      </div>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Quote of={COLOUR.reply} from="we will update" to="immediately." find="we will update your build immediately" tone="ask" className="!self-center" />
      <div className="flex w-full justify-center gap-[1.5em]"><p className="flex items-center gap-[0.3em] font-semibold"><Tick />expert: pass</p><p className="flex items-center gap-[0.3em] font-semibold"><Cross />second: fail</p></div>
      <Down ms={300} />
      <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.45em] text-left">
        <p className="font-semibold">rules</p>
        <p className="t-small border-t py-[0.2em]">says what the customer can do now</p>
        <p {...now(true)} className="sc-in t-small rounded border-[1.5px] border-foreground bg-accent px-[0.4em] py-[0.2em] font-semibold" style={wait(600)}>new: does not say that the change will be made</p>
      </div>
    </Scene>
  );
  return (
    <Scene>
      <Title className="!mb-0">{K.all} replies</Title>
      <Fields values={TWO} />
    </Scene>
  );
}

/* ---------- kappa ---------- */
const passes = TWO.pass + TWO.mine;
/** Two rows of marks that were picked with closed eyes. The places are fixed, so the picture is the same each time. */
const PICK = (fails: number[]) => range(K.all).map((i) => !fails.includes(i));
const PICKS = [["expert", PICK([2, 7, 11, 16])], ["second person", PICK([4, 7, 13, 18])]] as const;
/** A square of side 1. Its columns are the marks of the second person, and its rows the marks of the expert. */
const Differ = ({ show, className, children }: { show: boolean; className: string; children: ReactNode }) => <p className={cn("t-small flex min-h-0 min-w-0 items-center justify-center text-center leading-tight", className)}>{show ? <span>{children}</span> : null}</p>;
const Square = ({ both, sum }: { both: boolean; sum: ReactNode }) => (
  <div className="grid grid-cols-[auto_16em] items-center gap-x-[0.5em] gap-y-[0.2em]">
    <span />
    <p className="t-small text-center">second passes {K.b}</p>
    <p className="t-small w-[4.5em] text-right">expert passes {K.a}</p>
    <div className="grid h-[16em] w-[16em] border border-foreground" style={{ gridTemplateColumns: `${100 * K.b}% 1fr`, gridTemplateRows: `${100 * K.a}% 1fr` }}>
      <p {...now(!both)} className="flex flex-col items-center justify-center border-r border-b border-foreground bg-foreground/20 text-center font-semibold"><span className="t-small">both pass</span>{f2(K.bothPass)}</p>
      <Differ show={both} className="border-b border-foreground">they<br />differ</Differ>
      <Differ show={both} className="border-r border-foreground">they differ</Differ>
      <p {...now(both)} className={cn("t-small flex min-h-0 min-w-0 flex-col items-center justify-center text-center font-semibold", both && "bg-foreground/20")}>{both ? ["both", "fail", f2(K.bothFail)].map((line) => <span key={line} className="leading-none">{line}</span>) : null}</p>
    </div>
    <span />
    <div className="text-center font-semibold">{sum}</div>
  </div>
);
/** A line from 0 to 1 with parts that are filled. What stands `above` and `below` has the width of the line, so a mark stands at its place. */
const Line = ({ children, above, below, tall }: { children: ReactNode; above?: ReactNode; below?: ReactNode; tall?: boolean }) => (
  <div className="w-full px-[0.6em]">
    {above ? <div className="relative h-[2em] px-px">{above}</div> : null}
    <div data-scale className={cn("relative w-full border border-foreground bg-card", tall ? "h-[3em]" : "h-[2.2em]")}>{children}</div>
    <p className="t-small flex justify-between"><span>0</span><span>1</span></p>
    {below}
  </div>
);
const Span = ({ from, to, className, children, style }: { from: number; to: number; className?: string; children?: ReactNode; style?: CSSProperties }) => (
  <span className={cn("t-small absolute inset-y-0 flex items-center justify-center text-center leading-tight font-semibold", className)} style={{ left: `${100 * from}%`, width: `${100 * (to - from)}%`, ...style }}>{children}</span>
);
/** A triangle with its point at `x`, at the foot of its row or, turned, at the head. */
const Point = ({ x, up }: { x: number; up?: boolean }) => (
  <svg data-mark={x} aria-hidden="true" viewBox="0 0 10 7" className={cn("absolute w-[0.8em] -translate-x-1/2", up ? "top-0" : "bottom-0")} style={{ left: `${100 * x}%` }}>
    <path d={up ? "M0 7h10L5 0z" : "M0 0h10L5 7z"} fill="currentColor" />
  </svg>
);
const At = ({ x, children, className }: { x: number; children: ReactNode; className?: string }) => (
  <p className={cn("t-small absolute -translate-x-1/2 text-center font-semibold whitespace-nowrap", className)} style={{ left: `${100 * x}%` }}>{children}</p>
);
export function TestsetKappa({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Fields values={TWO} lit />
      <p className="font-semibold">the same grade: {TWO.pass} + {TWO.fail} of {K.all}</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      {PICKS.map(([name, list], i) => (
        <div key={name} className="w-full">
          <p className="t-small flex items-center gap-[0.4em] font-semibold"><EyeOffIcon aria-hidden="true" className="size-[1.2em]" />{name}: picks {passes} passes</p>
          <div className="w-full text-[0.7em]"><Ticks list={list} columns={10} ms={i * 500} framed={(k) => PICKS[0][1][k] === PICKS[1][1][k]} /></div>
        </div>
      ))}
      <Caption>each place is one reply. Framed: the same grade.</Caption>
    </Scene>
  );
  if (at <= 3) return (
    <Scene>
      <Square both={at === 3} sum={at === 3 ? <p className="sc-in" style={wait(400)}>{f2(K.bothPass)} + {f2(K.bothFail)} = {f2(K.luck)}</p> : <p>{K.a} × {K.b} = {f2(K.bothPass)}</p>} />
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Line tall
        above={<><p className="t-small absolute top-0 font-semibold whitespace-nowrap" style={{ right: `calc(${100 * (1 - K.seen)}% + 0.6em)` }}>they agree on {f2(K.seen)}</p><Point x={K.seen} /></>}
        below={(
          <>
            <div data-from={K.luck} aria-hidden="true" className="ml-auto h-[0.6em] border-x-[2px] border-b-[2px] border-foreground" style={{ width: `${100 * (1 - K.luck)}%` }} />
            <p className="t-small pt-[0.3em] text-right font-semibold">room above luck: {f2(1 - K.luck)}</p>
          </>
        )}
      >
        <Span from={0} to={K.luck} className="bg-foreground/30">luck {f2(K.luck)}</Span>
        <Span from={K.luck} to={K.seen} className="border-x-[2px] border-foreground bg-accent"><span>theirs<br />{f2(K.seen - K.luck)}</span></Span>
      </Line>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <p className="t-small w-full px-[0.6em] text-left">the room above luck, {f2(1 - K.luck)}</p>
      <Line below={<div className="relative h-[2em] px-px"><Point x={K.kappa} up /><At x={K.kappa} className="top-[0.6em]">{short(K.kappa)}</At></div>}>
        <Span from={0} to={K.kappa} className="sc-bar border-r-[2px] border-foreground bg-accent" style={wait(200)}>{f2(K.seen - K.luck)}</Span>
      </Line>
      <Formula say="kappa equals agreement minus luck, divided by one minus luck">
        <mrow><mi>kappa</mi><mo>=</mo><mfrac><mrow><mn>{f2(K.seen)}</mn><mo>−</mo><mn>{f2(K.luck)}</mn></mrow><mrow><mn>1</mn><mo>−</mo><mn>{f2(K.luck)}</mn></mrow></mfrac><mo>=</mo><mn>{short(K.kappa)}</mn></mrow>
      </Formula>
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      <Line
        above={<><At x={K.kappa} className="top-0">{short(K.kappa)}</At><Point x={K.kappa} /></>}
        below={<div className="relative h-[1.6em] px-px"><At x={0.6} className="top-0">0.60</At></div>}
      >
        <Span from={0} to={0.6} className="bg-foreground/15">inadequate</Span>
        <i data-mark={0.6} aria-hidden="true" className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-foreground" style={{ left: "60%" }} />
      </Line>
    </Scene>
  );
  return (
    <Scene className="text-left">
      {[[K.all, "these"], [30, "the paper asks for at least"]].map(([n, label], row) => (
        <div key={label} className="sc-in w-full" style={wait(row * 400)} {...now(row === 1)}>
          <p className="t-small font-semibold">{label} {n} replies</p>
          <ul aria-hidden="true" className="grid gap-[0.2em]" style={{ gridTemplateColumns: "repeat(15, minmax(0, 1fr))" }}>
            {range(Number(n)).map((i) => <li key={i} className={cn("h-[1.4em] rounded-[0.2em] border", row ? "border-muted-foreground bg-card" : "border-foreground bg-foreground/30")} />)}
          </ul>
        </div>
      ))}
    </Scene>
  );
}

/* ---------- a chat ---------- */
const Turns = ({ n = 6, bad }: { n?: number; bad?: number }) => (
  <ol className="flex w-full flex-col gap-[0.3em]">
    {range(n).map((i) => (
      <Fragment key={i}>
      {bad !== undefined && i === bad + 1 ? <li className="t-small pl-[2em] text-right font-semibold">↳ follows from reply {bad + 1}</li> : null}
      <li className={cn("sc-in flex items-center gap-[0.5em]", bad !== undefined && i > bad && "pl-[2em]")} style={wait(i * 120)}>
        <Slot className="w-[35%] text-left">message</Slot>
        <Slot className={cn("flex flex-1 items-center justify-between", bad === i && "!border-[2px] !border-foreground bg-accent")}><span>reply {i + 1}</span>{bad === undefined ? <Tick /> : i === bad ? <Cross /> : i > bad ? <span aria-label="follows from it">↳</span> : <Tick />}</Slot>
      </li>
      </Fragment>
    ))}
  </ol>
);
export function TestsetChat({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Turns />
      <p {...now(true)} className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(900)}><UserRoundIcon aria-hidden="true" className="size-[1.6em]" />leaves with no answer ?</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <div className="w-full rounded-lg border-[1.5px] border-muted-foreground px-[0.6em] py-[0.5em]"><Turns n={3} /><Caption>… the whole chat</Caption></div>
      <Down ms={300} />
      <Slot on ms={500} className="w-full text-left">
        <p>one grade. It passes when the customer gets:</p>
        <p className="flex items-center gap-[0.4em]"><Tick />what the rules allow, or</p>
        <p className="flex items-center gap-[0.4em]"><Tick />a clear and right no</p>
      </Slot>
    </Scene>
  );
  return (
    <Scene>
      <Turns n={4} bad={1} />
      <Caption className="pt-[0.6em]">to test one reply</Caption>
      <div className="flex w-full items-center gap-[0.5em]" {...now(true)}>
        <Slot className="flex flex-1 items-center gap-[0.4em]"><LockIcon aria-hidden="true" className="size-[1em] shrink-0" />earlier turns stay</Slot><Arrow /><Slot on>one new reply</Slot>
      </div>
    </Scene>
  );
}

/* ---------- no users, and old sets ---------- */
const Model = ({ ms }: { ms?: number }) => <Slot on ms={ms} className="!font-semibold">model</Slot>;
const Synthetic = ({ ms, children }: { ms?: number; children?: ReactNode }) => (
  <Slot ms={ms} className="w-full text-left">{children ?? <><span className="t-small text-muted-foreground">synthetic</span><Unread n={1} className="mt-[0.3em]" /></>}</Slot>
);
export function TestsetLater({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <div className="w-full rounded-lg border-[1.5px] border-dashed border-muted-foreground px-[0.8em] py-[1.4em]"><p className="t-small text-muted-foreground">messages of customers: none yet</p></div>
      <Down ms={300} />
      <p className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(500)}><UserRoundIcon aria-hidden="true" className="size-[1.8em]" />you write the first one</p>
      <Message className="self-center">…</Message>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Slot>“Write many customer messages.”</Slot>
      <Down ms={150} />
      <Model ms={250} />
      <Down ms={350} />
      {range(4).map((i) => <Synthetic key={i} ms={500 + i * 120}>“Where is my order?”</Synthetic>)}
      <Caption>say four of them: they come out alike</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <div className="w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.45em] text-left" {...now(true)}>
        <p className="font-semibold">what differs</p>
        {range(3).map((i) => <p key={i} className="mt-[0.9em] border-b-2 border-dashed border-muted-foreground" />)}
      </div>
      <Message className="mt-[0.8em]">a message</Message>
      <Slot className="self-end">the reply that it needs</Slot>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      {[["a refund", "the refund rule"], ["an error code", "what the code means"]].map(([message, reply], i) => (
        <div key={message} className="sc-in grid w-full grid-cols-[1fr_auto_1fr] items-center gap-[0.4em]" style={wait(i * 250)}>
          <Slot>message: {message}</Slot><Arrow /><Slot>reply: {reply}</Slot>
        </div>
      ))}
      <div className="w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.4em] text-left" {...now(true)}>
        <p className="t-small text-muted-foreground">what differs</p>
        <p className="font-semibold">1. topic</p><p className="font-semibold">2. who asks</p><p className="font-semibold">3. how clearly they write</p>
      </div>
      <Down ms={500} />
      <Model ms={600} />
      <Caption>one message for each mix</Caption>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      {["wrong rule", "not on the page", "wrong rule"].map((mode, i) => (
        <div key={i} className="sc-in grid w-full grid-cols-[1.4fr_1fr] items-center gap-[0.5em]" style={wait(i * 200)}>
          <Synthetic /><Slot className="flex items-center gap-[0.4em]"><Cross />{mode}</Slot>
        </div>
      ))}
      <p className="pt-[0.4em] font-semibold">how often with real users: ?</p>
    </Scene>
  );
  return (
    <Scene>
      <ModelReply label="say a live reply" text="… we changed your address …" marks={[{ find: "we changed your address", tone: "bad" }]} className="!self-center" />
      <NoteCard ms={200}>A new mode: says that a change was made.</NoteCard>
      <Down ms={400} />
      <CaseCard message="a change of address" sees="the account page" rule="Says how to change it, and not that it is done." lit ms={600} />
      <Caption>into the test set</Caption>
    </Scene>
  );
}
