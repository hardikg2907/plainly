import { ArrowRightIcon, BookOpenIcon, InboxIcon, UserRoundIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Down } from "./parts";
import { AGAIN, BATCH, BOXES, CHANCES, CHECKS, CONFIDENCE, DECIMALS, IMAGE, LAYOUTS, LEFT_EMPTY, LIKE, LOOK_ALIKE, MISSING, N, NAMED, ONE, PER_INVOICE, PROMPT, REPAIRED, SCORES, SETS, TEXT, THRESHOLD, TOKENS, WORST, WRONG_SUM, OTHER_JOB } from "./fields.data";
import { Bad, Box, Cell, Code, Col, Count, Field, Grid, ids, Invoices, judged, Key, Layouts, MARKED, money, Page, Person, Sheet, Sign, Small, Sum, Two } from "./fields-parts";
import { now, Title, wait } from "./shapes";

const A = CHECKS.first, B = CHECKS.new;
const FIRST = BOXES.first;
const VALUES = 16;
const PER100 = 97;
const IF_ALONE = 61;
const count = (x: number) => x.toLocaleString("en-US");

/** Counts on one scale from 0 to `of`, each with its name and number. */
const Bars = ({ rows, of, ms = 0 }: { rows: [name: ReactNode, value: number, text?: ReactNode][]; of: number; ms?: number }) => (
  <div className="flex w-full flex-col gap-[0.55em] text-left">
    {rows.map(([name, value, text], i) => (
      <div key={i} className="sc-fade" style={wait(ms + i * 250)}>
        <p className="t-small flex justify-between gap-[0.6em]"><span>{name}</span><b className="whitespace-nowrap tabular-nums">{text ?? count(value)}</b></p>
        <span aria-hidden="true" className="block h-[0.85em] rounded-[3px] border border-muted-foreground"><i className="sc-bar block h-full rounded-[2px] bg-foreground" style={{ width: `${(100 * value) / of}%`, ...wait(ms + 100 + i * 250) }} /></span>
      </div>
    ))}
  </div>
);
/** Characters in cells, so that two numbers can be compared one under the other. */
const Digits = ({ text, against, ms = 0, step = 0 }: { text: string; against?: string; ms?: number; step?: number }) => (
  <span className="flex justify-center gap-[0.12em] font-mono" role="img" aria-label={text}>
    {[...text].map((c, i) => {
      const differs = against !== undefined && against[i] !== c;
      return <b key={i} aria-hidden="true" className={cn("sc-in grid h-[1.7em] w-[0.95em] place-items-center rounded-[3px] border", c.trim() ? "bg-card" : "border-transparent", differs && "border-[2px] border-bad underline decoration-2 underline-offset-[0.15em]")} style={wait(ms + i * step)}>{c}</b>;
    })}
  </span>
);

