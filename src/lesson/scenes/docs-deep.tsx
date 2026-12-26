import { ArrowRightIcon, FileTextIcon, type LucideIcon, LibraryIcon, MinusIcon, PlusIcon, RefreshCwIcon, SearchIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { AFTER, APART, BEFORE, BLOCK, CODE_LIST, CODES, EXAMPLES, FOUND, GONE, HEADER, LOW_MISREAD, MISREAD, N, NAMES, NO_RULE, PRINTS, QUESTION, RIGHT_CODES, RIGHT_SIGNS, ROW, ROWS, RULE, SHEET, SIGNS, TOOL, TOP } from "./docs-deep.data";
import { Ask, Bars, Formula, Frame, Mark, Note, now, Paper, range, Reply, Say, Ticks, wait } from "./shapes";

const WIDE = "min-[900px]:text-[1.2em]";
const count = (n: number) => n.toLocaleString("en-US");
const Down = ({ ms = 0 }: { ms?: number }) => <div aria-hidden="true" className="sc-fade mx-auto h-[1.3em] w-[1.5px] bg-muted-foreground" style={wait(ms)} />;
const Box = ({ icon: Icon, children, ms = 0 }: { icon: LucideIcon; children: ReactNode; ms?: number }) => (
  <p className="sc-in mx-auto flex w-fit items-center gap-[0.5em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[1em] py-[0.55em] font-semibold" style={wait(ms)}><Icon aria-hidden="true" strokeWidth={1.8} className="size-[1.3em]" />{children}</p>
);
const Stroke = ({ className }: { className?: string }) => <span aria-hidden="true" className={cn("block h-[0.1875rem] rounded-full bg-track", className)} />;

const PART = "rounded-md border-[1.5px] border-dashed border-muted-foreground px-[0.5em] py-[0.3em]";
const PLACES = [[50, 10, "Price list"], [50, 60, "Part"], [200, 60, "Price"], [50, 75, "Foot ring"], [200, 75, "13"]] as const;

const TOOLS = [["pdfplumber", "Each text with its x and y, and tables with drawn lines"], ["Tesseract", "The characters in a scan"], ["Docling", "Reading order, tables and scans in one tool"]] as const;

export function Silent({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn("mx-auto max-w-[24em] text-center", WIDE)}>
        <Box icon={FileTextIcon}>PDF</Box><Down ms={200} /><Box icon={LibraryIcon} ms={300}>Text extraction</Box><Down ms={500} />
        <p className="sc-in mx-auto w-fit rounded-lg border bg-card px-[1em] py-[0.45em] font-semibold" style={wait(600)}>Text</p><Down ms={800} /><Box icon={SearchIcon} ms={900}>Search</Box>
      </div>
    );
  }
  if (at === 1) {
    return (
      <div className={cn("mx-auto grid max-w-[34em] grid-cols-2 gap-[0.9em]", WIDE)}>
        <div className="sc-in flex flex-col">
          <p className="t-small mb-[0.4em] text-muted-foreground">What we see</p>
          <div className="flex flex-1 flex-col gap-[0.6em] rounded-lg border bg-card p-[0.6em]">
            <p className={PART}><span className="t-small block text-muted-foreground">Title</span><b>Price list</b></p>
            <p className={PART}><span className="t-small block text-muted-foreground">Table</span><span className="grid grid-cols-2"><b>Part</b><b>Price</b><span>Foot ring</span><span>13</span></span></p>
            <p className={PART}><span className="t-small block text-muted-foreground">Paragraph</span><span className="mt-[0.3em] flex flex-col gap-[0.4em]"><Stroke /><Stroke className="w-3/4" /></span></p>
          </div>
        </div>
        <div className="sc-in flex flex-col" style={wait(400)}>
          <p className="t-small mb-[0.4em] text-muted-foreground">What the file holds</p>
          <ul className="t-small flex flex-1 flex-col justify-center gap-[0.6em] rounded-lg border bg-card p-[0.6em] font-mono">
            {PLACES.map(([x, y, t], i) => <li key={t} className="sc-fade border-b pb-[0.3em]" style={wait(600 + i * 150)}>x {x} y {y}<span className="block font-semibold">{t}</span></li>)}
          </ul>
        </div>
      </div>
    );
  }
  if (at === 2) {
    return (
      <div className={cn("mx-auto grid max-w-[34em] grid-cols-[2fr_3fr] items-start gap-[0.8em] max-[599px]:grid-cols-2", WIDE)}>
        {[["One program", APART], ["Another program", ROWS]].map(([name, lines], i) => (
          <div key={name as string} className="sc-in rounded-lg border bg-card px-[0.7em] py-[0.6em]" style={wait(i * 500)}>
            <p className="font-semibold">{name}</p>
            <ul className="t-small mt-[0.4em] font-mono">{(lines as string[]).map((l, k) => <li key={k} className="sc-fade border-b py-[0.15em]" style={wait(200 + i * 500 + k * 80)}>{l}</li>)}<li>…</li></ul>
          </div>
        ))}
      </div>
    );
  }
  if (at === 4) {
    return (
      <ul className={cn("mx-auto flex max-w-[28em] flex-col gap-[0.7em]", WIDE)}>
        {TOOLS.map(([name, gives], i) => (
          <li key={name} className="sc-in grid grid-cols-[6.5em_1fr] items-center gap-[0.8em] rounded-lg border bg-card px-[0.9em] py-[0.7em]" style={wait(i * 250)}><b>{name}</b><span>{gives}</span></li>
        ))}
      </ul>
    );
  }
  return (
    <div className={cn("mx-auto max-w-[30em]", WIDE)}>
      <p className="t-small mb-[0.8em] text-muted-foreground">Rows that the table tool of pdfplumber found, of {TOOL.rows}</p>
      <Bars label="7em" room="2.5em" step={900} rows={[{ label: "Normal settings", value: TOOL.default / TOOL.rows, text: TOOL.default }, { label: "Columns given, a line drawn", value: TOOL.helped / TOOL.rows, text: TOOL.helped }]} />
    </div>
  );
}

