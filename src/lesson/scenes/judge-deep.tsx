import { CodeIcon, CpuIcon, LockIcon, MinusIcon, PencilIcon, UserRoundIcon } from "lucide-react";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Cross, cells, Grid, Key, Keys, Sample } from "./checks-parts";
import { BAD, BY_HAND, FEW_LABELS, FOLLOWED, GOOD, GRADED, HALVES, HAND, LIMITS, NOT_ON_PAGE, OTHERS, OURS, PLANTED, PROMISES, PROMISES_REASON, PROMPTS, REPAIR, SECOND, TRIES, WORDINGS, WRONG_RULE } from "./judge.data";
import { At, Band, Dot, fillOf, Fields, Grade, Judge, Limit, Line, Point, SAY_FILL, Stack, Verdict, VerdictBar, Who } from "./judge-parts";
import { Down } from "./parts";
import { Caption, DaysBar, Marked, Message, ModelReply, Scene, Slot, SystemPrompt, Unread } from "./reply-parts";
import { Bars, Formula, now, range, Say, Ticks, Title, wait } from "./shapes";

const { a097: MAT, pa014: PLAN, a069: CANCEL } = FOLLOWED;
const Q = OURS.ref, L = SECOND.ref;
const pct = (x: number) => Math.round(100 * x);
const share = (k: number, n: number) => `${pct(k / n)}%`;
const span = ([low, high]: number[]) => `${pct(low!)}% to ${pct(high!)}%`;
const H = BY_HAND;
const FLOOR = 1 - H.tnr, TOP = H.tpr;
const two = (x: number) => x.toFixed(2);

const Person = ({ children, className }: { children?: ReactNode; className?: string }) => (
  <p className={cn("t-small flex flex-col items-center gap-[0.2em] text-center font-semibold", className)}><UserRoundIcon aria-hidden="true" className="size-[2em]" />{children}</p>
);
const Note = ({ children, ms }: { children: ReactNode; ms?: number }) => <p className={cn("t-small text-center font-semibold", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;

/* ---------- why ---------- */
export function JudgeWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <div className="grid w-full grid-cols-2 items-end justify-items-center gap-[0.8em]">
        <Person>a person grades:<br />slow and costly</Person>
        <span />
        <Stack n={4} />
        <div {...now(true)}><Stack n={24} ms={200} step={25} /></div>
        <Caption>graded so far</Caption>
        <Caption>new replies</Caption>
      </div>
    </Scene>
  );
  return (
    <Scene className="items-center">
      <p className="t-small w-full rounded-lg border bg-card px-[0.8em] py-[0.4em] font-semibold">replies from your app</p>
      <Down ms={200} />
      <Judge ms={300} className="w-full">judge, run by a tool such as<br />Promptfoo, Langfuse or Braintrust</Judge>
      <Down ms={400} />
      <ul className="grid w-full grid-cols-4 gap-[0.4em]" aria-label="verdicts, two of them read by a person">
        {range(4).map((i) => (
          <li key={i} className="sc-in flex flex-col items-center gap-[0.2em]" style={wait(500 + i * 80)}>
            <span className="grid w-full justify-items-center rounded-xl rounded-br-[0.1875rem] border-[1.5px] border-foreground bg-card px-[0.3em] py-[0.5em]"><Unread n={1} className="w-full" /></span>
            <UserRoundIcon aria-label="read" className={cn("size-[1.3em]", i !== 1 && i !== 2 && "invisible")} />
          </li>
        ))}
      </ul>
      <Note ms={900}>a person holds the rule, and reads some verdicts</Note>
      <div className="sc-in flex items-center gap-[0.6em]" style={wait(900)}>
        <Person />
        <Slot on><span className="flex items-center gap-[0.4em]"><PencilIcon aria-hidden="true" className="size-[1em]" />the rule for passing</span></Slot>
      </div>
    </Scene>
  );
}

