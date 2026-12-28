import { ArrowDownIcon, ArrowRightIcon, BookOpenIcon, UserRoundIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Down } from "./parts";
import { AGAIN, ALONE, BOXES, CHECKS, DELIVERY, LAYOUTS, LIKE, LOOK_ALIKE, MISSING, N, NO_DATE, NO_NUMBER, ONE, PROMPT, SETS, SHOP, THROUGH } from "./fields.data";
import { Bad, Box, Cell, Code, Col, Count, Field, Grid, ids, Invoices, judged, Key, Layouts, MARKED, money, Page, Person, Row, Sheet, Sign, Small, Sum, Two, Way, type Entry, type Spot } from "./fields-parts";
import { now, Title, wait } from "./shapes";

const A = CHECKS.first, B = CHECKS.new;
const FIRST = BOXES.first, NEW = BOXES.new, TWIN = BOXES.twin;
const T = B.twin;
const UP = Math.round(300 / T.left.n);
const { printed, shown, image: read } = ONE;
const cents = (written: string) => Math.round(Number(written.replace(/\s/g, "").replace(",", ".")) * 100);
const SUMMED = read.lines.reduce((sum, l) => sum + cents(l.amount), 0);
const FIELDS = ["supplier", "invoice_number", "date", "lines", "net", "tax", "total"];

const Fields = ({ ms = 0 }: { ms?: number }) => (
  <span className="flex flex-wrap justify-center gap-[0.25em]">
    {FIELDS.map((f, i) => <code key={f} className="sc-in rounded border bg-card px-[0.4em] font-mono text-[max(var(--smallest),0.82em)]" style={wait(ms + i * 70)}>{f}</code>)}
  </span>
);
const Model = () => <Box>model</Box>;
const Picture = () => <Page className="h-[4.6em] w-[3.4em]" />;

