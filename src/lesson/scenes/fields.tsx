import { ArrowRightIcon, BookOpenIcon, UserRoundIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Down } from "./parts";
import { ALONE, BOXES, CHECKS, DELIVERY, LAYOUTS, LEFT_EMPTY, LIKE, LOOK_ALIKE, MISSING, N, NAMED, NO_DATE, NO_NUMBER, ONE, PROMPT, SETS, SHOP } from "./fields.data";
import { Bad, Box, Cell, Code, Col, Grid, ids, Invoices, judged, Key, money, Page, Person, Row, Sheet, Sign, Small, Sum, Two, Way, type Entry, type Spot } from "./fields-parts";
import { now, Title, wait } from "./shapes";

const A = CHECKS.first, B = CHECKS.new;
const FIRST = BOXES.first, NEW = BOXES.new;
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
      <div className="flex justify-center gap-[0.4em]">
        {Array.from({ length: LAYOUTS }, (_, i) => (
          <Page key={i} className="h-[2.8em] w-[2.2em]">
            <i className={cn("h-[0.18em] rounded-full bg-muted-foreground", ["w-2/3", "w-1/2 self-center", "w-1/3", "w-full", "w-1/2", "w-2/3 self-end"][i])} />
            <i className={cn("rounded-[1px] bg-track", ["h-[0.9em]", "h-[0.5em]", "h-[1.1em] w-2/3 self-end", "h-[0.18em]", "h-[0.6em] w-1/2 self-end", "h-[0.4em]"][i])} />
            <i className="h-[0.18em] rounded-full bg-track" />
          </Page>
        ))}
      </div>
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
const SAME = "min-[900px]:min-h-[30em] min-[900px]:content-start";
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
        <p className="t-small text-left max-[899px]:hidden"><Sign ok={false} /> not on the page <span className="ml-[0.8em]"><Sign ok /> the line’s own sum fits</span></p>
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
        <p className="t-small text-left font-semibold">wrong invoices that this check alone found</p>
        {([["each line", ALONE.line], ["the lines against the net", ALONE.net], ["net plus tax against the total", ALONE.total]] as const).map(([name, n], i) => <Box key={name} ms={i * 150} className="flex justify-between gap-[0.6em] text-left"><span>{name}</span><b>{n}</b></Box>)}
      </div>
    </Two>
  );
}

