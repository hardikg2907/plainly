import { DatabaseIcon, XIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { now, range, wait } from "./shapes";
import { MONO, type Sign, SignIcon } from "./tool-parts";
import { COUNT, WAYS } from "./workflow.data";

// What both halves of the lesson on workflows draw: the map, the table of the four ways, and one square for each message.

export const LIT = "border-[1.5px] border-foreground bg-accent";
/** Less room between the parts of a picture on a phone. */
export const TIGHT = "max-[899px]:!gap-[0.3em]";
export const OFF = "Thinking off, temperature\u00a00";
export const NAMES = { agent: "the agent", agentCode: "the agent with the rule in code", stepsModel: "fixed steps, and the model checks the rule", stepsCode: "fixed steps with the rule in code" };
/** The last cell has another name when code also writes the answer, because its number is another one too. */
export const WORKFLOW = "the workflow: code also writes the answer";

/** A line down to the next box. It is thin and dashed as long as nothing goes along it. */
export const Link = ({ on, stop, ms = 0, className }: { on?: boolean; stop?: boolean; ms?: number; className?: string }) => (
  <span aria-hidden="true" className={cn("relative mx-auto block h-[1.25em] w-[0.7em] max-[899px]:h-[1.05em]", className)}>
    {on ? <>
      <span className="sc-fade absolute top-0 bottom-[0.2em] left-[calc(50%-1px)] w-[2px] bg-foreground" style={wait(ms)} />
      {stop ? <XIcon strokeWidth={3} className="sc-stamp absolute -top-[0.05em] left-[-0.35em] size-[1.4em] rounded-full bg-panel text-bad" style={wait(ms + 200)} /> : <span className="sc-fade absolute inset-x-0 bottom-0 h-[0.5em] bg-foreground [clip-path:polygon(0_0,100%_0,50%_100%)]" style={wait(ms + 100)} />}
    </> : <span className="absolute top-0 bottom-0 left-[calc(50%-1px)] border-l-[1.5px] border-dashed border-muted-foreground" />}
  </span>
);

/** "on" is what the words speak about, "idle" stands there, "missing" is not there, and "none" keeps its room only. */
export type State = "on" | "idle" | "missing" | "none";
const LOOK: Record<State, string> = { on: LIT, idle: "border-[1.5px] border-border", missing: "border-[1.5px] border-dashed border-muted-foreground bg-transparent text-muted-foreground", none: "invisible border-[1.5px]" };
export interface Place { state?: State; name?: ReactNode; text?: ReactNode; sign?: Sign }
const Spot = ({ state = "idle", name, text, sign, icon, flat, className, ms }: Place & { icon?: ReactNode; flat?: boolean; className?: string; ms?: number }) => (
  <div {...now(state === "on")} className={cn("t-small rounded-lg bg-card px-[0.6em] py-[0.25em] text-center leading-snug", flat && "flex flex-wrap items-center justify-center gap-x-[0.8em]", LOOK[state], className)} style={ms === undefined ? undefined : wait(ms)}>
    {name ? <p className="flex items-center justify-center gap-[0.35em] font-semibold">{icon}{name}</p> : null}
    {text ? <div className="flex items-center justify-center gap-[0.35em]">{sign ? <SignIcon sign={sign} /> : null}<div className="min-w-0">{text}</div></div> : null}
  </div>
);

/** The words at the arrow of the fixed steps, on its right side. */
const Step = ({ children, className }: { children: ReactNode; className?: string }) => <span className={cn("t-small sc-fade absolute top-0 left-[calc(25%+0.4em)] leading-tight font-semibold", className)} style={wait(400)}>{children}</span>;

export interface MapProps {
  /** What comes in, over the router. Two things stand over the two ways. */
  top?: ReactNode;
  two?: [ReactNode, ReactNode];
  router?: Place;
  steps?: Place;
  agent?: Place;
  rule?: Place;
  base?: Place;
  /** The way that a message takes, and how far it goes. */
  way?: "steps" | "agent" | "both";
  to?: "router" | "way" | "rule" | "base";
  /** The least height of the two ways, so that nothing under them moves. */
  room?: string;
  /** The same height on a phone, where more lines break. */
  narrow?: string;
  /** Words at the two arrows under the fixed steps: which step goes there. */
  words?: [ReactNode, ReactNode];
  /** The fixed steps do not ask the rule in your code. So their line goes past its box, with these words. */
  past?: ReactNode;
  /** The router, the rule and the database in one line each. */
  flat?: boolean;
  className?: string;
}
const FAR = ["router", "way", "rule", "base"];
/** The map of the lesson, from top to bottom: the router, the fixed steps and the agent next to each other, the rule, the database. Each thing has the same place in every step. */
export const Map = ({ top, two, router, steps, agent, rule, base, way, to = "base", room = "4em", narrow = room, words, past, flat, className }: MapProps) => {
  const high = flat ? "min-h-[3.2em] min-[900px]:min-h-[var(--room)]" : "min-h-[var(--narrow)] min-[900px]:min-h-[var(--room)]";
  const far = FAR.indexOf(to), took = (w: "steps" | "agent") => way === w || way === "both";
  const pair = (level: number, stop?: boolean) => (
    <div className="relative grid grid-cols-2 gap-x-[0.8em]">
      {words && level > 1 ? <Step>{words[level - 2]}</Step> : null}
      {(["steps", "agent"] as const).map((w) => <Link key={w} on={took(w) && far >= level} stop={stop} ms={level * 180} className={cn((w === "steps" ? steps : agent)?.state === "none" && "invisible", (rule?.state === "none" ? level > 1 : base?.state === "none" && level > 2) && "invisible")} />)}
    </div>
  );
  return (
    <div className={cn("w-full text-left", className)}>
      {top}
      {two ? <div className="grid grid-cols-2 items-end gap-x-[0.8em]">{two.map((t, i) => <div key={i} className="grid place-items-center">{t}<Link on /></div>)}</div> : null}
      {router ? <>{two ? null : <Link on={!!way} />}<Spot name="router" flat={flat} {...router} />{pair(1)}</> : null}
      <div className="grid grid-cols-2 gap-x-[0.8em]" style={{ "--room": room, "--narrow": narrow } as CSSProperties}>
        <Spot name="fixed steps" {...steps} className={high} />
        <Spot name="the agent" {...agent} className={high} />
      </div>
      {past ? (
        <div className="relative grid grid-cols-2 gap-x-[0.8em]">
          <Link on className="h-full max-[899px]:h-full" /><Step className="top-1/2 -translate-y-1/2">{past}</Step>
          <div><Link /><Spot name="the rule" {...rule} /><Link /></div>
        </div>
      ) : <>{pair(2)}<Spot name="the rule" flat={flat} {...rule} />{pair(3, rule?.sign === "bad")}</>}
      <Spot name="Database" flat={flat} icon={<DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em]" />} {...base} />
    </div>
  );
};

/** The steps that you wrote down, one under the other. `model` says that the model does this one. */
export const StepList = ({ rows, className }: { rows: { text: ReactNode; model?: boolean; on?: boolean }[]; className?: string }) => (
  <ol className={cn("grid gap-[0.1em] text-left", className)}>
    {rows.map((r, i) => (
      <li key={i} className={cn("flex items-center gap-[0.35em] rounded border-[1.5px] border-transparent px-[0.2em]", r.on && "border-foreground bg-card font-semibold")}>
        <span className="tabular-nums">{i + 1}</span><span className="min-w-0 flex-1">{r.text}</span>{r.model ? <ByModel /> : null}
      </li>
    ))}
  </ol>
);
export const ByModel = () => <span className="rounded-full border-[1.5px] border-foreground bg-card px-[0.5em] text-[max(var(--smallest),0.8em)] leading-tight font-semibold">model</span>;

/** One bar on a scale of all messages. */
const Share = ({ value, all, quiet }: { value: number; all: number; quiet?: boolean }) => (
  <span aria-hidden="true" className="mt-[0.2em] block h-[0.6em] w-full rounded-[3px] border border-muted-foreground bg-card"><span className={cn("sc-bar block h-full rounded-[2px]", quiet ? "bg-foreground/45" : "bg-foreground")} style={{ width: `${(100 * value) / all}%` }} /></span>
);
type Four = keyof typeof NAMES;
export interface CellProps { name?: string; value: ReactNode; bar?: number; on?: boolean; note?: ReactNode; missing?: boolean }
export const RIGHT: Record<Four, number> = { agent: WAYS["agent-prompt"].right, agentCode: WAYS["agent-code"].right, stepsModel: WAYS["steps-prompt"].right, stepsCode: WAYS["steps-code"].right };
const Cell = ({ name, value, bar, on, note, missing, noted }: CellProps & { noted: boolean }) => (
  <div {...now(!!on)} className={cn("flex flex-col rounded-lg border-[1.5px] bg-card px-[0.6em] pt-[0.2em] pb-[0.45em] text-left max-[899px]:pb-[0.3em]", on && LIT, missing && "border-dashed border-foreground")}>
    <p className="t-small min-h-[2.7em] flex-1 leading-tight">{name}</p>
    <p className="flex items-baseline gap-[0.35em]"><b className="text-[1.6em] leading-tight font-semibold tabular-nums">{value}</b>{missing ? null : <span className="t-small">of {COUNT.messages} right</span>}</p>
    {bar === undefined ? <span className="mt-[0.2em] block h-[0.6em]" /> : <Share value={bar} all={COUNT.messages} quiet={!on} />}
    {noted ? <div className="t-small mt-[0.25em] leading-snug">{note ?? "\u00a0"}</div> : null}
  </div>
);
/** The main table: who chooses the steps, and who checks the rule. A way without a cell keeps its room. */
export const FourWays = ({ cells }: { cells: Partial<Record<Four, CellProps>> }) => (
  <div className="w-full">
    <div className="t-small grid grid-cols-2 gap-x-[0.9em] text-center font-semibold">{["the model checks the rule", "code checks the rule"].map((t) => <span key={t} className="rounded-t-md bg-muted px-[0.3em] py-[0.15em]">{t}</span>)}</div>
    {([["the model chooses the steps", "agent", "agentCode"], ["your code holds the steps", "stepsModel", "stepsCode"]] as const).map(([title, a, b]) => (
      <div key={title} className="mt-[0.3em] max-[899px]:mt-[0.15em]">
        <p className="t-small flex items-center gap-[0.6em] pb-[0.15em] text-muted-foreground"><i aria-hidden="true" className="flex-1 border-t border-muted-foreground" />{title}<i aria-hidden="true" className="flex-1 border-t border-muted-foreground" /></p>
        <div className="grid grid-cols-2 gap-x-[0.9em]">
          {[a, b].map((k) => (cells[k] ? <Cell key={k} noted={Object.values(cells).some((c) => c.note)} {...cells[k]} name={cells[k].name ?? NAMES[k]} /> : <span key={k} />))}
        </div>
      </div>
    ))}
  </div>
);

/** One square for each case: a cross is a fault, black is right, and an empty one says that the fault did not happen. */
export type Mark = "bad" | "ok" | "no";
export const marks = (n: number, all: number): Mark[] => range(all).map((i) => (i < n ? "bad" : "no"));
/** Right messages first, and then each wrong one with its cross. */
export const rights = (n: number, all: number): Mark[] => range(all).map((i) => (i < n ? "ok" : "bad"));
/** `cols` squares stand in one line, so that rows of the same scale compare. */
export const Row = ({ name, count, list, cols, on }: { name?: ReactNode; count?: ReactNode; list: Mark[]; cols: number; on?: boolean }) => (
  <div {...now(!!on)} className="w-full text-left">
    {name ? <p className="t-small mb-[0.2em] flex items-baseline justify-between gap-[0.8em]"><span className={cn(on && "font-semibold")}>{name}</span><b className="shrink-0 font-semibold tabular-nums">{count}</b></p> : null}
    <span aria-hidden="true" className="grid gap-[0.2em]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1.3em))` }}>
      {list.map((k, i) => <i key={i} className={cn("sc-in grid aspect-square place-items-center rounded-[0.2em] border-[1.5px]", k === "bad" ? "border-bad bg-bad-soft text-bad" : k === "ok" ? "border-foreground bg-foreground" : "border-muted-foreground bg-card")} style={wait(i * 10)}>{k === "bad" ? <XIcon strokeWidth={3.2} className="size-full" /> : null}</i>)}
    </span>
  </div>
);

/** A line that leads back up, at the side of what it goes past. It starts near the lower edge and ends at the first box. */
export const Back = ({ side, className }: { side: "left" | "right"; className?: string }) => (
  <span aria-hidden="true" className={cn("sc-fade absolute inset-y-[0.9em] w-[1.3em] border-y-[2px] border-foreground", side === "left" ? "left-0 rounded-l-lg border-l-[2px]" : "right-0 rounded-r-lg border-r-[2px]", className)} style={wait(400)}>
    <span className={cn("absolute top-[-0.4em] h-[0.7em] w-[0.5em] bg-foreground", side === "left" ? "right-0 [clip-path:polygon(0_0,100%_50%,0_100%)]" : "left-0 [clip-path:polygon(100%_0,100%_100%,0_50%)]")} />
  </span>
);

/** A check in your code, with what it asks and what came out. */
export const Check = ({ name, asks, says, sign, missing, on, ms }: { name: ReactNode; asks: ReactNode; says?: ReactNode; sign?: Sign; missing?: boolean; on?: boolean; ms?: number }) => (
  <div {...now(!!on)} className={cn("t-small sc-in w-full rounded-lg border-[1.5px] bg-card px-[0.6em] py-[0.25em] text-left", on && LIT, missing && "border-dashed border-foreground bg-transparent")} style={wait(ms ?? 0)}>
    <p><b className="font-semibold">{name}</b>: {asks}</p>
    {says ? <p className="flex items-center gap-[0.35em] font-semibold">{sign ? <SignIcon sign={sign} /> : null}{says}</p> : null}
  </div>
);
/** What the box of the agent says in each map. */
export const FREE = "the model chooses each step";
export const Free = () => (
  <><p className="mb-[0.3em]">{FREE}</p><div className="grid place-items-center gap-[0.25em]"><ByModel /><span>which one now?</span>{["my_orders", "get_order", "refund"].map((t) => <Code key={t}>{t}</Code>)}</div></>
);
export const Code = ({ children }: { children: ReactNode }) => <code className={cn(MONO, "break-words")}>{children}</code>;