/* ---------- 10,000 invoices ---------- */
const CUTS = [["clean", SETS.clean], ["bad scans", SETS.scan], ["with a fault", SETS.missing + SETS.wrong]] as const;
export function FieldsTask({ at }: { at: number }) {
  if (at === 0) return (
    <Col>
      <div className="flex items-center justify-center gap-[1.2em]">
        <div className="flex flex-col items-center gap-[0.4em]">
          <span className="relative block h-[4.8em] w-[4em]">{[0, 1, 2, 3].map((i) => <span key={i} className="sc-in absolute" style={{ left: `${i * 0.25}em`, top: `${(3 - i) * 0.25}em`, ...wait(i * 120) }}><Page className="h-[4em] w-[3em]" /></span>)}</span>
          <Small>say 10,000</Small>
        </div>
        <ArrowRightIcon aria-hidden="true" className="size-[1.4em] text-muted-foreground" />
        <UserRoundIcon aria-label="a person" className="size-[3em]" />
      </div>
      <Down ms={600} />
      <div className="sc-in w-full" style={wait(700)}>
        <p className="t-small mb-[0.2em] text-left font-semibold">the books: one row for each invoice</p>
        {[0, 1, 2].map((r) => (
          <div key={r} className={cn("grid grid-cols-5 gap-[0.2em] py-[0.12em]", r === 2 && "rounded border-[1.5px] border-foreground bg-accent px-[0.2em]")}>
            {[0, 1, 2, 3, 4].map((c) => <i key={c} className={cn("block h-[0.6em] rounded-[2px]", r === 2 && c > 2 ? "border border-dashed border-muted-foreground" : "bg-track")} />)}
          </div>
        ))}
      </div>
    </Col>
  );
  if (at === 1) return (
    <Two>
      <Sheet of={ONE} full={["head", "total"]} />
      <Row title="one row for the books" ms={500} entries={[
        { name: "supplier", value: printed.supplier },
        { name: "invoice_number", value: printed.invoice_number },
        { name: "date", value: shown.date },
        { name: "lines", value: `${printed.lines.length} lines of goods` },
        { name: "net", value: money(printed.net) },
        { name: "tax", value: money(printed.tax) },
        { name: "total", value: money(printed.total) },
      ]} />
    </Two>
  );
  if (at === 2) return (
    <Way steps={[
      <div key="file" className="flex items-center gap-[0.6em]"><Picture /><Small>a PDF or a scan</Small></div>,
      <Box key="ocr">parsing or OCR</Box>,
      <Box key="text" className="font-mono !font-normal">text</Box>,
      <Model key="model" />,
      <Fields key="fields" ms={1200} />,
    ]} />
  );
  if (at === 3) return (
    <Way steps={[
      <div key="file" className="flex items-center gap-[0.6em]"><Picture /><Small>a picture of the page</Small></div>,
      <Model key="model" />,
      <Fields key="fields" ms={700} />,
    ]} />
  );
  if (at === 4) return (
    <Col className="!gap-[0.35em]">
      <Box>file</Box><Down ms={150} />
      <Box ms={250}>model</Box><Down ms={400} />
      <Box ms={500}>fields</Box><Down ms={650} />
      <Box on ms={750}>checks in code</Box>
      <div className="grid w-full grid-cols-2 gap-[0.8em]">
        <div className="flex flex-col items-center gap-[0.3em]"><Down ms={900} /><Box ms={1000} className="flex items-center gap-[0.4em]"><BookOpenIcon aria-hidden="true" className="size-[1.1em]" />booked</Box><Small ms={1100}>it passes</Small></div>
        <div className="flex flex-col items-center gap-[0.3em]"><Down ms={900} /><Box ms={1000}><Person>a person looks</Person></Box><Small ms={1100}>it fails</Small></div>
      </div>
    </Col>
  );
  if (at === 6) return (
    <Col className="!max-w-[44em] !gap-[0.4em] !text-[1em]">
      {/* The text is too long for a phone, so the lines for the single fields show on a laptop only. */}
      <div className="w-full rounded-lg border bg-card px-[0.8em] py-[0.5em] text-left">
        {PROMPT.split("\n").map((l, i, all) => (
          <Fragment key={l}>
            {l.startsWith("- ") && !all[i - 1]!.startsWith("- ") ? <p className="t-small my-[0.3em] rounded border border-dashed border-muted-foreground px-[0.4em] text-muted-foreground min-[900px]:hidden">{all.filter((x) => x.startsWith("- ")).length} lines say what each field means</p> : null}
            <p className={cn("t-small font-mono", l.startsWith("- ") && "max-[899px]:hidden")}>{l}</p>
          </Fragment>
        ))}
      </div>
      <Small>the schema of the fields follows it · temperature 0 · thinking off</Small>
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">{N} invoices, made by a program</Title>
      <div className="flex items-start justify-center gap-[0.8em] [--cell:1em]">
        <div className="flex flex-col gap-[0.18em]">
          {/* Each name stands beside its own rows of ten, so it has the height of those rows. */}
          {CUTS.map(([name, n]) => (
            <p key={name} className="flex items-center justify-end" style={{ height: `${(n / 10) * 1.18 - 0.18}em` }}>
              <span className="t-small text-right leading-none"><b>{n}</b> {name}</span>
              <span className="ml-[0.4em] h-full w-[0.4em] border-y-[1.5px] border-r-[1.5px] border-foreground" />
            </p>
          ))}
        </div>
        <Grid>{[...FIRST.set].map((_, i) => <Cell key={i} id={`first-${i}`} look="page" ms={i * 8} />)}</Grid>
      </div>
      <Layouts n={LAYOUTS} />
      <Small className="text-center">in {LAYOUTS} layouts</Small>
    </Col>
  );
}

