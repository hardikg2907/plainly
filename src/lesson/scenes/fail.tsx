import { ArrowRightIcon, BanIcon, CheckIcon, ClockIcon, RotateCwIcon, Undo2Icon, UserRoundIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { End, Json, Line, Route } from "./api-parts";
import { APP_TRIES, APPS, CAPACITY, CALL_TOKENS, DOUBLED, DOUBLED_BUSY, DOWN, FIXED, HAND, HAND_FIT, HAND_LATE, JITTER, LAYERED, LIB_MINUTES, LIB_MONEY_TRIES, LIB_TRIES, ONE_LAYER, REQUEST_LIMIT, SEEDS, SHARED_SERVED, TOKEN_LIMIT, TRIES } from "./fail.data";
import { BOXED, Col as Column, Down } from "./parts";
import { Ask, Bars, now, Paper, range, Reply, Title, wait } from "./shapes";

const n = (x: number) => x.toLocaleString("en-US");
const share = (x: number, whole: number) => `${(100 * x) / whole}%`;
const Col = ({ children, className }: { children: ReactNode; className?: string }) => <Column className={cn("min-[900px]:!text-[1.4em]", className)}>{children}</Column>;

const Small = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("t-small text-muted-foreground", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;
const Code = ({ children }: { children: ReactNode }) => <code className="font-mono">{children}</code>;
/** A box with a name, such as a server or a model. */
const Box = ({ children, className, on, ms }: { children: ReactNode; className?: string; on?: boolean; ms?: number }) => (
  <div className={cn(BOXED, "text-center font-semibold", on && "border-[1.5px] border-foreground bg-accent", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)} {...now(!!on)}>{children}</div>
);
const Key = ({ children = "key r-17" }: { children?: ReactNode }) => <span className="inline-block rounded border-[1.5px] border-foreground bg-accent px-[0.35em] font-mono text-[max(var(--smallest),0.85em)] font-semibold whitespace-nowrap">{children}</span>;

/* ---------- which errors pass ---------- */
type Kind = "pass" | "never" | "short" | "other" | "back";
/** A box that is only half full, for an answer that is not whole. */
const HalfIcon = ({ className }: { className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className={className}>
    <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 12h18v9H3z" fill="currentColor" />
  </svg>
);
const ICON = { pass: RotateCwIcon, never: BanIcon, short: HalfIcon, other: ArrowRightIcon, back: Undo2Icon };
/** A group of errors. What never passes has a broken frame and its own sign. */
const Group = ({ kind, name, rows, on, gone }: { kind: Kind; name: ReactNode; rows?: ReactNode[]; on?: boolean; gone?: boolean }) => {
  const Icon = ICON[kind];
  return (
    <div className={cn("w-full rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.7em] py-[0.45em] text-left", kind === "never" && "border-dashed", on && "border-foreground bg-accent", gone && "invisible")} {...now(!!on)}>
      <p className="flex items-center gap-[0.4em] font-semibold"><Icon aria-hidden="true" className="size-[1.05em] shrink-0" />{name}</p>
      {rows ? <div className="mt-[0.35em] flex flex-wrap gap-[0.35em]">{rows.map((row, i) => <span key={i} className="t-small rounded border bg-card px-[0.45em] py-[0.05em]">{row}</span>)}</div> : null}
    </div>
  );
};
const Status = ({ code, children }: { code?: number; children: ReactNode }) => <>{code ? <b className="font-semibold tabular-nums">{code} </b> : null}{children}</>;
const PASS = [<Status code={429}>too many calls</Status>, <Status>timeout</Status>, <Status code={500}>server error</Status>, <Status code={503}>overloaded</Status>, <Status code={529}>overloaded, Anthropic</Status>];
const NEVER = [<Status code={401}>wrong key</Status>, <Status code={400}>prompt too long</Status>];
const MONEY = <Status>no money left: <b className="font-semibold">400, 402, 429</b></Status>;
const Verdict = ({ status = "429", code, kind, children }: { status?: string; code?: string; kind: Kind; children: ReactNode }) => {
  const Icon = ICON[kind];
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-x-[0.8em] rounded-lg border bg-card px-[0.7em] py-[0.35em] text-left">
      <p className="t-small"><b className="font-semibold">{status}</b> {code ? <Code>{code}</Code> : "no code"}</p>
      <p className="ml-auto flex items-center gap-[0.35em] font-semibold"><Icon aria-hidden="true" className="size-[1em]" />{children}</p>
    </div>
  );
};

export function FailKinds({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Ask className="self-start text-left">I want my money back</Ask>
      <Route way="right" to="Model" />
      <p className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(600)}><ClockIcon aria-hidden="true" className="size-[1.2em]" />30 s, still no reply</p>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <div className="flex w-full items-center gap-[0.5em]">
        <End>Deskly</End>
        <span className="flex flex-1 flex-col gap-[0.5em]">{["call", "again", "and again"].map((label, i) => <Line key={label} way="right" label={label} ms={i * 300} />)}</span>
        <End>Model</End>
      </div>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Route way="right" to="Provider" />
      <Route way="left" label="429" to="Provider" />
      <Small ms={500}>a little later</Small>
      <div className="sc-fade w-full" style={wait(600)}><Route way="right" label="the same call" to="Provider" /></div>
      <div className="sc-fade w-full" style={wait(700)} {...now(true)}><Route way="left" label="200 OK" to="Provider" /></div>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Title className="!mb-0">Your calls in one minute</Title>
      <div className="flex items-center gap-[0.5em]">
        <div className="grid grid-cols-5 gap-[0.25em] rounded-md border-[1.5px] border-foreground p-[0.35em]">{range(10).map((i) => <i key={i} aria-hidden="true" className="sc-in block size-[1.3em] rounded-[0.2em] bg-foreground" style={wait(i * 60)} />)}</div>
        <div className="sc-in flex flex-col items-center" style={wait(800)} {...now(true)}>
          <i aria-hidden="true" className="block size-[1.3em] rounded-[0.2em] border-[1.5px] border-dashed border-foreground" />
          <b className="font-semibold">429</b>
        </div>
      </div>
      <Small>full: your rate limit</Small>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Route way="right" to="Model" />
      <div className="w-full text-left">
        <div className="relative h-[1.2em] w-full rounded-[3px] border border-muted-foreground"><span aria-hidden="true" className="sc-bar absolute inset-y-0 left-0 w-full rounded-[2px] bg-foreground/35" style={wait(400)} /></div>
        <p className="sc-fade mt-[0.2em] text-right font-semibold" style={wait(900)}>your app stops waiting</p>
      </div>
    </Col>
  );
  if (at <= 6) return (
    <Col>
      <Group kind="pass" name="Can pass: try again" rows={PASS} on={at === 5} />
      <Group kind="never" name="Never passes: stop" rows={NEVER} on={at === 6} gone={at === 5} />
    </Col>
  );
  if (at === 7) return (
    <Col>
      <Box on className="text-[1.5em]">429</Box>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        {([["pass", "too fast"], ["never", "no money left"]] as const).map(([kind, name], i) => (
          <div key={kind} className="sc-in flex flex-col items-center gap-[0.4em]" style={wait(300 + i * 300)}><Down /><Group kind={kind} name={name} /></div>
        ))}
      </div>
    </Col>
  );
  if (at === 8) return (
    <Col>
      <Group kind="pass" name="Can pass: try again" rows={PASS} />
      <Group kind="never" name="Never passes: stop" rows={[...NEVER, MONEY]} on />
      <Small>paid in advance, or a limit for the month</Small>
    </Col>
  );
  if (at === 9) return (
    <Col>
      <Route way="left" label="429" to="Provider" />
      <Json title="the reply, status 429" fields={[{ name: "error", lit: true, value: <>{"{"}"code": "rate_limit_exceeded"{"}"}</> }]} />
      <Small>the error code: a short name</Small>
    </Col>
  );
  if (at === 10) return (
    <Col>
      <Title className="!mb-0">Replies of OpenAI</Title>
      <Verdict code="rate_limit_exceeded" kind="pass">wait</Verdict>
      <Verdict code="credit_balance_exhausted" kind="never">stop</Verdict>
      <Verdict kind="pass">wait, a few times</Verdict>
    </Col>
  );
  return (
    <Col>
      <Group kind="pass" name="Can pass: try again" />
      <Group kind="never" name="Never passes: stop" />
      <Group kind="short" name="200 OK, no full answer" rows={[<Code>"stop_reason": "max_tokens"</Code>, <Code>"stop_reason": "refusal"</Code>]} on />
    </Col>
  );
}

/* ---------- the herd: calls in each second ---------- */
const SECONDS = range(16);
const GRID = "grid grid-cols-[repeat(16,minmax(0,1fr))] gap-x-[2px]";
const MOST = APPS;
const SERVED_PART = "bg-foreground";
const ERROR_PART = "border border-foreground bg-foreground/15";
interface Row {
  load: number[];
  name?: ReactNode;
  /** The first second in which the server answers. */
  down?: number;
  /** A number over a bar, or over two bars. */
  values?: [second: number, text: string, bars?: number][];
  /** Marks the seconds in which nobody calls. */
  idle?: boolean;
  foot?: ReactNode;
}
const AT = (second: number, bars = 1) => ({ gridColumn: `${second + 1} / span ${bars}`, gridRow: 1 });

/** One row of bars. All rows have the same axis and the same scale, from 0 to the number of apps. */
const Bar = ({ row, tall, down = 0 }: { row: Row; tall: string; down?: number }) => (
  <div className="w-full">
    {row.name ? <p className="t-small text-left font-semibold">{row.name}</p> : null}
    <div className="flex pt-[1.3em]">
      <div aria-hidden="true" className="t-small relative w-[2.8em] shrink-0 text-right text-muted-foreground">
        <span className="absolute top-0 right-[0.3em] -translate-y-1/2">{n(MOST)}</span>
        <span className="absolute right-[0.3em] translate-y-1/2" style={{ bottom: share(CAPACITY, MOST) }}>{CAPACITY}</span>
      </div>
      <div className={cn("relative min-w-0 flex-1 border-b border-muted-foreground", tall)}>
        <span aria-hidden="true" className="absolute inset-x-0 top-0 border-t border-dotted border-muted-foreground" />
        <div className={cn(GRID, "h-full grid-rows-1")}>
          {SECONDS.map((s) => {
            const calls = row.load[s] ?? 0, served = s < down ? 0 : Math.min(CAPACITY, calls);
            return (
              <div key={s} className="relative flex h-full flex-col-reverse" style={AT(s)}>
                {served ? <i aria-hidden="true" className={cn("sc-rise block shrink-0", SERVED_PART)} style={{ height: share(served, MOST), ...wait(s * 40) }} /> : null}
                {calls > served ? <i aria-hidden="true" className={cn("sc-rise block shrink-0", ERROR_PART)} style={{ height: share(calls - served, MOST), ...wait(s * 40) }} /> : null}
                {row.idle && !calls ? <b aria-hidden="true" className="sc-fade t-small absolute inset-x-0 text-center leading-none font-semibold" style={{ bottom: `calc(${share(CAPACITY, MOST)} + 0.25em)`, ...wait(500) }}>0</b> : null}
              </div>
            );
          })}
        </div>
        <span aria-hidden="true" className="absolute inset-x-0 border-t-[1.5px] border-dashed border-foreground" style={{ bottom: share(CAPACITY, MOST) }} />
        {row.values?.map(([second, text, bars = 1]) => (
          // A number starts at its bar and runs to the right, where the bars are low. At the right edge it runs to the left.
          <b key={second} className={cn("sc-fade t-small absolute flex bg-panel font-semibold whitespace-nowrap tabular-nums", text === "→" ? "-translate-x-1/2" : second === SECONDS.length - 1 && "-translate-x-full")} style={{ left: share(second + (text === "→" ? 0.5 : second === SECONDS.length - 1 ? 1 : 0), SECONDS.length), bottom: share(Math.max(CAPACITY + 10, ...row.load.slice(second, second + bars)), MOST), ...wait(600) }}>{text}</b>
        ))}
      </div>
    </div>
  </div>
);

interface HerdProps {
  rows: Row[];
  /** The seconds that the axis names. */
  seconds: number[];
  title?: ReactNode;
  /** The first second in which the server answers. A span marks the seconds before it. */
  down?: number;
  /** A wait between two seconds, under the axis. */
  waits?: [from: number, to: number][];
  keys?: boolean;
  foot?: ReactNode;
  tall?: string;
}
function Herd({ rows, seconds, title, down = 0, waits, keys = true, foot, tall }: HerdProps) {
  const high = tall ?? (rows.length > 1 ? "h-[6.5em] max-[899px]:h-[4em]" : "h-[11em] max-[899px]:h-[6.5em]");
  return (
    <Col className="!gap-[0.35em]">
      {title ? <Title className="!mb-0">{title}</Title> : null}
      {keys ? (
        <p className="t-small flex flex-wrap justify-center gap-x-[1em]">
          <span className="inline-flex items-center gap-[0.35em]"><i aria-hidden="true" className={cn("inline-block size-[0.8em]", SERVED_PART)} />answered</span>
          <span className="inline-flex items-center gap-[0.35em]"><i aria-hidden="true" className={cn("inline-block size-[0.8em]", ERROR_PART)} />got an error</span>
        </p>
      ) : null}
      {down ? (
        <div className="flex w-full pl-[2.8em]">
          <div className={cn(GRID, "min-w-0 flex-1")}>
            <p className="t-small rounded-[0.25em] border-[1.5px] border-dashed border-foreground [background-image:repeating-linear-gradient(45deg,transparent_0_6px,var(--border)_6px_8px)] font-semibold" style={AT(0, down)}>server down</p>
          </div>
        </div>
      ) : null}
      {rows.map((row, i) => (
        <div key={i} className="w-full">
          <Bar row={row} tall={high} down={down} />
          {row.foot ? <p className="sc-fade text-right font-semibold" style={wait(800)} {...now(true)}>{row.foot}</p> : null}
        </div>
      ))}
      <div className="t-small flex w-full">
        <span className="w-[2.8em] shrink-0 pr-[0.3em] text-right text-muted-foreground">sec</span>
        <div className={cn(GRID, "min-w-0 flex-1")}>{seconds.map((s) => <span key={s} className="flex justify-center tabular-nums" style={AT(s)}>{s}</span>)}</div>
      </div>
      {waits ? (
        <>
          <div className="flex w-full pl-[2.8em]">
            <div className={cn(GRID, "min-w-0 flex-1")}>
              {waits.map(([from, to], i) => <span key={from} className="sc-fade t-small border-x-[1.5px] border-b-[1.5px] border-foreground text-center font-semibold" style={{ ...AT(from, to - from), ...wait(500 + i * 200) }}>{to - from}</span>)}
            </div>
          </div>
          <Small>waits, in seconds</Small>
        </>
      ) : null}
      {foot}
    </Col>
  );
}

const Foot = ({ children }: { children: ReactNode }) => <p className="sc-fade font-semibold" style={wait(700)} {...now(true)}>{children}</p>;
/** A server that answers some calls in a second: one square for each place. */
const Places = ({ full }: { full?: boolean }) => (
  <div aria-hidden="true" className="grid grid-cols-10 gap-[2px]">{range(CAPACITY).map((i) => <i key={i} className={cn("sc-in block size-[0.55em] rounded-[1px]", full ? "bg-foreground" : "border border-foreground")} style={wait(i * 5)} />)}</div>
);
const TriesStack = () => (
  <Col className="!gap-[0.2em] text-left">
    <Title className="!mb-[0.3em]">One app</Title>
    {range(TRIES).map((i) => (
      <div key={i} className="w-full">
        {i ? (
          <div className="sc-fade flex items-center gap-[0.5em] py-[0.15em] pl-[1em]" style={wait(i * 250)}>
            <span aria-hidden="true" className="block h-[0.8em] rounded-[2px] border border-dashed border-foreground bg-foreground/15" style={{ width: `${2 ** (i - 1) * 1.6}em` }} />
            <span className="t-small whitespace-nowrap">wait {2 ** (i - 1)} s</span>
          </div>
        ) : null}
        <p className={cn(BOXED, "sc-in t-small w-fit font-semibold")} style={wait(i * 250)}>try {i + 1}</p>
      </div>
    ))}
  </Col>
);

export function FailHerd({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <div className="flex w-full items-center gap-[0.4em]">
        <Box>try 1</Box>
        <span aria-hidden="true" className="h-0 flex-1 border-t-2 border-dashed border-foreground" />
        <Box on>wait?</Box>
        <span aria-hidden="true" className="h-0 flex-1 border-t-2 border-dashed border-foreground" />
        <Box ms={400}>try 2</Box>
      </div>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <Box on><p className="mb-[0.3em]">Server: {CAPACITY} a second</p><div className="flex justify-center"><Places /></div></Box>
      <p className="sc-in flex items-center gap-[0.4em] font-semibold" style={wait(700)}><XIcon aria-hidden="true" className="size-[1.1em]" />all others: an error</p>
    </Col>
  );
  if (at <= 6) {
    const bars = at === 2 ? 1 : at === 3 ? 2 : FIXED.load.length;
    const row: Row = { load: FIXED.load.slice(0, bars), values: at === 3 ? [[1, n(FIXED.load[1]!)]] : at === 4 ? [[2, n(FIXED.load[2]!)]] : at === 6 ? range(FIXED.load.length - 1).map((i) => [i + 1, "→"]) : undefined };
    return (
      <Herd title="Calls in each second: fixed wait" rows={[row]} seconds={range(bars)}
        foot={at === 5 ? <Foot>{FIXED.served} answered, {APPS - FIXED.served} gave up</Foot> : at === 6 ? <Foot>→ the same apps come back</Foot> : null} />
    );
  }
  if (at === 7) return (
    <Col>
      <div className="flex w-full items-center gap-[0.4em]">
        <span className="flex flex-1 flex-col gap-[0.7em]">{range(4).map((i) => <Line key={i} way="right" ms={i * 200} />)}</span>
        <Box on><p className="mb-[0.3em]">Server: full</p><Places full /></Box>
      </div>
      <Small>each new call is more work</Small>
    </Col>
  );
  return <TriesStack />;
}

/* ---------- the random part ---------- */
const BUSY_VALUES: Row["values"] = [[DOUBLED_BUSY.at(-1)!, n(DOUBLED.load.at(-1)!)]];
const GAPS = DOUBLED_BUSY.slice(1).map((to, i): [number, number] => [DOUBLED_BUSY[i]!, to]);
/** Say five apps: the waits that they pick, up to the longest one. */
const PICKED = [["B", 2], ["D", 3], ["A", 5], ["E", 6], ["C", 8]] as const;

export function FailJitter({ at }: { at: number }) {
  if (at <= 1) return (
    <Herd title="Exponential backoff" rows={[{ load: DOUBLED.load, values: BUSY_VALUES }]} seconds={DOUBLED_BUSY} waits={at === 0 ? GAPS : undefined}
      foot={at === 1 ? <Foot>{DOUBLED_BUSY.length} × {CAPACITY} = {DOUBLED.served} answered</Foot> : null} />
  );
  if (at === 2) return (
    <Col>
      <p className="sc-stamp text-[2em] leading-none font-semibold" style={wait(500)}>?</p>
      <div aria-hidden="true" className="grid grid-cols-8 gap-[0.15em]">{range(40).map((i) => <i key={i} className="sc-in block size-[0.7em] rounded-full bg-foreground" style={wait(i * 10)} />)}</div>
      <Small>all of them, in the same second</Small>
    </Col>
  );
  if (at === 3) return (
    <Col>
      <Title className="!mb-0">Say five apps, longest wait 8 s</Title>
      <div className="w-full px-[0.8em]">
        <div className="relative h-[3.2em] border-b-2 border-foreground">
          {PICKED.map(([name, seconds], i) => <span key={name} className="sc-drop absolute bottom-0 flex -translate-x-1/2 flex-col items-center font-semibold" style={{ left: share(seconds, 8), ...wait(i * 200) }} {...now(true)}>{name}<i aria-hidden="true" className="block size-[0.8em] translate-y-1/2 rounded-full bg-foreground" /></span>)}
        </div>
        <div className="relative mt-[0.5em] h-[1.4em]">{[0, ...PICKED.map(([, s]) => s)].map((s) => <span key={s} className="t-small absolute -translate-x-1/2 tabular-nums" style={{ left: share(s, 8) }}>{s}</span>)}</div>
      </div>
      <Small>each app waits its own number of seconds</Small>
    </Col>
  );
  if (at === 4) return (
    <Herd title="The first two seconds" rows={[{ name: "without jitter", load: DOUBLED.load.slice(0, 2), values: [[1, n(DOUBLED.load[1]!)]] }, { name: "with jitter", load: JITTER.load.slice(0, 2), values: [[1, n(JITTER.load[1]!)]] }]} seconds={[0, 1]} />
  );
  if (at === 5) return <Herd title="Exponential backoff with jitter" rows={[{ load: JITTER.load }]} seconds={[0, 15]} foot={<Foot>{JITTER.served} of {n(APPS)} answered</Foot>} />;
  if (at === 6) return (
    <Col className="text-left">
      <Title className="!mb-0">Answered, of {n(APPS)} apps</Title>
      <div className="w-full">
        <Bars label="7em" room="2.6em" thick="1.4em" gap="0.5em" rows={[
          ...([["1, 1, 1, 1 s", FIXED.served], ["1, 1, 2, 4 s", SHARED_SERVED], ["1, 2, 4, 8 s", DOUBLED.served]] as const).map(([label, served]) => ({ label, value: served / APPS, text: served, tone: "quiet" as const })),
          { label: "by chance", value: JITTER.served / APPS, text: JITTER.served, strong: true },
        ]} />
      </div>
      <Small>the first three: the same waits for all apps</Small>
    </Col>
  );
  return (
    <Col>
      <div className="w-full"><Route way="left" label="429" to="Provider" /></div>
      <p className="self-end rounded-lg border bg-card px-[0.9em] py-[0.4em] font-mono font-semibold" {...now(true)}>retry-after: 2</p>
      <Time end={4} ticks={[0, 2]} segs={[{ from: 0, to: 2, kind: "wait", text: "at least 2 s" }, { from: 2, to: 3, kind: "try", text: "try" }]} />
      <Small>your next try: then, or later</Small>
    </Col>
  );
}

/* ---------- a line of time ---------- */
interface Seg { from: number; to: number; kind: "try" | "failed" | "wait" | "late" | "kept"; text?: ReactNode }
const SEG = {
  try: "rounded-[2px] bg-foreground text-background",
  failed: "rounded-[2px] border border-foreground bg-foreground/15 text-foreground",
  wait: "border-b-2 border-dotted border-foreground text-foreground",
  late: "rounded-[2px] border-[1.5px] border-dashed border-foreground bg-card text-foreground",
  kept: "rounded-[2px] border border-foreground [background-image:repeating-linear-gradient(45deg,transparent_0_5px,var(--border)_5px_8px)] text-foreground",
};
interface TimeProps {
  /** The last second of the line. */
  end: number;
  segs: Seg[];
  /** The seconds that the line names. */
  ticks: number[];
  /** A time limit, drawn across the line. */
  limit?: [at: number, name: string];
  /** Spans over or under the line, with their names. */
  spans?: [from: number, to: number, name: string, under?: boolean][];
  name?: ReactNode;
}
/** Tries, waits and limits on one line, each as long as it takes. */
function Time({ end, segs, ticks, limit, spans, name }: TimeProps) {
  const span = ([from, to, text, under]: NonNullable<TimeProps["spans"]>[number]) => (
    <div key={text} className="relative h-[1.5em] w-full">
      <span className={cn("sc-fade t-small absolute inset-y-0 border-x-[1.5px] border-foreground text-center font-semibold whitespace-nowrap", under ? "border-b-[1.5px]" : "border-t-[1.5px]")} style={{ left: share(from, end), width: share(to - from, end), ...wait(600) }}>{text}</span>
    </div>
  );
  return (
    <div className="w-full">
      {name ? <p className="t-small text-left font-semibold">{name}</p> : null}
      {limit ? <div className="relative h-[1.4em]"><b className={cn("t-small absolute font-semibold whitespace-nowrap", limit[0] > end / 2 ? "-translate-x-full pr-[0.3em]" : "pl-[0.3em]")} style={{ left: share(limit[0], end) }}>{limit[1]}</b></div> : null}
      {spans?.filter((s) => !s[3]).map(span)}
      <div className="relative h-[2em] border-b border-muted-foreground">
        {segs.map((s, i) => (
          <span key={i} className={cn("sc-bar t-small absolute top-[0.25em] bottom-[0.25em] flex items-center justify-center font-semibold whitespace-nowrap", SEG[s.kind])} style={{ left: share(s.from, end), width: `calc(${share(s.to - s.from, end)} - 1px)`, ...wait(i * 150) }}>{s.text}</span>
        ))}
        {limit ? <span aria-hidden="true" className={cn("absolute -top-[1.4em] bottom-0 w-[3px] bg-foreground outline-2 outline-background", limit[0] >= end && "-translate-x-full")} style={{ left: share(limit[0], end) }} /> : null}
      </div>
      <div className="relative h-[1.4em]">{ticks.map((t) => <span key={t} className={cn("t-small absolute tabular-nums", t === 0 ? "" : t === end ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: share(t, end) }}>{t}</span>)}</div>
      {spans?.filter((s) => s[3]).map(span)}
    </div>
  );
}

/* ---------- the refund ---------- */
const Money = ({ times }: { times: number }) => (
  <div className="flex w-full flex-wrap items-center gap-[0.4em]">
    <span className="t-small flex items-center gap-[0.3em] font-semibold"><UserRoundIcon aria-hidden="true" className="size-[1.1em]" />Customer has</span>
    {times ? range(times).map((i) => <span key={i} className="sc-in rounded border-[1.5px] border-foreground bg-card px-[0.5em] font-semibold" style={wait(500 + i * 250)}>40 €</span>) : <span className="t-small text-muted-foreground">nothing yet</span>}
    {times > 1 ? <b className="sc-fade font-semibold" style={wait(1100)}>= 80 €</b> : null}
  </div>
);
/** The app at the left, the payment service at the right, and what passes between them. */
const Shop = ({ app, lines, kept, money, above, to = "Payment service" }: { app?: ReactNode; lines?: ReactNode; kept?: ReactNode; money?: number; above?: ReactNode; to?: ReactNode }) => (
  <Col className="!gap-[0.7em]">
    {above ? <div className="flex w-full"><div className="flex w-[6.5em] shrink-0 flex-col items-center gap-[0.3em]">{above}</div></div> : null}
    <div className="flex w-full items-stretch gap-[0.4em]">
      <div className="flex w-[6.5em] shrink-0 flex-col items-center justify-center gap-[0.3em] rounded-md border bg-card px-[0.3em] py-[0.4em] text-center"><b className="font-semibold">Deskly</b>{app}</div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-[0.8em]">{lines}</div>
      <div className="flex w-[8em] shrink-0 flex-col items-center justify-center gap-[0.3em] rounded-md border bg-card px-[0.3em] py-[0.4em] text-center"><b className="font-semibold">{to}</b>{kept}</div>
    </div>
    {money === undefined ? null : <Money times={money} />}
  </Col>
);
const Paid = ({ ms = 0 }: { ms?: number }) => <p className="sc-in t-small rounded border bg-accent px-[0.4em] font-semibold" style={wait(ms)}>paid 40 €</p>;
/** What happens at the service between two lines. It stands at the side of the service. */
const There = ({ children, ms = 0 }: { children: ReactNode; ms?: number }) => <p className="sc-in t-small w-fit self-end rounded border border-dashed border-foreground bg-card px-[0.35em] text-right font-semibold" style={wait(ms)}>{children}</p>;
const Stopped = ({ children }: { children: ReactNode }) => <span className="t-small flex items-center gap-[0.3em]"><ClockIcon aria-hidden="true" className="size-[1em] shrink-0" />{children}</span>;
const Lost = () => (
  <span className="flex flex-col items-center">
    <span className="t-small font-semibold">reply lost</span>
    <span className="flex w-full items-center"><span aria-hidden="true" className="sc-fade flex-1" style={wait(400)} /><XIcon aria-hidden="true" strokeWidth={3} className="sc-stamp size-[1.2em] text-bad" style={wait(700)} /><span aria-hidden="true" className="flex-1 border-t-2 border-foreground" /></span>
  </span>
);
const Entry = ({ state, ms = 0 }: { state: ReactNode; ms?: number }) => (
  <div className="sc-in t-small w-full rounded border-[1.5px] border-foreground bg-card px-[0.3em] py-[0.15em]" style={wait(ms)}><p className="font-mono font-semibold">r-17</p><p>{state}</p></div>
);

export function FailTwice({ at }: { at: number }) {
  if (at === 0) return <Shop to="Server" app={<Stopped>stopped waiting</Stopped>} lines={<Line way="right" label="request" />} kept={<><p className="sc-stamp text-[1.8em] leading-none font-semibold" style={wait(600)}>?</p><p className="t-small">done or not</p></>} />;
  if (at === 1) return <Shop to="Model" lines={<><Line way="right" label="try 1" /><p className="sc-fade self-start text-left" style={wait(400)} {...now(true)}><Stopped>stopped waiting</Stopped></p><Line way="right" label="try 2" ms={700} /></>} kept={["writes on, charged", "charged"].map((what, i) => <p key={what} className="sc-in t-small rounded border bg-accent px-[0.4em] font-semibold" style={wait(400 + i * 500)}>try {i + 1}: {what}</p>)} />;
  if (at === 2) return <Shop app={<span className="sc-in" style={wait(900)} {...now(true)}><Stopped>timeout</Stopped></span>} lines={<><Line way="right" label="refund 40 €" /><Lost /></>} kept={<Paid ms={400} />} money={1} />;
  if (at === 3) return <Shop lines={<><Line way="right" label="refund 40 €" /><Line way="right" label="again" ms={300} /></>} kept={<><Paid /><Paid ms={700} /></>} money={2} />;
  if (at === 4) return (
    <Col>
      <div className="flex w-full items-center gap-[0.4em]">
        <Box className="flex-1">try 1<span className="t-small block font-normal">refund 40 €</span></Box>
        <p className="sc-stamp t-small max-w-[7em] font-semibold" style={wait(500)} {...now(true)}>the same refund?</p>
        <Box className="flex-1">try 2<span className="t-small block font-normal">refund 40 €</span></Box>
      </div>
    </Col>
  );
  if (at === 5) return <Shop app={<span className="sc-stamp" style={wait(300)} {...now(true)}><Key /></span>} lines={<p className="t-small text-muted-foreground">made before the first try</p>} />;
  if (at === 6) return <Shop lines={<><Line way="right" label={<Key />} /><Line way="right" label={<><Key /> again</>} ms={400} /><Line way="left" label="saved result" ms={900} /></>} kept={<Entry state="paid 40 €" ms={200} />} money={1} />;
  const tried = (name: string) => <>{name} <Key>r-17</Key></>;
  if (at === 7) return (
    <Shop lines={<><Line way="right" label={tried("try 1")} /><Line way="right" label={tried("try 2")} ms={600} /><There ms={1300}>would pay 40 € too</There></>} money={0}
      kept={(
        <div className="w-full">
          <p className="t-small">try 1: not finished</p>
          <div className="relative h-[0.8em] w-full rounded-[2px] border border-foreground"><span aria-hidden="true" className="sc-bar absolute inset-y-0 left-0 w-1/2 bg-foreground" style={wait(300)} /></div>
          <p className="sc-fade t-small mt-[0.4em] font-semibold" style={wait(900)}>no saved result</p>
        </div>
      )} />
  );
  if (at === 8) return <Shop money={0} lines={<><Line way="right" label={tried("try 1")} /><Line way="right" label={tried("try 2")} ms={1100} /><There ms={1600}>finds r-17: no payment</There></>} kept={<><Entry state="try 1: running" ms={500} /><p className="sc-in t-small w-full rounded border border-dashed border-foreground" style={wait(800)}>then try 1 pays</p></>} />;
  if (at === 9) return <Shop money={1} lines={<><Line way="right" label={tried("try 2")} /><Line way="left" label="still running" ms={300} /><There ms={700}>try 1 pays 40 €</There><Line way="right" label={tried("later, again")} ms={1000} /><Line way="left" label="paid 40 €" ms={1400} /></>} kept={<Entry state="running, then paid" ms={800} />} />;
  return (
    <Shop
      above={<><p className="w-full rounded-lg border border-dashed border-muted-foreground px-[0.3em] py-[0.35em] text-center text-muted-foreground">model: “book the refund”</p><Down ms={200} /></>}
      app={<><span className="t-small">refund 40 €, saved with</span><Key>r-17</Key></>} lines={<Line way="right" label={<Key>r-17</Key>} ms={500} />} />
  );
}

/* ---------- when the tries end ---------- */
const [W1, W2, W3] = HAND.waits as [number, number, number];
const T = HAND.timeout;
/** The tries and waits of the example by hand, one after the other. */
const BY_HAND: Seg[] = [
  { from: 0, to: T, kind: "try" },
  { from: T, to: T + W1, kind: "wait" },
  { from: T + W1, to: 2 * T + W1, kind: "try" },
  { from: 2 * T + W1, to: 2 * T + W1 + W2, kind: "wait" },
  { from: 2 * T + W1 + W2, to: 3 * T + W1 + W2, kind: "try" },
];
const Step = ({ on, gone, children }: { on?: boolean; gone?: boolean; children: ReactNode }) => (
  <div className={cn(BOXED, "w-full text-center font-semibold", on && "sc-in border-[1.5px] border-foreground bg-accent", gone && "invisible")} {...now(!!on)}>{children}</div>
);
const Switch = ({ open }: { open: boolean }) => (
  <svg aria-label={open ? "a switch that is open" : "a switch that is closed"} role="img" viewBox="0 0 60 30" className="h-[2em] w-[4em] shrink-0 fill-none stroke-foreground" strokeWidth="2.5">
    <path d="M0 22h16M44 22h16" />
    <circle cx="16" cy="22" r="3" className="fill-foreground" /><circle cx="44" cy="22" r="3" className="fill-foreground" />
    <path d={open ? "M16 22L38 4" : "M16 22h28"} />
  </svg>
);

export function FailLadder({ at }: { at: number }) {
  if (at === 0) return <Col><Time end={30} ticks={[0, HAND.deadline, 30]} limit={[HAND.deadline, `the customer stops: ${HAND.deadline} s`]} segs={[{ from: 0, to: 30, kind: "try", text: "first try: 30 s" }]} /></Col>;
  if (at === 1) return <Col><Time end={HAND.deadline} ticks={[0, HAND.deadline]} segs={BY_HAND} spans={[[0, T, "timeout"], [0, HAND.deadline, "deadline: all of it", true]]} /><Small>solid: a try; dotted: a wait</Small></Col>;
  if (at === 2) return (
    <Col>
      <Time end={HAND.deadline} ticks={[0, HAND.deadline]} segs={BY_HAND} limit={[HAND.deadline, "deadline"]} />
      <Ask className="sc-in self-end text-left">still no answer?</Ask>
    </Col>
  );
  if (at <= 5) return (
    <Col className="!gap-[0.35em]">
      <p className="t-small flex items-center gap-[0.4em] font-semibold"><XIcon aria-hidden="true" className="size-[1.1em]" />your model: tries used up</p>
      <Down />
      <Step on={at === 3}>another model</Step>
      <Step on={at === 4} gone={at < 4}>help page: “Refunds”<span className="t-small block font-normal">no written answer</span></Step>
      <Step on={at === 5} gone={at < 5}>a form: a person replies<span className="t-small block font-normal">“We can’t answer this right now. A person will reply.”</span></Step>
    </Col>
  );
  if (at === 6) return <Shop app={<p className="t-small rounded border-[1.5px] border-dashed border-foreground px-[0.3em] font-semibold" {...now(true)}><span className="block whitespace-nowrap">40&nbsp;€</span><span className="block whitespace-nowrap">not known</span></p>} lines={<><Line way="right" label="look it up" ms={300} /><p className="sc-fade t-small font-semibold" style={wait(800)}>before anybody pays again</p></>} kept={<p className="t-small">paid or not?</p>} />;
  const open = at === 7;
  const breaker = (
    <div className="flex w-full items-center gap-[0.3em]">
      <End>Deskly</End>
      <span className="flex min-w-0 flex-1 justify-center"><Switch open={open} /></span>
      <End>Model</End>
    </div>
  );
  return open ? (
    <Col>
      {breaker}
      <Down ms={300} />
      <Step on>fallback</Step>
      <Small>the switch is open: no call waits for the model</Small>
    </Col>
  ) : (
    <Col>
      <div className="w-full"><Route way="right" label="a test call" to="Model" /></div>
      <div className="w-full"><Route way="left" label="an answer" to="Model" /></div>
      <div className="sc-fade w-full" style={wait(700)} {...now(true)}>{breaker}</div>
      <Small>it works: the switch closes, and all calls go again</Small>
    </Col>
  );
}

/* ---------- the tries of a library ---------- */
const Try = ({ children, ms = 0, wasted }: { children: ReactNode; ms?: number; wasted?: boolean }) => (
  <span className={cn("sc-in t-small inline-flex items-center gap-[0.25em] rounded border border-foreground bg-card px-[0.5em] py-[0.2em] font-semibold whitespace-nowrap", wasted && "border-dashed")} style={wait(ms)}>
    {children}{wasted ? <XIcon aria-label="wasted" className="size-[1.1em] text-bad" /> : null}
  </span>
);
const Chain = ({ parts, lit, below }: { parts: ReactNode[]; lit?: number; below?: ReactNode }) => (
  <Col className="!gap-[0.3em]">
    {parts.map((part, i) => (
      <div key={i} className="flex w-full flex-col items-center gap-[0.3em]">
        {i ? <Down ms={i * 150} /> : null}
        <Box on={lit === i} className="w-[13em]" ms={i * 150}>{part}</Box>
      </div>
    ))}
    {below}
  </Col>
);

export function FailWhy({ at }: { at: number }) {
  if (at === 0) return <Chain parts={["your code", "library: sends and tries again", "provider"]} lit={1} />;
  if (at === 1) return (
    <Col>
      <Title className="!mb-0">One call of your code</Title>
      <Time end={9} ticks={[]} segs={[{ from: 0, to: 2, kind: "try", text: "try 1" }, { from: 2, to: 3, kind: "wait" }, { from: 3, to: 5, kind: "try", text: "try 2" }, { from: 5, to: 7, kind: "wait" }, { from: 7, to: 9, kind: "try", text: "try 3" }]} />
      <Small>a short wait, then a longer one</Small>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <Group kind="pass" name="The library tries again" rows={[<Status code={429}>too many calls</Status>, <Status>server error</Status>, <Status>timeout</Status>]} />
      <Group kind="never" name="It does not" rows={[<Status code={401}>wrong key</Status>, <Status code={400}>wrong request</Status>]} />
    </Col>
  );
  if (at === 3) return (
    <Col className="text-left">
      <div className="w-full">
        <Small>429, the money is used up</Small>
        <div className="mt-[0.3em] flex gap-[0.4em]">{range(LIB_MONEY_TRIES).map((i) => <Try key={i} ms={i * 200} wasted={i > 0}>try {i + 1}</Try>)}</div>
      </div>
      <div className="w-full" {...now(true)}>
        <Small>the same, with <Code>x-should-retry: false</Code></Small>
        <div className="mt-[0.3em] flex gap-[0.4em]"><Try ms={900}>try 1</Try></div>
      </div>
    </Col>
  );
  if (at === 4) return (
    <Col>
      <Title className="!mb-0">No data comes, {LIB_TRIES} times</Title>
      <Time end={LIB_TRIES * LIB_MINUTES} ticks={range(LIB_TRIES + 1).map((i) => i * LIB_MINUTES)} segs={range(LIB_TRIES).map((i) => ({ from: i * LIB_MINUTES, to: (i + 1) * LIB_MINUTES, kind: "try" as const, text: `${LIB_MINUTES} min` }))} />
      <Small>minutes</Small>
    </Col>
  );
  if (at === 5) return (
    <Col className="text-left">
      <Title className="!mb-0">One try, a little data now and then</Title>
      <div className="w-full">
        <div aria-hidden="true" className="relative h-[2.2em] border-b border-muted-foreground">
          {range(11).map((i) => <i key={i} className="sc-in absolute bottom-[0.3em] block size-[0.7em] rounded-full bg-foreground" style={{ left: share(i, 12), ...wait(i * 90) }} />)}
          <span className="sc-fade absolute top-0 bottom-0 w-[3px] bg-foreground" style={{ left: share(11, 12), ...wait(1100) }} />
        </div>
        <div className="relative mt-[0.2em] h-[1.6em]"><span className="t-small absolute border-x-[1.5px] border-b-[1.5px] border-foreground text-center" style={{ left: share(2.2, 12), width: share(1, 12) }}>&nbsp;</span></div>
        <p className="t-small">each pause: shorter than the timeout</p>
        <p className="sc-fade text-right font-semibold" style={wait(1100)} {...now(true)}>your clock ends it</p>
      </div>
    </Col>
  );
  if (at <= 7) return (
    <Col>
      <Box>your loop: {APP_TRIES} tries</Box>
      <div className="grid w-full grid-cols-3 gap-[0.5em]">
        {range(APP_TRIES).map((t) => (
          <div key={t} className="flex flex-col items-center gap-[0.3em]">
            <Down ms={t * 150} />
            <Box ms={t * 150} className="t-small w-full">library</Box>
            {at === 7 ? <div className="flex gap-[0.25em]">{range(LIB_TRIES).map((i) => <i key={i} aria-hidden="true" className="sc-in block size-[1em] rounded-[0.15em] bg-foreground" style={wait(400 + t * 300 + i * 80)} />)}</div> : null}
          </div>
        ))}
      </div>
      {at === 7 ? <Foot>{APP_TRIES} × {LIB_TRIES} = {APP_TRIES * LIB_TRIES}, and {LAYERED} requests arrived</Foot> : <p className="sc-stamp font-semibold" style={wait(700)}>requests: ?</p>}
    </Col>
  );
  if (at === 8) return <Chain parts={["your code", "library", "gateway", "provider"]} lit={2} />;
  if (at === 10) return (
    <Col>
      <div className="w-full rounded-lg border-[1.5px] border-dashed border-foreground p-[0.5em]">
        <p className="text-center font-semibold">one deadline</p>
        <div className="mt-[0.4em] grid w-full grid-cols-2 items-start gap-[0.5em]">
          {["first answer", "after a failed check"].map((name, t) => (
            <div key={name} className="flex flex-col items-center gap-[0.3em]">
              <Box ms={t * 300} className="t-small w-full">{name}</Box>
              <div className="flex gap-[0.25em]">{range(LIB_TRIES).map((i) => <i key={i} aria-hidden="true" className="sc-in block size-[1em] rounded-[0.15em] bg-foreground" style={wait(400 + t * 400 + i * 80)} />)}</div>
            </div>
          ))}
        </div>
      </div>
      <Foot>2 × {LIB_TRIES} = {2 * LIB_TRIES} requests at most</Foot>
    </Col>
  );
  return <Chain parts={[<>your loop<span className="t-small block">tries again</span></>, <>library<span className="t-small block font-mono font-normal">max_retries=0</span></>, <>gateway<span className="t-small block font-normal">no extra tries</span></>, "provider"]} lit={0}
    below={(
      <div className="mt-[0.4em] flex items-center justify-center gap-[0.6em]">
        <span aria-hidden="true" className="flex gap-[0.25em]">{range(ONE_LAYER).map((i) => <i key={i} className="sc-in block size-[1em] rounded-[0.15em] bg-foreground" style={wait(700 + i * 80)} />)}</span>
        <Foot>{ONE_LAYER} requests arrived</Foot>
      </div>
    )} />;
}

/* ---------- the deadline by hand ---------- */
const LINE_END = HAND_LATE;
const LIMIT: [number, string] = [HAND.deadline, `deadline ${HAND.deadline} s`];
const HandLine = ({ segs, ticks, name }: { segs: Seg[]; ticks: number[]; name?: string }) => <Time name={name} end={LINE_END} limit={LIMIT} ticks={ticks} segs={segs} />;
const FOURTH: Seg[] = [...BY_HAND, { from: HAND_FIT.at(-1)!, to: HAND_FIT.at(-1)! + W3, kind: "wait" }, { from: HAND_LATE - T, to: HAND_LATE, kind: "late", text: <XIcon aria-label="too late" className="size-[1.2em]" /> }];

export function FailDeadline({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <HandLine segs={[]} ticks={[0, HAND.deadline]} />
      <Time end={LINE_END} ticks={[]} name="one try" segs={[{ from: 0, to: T, kind: "try", text: `${T} s` }]} />
      <Time end={LINE_END} ticks={[]} name="the waits, in seconds" segs={HAND.waits.map((w, i) => ({ from: HAND.waits.slice(0, i).reduce((a, b) => a + b + 1, 0), to: HAND.waits.slice(0, i).reduce((a, b) => a + b + 1, 0) + w, kind: "wait" as const, text: w }))} />
    </Col>
  );
  if (at === 1) return <Col><HandLine segs={BY_HAND.slice(0, 1)} ticks={[0, HAND_FIT[0]!, HAND.deadline]} /></Col>;
  if (at === 2) return <Col><HandLine segs={BY_HAND} ticks={[0, ...HAND_FIT, HAND.deadline]} /></Col>;
  if (at <= 4) return (
    <Col>
      <HandLine segs={FOURTH} ticks={[0, HAND_FIT.at(-1)!, HAND.deadline, HAND_LATE]} />
      {at === 4 ? (
        <div className="flex flex-col items-center gap-[0.2em]" {...now(true)}>
          <p className="sc-in font-semibold tabular-nums">{HAND_FIT.at(-1)} + {W3} + {T} = {HAND_LATE}</p>
          <Small ms={300}>so far + wait + one try, more than {HAND.deadline}</Small>
          <p className="sc-fade font-semibold" style={wait(700)}>→ fallback</p>
        </div>
      ) : null}
    </Col>
  );
  if (at === 5) return (
    <Col>
      <HandLine segs={[{ from: 0, to: HAND.deadline, kind: "try", text: "30 s" }, { from: HAND.deadline, to: LINE_END, kind: "late", text: "cut off" }]} ticks={[0, HAND.deadline]} />
    </Col>
  );
  if (at === 6) return (
    <Col>
      <HandLine segs={[BY_HAND[0]!, { from: T, to: HAND.deadline - 1, kind: "wait", text: "wait 90 s →" }, { from: HAND.deadline - 1, to: LINE_END, kind: "wait" }]} ticks={[0, T, HAND.deadline]} />
      <Down ms={500} />
      <Step on>fallback, at second {T}</Step>
    </Col>
  );
  return (
    <Col>
      <HandLine segs={[...BY_HAND.slice(0, 3), { from: BY_HAND[2]!.to, to: HAND.deadline, kind: "kept", text: "fallback" }]} ticks={[0, HAND.deadline]} />
      <Small>the end of the line is kept for the other model</Small>
    </Col>
  );
}

/* ---------- a limit in tokens ---------- */
const FIT = TOKEN_LIMIT / CALL_TOKENS;
/** One counter of a minute, filled to a share of its limit. */
const Counter = ({ name, used, limit, parts }: { name: string; used: number; limit: number; parts?: number }) => (
  <div className="w-full text-left">
    <p className="t-small flex justify-between gap-[0.5em]"><span>{name}</span><b className="font-semibold tabular-nums">{n(used)} of {n(limit)}</b></p>
    <div className="flex h-[1.5em] w-full gap-[1px] overflow-hidden rounded-[3px] border-[1.5px] border-foreground">
      {parts ? range(parts).map((i) => <i key={i} aria-hidden="true" className="sc-fade block h-full flex-1 bg-foreground" style={wait(i * 50)} />) : <i aria-hidden="true" className="sc-bar block h-full bg-foreground" style={{ width: share(used, limit) }} />}
    </div>
  </div>
);
type Call = "sent" | "ok" | "no";
const Square = ({ kind = "sent", ms = 0 }: { kind?: Call; ms?: number }) => (
  <i className={cn("sc-in grid size-[0.95em] place-items-center rounded-[2px] border border-foreground", kind === "no" ? "border-dashed bg-card" : "bg-foreground text-background")} style={wait(ms)}>
    {kind === "no" ? <XIcon aria-hidden="true" strokeWidth={4} className="size-[0.7em]" /> : kind === "ok" ? <CheckIcon aria-hidden="true" strokeWidth={4} className="size-[0.7em]" /> : null}
  </i>
);
/** One minute, with the calls at the seconds in which they arrive. */
const Minute = ({ kind }: { kind: Call }) => (
  <div className="w-full">
    <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] border-b border-muted-foreground pb-[0.2em]">{range(FIT).map((i) => <span key={i} className="flex justify-center"><Square kind={kind} ms={i * 60} /></span>)}</div>
    <div className="t-small flex justify-between tabular-nums"><span>0</span><span>30</span><span>60 s</span></div>
  </div>
);
const Burst = ({ refused }: { refused?: boolean }) => (
  <div className="w-full text-left">
    <div className="flex h-[12em] flex-col-reverse flex-wrap content-start gap-[0.15em] border-b border-muted-foreground pb-[0.2em] max-[899px]:h-[8em]">{range(FIT).map((i) => <Square key={i} kind={refused ? (i ? "no" : "ok") : "sent"} ms={i * 20} />)}</div>
    <div className="t-small flex justify-between tabular-nums"><span>0</span><span>30</span><span>60 s</span></div>
  </div>
);