/* ---------- why not a template ---------- */
const Template = ({ moved, name }: { moved?: boolean; name: string }) => (
  <div className="flex flex-col items-center gap-[0.3em]">
    <div aria-hidden="true" className="relative h-[9em] w-[6.6em] rounded-sm border border-control-border bg-card">
      {(moved
        ? [["left-[10%] top-[42%] w-[75%]", "number, date"], ["left-[48%] top-[78%] w-[40%]", "total"]]
        : [["left-[10%] top-[18%] w-[45%]", "number"], ["left-[10%] top-[30%] w-[40%]", "date"], ["left-[55%] top-[10%] w-[38%]", "total"]]
      ).map(([place, label]) => <i key={label} className={cn("absolute h-[9%] rounded-full bg-muted-foreground", place)} />)}
      {[["left-[6%] top-[15%] w-[53%]"], ["left-[6%] top-[27%] w-[48%]"], ["left-[52%] top-[6%] w-[44%]"]].map(([place]) => <i key={place} className={cn("absolute h-[16%] rounded-[3px] border-[2px] border-dashed border-foreground", place)} />)}
    </div>
    <span className="flex items-center gap-[0.3em] font-semibold"><Sign ok={!moved} ms={moved ? 900 : 300} /><span className="t-small">{name}</span></span>
  </div>
);
const SERVICES = ["Amazon Textract", "Azure Document Intelligence", "Google Document AI"];
export function FieldsWhy({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.6em]">
      <div className="flex justify-center gap-[1.6em]"><Template name="the layout it was made for" /><Template moved name="another layout" /></div>
      <p className="t-small flex items-center gap-[0.4em]"><i aria-hidden="true" className="inline-block h-[0.9em] w-[1.6em] rounded-[2px] border-[2px] border-dashed border-foreground" />where the template looks</p>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.35em]">
      <Page className="h-[3.4em] w-[2.6em]" />
      <Down ms={200} />
      <div className="sc-in w-full rounded-lg border-[1.5px] border-foreground bg-accent px-[0.8em] py-[0.3em]" style={wait(300)}>
        {SERVICES.map((n) => <p key={n} className="font-semibold">{n}</p>)}
      </div>
      <Down ms={600} />
      <span className="flex flex-wrap justify-center gap-[0.25em]">
        {["supplier", "invoice_number", "date", "total"].map((name, i) => <code key={name} className="sc-in rounded border bg-card px-[0.4em] font-mono text-[max(var(--smallest),0.82em)]" style={wait(700 + i * 90)}>{name}</code>)}
      </span>
      <div className="sc-in mt-[0.7em] w-full rounded-lg border bg-card px-[0.8em] py-[0.3em]" style={wait(1200)}>
        <p className="t-small text-muted-foreground">on your own machine, free</p>
        <p className="font-semibold">Docling</p>
      </div>
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.6em] [--cell:1.4em]">
      <Layouts n={LAYOUTS} mark={1} />
      <p className="font-semibold">one layout: {WORST.allRight} of {WORST.n} all right</p>
      <Grid cols={WORST.n}>{Array.from({ length: WORST.n }, (_, i) => <Cell key={i} look={i < WORST.allRight ? "right" : "wrong"} ms={200 + i * 50} />)}</Grid>
    </Col>
  );
  const number = WORST.example.split(" of ")[0]!;
  return (
    <Col className="!gap-[0.5em]">
      <p className="w-full rounded-sm border border-control-border bg-card px-[0.8em] py-[0.5em] text-left font-bold">Invoice {WORST.example}</p>
      <Down ms={300} />
      <Box ms={400} className="flex w-full items-center justify-between gap-[0.5em] text-left"><span><span className="t-small block font-mono font-normal">invoice_number</span><Bad>{WORST.example}</Bad></span><Sign ok={false} ms={700} /></Box>
      <Box dashed ms={900} className="!font-medium">this supplier’s form: {number.slice(0, 2)}, a hyphen, five digits</Box>
    </Col>
  );
}

/* ---------- one form first ---------- */
const AMOUNTS = ["2.337,84", "2,337.84"];
const MORE_THAN = Math.floor((DECIMALS.netWrong - 1) / 10) * 10;
export function FieldsForm({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <div className="flex items-center justify-center gap-[0.8em] text-[1.3em]"><Box>{AMOUNTS[0]}</Box><b>?</b><Box ms={300}>{AMOUNTS[1]}</Box></div>
      <Small>the same amount?</Small>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.5em]">
      {AMOUNTS.map((a, k) => (
        <div key={a} className="flex flex-col items-center gap-[0.35em]">
          <Box ms={k * 200}>{a}</Box>
          <Down ms={300 + k * 200} />
          <Digits text={a.replace(/\D/g, "")} ms={500 + k * 200} step={140} />
        </div>
      ))}
      <Small ms={1500}>whole cents</Small>
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.8em]">
      {([[["Mar 15, 2026", "2026-03-15"], <b key="d" className="font-mono">2026-03-15</b>], [["“”", "“null”"], <b key="n">no value</b>]] as const).map(([from, to], k) => (
        <div key={k} className="sc-in grid w-full grid-cols-[1fr_auto_1fr] items-center gap-[0.6em]" style={wait(k * 500)}>
          <div className="flex flex-col gap-[0.3em]">{from.map((f) => <Box key={f} className="font-mono !font-normal">{f}</Box>)}</div>
          <ArrowRightIcon aria-label="becomes" className="size-[1.3em]" />
          <Box on>{to}</Box>
        </div>
      ))}
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.5em]">
      <Small>Python</Small>
      <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.6em] text-left font-mono">
        <p>232.64 + 7.76</p>
        <p className="sc-fade font-bold" style={wait(400)}>→ {String(232.64 + 7.76)}</p>
        <p className="mt-[0.5em]">232.64 + 7.76 == 240.40</p>
        <p className="sc-fade flex items-center gap-[0.5em] font-bold" style={wait(900)}>→ False <Sign ok={false} ms={1100} /></p>
      </div>
    </Col>
  );
  return (
    <Col className="!gap-[0.8em]">
      <Title className="!mb-0">{N} invoices with right amounts</Title>
      <Bars of={N} rows={[["as decimals: nets called wrong", DECIMALS.netWrong, `more than ${MORE_THAN}`], ["as whole cents: nets called wrong", 0, "none"]]} />
    </Col>
  );
}