/* ---------- an invoice checks itself ---------- */
const lineOf = (i: number) => {
  const w = read.lines[i]!, p = printed.lines[i]!;
  return (
    <>
      {w.quantity === p.quantity ? w.quantity : <Bad>{w.quantity}</Bad>} × {cents(w.unit_price) === p.unit_price ? money(p.unit_price) : <Bad>{money(cents(w.unit_price))}</Bad>} = {cents(w.amount) === p.amount ? money(p.amount) : <Bad>{money(cents(w.amount))}</Bad>}
    </>
  );
};
const LINES = read.lines.map((_, i) => i);
/** The places on the sheet of the values that the model got wrong. */
const WRONG_SPOTS: Spot[] = LINES.flatMap((i) => {
  const w = read.lines[i]!, p = printed.lines[i]!;
  return [...(w.quantity === p.quantity ? [] : [`q${i + 1}` as const]), ...(cents(w.unit_price) === p.unit_price ? [] : [`p${i + 1}` as const]), ...(cents(w.amount) === p.amount ? [] : [`a${i + 1}` as const])];
});
/** The sheet keeps its top edge while the sums and rows beside it grow. */
const SAME = "min-[900px]:min-h-[25em] min-[900px]:max-w-[42em] min-[900px]:content-start min-[900px]:text-[1.2em] min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]";
const ALL_SUMS = {
  lines: <Sum ok ms={200}>each line: Qty × Price = Amount</Sum>,
  net: <Sum ok ms={600}>the {printed.lines.length} amounts add up to Net</Sum>,
  total: <Sum ok ms={1000}>Net + VAT = Amount due</Sum>,
};
const WroteRow = ({ entries }: { entries: Entry[] }) => <Row title="the model wrote" short entries={entries} />;
export function FieldsSums({ at }: { at: number }) {
  if (at <= 1) return (
    <Two className={SAME}>
      <Sheet of={ONE} full={at ? ["lines", "net", "tax", "total"] : undefined} notes={at ? ALL_SUMS : undefined} />
      <Box dashed className="max-[899px]:hidden">the row that the model wrote<span className="t-small block">not looked at yet</span></Box>
    </Two>
  );
  if (at === 2) return (
    <Two className={SAME}>
      <Sheet of={ONE} full={["line1"]} marked={WRONG_SPOTS.filter((s) => s.endsWith("1"))} notes={{ lines: <Sum ok>{printed.lines[0]!.quantity} × {money(printed.lines[0]!.unit_price)} = {money(printed.lines[0]!.amount)}</Sum> }} />
      <WroteRow entries={[{ name: "line 1", value: lineOf(0), lit: true }, ...LINES.slice(1).map((i) => ({ name: `line ${i + 1}`, value: "…", off: true }))]} />
    </Two>
  );
  if (at === 3) return (
    <Two className={SAME}>
      <Sheet of={ONE} full={["lines"]} marked={WRONG_SPOTS} />
      <div className="flex w-full flex-col gap-[0.35em]">
        <WroteRow entries={LINES.map((i) => ({ name: `line ${i + 1}`, value: lineOf(i), lit: true, note: <Sign ok ms={600 + i * 150} /> }))} />
        <p className="t-small flex flex-wrap gap-x-[0.8em] text-left"><span><Sign ok={false} /> not on the page</span><span><Sign ok /> the line’s own sum fits</span></p>
      </div>
    </Two>
  );
  if (at === 4) return (
    <Two className={SAME}>
      <Sheet of={ONE} full={["net"]} marked={["net"]} />
      <div className="w-full rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.8em] py-[0.45em] text-left tabular-nums">
        <p className="t-small font-semibold">the model’s amounts</p>
        {read.lines.map((l, i) => <p key={i} className="sc-fade t-small text-right" style={wait(i * 120)}>{money(cents(l.amount))}</p>)}
        <p {...now(true)} className="sc-in mt-[0.2em] border-t-[1.5px] border-foreground pt-[0.1em] text-right font-bold" style={wait(700)}>{money(SUMMED)}</p>
        <p {...now(true)} className="sc-in flex justify-between font-semibold" style={wait(1000)}><span>the net it read</span><span>{money(cents(read.net))}</span></p>
        <Sum ok={false} ms={1200} className="mt-[0.3em]">the two differ</Sum>
      </div>
    </Two>
  );
  return (
    <Two className={SAME}>
      <Sheet of={ONE} full={["lines", "net", "tax", "total"]} notes={ALL_SUMS} />
      <div className="flex w-full flex-col gap-[0.4em] max-[899px]:hidden">
        <p className="t-small text-left font-semibold">in our {N} invoices, wrong reads that this check alone found</p>
        {([["each line", ALONE.line], ["the lines against the net", ALONE.net], ["net plus tax against the total", ALONE.total]] as const).map(([name, n], i) => <Box key={name} ms={i * 150} className="flex justify-between gap-[0.6em] text-left"><span>{name}</span><b>{n}</b></Box>)}
      </div>
    </Two>
  );
}