/* ---------- what no sum sees ---------- */
/** The invoice with no number, in its own layout. */
const Plain = () => {
  const { printed: p, shown: s } = NO_NUMBER;
  return (
    <div role="group" aria-label={`Invoice of ${p.supplier} with no invoice number`} className="w-full rounded-sm border border-control-border bg-card px-[0.8em] py-[0.6em] text-left text-[0.86em] leading-snug">
      <div className="flex justify-between gap-[0.6em]"><p className="font-bold">{p.supplier}</p><p className="text-[1.3em] leading-none font-bold">INVOICE</p></div>
      <div className="mt-[0.4em] ml-auto w-fit">
        <p>Invoice date: {s.date}</p>
        <p {...now(true)} className="my-[0.15em] rounded-[0.2em] font-bold outline-2 outline-offset-1 outline-foreground outline-dashed">Your order: {s.order}</p>
        <p>Due date: {s.due}</p>
      </div>
      <table className="mt-[0.4em] w-full border-y tabular-nums"><tbody>{p.lines.map((l) => <tr key={l.description}><td>{l.description}</td><td className="text-right">{l.quantity}</td><td className="pl-[0.6em] text-right">{money(l.amount)}</td></tr>)}</tbody></table>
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
          {([["Net", net], ["Delivery", delivery], ["VAT", tax], ["Total", total]] as const).map(([name, v]) => <p key={name} className={cn("flex justify-between", name === "Delivery" && "rounded-[0.2em] font-bold outline-2 outline-dashed outline-foreground", name === "Total" && "border-t font-bold")}><span>{name}</span><span>{money(v)}</span></p>)}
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
      <Invoices prefix="first" box={FIRST} look={(i) => judged(FIRST, i)} stays={<>passed: {A.afterSums.n}<br />wrong: {A.afterSums.wrong}</>}
        sent={[{ name: <>a sum fails: <b>{A.sums.n}</b></>, flags: FIRST.sums, fresh: true }]} />
      <p className="t-small flex justify-center gap-[1em]"><Key look="right">read right</Key><Key look="wrong">a wrong value</Key></p>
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
const List = ({ name, items, ms }: { name: string; items: string[]; ms: number }) => (
  <div className="sc-in w-full rounded-lg border bg-card px-[0.7em] py-[0.3em] text-left" style={wait(ms)}>
    <p className="t-small font-semibold">{name}</p>
    <p className="t-small">{items.join(" · ")}</p>
  </div>
);
const Ask3 = ({ q, value, against, ms }: { q: string; value: string; against: ReactNode; ms: number }) => (
  <div className="sc-in w-full rounded-lg border bg-card px-[0.7em] py-[0.3em] text-left" style={wait(ms)}>
    <p className="flex justify-between gap-[0.6em] font-semibold"><span>{q}</span><Sign ok ms={ms + 250} /></p>
    <p className="t-small"><b className="font-mono">{value}</b> {against}</p>
  </div>
);
const QUESTIONS = ["Is the supplier on our list?", "Is the number one of our order numbers?", "Does it have this supplier’s form?"];
const newSent = (fresh: boolean) => [
  { name: <>a sum fails: <b>{B.sums.n}</b></>, flags: NEW.sums, fresh },
  { name: <>our data: <b>{B.own.n}</b></>, flags: NEW.own, fresh },
];
export function FieldsOwn({ at }: { at: number }) {
  if (at === 0) return (
    <Two>
      <Row title="a read" entries={[
        { name: "supplier", value: NO_NUMBER.image.supplier },
        { name: "invoice_number", value: NO_NUMBER.image.invoice_number, lit: true },
        { name: "total", value: NO_NUMBER.image.total },
      ]} />
      <div className="flex w-full flex-col gap-[0.4em]">
        <Small className="text-left font-semibold">the shop knows</Small>
        <List name="our suppliers" items={[...SHOP.suppliers.slice(0, 3).map((s) => s.name), "…"]} ms={300} />
        <List name="our order numbers" items={[...SHOP.orders, "…"]} ms={500} />
        <List name="earlier invoice numbers of Nordholm" items={[...SHOP.earlier, "…"]} ms={700} />
      </div>
    </Two>
  );
  if (at === 1) return (
    <Col className="!gap-[0.45em]">
      <Ask3 q={QUESTIONS[0]!} value={printed.supplier} against="is on the list of suppliers" ms={0} />
      <Ask3 q={QUESTIONS[1]!} value={printed.invoice_number} against={<>is not in {SHOP.orders.slice(0, 2).join(", ")}, …</>} ms={300} />
      <Ask3 q={QUESTIONS[2]!} value={printed.invoice_number} against="has two letters, a hyphen and five digits" ms={600} />
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">After our own data</Title>
      <Invoices prefix="first" box={FIRST} look={(i) => judged(FIRST, i)} stays={<>accepted: {A.accepted.n}<br />wrong: {A.accepted.wrong}</>}
        sent={[{ name: <>a sum fails: <b>{A.sums.n}</b></>, flags: FIRST.sums }, { name: <>our data: <b>{A.own.n}</b></>, flags: FIRST.own, fresh: true }]} />
      <p className="t-small flex justify-center gap-[1em]"><Key look="right">read right</Key><Key look="wrong">a wrong value</Key></p>
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.4em] [--cell:0.62em]">
      <div className="w-full rounded-sm border border-control-border bg-card px-[0.8em] py-[0.35em] text-left">
        <p className="t-small font-semibold">written down first</p>
        {QUESTIONS.map((q) => <p key={q} className="t-small">{q}</p>)}
      </div>
      <Down ms={300} />
      <p className="t-small sc-fade font-semibold" style={wait(400)}>then 100 new invoices</p>
      <Grid cols={20}>{[...NEW.set].map((_, i) => <Cell key={i} id={`new-${i}`} look="page" ms={500 + i * 6} />)}</Grid>
      <Down ms={1100} />
      <Box ms={1200}>model</Box>
    </Col>
  );
  if (at === 4) return (
    <Col className="!gap-[0.5em]">
      <Title className="!mb-0">The new invoices</Title>
      <Invoices prefix="new" box={NEW} look={(i) => judged(NEW, i)} stays={<>accepted: {B.accepted.n}<br />wrong: {B.accepted.wrong}</>} sent={newSent(true)} />
      <p className="t-small flex justify-center gap-[1em]"><Key look="right">read right</Key><Key look="wrong">a wrong value</Key></p>
    </Col>
  );
  if (at === 5) return (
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
    <Col className="!gap-[0.5em]">
      <Box className="flex w-full items-center justify-between gap-[0.5em]"><span>a known supplier, its form</span><span className="flex items-center gap-[0.3em]"><Sign ok />passes</span></Box>
      <Box ms={250} className="flex w-full items-center justify-between gap-[0.5em]"><span>a new supplier or form</span><Person>a person</Person></Box>
      <table className="sc-fade t-small mt-[0.3em] w-full text-right tabular-nums" style={wait(500)}>
        <caption className="text-left font-semibold">wrong invoices that each question found</caption>
        <thead><tr className="text-muted-foreground"><th className="text-left font-medium">question</th><th className="font-medium">first {N}</th><th className="font-medium">new 100</th></tr></thead>
        <tbody>
          {(["supplier", "order", "form"] as const).map((k) => (
            <tr key={k} {...now(k === "form")} className={cn("border-t", k === "form" && "bg-accent font-bold")}><td className="text-left">{k === "supplier" ? "supplier on our list" : k === "order" ? "one of our order numbers" : "the form of the number"}</td><td>{A.parts[k].n}</td><td>{B.parts[k].n}</td></tr>
          ))}
          <tr className="border-t-[1.5px] border-foreground font-semibold"><td className="text-left">all three</td><td>{A.own.n}</td><td>{B.own.n}</td></tr>
        </tbody>
      </table>
    </Col>
  );
  return (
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
}

/* ---------- what still gets through ---------- */
const Count = ({ name, n, of, ms = 0 }: { name: ReactNode; n: number; of: number; ms?: number }) => (
  <div className="sc-fade w-full text-left" style={wait(ms)}>
    <p className="t-small flex justify-between gap-[0.6em]"><span>{name}</span><b className="whitespace-nowrap tabular-nums">{n} of {of}</b></p>
    <span aria-hidden="true" className="block h-[0.8em] rounded-[3px] border border-muted-foreground"><i className="sc-bar block h-full rounded-[2px] bg-foreground" style={{ width: `${(100 * n) / of}%`, ...wait(ms + 100) }} /></span>
  </div>
);
const Field = ({ name, value, wrong, lit, ms }: { name: string; value: string; wrong?: boolean; lit?: boolean; ms?: number }) => (
  <div {...now(!!lit)} className={cn("sc-in flex items-center justify-between gap-[0.6em] rounded-md border bg-card px-[0.6em] py-[0.25em] text-left", lit && "border-[1.5px] border-foreground bg-accent")} style={wait(ms ?? 0)}>
    <span className="t-small font-mono">{name}</span><span className="flex items-center gap-[0.4em] font-semibold tabular-nums">{value}{wrong ? <Sign ok={false} /> : null}</span>
  </div>
);
export function FieldsMissing({ at }: { at: number }) {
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
      <Small className="self-start font-semibold">an order number written as the invoice number</Small>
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
  if (at === 4) {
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
        <Count name="the same day, on clean pages" n={LIKE.sameDayClean} of={LIKE.clean} ms={900} />
      </Col>
    );
  }
  const r = LOOK_ALIKE.noOrder;
  return (
    <Col className="!gap-[0.5em]">
      <div className="w-full rounded-lg border bg-card px-[0.7em] py-[0.35em] text-left">
        <p className="t-small text-muted-foreground">in our instructions</p>
        <p className="t-small font-mono">order_number: the number of our own order, such as <b className="rounded-[0.2em] outline-2 outline-dashed outline-foreground">{r.order_number}</b>.</p>
      </div>
      <p className="t-small sc-in rounded-sm border border-control-border bg-card px-[0.7em] py-[0.3em]" style={wait(300)}>a page with no order number</p>
      <Down ms={500} />
      <Field name="order_number" value={r.order_number} wrong lit ms={700} />
      <Count name="pages with no order number" n={LIKE.exampleAsOrder} of={LIKE.noOrder} ms={900} />
    </Col>
  );
}

/* ---------- the sample ---------- */
/** An accepted invoice is in no group that was sent to a person. */
const stopped = (i: number) => FIRST.sums[i] === "1" || FIRST.own[i] === "1";
const Accepted = ({ picked }: { picked?: boolean }) => (
  <Invoices prefix="first" box={FIRST} look={() => "page"} empty={stopped} stays={<>accepted: {A.accepted.n}</>}
    sent={picked ? [{ name: <>the sample: <b>{ids(FIRST.sample!).length}</b></>, flags: FIRST.sample!, fresh: true }] : []} person="a person checks" />
);
export function FieldsSample({ at }: { at: number }) {
  if (at <= 1) return (
    <Col className="!gap-[0.6em]">
      <Title className="!mb-0">{at ? "Chance picks some of the accepted" : "The accepted invoices"}</Title>
      <Accepted picked={at === 1} />
      {at ? <Small>one draw of {ids(FIRST.sample!).length}, by chance</Small> : <Person className="t-small">and a person who has seen none of them</Person>}
    </Col>
  );
  if (at === 2) return (
    <Col className="!gap-[0.6em] [--cell:0.8em]">
      <Title className="!mb-0">Say a person checks 100</Title>
      <Grid cols={20}>{Array.from({ length: 100 }, (_, i) => <Cell key={i} look="right" ms={i * 6} />)}</Grid>
      <p className="t-small flex items-center gap-[0.35em]"><Sign ok />none wrong</p>
      <Down ms={700} />
      <Box dashed ms={800}>the accepted ones that nobody saw<span className="block">up to about 3 in 100 wrong</span></Box>
    </Col>
  );
  if (at === 3) return (
    <Col className="!gap-[0.6em]">
      <Title className="!mb-0">Rule of three</Title>
      <p className="t-small">none of <b>n</b> checked is wrong</p>
      <Down ms={200} />
      <Box ms={400}>up to about 3 ÷ n can still be wrong</Box>
      <Down ms={700} />
      <Box on ms={900} className="tabular-nums">n = 100: 3 ÷ 100 = 3 in 100</Box>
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
const STAGES: [name: string, card: string][] = [
  ["the model", "reads a picture of the page, and fills the schema"],
  ["the sums", "each line, the net, the total: code, no model"],
  ["your own data", "your suppliers, your orders, the form of the number"],
  ["booked, or a person", "all pass: booked. One fails: a person looks"],
  ["a sample", "a person checks some booked ones, picked by chance"],
];
export function FieldsWhole({ at }: { at: number }) {
  return (
    <div className="mx-auto w-full max-w-[64em] text-center">
      <ol className="flex flex-col items-stretch gap-[0.3em] min-[900px]:flex-row min-[900px]:items-start">
        <li className="flex justify-center min-[900px]:pt-[0.4em]"><span className="flex items-center gap-[0.4em]"><Page className="h-[2.4em] w-[1.9em]" /><span className="t-small min-[900px]:hidden">an invoice</span></span></li>
        {STAGES.map(([name, card], i) => (
          <li key={name} {...now(i === at)} className="flex min-w-0 flex-1 flex-col items-center gap-[0.3em] min-[900px]:flex-row min-[900px]:items-start">
            <ArrowRightIcon aria-hidden="true" className="size-[1.1em] shrink-0 text-muted-foreground max-[899px]:hidden min-[900px]:mt-[0.9em]" />
            <div className="flex w-full min-w-0 flex-col items-center gap-[0.3em]">
              <p className={cn("flex min-h-[2.9em] w-full items-center justify-center rounded-lg border-[1.5px] px-[0.4em] py-[0.25em] font-semibold", i === at ? "border-foreground bg-accent" : i < at ? "border-muted-foreground bg-card" : "border-dashed border-muted-foreground text-muted-foreground")}>{name}</p>
              {i === at ? <p className="sc-in t-small w-full rounded-lg border bg-card px-[0.5em] py-[0.3em]">{card}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