/* ---------- errors come in groups ---------- */
export function FieldsGroups({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.5em]">
      <Box><span className="t-small block font-normal">values right</span>{PER100} of 100</Box>
      <Down ms={300} />
      <b className="sc-stamp text-[2em] leading-none" style={wait(500)}>?</b>
      <Down ms={700} />
      <Box ms={800}><span className="t-small block font-normal">invoices right</span>{IMAGE.allRight} of {N}</Box>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.6em]">
      <Small>one invoice: {VALUES} values, each right in {PER100} of 100</Small>
      <span aria-hidden="true" className="grid w-full gap-[2px]" style={{ gridTemplateColumns: `repeat(${VALUES}, minmax(0, 1fr))` }}>
        {Array.from({ length: VALUES }, (_, i) => <i key={i} className="sc-in aspect-square rounded-[2px] border border-muted-foreground bg-card" style={wait(i * 60)} />)}
      </span>
      <Down ms={900} />
      <Box on ms={1100} className="tabular-nums">0.{PER100}<sup>{VALUES}</sup> ≈ 0.{IF_ALONE}</Box>
      <Small ms={1300}>all {VALUES} must be right</Small>
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.8em]">
      <Title className="!mb-0">Invoices all right, of 100</Title>
      <Bars of={100} rows={[["if errors were independent", IF_ALONE], ["counted", IMAGE.allRight]]} />
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">Wrong values on each wrong invoice</Title>
      <div role="img" aria-label={`${IMAGE.wrongValues} wrong values on ${IMAGE.wrongInvoices} invoices. Two invoices hold ${IMAGE.worstTwo} of them.`} className="flex w-full items-end justify-center gap-[0.12em] border-b-[1.5px] border-muted-foreground pb-[0.1em] [--cell:0.66em]">
        {[PER_INVOICE.slice(0, 2), PER_INVOICE.slice(2)].map((group, g) => (
          <span key={g} className={cn("flex items-end gap-[0.12em]", g === 0 && "mr-[0.3em] rounded border-[2px] border-foreground p-[0.15em]")}>
            {group.map((n, i) => (
              <span key={i} className="sc-rise flex flex-col gap-[1px]" style={wait((g * 2 + i) * 40)}>
                {Array.from({ length: n }, (_, k) => <Cell key={k} look="wrong" />)}
              </span>
            ))}
          </span>
        ))}
      </div>
      <p className="t-small flex justify-between gap-[0.6em] self-stretch font-semibold"><span>two hold {IMAGE.worstTwo}</span><span>{IMAGE.wrongInvoices} invoices, {IMAGE.wrongValues} wrong values</span></p>
    </Col>
  );
  return (
    <Col className="!gap-[0.6em] [--cell:1.1em]">
      <Title className="!mb-0">Your test set, invoice by invoice</Title>
      <Grid>{[...FIRST.wrong].map((_, i) => <Cell key={i} look={judged(FIRST, i)} ms={i * 6} />)}</Grid>
      <Box on ms={700}>{IMAGE.allRight} of {N} right</Box>
    </Col>
  );
}

