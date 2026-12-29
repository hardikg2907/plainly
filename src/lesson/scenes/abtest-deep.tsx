import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon, CircleHelpIcon, EyeIcon, FlagIcon, ListIcon, SettingsIcon, TriangleAlertIcon, TrophyIcon, Undo2Icon, UserRoundIcon, WrenchIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ANSWER, Days, Die, fillOf, GapLine, Group, Lines, Pair, People, Person, Swatch } from "./abtest-parts";
import { BY_HAND, FEW, GUARD, HASH, PEEK, PEOPLE, PLAN, REAL, RUN, SIZE, SOLVED } from "./abtest.data";
import { Cross, Tick } from "./checks-parts";
import { Down } from "./parts";
import { Caption, Message, ModelReply, Scene, Slot, Unread } from "./reply-parts";
import { Bars, Formula, now, range, Ticks, Title, wait } from "./shapes";

const num = (n: number) => n.toLocaleString("en-US");
const Card = ({ head, children, on, ms, dashed, className }: { head?: ReactNode; children?: ReactNode; on?: boolean; ms?: number; dashed?: boolean; className?: string }) => (
  <div {...now(!!on)} className={cn("t-small flex w-full flex-col gap-[0.25em] rounded-lg border bg-card px-[0.7em] py-[0.4em] text-left", on && "border-[2px] border-foreground", dashed && "border-[1.5px] border-dashed border-muted-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    {head ? <p className="font-semibold">{head}</p> : null}
    {children}
  </div>
);
/** A hundred tests as squares, of which `n` are filled. */
const Hundred = ({ n, label, ms = 0 }: { n: number; label: string; ms?: number }) => (
  <div role="img" aria-label={label} data-mark={n} className="grid w-full grid-cols-[repeat(20,minmax(0,1fr))] gap-[2px]">
    {range(100).map((i) => <i key={i} className={cn("sc-fade block aspect-square rounded-[1px] border", i < n ? "border-foreground bg-foreground" : "border-muted-foreground bg-card")} style={wait(ms + i * 8)} />)}
  </div>
);

/* ---------- why not the test set alone ---------- */
export function AbWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Card head="test set" ms={0}>
        <div role="img" aria-label="five cases, all pass"><Ticks list={range(5).map(() => true)} columns={5} ms={200} step={90} /></div>
      </Card>
      <Card dashed ms={700} className="items-center !text-center">no users here</Card>
      <p {...now(true)} className="sc-in flex items-center gap-[0.5em]" style={wait(900)}><Person mark="ask" /><span className="t-small text-left">comes back?<br />gives up?</span></p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <p className="t-small font-semibold">23 pairs of models at Booking.com</p>
      <div role="img" aria-label="23 comparisons" className="grid w-full grid-cols-[repeat(12,minmax(0,1fr))] gap-[0.2em]">
        {range(23).map((i) => <i key={i} className="sc-in block aspect-square rounded-[3px] border-[1.5px] border-foreground bg-card" style={wait(i * 40)} />)}
      </div>
      <Card head="on stored data" ms={1000}>a bigger gain</Card>
      <p {...now(true)} className="sc-in t-small font-semibold" style={wait(1300)}>did not go with</p>
      <Card head="for the business" on ms={1500}>a bigger gain</Card>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Card head="one update of a model" ms={0} />
      <Down ms={200} />
      <Slot ms={300} className="flex w-full items-center gap-[0.6em]"><Tick />test set: looked fine</Slot>
      <Slot ms={600} className="flex w-full items-center gap-[0.6em]"><Tick />small A/B test: looked fine</Slot>
      <Down ms={800} />
      <Card head="released" ms={900} />
      <p {...now(true)} className="sc-in flex items-center gap-[0.5em] font-semibold" style={wait(1400)}><Undo2Icon aria-hidden="true" className="size-[1.6em]" />later: back to the version before</p>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Message className="sc-in">I think 17 is even. Right?</Message>
      <ModelReply text="Yes, you are right." ms={300} />
      <Card head="A/B test" ms={700}>
        <p className="flex justify-between gap-[1em]"><span>solved users</span><span className="w-[4em]"><Unread n={1} className="mt-[0.5em]" /></span></p>
        <p className="flex justify-between gap-[1em]"><span>users who come back</span><span className="w-[4em]"><Unread n={1} className="mt-[0.5em]" /></span></p>
        <p {...now(true)} className="sc-in rounded border border-dashed border-muted-foreground px-[0.4em] font-semibold" style={wait(1100)}>agrees with wrong things: no number</p>
      </Card>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Card head="A/B test" ms={0}><p className="flex items-center gap-[0.5em]"><ANSWER.ship aria-hidden="true" className="size-[1.4em]" />ship</p></Card>
      <p {...now(true)} className="sc-stamp flex items-center gap-[0.4em] font-semibold" style={wait(900)}><CircleHelpIcon aria-hidden="true" className="size-[2em]" />which one wins?</p>
      <Card head="must-pass case" ms={400}><p className="flex items-center gap-[0.5em]"><Cross className="size-[1.4em]" />fails</p></Card>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Card head="must-pass case" ms={0} on><p className="flex items-center gap-[0.5em]"><Cross className="size-[1.4em]" />fails</p></Card>
      <p className="sc-stamp flex items-center gap-[0.4em] font-semibold" style={wait(400)}><ANSWER.stop aria-hidden="true" className="size-[1.6em]" />stop the change</p>
      <Card head="solved, over all users" ms={700}>
        <div aria-hidden="true" className="relative h-[1.5em] overflow-hidden rounded-[3px] border border-muted-foreground">
          <i className="absolute inset-y-0 left-0 block w-[60%] bg-foreground/30" />
          <i className="absolute inset-y-0 left-[60%] block w-[3px] bg-foreground" />
        </div>
        <p>one bad reply among all of them: the number hardly moves</p>
      </Card>
      <Caption ms={1100}>so read some replies of both versions too</Caption>
    </Scene>
  );
  return (
    <Scene>
      <Card head={<span className="flex items-center gap-[0.4em]"><WrenchIcon aria-hidden="true" className="size-[1.1em]" />the tool: GrowthBook, PostHog</span>} ms={0}>
        <p>splits the users and compares</p>
        <Pair>
          <Group side="control" ms={300}><Unread n={2} className="w-full" /></Group>
          <Group side="variant" ms={300}><Unread n={2} className="w-full" /></Group>
        </Pair>
      </Card>
      <Card head={<span className="flex items-center gap-[0.4em]"><UserRoundIcon aria-hidden="true" className="size-[1.1em]" />you still choose</span>} on ms={800}>the numbers, and the size</Card>
    </Scene>
  );
}

