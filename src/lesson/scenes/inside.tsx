import { ArrowDownIcon, ArrowRightIcon, ArrowUpIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BOX, BOX_WEIGHTS, EARLY, FFN_IN, FFN_NEW, FFN_OUT, HIGHEST, LIGHT_ID, OWN, ROOM, ROOM_WEIGHTS } from "./inside.data";
import { Ask, Bars, Frame, Mark, now, Note, Title, wait } from "./shapes";
import { Tok } from "./tokens";

export const WIDE = "mx-auto w-full max-w-[30em] min-[900px]:text-[1.15em]";
export const BOXED = "rounded-md border bg-card px-[0.6em] py-[0.3em]";
export const ARROW = "size-[1.2em] shrink-0 text-muted-foreground";

/** A square is one number, and a stronger square is a larger number. Without numbers, the squares are empty. */
export const Vec = ({ of, on, small, className }: { of?: number[]; on?: boolean; small?: boolean; className?: string }) => (
  <span role="img" aria-label="vector" className={cn("inline-flex gap-[0.1em] rounded-[0.3em] border bg-card p-[0.15em]", on && "border-[1.5px] border-foreground", !of && "border-dashed", className)}>
    {[0, 1, 2, 3].map((i) => <i key={i} className={cn("block rounded-[0.1em]", small ? "size-[0.45em]" : "size-[0.8em]", of ? "bg-foreground" : "border border-muted-foreground")} style={of ? { opacity: 0.07 + (0.83 * Math.min(Math.max(of[i]!, 0), HIGHEST)) / HIGHEST } : undefined} />)}
  </span>
);
/** How thick a line is for a weight from 0 to 1. */
export const thick = (weight: number) => 1 + 10 * weight;

export const Named = ({ name, children, className }: { name: ReactNode; children: ReactNode; className?: string }) => (
  <span className={cn("flex flex-col items-center gap-[0.3em] text-center", className)}>{children}<span className="t-small text-muted-foreground">{name}</span></span>
);

export const BOXMSG = ["The", "box", "is", "light"], ROOMMSG = ["The", "room", "is", "light"];

export interface FanItem { t: string; line?: number; label?: ReactNode; under?: ReactNode; quiet?: boolean; on?: boolean }
/**
 * A message with one line from each token to what takes from it. The target stands under its own token, so a line to the right
 * is a look back. A width of 0 draws no line.
 */
export function Fan({ items, to, target, tall = "3.2em", className, delay = 0 }: { items: FanItem[]; to: number; target?: ReactNode; tall?: string; className?: string; delay?: number }) {
  const n = items.length, x = (i: number) => (100 * (i + 0.5)) / n;
  return (
    <div className={cn("w-full", className)}>
      <div className="grid items-start" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {items.map((item) => (
          <div key={item.t} className="flex flex-col items-center gap-[0.2em] text-center">
            <Tok t={item.t} on={item.on} quiet={item.quiet} />
            {item.under}
            {item.label === undefined ? null : <span className="t-small font-semibold whitespace-nowrap tabular-nums">{item.label}</span>}
          </div>
        ))}
      </div>
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="block w-full" style={{ height: tall }}>
        {items.map((item, i) => (item.line ? <line key={item.t} x1={x(i)} y1={2} x2={x(to)} y2={98} vectorEffect="non-scaling-stroke" strokeWidth={item.line * 0.7} strokeLinecap="round" className="sc-fade stroke-foreground" style={wait(delay + i * 90)} /> : null))}
      </svg>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        <div className="flex min-w-0 flex-col items-center gap-[0.2em] text-center" style={{ gridColumnStart: to + 1 }}>{target}</div>
      </div>
    </div>
  );
}