/* ---------- a value that is not printed ---------- */
export function FieldsFilled({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.6em] [--cell:1.6em]">
      <Title className="!mb-0">{MISSING.n} pages, each with one value not printed</Title>
      <Grid>{[...LEFT_EMPTY].map((f, i) => <Cell key={i} look={f === "1" ? "right" : "wrong"} ms={i * 30} />)}</Grid>
      <p className="t-small flex flex-wrap justify-center gap-x-[1.2em] [--cell:0.9em]"><Key look="right">field left empty: {MISSING.leftEmpty}</Key><Key look="wrong">field filled: {MISSING.n - MISSING.leftEmpty}</Key></p>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.6em]">
      <p className="t-small w-full rounded-lg border-[1.5px] border-foreground bg-accent px-[0.7em] py-[0.4em] text-left font-medium" {...now(true)}>{NAMED.rule}</p>
      <Small className="self-start font-semibold">{MISSING.numbers} pages with no invoice number: an order number written there</Small>
      <Count name="before" n={MISSING.orderAsNumber} of={MISSING.numbers} ms={300} />
      <Count name="with the three sentences" n={NAMED.orderAsNumber} of={MISSING.numbers} ms={600} />
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.6em] [--cell:1.6em]">
      <Title className="!mb-0">{MISSING.dates} pages with no invoice date</Title>
      {([["before", MISSING.dueAsDate], ["with the three sentences", NAMED.dueAsDate]] as const).map(([name, n], k) => (
        <div key={name} className="flex flex-col items-center gap-[0.25em]">
          <p className="t-small">{name}: the date to pay by in <Code>date</Code> on <b>{n}</b></p>
          <Grid cols={MISSING.dates}>{Array.from({ length: MISSING.dates }, (_, i) => <Cell key={i} look={i < n ? "wrong" : "right"} ms={k * 400 + i * 40} />)}</Grid>
        </div>
      ))}
    </Col>
  );
  if (at === 4) return (
    <Col className="!gap-[0.6em]">
      <Title className="!mb-0">Fields left empty</Title>
      <Count name="a message of a customer" n={OTHER_JOB.null} of={OTHER_JOB.of} ms={300} />
      <Count name="a page of an invoice" n={MISSING.leftEmpty} of={MISSING.n} ms={600} />
      <Small ms={900}>a page holds values that look alike: likely the reason</Small>
    </Col>
  );
  const r = LOOK_ALIKE.noOrder;
  return (
    <Col className="!gap-[0.5em]">
      <div className="w-full rounded-lg border bg-card px-[0.7em] py-[0.35em] text-left">
        <p className="t-small text-muted-foreground">in our instructions</p>
        <p className="t-small font-mono">order_number: the number of our own order, such as <b className={MARKED}>{r.order_number}</b>.</p>
      </div>
      <p className="t-small sc-in rounded-sm border border-control-border bg-card px-[0.7em] py-[0.3em]" style={wait(300)}>a page with no order number</p>
      <Down ms={500} />
      <Field name="order_number" value={r.order_number} wrong lit ms={700} />
      <Count name="pages with no order number" n={LIKE.exampleAsOrder} of={LIKE.noOrder} ms={900} />
    </Col>
  );
}