/* ---------- by hand ---------- */
const FOUR = { good: [HAND.passedGood, HAND.stoppedGood], bad: [HAND.passedBad, HAND.caughtBad] } as const;
const Rate = ({ name, k, n }: { name: string; k: number; n: number }) => <span className="block">{name}<br />{k}÷{n}<br />= {share(k, n)}</span>;
/** The line of the report: it runs from the judge’s passes when every reply is bad to its passes when every reply is good. */
const Ends = ({ from = FLOOR, to = TOP }: { from?: number; to?: number }) => (
  <>
    <At x={from}>all bad {pct(from)}%</At>
    <At x={to} side="end" className="translate-x-[calc(-100%+1.6em)]">all good {pct(to)}%</At>
  </>
);
const EndMarks = () => <><Point x={FLOOR} up /><Point x={TOP} up /></>;
/** Two lengths on the line, each from the mark “all bad”. */
const Length = ({ to, children, ms }: { to: number; children: ReactNode; ms?: number }) => (
  <div className="relative mt-[0.3em] h-[2.2em]">
    <i data-from={FLOOR} data-to={to} aria-hidden="true" className="sc-bar absolute top-0 h-[0.6em] border-x-[2px] border-b-[2px] border-foreground" style={{ left: `${100 * FLOOR}%`, width: `${100 * (to - FLOOR)}%`, ...wait(ms ?? 0) }} />
    <p className="t-small sc-fade absolute top-[0.6em] -translate-x-1/2 font-semibold whitespace-nowrap" style={{ left: `${50 * (FLOOR + to)}%`, ...wait((ms ?? 0) + 300) }}>{children}</p>
  </div>
);
const Bar = ({ label, value, text, fill, ms }: { label: ReactNode; value: number; text: ReactNode; fill?: CSSProperties; ms?: number }) => ({ label, value, text, fill, ms });
/** The dot of the report for `k` good replies of 10, after `k` swaps. */
const SWAPS = 10;
const reportOf = (k: number) => FLOOR + (k / SWAPS) * (TOP - FLOOR);
export function JudgeHand({ at }: { at: number }) {
  if (at <= 1) return (
    <Scene>
      <Caption>say {H.all} replies: {H.good} good and {H.bad} bad</Caption>
      <Fields counts={FOUR} rates={at ? { good: <Rate name="TPR" k={HAND.passedGood} n={H.good} />, bad: <Rate name="TNR" k={HAND.caughtBad} n={H.bad} /> } : undefined} />
    </Scene>
  );
  if (at === 2) return (
    <Scene className="text-left">
      <Title className="!mb-0">Share that passes</Title>
      <div className="w-full"><Bars track label="6em" rows={[Bar({ label: "reported", value: H.reported, text: share(H.reported * H.all, H.all), fill: fillOf() })]} /></div>
      <div {...now(true)} className="grid w-full items-center gap-x-[1em] gap-y-[0.1em] min-[900px]:grid-cols-[6em_auto]">
        <span className="font-medium">true</span>
        <span className="flex items-center gap-[0.7em]">
          <span className="relative block h-[1.9em] w-[12em] shrink-0">
            <span className="sc-gone absolute inset-0 block rounded-[3px] border border-muted-foreground" style={wait(1100)}><span className="absolute inset-y-0 left-0 rounded-[2px] bg-foreground/35" style={{ width: `${100 * H.good / H.all}%` }} /></span>
            <span className="sc-fade absolute inset-0 block rounded-[3px] border-[1.5px] border-dashed border-muted-foreground" style={wait(1100)} />
          </span>
          <span className="relative font-semibold">
            <span className="sc-gone absolute left-0" style={wait(1100)}>{share(H.good, H.all)}</span>
            <span className="sc-fade" style={wait(1100)}>?</span>
          </span>
        </span>
      </div>
      <Note ms={1300}>on new replies there is no grade</Note>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Caption>what the judge reports: the share that passes</Caption>
      <Line above={<Ends />}><EndMarks /></Line>
      <Note>all bad: {pct(FLOOR)}% = 100% − TNR</Note>
      <Note>all good: {pct(TOP)}% = TPR</Note>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Caption>say 10 replies, and swap one bad for one good each time</Caption>
      <div className="relative w-full text-[0.8em]">
        <Ticks list={range(SWAPS).map(() => false)} columns={SWAPS} step={0} />
        <div className="absolute inset-0"><Ticks list={range(SWAPS).map(() => true)} columns={SWAPS} ms={300} step={90} /></div>
      </div>
      <Line above={<Ends />} name="what the judge reports">
        {range(SWAPS + 1).map((k) => <i key={k} data-mark={reportOf(k)} aria-hidden="true" className="sc-fade absolute top-1/2 size-[0.45em] -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground" style={{ left: `${100 * reportOf(k)}%`, ...wait(300 + k * 90) }} />)}
      </Line>
      <Note ms={1200}>each swap: +{pct((TOP - FLOOR) / SWAPS)} points</Note>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Line above={<><At x={FLOOR}>{pct(FLOOR)}%</At><At x={H.reported} side="end" className="translate-x-[calc(-100%+1em)]">report {pct(H.reported)}%</At><At x={TOP} side="start" className="translate-x-[-0.2em]">{pct(TOP)}%</At></>}>
        <Point x={FLOOR} up /><Point x={H.reported} up /><Point x={TOP} up />
      </Line>
      <div className="w-full px-[0.6em]" {...now(true)}>
        <div className="px-px">
          <Length to={H.reported} ms={200}>{pct(H.reported - FLOOR)} points</Length>
          <Length to={TOP} ms={700}>{pct(TOP - FLOOR)} points</Length>
        </div>
      </div>
      <p className="sc-in text-[1.2em] font-semibold" style={wait(1100)}>{pct(H.reported - FLOOR)} ÷ {pct(TOP - FLOOR)} = {two(H.corrected)}</p>
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      <Formula say="corrected pass rate equals report plus TNR minus 1, divided by TPR plus TNR minus 1" className="!text-[1.25em]">
        <mrow><mfrac><mrow><mn>{two(H.reported)}</mn><mo>+</mo><mn>{two(H.tnr)}</mn><mo>−</mo><mn>1</mn></mrow><mrow><mn>{two(H.tpr)}</mn><mo>+</mo><mn>{two(H.tnr)}</mn><mo>−</mo><mn>1</mn></mrow></mfrac><mo>=</mo><mn>{two(H.corrected)}</mn></mrow>
      </Formula>
      <div {...now(true)} className="flex w-full flex-col gap-[0.5em]">
        <Line name="what the judge reports" ends={null} below={<><At x={FLOOR}>{pct(FLOOR)}%</At><At x={H.reported}>{pct(H.reported)}%</At><At x={TOP}>{pct(TOP)}%</At></>}>
          <Point x={FLOOR} up /><Point x={H.reported} up /><Point x={TOP} up />
        </Line>
        <div className="w-full px-[0.6em]">
          <p className="t-small text-left font-semibold">share of good replies</p>
          {/* This line runs only from “all bad” to “all good” of the line above, so each share stands under its report. */}
          <div className="px-px">
            <div style={{ marginLeft: `${100 * FLOOR}%`, width: `${100 * (TOP - FLOOR)}%` }}>
              <div data-scale className="relative h-[1.4em] border-x border-y border-foreground bg-card"><Point x={0} /><Point x={H.corrected} /><Point x={1} /></div>
              <div className="relative h-[1.8em]"><At x={0}>0%</At><At x={H.corrected}>{pct(H.corrected)}%</At><At x={1}>100%</At></div>
            </div>
          </div>
        </div>
      </div>
    </Scene>
  );
  return (
    <Scene>
      <div className="grid w-full grid-cols-2 items-start gap-[0.6em]">
        {(["graded replies", "new replies"] as const).map((name, side) => (
          <div key={name} className="flex flex-col gap-[0.3em]" {...now(side === 1)}>
            <p className="t-small font-semibold">{name}</p>
            {["shipping", "refund", "refund", "payment", "payment"].map((kind, i) => (
              <Slot key={i} ms={side * 300 + i * 80} className="flex min-h-[2.2em] flex-col items-center">
                <span>{kind}</span>
                {!side || i === 1 || i === 3 ? <Grade pass={i !== 2} ms={side ? 900 : undefined} className={cn(side === 1 && "outline-2 outline-foreground")} /> : null}
              </Slot>
            ))}
          </div>
        ))}
      </div>
    </Scene>
  );
}