export function FailLimit({ at }: { at: number }) {
  if (at <= 2) return (
    <Col>
      <Title className="!mb-0">One minute</Title>
      <Counter name="requests" used={at === 2 ? FIT : 0} limit={REQUEST_LIMIT} />
      <Counter name="input tokens" used={at ? TOKEN_LIMIT : 0} limit={TOKEN_LIMIT} parts={at ? FIT : undefined} />
      {at === 1 ? <p className="sc-fade font-semibold tabular-nums" style={wait(FIT * 50)}>{FIT} calls × {n(CALL_TOKENS)} tokens</p> : null}
      {at === 2 ? <Small>the tokens are full first</Small> : null}
    </Col>
  );
  if (at === 3) return <Col><Title className="!mb-0">{FIT} calls in one second</Title><Burst /></Col>;
  if (at === 4) return (
    <Col>
      <Title className="!mb-0">Say this second takes one call</Title>
      <Burst refused />
      <Small>each 429 can count toward your limit too</Small>
    </Col>
  );
  if (at === 5) return (
    <Col>
      <Title className="!mb-0">Your queue sends one every {60 / FIT} s</Title>
      <Minute kind="sent" />
    </Col>
  );
  if (at === 6) return (
    <Col>
      <Title className="!mb-0">No burst</Title>
      <Minute kind="ok" />
      <p className="sc-fade font-semibold" style={wait(1200)}>{FIT} accepted, none rejected</p>
    </Col>
  );
  return <Col><Counter name="input tokens" used={TOKEN_LIMIT} limit={TOKEN_LIMIT} parts={FIT} /></Col>;
}