/* ---------- when the page is wrong ---------- */
const COPY = PROMPT.split(/(?<=\.) /).at(-1)!;
const PAGE_TOTAL = money(REPAIRED.printed.total);
const SUMMED = money(REPAIRED.right.total);
const Versus = ({ first, second, ms = 0 }: { first: [string, string]; second: [string, string]; ms?: number }) => (
  <div className="flex w-full flex-col gap-[0.5em]">
    {[[first, second], [second, first]].map(([[name, value], [, other]], i) => (
      <div key={i} className="sc-in flex flex-col items-center gap-[0.2em]" style={wait(ms + i * 300)}>
        <p className="t-small font-semibold">{name}</p>
        <Digits text={value} against={other} ms={ms + i * 300} />
      </div>
    ))}
  </div>
);
export function FieldsPage({ at }: { at: number }) {
  if (at === 0) return (
    <Two>
      <Sheet of={REPAIRED} full={["total", "lines", "net", "tax"]} marked={["total"]} />
      <div className="flex w-full flex-col gap-[0.4em] max-[899px]:gap-[0.2em] max-[899px]:[&>div]:py-0">
        <Box className="flex justify-between gap-[0.6em] text-left"><span>of our {N}</span><b>{SETS.wrong}</b></Box>
        <Box ms={200} className="flex justify-between gap-[0.6em] text-left"><span>made for this check</span><b>{WRONG_SUM.n - SETS.wrong}</b></Box>
        <Box on ms={400} className="flex justify-between gap-[0.6em] text-left"><span>with a wrong total or net</span><b>{WRONG_SUM.n}</b></Box>
      </div>
    </Two>
  );
  if (at === 1) return (
    <Col>
      <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.5em] text-left">
        <p className="t-small text-muted-foreground">in the instructions</p>
        <p {...now(true)} className="rounded border-[1.5px] border-foreground bg-accent px-[0.3em] font-semibold">{COPY}</p>
      </div>
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.5em] [--cell:1.4em]">
      <Small>{WRONG_SUM.copied} invoices: the model copied the wrong sum</Small>
      <Grid cols={14}>{Array.from({ length: WRONG_SUM.copied }, (_, i) => <Cell key={i} look="page" ms={i * 30} />)}</Grid>
      <Down ms={800} />
      <Box ms={900} className="flex items-center gap-[0.5em]"><Sign ok={false} />a sum check fails on {WRONG_SUM.copiedFlagged}</Box>
      <Down ms={1200} />
      <Box ms={1300}><Person>a person sees it</Person></Box>
    </Col>
  );
  if (at === 3) return (
    <Two>
      <Sheet of={REPAIRED} full={["total"]} marked={["total"]} />
      <Versus first={["the page says", PAGE_TOTAL]} second={["its lines and tax give", SUMMED]} />
    </Two>
  );
  if (at === 4) return (
    <Two>
      <Sheet of={REPAIRED} full={["total"]} marked={["total"]} />
      <div className="flex w-full flex-col gap-[0.35em]">
        <p className="t-small text-left font-semibold">in the model’s read</p>
        <Box className="flex justify-between gap-[0.6em] text-left"><span className="t-small font-mono font-normal">total</span><Bad>{REPAIRED.image.total}</Bad></Box>
        <Sum ok ms={300}>each line fits</Sum>
        <Sum ok ms={500}>the amounts add up to net</Sum>
        <Sum ok ms={700}>net + tax = total</Sum>
      </div>
    </Two>
  );
  return (
    <Col className="!gap-[0.6em]">
      <p className="t-small flex items-center gap-[0.4em] font-semibold"><BookOpenIcon aria-hidden="true" className="size-[1.2em]" />your books, and the page</p>
      <Versus first={["your books hold", SUMMED]} second={["the page shows", PAGE_TOTAL]} />
      <Box dashed ms={900}>nobody has seen that they differ</Box>
    </Col>
  );
}