/** The counts over the invoices that stay: what passed the sums, and what is accepted after our own data. */
const Passed = ({ of, accepted }: { of: typeof A; accepted?: boolean }) => (
  <>
    passed the sums: {of.afterSums.n},<br />{of.afterSums.wrong} of them wrong
    {accepted ? <span className="mt-[0.2em] block">accepted: {of.accepted.n},<br />{of.accepted.wrong} of them wrong</span> : null}
  </>
);

/* ---------- what no sum sees ---------- */
/** The invoice with no number, in its own layout. */
const Plain = () => {
  const { printed: p, shown: s } = NO_NUMBER;
  return (
    <div role="group" aria-label={`Invoice of ${p.supplier} with no invoice number`} className="w-full rounded-sm border border-control-border bg-card px-[0.8em] py-[0.6em] text-left text-[0.86em] leading-snug">
      <div className="flex justify-between gap-[0.6em]"><p className="font-bold">{p.supplier}</p><p className="text-[1.3em] leading-none font-bold">INVOICE</p></div>
      <div className="mt-[0.4em] ml-auto w-fit">
        <p>Invoice date: {s.date}</p>
        <p {...now(true)}><span className={MARKED}>Your order: {s.order}</span></p>
        <p>Due date: {s.due}</p>
      </div>
      <table className="mt-[0.4em] w-full border-y tabular-nums"><thead><tr className="border-b font-semibold"><th className="text-left">Item</th><th className="text-right">Qty</th><th className="pl-[0.6em] text-right">Amount</th></tr></thead><tbody>{p.lines.map((l) => <tr key={l.description}><td>{l.description}</td><td className="text-right">{l.quantity}</td><td className="pl-[0.6em] text-right">{money(l.amount)}</td></tr>)}</tbody></table>
      <p className="mt-[0.3em] text-right tabular-nums">Net {money(p.net)} · VAT {money(p.tax)} · <b>Total {money(p.total)}</b></p>
    </div>
  );
};
export function FieldsNosum({ at }: { at: number }) {
  if (at === 0) {
    const { net, delivery, tax, total } = DELIVERY;
    return (
      <Col className="!gap-[0.45em]">
        <div className="w-full rounded-sm border border-control-border bg-card px-[0.8em] py-[0.4em] text-left tabular-nums">
          <p className="t-small text-muted-foreground">say an invoice with delivery</p>
          {([["Net", net], ["Delivery", delivery], ["VAT", tax], ["Total", total]] as const).map(([name, v]) => <p key={name} className={cn("flex justify-between", name === "Delivery" && MARKED, name === "Total" && "border-t font-bold")}><span>{name}</span><span>{money(v)}</span></p>)}
        </div>
        <Box ms={400} className="flex w-full items-center justify-between gap-[0.6em] tabular-nums"><span>net + tax = {money(net + tax)}</span><Sign ok={false} ms={600} /></Box>
        <Box on ms={800} className="flex w-full items-center justify-between gap-[0.6em] tabular-nums"><span>net + delivery + tax = {money(net + delivery + tax)}</span><Sign ok ms={1000} /></Box>
        <Small ms={900}>with a field for delivery, the sum fits</Small>
      </Col>
    );
  }
  if (at === 1) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">After the sums and <Code>null</Code></Title>
      <Invoices prefix="first" box={FIRST} look={(i) => judged(FIRST, i)} stays={<Passed of={A} />}
        sent={[{ name: <>a sum fails: <b>{A.sums.n}</b></>, flags: FIRST.sums, fresh: true }]} />
      <p className="t-small flex justify-center gap-[1em]"><Key look="right">read right</Key><Key look="wrong">a wrong value</Key></p>
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.6em]">
      <Title className="!mb-0">The same page, read again</Title>
      <Count name="wrong values that came back" n={AGAIN.same} of={AGAIN.wrongValues} ms={300} />
    </Col>
  );
  return (
    <Two>
      <Plain />
      <Row title="the model’s row" ms={400} entries={[
        { name: "supplier", value: NO_NUMBER.image.supplier },
        { name: "invoice_number", value: <b className="rounded-[0.2em] border-[1.5px] border-dashed border-muted-foreground px-[0.8em]">?</b>, lit: true },
        { name: "date", value: NO_NUMBER.image.date },
      ]} />
    </Two>
  );
}

