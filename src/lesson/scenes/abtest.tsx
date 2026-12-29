import { FlagIcon, GavelIcon, HashIcon, HourglassIcon, LogOutIcon, MessageSquareIcon, NotebookPenIcon, PackageIcon, SplitIcon, ThumbsUpIcon, TriangleAlertIcon, UsersIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Answer, Days, Die, fillOf, GapLine, Group, Lines, Pair, People, Person, type Side, Swatch } from "./abtest-parts";
import { AA, COUNTED, LOST, LUCK, LUCK_PLAN, PEOPLE, PLAN, SALE, SOLVED } from "./abtest.data";
import { Cross, Tick } from "./checks-parts";
import { Down } from "./parts";
import { ANSWER } from "./release-parts";
import { Caption, Message, ModelReply, Scene, Slot, Unread } from "./reply-parts";
import { Bars, now, range, Ticks, Title, wait } from "./shapes";

const num = (n: number) => n.toLocaleString("en-US");
const [ANA, BEN, CARA] = PEOPLE as [(typeof PEOPLE)[number], (typeof PEOPLE)[number], (typeof PEOPLE)[number]];

interface Column { value: number; text: ReactNode; label: ReactNode; side?: Side; unmeasured?: boolean; ms?: number }
/** Upright bars on one scale from 0 to 100. A bar has the fill of its prompt, so old and new look the same in every picture. */
const Columns = ({ items, className, height = "9em" }: { items: Column[]; className?: string; height?: string }) => (
  <div className={cn("grid w-full gap-[0.6em]", className)} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
    {items.map((c, i) => (
      <div key={i} className="sc-in flex min-w-0 flex-col items-center justify-end" style={wait(c.ms ?? i * 250)}>
        <div className="flex w-full max-w-[4em] flex-col justify-end border-b-[1.5px] border-muted-foreground" style={{ height }}>
          <b className="shrink-0 font-semibold">{c.text}</b>
          <i aria-hidden="true" data-mark={c.value} className={cn("sc-rise block w-full shrink-0 rounded-t-[3px]", c.unmeasured ? "border-[2px] border-b-0 border-dashed border-foreground" : c.side ? cn("border border-foreground", fillOf(c.side)) : "bg-foreground")} style={{ height: `calc((${height} - 1.7em) * ${c.value / 100})`, ...wait((c.ms ?? i * 250) + 150) }} />
        </div>
        <p className="t-small min-h-[2.8em]">{c.label}</p>
      </div>
    ))}
  </div>
);

/* ---------- before and after ---------- */
const Week = ({ title, parcels, ms = 0 }: { title: ReactNode; parcels: number; ms?: number }) => (
  <div className="sc-in flex flex-col items-center gap-[0.3em] rounded-lg border bg-card p-[0.45em]" style={wait(ms)}>
    <p className="t-small font-semibold">{title}</p>
    <div role="img" aria-label={`${parcels} of 10 questions are about a parcel`} className="grid w-full grid-cols-5 gap-[0.2em]">
      {range(10).map((i) => (
        <span key={i} className={cn("sc-in grid h-[1.7em] place-items-center rounded-[0.25rem] border", i < parcels ? "border-[1.5px] border-foreground bg-accent" : "text-muted-foreground")} style={wait(ms + i * 40)}>
          {i < parcels ? <PackageIcon className="size-[1.1em]" /> : <MessageSquareIcon className="size-[0.9em]" />}
        </span>
      ))}
    </div>
  </div>
);
const ParcelKey = () => <p className="t-small flex items-center justify-center gap-[0.35em]"><PackageIcon aria-hidden="true" className="size-[1.1em]" />a question about a parcel: hard</p>;
/** A coin, not a die: a die is luck, and this is the way that the split is made. */
const Coin = () => (
  <span role="img" aria-label="a coin" className="sc-drop grid size-[2.6em] place-items-center rounded-full border-[2px] border-foreground bg-card">
    <i className="block size-[1.7em] rounded-full border border-foreground [background:linear-gradient(90deg,var(--foreground)_50%,transparent_50%)]" />
  </span>
);
const PROMPTS = [["control", "old prompt"], ["variant", "new prompt"]] as const;