/* ---------- does a second read help ---------- */
const WayDown = ({ name, steps, ms }: { name: string; steps: string[]; ms: number }) => (
  <div className="flex min-w-0 flex-col items-center gap-[0.3em]">
    <p className="t-small font-semibold">{name}</p>
    {steps.map((s, i) => (
      <div key={s} className="flex w-full flex-col items-center gap-[0.3em]">
        {i ? <Down ms={ms + i * 250 - 100} /> : null}
        <Box ms={ms + i * 250} className="w-full">{s}</Box>
      </div>
    ))}
  </div>
);
/** How often a pick by chance holds each number of wrong ones. The bar of the second read is filled and named. */
const Chances = ({ found }: { found: number }) => {
  const top = Math.max(...CHANCES.map((c) => c.percent));
  const name = (c: (typeof CHANCES)[number]) => (c.from === c.to ? String(c.from) : c.from === 0 ? `${c.to} or less` : `${c.from} or ${c.to}`);
  const percent = (p: number) => `${p < 3 ? p : Math.round(p)}%`;
  return (
    <div role="img" aria-label={`Wrong ones in a pick by chance: ${CHANCES.map((c) => `${name(c)} in ${percent(c.percent)}`).join(", ")}. The second read found ${found}.`} className="w-full">
      <div className="flex h-[13em] items-end justify-center gap-[0.3em] border-b-[1.5px] border-muted-foreground">
        {CHANCES.map((c, i) => (
          <div key={c.from} aria-hidden="true" className="flex h-full min-w-0 flex-1 flex-col justify-end">
            <p className="t-small text-center font-semibold tabular-nums">{percent(c.percent)}</p>
            <i className={cn("sc-rise block rounded-t-[3px] border-[1.5px]", c.from === found ? "border-foreground bg-foreground" : "border-muted-foreground bg-card")} style={{ height: `${(78 * c.percent) / top}%`, ...wait(i * 80) }} />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-[0.2em] flex justify-center gap-[0.3em]">
        {CHANCES.map((c) => <p key={c.from} className={cn("t-small min-w-0 flex-1 text-center leading-tight tabular-nums", c.from === found && "font-bold")}>{name(c)}</p>)}
      </div>
      <div aria-hidden="true" className="flex justify-center gap-[0.3em]">
        {CHANCES.map((c) => <p key={c.from} className="t-small relative h-[1.5em] min-w-0 flex-1">{c.from === found ? <b className="absolute top-0 left-1/2 -translate-x-1/2 whitespace-nowrap">↑ the second read: {found}</b> : null}</p>)}
      </div>
    </div>
  );
};
export function FieldsSecond({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.35em]">
      <Page className="h-[4em] w-[3em]" />
      <div className="grid w-full grid-cols-2 gap-[0.8em]">
        <WayDown name="one way" steps={["a row of fields"]} ms={300} />
        <WayDown name="another way" steps={["a row of fields"]} ms={500} />
      </div>
      <Down ms={800} />
      <Box on ms={900}>the two rows differ</Box>
      <Down ms={1100} />
      <Box ms={1200}><Person>a person</Person></Box>
    </Col>
  );
  if (at === 1) return (
    <Col>
      <div className="grid w-full grid-cols-2 items-start gap-[0.8em]">
        <WayDown name="image read" steps={["picture of the page", "model", "a row"]} ms={0} />
        <WayDown name="text read" steps={["parsing or OCR: text", "model", "a row"]} ms={300} />
      </div>
    </Col>
  );
  if (at === 2) {
    const picture = ONE.image.lines[0]!, words = ONE.text.lines[0]!;
    return (
      <Col className="!gap-[0.6em]">
        <Small>invoice {ONE.printed.invoice_number}, line 1: quantity</Small>
        <div className="grid w-full grid-cols-2 gap-[0.8em]">
          <Box><span className="t-small block font-normal">image read</span><Bad>{picture.quantity}</Bad></Box>
          <Box ms={300}><span className="t-small block font-normal">text read</span>{words.quantity}</Box>
        </div>
        <Box on ms={600}>they differ</Box>
        <Small ms={900}>the page says {ONE.printed.lines[0]!.quantity}, and a sum check stops this invoice already</Small>
      </Col>
    );
  }
  if (at === 3) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">Wrong ones in a pick of {A.second.n} by chance</Title>
      <Chances found={A.second.wrong} />
      <p className="t-small text-center">on average, a pick by chance takes about {A.second.byChance}</p>
    </Col>
  );
  if (at === 4) return (
    <Col className="!gap-[0.6em] [--small:0.9em] max-[899px]:[--small:0.75em]">
      <p className="t-small font-semibold">of those that passed the sums</p>
      <Invoices prefix="second" box={FIRST} cell="var(--small)" look={(i) => judged(FIRST, i)} empty={(i) => FIRST.sums[i] === "1"} person={`to a person: ${ids(FIRST.second!).length}`} sent={[{ name: null, flags: FIRST.second! }]} />
      <p className="t-small">right ones stopped: <b>{A.second.right}</b> of {A.afterSums.right}</p>
      <p className="t-small w-full rounded-md border bg-card px-[0.6em] py-[0.2em] text-center">new invoices: <b>{B.second.n}</b> stopped, <b>{B.second.wrong}</b> wrong ones, by chance about <b>{B.second.byChance}</b></p>
      <p className="t-small flex justify-center gap-[1em]"><Key look="right">read right</Key><Key look="wrong">a wrong value</Key></p>
    </Col>
  );
  if (at === 5) return (
    <Col>
      <Title className="!mb-0">Invoices all right, of {N}</Title>
      <Bars of={N} rows={[["image read", IMAGE.allRight], ["text read", TEXT.allRight]]} />
    </Col>
  );
  if (at === 6) return (
    <Col>
      <Title className="!mb-0">The text read, run twice</Title>
      <Small>once at temperature 0, once at temperature 1</Small>
      <Bars of={AGAIN.wrongValues} rows={[["wrong values of the first run", AGAIN.wrongValues], ["the same value in the second run", AGAIN.same]]} />
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      <table className="w-full rounded-lg border bg-card text-right tabular-nums">
        <thead><tr className="t-small text-muted-foreground"><th className="px-[0.5em] text-left font-medium">check</th><th className="font-medium">wrong stopped</th><th className="px-[0.5em] font-medium">right stopped</th></tr></thead>
        <tbody>
          {([["second read", A.second.wrong, A.second.right], ["by chance", `about ${A.second.byChance}`, `about ${A.second.n - A.second.byChance}`], ["our own data", A.own.wrong, A.own.right]] as const).map(([name, wrong, right], i) => (
            <tr key={name} className="sc-fade border-t" style={wait(i * 300)}><td className="px-[0.5em] py-[0.25em] text-left font-semibold">{name}</td><td>{wrong}</td><td className="px-[0.5em]">{right}</td></tr>
          ))}
        </tbody>
      </table>
      <Small>of the {A.afterSums.n} that passed the sums</Small>
    </Col>
  );
}

/* ---------- the score of the model ---------- */
const Scale = ({ marked }: { marked?: boolean }) => (
  <div className="w-full px-[0.6em]">
    <Small className="mb-[1.8em] text-left">say these are values of a document service</Small>
    <div role="img" aria-label={`Values on a scale from 0 to 100, with a threshold. Those above it are accepted.${marked ? " Some wrong values stand above it." : ""}`} className="relative h-[3.2em]">
      <span className="absolute inset-x-0 top-[1.6em] h-[1.5px] bg-foreground" />
      <span className="absolute -top-[1.4em] bottom-0 border-l-[2px] border-dashed border-foreground" style={{ left: `${THRESHOLD}%` }}><b className="t-small absolute top-0 left-[0.3em] whitespace-nowrap">threshold</b></span>
      {SCORES.map(([at, right], i) => (
        <span key={at} className="sc-drop absolute top-[1.1em] -translate-x-1/2" style={{ left: `${at}%`, ...wait(i * 60) }}>
          {marked && !right ? <Cell look="wrong" /> : <i className={cn("block size-[var(--cell)] rounded-full border-[1.5px] border-foreground", at >= THRESHOLD ? "bg-foreground" : "bg-card")} />}
        </span>
      ))}
    </div>
    <div className="t-small flex justify-between text-muted-foreground"><span>0</span><span>100</span></div>
    <div className="t-small mt-[0.3em] flex justify-between font-semibold"><Person>to a person</Person><span>accepted</span></div>
  </div>
);
export function FieldsScore({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.6em] [--cell:1.1em]">
      <Title className="!mb-0"><Code>confidence</Code>: “high” on all {CONFIDENCE.high}</Title>
      <Grid>{[...FIRST.wrong].map((_, i) => <Cell key={i} look={judged(FIRST, i)} ms={i * 6} />)}</Grid>
      <p className="t-small flex justify-center gap-[1em]"><Key look="right">read right</Key><Key look="wrong">a wrong value: {CONFIDENCE.highOnWrong}</Key></p>
    </Col>
  );
  if (at === 1) return <Col className="[--cell:0.95em]"><Scale /></Col>;
  return (
    <Col className="!gap-[0.6em] [--cell:0.95em]">
      <Scale marked />
      <p className="t-small flex justify-center"><Key look="wrong">a wrong value, known from the test</Key></p>
    </Col>
  );
}