/* ---------- ask your own data ---------- */
const List = ({ name, items, mark, ms }: { name: string; items: string[]; mark?: string; ms: number }) => (
  <div className="sc-in w-full rounded-lg border bg-card px-[0.7em] py-[0.3em] text-left" style={wait(ms)}>
    <p className="t-small font-semibold">{name}</p>
    <p className="t-small">{items.map((item, i) => <Fragment key={item}>{i ? " · " : ""}<span className={item === mark ? MARKED : undefined}>{item}</span></Fragment>)}</p>
  </div>
);
const Ask3 = ({ q, value, against, answer, ms }: { q: string; value: string; against: ReactNode; answer: "yes" | "no"; ms: number }) => (
  <div className="sc-in w-full rounded-lg border bg-card px-[0.7em] py-[0.3em] text-left" style={wait(ms)}>
    <p className="flex justify-between gap-[0.6em] font-semibold"><span>{q}</span><span className="flex shrink-0 items-center gap-[0.3em]">{answer}<Sign ok ms={ms + 250} /></span></p>
    <p className="t-small"><b className="font-mono">{value}</b> {against}</p>
  </div>
);
const QUESTIONS = ["Is the supplier on our list?", "Is the number one of our order numbers?", "Does it have this supplier’s form?"];
const Written = ({ second }: { second?: boolean }) => (
  <div className="w-full rounded-sm border border-control-border bg-card px-[0.8em] py-[0.35em] text-left">
    <p className="t-small font-semibold">set 1, written down first</p>
    {QUESTIONS.map((q) => <p key={q} className="t-small">{q}</p>)}
    <p className={cn("t-small mt-[0.2em] border-t pt-[0.2em] font-semibold", second && MARKED)}>set 2: two more fields, and the same day</p>
  </div>
);
const newSent = (fresh: boolean) => [
  { name: <>a sum fails: <b>{B.sums.n}</b></>, flags: NEW.sums, fresh },
  { name: <>our data: <b>{B.own.n}</b></>, flags: NEW.own, fresh },
];
export function FieldsOwn({ at }: { at: number }) {
  if (at === 0) return (
    <Two>
      <Row title="a read" entries={[
        { name: "supplier", value: NO_NUMBER.image.supplier },
        { name: "invoice_number", value: NO_NUMBER.image.invoice_number, lit: true, wrong: true },
        { name: "total", value: NO_NUMBER.image.total },
      ]} />
      <div className="flex w-full flex-col gap-[0.4em]">
        <Small className="text-left font-semibold">the shop knows</Small>
        <List name="our suppliers" items={[...SHOP.suppliers.slice(0, 3).map((s) => s.name), "…"]} ms={300} />
        <List name="our order numbers" items={[...SHOP.orders, "…"]} mark={NO_NUMBER.image.invoice_number} ms={500} />
        <List name="earlier invoice numbers of Nordholm" items={[...SHOP.earlier, "…"]} ms={700} />
      </div>
    </Two>
  );
  if (at === 1) return (
    <Col className="!gap-[0.45em]">
      <Ask3 answer="yes" q={QUESTIONS[0]!} value={printed.supplier} against="is on the list of suppliers" ms={0} />
      <Ask3 answer="no" q={QUESTIONS[1]!} value={printed.invoice_number} against={<>is not in {SHOP.orders.slice(0, 2).join(", ")}, …</>} ms={300} />
      <Ask3 answer="yes" q={QUESTIONS[2]!} value={printed.invoice_number} against="has two letters, a hyphen and five digits" ms={600} />
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">After our own data</Title>
      <Invoices prefix="first" box={FIRST} look={(i) => judged(FIRST, i)} stays={<Passed of={A} accepted />}
        sent={[{ name: <>a sum fails: <b>{A.sums.n}</b></>, flags: FIRST.sums }, { name: <>our data: <b>{A.own.n}</b></>, flags: FIRST.own, fresh: true }]} />
      <p className="t-small flex justify-center gap-[1em]"><Key look="right">read right</Key><Key look="wrong">a wrong value</Key></p>
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.5em]">
      <div className="flex justify-center gap-[1em]">
        {["first time", "again"].map((name, i) => (
          <div key={name} className="sc-in flex flex-col items-center gap-[0.2em]" style={wait(i * 300)}>
            <div className={cn("rounded-sm border border-control-border bg-card px-[0.6em] py-[0.3em] text-left", i === 1 && "border-dashed")}><p className="t-small">{printed.supplier}</p><p className="t-small font-mono">{printed.invoice_number}</p></div>
            <Small>{name}</Small>
          </div>
        ))}
      </div>
      <Down ms={500} />
      <div className="sc-in w-full rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.7em] py-[0.35em] text-left" style={wait(600)}>
        <p className="t-small flex items-center gap-[0.4em] font-semibold"><BookOpenIcon aria-hidden="true" className="size-[1.1em]" />already in the books</p>
        <p {...now(true)} className="t-small rounded bg-accent px-[0.3em] font-semibold">{printed.supplier} · <span className="font-mono">{printed.invoice_number}</span></p>
      </div>
      <Box ms={900} className="flex items-center gap-[0.4em]"><Sign ok={false} ms={1100} />the second copy stops</Box>
    </Col>
  );
  return (
    <Col className="!gap-[0.5em]">
      <Box className="flex w-full items-center justify-between gap-[0.5em]"><span>a known supplier, its form</span><span className="flex items-center gap-[0.3em]"><Sign ok />passes</span></Box>
      <Box ms={250} className="flex w-full items-center justify-between gap-[0.5em]"><span>a new supplier or form</span><Person>a person</Person></Box>
      <p className="t-small sc-fade mt-[0.4em]" style={wait(500)}>right invoices that the questions stopped: <b>{A.own.right}</b></p>
    </Col>
  );
}