/* ---------- which group is this user ---------- */
const [U1, U2] = HASH.users as [(typeof HASH.users)[number], (typeof HASH.users)[number]];
const joined = `${HASH.test}${U1.user}`;
const Box = ({ ms = 0 }: { ms?: number }) => <span className="sc-in rounded-md border-[2px] border-foreground bg-accent px-[0.8em] py-[0.2em] font-semibold" style={wait(ms)}>hash</span>;
const Text = ({ children, ms = 0 }: { children: ReactNode; ms?: number }) => <span className="sc-in t-small rounded-md border bg-card px-[0.5em] py-[0.15em] font-mono" style={wait(ms)}>{children}</span>;
/** The end of the long number, with the last two digits lit: they are what is left after dividing by 100. */
const Number_ = ({ tail, lit, ms = 0 }: { tail: string; lit?: boolean; ms?: number }) => (
  <span className="sc-in t-small font-mono tabular-nums" style={wait(ms)}>… {lit ? <>{tail.slice(0, -2)}<b className="rounded-[3px] border-[1.5px] border-foreground bg-accent px-[0.15em] font-semibold">{tail.slice(-2)}</b></> : tail}</span>
);
/** A user's place on the line from 0 to 99, in the middle of its own step. */
const place = (n: number) => `${n + 0.5}%`;