/** Who sees whom: a row looks, and a column is looked at. Blocked places are empty and dashed. */
export function Grid({ words, head = "Looks ↓ at →", first, scores, open, tight }: { words: string[]; head?: string; first?: boolean; scores?: number[][]; open?: boolean; tight?: boolean }) {
  return (
    <table className={cn("mx-auto border-separate text-center", tight && "text-[0.8em]")} style={{ borderSpacing: tight ? "0.15em" : "0.25em" }}>
      <thead><tr><td className="t-small text-muted-foreground">{head}</td>{words.map((w, i) => <th key={i} className={cn("t-small px-[0.2em] font-medium", first && !i && "font-semibold underline underline-offset-4")}>{w}</th>)}</tr></thead>
      <tbody>
        {words.map((w, r) => (
          <tr key={r}>
            <th className="t-small pr-[0.4em] text-right font-medium">{w}</th>
            {words.map((_, c) => <td key={c} aria-label={c > r && !open ? "blocked" : scores ? undefined : "sees"} className={cn("sc-fade w-[2.6em] rounded-[0.25em] border font-semibold tabular-nums", tight ? "h-[1.35em]" : "h-[1.7em]", c > r && !open ? "border-dashed border-muted-foreground" : first && !c ? "border-foreground bg-foreground/70" : scores ? "bg-card" : "bg-foreground/25")} style={wait(r * 90)}>{c > r && !open ? null : scores?.[r]![c]}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export const Legend = ({ first }: { first?: boolean }) => (
  <p className="t-small mt-[0.7em] flex flex-wrap justify-center gap-x-[1.2em] text-muted-foreground">
    <span className="flex items-center gap-[0.35em]"><i className="size-[0.9em] rounded-[0.2em] border bg-foreground/25" />sees it</span>
    <span className="flex items-center gap-[0.35em]"><i className="size-[0.9em] rounded-[0.2em] border border-dashed border-muted-foreground" />blocked</span>
    {first ? <span className="flex items-center gap-[0.35em]"><i className="size-[0.9em] rounded-[0.2em] border border-foreground bg-foreground/70" />the first token</span> : null}
  </p>
);

/** One message of the customer, with “light” marked. */
const Message = ({ words }: { words: string[] }) => <Ask><span>{words.join(" ").replace(/ light$/, " ")}<Mark>light</Mark></span></Ask>;
const Both = ({ children }: { children: (words: string[], i: number) => ReactNode }) => <div className="grid grid-cols-2 gap-[1em]">{[BOXMSG, ROOMMSG].map((words, i) => <div key={i} className="flex flex-col items-center gap-[0.6em] text-center">{children(words, i)}</div>)}</div>;

export function InSame({ at }: { at: number }) {
  if (at === 2) {
    return (
      <div className={cn(WIDE, "max-w-[20em]")}>
        <Title className="!mb-[0.5em] text-center">A table of the model</Title>
        <ul className="flex flex-col items-center gap-[0.4em]">
          <li className="text-muted-foreground">⋮</li>
          {[LIGHT_ID - 1, LIGHT_ID, LIGHT_ID + 1].map((id, i) => {
            const hit = id === LIGHT_ID;
            return (
              <li key={id} className={cn("sc-fade grid grid-cols-[4em_6em_5em] items-center gap-[0.6em] rounded-md border border-transparent px-[0.5em] py-[0.2em]", hit && "border-foreground bg-accent font-semibold")} style={wait(i * 150)}>
                <span className="text-right tabular-nums">{id}</span>
                <Vec of={[[0, 0, 3, 1], OWN, [2, 0, 0, 3]][i]} />
                <span>{hit ? "← light" : ""}</span>
              </li>
            );
          })}
          <li className="text-muted-foreground">⋮</li>
        </ul>
        <p className="t-small mt-[0.5em] grid grid-cols-[4em_6em_5em] justify-center gap-[0.6em] text-muted-foreground"><span className="text-right">token ID</span><span>its row</span></p>
      </div>
    );
  }
  return (
    <div className={cn(WIDE, "flex flex-col gap-[1.2em]")}>
      <Both>
        {(words, i) => (
          <>
            {at === 3 ? <span className="t-small text-muted-foreground">in “{words.join(" ")}”</span> : <Message words={words} />}
            {at === 1 ? <span className="sc-in" style={wait(200 + i * 200)}><Tok t="light" id={LIGHT_ID} on /></span> : null}
            {at === 3 ? <Named name="“light” at the start"><span className="sc-in" style={wait(i * 250)}><Vec of={OWN} on /></span></Named> : null}
          </>
        )}
      </Both>
      {at === 1 ? <p className="sc-fade t-small text-center text-muted-foreground" style={wait(700)}>the number under a token is its token ID</p> : null}
      {at === 3 ? <p className="sc-fade text-center font-semibold" style={wait(700)}>the same vector</p> : null}
      {at === 3 ? <p className="sc-fade t-small text-center text-muted-foreground" style={wait(900)}>each square is one number, and a stronger square is a larger number</p> : null}
    </div>
  );
}

const light = <Tok t="light" on />;
const fan = (words: string[], line: (i: number) => number, label?: (i: number) => ReactNode, under?: (i: number) => ReactNode): FanItem[] =>
  words.map((t, i) => ({ t, on: i === 3, line: line(i), label: label?.(i), under: under?.(i) }));

export function InSum({ at }: { at: number }) {
  if (at === 4) {
    return (
      <div className={cn(WIDE, "flex max-w-[20em] flex-col items-center gap-[0.7em]")}>
        <div className="flex gap-[2em]">
          <Named name="“light”"><Vec of={OWN} /></Named>
          <Named name="“box”"><Vec of={EARLY[1]} /></Named>
        </div>
        <ArrowDownIcon aria-hidden="true" className={cn(ARROW, "sc-fade")} />
        <Frame id="model" className="w-full text-center [&>p]:justify-center"><p>numbers that it learned</p></Frame>
        <ArrowDownIcon aria-hidden="true" className={cn(ARROW, "sc-fade")} style={wait(250)} />
        <p className="sc-in text-center font-semibold" style={wait(400)}>one weight: how much “light” takes from “box”</p>
      </div>
    );
  }
  if (at === 5) {
    const sizes = (i: number) => (i === 1 ? "large" : i === 2 ? "small" : " ");
    return (
      <div className={cn(WIDE, "flex flex-col gap-[1.2em]")}>
        <Fan to={3} target={light} tall="2.6em" items={fan(BOXMSG, (i) => thick(BOX_WEIGHTS[i]!), sizes)} />
        <div {...now(true)}><Fan to={3} target={light} tall="2.6em" delay={300} items={fan(ROOMMSG, (i) => thick(ROOM_WEIGHTS[i]!), sizes)} /></div>
        <p className="t-small text-center text-muted-foreground">a thicker line: a larger weight</p>
      </div>
    );
  }
  if (at === 6) {
    return (
      <div className={WIDE}>
        <Fan to={3} tall="3.6em" items={fan(BOXMSG, (i) => thick(BOX_WEIGHTS[i]!), undefined, (i) => <Vec of={EARLY[i]} small />)}
          target={<Named name="weighted average"><Vec of={BOX.average} on /></Named>} />
        <p className="t-small mt-[0.8em] text-center text-muted-foreground">a thicker line: a larger weight</p>
      </div>
    );
  }
  if (at === 7) {
    return (
      <div className={cn(WIDE, "flex items-start justify-center gap-[0.7em]")}>
        <Named name="“light”, its own vector"><Vec of={OWN} /></Named>
        <span className="font-semibold">+</span>
        <span className="sc-in" style={wait(200)}><Named name="the weighted average"><Vec of={BOX.average} /></Named></span>
        <span className="font-semibold">=</span>
        <span className="sc-in" style={wait(600)}><Named name="new vector of “light”"><Vec of={BOX.new} on /></Named></span>
      </div>
    );
  }
  if (at === 8) {
    return (
      <div className={WIDE}>
        <Both>
          {(words, i) => (
            <>
              <span className="t-small text-muted-foreground">“{words.join(" ")}”</span>
              <Named name="at the start"><Vec of={OWN} /></Named>
              <ArrowDownIcon aria-hidden="true" className={cn(ARROW, "sc-fade")} />
              <span className="sc-in" style={wait(300 + i * 200)}><Named name="after attention"><Vec of={i ? ROOM.new : BOX.new} on /></Named></span>
            </>
          )}
        </Both>
      </div>
    );
  }
  return (
    <div className={WIDE}>
      <Fan to={3} target={light} tall="4.5em" items={fan(BOXMSG, () => 2, at === 1 ? () => "25%" : at >= 2 ? () => "?" : undefined)} />
      {at === 3 ? <p className="sc-fade mt-[0.8em] border-t-[1.5px] border-muted-foreground pt-[0.4em] text-center font-semibold" style={wait(300)}>the four together: 100%</p> : null}
      {at === 2 ? <p className="t-small mt-[0.8em] text-center text-muted-foreground">?: the attention weight of each token</p> : null}
    </div>
  );
}

export function InBack({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn(WIDE, "flex items-start justify-center gap-[0.4em] text-[1.2em]")}>
        {BOXMSG.slice(0, 3).map((t) => <Tok key={t} t={t} />)}
        <Named name="not written yet" className="max-w-[6em]"><span aria-label="empty" className="sc-fade block h-[1.9em] w-[3.4em] rounded-md border-[1.5px] border-dashed border-muted-foreground" /></Named>
      </div>
    );
  }
  if (at === 1) {
    return (
      <div className={WIDE}>
        <div className="flex items-start justify-center gap-[0.4em]">
          {BOXMSG.slice(0, 3).map((t) => <Tok key={t} t={t} on={t === "is"} />)}
          <Named name="the next token, covered" className="max-w-[7em]"><span aria-label="covered" className="block h-[1.9em] w-[3.4em] rounded-md border-[1.5px] border-dashed border-muted-foreground" /></Named>
        </div>
        <p className="sc-in mt-[1.2em] flex items-center justify-center gap-[0.5em]" style={wait(300)}>
          <span className="font-semibold">“is”</span><span aria-hidden="true" className="w-[3em] border-t-[2px] border-dashed border-muted-foreground" />
          <span className="rounded border-[1.5px] border-foreground px-[0.4em] font-semibold">blocked</span>
          <span aria-hidden="true" className="w-[3em] border-t-[2px] border-dashed border-muted-foreground" /><span aria-label="the covered token" className="block h-[1.6em] w-[2.4em] rounded-md border-[1.5px] border-dashed border-muted-foreground" />
        </p>
      </div>
    );
  }
  if (at === 2) {
    return (
      <div className={WIDE}>
        <Title className="!mb-[0.4em] text-center">Causal mask</Title>
        <Grid words={BOXMSG} />
        <Legend />
      </div>
    );
  }
  const embedding = at === 4;
  const items: FanItem[] = BOXMSG.map((t, i) => ({ t, on: i === 2, line: embedding || i <= 2 ? 2 : 0, label: embedding ? undefined : i > 2 ? "no line" : " " }));
  return (
    <div className={WIDE}>
      <Title className="!mb-[0.6em] text-center">{embedding ? "The embedding model in our tests" : "A whole prompt, in a model that writes"}</Title>
      <Fan key={at} to={2} target={<Tok t="is" on />} tall="4em" items={items} />
    </div>
  );
}

/** A box of the diagram of one layer. */
export const Part = ({ children, on, className, ms }: { children: ReactNode; on?: boolean; className?: string; ms?: number }) => (
  <p className={cn("rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.9em] py-[0.45em] text-center font-semibold", on && "border-foreground bg-accent", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>
);
/** The layers, from the first at the bottom to the last on top. */
export const Stack = ({ title }: { title?: string }) => (
  <div className="mx-auto flex w-full max-w-[18em] items-stretch gap-[0.7em]">
    {/* One line past all layers, from the first to the last. */}
    <span aria-hidden="true" className="sc-fade flex w-[1.2em] flex-col items-center self-stretch text-foreground" style={wait(500)}><ArrowUpIcon className="-mb-[0.45em] size-[1.2em] shrink-0" /><i className="w-[0.125rem] flex-1 bg-current" /></span>
    <div className="flex flex-1 flex-col gap-[0.35em]">
      {title ? <Title className="!mb-[0.2em] text-center">{title}</Title> : null}
      {["last layer", "⋮", "layer 2", "layer 1"].map((name, i) => <Part key={name} ms={(3 - i) * 130} className={name === "⋮" ? "border-0 !py-0" : "!py-[0.3em]"}>{name}</Part>)}
    </div>
  </div>
);
export const Down = ({ ms = 0 }: { ms?: number }) => <ArrowDownIcon aria-hidden="true" className={cn(ARROW, "sc-fade mx-auto")} style={wait(ms)} />;
const Row4 = ({ children }: { children: (t: string, i: number) => ReactNode }) => <div className="grid grid-cols-4 gap-[0.4em]">{BOXMSG.map((t, i) => <div key={t} className="flex flex-col items-center gap-[0.25em]">{children(t, i)}</div>)}</div>;
const Numbers = ({ list, on }: { list: (string | number)[]; on?: boolean }) => <span className={cn(BOXED, "font-semibold whitespace-nowrap tabular-nums", on && "border-foreground bg-accent")}>[{list.join(", ")}]</span>;
const SHADE = ["bg-foreground/10", "bg-foreground/30", "bg-foreground/55", "bg-foreground/80"];
/** Each table of a model has its own numbers, so each gets its own `seed`. */
export const Table = ({ seed = 1 }: { seed?: number }) => <span aria-label="a table of numbers" role="img" className="grid grid-cols-3 gap-[0.15em] rounded-md border bg-card p-[0.35em]">{Array.from({ length: 9 }, (_, i) => <i key={i} className={cn("block size-[0.8em] rounded-[0.1em]", SHADE[(i * (seed + 1) * 3 + seed * 5 + (i >> (seed % 3))) % 4])} />)}</span>;

export function InLayer({ at }: { at: number }) {
  if (at <= 1) {
    return (
      <div className={cn(WIDE, "flex max-w-[18em] flex-col items-center gap-[0.6em]")}>
        <Named name="“light” after attention"><Vec of={BOX.new} /></Named>
        <Down />
        {at ? <><Part ms={200} className="w-full">Neural network<span className="t-small block font-normal">multiplications and additions</span></Part><Down ms={400} /></> : null}
        <span className="sc-fade flex" style={wait(at ? 550 : 200)}><Named name="something new"><Vec /></Named></span>
      </div>
    );
  }
  if (at === 2) {
    return (
      <div className={cn(WIDE, "flex flex-col items-center gap-[1.2em]")}>
        <div className="flex items-center justify-center gap-[0.6em]">
          <Named name="a table"><Table seed={1} /></Named>
          <ArrowRightIcon aria-hidden="true" className={ARROW} />
          <Part ms={200}>the rule</Part>
          <ArrowRightIcon aria-hidden="true" className={ARROW} />
          <Named name="a table"><Table seed={2} /></Named>
        </div>
        <p className="sc-in flex flex-wrap items-center justify-center gap-[0.5em]" style={wait(500)}>
          <span className="t-small text-muted-foreground">Say</span><Numbers list={[2, "−1", 3]} /><ArrowRightIcon aria-hidden="true" className={ARROW} /><Numbers list={[2, 0, 3]} on />
        </p>
      </div>
    );
  }
  if (at === 3) {
    return (
      <div className={cn(WIDE, "flex flex-col gap-[0.45em]")}>
        <Row4>{(t, i) => <><Tok t={t} /><Vec of={FFN_IN[i]} small /><Down /></>}</Row4>
        <Part ms={150}>the same feed-forward network</Part>
        <Row4>{(_, i) => (
          <>
            <Down ms={300} />
            <span className="sc-in flex flex-col items-center gap-[0.25em]" style={wait(400 + i * 100)}><Vec of={FFN_OUT[i]} small /><b>+</b><Vec of={FFN_IN[i]} small /><b>=</b><Vec of={FFN_NEW[i]} small on /></span>
          </>
        )}</Row4>
        <p className="t-small text-center text-muted-foreground">result of the network + the vector that went in = the new vector</p>
      </div>
    );
  }
  if (at === 4) {
    return (
      <div className={cn(WIDE, "max-w-[18em]")}>
        <Frame name="One layer" className="text-center [&>p]:justify-center">
          <div className="flex flex-col gap-[0.6em]">
            <Part ms={0}>attention<span className="t-small block font-normal">collects</span></Part>
            <Down ms={200} />
            <Part ms={300}>feed-forward network<span className="t-small block font-normal">makes something new</span></Part>
          </div>
        </Frame>
      </div>
    );
  }
  return <Stack title="Many layers" />;
}

const NEXT = [["be", 2, 66.5], ["arrive", 1, 24.5], ["ship", 0, 9]] as const;
export const Logits = ({ probs }: { probs?: boolean }) => (
  <div className="w-full">
    {probs ? null : <Title className="!mb-[0.3em]">Say these are next tokens</Title>}
    <Bars label="4em" room={probs ? "3.4em" : "5.5em"} thick="1.2em" gap="0.35em" step={90} rows={NEXT.map(([w, logit, p], i) => ({ label: w, value: probs ? p / 100 : logit / 3, text: probs ? `${p}%` : `logit ${logit}`, tone: probs && !i ? "ink" : "quiet", strong: probs && !i }))} />
  </div>
);

export function InModel({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn(WIDE, "max-w-[22em]")}>
        <Frame name="Parameters: all learned numbers" className="text-center [&>p]:justify-center">
          <div className="flex flex-col items-center gap-[0.35em]">
            {["last layer", "⋮", "layer 1"].map((name, i) => name === "⋮" ? <span key={name} className="text-muted-foreground">⋮</span> : <p key={name} className="sc-fade flex w-full items-center justify-between gap-[0.6em] rounded-lg border bg-card px-[0.7em] py-[0.25em]" style={wait(i * 150)}><b>{name}</b><Table seed={i + 1} /></p>)}
            <p className="sc-fade flex w-full items-center justify-between gap-[0.6em] rounded-lg border bg-card px-[0.7em] py-[0.25em]" style={wait(450)}><b>the first table</b><Table seed={4} /></p>
          </div>
        </Frame>
      </div>
    );
  }
  if (at === 1) {
    return (
      <div className={cn(WIDE, "grid grid-cols-2 gap-[1em] text-center")}>
        <div className="col-span-1 flex flex-col items-center gap-[0.6em]"><b>Parameters</b><span className="t-small text-muted-foreground">after training</span><Table /><span className="t-small">the same for every message</span></div>
        <div className="flex flex-col items-center gap-[0.6em]">
          <b>Attention weights</b>
          {[BOX_WEIGHTS, ROOM_WEIGHTS].map((weights, n) => (
            <Named key={n} name={`“The ${n ? "room" : "box"} is light”`}>
              <span className="block w-[8em]"><svg aria-hidden="true" viewBox="0 0 80 30" className="w-full">{weights.map((w, i) => <line key={i} x1={10 + i * 20} y1={2} x2={70} y2={28} strokeWidth={thick(w) / 2} className="sc-fade stroke-foreground" style={wait(n * 200 + i * 80)} />)}</svg></span>
            </Named>
          ))}
          <span className="t-small">new for each text</span>
        </div>
      </div>
    );
  }
  if (at === 2) return <Stack title="Transformer" />;
  return (
    <div className={cn(WIDE, "flex max-w-[24em] flex-col gap-[0.5em]")}>
      {at === 3 ? (
        <>
          <div className="flex items-end justify-center gap-[0.8em]">
            {["Your", "lamp", "will"].map((t, i) => <span key={t} className="flex flex-col items-center gap-[0.3em]"><Vec of={[[1, 0, 2, 0], [0, 2, 1, 3], [3, 1, 0, 2]][i]} on={i === 2} className={i < 2 ? "opacity-40" : undefined} /><Tok t={t} quiet={i < 2} on={i === 2} /></span>)}
          </div>
          <Note className="text-center">after the last layer, only the last vector goes on</Note>
          <Down />
          <Logits />
        </>
      ) : (
        <>
          <Logits />
          <Down />
          <Part ms={200} className="mx-auto">softmax</Part>
          <Down ms={300} />
          <div {...now(true)}><Logits probs /></div>
          <p className="sc-in flex items-center justify-center gap-[0.5em] font-semibold" style={wait(700)}>picked:<Tok t="be" on /></p>
        </>
      )}
    </div>
  );
}

const IDS = [["Your", 7525], ["lamp", 27056], ["will", 668]] as const;
const ROWS = [[1, 0, 2, 0], [0, 2, 1, 3], [3, 1, 0, 2]];
/** One message through the model: its rows, its layers, and what comes out at the end. */
export function InWhole({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn(WIDE, "flex max-w-[22em] flex-col gap-[0.6em]")}>
        {IDS.map(([t, id], i) => (
          <p key={t} className="sc-in grid grid-cols-[4em_1.2em_1fr_1.2em_auto] items-center gap-[0.5em]" style={wait(i * 250)}>
            <Tok t={t} /><ArrowRightIcon aria-hidden="true" className={ARROW} /><span className="font-semibold tabular-nums">row {id}</span><ArrowRightIcon aria-hidden="true" className={ARROW} /><Vec of={ROWS[i]} />
          </p>
        ))}
        <p className="t-small mt-[0.3em] text-center text-muted-foreground">token → the row with its ID → vector</p>
      </div>
    );
  }
  const vectors = <div className="flex justify-center gap-[0.8em]">{IDS.map(([t], i) => <Named key={t} name={t}><Vec of={ROWS[i]} /></Named>)}</div>;
  if (at === 1) {
    return (
      <div className={cn(WIDE, "flex max-w-[20em] flex-col gap-[0.5em]")}>
        <Stack title="Each layer: attention, then feed-forward" />
        {vectors}
        <p className="t-small text-center text-muted-foreground">one forward pass: once through all layers</p>
      </div>
    );
  }
  return (
    <div className={cn(WIDE, "flex max-w-[24em] flex-col gap-[0.5em]")}>
      <Named name="the last vector, of “will”"><Vec of={ROWS[2]} on /></Named>
      <Down />
      <Logits />
      <Down ms={300} />
      <p className="t-small text-center text-muted-foreground">softmax</p>
      <div {...now(true)}><Logits probs /></div>
    </div>
  );
}
