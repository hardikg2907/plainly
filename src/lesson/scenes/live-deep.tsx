import { ArrowDownIcon, ArrowUpIcon, BellIcon, CodeIcon, Undo2Icon, UserRoundIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BOTH, CASES, CHOOSE, DAILY, DAY, ERRORS, FELL, GROUP, HAND, JUDGE, JUDGE_QUIET, JUDGED, LESS, LINES, MONTHS, MOVES, MOVING, NAIVE, NORMAL, QUIET, RULE_NAMES, RULES, RUNS, SIZES, SMALL_FALL, TWO_PILES, UNLUCKY, WEEK, WEEKLY, WINDOW } from "./live.data";
import { Days, DAYS, down, Judge, Person, spread, tall } from "./live-parts";
import { Down, Sheet } from "./parts";
import { Caption, CaseCard, HelpPage, ModelReply, Scene, Slot, Unread } from "./reply-parts";
import { Bars, Formula, now, range, Say, Ticks, Title, wait } from "./shapes";

const percent = (share: number) => Math.round(share * 1000) / 10;
const rounded = (n: number) => Math.round(n * 10) / 10;
const P = percent(NORMAL), F = percent(FELL), L = percent(LESS), LINE = percent(HAND.line), SEEN = percent(JUDGE.seen);
const [SMALL, MID, BIG] = SIZES as [number, number, number];
/** For a small picture in a large panel. */
const LARGE = "min-[900px]:!text-[1.55em] min-[1200px]:!text-[1.75em]";
/** The day after which quality is lower, in the pictures of a fall. */
const FALL = DAYS / 2;
const fallTo = (before: number, after: number): [number, number][] => [[0, before], [FALL, before], [FALL, after], [DAYS, after]];
const after = { from: FALL, to: DAYS, label: "after the fall" };
const quiet = QUIET.map((share, i) => ({ day: i + 1, share }));
const Small = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("t-small font-semibold", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;
const Box = ({ children, on, dashed, className, ms }: { children: ReactNode; on?: boolean; dashed?: boolean; className?: string; ms?: number }) => (
  <div {...now(!!on)} className={cn("rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.7em] py-[0.35em] text-center", on && "border-[2.5px] border-foreground bg-accent", dashed && "border-dashed", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</div>
);
/** The lowest number on the axis of the one picture with a deep fall. */
const DEEP = 35;
const inPlot = (day: number, share: number, floor?: number) => ({ left: `${(100 * day) / DAYS}%`, top: down(share, floor) });
const Note = ({ day, share, floor, children, ms = 600 }: { day: number; share: number; floor?: number; children: ReactNode; ms?: number }) => <span className="sc-fade absolute -translate-y-1/2 font-semibold whitespace-nowrap" style={{ ...inPlot(day, share, floor), ...wait(ms) }}>{children}</span>;

/* ---------- why not wait ---------- */
/** Say counts: complaints a day, and the days of the first reports of a fault. */
const REPORTS = [3, 5, 2, 4, 3, 6, 4, 2, 5, 3, 4, 5, 3, 5, 4, 3];
const FIRST = [11, 13, 14];
export function LiveWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Small>say: complaints, day by day</Small>
      <div {...now(true)} className="flex h-[6em] w-full items-end gap-[0.25em] border-b border-muted-foreground">
        {REPORTS.map((n, i) => <span key={i} className={cn("sc-rise block flex-1 rounded-t-[2px]", FIRST.includes(i) ? "border-[2px] border-b-0 border-foreground bg-accent" : "bg-foreground/35")} style={{ height: `${(100 * n) / 8}%`, ...wait(i * 50) }} />)}
      </div>
      <Small ms={800}>framed: the first reports of a fault</Small>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Box ms={0} className="w-full"><p className="t-small font-semibold">tests before the release looked good</p><div className="mt-[0.3em] text-[0.8em]"><Ticks list={range(8).map(() => true)} columns={8} step={40} /></div></Box>
      <Down ms={300} />
      <Slot ms={400}>the update goes out</Slot>
      <Down ms={600} />
      <Box ms={700} on className="flex items-center justify-center gap-[0.5em]"><Undo2Icon aria-hidden="true" className="size-[1.6em]" /><p className="t-small font-semibold">later: back to the version before</p></Box>
    </Scene>
  );
  return (
    <Scene className="text-left">
      <Title className="!mb-0">A fall of {P - F} percentage points</Title>
      <div className="w-full"><Bars label="4.5em" room="3em" rows={[{ label: "before", value: NORMAL, text: `${P}%`, tone: "quiet" }, { label: "after", value: FELL, text: `${F}%` }]} /></div>
      <p className="t-small w-full font-semibold">3 tries of a test with {CASES.n} cases</p>
      <div className="grid w-full grid-cols-3 gap-[0.5em]" {...now(true)}>
        {["missed", "seen", "missed"].map((what, i) => <Box key={i} ms={600 + i * 200} on={what === "missed"}><p className="t-small text-center font-semibold">{what}</p></Box>)}
      </div>
    </Scene>
  );
}

/* ---------- check the test first ---------- */
const TODAY = range(10).map((i) => ![1, 2, 4, 6, 7, 8].includes(i));
const Grade = ({ ok }: { ok: boolean }) => <Say tone={ok ? "ok" : "bad"}>{ok ? "pass" : "fail"}</Say>;
const AGAIN = [[true, true], [false, false], [true, false], [true, true]] as const;
export function LiveTraps({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Slot className="w-full !text-center">one case, run 10 times</Slot>
      {([["last month", range(10).map(() => true)], ["today", TODAY]] as const).map(([when, list], i) => (
        <div key={when} className="w-full" {...now(i === 1)}>
          <p className="t-small text-left font-semibold">{when}: {list.filter(Boolean).length} of 10 pass</p>
          <div className="text-[0.8em]"><Ticks list={[...list]} columns={10} ms={i * 500} /></div>
        </div>
      ))}
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-[0.8em] gap-y-[0.3em] text-left">
        <p className="t-small text-muted-foreground">old saved reply</p><p className="t-small text-muted-foreground">grade then</p><p className="t-small text-muted-foreground">grade now</p>
        {AGAIN.map(([then, today], i) => (
          <Fragment key={i}>
            <span className="rounded border bg-card px-[0.5em] py-[0.5em]"><Unread n={2} /></span>
            <span className="t-small"><Grade ok={then} /></span>
            <span {...now(then !== today)} className={cn("t-small rounded px-[0.3em]", then !== today && "outline-2 outline-foreground")}><Grade ok={today} /></span>
          </Fragment>
        ))}
      </div>
      <Small ms={600}>framed: the grader changed, not your app</Small>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <HelpPage tag="say a help page" page={"# Returns\n## How long you have\nYou have 14 days to return an item."} />
      <CaseCard message="say: “How long do I have?”" sees="the returns page" rule="says 30 days" />
      <ModelReply label="say a reply" text="You have 14 days." marks={[{ find: "14 days", tone: "bad" }]} ms={300} />
      <p {...now(true)} className="sc-in self-end rounded border-[1.5px] border-foreground bg-accent px-[0.6em] font-semibold" style={wait(700)}>this cross is the mistake: the case is old</p>
    </Scene>
  );
  return (
    <Scene className={LARGE}>
      <div className="grid w-full grid-cols-2 items-stretch gap-[0.6em]">
        <Box ms={0} className="flex flex-col gap-[0.4em]"><p className="t-small font-semibold">a test with its own copy</p><p className="t-small rounded border bg-card">returns: 30 days</p><p className="t-small"><Say tone="ok">passes</Say></p></Box>
        <Box ms={400} on className="flex flex-col gap-[0.4em]"><p className="t-small font-semibold">your app searches</p><p className="t-small rounded border bg-card">returns: 14 days</p><p className="t-small font-semibold">the page changed</p></Box>
        <p {...now(true)} className="t-small sc-in rounded border-[1.5px] border-foreground bg-accent px-[0.4em] font-semibold" style={wait(800)}>this pass is the mistake</p>
      </div>
    </Scene>
  );
}

/* ---------- where to draw the line ---------- */
const [LOW, HIGH] = HAND.busy as [number, number];
/** The quiet day that falls under the line in one picture. */
const UNDER = 44;
const outside = (share: number) => share < LOW || share > HIGH;
const normal = { at: P, label: `normal ${P}%`, kind: "normal" as const };
const Band = ({ low, high }: { low: number; high: number }) => <span aria-hidden="true" data-band className="sc-fade absolute inset-x-0 border-y border-muted-foreground bg-foreground/10" style={{ top: inPlot(0, high).top, height: tall(high - low), ...wait(400) }} />;
const WORKING = [`${NORMAL} × ${rounded(1 - NORMAL)} = 0.09`, `0.09 ÷ ${HAND.graded} = 0.0009`, `√0.0009 = ${HAND.error.toFixed(2)}`];
export function LiveLine({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Days dots={quiet.map((d, i) => ({ ...d, grey: i > 1 && !outside(d.share), big: outside(d.share) }))}>
        <Band low={LOW} high={HIGH} />
        {HAND.busy.map((share, i) => <Note key={share} day={1} share={i ? share + 3.5 : share - 6} ms={500}>{share}</Note>)}
      </Days>
      <Small ms={800}>say quiet days, {HAND.graded} graded on each. Large dots: outside {LOW}% to {HIGH}%, {QUIET.filter(outside).length} of {QUIET.length} days.</Small>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <div className="tabular-nums" {...now(true)}>{WORKING.map((line, i) => <p key={line} className="sc-in font-semibold" style={wait(i * 350)}>{line}</p>)}</div>
      <Days low levels={[{ at: P, label: `${P}%`, kind: "normal" }]}>
        <Band low={P - percent(HAND.error)} high={P + percent(HAND.error)} />
        <Note day={1} share={P - 12}>band: {percent(HAND.error)} points each way</Note>
      </Days>
    </Scene>
  );
  const line = { at: LINE, label: `line ${LINE}%`, kind: "alert" as const };
  if (at === 2) return (
    <Scene>
      <Days levels={[normal, line]}>
        <span aria-hidden="true" className="sc-fade absolute w-0 border-l-2 border-foreground" style={{ ...inPlot(6, P), height: tall(P - LINE), ...wait(400) }} />
        <Note day={8} share={(P + LINE) / 2}>{ERRORS} × {percent(HAND.error)} = {rounded(P - LINE)} points</Note>
      </Days>
      <Small ms={700}>{ERRORS} standard errors under normal</Small>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Days low levels={[normal, line]} />
      <Formula className="!text-[1.05em] min-[900px]:!text-[1.3em]" ms={300} say="line equals normal minus 3 times the square root of normal times 1 minus normal, divided by graded">
        <mrow><mtext>line</mtext><mo>=</mo><mtext>normal</mtext><mo>−</mo><mn>3</mn><mo>×</mo><msqrt><mfrac><mrow><mtext>normal</mtext><mo>×</mo><mo>(</mo><mn>1</mn><mo>−</mo><mtext>normal</mtext><mo>)</mo></mrow><mtext>graded</mtext></mfrac></msqrt></mrow>
      </Formula>
      <Caption ms={500}>control chart</Caption>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Days dots={quiet.map((d) => (d.day === UNDER ? { ...d, share: LINE - 3, alert: true } : d))} levels={[normal, line]} bells={[{ day: UNDER, label: "false alarm" }]} />
      <Small ms={900}>every day, luck gets one more try</Small>
      <Caption ms={1100}>under the line with no change: a false alarm</Caption>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Days dots={WEEKLY.map((share, i) => ({ day: i + 1, share }))} levels={[{ at: LINES.week, label: <>{WINDOW} days<br />{rounded(LINES.week)}%</>, kind: "alert" }, { at: LINE, label: <>1 day<br />{LINE}%</>, kind: "old" }]} />
      <Small ms={900}>each dot: the last {WINDOW} days together, {HAND.week} replies</Small>
    </Scene>
  );
  return (
    <Scene>
      <Days
        dots={quiet.map((d) => ({ ...d, share: d.share + (d.day > 45 ? 4 : 0), grey: true }))}
        levels={[{ at: P, kind: "normal", from: 12, to: 45 }, { at: LINE, kind: "alert", from: 27, to: 45 }, { at: LINE + 4, label: "new line", kind: "alert", from: 45 }]}
        spans={[{ from: 0, to: 12, label: "read by hand" }, { from: 12, to: 27, label: "quiet weeks: normal" }, { from: 27, to: 45, label: "fixed line" }, { from: 45, to: 60, label: "after a planned change" }]}
      />
      <Caption ms={900}>say the days. No alert before there is a line.</Caption>
    </Scene>
  );
}

/* ---------- how many replies ---------- */
export function LiveMany({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Days paths={[fallTo(P, F)]} spans={[after]} levels={[{ at: LINES.week20, label: <>more<br />graded</>, kind: "alert" }, { at: LINES.few, label: <>few<br />graded</>, kind: "old" }]}>
        <Note day={2} share={P + 5}>normal {P}%</Note>
        <Note day={FALL + 2} share={F + 6}>{F}%</Note>
        <span className="sc-in absolute -translate-x-1/2" style={{ ...inPlot(20, LINES.week20 - 3), ...wait(600) }}><ArrowUpIcon aria-label="the line moves up" className="size-[1.6em]" /></span>
      </Days>
      <Small ms={800}>more graded replies move the line up</Small>
    </Scene>
  );
  if (at === 1) return (
    <Scene className={LARGE}>
      <Sheet head={["fall to", "graded a day", "half by day", "9 of 10 by day"]} rows={[FELL, LESS].map((to, i) => [`${percent(to)}%`, CHOOSE[i]!.graded, CHOOSE[i]!.half, CHOOSE[i]!.nine])} />
      <Caption ms={400}>normal {P}%, line over {WINDOW} days, simulated</Caption>
    </Scene>
  );
  const shares = UNLUCKY.map((share, i) => ({ day: i + 1, share, alert: share < LINE }));
  return (
    <Scene>
      <Days dots={shares} step={90} levels={[{ at: L + 1, label: <>new share<br />{L + 1}%</>, kind: "normal" }, { at: LINE, label: `line ${LINE}%`, kind: "alert" }]} bells={[{ day: shares.length, label: "one unlucky day" }]} />
      <Caption ms={900}>say days after a small fall. The line is for one day of {HAND.graded} replies.</Caption>
    </Scene>
  );
}

/* ---------- a rule that sounds careful ---------- */
const naive = { at: percent(NAIVE.line), label: `under ${percent(NAIVE.line)}%`, kind: "alert" as const };
export function LiveNaive({ at }: { at: number }) {
  return (
    <Scene>
      <Days levels={[normal, naive]}>
        {at === 1 ? <span {...now(true)} aria-label="how often does it alert?" className="sc-in absolute -translate-1/2 text-[3em] leading-none font-semibold" style={{ ...inPlot(30, 77), ...wait(400) }}>?</span> : null}
      </Days>
      {at === 1 ? <Small ms={600}>simulated days: each reply passes with probability {NORMAL}</Small> : <Small ms={600}>“alert when a day is under {percent(NAIVE.line)}%”</Small>}
    </Scene>
  );
}

/* ---------- how fast, and how often for nothing ---------- */
/** All day counts of these pictures stand on one scale. */
const days = (day: number) => ({ value: day / SMALL_FALL.day, text: `day ${day}` });
export function LiveFall({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="text-left">
      <Sheet head={["rule", "false alarms", "half by day", "9 of 10"]} rows={RULES.map((r, i) => [RULE_NAMES[i]!, r.quiet, r.half, r.nine])} lit={2} />
      <Title className="!mb-0 pt-[0.6em]">{WINDOW} days: half of the tries alert by</Title>
      <div className="w-full"><Bars label="6.5em" room="3.8em" thick="1.4em" gap="0.5em" rows={[MID, BIG].map((n, i) => ({ label: `${n} a day`, ...days(WEEK.days[i + 1]!), tone: "ink" }))} /></div>
    </Scene>
  );
  if (at === 1) return (
    <Scene className="text-left">
      {([[`fall to ${L}%, ${SMALL} a day`, SMALL_FALL.week, SMALL_FALL.day], [`sudden fall to ${F}%, ${BIG} a day`, WEEK.days[2]!, DAY.big]] as const).map(([name, week, one], i) => (
        <div key={name} className="w-full pb-[0.4em]" {...now(true)}>
          <p className="t-small mb-[0.3em] font-semibold">{name}</p>
          <Bars label="6.5em" room="3.8em" thick="1.2em" gap="0.35em" ms={i * 500} rows={[{ label: `${WINDOW} days`, ...days(week), tone: week < one ? "ink" : "quiet" }, { label: "single days", ...days(one), tone: one < week ? "ink" : "quiet" }]} />
        </div>
      ))}
    </Scene>
  );
  return (
    <Scene className="text-left">
      <Days low levels={[{ at: LINES.week20, label: <>{WINDOW} days<br />{rounded(LINES.week20)}%</>, kind: "alert" }, { at: LINES.one, label: <>single day<br />{rounded(LINES.one)}%</>, kind: "alert" }]} />
      <Title className="!mb-0">Quiet spans of 100 with a false alarm</Title>
      <div className="w-full"><Bars label="6.5em" room="2.4em" thick="1.2em" gap="0.35em" rows={[{ label: "single days", value: RULES[1]!.quiet / 100, text: RULES[1]!.quiet, tone: "quiet" }, { label: `${WINDOW} days`, value: RULES[2]!.quiet / 100, text: RULES[2]!.quiet, tone: "quiet" }, { label: "both lines", value: BOTH.quiet / 100, text: BOTH.quiet, strong: true }]} /></div>
    </Scene>
  );
}

/* ---------- when real days differ ---------- */
const runs = RUNS.map((share, i) => ({ day: i + 1, share }));
/** The share of the last days together, from the first day that has a full window behind it. */
const PAST = RUNS.slice(WINDOW - 1).map((_, i) => ({ day: i + WINDOW, share: RUNS.slice(i, i + WINDOW).reduce((sum, share) => sum + share, 0) / WINDOW }));
const moved = [{ label: `${ERRORS} standard errors`, value: MOVING.quiet[2]! / 100, text: MOVING.quiet[2], tone: "quiet" as const }, { label: `${MOVING.lowerErrors} standard errors`, value: MOVING.lower[2]! / 100, text: MOVING.lower[2], strong: true }];
export function LiveBreaks({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Days dots={[...quiet.slice(0, 30), ...runs.map((d) => ({ ...d, day: d.day + 30 }))]} levels={[{ at: P, label: `${P}%`, kind: "normal" }]} spans={[{ from: 0, to: 30, label: "as the rule takes days" }, { from: 30, to: 60, label: "say real days" }]} />
    </Scene>
  );
  if (at === 1) return (
    <Scene className="!gap-[0.3em] text-left">
      <Days low paths={[MOVES.map((share, i) => [(i * DAYS) / (MOVES.length - 1), share])]} levels={[{ at: LINES.week, label: `${BIG} a day`, kind: "alert" }, { at: LINES.week20, label: `${SMALL} a day`, kind: "old" }]} />
      <Small ms={500}>The line stands closer to normal, so a small move crosses it.</Small>
      <p className="t-small w-full font-semibold">quiet spans of 100 with a false alarm</p>
      <div className="w-full"><Bars label="6em" room="2.4em" thick="1.1em" gap="0.3em" rows={SIZES.map((n, i) => ({ label: `${n} a day`, value: MOVING.quiet[i]! / 100, text: MOVING.quiet[i], tone: i === 2 ? "ink" : "quiet", strong: i === 2 }))} /></div>
      <Caption>true quality moves by about {percent(MOVING.spread)} points, simulated</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene className="text-left">
      <Days low dots={PAST} levels={[{ at: LINES.week, label: <>{ERRORS} standard<br />errors</>, kind: "old" }, { at: LINES.lower, label: <>{MOVING.lowerErrors} standard<br />errors</>, kind: "alert" }]}>
        <span className="sc-in absolute -translate-x-1/2" style={{ ...inPlot(44, LINES.week), ...wait(600) }}><ArrowDownIcon aria-label="the line moves down" className="size-[0.8em]" /></span>
      </Days>
      <Caption>each dot: the last {WINDOW} days together</Caption>
      <p className="t-small w-full font-semibold">quiet spans of 100 with a false alarm, {BIG} a day</p>
      <div className="w-full"><Bars label="9.5em" room="2.4em" thick="1.2em" gap="0.35em" rows={moved} /></div>
    </Scene>
  );
  return (
    <Scene>
      <Days top={103} dots={[...range(9).map((i) => ({ day: (i + 1) * 4, share: 100, big: true })), { day: 40, share: 100 - 100 / SMALL, alert: true }]} step={90} levels={[{ at: 100, label: "line 100%", kind: "alert" }]} bells={[{ day: 40, label: `1 of ${SMALL} fails` }]} />
      <Small ms={900}>all pass: standard error 0, so the line is normal</Small>
    </Scene>
  );
}

/* ---------- a judge as the grader ---------- */
const Rate = ({ name, children }: { name: string; children: ReactNode }) => <p className="t-small w-full rounded border bg-card px-[0.5em] py-[0.15em]"><b className="font-semibold">{name}</b> {children}</p>;
const Verdict = ({ pass }: { pass: boolean }) => <span className="font-mono font-semibold">{pass ? "PASS" : "FAIL"}</span>;
const Part = ({ share, dark, children, label }: { share: number; dark?: boolean; children?: ReactNode; label: string }) => (
  <span aria-label={label} role="img" className={cn("flex items-center justify-center overflow-hidden border-r border-foreground last:border-r-0", dark ? "bg-foreground/30" : "bg-card")} style={{ width: `${share}%` }}>{children}</span>
);
const Whole = ({ children, ms }: { children: ReactNode; ms?: number }) => <div data-scale className="t-small sc-in flex h-[2.2em] w-full overflow-hidden rounded-[0.25em] border border-foreground font-semibold" style={wait(ms ?? 0)}>{children}</div>;
const BAD = 100 - P;
/** The three small parts of the judge's verdicts: where each ends, how wide it is, what it holds and the verdict. */
const PARTS = [
  [P, P - JUDGED.good, "good", false],
  [P + JUDGED.bad, JUDGED.bad, "bad", true],
  [100, BAD - JUDGED.bad, "bad", false],
] as const;
const Spans = ({ count, ms }: { count: number; ms?: number }) => {
  const rings = spread(10, count);
  return <div className="w-full text-[0.85em]"><Ticks list={range(10).map(() => null)} columns={10} ms={ms} icon={(i) => (rings(i) ? BellIcon : null)} /></div>;
};
export function LiveJudge({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Slot className="!text-center">today’s sample</Slot>
      <Down ms={200} />
      <Box on ms={300} className="flex w-full flex-col items-center gap-[0.35em]">
        <Judge name="LLM judge, tested without the right answer" />
        <Rate name={`TPR ${percent(JUDGE.tpr)}%:`}>passes {percent(JUDGE.tpr)} of 100 good replies</Rate>
        <Rate name={`TNR ${percent(JUDGE.tnr)}%:`}>catches {percent(JUDGE.tnr)} of 100 bad ones</Rate>
      </Box>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Judge />
      <Box ms={200} className="flex w-full items-center justify-between gap-[0.6em] text-left"><p className="t-small font-semibold">decide on one reply alone</p><Say tone="bad">no</Say></Box>
      <Box ms={500} on className="flex w-full items-center justify-between gap-[0.6em] text-left"><p className="t-small font-semibold">follow a trend, with limits of 85% and 55%</p><Say tone="ok">yes</Say></Box>
      <Caption ms={800}>you know both rates: TPR {percent(JUDGE.tpr)}% and TNR {percent(JUDGE.tnr)}%</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene className="text-left">
      <div className="flex w-full items-end gap-[0.6em]"><Person name="" /><p className="t-small font-semibold">a person’s grades: {P} good, {BAD} bad</p></div>
      <Whole><Part share={P} dark label={`${P} good`}>{P} good</Part><Part share={BAD} label={`${BAD} bad`}>{BAD}</Part></Whole>
      <div className="flex w-full items-end gap-[0.6em] pt-[0.6em]"><Judge name="" /><p className="t-small font-semibold">the judge’s verdicts on the same replies</p></div>
      <div {...now(true)} className="w-full">
        <Whole ms={500}>
          <Part share={JUDGED.good} dark label={`${JUDGED.good} good replies: PASS`}><Verdict pass />&nbsp;{JUDGED.good}</Part>
          <Part share={P - JUDGED.good} label={`${rounded(P - JUDGED.good)} good replies: FAIL`} />
          <Part share={JUDGED.bad} dark label={`${rounded(JUDGED.bad)} bad replies: PASS`} />
          <Part share={BAD - JUDGED.bad} label={`${rounded(BAD - JUDGED.bad)} bad replies: FAIL`} />
        </Whole>
      </div>
      <div className="relative h-[4.2em] w-full">
        {PARTS.map(([end, width, who, pass], i) => (
          <Fragment key={end}>
            <span aria-hidden="true" className="sc-fade absolute top-0 w-0 border-l border-foreground" style={{ left: `${end - width / 2}%`, height: `${i * 1.4 + 0.75}em`, ...wait(900 + i * 150) }} />
            <span className="t-small sc-fade absolute pr-[0.3em] font-semibold whitespace-nowrap" style={{ right: `${100 - end + width / 2}%`, top: `${i * 1.55}em`, ...wait(900 + i * 150) }}>{rounded(width)} {who}: <Verdict pass={pass} /></span>
          </Fragment>
        ))}
      </div>
      <Small ms={900}>filled: <Verdict pass />. {JUDGED.good} + {rounded(JUDGED.bad)} = {SEEN}%</Small>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Days levels={[{ at: LINES.goal, label: <>from {P}%<br />{rounded(LINES.goal)}%</>, kind: "old" }, { at: LINES.judged, label: <>from {SEEN}%<br />{rounded(LINES.judged)}%</>, kind: "alert" }]} />
      <Small ms={600}>two lines, {MID} a day: from your grades, and from the judge’s own weeks</Small>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Small>10 quiet spans, {MID} a day. A bell: a false alarm in it.</Small>
      {([[`line from ${P}%`, Math.round(JUDGE.goalQuiet / 10)], ["the judge’s own line", Math.round(JUDGE.quiet / 10)]] as const).map(([name, count], i) => (
        <div key={name} className="w-full" {...now(i === 1)}>
          <p className="t-small text-left font-semibold">{name}: {count} of 10</p>
          <Spans count={count} ms={i * 500} />
        </div>
      ))}
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Days fall={FALL} paths={[fallTo(SEEN, percent(JUDGE.after))]} spans={[after]} levels={[{ at: percent(JUDGE.line), label: `line ${percent(JUDGE.line)}%`, kind: "alert" }]} bells={[{ day: FALL + JUDGE.days, label: `day ${JUDGE.days}` }]}>
        <Note day={2} share={SEEN + 4}>judge: {SEEN}%</Note>
        <Note day={FALL + 2} share={percent(JUDGE.after) + 4}>{percent(JUDGE.after)}%</Note>
      </Days>
      <Small ms={800}>only luck brings the alert: half of the tries by day {JUDGE.days}, not day {WEEK.days[0]}</Small>
    </Scene>
  );
  return (
    <Scene>
      <Days dots={[...JUDGE_QUIET.map((share, i) => ({ day: i + 1, share, grey: true })), { day: JUDGE_QUIET.length + 1, share: 88, big: true }]} step={80} levels={[{ at: SEEN, label: `${SEEN}%`, kind: "normal" }]}>
        <Note day={1} share={SEEN - 11} ms={300}>small dots: its quiet weeks</Note>
        <Note day={1} share={SEEN - 16} ms={900}>large dot: today</Note>
      </Days>
      <Small ms={1100}>compare the judge with its own past</Small>
    </Scene>
  );
}

/* ---------- a bad group inside a good total ---------- */
const PRODUCT = percent(GROUP.share), REST = 100 - PRODUCT, DOWN = percent(GROUP.fell), TOTAL = percent(GROUP.total);
const Split = ({ rest, product }: { rest: ReactNode; product?: ReactNode }) => (
  <Whole>
    <Part share={REST} label={`${REST} in 100: the other replies`}>{rest}</Part>
    <span aria-label={`${PRODUCT} in 100: the new product`} role="img" className="border-l-[2px] border-foreground bg-foreground/55" style={{ width: `${PRODUCT}%` }}>{product}</span>
  </Whole>
);
const Both = ({ name, from, to }: { name: string; from: number; to: number }) => (
  <div className="w-full">
    <p className="t-small mb-[0.2em] font-semibold">{name}</p>
    <Bars label="4em" room="3.4em" thick="1.1em" gap="0.3em" rows={[{ label: "before", value: from / 100, text: `${from}%`, tone: "quiet" }, { label: "after", value: to / 100, text: `${to}%` }]} />
  </div>
);
/** Say counts: the replies of two months, with their kinds. */
const MONTH = MONTHS.hardShare.map((hard) => ({ hard, total: ((100 - hard) * MONTHS.easy + hard * MONTHS.hard) / 100 }));
export function LiveGroup({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="text-left">
      <p className="t-small w-full font-semibold">all replies: {PRODUCT} in 100 are about a new product, at the end</p>
      <Split rest="" />
      <Both name="the new product" from={P} to={DOWN} />
      <Both name="all replies" from={P} to={TOTAL} />
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Days fall={FALL} paths={[fallTo(P, TOTAL)]} spans={[after]} levels={[{ at: LINES.goal, label: `line ${percent(GROUP.line)}%`, kind: "alert" }]} bells={[{ day: FALL + GROUP.days, label: `day ${GROUP.days}` }]}>
        <Note day={2} share={P + 5}>total {P}%</Note>
        <Note day={FALL + 2} share={TOTAL + 5}>{TOTAL}%</Note>
      </Days>
      <Small ms={800}>half of the tries alert by day {GROUP.days}, 9 of 10 by day {GROUP.nine}</Small>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Days floor={DEEP} fall={FALL} paths={[fallTo(P, DOWN)]} spans={[{ ...after, top: true }]} levels={[{ at: LINES.group, label: `line ${rounded(LINES.group)}%`, kind: "alert" }]} bells={[{ day: FALL + GROUP.ownDays, label: `day ${GROUP.ownDays}` }]}>
        <Note day={2} share={P + 5} floor={DEEP}>product {P}%</Note>
        <Note day={FALL + 2} share={DOWN + 7} floor={DEEP}>{DOWN}%</Note>
      </Days>
      <Small ms={800}>its own sample: {GROUP.own} replies a day. This axis starts at {DEEP}%.</Small>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Small>{GROUP.groups} groups, each with its own line</Small>
      <div className="grid w-full grid-cols-5 gap-[0.35em]">
        {range(GROUP.groups).map((i) => (
          <span key={i} aria-label={`group ${i + 1}`} role="img" className="sc-in block rounded border bg-card p-[0.3em]" style={wait(i * 60)}>
            <span className="relative block h-[2em] border-b border-l border-muted-foreground"><span className="absolute inset-x-0 top-[25%] border-t-2 border-dotted border-muted-foreground" /><span className="absolute inset-x-0 top-[70%] h-[2px] bg-foreground" /></span>
          </span>
        ))}
      </div>
      <Small ms={700} className="pt-[0.6em]">10 quiet spans: at least one line alerts in {Math.round(GROUP.groupsQuiet / 10)}</Small>
      <Spans count={Math.round(GROUP.groupsQuiet / 10)} ms={600} />
    </Scene>
  );
  if (at === 4) return (
    <Scene className="text-left">
      {MONTH.map(({ hard, total }, i) => (
        <div key={hard} className="w-full" {...now(i === 1)}>
          <p className="t-small font-semibold">say {i ? "this" : "last"} month: {total}% pass in total</p>
          <Whole ms={i * 400}><Part share={100 - hard} label={`${100 - hard} in 100 easy questions`} /><Part share={hard} dark label={`${hard} in 100 hard questions`} /></Whole>
          <p className="t-small flex justify-between gap-[0.6em]"><span>easy {100 - hard} in 100: {MONTHS.easy}% pass</span><span className="text-right">hard {hard} in 100: {MONTHS.hard}% pass</span></p>
        </div>
      ))}
      <Small ms={900}>the part of hard questions grew</Small>
    </Scene>
  );
  return (
    <Scene className="text-left">
      <p className="t-small w-full font-semibold">two samples, one without the product</p>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        <Box ms={0}><p className="t-small">other replies: <b className="font-semibold">{P}% pass</b></p><p className="t-small text-muted-foreground">{REST} in 100</p></Box>
        <Box ms={200} on><p className="t-small">the product: <b className="font-semibold">{DOWN}% pass</b></p><p className="t-small text-muted-foreground">{PRODUCT} in 100</p></Box>
      </div>
      <Split rest={`${REST} in 100`} />
      <p {...now(true)} className="sc-in w-full text-center font-semibold tabular-nums" style={wait(600)}>{(1 - GROUP.share).toFixed(2)} × {P} + {GROUP.share.toFixed(2)} × {DOWN} = {TOTAL}%</p>
      <Caption ms={800}>your {DAILY.picked} random replies hold both, so they give the total</Caption>
    </Scene>
  );
}

/* ---------- chosen chats stay out ---------- */
const RANDOM = range(TWO_PILES.random).map((i) => i % (TWO_PILES.random / (TWO_PILES.random - TWO_PILES.passed)) !== 3);
const ADDED = range(TWO_PILES.complaints).map(() => false);
const Squares = ({ list, ms, framed }: { list: boolean[]; ms?: number; framed?: (i: number) => boolean }) => <div className="w-full text-[0.6em]"><Ticks list={list} columns={20} ms={ms} step={5} framed={framed} /></div>;
export function LiveTwo({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Box ms={0} className="w-full"><p className="t-small font-semibold">random sample: chance picked them</p><div className="mt-[0.4em] grid grid-cols-10 gap-[0.2em]">{range(30).map((i) => <i key={i} className="block h-[0.9em] rounded-[2px] bg-foreground/25" />)}</div></Box>
      <Box ms={400} on className="w-full">
        <p className="t-small font-semibold">chosen pile: you picked them</p>
        <ul className="mt-[0.3em] grid grid-cols-2 gap-[0.3em]">{["complaints", "thumbs down", "long chats", "repeated questions"].map((kind) => <li key={kind} className="t-small rounded border bg-card">{kind}</li>)}</ul>
      </Box>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <p className="t-small w-full text-left font-semibold">random: {TWO_PILES.passed} of {TWO_PILES.random} pass</p>
      <Squares list={RANDOM} />
      <p {...now(true)} className="t-small w-full pt-[0.5em] text-left font-semibold">then {TWO_PILES.complaints} complaints, all fail</p>
      <Squares list={ADDED} ms={600} />
    </Scene>
  );
  const all = TWO_PILES.random + TWO_PILES.complaints;
  return (
    <Scene>
      <p {...now(true)} className="t-small w-full text-left font-semibold">together: {TWO_PILES.passed} of {all} pass, {Math.round((100 * TWO_PILES.passed) / all)}%</p>
      <Squares list={[...RANDOM, ...ADDED]} framed={(i) => i >= TWO_PILES.random} />
      <Small ms={600}>framed: the {TWO_PILES.complaints} added complaints</Small>
    </Scene>
  );
}

/* ---------- which failures become a test ---------- */
export function LiveKeep({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Box ms={0} on className="w-full"><p className="t-small font-semibold">a new failure, from a chat</p><Unread className="mt-[0.3em]" /></Box>
      <Down ms={200} />
      <p className="sc-in text-[2em] leading-none font-semibold" style={wait(300)} aria-label="into the test set?">?</p>
      <Box ms={400} className="w-full"><p className="t-small font-semibold">test set</p><div className="mt-[0.3em] grid grid-cols-4 gap-[0.3em]">{range(4).map((i) => <span key={i} className="rounded border bg-card px-[0.3em] py-[0.4em]"><Unread n={2} /></span>)}</div></Box>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Small className="self-start">can come back, and does harm: a case</Small>
      <CaseCard message="say: “Can I get my money back?”" sees="the refunds page" rule="promises no money that the page does not give" lit />
      <Small className="self-start pt-[0.6em]">a typo, fixed in the page: no case</Small>
      <Box ms={500} dashed className="t-small w-full"><p>Refunds take five <s className="text-muted-foreground">busness</s> <b className="font-semibold">business</b> days.</p></Box>
    </Scene>
  );
  return (
    <Scene className="!gap-[0.3em]">
      <Slot>model</Slot>
      <Down ms={150} />
      <ModelReply label="say a reply" text="Her email is jo.lee@example.com." marks={[{ find: "jo.lee@example.com", tone: "bad" }]} ms={200} />
      <Down ms={350} />
      <Box ms={400} on className="flex items-center justify-center gap-[0.5em]"><CodeIcon aria-hidden="true" className="size-[1.5em]" /><p className="t-small font-semibold">guardrail: a fast check stops it</p></Box>
      <Down ms={550} />
      <p className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(600)}><UserRoundIcon aria-hidden="true" className="size-[1.5em]" />user</p>
      <Down ms={750} />
      <Slot ms={800} className="!text-center">grading: later</Slot>
    </Scene>
  );
}