const Cross = ({ ms }: { ms: number }) => <XIcon aria-hidden="true" strokeWidth={3} className="sc-stamp size-[1em] text-bad" style={wait(ms)} />;
const Cell = ({ wrong, children, ms = 0 }: { wrong?: boolean; children?: ReactNode; ms?: number }) => (
  <span className={cn("sc-in grid h-[1.9em] place-items-center rounded border bg-card font-mono", wrong && "border-[1.5px] border-bad")} style={wait(ms)}>{children}</span>
);
const Code = ({ signs, bad, ms = 0 }: { signs: string; bad: number[]; ms?: number }) => (
  <div>
    <p aria-hidden="true" className="grid grid-cols-8 gap-[0.2em] text-[1.3em] max-[899px]:text-[1.15em]">
      {[...signs].map((c, i) => <Cell key={i} wrong={bad.includes(i)} ms={ms + i * 40}>{bad.includes(i) ? <Cross ms={ms + 600} /> : c}</Cell>)}
    </p>
    <p className="mt-[0.4em] text-center"><Say tone={bad.length ? "bad" : "ok"} ms={ms + 900}>{bad.length ? "Wrong code" : "Right code"}</Say></p>
  </div>
);

/** The codes of the made-up sheet, the wrong or missing ones marked. */
function Sheet({ poor }: { poor?: boolean }) {
  return (
    <div className={cn("mx-auto max-w-[28em]", WIDE)}>
      <p className="t-small mb-[0.5em] text-muted-foreground">{poor ? "Our sheet, scanned at a low quality. Struck out: missing in the text" : "Our sheet, scanned at a good quality"}</p>
      <ul className="t-small grid grid-cols-3 gap-[0.25em] font-mono">
        {CODE_LIST.map((c, i) => {
          const gone = poor && GONE.includes(c), wrong = (poor ? LOW_MISREAD : MISREAD).includes(c);
          return (
            <li key={c} className={cn("sc-fade flex items-center justify-between gap-[0.2em] rounded border px-[0.35em] py-[0.1em]", gone ? "border-dashed border-bad" : "bg-card", wrong && "border-[1.5px] border-bad font-semibold")} style={wait(i * 20)}>
              <span className={gone ? "text-bad line-through decoration-2" : undefined}>{c}{gone ? <span className="sr-only">, missing</span> : null}</span>{wrong ? <Cross ms={700} /> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const share = SHEET.right ** SHEET.signs;
const wrongCodes = Math.round(SHEET.codes * (1 - share));

export function Spoil({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn("mx-auto max-w-[22em] max-[899px]:max-w-[18em]", WIDE)}>
        <p aria-label="100 characters, 99 right and 1 wrong" role="img" className="grid grid-cols-10 gap-[0.2em]">
          {range(100).map((i) => <span key={i} className={cn("sc-drop grid aspect-square place-items-center rounded-[0.2rem] border bg-card", i === 63 && "border-[1.5px] border-bad")} style={wait(i * 6)}>{i === 63 ? <Cross ms={900} /> : null}</span>)}
        </p>
      </div>
    );
  }
  if (at === 1) return <div className={cn("mx-auto flex max-w-[24em] flex-col gap-[1.4em]", WIDE)}><Code signs="TKX47934" bad={[]} /><Code signs="TKX47934" bad={[5]} ms={900} /></div>;
  if (at === 2) {
    return (
      <div className={cn("mx-auto max-w-[28em] text-center", WIDE)}>
        <p aria-hidden="true" className="grid gap-[2px]" style={{ gridTemplateColumns: "repeat(40, minmax(0, 1fr))" }}>
          {range(SHEET.codes).map((i) => <i key={i} className="sc-fade aspect-square bg-muted-foreground/60" style={wait(Math.floor(i / 40) * 30)} />)}
        </p>
        <p className="sc-in mt-[0.9em] font-semibold" style={wait(900)}>{count(SHEET.codes)} codes × {SHEET.signs} characters = {count(SHEET.codes * SHEET.signs)} characters</p>
      </div>
    );
  }
  if (at === 3) return <div className={cn("mx-auto flex max-w-[24em] flex-col gap-[1.4em]", WIDE)}><Code signs="TKX47934" bad={[2, 6]} /><p className="sc-in text-center font-semibold" style={wait(1100)}>2 wrong characters, but only 1 wrong code</p></div>;
  if (at === 4) {
    return (
      <div className={cn("mx-auto max-w-[24em] text-center", WIDE)}>
        <p className="t-small mb-[0.5em] text-muted-foreground">The probability for each of the {SHEET.signs} characters</p>
        <p className="grid grid-cols-4 gap-[0.4em]">{range(SHEET.signs).map((i) => <span key={i} className="sc-in rounded border bg-card py-[0.35em] font-mono" style={wait(i * 120)}>{i ? "× " : ""}{SHEET.right}</span>)}</p>
        <Down ms={1100} />
        <p className="sc-stamp text-[1.8em] font-semibold" style={wait(1300)}>{share.toFixed(3)}</p>
      </div>
    );
  }
  if (at === 5) {
    return (
      <div className={cn("mx-auto max-w-[30em]", WIDE)}>
        <Formula className="sc-in" say={`${SHEET.right} to the power of ${SHEET.signs} is ${share.toFixed(3)}. ${count(SHEET.codes)} times 1 minus ${share.toFixed(3)} is ${wrongCodes} wrong codes.`}>
          <msup><mn>{SHEET.right}</mn><mn>{SHEET.signs}</mn></msup><mo>=</mo><mn>{share.toFixed(3)}</mn>
        </Formula>
        <p className="t-small mt-[0.7em] text-center text-muted-foreground">share of right characters, to the power of characters in a code</p>
        <p className="sc-in mt-[1.4em] text-center text-[1.35em] max-[899px]:text-[1.1em]" style={wait(500)}>{count(SHEET.codes)} × (1 − {share.toFixed(3)}) = <b>{wrongCodes} wrong codes</b></p>
      </div>
    );
  }
  if (at === 6) {
    return (
      <div className={cn("mx-auto max-w-[30em]", WIDE)}>
        <p className="t-small mb-[0.8em] text-muted-foreground">Our scan</p>
        <Bars label="4.5em" room="5.5em" step={600} rows={[{ label: "Characters", value: RIGHT_SIGNS / SIGNS, text: `${RIGHT_SIGNS} of ${SIGNS}` }, { label: "Codes", value: RIGHT_CODES / CODES, text: `${RIGHT_CODES} of ${CODES}` }]} />
      </div>
    );
  }
  return <Sheet poor={at === 8} />;
}

const [product, part] = ROW;
export function Found({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn("mx-auto flex max-w-[28em] flex-col items-center gap-[1.4em]", WIDE)}>
        <Ask>For how long is an <Mark>{product}</Mark> <Mark>{part!.toLowerCase()}</Mark> covered?</Ask>
        <p className="sc-in rounded-lg border bg-card px-[0.8em] py-[0.45em] font-mono" style={wait(300)}><Mark>{product}</Mark> | <Mark>{part}</Mark> | {ROW.slice(2).join(" | ")}</p>
      </div>
    );
  }
  if (at === 1) {
    return (
      <div className={cn("mx-auto max-w-[30em]", WIDE)}>
        <p className="t-small mb-[0.8em] text-muted-foreground">Right rows in the top 3, of {N} questions</p>
        <Bars label="6em" room="4.5em" step={500} rows={[{ label: "Without names", value: FOUND.bare / N, text: `${FOUND.bare} of ${N}` }, { label: "With names", value: FOUND.named / N, text: `${FOUND.named} of ${N}` }]} />
      </div>
    );
  }
  return (
    <div className={cn("mx-auto max-w-[28em]", WIDE)}>
      <p className="sc-in mx-auto w-fit rounded-lg border bg-card px-[0.9em] py-[0.4em] font-semibold">The right rows</p>
      <Down ms={250} />
      <div className="sc-in" style={wait(400)}>
        <Frame id="prompt">
          <ul className="t-small font-mono">{BLOCK.map((r) => <li key={r.join()}>{r.join(" | ")}</li>)}</ul>
          <Ask className="mt-[0.6em]">{QUESTION}</Ask>
        </Frame>
      </div>
    </div>
  );
}

const Group = ({ name, list, ms }: { name: string; list: (boolean | null)[]; ms: number }) => (
  <div>
    <p className="sc-fade mb-[0.4em] flex justify-between gap-[1em] font-semibold" style={wait(ms)}><span>{name}</span><span>{list.filter(Boolean).length} of {list.length} right</span></p>
    <Ticks list={list} columns={7} ms={ms} />
  </div>
);
const named = (r: string[], i: number) => <><b className="font-semibold">{NAMES[i]}:</b> {r[i]}. </>;
const COUNTS = ["right", "wrong", "none"] as const;

export function Rownames({ at }: { at: number }) {
  if (at === 0) {
    return (
      <ul className={cn("mx-auto flex max-w-[30em] flex-col gap-[0.6em]", WIDE)}>
        {EXAMPLES.map((e, i) => (
          <li key={e.answer} className="sc-in flex flex-col gap-[0.2em]" style={wait(i * 250)}>
            <Reply>{e.answer}</Reply>
            <Say tone={e.right ? "ok" : "bad"} className="t-small" ms={1200}>{e.right ? "Right" : "Wrong"}</Say>
          </li>
        ))}
      </ul>
    );
  }
  if (at === 1) {
    return (
      <div className={cn("mx-auto flex max-w-[28em] flex-col gap-[1.1em]", WIDE)}>
        <Group name="Without names" list={BEFORE} ms={0} />
        <p className="sc-in rounded-lg border bg-card px-[0.8em] py-[0.45em]" style={wait(600)}>{named(ROW, 2)}{named(ROW, 5)}…</p>
        <Group name="With names" list={AFTER} ms={900} />
        <p className="t-small flex items-center gap-[0.4em] text-muted-foreground"><MinusIcon aria-hidden="true" strokeWidth={3} className="size-[1em]" />The answer has no value</p>
      </div>
    );
  }
  if (at === 2) {
    return (
      <div className={cn("mx-auto max-w-[30em]", WIDE)}>
        <div className="sc-in rounded-lg border bg-card px-[0.8em] py-[0.6em]">
          <p className="t-small font-semibold">With a header row: {TOP} of {N}</p>
          <p className="t-small mt-[0.4em] border-b-[1.5px] border-muted-foreground pb-[0.3em] font-mono font-semibold">{NAMES.join(" | ")}</p>
          <ul className="t-small mt-[0.3em] font-mono">{BLOCK.slice(2).map((r) => <li key={r.join()}>{r.join(" | ")}</li>)}</ul>
        </div>
        <div className="sc-in mt-[1.2em] rounded-lg border-[1.5px] border-foreground bg-card px-[0.8em] py-[0.6em]" style={wait(500)}>
          <p className="t-small font-semibold">One row with its own names</p>
          <p className="mt-[0.3em]">{NAMES.map((n, i) => <span key={n}>{named(ROW, i)}</span>)}</p>
        </div>
      </div>
    );
  }
  if (at === 3) {
    return (
      <div className={cn("mx-auto max-w-[28em]", WIDE)}>
        <p className="t-small mb-[0.6em] text-muted-foreground">Answers to {N} questions</p>
        <table className="w-full border-collapse text-center">
          <thead><tr className="border-b-[1.5px] border-muted-foreground"><td /><th scope="col" className="pb-[0.3em] font-semibold"><Say tone="ok">Right</Say></th><th scope="col" className="pb-[0.3em] font-semibold"><Say tone="bad">Wrong</Say></th><th scope="col" className="pb-[0.3em] font-semibold">No value</th></tr></thead>
          <tbody>
            {([["Without names", false, NO_RULE.bare], ["Without names", true, RULE.bare], ["With names", false, NO_RULE.named], ["With names", true, RULE.named]] as const).map(([name, told, r], i) => (
              <tr key={i} className={cn("sc-in border-b", told && "bg-card")} style={wait(200 + i * 300)}>
                <th scope="row" className="py-[0.4em] pl-[0.4em] text-left leading-tight font-medium">{name}{told ? <span className="t-small block font-normal text-muted-foreground">and the instruction</span> : null}</th>
                {COUNTS.map((k) => <td key={k} className="text-[1.4em] font-semibold">{r[k]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div className={cn("mx-auto max-w-[28em] text-center", WIDE)}>
      <p className="mb-[0.6em] font-semibold">{product} | {part}</p>
      <ul className="grid grid-cols-4 gap-[0.5em]">
        {ROW.slice(2).map((v, i) => <li key={i} className="sc-in flex flex-col items-center gap-[0.3em] rounded-lg border bg-card py-[0.5em]" style={wait(i * 150)}><b className="font-mono text-[1.4em]">{v}</b><span className="sc-stamp text-[1.3em] font-semibold text-muted-foreground" style={wait(700 + i * 150)}>?</span></li>)}
      </ul>
    </div>
  );
}

const Fixed = ({ children }: { children: string }) => <span className="rounded border-[1.5px] border-muted-foreground bg-muted px-[0.3em] text-[max(var(--smallest),0.8em)] font-semibold">{children}</span>;
export function Repeats({ at }: { at: number }) {
  if (at === 0) {
    return (
      <ul className={cn("mx-auto grid max-w-[34em] grid-cols-3 gap-[0.6em]", WIDE)}>
        {range(3).map((i) => (
          <li key={i} className="sc-in flex flex-col gap-[0.8em] rounded-lg border bg-card p-[0.5em]" style={wait(i * 250)}>
            <Fixed>Deskly handbook</Fixed>
            <span aria-hidden="true" className="flex flex-col gap-[0.6em] py-[0.3em]">{range(6).map((k) => <Stroke key={k} className={(k + i) % 3 ? undefined : "w-2/3"} />)}</span>
            <Fixed>Do not forward</Fixed>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className={cn("mx-auto max-w-[30em]", WIDE)}>
      <p className="t-small mb-[0.8em] text-muted-foreground">Right help page in the top 3, of {HEADER.n} questions</p>
      <Bars label="6em" room="5em" step={500} rows={[{ label: "With these lines", value: HEADER.kept / HEADER.n, text: `${HEADER.kept} of ${HEADER.n}` }, { label: "Without them", value: HEADER.dropped / HEADER.n, text: `${HEADER.dropped} of ${HEADER.n}` }]} />
    </div>
  );
}

const Print = ({ children }: { children: string }) => <code className="rounded border bg-card px-[0.35em] text-[max(var(--smallest),0.9em)]">{children}</code>;
const FILES: [string, string | null, string | null, string, LucideIcon][] = [
  ["hours.pdf", PRINTS.hours.print, PRINTS.hours.print, "Skip", ArrowRightIcon],
  ["prices.pdf", PRINTS.oldPrice.print, PRINTS.newPrice.print, "Read", RefreshCwIcon],
  ["delivery.pdf", null, PRINTS.delivery.print, "New, read", PlusIcon],
  ["returns.pdf", PRINTS.old.print, null, "Remove", MinusIcon],
];
const Change = ({ name, ms }: { name: { text: string; print: string }; ms: number }) => (
  <p className="sc-in flex flex-wrap items-center justify-between gap-[0.5em] rounded-lg border bg-card px-[0.8em] py-[0.55em]" style={wait(ms)}><span>“{name.text}”</span><Print>{name.print}</Print></p>
);

export function Changes({ at }: { at: number }) {
  if (at === 0) {
    return (
      <div className={cn("mx-auto max-w-[26em]", WIDE)}>
        <Paper tag="The file, on Monday" title="prices.pdf" className="sc-in">Foot ring, <Mark>14 euros</Mark></Paper>
        <Down ms={300} />
        <Paper tag="The text that the search has" title="from last week" className="sc-in border-dashed">Foot ring, <Mark>13 euros</Mark></Paper>
      </div>
    );
  }
  if (at === 1) {
    return (
      <div className={cn("mx-auto max-w-[26em]", WIDE)}>
        <p className="t-small mb-[0.5em] text-muted-foreground">Content and its hash</p>
        <div className="flex flex-col gap-[0.7em]"><Change name={PRINTS.oldPrice} ms={0} /><Change name={PRINTS.newPrice} ms={700} /></div>
      </div>
    );
  }
  if (at === 2) {
    return (
      <table className={cn("mx-auto w-full max-w-[34em] border-collapse text-left", WIDE)}>
        <thead><tr className="t-small border-b-[1.5px] border-muted-foreground text-muted-foreground">{["File", "Saved", "Now", "Do"].map((h) => <th key={h} scope="col" className="pb-[0.3em] font-medium">{h}</th>)}</tr></thead>
        <tbody>
          {FILES.map(([name, was, is, what, Icon], i) => (
            <tr key={name} className="sc-in border-b" style={wait(i * 450)}>
              <th scope="row" className="t-small py-[0.8em] pr-[0.3em] font-semibold">{name}</th>
              {[was, is].map((p, k) => <td key={k} className="pr-[0.3em]">{p ? <Print>{p}</Print> : <span className="t-small text-muted-foreground">none</span>}</td>)}
              <td className="t-small font-semibold"><span className="flex items-center gap-[0.3em]"><Icon aria-hidden="true" strokeWidth={2.4} className="size-[1.1em] shrink-0" />{what}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (at === 3) {
    return (
      <div className={cn("mx-auto max-w-[28em]", WIDE)}>
        <p className="sc-in mx-auto flex w-fit items-center gap-[0.6em] rounded-lg border bg-card px-[0.9em] py-[0.45em] font-semibold">prices.pdf <Print>{PRINTS.newPrice.print}</Print></p>
        <Note className="mt-[0.3em] text-center">The same file, the same hash</Note>
        <div className="mt-[1.2em] grid grid-cols-2 gap-[0.8em]">
          {[["Old parsing program", "Foot ring 14"], ["New parsing program", "Part: Foot ring. Price in euros: 14."]].map(([name, out], i) => (
            <Paper key={name} tag={name} className="sc-in"><p className="font-mono" style={wait(i)}>{out}</p></Paper>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div {...now(true)} className={cn("mx-auto max-w-[24em]", WIDE)}>
      <p className="sc-in mx-auto flex w-fit items-center gap-[0.6em] rounded-lg border bg-card px-[0.9em] py-[0.45em] font-semibold"><FileTextIcon aria-hidden="true" strokeWidth={1.8} className="size-[1.2em]" />A changed file</p>
      <Down ms={300} />
      <Frame id="search" className="sc-in">
        <ul aria-label="A search over millions of texts" className="grid grid-cols-12 gap-[0.25em]">{range(96).map((i) => <li key={i} className={cn("sc-fade h-[0.9em] rounded-[2px] border border-control-border bg-card", i === 40 && "border-[2px] border-foreground")} style={wait(500 + i * 6)} />)}</ul>
        <p className="sc-in mt-[0.6em] text-center font-semibold" style={wait(1100)}>Replace only the marked text</p>
      </Frame>
    </div>
  );
}
