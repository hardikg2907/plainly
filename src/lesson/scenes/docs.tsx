import { ArrowDownIcon, ArrowRightIcon, CircleHelpIcon, ScanTextIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ACROSS, BLOCK, DOWN, GUIDE_QUESTION, LINES, MIXED, MIXED_ANSWER, NAMES, PAIRS, PAPER, PRICE_LIST, QUESTION, READ, RIGHT, ROW, SHEET, WRONG } from "./docs.data";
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

const Dots = ({ rows, wide }: { rows: number; wide: number }) => <>{range(rows).map((i) => <span key={i} className="flex gap-[0.25em]">{range(i % 2 ? wide - 3 : wide).map((k) => <i key={k} className="size-[0.3em] rounded-full bg-muted-foreground" />)}</span>)}</>;

/** What must still be true of the text after a file was read. */
const Kept = ({ name, ms, children }: { name: string; ms: number; children: ReactNode }) => (
  <li className="sc-in flex flex-col gap-[0.5em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.7em]" style={wait(ms)}>
    <div aria-hidden="true" className="flex h-[6.2em] flex-col justify-center gap-[0.5em]">{children}</div>
    <span className="t-small text-center font-semibold">{name}</span>
  </li>
);

export function Folder({ at }: { at: number }) {
  const ask = at === 2;
  if (at === 1) return (
    <div className={cn("mx-auto max-w-[30em]", WIDE)}>
      <ul className="grid grid-cols-3 gap-x-[1em]">
        <File name="Guide" ask={false} ms={0} className="h-[6em]"><span className="grid grid-cols-2 gap-x-[0.7em] gap-y-[0.55em]">{range(8).map((i) => <Stroke key={i} />)}</span></File>
        <File name="Price list" ask={false} ms={0} className="h-[6em] gap-[0.4em]">{range(4).map((i) => <span key={i} className="grid grid-cols-4 gap-[0.3em] border-b pb-[0.35em]">{range(4).map((k) => <Stroke key={k} />)}</span>)}</File>
        <File name="Scan" ask={false} ms={0} className="h-[6em] bg-muted"><Dots rows={4} wide={9} /></File>
      </ul>
      <Down ms={300} />
      <p className="sc-in mx-auto flex w-fit items-center gap-[0.5em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[1em] py-[0.55em] font-semibold" style={wait(400)}><ScanTextIcon aria-hidden="true" strokeWidth={1.8} className="size-[1.3em]" />Document parsing</p>
      <Down ms={700} />
      <ul className="grid grid-cols-3 gap-x-[1em]">
        <Kept name="Right order" ms={800}>{range(4).map((i) => <span key={i} className="flex items-center gap-[0.5em] font-mono text-[0.85em] leading-none">{i + 1}<Stroke className={i % 2 ? "w-3/5" : "w-4/5"} /></span>)}</Kept>
        <Kept name="Still a table" ms={1050}><span className="grid grid-cols-3 gap-[0.3em]">{range(9).map((i) => <span key={i} className={cn("h-[1.5em] rounded-[0.1875rem] border", i < 3 && "bg-track")} />)}</span></Kept>
        <Kept name="Characters" ms={1300}><span className="text-center font-mono text-[1.3em] font-semibold">E-018</span></Kept>
      </ul>
    </div>
  );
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
        <Dots rows={5} wide={12} />
      </File>
    </ul>
  );
}

/** Where the middle of each box is, in percent of the grid of boxes. */
const AT = [[25, 22], [75, 22], [25, 78], [75, 78]] as const;
/** When each line of a way starts to draw. Going across takes two thoughts, so its first line stands alone. */
const DRAWS = { across: [200, 200, 750], down: [200, 750, 1300] };

/** One stored number of a text. The words of this moment are about the lit ones. */
const Coordinate = ({ name, value, lit }: { name: string; value: number; lit: boolean }) => (
  <span className={cn("rounded-[0.25rem] px-[0.35em] py-[0.05em] font-mono transition-colors duration-500", lit ? "bg-foreground font-semibold text-background" : "text-muted-foreground")}>{name} {value}</span>
);

