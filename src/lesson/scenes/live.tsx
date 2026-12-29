import { ArrowDownIcon, ArrowRightIcon, CheckIcon, CodeIcon, CopyIcon, EyeIcon, LockIcon, PlusIcon, RepeatIcon, ThumbsDownIcon, ThumbsUpIcon, UserRoundIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { APPS, CLICKERS, CLICKS, COMPLAINTS, DAILY, EARLIER, HAND, HOURS, JUDGE_TEST, PER, PUBLISHED, QUIET } from "./live.data";
import { Alert, Days, Field, Judge, Person, spread } from "./live-parts";
import { ARROW, Down } from "./parts";
import { BlankCard, Caption, CaseCard, Message, ModelReply, Scene, Slot, Unread } from "./reply-parts";
import { Bars, now, range, Say, Ticks, Title, wait } from "./shapes";

const num = (n: number) => n.toLocaleString("en-US");
/** For a small picture in a large panel. */
const LARGE = "min-[900px]:!text-[1.55em] min-[1200px]:!text-[1.75em]";
const Arrow = () => <ArrowRightIcon aria-hidden="true" className="size-[1.1em] shrink-0 text-muted-foreground" />;
const Small = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("t-small font-semibold", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;
const Box = ({ children, on, dashed, className, ms }: { children: ReactNode; on?: boolean; dashed?: boolean; className?: string; ms?: number }) => (
  <div {...now(!!on)} className={cn("rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.7em] py-[0.35em] text-center", on && "border-[2.5px] border-foreground bg-accent", dashed && "border-dashed", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</div>
);

/** Complaints in three months. January and February are alike, and March has twice as many. */
const Complaints = ({ className }: { className?: string }) => {
  const most = COMPLAINTS.march[0], months = [["Jan", COMPLAINTS.february[0]], ["Feb", COMPLAINTS.february[0]], ["Mar", most]] as const;
  return (
    <figure className={cn("t-small w-full", className)}>
      <div aria-hidden="true" className="relative mx-[1.5em] h-[3.4em] border-b border-muted-foreground">
        <svg viewBox="0 0 2 1" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <polyline points={months.map(([, n], i) => `${i},${1 - n / most}`).join(" ")} fill="none" strokeWidth="2.5" vectorEffect="non-scaling-stroke" className="sc-fade stroke-foreground" />
        </svg>
        {months.map(([m, n], i) => <i key={m} className="absolute block size-[0.6em] -translate-1/2 rounded-full bg-foreground" style={{ left: `${50 * i}%`, top: `${100 - (100 * n) / most}%` }} />)}
      </div>
      <figcaption className="mt-[0.2em] flex justify-between px-[0.6em] text-muted-foreground">{months.map(([m]) => <span key={m}>{m}</span>)}</figcaption>
    </figure>
  );
};

/* ---------- a wrong reply raises no error ---------- */
const Users = ({ n, label, on }: { n: number; label: string; on?: boolean }) => (
  <Box on={on} className="w-full max-w-[14em]">
    <div aria-hidden="true" className="flex flex-wrap justify-center gap-[0.15em]">{range(n).map((i) => <UserRoundIcon key={i} className="size-[1.1em]" />)}</div>
    <p className="t-small font-semibold">{label}</p>
  </Box>
);
const Flat = ({ name }: { name: string }) => (
  <div className="t-small w-full rounded-lg border bg-card px-[0.7em] py-[0.35em] text-left">
    <p className="text-muted-foreground">{name}</p>
    <svg aria-label={`${name}: flat`} role="img" viewBox="0 0 100 20" preserveAspectRatio="none" className="h-[1.6em] w-full border-b border-muted-foreground">
      <polyline points="0,12 12,11 24,12 36,11 48,12 60,11 72,12 84,11 100,12" fill="none" strokeWidth="2" vectorEffect="non-scaling-stroke" className="stroke-foreground" />
    </svg>
  </div>
);

const WAY = ["message", "search", "page", "prompt", "model", "reply"] as const;
type Stop = (typeof WAY)[number];
/** The way of one message through the app, from the top to the bottom. */
function Way({ lit = [], inside = {}, tags = {} }: { lit?: Stop[]; inside?: Partial<Record<Stop, ReactNode>>; tags?: Partial<Record<Stop, ReactNode>> }) {
  return (
    <ol className="flex w-full flex-col gap-[0.15em]">
      {WAY.map((stop, i) => (
        <li key={stop} className="flex flex-col items-center gap-[0.15em]">
          {i ? <ArrowDownIcon aria-hidden="true" className="size-[0.8em] text-muted-foreground" /> : null}
          <div className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)] items-center gap-[0.4em]">
            <span />
            <Box on={lit.includes(stop)} className="!py-[0.1em]"><p className="t-small font-semibold">{stop}</p>{inside[stop]}</Box>
            <span className="text-left">{tags[stop]}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
const Moves = ({ ms, name = "can move" }: { ms: number; name?: string }) => <span className="t-small sc-in inline-block rounded border-[1.5px] border-foreground bg-accent px-[0.4em] font-semibold" style={wait(ms)}>{name}</span>;

const MODELS = [["GPT-4", PUBLISHED.march, PUBLISHED.june], ["an older model", PUBLISHED.older.march, PUBLISHED.older.june]] as const;
export function LiveWatch({ at }: { at: number }) {
  if (at === 0) return (
    <Scene className="!gap-[0.3em]">
      <Slot className="!text-center">new prompt</Slot>
      <Down ms={150} />
      <Users n={3} label="a few users" />
      <Down ms={300} />
      <Users n={24} label="all users" />
      <p {...now(true)} className="sc-in mt-[0.6em] flex items-center gap-[0.3em] font-semibold" style={wait(600)}><EyeIcon aria-label="you watch" className="size-[2em]" /><span className="text-[1.8em] leading-none">?</span></p>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Caption>your servers, last hour</Caption>
      <div className="grid w-full grid-cols-2 gap-[0.5em]"><Flat name="errors" /><Flat name="time" /></div>
      <ModelReply className="mt-[0.8em]" label="say a reply" text="You have 60 days to return it." marks={[{ find: "60 days", tone: "bad" }]} ms={300} />
      <p {...now(true)} className="sc-in self-end rounded border-[1.5px] border-foreground bg-card px-[0.5em] font-mono font-semibold" style={wait(700)}>200 OK</p>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <div className="w-full">
        <Small className="mb-[0.3em] text-left">test set: every case passes</Small>
        <div className="text-[0.8em]"><Ticks list={range(10).map(() => true)} columns={10} step={20} /></div>
      </div>
      <div {...now(true)} className="w-full"><Small className="text-left">complaints</Small><Complaints /></div>
      <div className="flex w-full items-center gap-[0.6em]"><Small>releases in March</Small><Box dashed className="t-small flex-1 text-muted-foreground">none</Box></div>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Box className="w-full">
        <p className="t-small font-semibold">test set: the same cases each time</p>
        <div className="mt-[0.3em] grid grid-cols-4 gap-[0.3em]">{range(8).map((i) => <span key={i} className="rounded border bg-card px-[0.3em] py-[0.35em]"><Unread n={2} /></span>)}</div>
      </Box>
      <div {...now(true)} className="flex w-full flex-col gap-[0.4em] pt-[0.6em]">
        <Caption>say: new messages, outside the set</Caption>
        <Message className="sc-in">Can I pay with a gift card?</Message>
        <Message className="sc-in">My gift card does not work.</Message>
        <p className="sc-in self-end" style={wait(400)}><Say tone="bad">no case asks this</Say></p>
      </div>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Way lit={["page"]} inside={{ page: <p className="t-small">returns: <s className="text-muted-foreground">30 days</s> <b className="font-semibold">14 days</b></p> }} tags={{ page: <Moves ms={400} name="say: changed" /> }} />
    </Scene>
  );
  if (at === 5) return (
    <Scene className="text-left">
      <Title className="!mb-0">Right answers: is this number prime?</Title>
      {MODELS.map(([name, march, june], i) => (
        <div key={name} {...now(i === 0)} className={cn("w-full", i && "pt-[0.6em] text-muted-foreground")}>
          <Small className="mb-[0.2em]">{name}</Small>
          <Bars label="6em" room="3.4em" thick="1.2em" gap="0.35em" ms={i * 500} rows={[{ label: "March 2023", value: march / 100, text: `${march}%`, tone: i ? "quiet" : "ink" }, { label: "June 2023", value: june / 100, text: `${june}%`, tone: i ? "quiet" : "ink" }]} />
        </div>
      ))}
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      <Caption>100 requests, in the worst hour</Caption>
      <Field count={100} columns={10} marked={spread(100, PUBLISHED.affected)} label={`${PUBLISHED.affected} of 100 requests hit by the fault`} className="max-w-[11em]" />
      <Small ms={300}>{PUBLISHED.affected} large squares: hit by the fault</Small>
      <Box ms={600} className="mt-[0.4em] w-full"><p className="t-small font-semibold">their own tests</p><p className="t-small">did not show what users saw</p></Box>
    </Scene>
  );
  return (
    <Scene>
      <Way lit={["message", "page", "model"]} tags={{ message: <Moves ms={200} />, page: <Moves ms={350} />, model: <Moves ms={500} name="both can move" /> }} inside={{ model: <p className="t-small">on a server</p> }} />
    </Scene>
  );
}

/* ---------- find what moved ---------- */
const Starts = () => (
  <div className="grid w-full grid-cols-2 items-stretch gap-[0.6em]">
    <Box ms={0}><Complaints /><p className="t-small font-semibold">complaints go up</p></Box>
    <Box ms={300} className="flex flex-col items-center justify-center gap-[0.4em]"><Alert>look</Alert><p className="t-small font-semibold">a check on your replies sends it</p></Box>
  </div>
);
const RATES = [["February", PER.february, COMPLAINTS.february], ["March", PER.march, COMPLAINTS.march]] as const;
/** The two ways after a test run. `lit` is the one that the words follow. */
const Paths = ({ lit }: { lit?: 0 | 1 }) => (
  <div className="grid w-full grid-cols-2 gap-[0.6em]">
    {["it fell", "it did not fall"].map((path, i) => <Box key={path} on={lit === i} className={cn("t-small", lit === 1 - i && "text-muted-foreground")}><p className="font-semibold">{path}</p></Box>)}
  </div>
);
const Parts = ({ head, parts, ms }: { head: string; parts: string[]; ms: number }) => (
  <Box ms={ms} className="flex flex-col items-center gap-[0.3em] !px-[0.3em]">
    <p className="t-small font-semibold">{head}</p>
    <ArrowDownIcon aria-hidden="true" className="size-[1em]" />
    {parts.map((part) => <p key={part} className="t-small w-full rounded border bg-card px-[0.3em]">look at: <b className="font-semibold">{part}</b></p>)}
  </Box>
);
/** Say marks of one month, at their places from 0 to 100, and complaints that rise in it. */
const CHANGES = [["release", 14], ["settings", 38], ["page", 58], ["status page", 84]] as const;
const RISE = [2, 2, 3, 2, 3, 3, 5, 6, 8, 9, 10, 11];
/** Say counts: two groups of fails, before and now. */
const GROUPS = [["gift cards", 0, 5, "new"], ["hard questions", 3, 8, "grew"]] as const;
export function LiveMoved({ at }: { at: number }) {
  if (at === 0) return <Scene><Caption>two ways a search starts</Caption><Starts /></Scene>;
  if (at <= 2) return (
    <Scene className={cn("text-left", LARGE)}>
      <Title className="!mb-0">Say: complaints per 1,000 chats</Title>
      <div className="w-full">
        <Bars label="5em" room="2em" rows={RATES.slice(0, at).map(([month, per]) => ({ label: month, value: per / 8, text: per, tone: at === 2 && month === "February" ? "quiet" : "ink", id: month }))} />
      </div>
      {RATES.slice(0, at).map(([month, , [complaints, chats]]) => <Caption key={month} ms={300}>{month}: {complaints} complaints in {num(chats)} chats</Caption>)}
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Message>say: “You told me 60 days. It is 30.”</Message>
      <Box ms={200} className="w-full !text-left"><p className="t-small font-semibold">its trace</p><p className="t-small">message, pages, settings, model version, reply</p></Box>
      <div {...now(true)} className="w-full pt-[0.4em] text-left">
        <Small className="mb-[0.3em]">March: complaints, and what changed</Small>
        <div aria-hidden="true" className="relative h-[3.6em] border-b border-muted-foreground">
          {CHANGES.map(([, day], i) => <span key={day} className="sc-fade absolute top-0 bottom-0 w-0 border-l border-dashed border-muted-foreground" style={{ left: `${day}%`, ...wait(400 + i * 120) }} />)}
          {RISE.map((n, i) => <i key={i} className="sc-fade absolute block size-[0.45em] -translate-x-1/2 translate-y-1/2 rounded-full bg-foreground" style={{ left: `${(100 * (i + 0.5)) / RISE.length}%`, bottom: `${8 * n}%`, ...wait(i * 60) }} />)}
        </div>
        <ul className="relative h-[1.5em]">{CHANGES.map(([thing, day], i) => <li key={thing} className="t-small sc-fade absolute -translate-x-1/2 font-semibold whitespace-nowrap" style={{ left: `${day}%`, ...wait(400 + i * 120) }}>{thing}</li>)}</ul>
      </div>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Slot className="!text-center">your test set</Slot>
      <Down ms={200} />
      <Box ms={300} on className="w-full"><p className="t-small font-semibold">your app, as a customer reaches it</p><p className="t-small font-normal">a few runs for each case</p></Box>
      <Down ms={500} />
      <Paths />
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Paths lit={0} />
      <Caption>cases that passed before now fail: compare their traces</Caption>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        {([["old trace", "30 days"], ["new trace", "14 days"]] as const).map(([name, days], i) => <Box key={name} ms={100 + i * 100} className="t-small"><p className="text-muted-foreground">{name}, its page</p><p>returns: <b className="rounded-[2px] font-semibold outline-2 outline-offset-1 outline-foreground">{days}</b></p></Box>)}
      </div>
      <div className="grid w-full grid-cols-2 items-start gap-[0.6em]">
        <Parts head="a different page text" parts={["pages", "search"]} ms={200} />
        <Parts head="same page text" parts={["model", "its servers", "your settings"]} ms={500} />
      </div>
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      <Paths lit={1} />
      <Caption>say: today’s replies, a few picked by chance</Caption>
      <Field count={300} columns={30} marked={spread(300, 12)} label="12 of 300 replies picked" className="max-w-[17em]" />
      <Down ms={300} />
      <div className="w-full text-[0.8em]"><Ticks list={range(12).map((i) => i % 3 !== 1)} columns={12} ms={400} step={40} /></div>
      <Down ms={900} />
      <div className="grid w-full grid-cols-2 gap-[0.6em]">{[0, 1].map((i) => <Box key={i} ms={900 + i * 100} className="t-small">a group of fails<Unread n={2} className="mt-[0.3em]" /></Box>)}</div>
    </Scene>
  );
  return (
    <Scene className="text-left">
      <Paths lit={1} />
      <Caption>say the fails in each group</Caption>
      {GROUPS.map(([group, before, today, word], i) => (
        <div key={group} className="w-full" {...now(true)}>
          <p className="t-small font-semibold">{group}: {word}</p>
          <Bars label="5em" room="2em" thick="1.1em" gap="0.3em" ms={i * 300} rows={[{ label: "before", value: before / 10, text: before, tone: "quiet" }, { label: "now", value: today / 10, text: today }]} />
        </div>
      ))}
    </Scene>
  );
}

/* ---------- a sample each day ---------- */
const TRACE = [["message", "“Where is my order?”"], ["pages", "the shipping page"], ["settings", "temperature 0"], ["model version", "the one that wrote it"], ["reply", "“It arrives on Friday.”"]] as const;
const Gone = () => <i aria-label="removed" role="img" className="mx-[0.1em] inline-block h-[0.85em] w-[4em] rounded-[2px] bg-foreground align-[-0.1em]" />;
const Trace = ({ hidden }: { hidden?: boolean }) => (
  <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.45em] text-left">
    <p className="t-small text-muted-foreground">say a trace</p>
    <dl className="t-small grid grid-cols-[auto_minmax(0,1fr)] gap-x-[0.8em] gap-y-[0.2em]">
      {TRACE.map(([part, value], i) => (
        <Fragment key={part}>
          <dt className="sc-fade text-muted-foreground" style={wait(i * 120)}>{part}</dt>
          <dd className="sc-fade font-semibold" style={wait(i * 120)}>{hidden && !i ? <>“I am <Gone />, at <Gone />. Where is my order?”</> : value}</dd>
        </Fragment>
      ))}
    </dl>
  </div>
);
/** Say chats: how many replies each one has, which one is picked, and a second pick that is left out. */
const CHATS = [[3, 1, -1], [2, -1, -1], [4, 2, 0], [3, -1, -1], [2, 0, -1]] as const;
const LIVE_CHECKS = ["days check", "promise check", "order number check", "length check"];
export function LiveSample({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Small>{num(DAILY.all)} replies of one day, one square each</Small>
      <Field count={DAILY.all} columns={50} marked={spread(DAILY.all, DAILY.picked)} label={`${DAILY.picked} of ${num(DAILY.all)} replies picked by chance`} className="max-w-[17em]" />
      <Small ms={400}>{DAILY.picked} large ones: picked by chance</Small>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Caption>say five chats, each reply a box</Caption>
      <ol className="grid w-full grid-cols-5 items-start gap-[0.4em]">
        {CHATS.map(([replies, picked, out], c) => (
          <li key={c} className="flex flex-col gap-[0.25em]">
            <span className="t-small text-muted-foreground">chat {c + 1}</span>
            {range(replies).map((i) => <span key={i} {...now(i === picked)} className={cn("sc-in block rounded border bg-card px-[0.3em] py-[0.4em]", i === picked && "border-[2.5px] border-foreground bg-accent", i === out && "border-[1.5px] border-dashed border-foreground")} style={wait(c * 90 + i * 60)}>{i === picked ? <span className="t-small block font-semibold">pick</span> : i === out ? <span className="t-small block leading-tight">left out</span> : <Unread n={2} />}</span>)}
          </li>
        ))}
      </ol>
      <Small ms={700}>two picks in one chat: keep one</Small>
    </Scene>
  );
  if (at === 2) return <Scene><Trace /><div className="flex w-full items-center justify-center gap-[0.6em]"><Small>grade it:</Small><Slot ms={700}><Say tone="ok">pass</Say></Slot><span className="t-small">or</span><Slot ms={800}><Say tone="bad">fail</Say></Slot></div></Scene>;
  if (at === 3) return (
    <Scene>
      <Trace hidden />
      <p {...now(true)} className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(500)}><LockIcon aria-label="locked" className="size-[1.4em]" />only a few people read it</p>
      <Box ms={800} className="t-small w-full"><p>say: delete on <b className="font-semibold">30 April</b></p></Box>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Days dots={[...EARLIER.map((share, i) => ({ day: i + 1, share, grey: true })), { day: EARLIER.length + 1, share: (100 * DAILY.passed) / DAILY.picked, big: true }]} step={120}>
        <span {...now(true)} className="sc-in absolute font-semibold whitespace-nowrap" style={{ left: "18%", top: "55%", ...wait(1100) }}>today: {DAILY.passed} of {DAILY.picked}, {Math.round((100 * DAILY.passed) / DAILY.picked)}%</span>
      </Days>
      <Caption>say the days before. One dot for each day.</Caption>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Small className="self-start">test case</Small>
      <CaseCard message="a fixed message" sees="its page" rule="the rule of the case" />
      <Small className="self-start pt-[0.6em]">real message</Small>
      <div {...now(true)} className="sc-in w-full rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.45em] text-left" style={wait(300)}>
        <Message>say: “Can I still return it?”</Message>
        <p className="t-small mt-[0.4em] rounded border border-dashed border-muted-foreground px-[0.5em] text-muted-foreground">rule: none</p>
      </div>
      <Small ms={600}>grading these: online evaluation</Small>
    </Scene>
  );
  if (at === 6) return (
    <Scene>
      <Box ms={0} className="w-full"><p className="t-small font-semibold">a real reply, with no right answer</p><Unread className="mt-[0.3em]" /></Box>
      <Down ms={200} />
      <div className="grid w-full grid-cols-2 items-start gap-[0.8em]">
        <div className="flex flex-col items-center gap-[0.4em]"><Person /><p className="t-small">grades until the judge passes its test</p></div>
        <Box on ms={400} className="flex flex-col items-center gap-[0.3em]">
          <Judge />
          <p className="t-small font-normal">gets only:</p>
          {["the page", "the message", "the reply"].map((part) => <p key={part} className="t-small w-full rounded border bg-card px-[0.3em]">{part}</p>)}
        </Box>
      </div>
      <div className="w-full max-w-[28em] text-[0.6em]"><Ticks list={range(JUDGE_TEST.bad).map(() => false)} columns={17} ms={500} step={8} framed={spread(JUDGE_TEST.bad, JUDGE_TEST.caught)} /></div>
      <Small ms={800}>framed: the judge caught {JUDGE_TEST.caught}. The others: missed.</Small>
      <Caption ms={900}>in our test: AI agents graded all {JUDGE_TEST.bad} as bad</Caption>
    </Scene>
  );
  if (at === 8) return (
    <Scene>
      <Small>code checks on every reply</Small>
      {LIVE_CHECKS.map((name, i) => <Box key={name} ms={i * 150} className="flex w-full items-center gap-[0.6em]"><CodeIcon aria-hidden="true" className="size-[1.3em] shrink-0" /><span className="t-small font-semibold">{name}</span></Box>)}
      <Caption ms={700}>count their fails each hour</Caption>
    </Scene>
  );
  const most = Math.max(...HOURS);
  return (
    <Scene>
      <Small>say: replies with “I don’t know”, hour by hour</Small>
      <div {...now(true)} className="flex h-[5em] w-full items-end gap-[0.3em] border-b border-muted-foreground">
        {HOURS.map((n, i) => (
          <span key={i} className={cn("sc-rise relative block flex-1 rounded-t-[2px]", n === most ? "border-[2px] border-b-0 border-foreground bg-accent" : "bg-foreground/35")} style={{ height: `${(100 * n) / most}%`, ...wait(i * 60) }}>
            {n === most ? <b className="t-small absolute top-0 left-full ml-[0.3em] font-semibold whitespace-nowrap">{n} in one hour</b> : null}
          </span>
        ))}
      </div>
      <Days className="pt-[0.4em]" dots={[...EARLIER, 88].map((share, i) => ({ day: i + 1, share, grey: i < EARLIER.length, big: i === EARLIER.length }))}>
        <span className="sc-fade absolute font-semibold whitespace-nowrap" style={{ left: "18%", top: "60%", ...wait(800) }}>today’s dot barely moves</span>
      </Days>
    </Scene>
  );
}

/* ---------- what users click and do ---------- */
const Thumb = ({ up, on }: { up?: boolean; on?: boolean }) => {
  const Icon = up ? ThumbsUpIcon : ThumbsDownIcon;
  return <span {...now(!!on)} className={cn("grid size-[2em] place-items-center rounded-md border bg-card", on && "border-[2px] border-foreground bg-accent")}><Icon aria-label={up ? "thumbs up" : "thumbs down"} className="size-[1.1em]" /></span>;
};
export function LiveUsers({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Message>say: “Where is my order?”</Message>
      <ModelReply label="say a reply" text="It arrives on Friday." />
      <div className="sc-in flex gap-[0.4em] self-end" style={wait(300)}><Thumb up on /><Thumb on /></div>
      <Small ms={500} className="self-end">explicit feedback</Small>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Small>{num(CLICKERS.users)} users read a reply, one square each</Small>
      <Field count={CLICKERS.users} columns={40} marked={spread(CLICKERS.users, CLICKERS.clicks)} label={`${CLICKERS.clicks} of ${num(CLICKERS.users)} users click`} className="max-w-[17em]" />
      <Small ms={400}>say: {CLICKERS.clicks} large ones click</Small>
      <Caption ms={600}>chance did not pick them</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <BlankCard label="after a reply" />
      <Down ms={200} />
      {([[RepeatIcon, "asks the same again"], [CopyIcon, "copies the reply"], [UserRoundIcon, "asks for a person"]] as const).map(([Icon, deed], i) => (
        <Box key={deed} ms={300 + i * 200} className="flex w-full items-center gap-[0.6em]"><Icon aria-hidden="true" className="size-[1.4em] shrink-0" /><span className="t-small font-semibold">{deed}</span></Box>
      ))}
      <Small ms={900}>implicit feedback</Small>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <ModelReply label="say a reply" text="Your money is back by 3 May." marks={[{ find: "3 May", tone: "bad" }]} />
      <p className="sc-in flex items-center gap-[0.5em] self-end font-semibold" style={wait(300)}><CopyIcon aria-hidden="true" className="size-[1.3em]" />copied</p>
      <Down ms={500} />
      <Box ms={700} className="w-full"><p className="t-small font-semibold">weeks later: the date was wrong</p></Box>
    </Scene>
  );
  return (
    <Scene>
      <div {...now(true)} className="grid w-full grid-cols-2 items-start gap-[0.8em]">
        <div className="flex flex-col items-center gap-[0.4em]">
          <Small>clicks and actions</Small>
          <Down ms={200} />
          <Box ms={300} className="w-full"><p className="t-small font-semibold">chats to read</p>{range(3).map((i) => <Unread key={i} n={2} className="mt-[0.4em]" />)}</Box>
        </div>
        <div className="flex flex-col items-center gap-[0.4em] border-l pl-[0.8em]">
          <Small>random sample</Small>
          <Down ms={500} />
          <Box ms={600} on className="w-full"><p className="t-small font-semibold">the number you follow</p></Box>
        </div>
      </div>
    </Scene>
  );
}

/* ---------- what a click count says ---------- */
const Replies = () => (
  <div className="t-small flex items-center gap-[0.4em] font-semibold">
    <div className="flex h-[1.8em] flex-1 overflow-hidden rounded-[0.25em] border border-muted-foreground">
      <span className="flex items-center justify-center gap-[0.3em] bg-foreground/10" style={{ width: `${(100 * APPS.good) / (APPS.good + APPS.bad)}%` }}><CheckIcon aria-hidden="true" className="size-[1em] text-good" strokeWidth={3} />{APPS.good} good</span>
      <span className="flex flex-1 items-center justify-center border-l-[2px] border-foreground"><XIcon aria-label="bad" className="size-[1em] text-bad" strokeWidth={3} /></span>
    </div>
    {APPS.bad}
  </div>
);
const Clicks = ({ ups, downs, share }: { ups: number; downs: number; share: number }) => (
  <div {...now(true)} className="sc-in">
    <div aria-hidden="true" className="flex flex-wrap gap-[0.1em] pt-[0.3em]">
      {range(ups).map((i) => <ThumbsUpIcon key={i} className="size-[0.95em]" />)}
      {range(downs).map((i) => <ThumbsDownIcon key={i} className="size-[0.95em] fill-foreground" />)}
    </div>
    <p className="t-small"><b className="font-semibold">{ups} up, {downs} down: {share}% up</b></p>
  </div>
);
const ASKS = [["app A", "a button under each reply", APPS.a, CLICKS.a], ["app B", "asks when a chat is solved", APPS.b, CLICKS.b]] as const;
export function LiveClicks({ at }: { at: number }) {
  if (at === 3) return (
    <Scene>
      <Message>say: “I can still return it, right?”</Message>
      <ModelReply label="say a reply" text="Yes, you still can! Great that you asked." marks={[{ find: "Yes, you still can!", tone: "bad" }]} />
      <div {...now(true)} className="sc-in flex items-center gap-[0.5em] self-end" style={wait(400)}><Thumb up on /><Say tone="bad">and it is wrong</Say></div>
    </Scene>
  );
  return (
    <Scene className="text-left">
      <Caption>say both apps write {APPS.good} good and {APPS.bad} bad replies</Caption>
      {ASKS.map(([app, how, rates, clicks], i) => (
        <div key={app} className={cn("w-full rounded-lg border bg-card px-[0.7em] py-[0.4em]", at === i + 1 && "border-[1.5px] border-foreground")}>
          <p className="t-small"><b className="font-semibold">{app}</b>{at ? `: ${how}` : ""}</p>
          <Replies />
          {at > i ? <><p className="t-small">happy: {rates.up} in 100 click. Unhappy: {rates.down} in 100.</p><Clicks {...clicks} /></> : null}
        </div>
      ))}
    </Scene>
  );
}

/* ---------- the whole picture ---------- */
const STAGES = ["app", "sample", "day’s dot", "counts, clicks", "what moved?", "test set"];
const LIT = [1, 3, 4, 5];
/** Say days: twenty quiet days, then days at a lower share. */
const DROP = QUIET.slice(0, 20).concat(QUIET.slice(20, 30).map((share) => share - 10)).map((share, i) => ({ day: i + 1, share, grey: i < 20 }));
const WHOLE: ReactNode[] = [
  <>
    <div className="flex flex-wrap items-center justify-center gap-[0.4em]"><Slot>message</Slot><Arrow /><Slot>app</Slot><Arrow /><Slot>reply</Slot></div>
    <div className="flex flex-wrap items-center justify-center gap-[0.4em]"><Slot>today’s replies</Slot><Arrow /><Slot on>picked by chance</Slot><Arrow /><Slot>graded</Slot></div>
    <Days low dots={QUIET.slice(0, 20).map((share, i) => ({ day: i + 1, share, grey: i < 19, big: i === 19 }))} />
  </>,
  <>
    <Days low dots={QUIET.slice(0, 20).map((share, i) => ({ day: i + 1, share }))} />
    <div className="grid w-full grid-cols-2 gap-[0.5em]">
      <Slot on>code counts on every reply, each hour</Slot>
      <Slot on>chats that clicks and actions point to, to read</Slot>
    </div>
  </>,
  <>
    <Days low dots={DROP} levels={[{ at: 100 * HAND.line, label: "line", kind: "alert" }]} bells={[{ day: DROP.find((d) => d.share < 100 * HAND.line)!.day, label: "alert" }]} />
    <p className="t-small font-semibold">read complaints, look at what changed, run the test set</p>
    <div className="grid w-full grid-cols-2 gap-[0.5em]"><Slot on>it fell: compare traces</Slot><Slot on>it did not: read today’s fails</Slot></div>
  </>,
  <>
    <Box className="w-full">
      <p className="t-small font-semibold">test set</p>
      <div className="mt-[0.3em] grid grid-cols-4 gap-[0.3em]">
        {range(7).map((i) => <span key={i} className="rounded border bg-card px-[0.3em] py-[0.4em]"><Unread n={2} /></span>)}
        <span className="sc-drop grid place-items-center rounded border-[2.5px] border-foreground bg-accent" style={wait(400)}><PlusIcon aria-label="new case" className="size-[1.4em]" /></span>
      </div>
    </Box>
    <p className="t-small font-semibold">a new failure that matters becomes a case</p>
  </>,
];
export function LiveWhole({ at }: { at: number }) {
  return (
    <div className="mx-auto flex w-full max-w-[52em] flex-col items-center gap-[0.8em] text-center min-[900px]:text-[1.15em] min-[1200px]:text-[1.2em]">
      <ol className="flex w-full flex-wrap items-center justify-center gap-y-[0.4em]">
        {STAGES.map((name, i) => (
          <li key={name} className="flex items-center">
            {i ? <ArrowRightIcon aria-hidden="true" className={cn(ARROW, "mx-[0.15em] !size-[0.9em]")} /> : null}
            <span {...now(LIT[at] === i)} className={cn("t-small block rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.5em] py-[0.15em] whitespace-nowrap", LIT[at] === i && "border-[2.5px] border-foreground bg-accent font-semibold")}>{name}</span>
          </li>
        ))}
      </ol>
      <div key={at} className="sc-in flex w-full max-w-[24em] flex-col items-center gap-[0.5em] rounded-lg border bg-card px-[0.9em] py-[0.55em]" style={wait(300)}>{WHOLE[at]}</div>
    </div>
  );
}