/* ---------- what it costs ---------- */
export function FieldsCost({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <Title className="!mb-0">Input tokens, invoice {ONE.printed.invoice_number}</Title>
      <Bars of={TOKENS.image} rows={[["with the picture", TOKENS.image], ["with the text", TOKENS.text]]} />
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.6em]">
      <div className="flex justify-center gap-[0.3em]">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="sc-drop" style={wait(i * 120)}><Page className="h-[2.4em] w-[1.9em]" /></span>)}</div>
      <Down ms={700} />
      <Box on ms={800} className="flex items-center gap-[0.5em]"><InboxIcon aria-hidden="true" className="size-[1.2em]" />one batch</Box>
      <Bars of={2} ms={1000} rows={[["price of single calls", 2, "full"], ["price of the batch", 1, "half"]]} />
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      {([["requests, each with the invoice’s id", BATCH.sent, 0], ["answers, in any order", BATCH.back, 600]] as const).map(([name, list, ms], k) => (
        <div key={name} className="flex w-full flex-col items-center gap-[0.3em]">
          {k ? <Down ms={400} /> : null}
          <Small ms={ms}>{name}</Small>
          <div className="flex justify-center gap-[0.4em]">{list.map((id, i) => <Box key={id} ms={ms + i * 100} on={id === BATCH.sent[0]} className="font-mono">{id}</Box>)}</div>
        </div>
      ))}
    </Col>
  );
}

