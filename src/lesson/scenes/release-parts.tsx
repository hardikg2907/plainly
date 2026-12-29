import { ArrowDownIcon, ArrowUpIcon, BanIcon, CheckIcon, CircleHelpIcon, SendIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { now, range, wait } from "./shapes";

// What both halves of the pictures on evals in CI draw: the three answers of the gate, the balance line,
// the cases that changed and the simulated tries. Each looks the same on every screen.

export type Answer = "ship" | "stop" | "cant";
export const ANSWERS = ["ship", "stop", "cant"] as const;
export const ANSWER = {
  ship: { name: "ship", Icon: SendIcon },
  stop: { name: "stop", Icon: BanIcon },
  cant: { name: "can’t tell", Icon: CircleHelpIcon },
};

export const Tick = ({ label = "passes", className }: { label?: string; className?: string }) => <CheckIcon aria-label={label} className={cn("inline size-[1em] shrink-0 text-good", className)} strokeWidth={3} />;
export const Cross = ({ label = "fails", className }: { label?: string; className?: string }) => <XIcon aria-label={label} className={cn("inline size-[1em] shrink-0 text-bad", className)} strokeWidth={3} />;

/** The three answers, always in the order in which the gate asks for them. `on` is the one that it gives. */
export const Answers = ({ on, under }: { on?: Answer; under?: Record<Answer, ReactNode> }) => (
  <ul aria-label="the answers of the gate" className="grid w-full grid-cols-3 items-stretch gap-[0.4em]">
    {ANSWERS.map((a) => {
      const { name, Icon } = ANSWER[a];
      return (
        <li key={a} {...now(a === on)} className={cn("t-small flex flex-col items-center rounded-lg border bg-card px-[0.3em] py-[0.2em] text-muted-foreground", a === on && "border-[2.5px] border-foreground bg-accent font-semibold text-foreground")}>
          <span className="flex items-center gap-[0.3em] whitespace-nowrap"><Icon aria-hidden="true" className="size-[1em]" />{name}</span>
          {under ? <span className="font-normal">{under[a]}</span> : null}
        </li>
      );
    })}
  </ul>
);

/** The longest thing on a balance line is under 25 cases, so one scale holds every screen. */
export const SCALE = 25;
const at = (v: number) => `${(100 * v) / SCALE}%`;
export const STRIPES = { backgroundImage: "repeating-linear-gradient(135deg, var(--foreground) 0 1.5px, transparent 1.5px 5px)" };
const short = (x: number) => String(Math.round(x * 10) / 10);
/** A number or a name whose middle stands at one place of the line. */
const Under = ({ v, children, className }: { v: number; children: ReactNode; className?: string }) => <span className={cn("t-small absolute top-0 -translate-x-1/2 whitespace-nowrap", className)} style={{ left: at(v) }}>{children}</span>;

/**
 * Cases that got worse minus better, on a line from 0. The full part is the net, and the striped part is 2 spreads
 * more. `luck` draws 2 spreads alone from 0, to compare the net with it. `name` is what the words call the striped part.
 */
export function Balance({ title, net, spreads, limit, luck, grey, name = "2 spreads" }: { title?: ReactNode; net?: number; spreads: number; limit?: number; luck?: boolean; grey?: boolean; name?: string }) {
  const top = net === undefined ? undefined : net + spreads;
  // The name of 2 spreads starts after the limit when the post would cross it.
  const named = limit !== undefined && spreads < limit && limit - spreads < 9 ? limit : spreads;
  return (
    <figure className="w-full text-left">
      {title ? <figcaption className={cn("t-small font-semibold", grey && "text-muted-foreground")}>{title}</figcaption> : null}
      <div className="relative mx-[1.1em]">
        <div className="relative h-[1.3em]">{limit === undefined ? null : <Under v={limit} className="font-semibold">limit {limit}</Under>}</div>
        <div className="relative flex flex-col gap-[0.25em] border-l-[1.5px] border-foreground py-[0.15em]">
          {net === undefined ? null : (
            <div className="relative h-[0.95em]" {...now(!grey)}>
              <i data-mark={net} className={cn("sc-bar absolute inset-y-0 left-0 block", grey ? "bg-foreground/35" : "bg-foreground")} style={{ width: at(net) }} />
              <i data-mark={top} className={cn("sc-fade absolute inset-y-0 block border-[1.5px] border-l-0", grey ? "border-foreground/35 opacity-50" : "border-foreground")} style={{ left: at(net), width: at(spreads), ...STRIPES, ...wait(300) }} />
            </div>
          )}
          {luck ? (
            <div className="relative h-[1.35em]">
              <i data-mark={spreads} className="sc-bar absolute top-[0.4em] left-0 block h-[0.55em] border-y-0 border-r-[2.5px] border-foreground" style={{ width: at(spreads), ...STRIPES, ...wait(400) }} />
              <span className="t-small absolute top-0 ml-[0.5em] whitespace-nowrap" style={{ left: at(named) }}>{name}: {short(spreads)}</span>
            </div>
          ) : null}
          {limit === undefined ? null : <i aria-hidden="true" data-mark={limit} className="absolute inset-y-0 block w-[3px] -translate-x-1/2 bg-primary-ink" style={{ left: at(limit) }} />}
        </div>
        <div className="relative border-t-[1.5px] border-muted-foreground" aria-hidden="true">{[0, 5, 10, 15, 20, 25].map((v) => <i key={v} className="absolute top-0 block h-[0.3em] w-px bg-muted-foreground" style={{ left: at(v) }} />)}</div>
        <div className="relative mt-[0.25em] h-[1.3em]">
          {net === undefined ? <><Under v={0} className="text-muted-foreground">0</Under><Under v={SCALE} className="text-muted-foreground">{SCALE}</Under></> : (
            <><Under v={0} className="text-muted-foreground">0</Under><Under v={net} className="font-semibold">net {net}</Under><Under v={top!} className="font-semibold">{short(top!)}</Under></>
          )}
        </div>
      </div>
    </figure>
  );
}
/** Says once what the two parts of a balance are. */
export const BalanceKey = ({ name = "2 spreads" }: { name?: string }) => (
  <p className="t-small flex flex-wrap justify-center gap-x-[1em] text-muted-foreground">
    <span className="flex items-center gap-[0.3em]"><i aria-hidden="true" className="inline-block h-[0.7em] w-[1.2em] bg-foreground" />net: worse − better</span>
    <span className="flex items-center gap-[0.3em]"><i aria-hidden="true" className="inline-block h-[0.7em] w-[1.2em] border-[1.5px] border-foreground" style={STRIPES} />{name}</span>
  </p>
);

/** A square is a case, and a circle is a coin for a changed case. */
const Change = ({ kind, coin }: { kind: "worse" | "better" | "same"; coin?: boolean }) => (
  <i className={cn("grid aspect-square place-items-center border", coin ? "rounded-full" : "rounded-[0.2em]", kind === "same" && "border-muted-foreground/60", kind === "worse" && "border-foreground bg-foreground text-background", kind === "better" && "border-[1.5px] border-foreground bg-accent")}>
    {kind === "worse" ? <ArrowDownIcon aria-hidden="true" className="size-[80%]" strokeWidth={3.5} /> : kind === "better" ? <ArrowUpIcon aria-hidden="true" className="size-[80%]" strokeWidth={3.5} /> : null}
  </i>
);
/** One square for each case: the worse ones first, then the better ones, then those that stay. */
export function Cases({ worse, better, total = 100, columns = 20, coins, className }: { worse: number; better: number; total?: number; columns?: number; coins?: boolean; className?: string }) {
  return (
    <div role="img" aria-label={`${total} cases: ${worse} worse, ${better} better, ${total - worse - better} the same`} className={cn("grid w-full gap-[0.15em]", className)} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {range(total).map((i) => <Change key={i} coin={coins} kind={i < worse ? "worse" : i < worse + better ? "better" : "same"} />)}
    </div>
  );
}
/** Coins that are not tossed yet, one for each changed case. */
export const Coins = ({ n, label }: { n: number; label?: ReactNode }) => (
  <div className="sc-in w-full">
    {label ? <p className="t-small text-left font-semibold">{label}</p> : null}
    <div role="img" aria-label={`${n} coins`} className="mt-[0.25em] grid grid-cols-10 gap-[0.35em]">{range(n).map((i) => <i key={i} className="sc-drop aspect-square rounded-full border-[1.5px] border-foreground bg-accent" style={wait(i * 40)} />)}</div>
  </div>
);
export const CasesKey = ({ worse, better, same, words = ["worse", "better"] }: { worse: number; better: number; same?: number; words?: [string, string] }) => (
  <p className="t-small flex flex-wrap justify-center gap-x-[1em]">
    <span className="flex items-center gap-[0.3em]"><span aria-hidden="true" className="size-[1em]"><Change kind="worse" /></span>{worse} {words[0]}</span>
    <span className="flex items-center gap-[0.3em]"><span aria-hidden="true" className="size-[1em]"><Change kind="better" /></span>{better} {words[1]}</span>
    {same === undefined ? null : <span className="flex items-center gap-[0.3em]"><span aria-hidden="true" className="size-[1em]"><Change kind="same" /></span>{same} the same</span>}
  </p>
);

/** 100 tries, one square each, with the sign of the answer. The answers in `dark` are those that the words speak about. */
export function Tries({ counts, dark, columns = 20 }: { counts: Partial<Record<Answer, number>>; dark: Answer[]; columns?: number }) {
  const list: (Answer | null)[] = ANSWERS.flatMap((a) => range(counts[a] ?? 0).map(() => a));
  list.push(...range(100 - list.length).map(() => null));
  return (
    <div role="img" aria-label={`100 tries: ${ANSWERS.filter((a) => counts[a]).map((a) => `${counts[a]} ${ANSWER[a].name}`).join(", ")}`} className="grid w-full gap-[0.15em]" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {list.map((a, i) => {
        const Icon = a && ANSWER[a].Icon;
        return (
          <i key={i} className={cn("sc-fade grid aspect-square place-items-center rounded-[0.2em] border", a && dark.includes(a) ? "border-foreground bg-foreground text-background" : cn("bg-card text-muted-foreground", !a && "border-muted-foreground/60"))} style={wait(i * 6)}>
            {Icon ? <Icon aria-hidden="true" className="size-[80%]" strokeWidth={2.5} /> : null}
          </i>
        );
      })}
    </div>
  );
}
/** Names the signs of a grid of tries, with their counts. `rest` names the plain squares. */
export const TriesKey = ({ counts, rest }: { counts: Partial<Record<Answer, number>>; rest?: string }) => (
  <p className="t-small flex flex-wrap justify-center gap-x-[1em]">
    {ANSWERS.filter((a) => counts[a]).map((a) => {
      const { name, Icon } = ANSWER[a];
      return <span key={a} className="flex items-center gap-[0.3em] font-semibold"><Icon aria-hidden="true" className="size-[1em]" />{counts[a]} {name}</span>;
    })}
    {rest ? <span className="flex items-center gap-[0.3em] text-muted-foreground"><i aria-hidden="true" className="inline-block size-[0.9em] rounded-[0.2em] border bg-card" />{rest}</span> : null}
  </p>
);