export function AbHash({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Message className="sc-in">{PEOPLE[0]!.name}: a new chat</Message>
      <Slot ms={300} className="self-center">group: <b>?</b></Slot>
      <Pair>
        <Card head={<span className="flex items-center gap-[0.35em]"><ListIcon aria-hidden="true" className="size-[1.1em] shrink-0" />save a list</span>} ms={700}>
          {["Ana: …", "Ben: …", "Cara: …"].map((r) => <p key={r} className="border-t">{r}</p>)}
        </Card>
        <Card head={<span className="flex items-center gap-[0.35em]"><SettingsIcon aria-hidden="true" className="size-[1.1em] shrink-0" />work it out</span>} ms={900} on>
          <p>each time, from the name</p>
        </Card>
      </Pair>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      {["first time", "again"].map((when, i) => (
        <div key={when} {...now(!!i)} className="flex w-full flex-col items-center gap-[0.2em] rounded-lg border bg-card py-[0.4em]">
          <p className="t-small text-muted-foreground">{when}</p>
          <Text ms={i * 900}>{joined}</Text>
          <Down ms={150 + i * 900} />
          <Box ms={250 + i * 900} />
          <Down ms={350 + i * 900} />
          <Number_ tail={U1.tail} ms={500 + i * 900} />
        </div>
      ))}
      <Caption ms={1600}>the number is long, so its start is cut</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <p className="flex items-center gap-[0.4em]"><Text>{HASH.test}</Text><b>+</b><Text ms={200}>{U1.user}</Text></p>
      <Down ms={400} />
      <Text ms={500}>{joined}</Text>
      <Down ms={700} />
      <Box ms={800} />
      <Down ms={900} />
      <Number_ tail={U1.tail} lit ms={1000} />
      <Down ms={1200} />
      <Slot ms={1300} on>left after ÷ 100: <b>{U1.number}</b></Slot>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <div className="relative w-full px-[0.3em] pt-[3.2em]">
        {[[U1, "control"], [U2, "variant"]].map((pair, i) => {
          const u = (pair as [typeof U1, "control"])[0];
          return (
            <span key={u.user} {...now(true)} data-mark={u.number} className="sc-drop absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: place(u.number), ...wait(400 + i * 500) }}>
              <span className="t-small font-semibold whitespace-nowrap">{u.user}: {u.number}</span>
              <ArrowDownIcon aria-hidden="true" className="size-[1.4em]" />
            </span>
          );
        })}
        <div aria-hidden="true" className="relative flex h-[2.2em] border border-foreground">
          <i className={cn("block w-1/2", fillOf("control").className)} />
          <i className="block w-1/2 border-l-[2px] border-foreground opacity-40" style={fillOf("variant").style} />
        </div>
        <div className="t-small relative h-[1.3em] text-muted-foreground"><span className="absolute left-0">0</span><span data-mark={HASH.split} className="absolute -translate-x-1/2 font-semibold text-foreground" style={{ left: `${HASH.split}%` }}>{HASH.split}</span><span className="absolute right-0">99</span></div>
        <div className="grid grid-cols-2 text-center">
          {(["control", "variant"] as const).map((side) => <p key={side} className="t-small flex items-center justify-center gap-[0.35em] font-semibold"><Swatch side={side} />{side}</p>)}
        </div>
        <div className="grid grid-cols-2 text-center">
          <p className="t-small">0 to {HASH.split - 1}: old prompt</p>
          <p className="t-small">{HASH.split} to 99: new prompt</p>
        </div>
      </div>
    </Scene>
  );
  return (
    <Scene>
      {["today", "tomorrow"].map((when, i) => (
        <Slot key={when} ms={i * 500} className="flex w-full flex-col items-center">
          <span className="text-muted-foreground">{when}</span>
          <span className="flex items-center gap-[0.4em]"><span className="font-mono">{joined}</span><ArrowRightIcon aria-label="gives" className="size-[1em]" />{U1.number}</span>
          <span className="flex items-center gap-[0.4em] font-semibold"><Swatch side="control" />control</span>
        </Slot>
      ))}
      <Card head="saved trace of one chat" on ms={1100}>
        <p>user: {U1.user}</p>
        <p className="rounded border-[1.5px] border-foreground bg-accent px-[0.4em] font-semibold">version: old prompt</p>
        <Unread n={2} />
      </Card>
    </Scene>
  );
}