/* ---------- how many must people check ---------- */
export function FieldsPeople({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.8em]">
      {([["the sums", A.sums.n, A.sums.wrong], ["your data, after them", A.own.n, A.own.wrong]] as const).map(([name, sent, stopped], i) => (
        <div key={name} className="sc-in flex w-full flex-col gap-[0.35em] rounded-lg border bg-card px-[0.8em] py-[0.45em]" style={wait(i * 400)}>
          <p className="text-left font-semibold">{name}</p>
          <Bars of={A.sums.n} ms={i * 400} rows={[["invoices for people", sent], ["wrong bookings stopped", stopped]]} />
        </div>
      ))}
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.5em]">
      <Small>say a person gets this</Small>
      <div className="grid w-full grid-cols-2 gap-[0.6em]">
        <Box><span className="t-small block font-normal">the page</span>{PAGE_TOTAL}</Box>
        <Box ms={200}><span className="t-small block font-normal">filled in by the model</span>{SUMMED}</Box>
      </div>
      <Down ms={500} />
      <Box dashed ms={700} className="flex items-center gap-[0.5em] !text-foreground"><UserRoundIcon aria-hidden="true" className="size-[1.3em]" />“accept”</Box>
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.45em] text-left">
        <p className="t-small font-semibold">1. the page first</p>
        <p className="mt-[0.2em] flex items-center justify-between gap-[0.6em]"><span className="t-small">what total do you read?</span><span className="min-w-[5em] rounded border-[1.5px] border-control-border px-[0.4em] text-right">&nbsp;</span></p>
      </div>
      <Down ms={400} />
      <div className="sc-in w-full rounded-lg border bg-card px-[0.8em] py-[0.45em] text-left" style={wait(600)}>
        <p className="t-small font-semibold">2. then the model’s value</p>
        <p className="t-small flex justify-between gap-[0.6em] tabular-nums"><span>you read</span><b>{PAGE_TOTAL}</b></p>
        <p className="t-small flex justify-between gap-[0.6em] tabular-nums"><span>the model wrote</span><b>{SUMMED}</b></p>
      </div>
    </Col>
  );
}