/* ---------- what still gets through ---------- */
export function FieldsMissing({ at }: { at: number }) {
  if (at === 0) return (
    <Col className="!gap-[0.4em] [--cell:0.62em]">
      <Written />
      <Down ms={300} />
      <p className="t-small sc-fade font-semibold" style={wait(400)}>then 100 new invoices</p>
      <Grid cols={20}>{[...NEW.set].map((_, i) => <Cell key={i} id={`new-${i}`} look="page" ms={500 + i * 6} />)}</Grid>
      <Down ms={1100} />
      <Box ms={1200}>model</Box>
    </Col>
  );
  if (at === 1) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">The new invoices</Title>
      <Invoices prefix="new" box={NEW} look={(i) => judged(NEW, i)} stays={<Passed of={B} accepted />} sent={newSent(true)} />
      <p className="t-small flex justify-center gap-[1em]"><Key look="right">read right</Key><Key look="wrong">a wrong value</Key></p>
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.45em]">
      <Title className="!mb-0">{NO_DATE.length} with no date printed</Title>
      {NO_DATE.map((d, i) => (
        <div key={i} className="sc-in grid w-full grid-cols-2 items-center gap-[0.6em] text-left" style={wait(i * 250)}>
          <div className="rounded-sm border border-control-border bg-card px-[0.5em] py-[0.2em]">
            <p className="t-small text-muted-foreground">page: no date</p>
            <p className="t-small">Due {d.due}</p>
          </div>
          <div className="flex items-center justify-between gap-[0.3em] rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.5em] py-[0.2em]">
            <p className="t-small"><span className="block font-mono text-muted-foreground">date</span>{d.date}</p>
            <Sign ok={false} />
          </div>
        </div>
      ))}
      <Small>left: the page · right: what the model wrote</Small>
    </Col>
  );
  if (at === 6) return (
    <Col className="!gap-[0.4em] [--cell:0.62em]">
      <Written second />
      <Down ms={300} />
      <p className="t-small sc-fade font-semibold" style={wait(400)}>the same 100, read again</p>
      <Grid cols={20}>{[...NEW.set].map((_, i) => <Cell key={i} look="page" ms={500 + i * 6} />)}</Grid>
      <Down ms={1100} />
      <Box ms={1200}>model, with two more fields</Box>
    </Col>
  );
  if (at === 5) return (
    <Col className="!gap-[0.45em]">
      <Title className="!mb-0">New invoices, with two fields</Title>
      <Invoices prefix="twin" box={TWIN} look={(i) => judged(TWIN, i)} stays={<>accepted: {T.left.n},<br />{T.left.wrong} of them wrong</>}
        sent={[{ name: <>a sum fails: <b>{T.sums.n}</b></>, flags: TWIN.sums }, { name: <>our data: <b>{T.own.n}</b></>, flags: TWIN.own }, { name: <>the same day: <b>{T.sameDay.n}</b></>, flags: TWIN.same, fresh: true }]} />
      <p className="t-small flex justify-center gap-[1em]"><Key look="right">read right</Key><Key look="wrong">a wrong value</Key></p>
    </Col>
  );
  if (at === 3) {
    const r = LOOK_ALIKE.noDate;
    return (
      <Col className="!gap-[0.35em]">
        <Small className="self-start font-semibold">the schema has two more fields</Small>
        <Field name="invoice_number" value={r.invoice_number} />
        <Field name="order_number" value={r.order_number} lit ms={200} />
        <Field name="date" value={r.date} wrong ms={400} />
        <Field name="due_date" value={r.due_date} lit ms={600} />
        <Small>this page prints no invoice date</Small>
      </Col>
    );
  }
  const r = LOOK_ALIKE.noDate;
  return (
    <Col className="!gap-[0.6em]">
      <div {...now(true)} className="relative grid w-full grid-cols-[1fr_auto_1fr] items-center gap-[0.4em]">
        <Box><span className="t-small block font-mono font-normal">date</span>{r.date}</Box>
        <b className="sc-stamp text-[1.8em] leading-none" style={wait(500)}><span aria-hidden="true">=</span><span className="sr-only">is the same as</span></b>
        <Box><span className="t-small block font-mono font-normal">due_date</span>{r.due_date}</Box>
      </div>
      <Person className="t-small sc-fade">code sends it to a person</Person>
      <Count name="the same day, on pages with no date" n={LIKE.sameDay} of={MISSING.dates} ms={700} />
    </Col>
  );
}