/* ---------- is the gap real ---------- */
const Sum = ({ children, on, ms }: { children: ReactNode; on?: boolean; ms?: number }) => <Slot on={on} ms={ms} className="w-full !py-[0.7em] tabular-nums [font-size:1.05em]">{children}</Slot>;
const mn = (children: ReactNode) => <mn>{children}</mn>;
const share = (name: string) => <mrow><mfrac><mrow><mi>{name}</mi><mo>×</mo><mo>(</mo>{mn(1)}<mo>−</mo><mi>{name}</mi><mo>)</mo></mrow><mi>users</mi></mfrac></mrow>;
const LOW = -5, HIGH = 17;
export function AbRange({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <p className="t-small font-semibold">{FEW.each} users in each group</p>
      <Pair>
        {([["control", SOLVED], ["variant", REAL.share]] as const).map(([side, v], i) => (
          <Group key={side} side={side} ms={i * 250}>
            <p className="font-semibold">{v}%</p>
            <div aria-hidden="true" className="flex h-[7em] w-[3em] items-end border-b-[1.5px] border-muted-foreground"><i data-mark={v} className={cn("sc-rise block w-full border border-foreground", fillOf(side).className)} style={{ height: `${v}%`, ...fillOf(side).style, ...wait(300 + i * 250) }} /></div>
            <p className="t-small">solved</p>
          </Group>
        ))}
      </Pair>
      <p {...now(true)} className="sc-stamp flex items-center gap-[0.4em] font-semibold" style={wait(900)}><CircleHelpIcon aria-hidden="true" className="size-[1.6em]" />{REAL.gap} points: more than luck?</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Sum ms={0}>{REAL.share} − {SOLVED} = <b>{REAL.gap} points</b></Sum>
      <Group side="control" ms={400}><p className="tabular-nums">{BY_HAND.p} × {BY_HAND.q} ÷ {FEW.each} = <b>{REAL.old}</b></p></Group>
      <Group side="variant" ms={800} on><p className="tabular-nums">{REAL.p} × {REAL.q} ÷ {FEW.each} = <b>{REAL.new}</b></p></Group>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Sum ms={0}>{REAL.old} + {REAL.new} = <b>{REAL.both}</b></Sum>
      <Down ms={300} />
      <Sum ms={500}>square root: <b>about {REAL.root}</b></Sum>
      <Down ms={800} />
      <Sum ms={1000} on><b>{REAL.error} points</b></Sum>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <p className="t-small">standard error: {REAL.error} points</p>
      <p className="t-small font-semibold tabular-nums">{REAL.gap} ± 2 × {REAL.error}</p>
      <GapLine ms={300} rows={[{ label: "the gap and its range", lo: LOW, hi: HIGH, mid: REAL.gap, under: [REAL.low, REAL.high, REAL.gap] }]} />
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <p className="t-small font-semibold">standard error of the gap</p>
      <Formula ms={0} className="!text-[1.05em]" say="the square root of: old times 1 minus old, divided by users, plus new times 1 minus new, divided by users">
        <msqrt>{share("old")}<mo>+</mo>{share("new")}</msqrt>
      </Formula>
      <Sum ms={700} on>range = gap ± 2 × standard error</Sum>
      <GapLine ms={900} rows={[{ lo: LOW, hi: HIGH, mid: REAL.gap, under: [REAL.low, REAL.high, REAL.gap] }]} />
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <p className="t-small text-muted-foreground">two other results</p>
      <GapLine rows={[
        { label: "all above 0: the variant is better", lo: 4, hi: 14 },
        { label: "all below 0: it is worse", lo: -14, hi: -4 },
      ]} />
    </Scene>
  );
  return (
    <Scene>
      <GapLine rows={[{ label: <><ANSWER.cant aria-hidden="true" className="size-[1.2em]" />can’t tell: it crosses 0</>, lo: LOW, hi: HIGH, mid: REAL.gap, under: [REAL.low, REAL.high, REAL.gap] }]} />
      <Card head="needed in each group" ms={700} on>
        <div role="img" aria-label="10 solved users"><Ticks list={range(10).map(() => true)} columns={10} ms={800} step={40} /></div>
        <div role="img" aria-label="10 users who are not solved"><Ticks list={range(10).map(() => false)} columns={10} ms={1200} step={40} /></div>
        <p>about 10 solved and 10 not solved</p>
      </Card>
    </Scene>
  );
}