export function AbWeeks({ at }: { at: number }) {
  if (at === 0) {
    const asks = [...range(7).map(() => 100 - SALE.sale.old), ...range(7).map(() => 100 - SALE.after.new)];
    return (
      <Scene>
        <Slot ms={0} className="flex items-center gap-[0.5em]"><Tick />new prompt wins on the test set</Slot>
        <Down ms={150} />
        <Slot ms={250} on><UsersIcon aria-hidden="true" className="mr-[0.4em] inline size-[1.1em] align-[-0.2em]" />Monday: all users get it</Slot>
        <p className="t-small self-start font-semibold">users who ask for a person</p>
        <Lines series={[{ values: asks, kind: "ink" }]} from={0} to={60} days={14} ends={["week before", "this week"]} />
      </Scene>
    );
  }
  if (at === 1) return (
    <Scene>
      <Pair>
        <Week title="sale week" parcels={SALE.parcel[0]! / 10} />
        <Week title="week after" parcels={SALE.parcel[1]! / 10} ms={400} />
      </Pair>
      <ParcelKey />
    </Scene>
  );
  if (at === 2 || at === 3) return (
    <Scene>
      <Title className="!mb-0">solved without a person</Title>
      <Columns items={[
        { value: SALE.sale.old, text: `${SALE.sale.old}%`, label: <>old prompt,<br />sale week</>, side: "control" },
        { value: SALE.after.new, text: `${SALE.after.new}%`, label: <>new prompt,<br />this week</>, side: "variant" },
        ...(at === 3 ? [{ value: SALE.after.old, text: `say ${SALE.after.old}%`, label: <>old prompt,<br />this week</>, unmeasured: true, ms: 600 }] : []),
      ]} />
      {at === 3 ? (
        <div className="grid w-full grid-cols-6 text-center">
          <p className="sc-in col-span-4 col-start-1 row-start-1 mx-[16.6%] border-t-[2px] border-foreground font-semibold" style={wait(250)}>{SALE.after.new - SALE.sale.old} better?</p>
          <p {...now(true)} className="sc-in col-span-4 col-start-3 row-start-2 mx-[16.6%] border-t-[2px] border-foreground font-semibold" style={wait(1000)}>{SALE.after.old - SALE.after.new} worse</p>
        </div>
      ) : null}
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <p className="t-small font-semibold">one week</p>
      <People n={10} />
      <Down ms={300} />
      <Pair>
        {PROMPTS.map(([side, prompt], i) => <Group key={side} side={side} title={prompt} ms={400 + i * 200}><People n={5} ms={600 + i * 200} /></Group>)}
      </Pair>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <Coin />
      <p className="t-small">a coin picks the group of each user</p>
      <Pair>
        {PROMPTS.map(([side, prompt], i) => <Group key={side} side={side} note={prompt} on ms={200 + i * 200}><People n={5} ms={500 + i * 150} /></Group>)}
      </Pair>
    </Scene>
  );
  return (
    <Scene>
      <p className="t-small font-semibold">the same week, the same mix</p>
      <Pair>
        {PROMPTS.map(([side, prompt], i) => (
          <Group key={side} side={side} ms={i * 200}>
            <Week title={<span className="underline decoration-2 underline-offset-[0.2em]">{prompt}</span>} parcels={5} ms={200 + i * 200} />
          </Group>
        ))}
      </Pair>
      <ParcelKey />
      <Caption ms={900}>only the prompt differs</Caption>
    </Scene>
  );
}