/* ---------- the herd, second by second ---------- */
const WITHOUT: Row = { name: "without jitter", load: DOUBLED.load, idle: true };
const WITH: Row = { name: "with jitter", load: JITTER.load };
/** Say twenty dashboards, and how many of them call in each second after a random delay. */
const SPREAD = [3, 1, 2, 4, 1, 2, 3, 1, 2, 1];
const Dash = ({ ms }: { ms?: number }) => <span className="sc-in block size-[1.5em] rounded-[0.2em] border border-foreground bg-card" style={ms === undefined ? undefined : wait(ms)} />;

export function FailSeconds({ at }: { at: number }) {
  if (at === 0) return <Herd rows={[WITHOUT, WITH]} seconds={[0, 15]} />;
  if (at === 1) return <Herd rows={[WITHOUT, { ...WITH, values: [[2, `${JITTER.load[2]} and ${JITTER.load[3]}`, 2], [15, String(JITTER.load.at(-1))]] }]} seconds={[0, 2, 3, 15]} />;
  if (at === 2) return <Herd rows={[WITH]} seconds={[0, 15]} foot={<><Foot>{APPS - JITTER.served} gave up</Foot><Small ms={900}>{SEEDS.runs} runs: {SEEDS.low} to {SEEDS.high} answered</Small></>} />;
  const down = DOWN.seconds;
  if (at === 3) return <Herd rows={[{ load: [] }]} down={down} seconds={[0, down - 1, 15]} keys={false} foot={<Foot>{n(APPS)} apps, {TRIES} tries each</Foot>} />;
  if (at === 4) return <Herd title="Fixed wait" rows={[{ load: DOWN.ways.fixed.load }]} down={down} seconds={[0, TRIES - 1, 15]} foot={<Foot>{DOWN.ways.fixed.served} answered</Foot>} />;
  if (at === 5) return <Herd rows={[{ name: "exponential backoff", load: DOWN.ways.doubled.load, foot: `${DOWN.ways.doubled.served} answered` }, { name: "with jitter", load: DOWN.ways.jitter.load, foot: <>{DOWN.ways.jitter.served} answered <span className="t-small font-normal whitespace-nowrap text-muted-foreground">({SEEDS.runs} runs: {DOWN.seeds.low} to {DOWN.seeds.high})</span></> }]} down={down} seconds={[0, down - 1, 15]} />;
  if (at === 6) {
    const end = DOWN.ways.doubled.load.length;
    return (
      <Col>
        <Title className="!mb-0">The last try of an app</Title>
        <Time end={end} ticks={[0, TRIES - 1, DOWN.ways.doubled.last]} spans={[[0, down, "server down"]]}
          segs={[{ from: TRIES - 1, to: TRIES, kind: "failed", text: <XIcon aria-label="got an error" className="size-[1em]" /> }, { from: DOWN.ways.doubled.last, to: DOWN.ways.doubled.last + 1, kind: "try" }]} />
        <p>second {TRIES - 1}, fixed wait: {DOWN.ways.fixed.served} answered</p>
        <p className="font-semibold">second {DOWN.ways.doubled.last}, exponential backoff: {DOWN.ways.doubled.served} answered</p>
      </Col>
    );
  }
  if (at === 7) return (
    <Col>
      <div className="flex w-full items-center gap-[0.4em]">
        <div className="grid grid-cols-4 gap-[0.3em]">{range(20).map((i) => <Dash key={i} />)}</div>
        <span className="flex flex-1 flex-col gap-[0.8em]">{range(4).map((i) => <Line key={i} way="right" />)}</span>
        <Box on>service<span className="t-small block font-normal">API unstable</span></Box>
      </div>
      <Small>open dashboards, all at the same moment</Small>
    </Col>
  );
  return (
    <Col>
      <div className="w-full">
        <div aria-hidden="true" className="grid grid-cols-10 items-end gap-x-[0.3em] border-b border-muted-foreground pb-[0.2em]">
          {SPREAD.map((calls, second) => <span key={second} className="flex flex-col items-center gap-[0.2em]">{range(calls).map((i) => <Dash key={i} ms={second * 120 + i * 40} />)}</span>)}
        </div>
        <p className="t-small text-right">seconds →</p>
      </div>
      <Foot>each after its own random delay</Foot>
    </Col>
  );
}