/* ---------- how many users ---------- */
const Planned = () => <Days upto={PEEK.days} />;
export function AbSize({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Title className="!mb-0">before the start</Title>
      <Card head="share solved now" ms={0}><p className="text-[1.6em] font-semibold">{SOLVED}%</p></Card>
      <Card head="smallest gain that you care about" on ms={400}><p className="text-[1.6em] font-semibold">{SIZE.gain} points</p></Card>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Sum ms={0}>16 × {BY_HAND.p} × {BY_HAND.q} = <b>{BY_HAND.top.toFixed(2)}</b></Sum>
      <Sum ms={600} on>{BY_HAND.gain} × {BY_HAND.gain} = <b>{BY_HAND.bottom.toFixed(4)}</b></Sum>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Sum ms={0}>{BY_HAND.top.toFixed(2)} ÷ {BY_HAND.bottom.toFixed(4)} = about <b>{num(SIZE.each)}</b></Sum>
      <Down ms={400} />
      <Pair>
        {(["control", "variant"] as const).map((side) => <Group key={side} side={side} ms={600} on><p className="text-[1.3em] font-semibold">{num(SIZE.each)}</p><p className="t-small">users</p></Group>)}
      </Pair>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Formula ms={0} say="16 times p times 1 minus p, divided by the gain times the gain">
        <mfrac><mrow>{mn(16)}<mo>×</mo><mi>p</mi><mo>×</mo><mo>(</mo>{mn(1)}<mo>−</mo><mi>p</mi><mo>)</mo></mrow><msup><mi>gain</mi>{mn(2)}</msup></mfrac>
      </Formula>
      <Card head="the 16 holds two choices" ms={500}>
        <p>2 standard errors against luck</p>
        <p {...now(true)}>and a gain that is found in {SIZE.found / 10} of 10 tests:</p>
        <div role="img" aria-label={`${SIZE.found / 10} tests find the gain, the other ${10 - SIZE.found / 10} can’t tell`} className="grid grid-cols-10 gap-[0.2em]">
          {range(10).map((i) => (
            <i key={i} className={cn("sc-in grid aspect-square place-items-center rounded-[3px] border", i < SIZE.found / 10 ? "border-foreground bg-foreground" : "border-muted-foreground")} style={wait(700 + i * 70)}>
              {i < SIZE.found / 10 ? null : <CircleHelpIcon className="size-[0.9em]" />}
            </i>
          ))}
        </div>
        <p className="text-muted-foreground">filled: finds it · ?: can’t tell</p>
      </Card>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <p className="t-small">{PEEK.a_day} new users a day in each group</p>
      <Planned />
      <p className="t-small font-semibold">{PEEK.days} × {PEEK.a_day} = {num(PLAN)}</p>
      <Pair>
        {(["control", "variant"] as const).map((side) => <Group key={side} side={side} ms={700} on><p className="text-[1.3em] font-semibold">{num(PLAN)}</p><p className="t-small">users</p></Group>)}
      </Pair>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <div role="img" aria-label="1 user in 10 reaches the changed part" className="grid w-full grid-cols-10">
        {range(10).map((i) => <span key={i} className={cn("sc-in grid place-items-center rounded-md border py-[0.2em]", i ? "border-transparent text-muted-foreground" : "border-[2px] border-foreground bg-accent")} style={wait(i * 60)}><UserRoundIcon className="size-[1.3em]" /></span>)}
      </div>
      <p className="t-small">1 of 10 reaches the changed part</p>
      <div className="w-full">
        <Bars label="7em" room="4.5em" thick="1.5em" gap="0.8em" rows={[
          { id: "there", label: <span className="t-small">gain for that one</span>, value: 1, text: `${SIZE.gain} points` },
          { id: "all", label: <span className="t-small">gain over all 10</span>, value: 0.1, text: `${SIZE.gain / 10} points`, strong: true },
        ]} />
      </div>
    </Scene>
  );
  return (
    <Scene>
      <Card head="yes or no for each user" ms={0}>
        <div role="img" aria-label="a tick or a cross for each user"><Ticks list={[true, false, true, true, false, true]} columns={6} ms={150} step={60} /></div>
        <p>this rule: 16 × p × (1 − p) ÷ gain²</p>
      </Card>
      <Card head="minutes for each user" ms={600}>
        <p className="tabular-nums">say 12, 3, 25, 8, …</p>
        <p {...now(true)} className="rounded border border-dashed border-muted-foreground px-[0.4em] py-[0.3em] font-semibold">another formula</p>
      </Card>
    </Scene>
  );
}