/* ---------- one user, one version ---------- */
const Name = ({ children }: { children: ReactNode }) => <b className="w-[3em] text-left font-semibold">{children}</b>;
export function AbSplit({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Person name={ANA.name} ms={0} />
      {(["control", "variant"] as const).map((side, i) => (
        <Slot key={side} ms={200 + i * 300} className="flex w-full items-center justify-between gap-[0.6em]">
          <span>{i ? "night" : "morning"}: chat</span><span className="flex items-center gap-[0.4em]"><Swatch side={side} />{i ? "new prompt" : "old prompt"}</span>
        </Slot>
      ))}
      <Down ms={800} />
      <Slot ms={900} on className="w-full">{ANA.name} asks for a person.<br />Which prompt is at fault? <b>?</b></Slot>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <Group side="control" title={`${ANA.name}: one group, all the time`} on className="w-full !py-[0.8em]">
        <div role="img" aria-label={`${ANA.chats} chats, none needed a person`} className="w-full text-[1.3em]"><Ticks list={range(ANA.chats).map(() => true)} columns={4} step={90} /></div>
      </Group>
      <Caption ms={900}>{ANA.chats} chats, and none needed a person</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      {[BEN, CARA].map((p, i) => <Slot key={p.name} ms={i * 200} className="flex items-center gap-[0.6em]"><Name>{p.name}</Name>{p.chats} chat<Cross label="needed a person" /></Slot>)}
      <p className="t-small mt-[0.4em] self-start font-semibold">by chats: {COUNTED.solved} of {COUNTED.chats} = {COUNTED.share}%</p>
      <div role="img" aria-label={`${COUNTED.solved} of ${COUNTED.chats} chats solved`} className="w-full"><Ticks list={range(COUNTED.chats).map((i) => i < COUNTED.solved)} columns={COUNTED.chats} ms={500} /></div>
      <p {...now(true)} className="t-small self-start font-semibold">by users: {COUNTED.userSolved} of {COUNTED.users}</p>
      <div role="img" aria-label={`${COUNTED.userSolved} of ${COUNTED.users} users solved`} className="w-full"><Ticks list={range(COUNTED.users).map((i) => i < COUNTED.userSolved)} columns={COUNTED.chats} ms={1200} step={150} /></div>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <p className="t-small">{ANA.name}’s {ANA.chats} chats, counted as {ANA.chats} users</p>
      <div className="grid w-full grid-cols-4 gap-y-[0.4em]">
        {range(ANA.chats).map((i) => <Person key={i} mark="ok" name={ANA.name} ms={i * 100} />)}
      </div>
      <p {...now(true)} className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(1100)}><Die />{ANA.name}’s luck counts {ANA.chats} times</p>
    </Scene>
  );
  return (
    <Scene>
      <Title className="!mb-0">one result for each user</Title>
      <div className="grid w-full grid-cols-3">
        {[ANA, BEN, CARA].map((p, i) => <Person key={p.name} name={p.name} mark={p.person ? "bad" : "ok"} ms={i * 250} />)}
      </div>
      <Slot ms={900} on>solved: no chat in the first 24 hours needed a person</Slot>
    </Scene>
  );
}