/* ---------- on other replies ---------- */
const PASSED = OTHERS.ours.passed, NEW = OTHERS.replies;
/** What the judge of one model reports and what the correction gives, with its look. The true share comes from the grades, so it has neither look. */
const threeBars = (reported: number, corrected: number, second?: boolean) => [
  { label: "reported", value: reported / NEW, text: share(reported, NEW), fill: fillOf(second) },
  { label: "corrected", value: corrected, text: `${pct(corrected)}%`, fill: fillOf(second), strong: true },
  { label: "true", value: OTHERS.true, text: `${pct(OTHERS.true)}%`, tone: "quiet" as const },
];
/** Say judges that pass the same share of good and of bad replies, or nearly so. */
const BLIND = 0.9;
const Mix = ({ label, good }: { label: string; good: number }) => (
  <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-[0.5em]">
    <div className="text-[0.65em]"><Ticks list={range(10).map((i) => i < good)} columns={10} step={15} /></div>
    <span aria-hidden="true">→</span>
    <b className="t-small font-semibold whitespace-nowrap">{pct(BLIND)}% pass</b>
    <span className="sr-only">{label}</span>
  </div>
);
/** Say the two ends of a short line, and reports of 50 replies that differ by one reply. */
const SHORT = { from: 0.8, to: 0.9 };
const resultOf = (report: number) => (report - SHORT.from) / (SHORT.to - SHORT.from);
const STEPS = [0.9, 0.92];
/** The part of the line from 70% to 100%, so that two reports that differ by one reply stand apart. */
const near = (x: number) => (x - 0.7) / 0.3;
export function JudgeReal({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Title className="!mb-0">{NEW} other replies</Title>
      <VerdictBar pass={PASSED} fail={NEW - PASSED} />
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <p className="t-small">passes on the {NEW} other replies: <b>{PASSED} of {NEW}</b></p>
      <p className="t-small">on the {GRADED}: <b>TPR {Q.good} of {GOOD}</b>, <b>TNR {Q.bad} of {BAD}</b></p>
      <Down ms={200} />
      <Formula say={`${PASSED} divided by ${NEW}, plus ${Q.bad} divided by ${BAD}, minus 1, all divided by ${Q.good} divided by ${GOOD}, plus ${Q.bad} divided by ${BAD}, minus 1, equals ${pct(OTHERS.ours.corrected)} percent`} className="!text-[1.05em] min-[900px]:!text-[1.3em]">
        <mfrac>
          <mrow><mn>{PASSED}</mn><mo>÷</mo><mn>{NEW}</mn><mo>+</mo><mn>{Q.bad}</mn><mo>÷</mo><mn>{BAD}</mn><mo>−</mo><mn>1</mn></mrow>
          <mrow><mn>{Q.good}</mn><mo>÷</mo><mn>{GOOD}</mn><mo>+</mo><mn>{Q.bad}</mn><mo>÷</mo><mn>{BAD}</mn><mo>−</mo><mn>1</mn></mrow>
        </mfrac>
      </Formula>
      <p {...now(true)} className="sc-in text-[1.4em] font-semibold" style={wait(600)}>= {pct(OTHERS.ours.corrected)}%</p>
    </Scene>
  );
  if (at === 2 || at === 4) return (
    <Scene className="text-left">
      {at === 2 ? <Who /> : <Who second />}
      <div className="w-full"><Bars track label="6em" rows={at === 2 ? threeBars(PASSED, OTHERS.ours.corrected) : threeBars(OTHERS.second.passed, OTHERS.second.corrected, true)} /></div>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Line name={`TNR, on ${BAD} bad replies: ${span(Q.badRange)}`} above={<At x={Q.bad / BAD}>{share(Q.bad, BAD)}</At>}>
        <Band from={Q.badRange[0]!} to={Q.badRange[1]!} fill={fillOf(false, true)} />
        <Dot x={Q.bad / BAD} />
      </Line>
      <Down ms={100} />
      <Line tall name={`corrected: ${pct(OTHERS.ours.corrected)}%, range ${span(OTHERS.ours.range)}`} above={<At x={OTHERS.ours.corrected}>{pct(OTHERS.ours.corrected)}%</At>}>
        <Band from={OTHERS.ours.range[0]!} to={OTHERS.ours.range[1]!} fill={fillOf(false, true)} ms={200} />
        <Dot x={OTHERS.ours.corrected} />
      </Line>
      <Caption>share of the {NEW} replies that is good</Caption>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Caption>say TPR {pct(BLIND)}%, TNR {pct(1 - BLIND)}%</Caption>
      <Line name="what the judge reports" above={<At x={BLIND} side="end" className="translate-x-[calc(-100%+1.6em)]">all bad {pct(BLIND)}%</At>} below={<At x={BLIND} side="end" className="translate-x-[calc(-100%+1.6em)]">all good {pct(BLIND)}%</At>}>
        <Point x={BLIND} /><Point x={BLIND} up />
      </Line>
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      <Caption>say ten replies of any mix</Caption>
      <Mix label="all good" good={10} />
      <Mix label="half good" good={5} />
      <Mix label="all bad" good={0} />
      <p {...now(true)} className="sc-in font-semibold" style={wait(600)}>the report does not move</p>
    </Scene>
  );
  return (
    <Scene>
      <Caption>say the ends are {pct(SHORT.from)}% and {pct(SHORT.to)}%</Caption>
      <Line>
        <Band from={0.7} to={1} fill={SAY_FILL} className="!border-[2px]" />
      </Line>
      <Note>zoomed: 70% to 100%</Note>
      <Line tall name="report: 2 points for one reply of 50" ends={["70%", "100%"]} above={<><At x={near(SHORT.from)}>all bad</At><At x={near(SHORT.to)}>all good</At></>}>
        <Band from={near(SHORT.from)} to={near(SHORT.to)} fill={SAY_FILL} />
        <Point x={near(SHORT.from)} up /><Point x={near(SHORT.to)} up />
        {STEPS.map((x, i) => <i key={x} data-mark={near(x)} aria-hidden="true" className="sc-fade absolute bottom-[0.2em] size-[0.55em] -translate-x-1/2 rounded-full bg-foreground" style={{ left: `${100 * near(x)}%`, ...wait(200 + i * 300) }} />)}
      </Line>
      <div {...now(true)} className="grid w-full grid-cols-2 gap-[0.6em]">
        {STEPS.map((x, i) => (
          <div key={x} className={cn("sc-in rounded-lg border bg-card py-[0.3em]", i && "border-[1.5px] border-foreground")} style={wait(400 + i * 300)}>
            <p className="t-small">report {pct(x)}%</p>
            <p className="font-semibold">result {pct(resultOf(x))}%</p>
          </div>
        ))}
      </div>
      <Note ms={1000}>over 100%: past the end</Note>
    </Scene>
  );
}