/* ---------- only a few hundred users ---------- */
export function AbFew({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Pair>
        {(["control", "variant"] as const).map((side) => <Group key={side} side={side} ms={0}><p className="font-semibold">{FEW.each} users</p></Group>)}
      </Pair>
      <GapLine ms={400} unit="what luck alone moves, in points" rows={[{ lo: -FEW.range, hi: FEW.range, under: [`−${FEW.range.toFixed(0)}`, FEW.range.toFixed(0)] }]} />
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <p className="t-small font-semibold">a true gain of {SIZE.gain} points</p>
      <Hundred n={Math.round(FEW.small)} label={`${Math.round(FEW.small)} of 100 tests show the gain`} />
      <p className="t-small font-semibold">a true gain of {FEW.big - SOLVED} points</p>
      <div {...now(true)} className="w-full"><Hundred n={FEW.seen} label={`${FEW.seen} of 100 tests show the gain`} ms={800} /></div>
      <Caption ms={1500}>100 tests each · filled: the test shows the gain</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <p className="t-small">a true gain of {SIZE.gain} points that “wins”</p>
      <Columns2 items={[{ label: "true gain", text: `${SIZE.gain}`, value: SIZE.gain }, { label: "gain that you see", text: `${FEW.range.toFixed(0)} or more`, value: Number(FEW.range.toFixed(0)), lucky: true }]} />
    </Scene>
  );
  return (
    <Scene>
      <p className="t-small font-semibold">for a small change: no A/B test</p>
      <Card head="test set" ms={0}><div role="img" aria-label="five cases"><Ticks list={range(5).map(() => true)} columns={5} ms={150} step={60} /></div></Card>
      <Card head={<span className="flex items-center gap-[0.4em]"><UserRoundIcon aria-hidden="true" className="size-[1.2em]" />a person reads replies</span>} ms={400}><Unread n={2} /></Card>
      <Card head="a few users who agreed to try it" ms={800} on><People n={3} ms={900} className="!justify-start" /></Card>
    </Scene>
  );
}
/** Two upright bars on one scale of points. */
const Columns2 = ({ items }: { items: { label: string; text: string; value: number; lucky?: boolean }[] }) => (
  <div className="grid w-full grid-cols-2 gap-[0.6em]">
    {items.map((c, i) => (
      <div key={c.label} {...now(!!c.lucky)} className="sc-in flex flex-col items-center" style={wait(i * 500)}>
        <div className="flex h-[10em] w-full max-w-[9em] flex-col items-center justify-end border-b-[1.5px] border-muted-foreground">
          <b className="flex items-center gap-[0.35em] font-semibold whitespace-nowrap">{c.lucky ? <Die /> : null}{c.text}</b>
          <i data-mark={c.value} className="sc-rise block w-[3.5em] rounded-t-[3px] bg-foreground" style={{ height: `${(82 * c.value) / 12}%`, ...wait(200 + i * 500) }} />
        </div>
        <p className="t-small">{c.label}</p>
      </div>
    ))}
  </div>
);

/* ---------- a look each day ---------- */
export function AbPeek({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <p className="t-small">{PEEK.a_day} new users a day in each group</p>
      <Days sign={() => <CircleHelpIcon aria-hidden="true" className="size-[min(0.9em,100%)]" />} />
      <p {...now(true)} className="t-small font-semibold">look, and stop at a winner?</p>
      <p className="t-small text-muted-foreground">the plan: {num(PLAN)} users in each group</p>
    </Scene>
  );
  return (
    <Scene>
      <Pair>
        {(["control", "variant"] as const).map((side) => <Group key={side} side={side} note="the same prompt" ms={0}><p className="t-small">{SOLVED} of 100 solved</p></Group>)}
      </Pair>
      <p className="t-small text-muted-foreground">say one day shows this range</p>
      <GapLine ms={500} rows={[{ label: <><Die />“winner” by luck: all above 0</>, lo: 2, hi: 11, mid: 6.5 }]} />
    </Scene>
  );
}

