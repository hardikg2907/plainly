import { CircleHelpIcon, ScanTextIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ACROSS, BLOCK, DOWN, LINES, MIXED, MIXED_ANSWER, NAMES, PAIRS, PAPER, PRICE_LIST, QUESTION, READ, RIGHT, ROW, SHEET, WRONG } from "./docs.data";
import { Ask, Mark, Note, now, Paper, range, Reply, Say, wait } from "./shapes";

const WIDE = "min-[900px]:text-[1.2em]";
const Down = ({ ms = 0, className = "h-[1.4em]" }: { ms?: number; className?: string }) => <div aria-hidden="true" className={cn("sc-fade mx-auto w-[1.5px] bg-muted-foreground", className)} style={wait(ms)} />;
const Stroke = ({ className }: { className?: string }) => <span aria-hidden="true" className={cn("block h-[0.1875rem] rounded-full bg-track", className)} />;

/** A file seen from far away, under its name. */
const File = ({ name, ask, ms, children, className }: { name: string; ask: boolean; ms: number; children: ReactNode; className?: string }) => (
  <li className="sc-in flex flex-col items-center gap-[0.5em] text-center" style={wait(ms)}>
    <div className="relative w-full">
      <div aria-hidden="true" className={cn("flex h-[8em] flex-col justify-center gap-[0.55em] rounded-lg border bg-card px-[0.6em]", className)}>{children}</div>
      {ask ? <CircleHelpIcon aria-label="Is the text right?" className="sc-stamp absolute -top-[0.7em] -right-[0.5em] size-[2em] rounded-full bg-panel" style={wait(ms + 300)} /> : null}
    </div>
    <span className="t-small font-semibold">{name}</span>
  </li>
);

export function Folder({ at }: { at: number }) {
  const ask = at === 1;
  return (
    <ul className={cn("mx-auto grid max-w-[30em] grid-cols-2 gap-x-[1.4em] gap-y-[1.2em]", WIDE)}>
      <File name="Help page" ask={false} ms={0}>{range(5).map((i) => <Stroke key={i} className={i % 2 ? "w-3/4" : undefined} />)}</File>
      <File name="Guide, a PDF" ask={ask} ms={150}>
        <span className="grid grid-cols-2 gap-x-[0.7em] gap-y-[0.55em]">{range(10).map((i) => <Stroke key={i} />)}</span>
      </File>
      <File name="Price list, a table" ask={ask} ms={300} className="gap-[0.4em]">
        {range(5).map((i) => <span key={i} className="grid grid-cols-4 gap-[0.3em] border-b pb-[0.35em]">{range(4).map((k) => <Stroke key={k} />)}</span>)}
      </File>
      <File name="Scan of a sheet" ask={ask} ms={450} className="rotate-[2deg] bg-muted">
        {range(5).map((i) => <span key={i} className="flex gap-[0.25em]">{range(i % 2 ? 9 : 12).map((k) => <i key={k} className="size-[0.3em] rounded-full bg-muted-foreground" />)}</span>)}
      </File>
    </ul>
  );
}

/** Where the middle of each box is, in percent of the page. */
const AT = [[25, 22], [75, 22], [25, 78], [75, 78]] as const;
const column = (i: number) => (i % 2 ? "border-dashed" : "border-solid");