/** One page that stays while the lesson goes on, so each thought changes only what it is about. */
function Guide({ at }: { at: number }) {
  const stored = at >= 1, down = at >= 9;
  const order = down ? DOWN : ACROSS, steps = down ? 4 : at === 3 ? 2 : at === 4 ? 4 : 0, draws = down ? DRAWS.down : DRAWS.across;
  const lit = (axis: "x" | "y", line: (typeof LINES)[number]) => (at === 2 ? line === LINES[2] : axis === "y" ? (at === 3 && line.y === 10) || (at === 4 && line.y === 24) : at === 6);
  const sentences = at === 4 ? [ACROSS] : at === 10 ? [DOWN.slice(0, 2), DOWN.slice(2)] : [];
  return (
    <div className={cn("sc-in mx-auto max-w-[29em]", WIDE)}>
      <div className="grid grid-cols-[1.4em_minmax(0,1fr)] grid-rows-[1.6em_auto]">
        <p aria-hidden="true" className={cn("t-small col-start-2 flex items-center gap-[0.4em] font-mono transition-opacity duration-500", at >= 2 ? undefined : "opacity-0")}>x<ArrowRightIcon className="size-[1.2em]" strokeWidth={1.8} /></p>
        <p aria-hidden="true" className={cn("t-small flex flex-col items-start gap-[0.2em] font-mono transition-opacity duration-500", at >= 2 ? undefined : "opacity-0")}><span className="pl-[0.2em]">y</span><ArrowDownIcon className="size-[1.2em]" strokeWidth={1.8} /></p>
        <div className="relative rounded-lg border bg-card px-[1em] pt-[1.3em] pb-[1em]">
          <div className="relative">
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
              {order.slice(1, steps).map((to, i) => <line key={`${down}-${to}`} x1={AT[order[i]!]![0]} y1={AT[order[i]!]![1]} x2={AT[to]![0]} y2={AT[to]![1]} vectorEffect="non-scaling-stroke" strokeWidth={2.5} className="sc-fade stroke-primary-ink" style={wait(draws[i]!)} />)}
            </svg>
            {at === 8 ? <div aria-hidden="true" className="sc-fade absolute -top-[1.3em] -bottom-[1em] left-1/2 w-[1.6em] -translate-x-1/2 bg-primary-ink/35" /> : null}
            {at >= 7 ? (
              <div className="sc-fade absolute -top-[1.3em] -bottom-[1em] left-1/2 border-l-2 border-dashed border-foreground" style={wait(100)}>
                <span className="t-small absolute bottom-full left-0 mb-[0.1em] -translate-x-1/2 rounded-[0.25rem] bg-foreground px-[0.35em] font-mono font-semibold whitespace-nowrap text-background">x 200</span>
              </div>
            ) : null}
            <ul className="relative grid grid-cols-2 gap-x-[1.6em] gap-y-[2.4em] max-[899px]:gap-y-[1.8em]">
              {LINES.map((l, i) => {
                const turn = order.indexOf(i);
                return (
                  <li key={l.text} className={cn("relative rounded-lg border-[1.5px] bg-card px-[0.6em] py-[0.5em] transition-colors duration-500", stored ? "border-muted-foreground" : "border-transparent")}>
                    {turn < steps ? <b key={String(down)} className="sc-in absolute -top-[0.8em] -left-[0.6em] grid size-[1.6em] place-items-center rounded-full bg-primary-ink text-[0.9em] text-background" style={wait(turn ? draws[turn - 1]! + 300 : 0)}>{turn + 1}</b> : null}
                    <span className="block font-semibold">{l.text}</span>
                    <span className={cn("t-small mt-[0.15em] -ml-[0.35em] flex gap-[0.1em] whitespace-nowrap transition-opacity duration-500", stored ? undefined : "opacity-0")}><Coordinate name="x" value={l.x} lit={lit("x", l)} /><Coordinate name="y" value={l.y} lit={lit("y", l)} /></span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
      {/* Its room is there from the start, so the page stands still. */}
      <div className="mt-[1em] min-h-[5.6em] pl-[1.4em] max-[899px]:mt-[0.6em] max-[899px]:min-h-[5.2em]" {...now(sentences.length > 0)}>
        {at === 8 ? <p className="sc-in text-center font-semibold" style={wait(400)}>Empty from top to bottom</p> : null}
        {sentences.length ? (
          <div key={at} className="sc-in" style={wait(at === 4 ? 1500 : 200)}>
            <p className="t-small mb-[0.3em] text-muted-foreground">The text that comes out</p>
            <div className="rounded-lg border-[1.5px] border-muted-foreground px-[0.8em] py-[0.5em] font-medium">{sentences.map((s) => <p key={s.join()}>{s.map((i) => LINES[i]!.text).join(" ")}</p>)}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Signs({ at }: { at: number }) {
  if (at !== 5) return <Guide at={at} />;
  return (
    <div className={cn("mx-auto max-w-[30em]", WIDE)}>
      <p className="t-small mb-[0.5em] text-muted-foreground">Our real guide, with the right column marked</p>
      <ul className="flex flex-col gap-[0.5em]">
        {MIXED.map(([left, right], i) => <li key={left} className="sc-in rounded border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.35em]" style={wait(i * 200)}>{left} <Mark>{right}</Mark></li>)}
      </ul>
      <div className="sc-in mt-[1.2em] max-[599px]:mt-[0.7em]" style={wait(500)}><Ask>{GUIDE_QUESTION}</Ask></div>
      <div className="sc-in mt-[0.8em] max-[599px]:mt-[0.5em]" style={wait(900)}>
        <Reply tone="bad" className="ml-auto">“{MIXED_ANSWER.replace(/return within.*/, "")}<Mark>{/return within.*/.exec(MIXED_ANSWER)![0]}</Mark>”</Reply>
        <p className="mt-[0.5em] text-right"><Say tone="bad">Deskly has no such rule</Say></p>
      </div>
    </div>
  );
}

const bare = (row: string[]) => row.join(" | ");
const PRICE = 2, MONTHS = 5;

export function Tablerow({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn("mx-auto max-w-[30em]", WIDE)}>
        <table className="t-small w-full border-collapse text-left max-[599px]:text-[0.75rem]">
          <thead><tr className="border-b-[1.5px] border-muted-foreground bg-card align-bottom">{NAMES.map((n, i) => <th key={n} scope="col" className="sc-in p-[0.35em] leading-tight font-semibold max-[599px]:px-[0.12em]" style={wait(i * 80)}>{n}</th>)}</tr></thead>
          <tbody>{BLOCK.map((r, i) => <tr key={r.join()} className={cn("sc-fade border-b", i === 0 && "max-[599px]:hidden")} style={wait(500 + i * 90)}>{r.map((v, k) => <td key={k} className="p-[0.35em] py-[0.5em] max-[599px]:px-[0.12em] max-[599px]:py-[0.35em]">{v}</td>)}</tr>)}</tbody>
        </table>
        <Note className="mt-[0.8em]" ms={900}>{PRICE_LIST} rows in all.</Note>
      </div>
    );
  }
  if (at === 2) {
    return (
      <div className={cn("mx-auto max-w-[30em]", WIDE)}>
        <Ask>{QUESTION}</Ask>
        <Down ms={200} />
        <p className="sc-fade t-small mb-[0.4em] text-muted-foreground" style={wait(350)}>Found: these rows of the price list</p>
        <ul className="flex flex-col gap-[0.3em] font-mono">
          {BLOCK.map((r, i) => {
            const hit = r[1] === ROW[1];
            return <li key={r.join()} className={cn("sc-in t-small rounded border bg-card px-[0.6em] py-[0.25em] max-[599px]:px-[0.3em] max-[599px]:tracking-tight", hit && "border-[1.5px] border-foreground")} style={wait(450 + i * 110)}>{hit ? <><Mark>{r[0]}</Mark> | <Mark>{r[1]}</Mark> | {r.slice(2).join(" | ")}</> : bare(r)}</li>;
          })}
        </ul>
      </div>
    );
  }
  const named = at === 5;
  return (
    <div className={cn("mx-auto max-w-[30em]", WIDE)}>
      {at === 3 || named ? <div className={named ? "mb-[1.1em] max-[599px]:mb-[0.6em]" : "mb-[1.1em]"}><Ask>{QUESTION}</Ask></div> : null}
      <ul className={named ? "flex flex-col gap-[0.35em] max-[599px]:gap-[0.15em]" : "flex flex-wrap items-start justify-center gap-[0.35em] max-[599px]:gap-[0.25em] max-[599px]:text-[0.9em]"}>
        {ROW.map((v, i) => {
          const wrong = at === 3 && i === PRICE, right = at === 3 && i === MONTHS;
          return (
            <li key={i} className={named ? "flex items-center gap-[0.6em]" : "flex flex-col items-center"}>
              {named ? <span className={cn("sc-drop w-[11em] shrink-0 text-right", (i === PRICE || i === MONTHS) && "font-semibold")} style={wait(350 + i * 90)}>{NAMES[i]}:</span> : null}
              <span data-flip={`value-${i}`} className={cn("rounded-md border bg-card px-[0.55em] py-[0.2em] font-mono whitespace-nowrap max-[599px]:px-[0.4em]", wrong && "border-[1.5px] border-bad font-semibold", (right || (named && i === MONTHS)) && "border-[1.5px] border-good font-semibold")}>{v}</span>
              {wrong || right ? <span className="sc-in t-small mt-[0.2em] flex w-0 justify-center whitespace-nowrap font-semibold" style={wait(right ? 1100 : 700)}>{wrong ? "price" : "guarantee"}</span> : null}
              {at === 4 && i >= PRICE ? <span className="sc-in mt-[0.2em] text-[1.2em] font-semibold" style={wait((i - PRICE) * 150)}>?</span> : null}
            </li>
          );
        })}
      </ul>
      {at === 3 ? (
        <div key="wrong" className="sc-in mt-[1.4em]" style={wait(300)}>
          <Reply tone="bad" className="mx-auto">“{WRONG.slice(0, WRONG.indexOf(ROW[PRICE]!))}<Mark>{WRONG.slice(WRONG.indexOf(ROW[PRICE]!), -1)}</Mark>.”</Reply>
          <p className="mt-[0.5em] text-center"><Say tone="bad">Wrong</Say></p>
        </div>
      ) : named ? (
        <div key="right" className="sc-in mt-[1.1em] max-[599px]:mt-[0.6em]" style={wait(1100)}>
          <Reply tone="ok" className="mx-auto">“{RIGHT}”</Reply>
          <p className="mt-[0.5em] max-[599px]:mt-[0.1em] text-center"><Say tone="ok">Right</Say></p>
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
    <ul className="t-small mt-[0.3em]">{SHEET.map((c) => <li key={c}>{c === "E-018" ? <>E-01<span className="rounded-[0.1875rem] outline-2 outline-offset-1 outline-foreground">8</span></> : c}</li>)}</ul>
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
      <div className={cn("mx-auto grid max-w-[36em] grid-cols-[5fr_4fr] items-center gap-[1em] max-[599px]:grid-cols-1", WIDE)}>
        <Paper title="The file" className="sc-in">
          <span className="t-small mt-[0.4em] grid grid-cols-[auto_auto] justify-between gap-x-[0.8em] gap-y-[0.55em]">{LINES.map((l) => <span key={l.text}>{l.x > 200 ? <Mark>{l.text}</Mark> : l.text}</span>)}</span>
        </Paper>
        <div {...now(true)} className="sc-in rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.8em] py-[0.7em]" style={wait(300)}>
          <p className="font-semibold">Its text</p>
          <ol className="t-small mt-[0.3em] font-mono">{ACROSS.map((i, k) => <li key={i} className="sc-fade" style={wait(500 + k * 150)}>{LINES[i]!.x > 200 ? <Mark>{LINES[i]!.text}</Mark> : LINES[i]!.text}</li>)}</ol>
        </div>
      </div>
    );
  }
  return <div className={cn("mx-auto max-w-[26em]", WIDE)}><Compare one /></div>;
}