/* ---------- a stream that breaks ---------- */
const Event = ({ children, className, ms = 0 }: { children?: ReactNode; className?: string; ms?: number }) => <span className={cn("sc-in grid h-[2em] min-w-[2em] place-items-center rounded-[0.3em] border border-foreground bg-card px-[0.3em] font-semibold", className)} style={wait(ms)}>{children}</span>;
const Events = ({ count, children, from = 0 }: { count: number; children?: ReactNode; from?: number }) => (
  <div className="flex w-full flex-wrap items-center gap-[0.3em]">
    {range(count).map((i) => <Event key={i} ms={from + i * 120} />)}
    {children}
  </div>
);
const Name = ({ children, ok, ms }: { children: ReactNode; ok: boolean; ms?: number }) => (
  <Event className={cn("t-small flex gap-[0.3em] font-mono", !ok && "border-[1.5px] border-dashed")} ms={ms}>
    <span className="flex items-center gap-[0.3em]">{ok ? <CheckIcon aria-label="complete" className="size-[1.1em] text-good" /> : <XIcon aria-label="not complete" className="size-[1.1em] text-bad" />}{children}</span>
  </Event>
);

export function FailBroken({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Route way="left" label="200 OK" to="Provider" />
      <Events count={4} from={300}><Event ms={900} className="border-bad text-bad">✕ error</Event></Events>
      <Small>each box: one event</Small>
    </Col>
  );
  if (at === 1) return (
    <Col className="text-left">
      <Paper tag="kept, and marked" className="w-full"><p>You get your refund when the …</p><p className="t-small mt-[0.3em] font-semibold">not complete</p></Paper>
      <p className="t-small w-full text-center font-semibold">or</p>
      <Paper tag="replaced by a new answer" className="sc-in w-full"><p><s className="text-muted-foreground">You get your refund when the …</s></p><p>a new answer, from the start</p></Paper>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <div className="w-full rounded-lg border-[1.5px] border-dashed border-foreground bg-card px-[0.8em] py-[0.5em] text-left font-mono"><p>{'{"order": "A-17", "ref'}</p></div>
      <p className="sc-stamp flex items-center gap-[0.3em] font-semibold" style={wait(400)}><XIcon aria-hidden="true" className="size-[1.2em] text-bad" />throw it away</p>
      <div className="w-full" {...now(true)}><Route way="right" label="ask again" to="Model" /></div>
    </Col>
  );
  if (at === 3) return (
    <Col className="text-left">
      <Events count={3}><Event ms={400} className="t-small border-bad font-mono text-bad">✕ error</Event></Events>
      <Line way="right" label="your code reads on" ms={700} />
      <Small className="w-full">no exception stops it</Small>
    </Col>
  );
  if (at === 4) return (
    <Col className="text-left">
      <Events count={3} />
      <p className="sc-fade w-full font-semibold" style={wait(800)}>the events stop, and no error follows</p>
    </Col>
  );
  if (at === 5) return (
    <Col className="text-left">
      <div className="w-full"><Small>a full stream</Small><Events count={3}><Event ms={500} className="t-small border-[1.5px] bg-accent font-mono">message_stop</Event></Events><Small className="mt-[0.3em]">OpenAI: <Code>response.completed</Code></Small></div>
      <div className="w-full" {...now(true)}><Small>a cut stream</Small><Events count={3}><span className="sc-fade flex items-center gap-[0.3em] font-semibold" style={wait(800)}><XIcon aria-hidden="true" className="size-[1.2em] text-bad" />cut: no closing event</span></Events></div>
    </Col>
  );
  return (
    <Col className="text-left">
      <Title className="!mb-0">How OpenAI’s stream can close</Title>
      <Name ok ms={0}>response.completed</Name>
      <Name ok={false} ms={300}>response.failed</Name>
      <Name ok={false} ms={600}>response.incomplete</Name>
      <p className="sc-fade mt-[0.5em] font-semibold" style={wait(900)}>Anthropic: check <Code>stop_reason</Code></p>
    </Col>
  );
}