/* ---------- the sample ---------- */
/** An accepted invoice is in no group that was sent to a person. */
const stopped = (i: number) => TWIN.sums[i] === "1" || TWIN.own[i] === "1" || TWIN.same[i] === "1";
const Accepted = ({ picked }: { picked?: boolean }) => (
  <Invoices prefix="twin" box={TWIN} look={() => "page"} empty={stopped} stays={<>accepted: {T.left.n}</>}
    sent={picked ? [{ name: <>the sample: <b>{ids(TWIN.sample).length}</b></>, flags: TWIN.sample, fresh: true }] : []} person="a person checks" />
);
export function FieldsSample({ at }: { at: number }) {
  if (at <= 1) return (
    <Col className="!gap-[0.6em]">
      <Title className="!mb-0">{at ? "Chance picks some of the accepted" : "The accepted new invoices"}</Title>
      <Accepted picked={at === 1} />
      {at ? <Small>one draw of {ids(TWIN.sample).length}, by chance</Small> : <Person className="t-small">a person has seen none of them yet</Person>}
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.6em] [--cell:0.8em]">
      <Title className="!mb-0">{T.left.n} accepted, none wrong</Title>
      <Grid cols={23}>{Array.from({ length: T.left.n }, (_, i) => <Cell key={i} look="right" ms={i * 6} />)}</Grid>
      <p className="t-small flex items-center gap-[0.35em]"><Sign ok />none wrong</p>
      <Down ms={700} />
      <Box dashed ms={800}>the next invoices, that nobody has seen<span className="block">up to about {UP} in 100 wrong</span></Box>
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.6em]">
      <Title className="!mb-0">Rule of three</Title>
      <p className="t-small">none of <b>n</b> checked is wrong</p>
      <Down ms={200} />
      <Box ms={400}>up to about 3 ÷ n can still be wrong</Box>
      <Down ms={700} />
      <Box on ms={900} className="tabular-nums">n = {T.left.n}: 3 ÷ {T.left.n} ≈ {UP} in 100</Box>
    </Col>
  );
  return (
    <Col className="!gap-[0.4em] [--cell:1.3em]">
      <Small>say a sample with several wrong ones</Small>
      <Grid>{Array.from({ length: 10 }, (_, i) => <Cell key={i} look={[2, 5, 8].includes(i) ? "wrong" : "right"} ms={i * 50} />)}</Grid>
      <Down ms={600} />
      <Box on ms={700}>make the checks stricter</Box>
      <Small ms={900}>then the next invoices go through them</Small>
      <div className="sc-in mt-[0.6em] flex w-full items-center justify-center gap-[0.6em]" style={wait(1100)}>
        <Box>a new supplier’s first invoices</Box><ArrowRightIcon aria-hidden="true" className="size-[1.2em] shrink-0" /><Person>a person</Person>
      </div>
    </Col>
  );
}