/* ---------- one number and its guards ---------- */
const Card = ({ head, children, on, ms, className }: { head?: ReactNode; children?: ReactNode; on?: boolean; ms?: number; className?: string }) => (
  <div {...now(!!on)} className={cn("t-small flex w-full flex-col gap-[0.25em] rounded-lg border bg-card px-[0.7em] py-[0.4em] text-left", on && "border-[2px] border-foreground", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    {head ? <p className="font-semibold">{head}</p> : null}
    {children}
  </div>
);
const NUMBERS = ["waiting time", "clicks", "thumbs up", "chats per user", "solved users", "length of replies"];
/** A limit on a gauge: the bar may move, and the upright line is as far as it may go. */
const Gauge = () => (
  <span aria-hidden="true" className="relative block h-[0.7em] w-[5em] shrink-0 rounded-[3px] border border-muted-foreground">
    <i className="absolute inset-y-0 left-0 block w-[45%] bg-foreground/35" />
    <i className="absolute -inset-y-[0.3em] left-[70%] block w-[3px] bg-foreground" />
  </span>
);
const GUARDS = [["users who come back", "say at most +2 points"], ["empty promises", "say at most +1 point"], ["waiting time", "say at most 1 second more"], ["cost of a chat", "say at most 20% more"]];
export function AbNumber({ at }: { at: number }) {
  if (at === 0) return (
    <Scene>
      <Title className="!mb-0">before the test starts</Title>
      <ul className="grid w-full grid-cols-2 gap-[0.5em]">
        {NUMBERS.map((n, i) => (
          <li key={n} {...now(n === "solved users")} className="sc-in relative rounded-md border bg-card px-[0.6em] py-[0.45em]" style={wait(i * 100)}>
            <span className="t-small">{n}{n === "thumbs up" ? <Die className="ml-[0.4em] inline" /> : null}</span>
            {n === "solved users" ? <i aria-hidden="true" className="sc-stamp absolute -inset-[0.25em] block rounded-[50%] border-[2.5px] border-foreground" style={wait(1000)} /> : null}
          </li>
        ))}
      </ul>
      <Caption ms={1300}>circled: the primary metric<br />die: looks better by luck</Caption>
    </Scene>
  );
  if (at === 1) return (
    <Scene>
      <div role="img" aria-label={`${SOLVED / 10} of 10 users are solved`} className="grid w-full grid-cols-5 gap-y-[0.4em]">
        {range(10).map((i) => <Person key={i} mark={i < SOLVED / 10 ? "ok" : "bad"} ms={i * 80} />)}
      </div>
      <Caption><Tick label="solved" className="inline" /> solved <Cross label="needed a person" className="inline" /> needed a person</Caption>
      <Slot ms={900} on className="w-full">share of solved users: <b>{SOLVED / 10} of 10</b><br />deflection rate, or containment rate</Slot>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Message className="sc-in">Where is my parcel?</Message>
      <ModelReply text="I can’t help with that." ms={250} />
      <p className="sc-in t-small self-end rounded-md border border-dashed border-muted-foreground px-[0.6em] py-[0.2em] text-muted-foreground" style={wait(500)}>“talk to a person”: hard to find</p>
      <p className="sc-in flex items-center gap-[0.4em]" style={wait(800)}><LogOutIcon aria-hidden="true" className="size-[1.2em]" />the user gives up and leaves</p>
      <Down ms={950} />
      <Slot ms={1100} on className="flex items-center gap-[0.4em]">counted as <Tick label="solved" />solved</Slot>
      <p className="sc-in t-small rounded border-[1.5px] border-foreground bg-accent px-[0.6em] font-semibold" style={wait(1400)}>this count is the mistake: the user got no help</p>
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Card head="main number" ms={0} className="border-[2px] border-foreground">share of solved users</Card>
      <Card head="guard" on ms={300} className="w-[92%]">
        <p>users who come back with the same problem</p>
        <div role="img" aria-label="within 7 days" className="grid grid-cols-7 gap-[0.2em]">{range(7).map((i) => <i key={i} className="sc-in grid h-[1.7em] place-items-center rounded-[3px] border border-muted-foreground not-italic" style={wait(600 + i * 100)}>{i + 1}</i>)}</div>
        <p className="text-center text-muted-foreground">days</p>
      </Card>
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <p className="t-small">replies of both versions, in one pile</p>
      {[true, false, true].map((ok, i) => (
        <div key={i} className="sc-in grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-[0.5em]" style={wait(i * 200)}>
          <Card>
            <p className="flex items-center justify-between gap-[0.5em]"><span>reply</span><span className="rounded border border-dashed border-muted-foreground px-[0.4em] text-muted-foreground">version hidden</span></p>
            {ok ? <Unread /> : <p className="font-semibold">“We will call you today.”</p>}
          </Card>
          <span {...now(!ok)} className="sc-stamp" style={wait(700 + i * 200)}>{ok ? <Tick label="no empty promise" className="size-[1.6em]" /> : <Cross label="empty promise" className="size-[1.6em]" />}</span>
        </div>
      ))}
      <Caption ms={1200}><Cross label="" className="inline" /> an empty promise: the grader fails it</Caption>
    </Scene>
  );
  return (
    <Scene>
      <Title className="!mb-0">guards, each with a limit</Title>
      <p aria-hidden="true" className="t-small -mb-[0.4em] flex w-full justify-end pr-[0.85em]"><span className="relative block h-[1.3em] w-[5em]"><span className="absolute left-0">now</span><span className="absolute left-[70%] -translate-x-1/2 font-semibold">limit</span></span></p>
      {GUARDS.map(([name, limit], i) => (
        <Card key={name} on={!i} ms={i * 250}>
          <p className="flex items-center justify-between gap-[0.6em]"><span><span className="font-semibold">{name}</span><br />{limit}</span><Gauge /></p>
        </Card>
      ))}
    </Scene>
  );
}

/* ---------- how many users, and when to stop ---------- */
const Flag = ({ children }: { children: ReactNode }) => <span className="flex items-center gap-[0.35em] font-semibold"><FlagIcon aria-hidden="true" className="size-[1.1em]" />{children}</span>;
const signed = (n: number) => (n > 0 ? `+${n}` : String(n).replace("-", "−"));
/** Two small bars for one A/A test. */
const Mini2 = ({ pair: [a, b], ms }: { pair: number[]; ms: number }) => (
  <div className="sc-in flex flex-col items-center rounded-md border bg-card px-[0.2em] pt-[0.3em]" style={wait(ms)}>
    <div aria-hidden="true" className="flex h-[3.6em] items-end gap-[0.2em]">
      {[a!, b!].map((v, i) => <i key={i} className={cn("block w-[0.8em] border border-foreground", fillOf("control"))} style={{ height: `${v}%` }} />)}
    </div>
    <p className="t-small font-semibold">{signed(b! - a!)}</p>
  </div>
);
export function AbLuck({ at }: { at: number }) {
  if (at === 0) {
    const [a, b] = AA[0] as [number, number];
    return (
      <Scene>
        <p className="t-small font-semibold">the same prompt in both groups</p>
        <Pair>
          {[a, b].map((v, i) => (
            <Card key={i} head={`group ${i + 1}`} ms={i * 200} className="items-center !text-center">
              <Columns items={[{ value: v, text: `${v}%`, label: "solved", side: "control", ms: 300 + i * 200 }]} />
            </Card>
          ))}
        </Pair>
        <Caption ms={1000}>a gap of {a - b} points, with no difference at all</Caption>
      </Scene>
    );
  }
  if (at === 1) return (
    <Scene>
      <p className="t-small font-semibold">{AA.length} A/A tests: the same version twice<br />100 users in each group, {SOLVED} of 100 solved</p>
      <div role="img" aria-label={`${AA.length} tests, each with a small gap, some up and some down`} className="grid w-full grid-cols-5 gap-[0.35em]">
        {AA.map((pair, i) => <Mini2 key={i} pair={pair} ms={i * 120} />)}
      </div>
      <Caption ms={1300}>under each: group 2 − group 1, in points</Caption>
    </Scene>
  );
  if (at === 2) return (
    <Scene>
      <Title className="!mb-0">95 of 100 gaps lie inside</Title>
      <GapLine unit="gap between equal versions, in points" rows={[
        { label: "100 users in each group", lo: -LUCK["100"], hi: LUCK["100"], under: [`−${LUCK["100"]}`, `${LUCK["100"]}`] },
        { label: `${num(PLAN)} users in each group`, lo: -LUCK["4305"], hi: LUCK["4305"], under: [`−${LUCK_PLAN}`, LUCK_PLAN] },
      ]} />
    </Scene>
  );
  if (at === 3) return (
    <Scene>
      <Title className="!mb-0">users to choose before the start</Title>
      {[["to see a small gain", 40], ["to see a large gain", 10]].map(([label, n], i) => (
        <Card key={label} head={label} on={!i} ms={i * 500}><People n={n as number} ms={150 + i * 500} className="!justify-start" /></Card>
      ))}
    </Scene>
  );
  if (at === 4) return (
    <Scene>
      <Card head="first: a few users, to find bugs" ms={0}>
        <div aria-hidden="true" className="flex h-[1.6em] overflow-hidden rounded-[3px] border border-foreground">
          <i className={cn("block flex-1", fillOf("control"))} /><i className={cn("sc-fade block w-[8%] border-l border-foreground", fillOf("variant"))} style={wait(300)} />
        </div>
        <p className="flex justify-between gap-[0.5em]"><span>old version</span><span>new version</span></p>
      </Card>
      <Down ms={400} />
      <Card head="then: half and half" on ms={600}>
        <Pair>
          {(["control", "variant"] as const).map((side) => (
            <div key={side} className="min-w-0">
              <div aria-hidden="true" data-mark={50} className={cn("sc-bar h-[1.6em] rounded-[3px] border border-foreground", fillOf(side))} style={wait(800)} />
              <p className="flex items-center justify-center gap-[0.35em]"><Swatch side={side} />{side}</p>
            </div>
          ))}
        </Pair>
        <Flag>the count starts here</Flag>
      </Card>
    </Scene>
  );
  if (at === 5) return (
    <Scene>
      <p className="t-small font-semibold">both groups fill, day by day</p>
      {(["control", "variant"] as const).map((side) => (
        <div key={side} className="grid w-full grid-cols-[5.5em_minmax(0,1fr)] items-center gap-[0.5em]">
          <span className="t-small flex items-center gap-[0.35em]"><Swatch side={side} />{side}</span>
          <i aria-hidden="true" className={cn("sc-bar block h-[1.1em] rounded-[3px] border border-foreground", fillOf(side))} style={{ transitionDuration: "1s", animationDuration: "1.2s" }} />
        </div>
      ))}
      <Days upto={21} sign={(d) => (d === 21 ? <FlagIcon aria-hidden="true" className="size-[1.1em]" /> : null)} />
      <p {...now(true)} className="sc-in self-end" style={wait(1100)}><Flag>read here, once</Flag></p>
    </Scene>
  );
  return (
    <Scene>
      <Card head={<span className="flex items-center gap-[0.4em]"><ThumbsUpIcon aria-hidden="true" className="size-[1.1em]" />a good first day: run on</span>} ms={0}>
        <Days upto={1} sign={(d) => (d === 1 ? <ThumbsUpIcon aria-hidden="true" className="size-[0.9em]" /> : null)} />
      </Card>
      <Card head={<span className="flex items-center gap-[0.4em]"><ANSWER.stop.Icon aria-hidden="true" className="size-[1.2em]" />a bug that hurts users: stop</span>} on ms={600}>
        <Days upto={5} ms={600} sign={(d) => (d === 5 ? <ANSWER.stop.Icon aria-label="stop" className="sc-stamp size-[1.2em]" style={wait(1200)} /> : null)} />
      </Card>
    </Scene>
  );
}

/* ---------- the whole picture ---------- */
const STATIONS = [["plan", NotebookPenIcon], ["split", SplitIcon], ["wait", HourglassIcon], ["count users", UsersIcon], ["numbers", HashIcon], ["decide", GavelIcon]] as const;
const LIT = [[0, 1], [2], [3], [3], [4], [4], [5]];
const Station = ({ lit }: { lit: number[] }) => (
  <ol className="grid w-full grid-cols-3 gap-[0.35em] min-[900px]:grid-cols-6">
    {STATIONS.map(([name, Icon], i) => (
      <li key={name} className={cn("flex flex-col items-center rounded-md border bg-card px-[0.2em] py-[0.25em]", lit.includes(i) ? "border-[2.5px] border-foreground bg-accent font-semibold" : "text-muted-foreground")}>
        <Icon aria-hidden="true" className="size-[1.2em]" /><span className="t-small">{i + 1} {name}</span>
      </li>
    ))}
  </ol>
);
/** Say: the range of one guard, in points of users who come back, against its limit. */
const LIMIT = 2;
const HOLDS = [[-2, 1.5, true], [0, 4, false]] as const;
/** The scale of the two ranges runs from −4 to +6 points. */
const onGuard = (v: number) => `${10 * (v + 4)}%`;
const Margin = ({ lo, hi, holds, ms }: { lo: number; hi: number; holds: boolean; ms: number }) => (
  <Card ms={ms} on={!holds}>
    <p className="flex items-center gap-[0.4em] font-semibold">{holds ? <Tick label="" /> : <Cross label="" />}{holds ? "under the limit: holds" : "reaches past it: does not hold"}</p>
    <div role="img" aria-label={`range from ${lo} to ${hi} points, limit +${LIMIT}`} className="relative h-[1.5em]">
      <i className="absolute inset-y-0 block w-px bg-muted-foreground" style={{ left: onGuard(0) }} />
      <i data-mark={lo} className="absolute top-[0.35em] bottom-[0.35em] block border-[1.5px] border-foreground bg-foreground/15" style={{ left: onGuard(lo), width: `${10 * (hi - lo)}%` }} />
      <i data-mark={LIMIT} className="absolute inset-y-0 block w-[3px] -translate-x-1/2 bg-foreground" style={{ left: onGuard(LIMIT) }} />
    </div>
    <div className="relative h-[1.3em] text-muted-foreground"><span className="absolute -translate-x-1/2" style={{ left: onGuard(0) }}>0</span><span className="absolute -translate-x-1/2 font-semibold whitespace-nowrap text-foreground" style={{ left: onGuard(LIMIT) }}>limit +{LIMIT}</span></div>
  </Card>
);
const Detail = ({ children }: { children: ReactNode }) => <div className="flex w-full max-w-[24em] flex-col items-center gap-[0.45em]">{children}</div>;
const Outcome = ({ side, ms }: { side: Side; ms: number }) => (
  <Group side={side} ms={ms}>
    {["solved users", "come back", "empty promises"].map((n, i) => (
      <p key={n} className={cn("t-small w-full text-left", i ? "text-muted-foreground" : "font-semibold")}>{n}<Unread n={1} className="mt-[0.15em]" /></p>
    ))}
  </Group>
);

export function AbWhole({ at }: { at: number }) {
  return (
    <Scene className="!max-w-none">
      <Station lit={LIT[at]!} />
      {at === 0 ? (
        <Detail key={at}>
          <Card head="written down first" on ms={0}>main number · guards with limits · size</Card>
          <p className="sc-in flex items-center gap-[0.5em]" style={wait(500)}><Person /><span className="t-small">a user writes</span><Coin /></p>
          <Pair><Group side="control" ms={900} /><Group side="variant" ms={900}><Person ms={1200} /></Group></Pair>
        </Detail>
      ) : at === 1 ? (
        <Detail key={at}>
          <Card ms={0}>the last users join</Card>
          <Down ms={200} />
          <Card head="+ 24 hours" ms={400} on>then each user counts once, for the main number</Card>
          <Down ms={700} />
          <Card head="+ 7 days" ms={900} on>
            <div role="img" aria-label="one week more" className="grid grid-cols-7 gap-[0.2em]">{range(7).map((i) => <i key={i} className="sc-in block h-[1.1em] rounded-[2px] border border-foreground bg-foreground" style={wait(1000 + i * 100)} />)}</div>
            for the guard: who comes back
          </Card>
        </Detail>
      ) : at === 2 ? (
        <Detail key={at}>
          <Pair>
            {([["control", LOST.a], ["variant", LOST.b]] as const).map(([side, n], i) => (
              <Group key={side} side={side} ms={i * 250}><Columns height="5.5em" items={[{ value: (100 * n) / LOST.a, text: num(n), label: "users", side, ms: 200 + i * 250 }]} /></Group>
            ))}
          </Pair>
          <Slot ms={900} on>√{num(LOST.all)} = about {LOST.root}</Slot>
        </Detail>
      ) : at === 3 ? (
        <Detail key={at}>
          <p className="t-small flex items-center gap-[0.4em] font-semibold"><TriangleAlertIcon aria-label="warning" className="size-[1.4em]" />variant: users are missing</p>
          <div className="w-full">
            <Bars label="6.5em" room="3em" thick="1.5em" gap="0.5em" rows={[
              { id: "apart", label: <span className="t-small">apart</span>, value: 1, text: num(LOST.apart), strong: true },
              { id: "luck", label: <span className="t-small">3 × {LOST.root}</span>, value: (3 * LOST.root) / LOST.apart, text: num(3 * LOST.root), tone: "quiet" },
            ]} />
          </div>
          <div className="sc-in relative w-full" style={wait(900)}>
            <Card head="results of this test"><Unread n={3} /></Card>
            <i aria-hidden="true" className="sc-stamp absolute inset-x-[0.5em] top-1/2 block h-[3px] -rotate-6 bg-foreground" style={wait(1300)} />
          </div>
          <Caption ms={1400}>sample ratio mismatch: trust no result</Caption>
        </Detail>
      ) : at === 4 ? (
        <Detail key={at}>
          <Pair><Outcome side="control" ms={0} /><Outcome side="variant" ms={200} /></Pair>
          <Caption ms={600}>main number first in bold, then the guards</Caption>
        </Detail>
      ) : at === 5 ? (
        <Detail key={at}>
          <p className="t-small font-semibold">guard: users who come back, new − old, in points</p>
          {HOLDS.map(([lo, hi, holds], i) => <Margin key={i} lo={lo} hi={hi} holds={holds} ms={i * 400} />)}
          <Caption ms={900}>the limit: non-inferiority margin</Caption>
        </Detail>
      ) : (
        <Detail key={at}>
          <Answer kind="ship" ms={0}><b>ship</b>: better, and the guards hold</Answer>
          <Answer kind="stop" ms={250}><b>don’t ship</b>: worse, or a guard does not hold</Answer>
          <Answer kind="cant" ms={500} on><b>can’t tell</b>: keep the old version, unless the new one is cheaper or simpler<br />don’t run on until it wins</Answer>
        </Detail>
      )}
    </Scene>
  );
}