/* ---------- why a daily look misleads ---------- */
const GAP = RUN.rows.map((r) => r[1]!);
const LIMIT = RUN.rows.map((r) => r[2]!);
const BAND = [{ values: LIMIT, kind: "dashed" as const }, { values: LIMIT.map((v) => -v), kind: "dashed" as const }];
const gapOn = (day: number) => GAP[day - 1]!;
const Legend = ({ items }: { items: [ReactNode, string][] }) => (
  <p className="t-small flex flex-wrap items-center justify-center gap-x-[1em]">{items.map(([sign, name]) => <span key={name} className="flex items-center gap-[0.35em]">{sign}{name}</span>)}</p>
);
const Stroke = ({ dashed, grey }: { dashed?: boolean; grey?: boolean }) => <i aria-hidden="true" className={cn("inline-block w-[1.5em] border-t-[2px]", grey ? "border-muted-foreground" : "border-foreground", dashed && "border-dashed")} />;
export function AbDaily({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <p className="t-small font-semibold">the gap, in points, over {PEEK.days} days</p>
      <Lines series={[...BAND, { values: GAP, kind: "ink" }]} from={-11} to={11} zero tall />
      <Legend items={[[<Stroke />, "gap"], [<Stroke dashed />, "band of luck: it gets narrower"]]} />
      <p className="t-small">one test, picked · each day is one more look</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <p className="t-small font-semibold">one test, picked</p>
      <Lines series={[...BAND, { values: GAP, kind: "ink" }]} from={-11} to={11} zero tall marks={[
        { day: 3, v: gapOn(3), text: `day 3: ${gapOn(3)}` },
        { day: RUN.until, v: gapOn(RUN.until), text: `day ${RUN.until}` },
        { day: PEEK.days, v: gapOn(PEEK.days), text: `day ${PEEK.days}: ${gapOn(PEEK.days)}`, below: true },
      ]} />
      <Legend items={[[<Stroke />, "gap"], [<Stroke dashed />, "band of luck"]]} />
      <p {...now(true)} className="sc-in t-small" style={wait(900)}>day 3: “winner” · day {PEEK.days}: can’t tell</p>
    </Scene>
  );
  if (at === 2) {
    const gone = Math.round(PEEK.gone / 10);
    return (
      <Scene>
        <p className="t-small font-semibold">10 false winners, on day {PEEK.days}</p>
        <div role="img" aria-label={`${gone} of 10 are no winner any more`} className="grid w-full grid-cols-5 gap-[0.4em]">
          {range(10).map((i) => (
            <span key={i} {...now(i < gone)} className={cn("sc-in grid h-[3.4em] place-items-center rounded-md border-[1.5px]", i < gone ? "border-muted-foreground bg-card" : "border-foreground bg-accent")} style={wait(i * 90)}>
              {i < gone ? <ANSWER.cant aria-hidden="true" className="size-[1.8em]" /> : <TrophyIcon aria-hidden="true" className="size-[1.6em]" />}
            </span>
          ))}
        </div>
        <Legend items={[[<ANSWER.cant aria-hidden="true" className="size-[1.1em]" />, "can’t tell"], [<TrophyIcon aria-hidden="true" className="size-[1.1em]" />, "still a winner"]]} />
      </Scene>
    );
  }
  if (at === 3) return (
    <Scene>
      <Columns2 items={[{ label: "true gain", text: `${PEEK.gain.truth} points`, value: PEEK.gain.truth }, { label: "first winner, on average", text: `${PEEK.gain.early} points`, value: PEEK.gain.early, lucky: true }]} />
    </Scene>
  );
  return (
    <Scene>
      <Card head="decide once, at the planned end" ms={0} on>
        <Days upto={PEEK.days} sign={(d) => (d === PEEK.days ? <FlagIcon aria-label="decide" className="size-[1.1em]" /> : null)} />
      </Card>
      <Card head="sequential test: a look each day" ms={900}>
        <Lines series={[{ values: LIMIT.map((v) => v * 1.7), kind: "ink" }, { values: LIMIT, kind: "dashed" }]} from={0} to={17} />
        <Legend items={[[<Stroke />, "its stricter limit"], [<Stroke dashed />, "the band of luck"]]} />
      </Card>
    </Scene>
  );
}

/* ---------- a daily look at a guard ---------- */
const pick = (rows: number[][], i: number) => rows.map((r) => r[i]!);
const { equal, worse, stop, seen } = GUARD.runs;
const shares = (rows: number[][]) => [{ values: pick(rows, 1), kind: "grey" as const }, { values: pick(rows, 2), kind: "ink" as const }];
const limit = (rows: number[][]) => ({ values: rows.map((r) => r[1]! + r[3]!), kind: "dashed" as const });
const BOTH: [ReactNode, string][] = [[<Stroke grey />, "old"], [<Stroke />, "new"]];
const Stop = ({ day }: { day: number }) => <><ANSWER.stop aria-hidden="true" className="size-[1.1em]" />day {day}</>;
export function AbGuards({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <p className="t-small font-semibold">replies with an empty promise, in %</p>
      <Lines series={shares(equal)} from={0} to={5} zero />
      <div aria-hidden="true" className="grid w-full grid-cols-[repeat(21,minmax(0,1fr))] px-[0.4em]">
        {range(PEEK.days).map((d) => <span key={d} className="sc-fade flex justify-center" style={wait(300 + d * 60)}><EyeIcon className="size-[min(0.9em,100%)]" /></span>)}
      </div>
      <Legend items={BOTH} />
      <p className="t-small">a look on each day · one test, picked</p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Lines series={shares(equal)} from={0} to={5} zero levels={[{ v: GUARD.line, text: `stop over ${GUARD.line}%` }]} marks={[{ day: stop, v: equal[stop - 1]![2]!, text: <><Stop day={stop} /><Die /></> }]} />
      <Legend items={BOTH} />
      <p className="t-small">one test, picked: both versions are equal</p>
      <Hundred n={GUARD.fixed} label={`${GUARD.fixed} of 100 tests stop`} ms={600} />
      <p {...now(true)} className="t-small font-semibold">{GUARD.fixed} of 100 tests stop, by luck</p>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Lines series={[...shares(equal), limit(equal)]} from={0} to={12} zero />
      <Legend items={[...BOTH, [<Stroke dashed />, `old + ${GUARD.errors} standard errors`]]} />
      <p className="t-small">the same test: no stop</p>
      <Hundred n={GUARD.wide} label={`${GUARD.wide} of 100 tests stops`} ms={600} />
      <p {...now(true)} className="t-small font-semibold">about {GUARD.wide} of 100 such tests stops</p>
    </Scene>
  );
  return (
    <Scene>
      <Lines series={[...shares(worse), limit(worse)]} from={0} to={12} zero marks={[{ day: seen, v: worse[seen - 1]![2]!, text: <Stop day={seen} /> }]} />
      <Legend items={[...BOTH, [<Stroke dashed />, "the limit"]]} />
      <p className="t-small">one test with a real rise, picked</p>
      <Hundred n={GUARD.found} label={`${GUARD.found} of 100 tests find the rise by day ${GUARD.by_day}`} ms={500} />
      <p className="t-small font-semibold">{GUARD.found} of 100 tests find it by day {GUARD.by_day}</p>
      <Slot ms={900} on className="flex w-full items-center gap-[0.5em] text-left"><TriangleAlertIcon aria-label="serious harm" className="size-[1.6em] shrink-0" /><span className="min-w-0 flex-1">one reply with serious harm: read it, and stop</span><ANSWER.stop aria-label="stop" className="size-[1.4em] shrink-0" /></Slot>
    </Scene>
  );
}