function Page({ order }: { order?: number[] }) {
  return (
    <div className="relative">
      {order ? (
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
          {order.slice(1).map((to, i) => <line key={`${order[i]}-${to}`} x1={AT[order[i]!]![0]} y1={AT[order[i]!]![1]} x2={AT[to]![0]} y2={AT[to]![1]} vectorEffect="non-scaling-stroke" strokeWidth={2.5} className="sc-fade stroke-primary-ink" style={wait(400 + i * 450)} />)}
        </svg>
      ) : null}
      <ul className="relative grid grid-cols-2 gap-x-[2.2em] gap-y-[2.6em]">
        {LINES.map((l, i) => (
          <li key={l.text} className={cn("relative rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.5em] text-center", column(i))}>
            {order ? <b className="sc-in absolute -top-[0.8em] -left-[0.6em] grid size-[1.6em] place-items-center rounded-full bg-foreground text-[0.9em] text-background" style={wait(150 + order.indexOf(i) * 450)}>{order.indexOf(i) + 1}</b> : null}
            <span className="block font-semibold">{l.text}</span>
            <span className="t-small block font-mono text-muted-foreground">x {l.x} · y {l.y}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What a program writes when it takes the lines in this order. The dashed frames are the right column. */
const Text = ({ order, ms }: { order: number[]; ms: number }) => (
  <div className="mt-[1.3em]">
    <p className="sc-fade t-small mb-[0.4em] text-muted-foreground" style={wait(ms)}>The text that comes out</p>
    <p className="flex flex-wrap gap-[0.4em]">
      {order.map((i, k) => <span key={i} className={cn("sc-in rounded border-[1.5px] border-muted-foreground px-[0.45em] py-[0.1em]", column(i))} style={wait(ms + k * 120)}>{LINES[i]!.text}</span>)}
    </p>
  </div>
);

export function Signs({ at }: { at: number }) {
  if (at === 3) {
    return (
      <div className={cn("mx-auto max-w-[30em]", WIDE)}>
        <p className="t-small mb-[0.5em] text-muted-foreground">Two lines of our guide, as they came out</p>
        <ul className="flex flex-col gap-[0.5em]">
          {MIXED.map(([left, right], i) => (
            <li key={left} className="sc-in grid grid-cols-2 gap-[0.4em]" style={wait(i * 200)}>
              <span className="rounded border-[1.5px] border-muted-foreground bg-card px-[0.5em] py-[0.25em]">{left}</span>
              <span className="rounded border-[1.5px] border-dashed border-muted-foreground bg-card px-[0.5em] py-[0.25em]">{right}</span>
            </li>
          ))}
        </ul>
        <Down ms={500} />
        <div className="sc-in" style={wait(700)}>
          <Reply tone="bad" className="mx-auto">“{MIXED_ANSWER}”</Reply>
          <p className="mt-[0.5em] text-center"><Say tone="bad">No such rule</Say></p>
        </div>
      </div>
    );
  }
  const order = at === 0 ? undefined : at === 2 ? ACROSS : DOWN;
  return (
    <div className={cn("mx-auto max-w-[28em] pt-[0.6em]", WIDE)}>
      <Page key={at === 0 ? "bare" : at} order={order} />
      {at === 2 ? <Text key="across" order={ACROSS} ms={1500} /> : at === 4 ? <Text key="down" order={DOWN} ms={1500} /> : null}
      <Note className="mt-[1em]">A made-up page.</Note>
    </div>
  );
}

const bare = (row: string[]) => row.join(" | ");
const PRICE = 2, MONTHS = 5;

export function Tablerow({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn("mx-auto max-w-[30em]", WIDE)}>
        <p className="flex flex-wrap gap-[0.35em] border-b-[1.5px] border-muted-foreground pb-[0.6em]">
          {NAMES.map((n, i) => <b key={n} className="sc-in rounded border bg-card px-[0.5em] py-[0.15em] font-semibold" style={wait(i * 80)}>{n}</b>)}
        </p>
        <ul className="t-small mt-[0.6em] flex flex-col gap-[0.35em] font-mono">
          {BLOCK.map((r, i) => <li key={r.join()} className="sc-fade border-b pb-[0.35em]" style={wait(500 + i * 90)}>{bare(r)}</li>)}
        </ul>
        <Note className="mt-[0.8em]" ms={900}>{PRICE_LIST} rows in all. The shop and the prices are made up.</Note>
      </div>
    );
  }
  if (at === 2) {
    return (
      <div className={cn("mx-auto max-w-[30em]", WIDE)}>
        <Ask>{QUESTION}</Ask>
        <Down ms={200} />
        <p className="sc-fade t-small mb-[0.4em] text-muted-foreground" style={wait(350)}>Found first: these rows of the price list</p>
        <ul className="flex flex-col gap-[0.3em] font-mono">
          {BLOCK.map((r, i) => {
            const hit = r[1] === ROW[1];
            return <li key={r.join()} className={cn("sc-in t-small rounded border bg-card px-[0.6em] py-[0.25em] max-[599px]:px-[0.3em] max-[599px]:tracking-tight", hit && "border-[1.5px] border-foreground")} style={wait(450 + i * 110)}>{hit ? <><Mark>{r[0]}</Mark> | <Mark>{r[1]}</Mark> | {r.slice(2).join(" | ")}</> : bare(r)}</li>;
          })}
        </ul>
      </div>
    );
  }
  const named = at === 4;
  return (
    <div className={cn("mx-auto max-w-[30em]", WIDE)}>
      <ul className={named ? "flex flex-col gap-[0.35em]" : "flex flex-wrap items-start justify-center gap-[0.35em] max-[599px]:gap-[0.25em] max-[599px]:text-[0.9em]"}>
        {ROW.map((v, i) => {
          const mark = at === 3 && i === PRICE;
          return (
            <li key={i} className={named ? "flex items-center gap-[0.6em]" : "flex flex-col items-center"}>
              {named ? <span className={cn("sc-drop w-[11em] shrink-0 text-right", (i === PRICE || i === MONTHS) && "font-semibold")} style={wait(350 + i * 90)}>{NAMES[i]}:</span> : null}
              <span data-flip={`value-${i}`} className={cn("rounded-md border bg-card px-[0.55em] py-[0.2em] font-mono whitespace-nowrap max-[599px]:px-[0.4em]", mark && "border-[1.5px] border-bad font-semibold", named && i === MONTHS && "border-[1.5px] border-good font-semibold")}>{v}</span>
              {mark ? <span className="sc-in t-small mt-[0.2em] font-semibold" style={wait(700)}>the price</span> : null}
            </li>
          );
        })}
      </ul>
      {at === 3 ? (
        <div key="wrong" className="sc-in mt-[1.4em]" style={wait(300)}>
          <Reply tone="bad" className="mx-auto">“{WRONG.replace(/13 days\./, "")}<Mark>{ROW[PRICE]} days</Mark>.”</Reply>
          <p className="mt-[0.5em] text-center"><Say tone="bad">Wrong: {ROW[PRICE]} is the price</Say></p>
        </div>
      ) : named ? (
        <div key="right" className="sc-in mt-[1.1em]" style={wait(1100)}>
          <Reply tone="ok" className="mx-auto">“{RIGHT}”</Reply>
          <p className="mt-[0.5em] text-center"><Say tone="ok">Right</Say></p>
        </div>
      ) : null}
    </div>
  );
}

/** A digit 8 as the dots of a scan, darker and lighter. */
const DOTS = ["02330", "30003", "30013", "02320", "30003", "31003", "02330"];
const SHADE = ["bg-transparent", "bg-muted-foreground/35", "bg-muted-foreground/70", "bg-foreground"];
const Dotted = () => (
  <span role="img" aria-label="One character, made of dark and light dots" className="grid w-fit grid-cols-5 gap-[0.2em]">
    {DOTS.flatMap((row, y) => [...row].map((d, x) => <i key={`${x}-${y}`} className={cn("sc-fade size-[1.05em] rounded-full border border-border", SHADE[+d])} style={wait(500 + (x + y) * 50)} />))}
  </span>
);
const Sheet = () => (
  <div className="sc-in rotate-[-2deg] rounded-md border bg-muted px-[0.9em] py-[0.7em] font-mono">
    <p className="t-small font-semibold">Deskly stock sheet</p>
    <ul className="t-small mt-[0.3em]">{SHEET.map((c) => <li key={c}>{c}</li>)}</ul>
  </div>
);
const Reader = () => <p className="sc-in mx-auto flex w-fit items-center gap-[0.5em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[1em] py-[0.55em] font-semibold" style={wait(300)}><ScanTextIcon aria-hidden="true" strokeWidth={1.8} className="size-[1.3em]" />OCR</p>;

const WRONG_AT = [...PAPER].flatMap((c, i) => (c === READ[i] ? [] : [i]));
/** The code on the paper above the code that was read, character under character. With `one`, they are compared one after another. */
function Compare({ one }: { one?: boolean }) {
  const row = (label: string, code: string, ms: number) => (
    <div>
      <p className="t-small mb-[0.3em] text-muted-foreground">{label}</p>
      <p aria-label={code} className="grid gap-[0.2em] font-mono text-[1.35em] max-[899px]:text-[1.15em]" style={{ gridTemplateColumns: `repeat(${code.length}, minmax(0, 1fr))` }}>
        {[...code].map((c, i) => <span key={i} aria-hidden="true" className={cn("sc-in grid h-[1.9em] place-items-center rounded border bg-card", WRONG_AT.includes(i) && "border-[1.5px] border-bad font-semibold")} style={wait(ms + i * (one ? 160 : 40))}>{c}</span>)}
      </p>
    </div>
  );
  return (
    <div className="flex flex-col gap-[0.8em]">
      {row("On the paper", PAPER, 0)}
      {row("Read by OCR", READ, one ? 80 : 500)}
      <p aria-hidden="true" className="grid gap-[0.2em] text-[1.35em] max-[899px]:text-[1.15em]" style={{ gridTemplateColumns: `repeat(${PAPER.length}, minmax(0, 1fr))` }}>
        {[...PAPER].map((_, i) => <span key={i} className="grid h-[1.2em] place-items-center">{WRONG_AT.includes(i) ? <XIcon strokeWidth={3} className="sc-stamp size-[1.1em] text-bad" style={wait(one ? 200 + i * 160 : 1100)} /> : null}</span>)}
      </p>
      <p className="-mt-[0.5em] text-center"><Say tone="bad" ms={one ? 1700 : 1200}>{WRONG_AT.length} wrong characters</Say></p>
    </div>
  );
}

export function Scanned({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn("mx-auto grid max-w-[30em] grid-cols-[auto_auto] items-center justify-center gap-[2em]", WIDE)}>
        <Sheet />
        <div className="sc-in rounded-lg border-[1.5px] border-muted-foreground bg-card p-[0.8em]" style={wait(300)}>
          <Dotted />
        </div>
      </div>
    );
  }
  if (at === 1) {
    return (
      <div className={cn("mx-auto flex max-w-[24em] flex-col items-center", WIDE)}>
        <Dotted />
        <Down ms={200} />
        <Reader />
        <Down ms={500} />
        <p className="sc-stamp rounded-lg border bg-card px-[1em] py-[0.2em] font-mono text-[2em] font-semibold" style={wait(800)}>8</p>
      </div>
    );
  }
  if (at === 2) {
    return (
      <ul className={cn("mx-auto flex max-w-[22em] flex-col gap-[0.9em]", WIDE)}>
        {PAIRS.map(([a, an, b, bn], i) => (
          <li key={a} className="sc-in grid grid-cols-2 gap-[0.9em]" style={wait(i * 300)}>
            {[[a, an], [b, bn]].map(([sign, name]) => (
              <p key={name} className="flex flex-col items-center rounded-lg border bg-card py-[0.3em]">
                <b className="text-[3em] leading-tight font-medium">{sign}</b><span className="t-small text-muted-foreground">{name}</span>
              </p>
            ))}
          </li>
        ))}
      </ul>
    );
  }
  return <div className={cn("mx-auto max-w-[26em]", WIDE)}><Compare /><Note className="mt-[0.8em] text-center">Read with the OCR of macOS.</Note></div>;
}

const Done = ({ children, ms }: { children: ReactNode; ms: number }) => (
  <li className="sc-in rounded-lg border bg-card px-[0.8em] py-[0.55em]" style={wait(ms)}>
    <p className="font-mono">{children}</p>
    <p className="t-small mt-[0.3em] border-t pt-[0.25em] text-muted-foreground">Done, no error</p>
  </li>
);

export function Look({ at }: { at: number }) {
  if (at === 0) {
    return (
      <ul className={cn("mx-auto flex max-w-[30em] flex-col gap-[0.8em]", WIDE)}>
        <Done ms={0}>{ACROSS.map((i) => LINES[i]!.text).join(" ")}</Done>
        <Done ms={250}>{bare(ROW)}</Done>
        <Done ms={500}>{READ}</Done>
      </ul>
    );
  }
  if (at === 1) {
    return (
      <div className={cn("mx-auto grid max-w-[34em] grid-cols-[2fr_3fr] items-center gap-[1em]", WIDE)}>
        <Paper title="The file" className="sc-in">
          <span aria-hidden="true" className="mt-[0.4em] grid grid-cols-2 gap-x-[0.7em] gap-y-[0.55em]">{range(12).map((i) => <Stroke key={i} />)}</span>
        </Paper>
        <div {...now(true)} className="sc-in rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.8em] py-[0.7em]" style={wait(300)}>
          <p className="font-semibold">Its text</p>
          <ol className="t-small mt-[0.3em] font-mono">{ACROSS.map((i, k) => <li key={i} className="sc-fade" style={wait(500 + k * 150)}>{LINES[i]!.text}</li>)}</ol>
        </div>
      </div>
    );
  }
  return <div className={cn("mx-auto max-w-[26em]", WIDE)}><Compare one /></div>;
}
