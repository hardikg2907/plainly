import { CheckIcon, UserRoundIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Col as Column, Down, LARGE } from "./parts";
import { now, Title, wait } from "./shapes";
import { ONE } from "./fields.data";

export type Invoice = typeof ONE;

/** Cents as the sheet prints them: a space for thousands, and a comma before the cents. */
export const money = (cents: number) => (cents / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+,)/g, "\u00a0");

export const Col = ({ children, className }: { children: ReactNode; className?: string }) => <Column className={cn(LARGE, className)}>{children}</Column>;
/** Two things side by side on a laptop, and one under the other on a phone. */
export const Two = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("mx-auto grid w-full max-w-[44em] items-start gap-[1em] max-[899px]:gap-[0.5em] min-[900px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]", className)}>{children}</div>
);
export const Small = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("t-small text-muted-foreground", ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;
export const Box = ({ children, className, on, ms, dashed }: { children: ReactNode; className?: string; on?: boolean; ms?: number; dashed?: boolean }) => (
  <div {...now(!!on)} className={cn("rounded-md border bg-card px-[0.6em] py-[0.3em] text-center font-semibold", dashed && "border-[1.5px] border-dashed border-muted-foreground font-medium text-muted-foreground", on && "border-[1.5px] border-foreground bg-accent", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</div>
);
export const Code = ({ children }: { children: ReactNode }) => <code className="font-mono text-[max(var(--smallest),0.9em)]">{children}</code>;

/** A sign that a check passes or fails. The word for a screen reader stands with it. */
export const Sign = ({ ok, ms, className }: { ok: boolean; ms?: number; className?: string }) => {
  const Icon = ok ? CheckIcon : XIcon;
  return (
    <span className={cn("inline-flex shrink-0", ok ? "text-good" : "text-bad", ms !== undefined && "sc-stamp", className)} style={ms === undefined ? undefined : wait(ms)}>
      <Icon aria-hidden="true" strokeWidth={3.2} className="size-[1.05em]" /><span className="sr-only">{ok ? "passes" : "wrong"}</span>
    </span>
  );
};
export const Person = ({ children, className }: { children?: ReactNode; className?: string }) => (
  <span className={cn("inline-flex items-center gap-[0.35em] font-semibold", className)}><UserRoundIcon aria-hidden="true" strokeWidth={2} className="size-[1.2em] shrink-0" />{children}</span>
);

/* ---------- the sheet of paper ---------- */
/** A part of a page: the head with the number and dates, a line of goods, or one of the amounts below. */
export type Place = "head" | "number" | "date" | "order" | "due" | "supplier" | "lines" | `line${number}` | "net" | "tax" | "total";
/** A value on the sheet: one of the places, or the quantity, price or amount of one line. */
export type Spot = Place | `${"q" | "p" | "a"}${number}`;
const Stub = ({ className }: { className?: string }) => <i aria-hidden="true" className={cn("block h-[0.2rem] rounded-full bg-track min-[900px]:hidden", className)} />;
/** A marked place on the paper. An underline takes no room, so it never touches the text next to it. */
export const MARKED = "rounded-[0.15em] bg-accent px-[0.15em] font-bold underline decoration-dashed decoration-2 underline-offset-[0.15em]";

/**
 * One invoice as the page prints it. It stands at the same place in every picture. On a phone, only the places of `full`
 * show their words, and the others are short bars, so that the part in question is large.
 */
export function Sheet({ of: invoice, full, marked = [], notes = {}, total, className }: { of: Invoice; full?: Place[]; marked?: Spot[]; notes?: Partial<Record<"lines" | "net" | "total", ReactNode>>; total?: ReactNode; className?: string }) {
  const { printed, shown } = invoice;
  const show = (p: Place) => !full || full.includes(p) || (p.startsWith("line") && full.includes("lines")) || (["number", "date", "order", "due"].includes(p) && full.includes("head"));
  const hide = (p: Place) => (show(p) ? undefined : "max-[899px]:hidden");
  const at = (p: Spot) => (marked.includes(p) ? MARKED : undefined);
  const cell = (p: Spot, value: ReactNode) => <span className={at(p)}>{value}</span>;
  // A phone has no height for an empty head.
  const head = show("number") || show("total") || show("due");
  const amount = (name: "net" | "tax", label: string) => (
    <div>
      <p className={cn("text-right", hide(name))}>{label}: <span className={cn("tabular-nums", at(name))}>EUR {money(printed[name])}</span></p>
      {show(name) ? null : <Stub className="ml-auto w-1/3" />}
    </div>
  );
  return (
    <div role="group" aria-label={`Invoice ${printed.invoice_number} of ${printed.supplier}`} className={cn("flex w-full flex-col gap-[0.35em] rounded-sm border border-control-border bg-card px-[0.8em] py-[0.6em] text-left text-[0.86em] leading-snug max-[899px]:text-[max(var(--smallest),0.8em)]", className)}>
      <div className={cn("flex items-start justify-between gap-[0.6em]", !head && "max-[899px]:hidden")}>
        <div>
          <p className="text-[1.45em] leading-none font-bold">Invoice</p>
          <div className="mt-[0.25em]">
            {([["number", "Number", printed.invoice_number], ["date", "Issued", shown.date], ["order", "Order", shown.order]] as const).map(([p, label, value]) => (
              <p key={p} className={cn("whitespace-nowrap", hide(p))}>{label}: <span className={at(p)}>{value}</span></p>
            ))}
            {show("number") ? null : <Stub className="mt-[0.3em] w-[7em]" />}
          </div>
        </div>
        <div className="shrink-0 rounded-sm bg-muted px-[0.6em] py-[0.35em]">
          <div className={hide("total")}>
            <p className="mb-[0.1em] text-[0.95em]">Amount due</p>
            <p className="text-[1.35em] leading-tight font-bold tabular-nums">{cell("total", total ?? <>EUR {money(printed.total)}</>)}</p>
          </div>
          {show("total") ? null : <Stub className="my-[0.4em] w-[6em]" />}
          <p className={cn("mt-[0.1em]", hide("due"))}>Due <span className={at("due")}>{shown.due}</span></p>
        </div>
      </div>
      <table className="w-full border-separate tabular-nums" style={{ borderSpacing: "0 0.12em" }}>
        <thead className={printed.lines.some((_, i) => show(`line${i + 1}`)) ? undefined : "max-[899px]:hidden"}>
          <tr className="font-semibold"><th className="pr-[0.8em] text-right">Amount</th><th className="text-left">Description</th><th className="text-right">Price</th><th className="pl-[0.6em] text-right">Qty</th></tr>
        </thead>
        <tbody>
          {printed.lines.map((l, i) => {
            const p = `line${i + 1}` as const;
            return (
              <Fragment key={p}>
                <tr {...now(!!full?.includes(p))} className={cn("bg-panel", hide(p))}>
                  <td className="pr-[0.8em] text-right">{cell(`a${i + 1}`, money(l.amount))}</td>
                  <td className="max-w-0 min-w-[6em] truncate w-full">{l.description}</td>
                  <td className="text-right whitespace-nowrap">{cell(`p${i + 1}`, money(l.unit_price))}</td>
                  <td className="pl-[0.6em] text-right">{cell(`q${i + 1}`, l.quantity)}</td>
                </tr>
                {show(p) ? null : <tr className="min-[900px]:hidden"><td colSpan={4}><Stub className="w-full" /></td></tr>}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      {notes.lines}
      {amount("net", "Net")}
      {notes.net}
      {amount("tax", "VAT 20%")}
      {notes.total}
      <p className={cn("t-small mt-[0.2em] border-t pt-[0.25em] text-center text-muted-foreground", hide("supplier"))}><span className={at("supplier")}>{printed.supplier}</span></p>
    </div>
  );
}

/** A sum that is written on the sheet, where it happens. */
export const Sum = ({ children, ok, ms, className }: { children: ReactNode; ok: boolean; ms?: number; className?: string }) => (
  <p {...now(true)} className={cn("flex items-center justify-between gap-[0.5em] rounded border-[1.5px] border-foreground bg-accent px-[0.45em] font-semibold", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <span>{children}</span><Sign ok={ok} ms={ms === undefined ? undefined : ms + 200} />
  </p>
);

/* ---------- what the model wrote ---------- */
export interface Entry { name: string; value: ReactNode; wrong?: boolean; lit?: boolean; off?: boolean; note?: ReactNode }
/** A read of an invoice as fields. A wrong value has a cross. A field with `off` shows on a laptop only. */
/** `short` is for names such as “line 1”, which leave more room to the values. */
export const Row = ({ title, entries, short, className, ms = 0 }: { title: ReactNode; entries: Entry[]; short?: boolean; className?: string; ms?: number }) => (
  <div className={cn("w-full rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.45em] text-left", className)}>
    <p className="t-small mb-[0.2em] font-semibold">{title}</p>
    <dl className="flex flex-col gap-[0.1em]">
      {entries.map((e, i) => (
        <div key={e.name} {...now(!!e.lit)} className={cn("sc-fade flex items-baseline gap-[0.5em] rounded border-[1.5px] border-transparent px-[0.25em]", e.lit && "border-foreground bg-accent", e.off && "max-[899px]:hidden")} style={wait(ms + i * 60)}>
          <dt className={cn("t-small shrink-0 font-mono text-muted-foreground", short ? "w-[4em]" : "w-[8.2em]")}>{e.name}</dt>
          <dd className="t-small flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-[0.6em] tabular-nums"><span>{e.value}</span>{e.wrong ? <Sign ok={false} /> : e.note}</dd>
        </div>
      ))}
    </dl>
  </div>
);
/** A value of a line that the page does not have. It is crossed and framed. */
export const Bad = ({ children }: { children: ReactNode }) => <b className="rounded-[0.2em] border-[1.5px] border-bad px-[0.15em] font-bold whitespace-nowrap">{children}<XIcon aria-hidden="true" strokeWidth={4} className="ml-[0.1em] inline size-[0.75em] text-bad" /><span className="sr-only"> (wrong)</span></b>;

/* ---------- the invoices as boxes ---------- */
export type Look = "page" | "right" | "wrong" | "gone";
const LOOKS: Record<Look, string> = {
  page: "border-muted-foreground bg-card",
  right: "border-foreground/35 bg-foreground/35",
  wrong: "border-bad bg-bad-soft text-bad",
  gone: "border-dashed border-border",
};
export const Cell = ({ look, id, ms, now, className }: { look: Look; id?: string; ms?: number; /** The words are about it, so it comes into view on a low screen. */ now?: boolean; className?: string }) => (
  <i data-now={now ? "" : undefined} data-flip={look === "gone" ? undefined : id} data-wait={ms} className={cn("grid size-[var(--cell)] place-items-center rounded-[2px] border", LOOKS[look], ms !== undefined && "sc-fade", className)} style={ms === undefined ? undefined : wait(ms)}>
    {look === "wrong" ? <XIcon aria-hidden="true" strokeWidth={4} className="size-[85%]" /> : null}
  </i>
);
export const Grid = ({ children, cols = 10, className }: { children: ReactNode; cols?: number; className?: string }) => (
  <span aria-hidden="true" className={cn("grid w-fit gap-[calc(var(--cell)*0.18)]", className)} style={{ gridTemplateColumns: `repeat(${cols}, var(--cell))` }}>{children}</span>
);
export const Key = ({ look, children }: { look: Look; children: ReactNode }) => <span className="inline-flex items-center gap-[0.35em] [--cell:0.9em]"><Cell look={look} />{children}</span>;

/** The boxes of one set, as the flags of the measuring script give them. */
export interface Flags { set: string; wrong: string; sums: string; own: string; second?: string; same?: string; sample?: string }
export const ids = (flags: string) => [...flags].map((f, i) => [f, i] as const).filter(([f]) => f === "1").map(([, i]) => i);
export const judged = (box: Flags, i: number): Look => (box.wrong[i] === "1" ? "wrong" : "right");

/**
 * All invoices of one set in their fixed places. A sent invoice leaves its place and stands in the second field, in the
 * group that sent it. `look` says what is known about each box.
 */
export function Invoices({ box, look, sent = [], empty, prefix, stays, person = "to a person", cell = "1em", stack, ms = 300 }: { box: Flags; look: (i: number) => Look; sent?: { name: ReactNode; flags: string; fresh?: boolean }[]; empty?: (i: number) => boolean; prefix: string; stays?: ReactNode; person?: string; cell?: string; stack?: boolean; ms?: number }) {
  const out = new Set(sent.flatMap((s) => ids(s.flags)));
  return (
    <div className={cn("flex w-full items-start justify-center gap-[1.2em] max-[899px]:gap-[0.7em]", stack && "min-[900px]:flex-col min-[900px]:items-center min-[900px]:gap-[0.5em]")} style={{ "--cell": cell } as React.CSSProperties}>
      <div className="flex flex-col gap-[0.3em]">
        {stays ? <p className="t-small text-left font-semibold">{stays}</p> : null}
        <Grid>{[...box.wrong].map((_, i) => <Cell key={i} id={`${prefix}-${i}`} look={out.has(i) || empty?.(i) ? "gone" : look(i)} now={!out.has(i) && look(i) === "wrong"} />)}</Grid>
      </div>
      {sent.length ? (
        <div className="flex flex-col gap-[0.4em] rounded-lg border-[1.5px] border-dashed border-muted-foreground p-[0.45em] text-left">
          <Person className="t-small">{person}</Person>
          {sent.map((s, k) => (
            <div key={k} className="flex flex-col gap-[0.2em]">
              {s.name ? <p className="t-small">{s.name}</p> : null}
              <Grid cols={8}>{ids(s.flags).map((i, n) => <Cell key={i} id={`${prefix}-${i}`} look={look(i)} ms={s.fresh ? ms + n * 30 : undefined} />)}</Grid>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** A small page, seen from far away, with a few lines. */
export const Page = ({ className, children }: { className?: string; children?: ReactNode }) => (
  <span aria-hidden="true" className={cn("flex h-[3.4em] w-[2.6em] flex-col gap-[0.25em] rounded-sm border border-control-border bg-card p-[0.3em]", className)}>
    {children ?? <><i className="h-[0.18em] w-2/3 rounded-full bg-muted-foreground" /><i className="h-[0.18em] rounded-full bg-track" /><i className="h-[0.18em] rounded-full bg-track" /><i className="mt-auto h-[0.18em] w-1/2 self-end rounded-full bg-muted-foreground" /></>}
  </span>
);
/** The six layouts of the invoices, as small pages. */
export const Layouts = ({ n, mark, className }: { n: number; mark?: number; className?: string }) => (
  <div className={cn("flex justify-center gap-[0.4em]", className)}>
    {Array.from({ length: n }, (_, i) => (
      <Page key={i} className={cn("h-[2.8em] w-[2.2em]", i === mark && "border-[2px] border-foreground bg-accent")}>
        <i className={cn("h-[0.18em] rounded-full bg-muted-foreground", ["w-2/3", "w-1/2 self-center", "w-1/3", "w-full", "w-1/2", "w-2/3 self-end"][i])} />
        <i className={cn("rounded-[1px]", i === mark ? "bg-muted-foreground" : "bg-track", ["h-[0.9em]", "h-[0.5em]", "h-[1.1em] w-2/3 self-end", "h-[0.18em]", "h-[0.6em] w-1/2 self-end", "h-[0.4em]"][i])} />
        <i className="h-[0.18em] rounded-full bg-track" />
      </Page>
    ))}
  </div>
);
/** A count out of a whole, with a bar. */
export const Count = ({ name, n, of, ms = 0 }: { name: ReactNode; n: number; of: number; ms?: number }) => (
  <div className="sc-fade w-full text-left" style={wait(ms)}>
    <p className="t-small flex justify-between gap-[0.6em]"><span>{name}</span><b className="whitespace-nowrap tabular-nums">{n} of {of}</b></p>
    <span aria-hidden="true" className="block h-[0.8em] rounded-[3px] border border-muted-foreground"><i className="sc-bar block h-full rounded-[2px] bg-foreground" style={{ width: `${(100 * n) / of}%`, ...wait(ms + 100) }} /></span>
  </div>
);
/** One field of a read, with its name. */
export const Field = ({ name, value, wrong, lit, ms }: { name: string; value: string; wrong?: boolean; lit?: boolean; ms?: number }) => (
  <div {...now(!!lit)} className={cn("sc-in flex w-full items-center justify-between gap-[0.6em] rounded-md border bg-card px-[0.6em] py-[0.25em] text-left", lit && "border-[1.5px] border-foreground bg-accent")} style={wait(ms ?? 0)}>
    <span className="t-small font-mono">{name}</span><span className="flex items-center gap-[0.4em] font-semibold tabular-nums">{value}{wrong ? <Sign ok={false} /> : null}</span>
  </div>
);
/** A way from the top to the bottom, box by box. */
export const Way = ({ steps, step = 250 }: { steps: ReactNode[]; step?: number }) => (
  <Col className="!gap-[0.35em]">
    {steps.map((s, i) => (
      <div key={i} className="flex w-full flex-col items-center gap-[0.35em]">
        {i ? <Down ms={i * step - 100} /> : null}
        <div className="sc-in flex w-full justify-center" style={wait(i * step)}>{s}</div>
      </div>
    ))}
  </Col>
);
export { Title };