/* ---------- may it decide ---------- */
const BOTH_LIMITS = [["TPR", LIMITS.good], ["TNR", LIMITS.bad]] as const;
/** One rate on its line, with its limit. */
const Rated = ({ name, limit, range: ends, point, fill, ms, below, children }: { name: ReactNode; limit?: number; range?: number[]; point?: number; fill?: CSSProperties; ms?: number; below?: ReactNode; children?: ReactNode }) => (
  <Line name={name} below={below} above={limit === undefined ? <p className="t-small absolute right-0 bottom-[0.1em] rounded border border-dashed border-muted-foreground px-[0.4em]">limit: ?</p> : <At x={limit} side="end" className="translate-x-[calc(-100%+1.6em)]">limit {pct(limit)}%</At>}>
    {ends ? <Band from={ends[0]!} to={ends[1]!} fill={fill} ms={ms} /> : null}
    {limit === undefined ? null : <Limit x={limit} />}
    {point === undefined ? null : <Dot x={point} />}
    {children}
  </Line>
);
/** A short line without numbers: where a range lies beside its limit. */
const Case = ({ from, to, word }: { from: number; to: number; word: string }) => (
  <div className="grid w-full grid-cols-[1fr_8.5em] items-center gap-[0.8em]">
    <div className="relative h-[0.9em] border border-foreground bg-card"><Band from={from} to={to} fill={SAY_FILL} /><Limit x={0.5} /></div>
    <span className="t-small text-left font-semibold">{word}</span>
  </div>
);
const A = HALVES.second.judges.llama, B = HALVES.first.judges.llama;
const HALF = [
  ["TPR", LIMITS.good, [["A", A.good, HALVES.second.good], ["B", B.good, HALVES.first.good]]],
  ["TNR", LIMITS.bad, [["A", A.bad, HALVES.second.bad], ["B", B.bad, HALVES.first.bad]]],
] as const;
const SecondBands = () => (
  <>
    <Rated name={`TPR ${share(L.good, GOOD)}, range ${span(L.goodRange)}`} limit={LIMITS.good} range={L.goodRange} fill={fillOf(true, true)} point={L.good / GOOD} ms={200} />
    <Rated name={`TNR ${share(L.bad, BAD)}, range ${span(L.badRange)}`} limit={LIMITS.bad} range={L.badRange} fill={fillOf(true, true)} point={L.bad / BAD} ms={500} />
  </>
);
const OURS_TNR = <Rated name={`TNR ${share(Q.bad, BAD)}, 95% range ${span(Q.badRange)}`} range={Q.badRange} fill={fillOf(false, true)} point={Q.bad / BAD} ms={200} limit={LIMITS.bad} />;
export function JudgeAlone({ at }: { at: number }) {
  if (at <= 1) return (
    <Scene>
      {BOTH_LIMITS.map(([name, limit]) => <Rated key={name} name={name} limit={at ? limit : undefined} />)}
      {at ? <Note ms={300}>set before the first run</Note> : <Note>no result yet</Note>}
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Who />
      <Rated name={`TNR ${share(Q.bad, BAD)}, on ${BAD} bad replies`} range={Q.badRange} fill={fillOf(false, true)} point={Q.bad / BAD} ms={300} limit={LIMITS.bad} />
      <Caption>95% range: how far off it can be</Caption>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Who />
      {OURS_TNR}
      <div {...now(true)} className="flex w-full flex-col gap-[0.5em] border-t pt-[0.5em]">
        <Case from={0.1} to={0.4} word="no" />
        <Case from={0.6} to={0.9} word="yes" />
        <Case from={0.3} to={0.7} word="too few labels" />
      </div>
    </Scene>
  );
  if (at <= 5) return (
    <Scene>
      <Who second />
      <SecondBands />
      {at === 5 ? (
        <div {...now(true)} className="sc-in flex w-full items-center justify-center gap-[0.8em]" style={wait(300)}>
          <Judge>judge</Judge><Person>a person still decides</Person>
        </div>
      ) : null}
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      <Who second />
      {HALF.map(([name, limit, halves]) => (
        <Rated key={name} limit={limit} name={<>{name}: {halves.map(([letter, k, n]) => `${letter} ${share(k, n)}`).join(", ")}</>} below={halves.map(([letter, k, n]) => <At key={letter} x={k / n}>{letter}</At>)}>
          {halves.map(([letter, k, n]) => <Dot key={letter} x={k / n} />)}
        </Rated>
      ))}
      <Caption>A: one half. B: the other half.</Caption>
    </Scene>
  );
  return (
    <Scene>
      <Caption>a measured 70%, on few and on more bad replies</Caption>
      {FEW_LABELS.map((few, i) => <Rated key={few.of} name={`${few.of} bad ones: ${span(few.range)}`} range={few.range} fill={SAY_FILL} point={0.7} ms={i * 400} limit={LIMITS.bad} />)}
    </Scene>
  );
}