/* ---------- the whole chapter ---------- */
const PLACES = ["error analysis and test sets", "choosing a grader", "LLM judge", "release gate", "A/B test", "monitoring"];
const HERE = [[1], [2, 3], [4], [5], [6]];
const Chip = () => <span className="sc-stamp t-small rounded-full bg-foreground px-[0.6em] font-semibold text-background" style={wait(300)}>empty promise</span>;
const Place = ({ n, at }: { n: number; at: number }) => {
  const here = HERE[at]!.includes(n);
  return (
    <div {...now(here)} className={cn("flex min-h-[4.6em] flex-col items-center justify-center gap-[0.15em] rounded-lg border bg-card px-[0.3em] py-[0.25em]", here && "border-[2.5px] border-foreground")}>
      <p className={cn("t-small text-balance", here && "font-semibold")}>{n}. {PLACES[n - 1]}</p>
      {n === 4 ? <span role="img" aria-label="ship, stop or can’t tell" className="flex gap-[0.6em]">{Object.values(ANSWER).map((Icon, i) => <Icon key={i} className="size-[1em]" />)}</span> : null}
      {here ? <Chip key={at} /> : n === 1 && at === 4 ? <span className="sc-stamp t-small rounded-full border-[1.5px] border-foreground px-[0.5em] font-semibold" style={wait(900)}>a new one</span> : null}
    </div>
  );
};
const Turn = ({ icon: Icon, strong, children }: { icon: typeof ArrowUpIcon; strong?: boolean; children?: ReactNode }) => (
  <p className="t-small flex items-center justify-center gap-[0.3em]"><Icon aria-label="then" className={cn("size-[1.3em] shrink-0", strong ? "[stroke-width:3.5]" : "text-muted-foreground")} />{children}</p>
);
export function AbCircle({ at }: { at: number }) {
  const cells: ReactNode[] = [
    <Place n={1} at={at} />, <Turn icon={ArrowRightIcon} />, <Place n={2} at={at} />,
    <Turn icon={ArrowUpIcon} strong={at === 4}>{at === 4 ? "back" : null}</Turn>, <span />, <Turn icon={ArrowDownIcon} />,
    <Place n={6} at={at} />, <span />, <Place n={3} at={at} />,
    <Turn icon={ArrowUpIcon}>{at >= 3 ? "all users" : null}</Turn>, <span />, <Turn icon={ArrowDownIcon} />,
    <Place n={5} at={at} />, <Turn icon={ArrowLeftIcon} />, <Place n={4} at={at} />,
  ];
  return (
    <Scene className="!max-w-[30em]">
      <div className="grid w-full grid-cols-[minmax(0,1fr)_1.6em_minmax(0,1fr)] items-center gap-x-[0.2em] gap-y-[0.15em]">
        {cells.map((c, i) => <Fragment key={i}>{c}</Fragment>)}
      </div>
    </Scene>
  );
}