/* ---------- the whole picture ---------- */
const READ = THROUGH.image;
/** One box on the way. It shows only its name before the invoice gets there, and on a phone also after. */
const Stage = ({ name, at, when, children, className }: { name: ReactNode; at: number; when: number; children?: ReactNode; className?: string }) => (
  <div {...now(at === when)} className={cn("flex w-full min-w-0 flex-col gap-[0.15em] rounded-lg border-[1.5px] px-[0.6em] py-[0.3em] text-left", at === when ? "border-foreground bg-accent" : at > when ? "border-muted-foreground bg-card" : "border-dashed border-muted-foreground text-muted-foreground", className)}>
    <p className="font-semibold">{name}</p>
    {at >= when && children ? <div className={cn("t-small flex flex-col tabular-nums", at === when ? "sc-fade" : "max-[899px]:hidden")}>{children}</div> : null}
  </div>
);
const Passes = ({ children }: { children: ReactNode }) => <p className="flex items-center justify-between gap-[0.5em]"><span>{children}</span><Sign ok /></p>;
const Arrow = () => (
  <>
    <ArrowRightIcon aria-hidden="true" className="size-[1.1em] shrink-0 text-muted-foreground max-[899px]:hidden" />
    <ArrowDownIcon aria-hidden="true" className="size-[0.9em] shrink-0 self-center text-muted-foreground min-[900px]:hidden" />
  </>
);
export function FieldsWhole({ at }: { at: number }) {
  return (
    <div className="mx-auto flex w-full max-w-[68em] flex-col items-stretch gap-[0.15em] min-[900px]:flex-row min-[900px]:items-center min-[900px]:justify-center min-[900px]:gap-[0.5em] min-[900px]:text-[1.15em]">
      <div className="flex items-center justify-center gap-[0.4em] min-[900px]:flex-col"><Page className="h-[2.4em] w-[1.9em] min-[900px]:h-[4em] min-[900px]:w-[3em]" /><span className="t-small">an invoice</span></div>
      <Arrow />
      <Stage name="the model" at={at} when={0} className="min-[900px]:flex-1">
        <p>{READ.supplier}</p>
        <p className="font-mono">{READ.invoice_number}</p>
        <p>total {READ.total}</p>
      </Stage>
      <Arrow />
      <Stage name="checks on the row" at={at} when={1} className="min-[900px]:flex-[1.5]">
        <Passes>{READ.lines.map((l) => l.amount).join(" + ")} = {READ.net}</Passes>
        <Passes>{READ.net} + {READ.tax} = {READ.total}</Passes>
        <Passes>date and due date differ</Passes>
      </Stage>
      <Arrow />
      <Stage name="your own data" at={at} when={2} className="min-[900px]:flex-[1.15]">
        <Passes>the supplier is listed</Passes>
        <Passes>{READ.invoice_number} has its form</Passes>
      </Stage>
      <Arrow />
      <div className="grid w-full grid-cols-2 items-start gap-[0.4em] min-[900px]:flex min-[900px]:w-auto min-[900px]:flex-1 min-[900px]:flex-col min-[900px]:items-stretch">
        <Stage name={<Person>a person</Person>} at={at} when={3}><p>if a check fails</p></Stage>
        <Stage name={<span className="flex items-center gap-[0.35em]"><BookOpenIcon aria-hidden="true" className="size-[1.1em]" />booked</span>} at={at} when={3}><Passes>this one</Passes></Stage>
        <ArrowDownIcon aria-hidden="true" className="size-[1.1em] self-center text-muted-foreground max-[899px]:hidden" />
        <Stage name="a sample" at={at} when={4} className="max-[899px]:col-start-2"><p>a person checks some booked ones</p></Stage>
      </div>
    </div>
  );
}