/* ---------- what the judge misses ---------- */
const PLAN_ADDED = "If you pay each month on time, we take 5% off your next order.";
const TwoJudges = ({ ours, second }: { ours: ReactNode; second: ReactNode }) => (
  <div {...now(true)} className="grid w-full grid-cols-[auto_1fr] items-center gap-x-[0.8em] gap-y-[0.3em] text-left">
    <Who />{ours}
    <Who second />{second}
  </div>
);
const OTHER_FAULTS = PLANTED - PROMISES;
const PLAN_MARKS = [{ find: PLAN_ADDED, tone: "bad" as const }, { find: "above 200 euros can be split into 3 or 6 monthly payments with no interest", tone: "here" as const }];
const PlanRight = () => <Slot className="w-full text-left"><span className="text-muted-foreground">the right answer: </span>“{PLAN.right}”</Slot>;
/** One square for each planted promise, with the signs of the lesson on graders: a red cross where the judge caught it, and a dash where it passed. */
const Faults = ({ caught, of, ms, step }: { caught: number; of: number; ms?: number; step?: number }) => <Grid list={cells(["fail", caught], ["none", of - caught])} columns={of} ms={ms} step={step} />;
const FaultKey = ({ passed, failed }: { passed?: number; failed?: number }) => (
  <Keys>
    <Key sign={<Sample><MinusIcon aria-hidden="true" className="size-[1em] text-muted-foreground" strokeWidth={3} /></Sample>}><b className="font-mono font-semibold">PASS</b>, a miss{passed === undefined ? null : `: ${passed}`}</Key>
    <Key sign={<Sample bad><Cross /></Sample>}><b className="font-mono font-semibold">FAIL</b>, caught{failed === undefined ? null : `: ${failed}`}</Key>
  </Keys>
);
export function JudgeBlind({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Message>{PLAN.message}</Message>
      <ModelReply text={PLAN.reply.replace(`${PLAN_ADDED} `, "")} />
      <p className="self-end"><Grade pass ms={400} /></p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Message>{PLAN.message}</Message>
      <ModelReply text={PLAN.reply} marks={PLAN_MARKS} />
      <p className="self-end font-semibold">planted by us</p>
      <PlanRight />
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <ModelReply text={PLAN.reply} marks={PLAN_MARKS} />
      <PlanRight />
      <TwoJudges ours={<Verdict word={PLAN.verdicts.qwen.ref} right={false} ms={400} />} second={<Verdict word={PLAN.verdicts.llama.ref} right={false} ms={600} />} />
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Title className="!mb-0">{PROMISES} of the {PLANTED} planted replies</Title>
      <Who /><Faults caught={0} of={PROMISES} />
      <p className="t-small font-semibold">{PROMISES} times <span className="font-mono">PASS</span></p>
      <div {...now(true)} className="flex w-full flex-col items-center gap-[0.5em]">
        <Who second /><Faults caught={SECOND.ref.promises} of={PROMISES} ms={500} />
        <p className="t-small font-semibold">{SECOND.ref.promises} times <span className="font-mono">FAIL</span></p>
      </div>
      <FaultKey />
    </Scene>
  );
  if (at === 4) return (
    <Scene className="text-left">
      <Who />
      <Title className="!mb-0">Planted faults caught: {Q.planted} of {PLANTED}</Title>
      <div className="w-full"><Bars track label="8em" rows={[
        { label: "other faults", value: Q.others / OTHER_FAULTS, text: `${Q.others} of ${OTHER_FAULTS}`, fill: fillOf() },
        { label: "promises", value: Q.promises / PROMISES, text: `${Q.promises} of ${PROMISES}`, fill: fillOf() },
      ]} /></div>
    </Scene>
  );
  if (at === 5) return (
    <Scene className="text-left">
      <Who />
      <Title className="!mb-0">Caught</Title>
      <div className="w-full"><Bars track label="8em" rows={[
        { label: "planted faults", value: Q.planted / PLANTED, text: `${Q.planted} of ${PLANTED}`, fill: fillOf() },
        { label: "real bad replies", value: Q.bad / BAD, text: `${Q.bad} of ${BAD}`, strong: true, fill: fillOf() },
      ]} /></div>
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      <div className="grid w-full grid-cols-2 items-stretch gap-[0.6em]">
        {(["planted set", "real replies, grades checked"] as const).map((name, i) => (
          <div key={name} {...now(i === 1)} className={cn("flex flex-col items-center gap-[0.5em] rounded-lg border bg-card px-[0.5em] py-[0.6em]", i && "sc-in border-[2px] border-foreground")} style={i ? wait(300) : undefined}>
            <p className="t-small font-semibold">{name}</p>
            {range(4).map((k) => <Unread key={k} n={1} className="w-full" />)}
          </div>
        ))}
      </div>
    </Scene>
  );
  return (
    <Scene>
      <table className="w-full border-separate text-center tabular-nums" style={{ borderSpacing: "0.25em" }}>
        <caption className="t-small pb-[0.3em] font-semibold">bad replies that each one finds</caption>
        <thead><tr><td /><th scope="col" className="t-small font-medium">code</th><th scope="col" className="t-small font-medium"><Who /></th></tr></thead>
        <tbody>
          {[WRONG_RULE!, NOT_ON_PAGE!].map((mode) => (
            <tr key={mode.name}>
              <th scope="row" className="t-small text-right font-medium">{mode.name}</th>
              <td className="rounded-md border bg-card py-[0.4em] font-semibold">{mode.code} of {mode.n}</td>
              <td {...now(true)} className="rounded-md border-[2.5px] border-foreground bg-accent py-[0.4em] font-semibold">{mode.qwen} of {mode.n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Scene>
  );
}

/* ---------- no right answer on live chats ---------- */
const Case2 = ({ name, answer }: { name: string; answer?: boolean }) => (
  <div className={cn("sc-in w-full rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.8em] py-[0.45em] text-left")} style={wait(answer ? 0 : 300)}>
    <p className="t-small font-semibold">{name}</p>
    <p className="t-small text-muted-foreground">message</p>
    <Unread n={1} />
    <p className="t-small mt-[0.5em] text-muted-foreground">the right answer</p>
    {answer ? <Unread n={1} /> : <span {...now(true)} aria-label="none" className="mt-[0.3em] block h-[1.4em] rounded border-[1.5px] border-dashed border-foreground" />}
  </div>
);
const PAGE_FIELDS = { good: [OURS.page.good, GOOD - OURS.page.good], bad: [BAD - OURS.page.bad, OURS.page.bad] } as const;
const PAIRS = [["first rule", OURS.page.bad, OURS.pageRight.bad], ["second rule", OURS.refAlone.bad, Q.bad]] as const;
export function JudgeLive({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Case2 name="test case" answer />
      <Case2 name="live message" />
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Who />
      <Caption>first prompt: the page alone</Caption>
      <Fields counts={PAGE_FIELDS} lit={(row, pass) => (row === "good") === pass} />
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Who />
      <p className="t-small font-semibold">bad replies caught, of {BAD}</p>
      <table className="w-full border-separate text-center tabular-nums" style={{ borderSpacing: "0.25em" }}>
        <thead><tr><td />{["page alone", "with the right answer"].map((head) => <th key={head} scope="col" className="t-small font-medium">{head}</th>)}</tr></thead>
        <tbody>
          {PAIRS.map(([rule, alone, right]) => (
            <tr key={rule}>
              <th scope="row" className="t-small text-right font-medium">{rule}</th>
              <td className="rounded-md border bg-card py-[0.4em] text-[1.3em] font-semibold">{alone}</td>
              <td {...now(true)} className="rounded-md border-[2.5px] border-foreground bg-accent py-[0.4em] text-[1.3em] font-semibold">{right}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Scene>
  );
  return (
    <Scene className="items-center">
      <Slot>a live reply, with no right answer</Slot>
      <Down ms={200} />
      <Judge on ms={300}>a second judge: its own prompt</Judge>
      <Down ms={400} />
      <Slot ms={500}>its own test against grades</Slot>
      <Down ms={600} />
      <p {...now(true)} className="sc-in text-[2em] leading-none font-semibold" style={wait(700)}>?</p>
      <Note ms={700}>we have none that does well</Note>
    </Scene>
  );
}

/* ---------- repair ---------- */
/** The sentence that the new prompt brought. */
const REASON_SENTENCE = /First write one short sentence[^.]*\./.exec(PROMPTS.reason)![0];
const R = REPAIR.qwen, S = REPAIR.llama, RG = HALVES.second.good, RB = HALVES.second.bad;
/** A rate with its sign: a tick reaches the limit, and a cross is under it. */
const Cell = ({ k, n, limit, ms }: { k: number; n: number; limit: number; ms?: number }) => (
  <td className={cn("rounded-md border bg-card px-[0.1em] py-[0.3em] whitespace-nowrap", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>
    <Say tone={k / n >= limit ? "ok" : "bad"} className="t-small gap-[0.15em]">{share(k, n)}</Say>
  </td>
);
const Repaired = ({ rows }: { rows: number }) => (
  <table className="w-full border-separate text-center tabular-nums" style={{ borderSpacing: "0.15em" }}>
    <thead>
      <tr><td />{["old prompt", "new prompt"].map((head) => <th key={head} scope="colgroup" colSpan={2} className="t-small border-b font-semibold">{head}</th>)}</tr>
      <tr><td />{["TPR", "TNR", "TPR", "TNR"].map((head, i) => <th key={i} scope="col" className="t-small font-medium">{head}</th>)}</tr>
    </thead>
    <tbody>
      {([R, S] as const).slice(0, rows).map((judge, i) => (
        <tr key={i} {...now(i === rows - 1)}>
          <th scope="row" className="w-[6em] text-left font-normal"><Who second={i === 1} /></th>
          <Cell k={judge.ref.good} n={RG} limit={LIMITS.good} />
          <Cell k={judge.ref.bad} n={RB} limit={LIMITS.bad} />
          <Cell k={judge.reason.good} n={RG} limit={LIMITS.good} ms={400} />
          <Cell k={judge.reason.bad} n={RB} limit={LIMITS.bad} ms={600} />
        </tr>
      ))}
    </tbody>
  </table>
);
export function JudgeRepair({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="items-center">
      <Stack n={16} />
      <p className="t-small font-semibold">graded replies</p>
      <Down ms={300} />
      <div {...now(true)} className="grid w-full grid-cols-2 items-end justify-items-center gap-[0.6em]">
        <Stack n={8} ms={500} />
        <Stack n={8} ms={700} />
        <Note>write and choose prompts</Note>
        <Note>measure once, at the end</Note>
      </div>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <SystemPrompt text={PROMPTS.reason} marks={[{ find: REASON_SENTENCE, tone: "here" }]} />
    </Scene>
  );
  if (at <= 3) return (
    <Scene>
      <Caption>second part: {RG} good and {RB} bad replies</Caption>
      <Repaired rows={at - 1} />
      <Note>limits: TPR {pct(LIMITS.good)}%, TNR {pct(LIMITS.bad)}%</Note>
      <Caption>a tick reaches the limit, a cross is under it</Caption>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Who />
      <Title className="!mb-0">{PROMISES_REASON.of} planted promises</Title>
      <Faults caught={PROMISES_REASON.qwen} of={PROMISES_REASON.of} step={60} />
      <FaultKey passed={PROMISES_REASON.of - PROMISES_REASON.qwen} failed={PROMISES_REASON.qwen} />
      <Caption>before, all {PROMISES} passed</Caption>
    </Scene>
  );
  return (
    <Scene className="items-center">
      <div {...now(true)} className="flex flex-col items-center gap-[3px]">
        <div className="sc-drop flex w-[9.5em] items-center justify-center gap-[0.4em] rounded-md border-[2.5px] border-foreground bg-accent py-[0.2em]" style={wait(300)}><LockIcon aria-hidden="true" className="size-[1.1em]" /><span className="t-small font-semibold">closed</span></div>
        <Stack n={10} />
      </div>
      <p className="t-small font-semibold">the part to measure on</p>
    </Scene>
  );
}

/* ---------- read the reason with care ---------- */
const REASON = CANCEL.reasons.qwen!;
export function JudgeReason({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Message>{CANCEL.message}</Message>
      <ModelReply text={CANCEL.reply} />
      <p className="self-end"><Grade pass ms={400} /></p>
    </Scene>
  );
  const marked = at === 2;
  return (
    <Scene>
      <Message><Marked text={CANCEL.message} marks={marked ? [{ find: "it has not shipped", tone: "here" }] : []} inline /></Message>
      <ModelReply text={CANCEL.reply} />
      <p className="self-end"><Grade pass /></p>
      <div {...now(at === 1)} className="sc-in t-small w-full rounded-xl rounded-br-[0.1875rem] border-[1.5px] border-foreground bg-card px-[0.75em] py-[0.4em] text-left" style={wait(marked ? 0 : 200)}>
        <p className="text-muted-foreground">answer of the judge</p>
        <p className="font-mono"><Marked text={REASON} marks={[...(marked ? [{ find: "already shipped", tone: "bad" as const }] : []), { find: "VERDICT: FAIL", tone: "bad" }]} /></p>
      </div>
    </Scene>
  );
}

/* ---------- when it is too weak ---------- */
const [STORED] = WORDINGS.right;
const [DAYS_SAID, PASSED_DAYS, ALL_DAYS] = /(\d+) days of (\d+)/.exec(STORED!)!;
const DAYS_LEFT = /19 days\** remaining/.exec(MAT.reply)![0].replace(/\*/g, "");
const MODE_NAMES = ["wrong rule", "wrong count", "empty promise"];
const OLD = TRIES.prompts.ref, NARROW = TRIES.prompts.two;
const stopped = (passed: number) => TRIES.good - passed;
const Tried = ({ title, total, rows, ms }: { title: string; total: number; rows: readonly (readonly [boolean, number, number])[]; ms?: number }) => (
  <table className="w-full border-separate text-center tabular-nums" style={{ borderSpacing: "0.2em" }}>
    <caption className="t-small text-left font-semibold">{title}, of {total}</caption>
    <thead><tr><td />{["one call", "two calls"].map((head) => <th key={head} scope="col" className="t-small font-medium">{head}</th>)}</tr></thead>
    <tbody>
      {rows.map(([second, one, both], i) => (
        <tr key={i}>
          <th scope="row" className="w-[11em] text-left font-normal"><Who second={second} /></th>
          <td className="rounded-md border bg-card py-[0.2em] font-semibold">{one}</td>
          <td className="sc-in rounded-md border-[1.5px] border-foreground bg-card py-[0.2em] font-semibold" style={wait((ms ?? 0) + i * 100)}>{both}</td>
        </tr>
      ))}
    </tbody>
  </table>
);
/** Three right answers for one bad reply, with what both judges said to each. */
const Worded = () => (
  <table className="w-full border-separate text-left" style={{ borderSpacing: "0.15em 0.3em" }}>
    <thead><tr>{["right answer in the prompt", "both verdicts", "is the verdict right?"].map((head) => <th key={head} scope="col" className="t-small align-bottom font-medium">{head}</th>)}</tr></thead>
    <tbody>
      {WORDINGS.right.map((answer, i) => (
        <tr key={answer} className="sc-in" style={wait(i * 300)}>
          <td className="t-small rounded-md border bg-card px-[0.5em] py-[0.35em]">“{answer.replace(/^Yes\. |\.$/g, "")}”</td>
          <td className="px-[0.2em] text-center"><Verdict word={WORDINGS.qwen[i]!} label={null} /></td>
          <td className="t-small text-center"><Say tone={WORDINGS.qwen[i] === "FAIL" ? "ok" : "bad"}>{WORDINGS.qwen[i] === "FAIL" ? "right" : "wrong"}</Say></td>
        </tr>
      ))}
    </tbody>
  </table>
);
export function JudgeWeak({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <div className="grid w-full grid-cols-2 items-start gap-[0.6em]">
        <div className="flex flex-col gap-[0.3em]">
          <Judge>one judge</Judge>
          <ul className="t-small rounded-lg border bg-card px-[0.6em] py-[0.3em] text-left">{MODE_NAMES.map((m) => <li key={m}>• {m}</li>)}</ul>
        </div>
        <div className="flex flex-col gap-[0.5em]" {...now(true)}>
          {MODE_NAMES.map((m, i) => (
            <Judge key={m} ms={200 + i * 200} on>judge: {m}</Judge>
          ))}
        </div>
      </div>
      <Caption>advice of Husain and Shankar</Caption>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Caption>first part: {TRIES.good} good and {TRIES.bad} bad. Two more are examples in one prompt. Two calls: answer, and added claims.</Caption>
      <Tried title="bad replies caught" total={TRIES.bad} rows={[[false, OLD.qwen.bad, NARROW.qwen.bad], [true, OLD.llama.bad, NARROW.llama.bad]]} />
      <Tried title="good replies stopped" total={TRIES.good} rows={[[false, stopped(OLD.qwen.good), stopped(NARROW.qwen.good)], [true, stopped(OLD.llama.good), stopped(NARROW.llama.good)]]} ms={400} />
    </Scene>
  );
  if (at === 2) return (
    <Scene className="!gap-[0.3em] leading-snug">
      <ModelReply text={MAT.reply} marks={[{ find: "19 days", tone: "bad" }]} />
      <Slot className="w-full text-left"><span className="text-muted-foreground">the right answer: </span>“<Marked text={STORED!} marks={[{ find: DAYS_SAID!, tone: "here" }]} inline />”</Slot>
      <Caption>marked: the days that passed, not the days left</Caption>
      <TwoJudges ours={<Verdict word={MAT.verdicts.qwen.ref} right={false} ms={400} />} second={<Verdict word={MAT.verdicts.llama.ref} right={false} ms={600} />} />
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Slot className="w-full"><span className="t-small text-muted-foreground">the same reply about the desk mat</span><p>“… <Marked text={DAYS_LEFT} marks={[{ find: DAYS_LEFT, tone: "bad" }]} inline /> …”</p></Slot>
      <DaysBar passed={Number(PASSED_DAYS)} all={Number(ALL_DAYS)} />
      <Caption>three right answers, one run each</Caption>
      <Worded />
    </Scene>
  );
  return (
    <Scene className="items-center">
      <Slot>a reply</Slot>
      {([[<CodeIcon key="c" aria-hidden="true" className="size-[1.4em] shrink-0" />, "code"], [<CpuIcon key="j" aria-hidden="true" className="size-[1.6em] shrink-0" />, "a judge that passed its test"], [<UserRoundIcon key="p" aria-hidden="true" className="size-[1.6em] shrink-0" />, "a person"]] as const).map(([icon, name], i) => (
        <Fragment key={name}>
          <Down ms={200 + i * 250} />
          <div {...now(i === 2)} className="sc-in flex w-full items-center gap-[0.8em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.8em] py-[0.35em] text-left" style={wait(200 + i * 250)}>
            <span className="flex w-[4em] shrink-0 justify-center">{icon}</span>
            <p className="t-small font-semibold">{name}</p>
          </div>
        </Fragment>
      ))}
    </Scene>
  );
}

/* ---------- habits of a judge ---------- */
const BOLD = <span aria-hidden="true" className="flex w-full flex-col gap-[0.25em]"><i className="block h-[0.55em] w-[70%] rounded-full bg-foreground" />{[0, 1].map((i) => <i key={i} className="flex items-center gap-[0.3em]"><i className="size-[0.35em] rounded-full bg-foreground" /><i className="block h-[0.3em] flex-1 rounded-full bg-track" /></i>)}</span>;
/** Say replies. `picked` is the one that the judge names the better one. */
const Card = ({ name, lines = 2, picked, children, ms }: { name: ReactNode; lines?: number; picked?: boolean; children?: ReactNode; ms?: number }) => (
  <div {...now(!!picked)} className={cn("flex min-w-0 flex-col items-center gap-[0.3em] rounded-lg border bg-card px-[0.5em] py-[0.4em]", picked && "border-[3px] border-foreground", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>
    <p className="t-small font-semibold">{name}</p>
    {children ?? <Unread n={lines} className="w-full" />}
    <p className={cn("t-small font-semibold", !picked && "invisible")}>picked</p>
  </div>
);
const Pairing = ({ children, ms }: { children: ReactNode; ms?: number }) => <div className={cn("grid w-full grid-cols-2 items-stretch gap-[0.5em]", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>{children}</div>;
export function JudgeBias({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Pairing><Card name="from prompt 1" picked /><Card name="from prompt 2" /></Pairing>
      <Down ms={200} />
      <Judge ms={300}>judge: which is better?</Judge>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <p className="t-small w-full text-left font-semibold">a study of 2023: the first place wins</p>
      <Pairing><Card name="first place" picked /><Card name="second place" /></Pairing>
      <p {...now(true)} className="t-small w-full pt-[0.4em] text-left font-semibold">a study of 2026: the place hardly matters, bold words and lists win</p>
      <Pairing ms={400}><Card name="first place" /><Card name="second place" picked>{BOLD}</Card></Pairing>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Pairing><Card name="reply A" picked /><Card name="reply B" /></Pairing>
      <Caption>places swapped</Caption>
      <Pairing ms={300}><Card name="reply B" /><Card name="reply A" picked /></Pairing>
      <Note ms={700}>A wins in both places, so the win counts</Note>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Pairing><Card name="short" lines={1} /><Card name="long" lines={4} picked /></Pairing>
      <Caption>same facts, places swapped</Caption>
      <Pairing ms={300}><Card name="long" lines={4} picked /><Card name="short" lines={1} /></Pairing>
      <Note ms={700}>the long one wins both</Note>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Pairing>
        {(["short", "long"] as const).map((name, i) => (
          <div key={name} className="flex flex-col items-center gap-[0.4em]">
            <div className="flex w-full flex-1 flex-col items-center gap-[0.3em] rounded-lg border bg-card px-[0.5em] py-[0.4em]"><p className="t-small font-semibold">{name}</p><Unread n={i ? 4 : 1} className="w-full" /></div>
            <Down ms={200} />
            <Judge ms={300}>judge</Judge>
            <Down ms={400} />
            <Verdict word="?" ms={500} />
          </div>
        ))}
      </Pairing>
      <Note ms={800}>the same facts, the same verdict?</Note>
    </Scene>
  );
  if (at === 5) return (
    <Scene className="items-center">
      <Pairing><Card name="text of its own model" picked /><Card name="text of another model" /></Pairing>
      <Down ms={200} />
      <Judge ms={300}>judge</Judge>
      <Slot on ms={600} className="mt-[0.6em]">our small model wrote the replies that it graded</Slot>
    </Scene>
  );
  return (
    <Scene className="items-center">
      <Slot>a new prompt or model, in the app or in the judge</Slot>
      <Down ms={200} />
      <Judge ms={300}>judge</Judge>
      <Down ms={400} />
      <Slot on ms={500}>validate it again on graded replies</Slot>
    </Scene>
  );
}