/* ---------- the other model ---------- */
const TwoModels = ({ first, second, note }: { first?: ReactNode; second?: ReactNode; note?: ReactNode }) => (
  <Col>
    <div className="flex w-full items-center gap-[0.4em]">
      <End>Deskly</End>
      <span className="flex min-w-0 flex-1 flex-col gap-[2.4em]"><span className="flex min-h-[1.5em]">{first}</span><span className="flex min-h-[1.5em]">{second}</span></span>
      <span className="flex flex-col gap-[1em]"><Box>model 1</Box><Box on>model 2</Box></span>
    </div>
    {note}
  </Col>
);
const TestSet = () => (
  <span className="grid gap-[0.2em] rounded-md border bg-card p-[0.4em]" aria-label="the test set" role="img">{range(4).map((i) => <i key={i} className="flex items-center gap-[0.3em]"><CheckIcon aria-hidden="true" className="size-[0.8em]" /><i className="block h-[0.2em] w-[2.5em] rounded bg-track" /></i>)}</span>
);

export function FailUntested({ at }: { at: number }) {
  if (at === 0) return <TwoModels first={<Line way="right" label="all calls" />} second={<p className="sc-stamp w-full text-center text-[1.6em] leading-none font-semibold" style={wait(500)}>?</p>} note={<Small>no call goes to model 2</Small>} />;
  if (at === 1) return (
    <Col>
      <Json title="model 1: Anthropic" fields={[{ name: "system", value: `"You are …"`, lit: true }, { name: "messages", value: "[ … ]", lit: true }]} />
      <Json title="model 2: OpenAI" fields={[{ name: "instructions", value: `"You are …"`, lit: true }, { name: "input", value: "[ … ]", lit: true }]} />
      <div className="grid w-full grid-cols-2 items-start gap-[0.5em]">
        <div><Small>model 1 answers</Small><Reply className="t-small mx-auto">Yes, you get a refund.</Reply></div>
        <div><Small>model 2 answers</Small><Reply className="t-small mx-auto font-mono">{'{"refund": true}'}</Reply></div>
      </div>
    </Col>
  );
  if (at === 2) return (
    <Col>
      <TestSet />
      <div className="grid w-full grid-cols-2 gap-[0.6em]">{[1, 2].map((m) => <div key={m} className="flex flex-col items-center gap-[0.4em]"><Down ms={m * 150} /><Box on={m === 2}>model {m}</Box></div>)}</div>
      <Small>the same test set for both</Small>
    </Col>
  );
  if (at === 3) return <TwoModels first={<Line way="right" label="most calls" />} second={<Line way="right" label="a few" ms={500} />} note={<Small>a fault shows while model 1 still works</Small>} />;
  if (at === 4) return (
    <TwoModels first={<p className="flex w-full items-center justify-center gap-[0.3em] font-semibold"><XIcon aria-hidden="true" className="size-[1.1em] text-bad" />down</p>} second={<Line way="right" label="all calls" />}
      note={(
        <div className="flex w-full flex-col gap-[0.8em]">
          <div className="w-full text-left">
            <p className="t-small">rate limit of model 2</p>
            <p className="h-[1.6em] rounded-[3px] border-[1.5px] border-dashed border-foreground text-center font-semibold">room for all calls?</p>
          </div>
          <Time end={HAND.deadline} ticks={[]} name="your deadline" segs={[...BY_HAND.slice(0, 3), { from: BY_HAND[2]!.to, to: HAND.deadline, kind: "kept", text: "model 2" }]} />
        </div>
      )} />
  );
  if (at === 5) return (
    <Col>
      <div className="flex w-full items-center gap-[0.4em]">
        <End>Deskly</End>
        <Line way="right" />
        <End on>gateway</End>
        <span className="flex min-w-[3em] flex-1 flex-col gap-[2em]"><Line way="right" label={<span className="inline-flex items-center gap-[0.2em]"><XIcon aria-hidden="true" className="size-[1.1em] text-bad" />fails</span>} /><Line way="right" ms={500} /></span>
        <span className="flex flex-col gap-[1em]"><Box>model 1</Box><Box>model 2</Box></span>
      </div>
      <Small>test where it switches to</Small>
    </Col>
  );
  return (
    <Col className="text-left">
      <Verdict status="200" code="refusal" kind="other">another model</Verdict>
      <Verdict status="429" code="rate_limit_error" kind="back">back to your app</Verdict>
      <Verdict status="529" code="overloaded_error" kind="back">back to your app</Verdict>
      <Small>Anthropic’s own fallback setting</Small>
    </Col>
  );
}
