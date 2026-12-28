import { CheckIcon, EqualNotIcon, MinusIcon, PlusIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Said } from "./api-parts";
import { BOXED, Col as Column, Down } from "./parts";
import { CHANGES, COUNT, KIND_OF, NAMES, PER_KIND, PROMPT } from "./prompts.data";
import { Ask, Bars, Mark, now, range, Reply, Say, Title, wait } from "./shapes";

export const n = (x: number) => x.toLocaleString("en-US");
export const TEAMS = NAMES[0]!.order;
export const KINDS = ["plain", "rule", "two", "messy", "command"];
export const percent = (part: number, whole: number) => Math.round((100 * part) / whole);
export const firstLine = (text: string) => text.split("\n")[0]!;
export const ones = (wall: string) => [...wall].filter((v) => v === "1").length;
/** The one team that an answer names, as the lesson counts it. */
export const teamIn = (answer: string) => { const found = [...new Set(answer.toLowerCase().match(/[a-z]+/g))].filter((w) => TEAMS.includes(w)); return found.length === 1 ? found[0] : undefined; };

export const Col = ({ children, className }: { children: ReactNode; className?: string }) => <Column className={cn("min-[900px]:!text-[1.35em]", className)}>{children}</Column>;
export const Small = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("t-small text-muted-foreground", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;
export const Strong = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("font-semibold", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)} {...now(true)}>{children}</p>;
export const Box = ({ children, className, on, ms, dashed }: { children: ReactNode; className?: string; on?: boolean; ms?: number; dashed?: boolean }) => (
  <div className={cn(BOXED, "text-center font-semibold", dashed && "border-[1.5px] border-dashed border-muted-foreground font-medium text-muted-foreground", on && "border-[1.5px] border-foreground bg-accent", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)} {...now(!!on)}>{children}</div>
);
/** A message of a customer, a little smaller than the text around it. */
export const Message = ({ text, className }: { text: ReactNode; className?: string }) => <Ask className={cn("t-small self-start text-left", className)}>{text}</Ask>;
/** What the model wrote. */
export const Answer = ({ text, tone, label, className }: { text: string; tone?: "ok" | "bad"; label?: ReactNode; className?: string }) => (
  <div className={cn("sc-in flex max-w-full flex-col items-end gap-[0.2em] self-end text-right", className)} style={wait(300)} {...now(true)}>
    {label ? <span className="t-small text-muted-foreground">{label}</span> : null}
    <Reply tone={tone} className="t-small text-left whitespace-pre-line"><Said text={text} /></Reply>
    {tone ? <Say tone={tone} className="t-small">{tone === "ok" ? "right" : "wrong"}</Say> : null}
  </div>
);
export const Chip = ({ children, on, className, ms }: { children: ReactNode; on?: boolean; className?: string; ms?: number }) => (
  <span className={cn("t-small rounded border bg-card px-[0.45em] py-[0.05em] whitespace-nowrap", on && "border-[1.5px] border-foreground bg-accent font-semibold", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</span>
);

/* ---------- the wall: one box for each message ---------- */
/** Grey is right, empty is wrong and dashed has no result yet. The strong fill is only for a box that changed. */
type Look = "none" | "off" | "still" | "gain" | "loss" | "moved";
export const CHANGED_LOOK = "border border-foreground bg-foreground text-background";
export const RIGHT_LOOK = "border border-foreground/35 bg-foreground/35";
export const LOOK: Record<Look, string> = {
  none: "border border-dashed border-muted-foreground",
  off: "border border-muted-foreground",
  still: RIGHT_LOOK,
  gain: CHANGED_LOOK,
  loss: CHANGED_LOOK,
  moved: CHANGED_LOOK,
};
const SIGN = { gain: PlusIcon, loss: MinusIcon, moved: EqualNotIcon };
const Cell = ({ look, ms }: { look: Look; ms?: number }) => {
  const Icon = look in SIGN ? SIGN[look as keyof typeof SIGN] : null;
  return <i className={cn("grid aspect-square w-full place-items-center rounded-[2px]", LOOK[look], ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>{Icon ? <Icon aria-hidden="true" strokeWidth={4} className="size-[85%]" /> : null}</i>;
};
/** The messages of one kind. Each keeps its place in every picture. */
const placesOf = (kind: string) => range(KIND_OF.length).filter((i) => KIND_OF[i] === kind[0]);
const Cells = ({ kind, wall, before, moved }: { kind: string; wall?: string; before?: string; moved?: number[] }) => (
  <span aria-hidden="true" className="grid flex-1 gap-[2px]" style={{ gridTemplateColumns: "repeat(15, minmax(0, 1fr))" }}>
    {placesOf(kind).map((i, k) => {
      const right = wall?.[i] === "1", was = before?.[i] === "1";
      const look: Look = !wall ? "none" : moved?.includes(i) ? "moved" : before && right !== was ? (right ? "gain" : "loss") : right ? "still" : "off";
      return <Cell key={i} look={look} ms={look in SIGN ? 300 + k * 15 : undefined} />;
    })}
  </span>
);
export const Key = ({ look, children }: { look: Look; children: ReactNode }) => <span className="inline-flex items-center gap-[0.35em]"><span aria-hidden="true" className="inline-block w-[1em]"><Cell look={look} /></span>{children}</span>;
export const Legend = ({ changed, moved }: { changed?: boolean; moved?: boolean }) => (
  <p className="t-small flex flex-wrap justify-center gap-x-[1em] gap-y-[0.1em]">
    {changed ? <><Key look="gain">now right</Key><Key look="loss">now wrong</Key><Key look="still">still right</Key><Key look="off">still wrong</Key></>
      : <>{moved ? <Key look="moved">another team</Key> : null}<Key look="still">right</Key><Key look="off">wrong</Key></>}
  </p>
);
/** All 150 messages in five groups. With `before`, the boxes that changed carry a sign. */
export function Wall({ wall, before, moved, title, lit, legend = true, foot }: { wall?: string; before?: string; moved?: number[]; title?: ReactNode; lit?: string; legend?: boolean; foot?: ReactNode }) {
  return (
    <Col className="!gap-[0.4em]">
      <Title className="!mb-0">{title ?? `${ones(wall!)} of ${COUNT} right`}</Title>
      <div className="flex w-full flex-col gap-[0.45em] text-left">
        {KINDS.map((kind) => (
          <div key={kind} {...now(lit === kind)} className={cn("flex items-center gap-[0.5em] rounded border-[1.5px] border-transparent px-[0.2em]", lit === kind && "border-foreground")}>
            <span className={cn("t-small w-[5.2em] shrink-0 leading-tight", lit === kind && "font-semibold")}>{kind}{lit === kind ? <span className="block">{placesOf(kind).filter((i) => wall?.[i] === "1").length} of {PER_KIND}</span> : null}</span>
            <Cells kind={kind} wall={wall} before={before} moved={moved} />
          </div>
        ))}
      </div>
      {legend && wall ? <Legend changed={!!before} moved={!!moved} /> : null}
      {foot}
    </Col>
  );
}
/** A small wall without names, to stand next to another one. */
export const MiniWall = ({ wall, name, head }: { wall?: string; name: ReactNode; head?: ReactNode }) => (
  <div className="flex min-w-0 flex-1 flex-col gap-[0.35em]">
    {head}
    <div className="flex flex-col gap-[0.3em]">{KINDS.map((kind) => <div key={kind} className="flex"><Cells kind={kind} wall={wall} /></div>)}</div>
    <p className="font-semibold">{name}</p>
  </div>
);
/** The boxes of one group of the wall in a few places, each with its own name. */
export const Group = ({ kind, rows }: { kind: string; rows: { name: ReactNode; wall: string; before?: string; count: ReactNode }[] }) => (
  <div className="flex w-full flex-col gap-[0.6em] text-left">
    {rows.map((row, i) => (
      <div key={i} className="sc-fade" style={wait(i * 250)}>
        <p className="t-small flex justify-between gap-[0.6em]"><span>{row.name}</span><b className="font-semibold whitespace-nowrap">{row.count}</b></p>
        <div className="flex"><Cells kind={kind} wall={row.wall} before={row.before} /></div>
      </div>
    ))}
  </div>
);

/* ---------- the template: one sheet that grows ---------- */
export type Part = "task" | "teams" | "rules" | "form" | "examples" | "marks" | "message";
const Row = ({ name, lit, children }: { name: string; lit?: boolean; children: ReactNode }) => (
  <div {...now(!!lit)} className={cn("flex gap-[0.6em] rounded border-[1.5px] border-transparent px-[0.5em] py-[0.1em] max-[767px]:py-0", lit && "border-foreground bg-accent")}>
    <span className="t-small w-[5em] shrink-0 pt-[0.1em] text-muted-foreground">{name}</span>
    <div className="t-small min-w-0 flex-1">{children}</div>
  </div>
);
const Gap = () => <span className="inline-block rounded border-[1.5px] border-dashed border-foreground px-[0.5em] font-mono">{"{message}"}</span>;
/** The parts keep their order. The part that a thought is about stands in full, in a frame. */
export function Prompt({ parts, lit, lines, content = {}, title = "the prompt" }: { parts: Part[]; lit?: Part; lines?: boolean; content?: Partial<Record<Part, ReactNode>>; title?: ReactNode }) {
  const short: Record<Part, ReactNode> = {
    task: PROMPT.task,
    teams: lines ? "what each of the six teams does" : PROMPT.names,
    rules: `${PROMPT.rules.length} rules of Deskly`,
    form: PROMPT.form,
    examples: `${PROMPT.examples.length} solved examples`,
    marks: "where the message stands",
    message: <Gap />,
  };
  return (
    <div className="w-full rounded-lg border bg-card py-[0.35em] text-left">
      <p className="t-small px-[0.8em] text-muted-foreground">{title}</p>
      {(["task", "teams", "rules", "form", "examples", "marks", "message"] as const).filter((p) => parts.includes(p)).map((p) => (
        <Row key={p} name={p} lit={lit === p}>{content[p] ?? short[p]}</Row>
      ))}
    </div>
  );
}
export const TeamLines = ({ marked }: { marked?: number }) => <ul className="flex flex-col leading-tight [&_mark]:px-0">{PROMPT.teams.map((line, i) => <li key={line}>{i === marked ? <Mark>{line}</Mark> : line}</li>)}</ul>;
export const Example = ({ team, text, marks }: { team: string; text: string; marks?: boolean }) => (
  <p className="font-mono whitespace-pre-line">{marks ? `<message>\n${text}\n</message>` : `Message: ${text}`}{"\n"}<b>Team: {team}</b></p>
);

/* ---------- recall and precision: one strip ---------- */
/** The messages about a team and the answers that name it, on one line. They share the middle part. */
export function Shared({ about, said, both, team, show }: { about: number; said: number; both: number; team: string; show?: "recall" | "precision" }) {
  const total = about + said - both, missed = about - both, extra = said - both;
  const share = (x: number) => `${(100 * x) / total}%`;
  const units = total <= 40;
  const Bracket = ({ from, size, below, name, on }: { from: number; size: number; below?: boolean; name: ReactNode; on?: boolean }) => (
    <div className="relative w-full">
      {below ? null : <p className={cn("t-small text-left", on && "font-semibold")}>{name}</p>}
      <div className="relative h-[0.6em]"><span aria-hidden="true" className={cn("absolute inset-y-0 border-x-[1.5px] border-foreground", below ? "rounded-b border-b-[1.5px]" : "rounded-t border-t-[1.5px]", on && "border-x-[3px]", on && (below ? "border-b-[3px]" : "border-t-[3px]"))} style={{ left: share(from), width: share(size) }} /></div>
      {below ? <p className={cn("t-small text-right", on && "font-semibold")}>{name}</p> : null}
    </div>
  );
  return (
    <div className="flex w-full flex-col gap-[0.2em]">
      <Bracket from={0} size={about} on={show === "recall"} name={`${about} messages are about ${team}`} />
      {units ? (
        <div aria-hidden="true" className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
          {range(total).map((i) => (
            <i key={i} className={cn("sc-in grid h-[2em] place-items-center rounded-[2px] border", i < missed ? "border-dashed border-foreground" : i < about ? RIGHT_LOOK : "border-foreground")} style={wait(i * 30)}>
              {i < missed ? null : i < about ? <CheckIcon strokeWidth={4} className="size-[80%]" /> : <XIcon strokeWidth={3} className="size-[80%]" />}
            </i>
          ))}
        </div>
      ) : (
        <div aria-hidden="true" className="flex h-[2em] w-full gap-[2px]">
          {missed ? <i className="rounded-[2px] border border-dashed border-foreground" style={{ width: share(missed) }} /> : null}
          <i className={cn("grid place-items-center rounded-[2px]", RIGHT_LOOK)} style={{ width: share(both) }}><CheckIcon strokeWidth={3} className="size-[1em]" /></i>
          {extra ? <i className="grid min-w-[3px] place-items-center overflow-hidden rounded-[2px] border border-foreground [background-image:repeating-linear-gradient(45deg,transparent_0_5px,var(--border)_5px_8px)]" style={{ width: share(extra) }} /> : null}
        </div>
      )}
      <Bracket below from={missed} size={said} on={show === "precision"} name={`${said} answers say “${team}”`} />
      <p className="t-small flex flex-wrap justify-center gap-x-[1em] text-muted-foreground"><Key look="still">both, {both}</Key>{missed ? <span>broken frame: missed, {missed}</span> : null}{extra ? <span>{units ? "✕" : "striped"}: wrong answers, {extra}</span> : null}</p>
    </div>
  );
}
export const Division = ({ name, top, bottom, ms }: { name: string; top: number; bottom: number; ms?: number }) => (
  <Strong ms={ms} className="tabular-nums">{name} = {top} ÷ {bottom} = {percent(top, bottom)}%</Strong>
);

/* ---------- better and worse on one scale ---------- */
export const Moves = ({ rows, most }: { rows: { name: ReactNode; better: number; worse: number }[]; most: number }) => (
  <div className="flex w-full flex-col gap-[0.7em]">
    <div className="t-small grid grid-cols-2 text-muted-foreground"><p className="pr-[0.5em] text-right">worse</p><p className="pl-[0.5em] text-left">better</p></div>
    {rows.map((r, i) => (
      <div key={i} className="sc-fade" style={wait(i * 250)}>
        <p className="t-small">{r.name}</p>
        <div className="grid grid-cols-2">
          <span className="flex items-center justify-end gap-[0.4em] border-r-[1.5px] border-foreground py-[0.15em]">
            <b className="font-semibold whitespace-nowrap">−{r.worse}</b>
            <span aria-hidden="true" className="sc-bar block h-[1.3em] min-w-[2px] !origin-right rounded-l-[2px] border-[1.5px] border-foreground" style={{ width: `${(75 * r.worse) / most}%` }} />
          </span>
          <span className="flex items-center gap-[0.4em] py-[0.15em]">
            <span aria-hidden="true" className="sc-bar block h-[1.3em] min-w-[2px] rounded-r-[2px] bg-foreground" style={{ width: `${(75 * r.better) / most}%` }} />
            <b className="font-semibold whitespace-nowrap">+{r.better}</b>
          </span>
        </div>
      </div>
    ))}
  </div>
);
export const move = (name: keyof typeof CHANGES) => ({ better: CHANGES[name].better, worse: CHANGES[name].worse });

/** A count out of all messages, as a bar that shares its line with its name and its number. */
export const CountBar = ({ share, ms, quiet }: { share: number; ms: number; quiet?: boolean }) => (
  <span aria-hidden="true" className="relative block h-[1.1em] rounded-[3px] border border-muted-foreground"><i className={cn("sc-bar absolute inset-y-0 left-0 rounded-[2px]", quiet ? "bg-foreground/35" : "bg-foreground")} style={{ width: `${100 * share}%`, ...wait(ms) }} /></span>
);
/** Counts of right answers, all on one scale from 0 to all messages. */
export const Totals = ({ rows, note = `right answers, of ${COUNT}` }: { rows: [name: ReactNode, right: number, strong?: boolean][]; note?: string }) => (
  <div className="w-full text-left">
    <Bars track label="9.5em" thick="1.2em" gap="0.5em" step={150} rows={rows.map(([name, right, strong]) => ({ label: name, value: right / COUNT, text: n(right), tone: strong ? "ink" : "quiet", strong }))} />
    <Small className="mt-[0.4em]">{note}</Small>
  </div>
);
/** From a message through your code to the next place. */
export const Through = ({ from, code = "your code", to, tone }: { from: ReactNode; code?: ReactNode; to: ReactNode; tone?: "ok" | "bad" }) => (
  <div className="flex w-full flex-col items-center gap-[0.35em]">
    <Box>{from}</Box>
    <Down ms={200} />
    <Box on ms={300}>{code}</Box>
    <Down ms={600} />
    <Box ms={700} dashed={tone === "bad"}>{to}</Box>
  </div>
);
export const marked = (text: string) => <span className="block font-mono whitespace-pre-line">&lt;message&gt;{"\n"}<span className="font-sans">{text}</span>{"\n"}&lt;/message&gt;</span>;
export const Marked = ({ text, className }: { text: string; className?: string }) => <div className={cn("t-small w-full rounded-lg border bg-card px-[0.8em] py-[0.4em] text-left", className)}>{marked(text)}</div>;

export const Labelled = ({ text, team, ms }: { text: string; team: string; ms?: number }) => (
  <div className={cn("flex w-full items-center justify-between gap-[0.6em] rounded-lg border bg-card px-[0.7em] py-[0.25em] text-left", ms !== undefined && "sc-in")} style={ms === undefined ? undefined : wait(ms)}>
    <span className="t-small min-w-0">{text}</span><Chip on>{team}</Chip>
  </div>
);
