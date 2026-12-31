import { CheckIcon, CircleHelpIcon, DatabaseIcon, UserIcon, XIcon } from "lucide-react";
import { type CSSProperties, Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Col } from "./json-parts";
import { End } from "./parts";
import { now, range, wait } from "./shapes";

// What the lessons on agents draw: a customer who is logged in, a tool call, its result, a list of tools, and the round between your code and the model.
// The chat of the customer stands at the top. The database and your code are always at the left, and the model at the right.

export const MONO = "font-mono text-[max(var(--smallest),0.85em)] leading-snug";
const LIT = "border-[1.5px] border-foreground bg-accent";

/** A date such as 2027-06-17 stays on one line. */
export const dated = (text: string): ReactNode[] => text.split(/(\d{4}-\d\d-\d\d)/).map((s, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{s}</span> : s));

/** A column for a picture with little in it. */
export const Big = ({ children, className }: { children: ReactNode; className?: string }) => <Col className={cn("min-[900px]:!text-[1.5em]", className)}>{children}</Col>;

/**
 * A column that begins at the same height on every screen of a step, so the chat and the row with your code and the model do not move.
 * `tall` is about the height of the tallest picture of the step. What is compared stands first, and what changes stands under it.
 * On a phone the picture begins at the top of its panel, because longer words would move a picture that stands in the middle.
 */
export const Stay = ({ children, tall, className }: { children: ReactNode; tall: string; className?: string }) => (
  <div data-stay className="flex min-h-[min(var(--tall),40vh)] w-full flex-col min-[900px]:min-h-[min(var(--tall),66vh)] min-[900px]:text-[1.4em]" style={{ "--tall": tall } as CSSProperties}><Col className={cn("min-[900px]:!text-[1em]", className)}>{children}</Col></div>
);

export type Sign = "ok" | "bad" | "ask";
const SIGN = { ok: [CheckIcon, "text-good", "passes"], bad: [XIcon, "text-bad", "fails"], ask: [CircleHelpIcon, "text-foreground", "not known"] } as const;
export const SignIcon = ({ sign, className }: { sign: Sign; className?: string }) => {
  const [Icon, tone, label] = SIGN[sign];
  return <Icon aria-label={label} strokeWidth={2.6} className={cn("size-[1.15em] shrink-0", tone, className)} />;
};

/** Who is logged in. This comes from your code, so it never stands inside a call. */
export const Login = ({ name, on, className }: { name: string; on?: boolean; className?: string }) => (
  <p {...now(!!on)} className={cn("t-small flex w-fit items-center gap-[0.35em] rounded-md border border-transparent text-muted-foreground", on && cn(LIT, "px-[0.5em] text-foreground"), className)}>
    <UserIcon aria-hidden="true" strokeWidth={2} className="size-[1.1em]" /><span>logged in: <b className="font-semibold text-foreground">{name}</b></span>
  </p>
);
/** The chat of a customer, with its messages and replies. */
export const Chat = ({ name, children, className }: { name: string; children?: ReactNode; className?: string }) => (
  <div className={cn("w-full rounded-lg border bg-panel px-[0.7em] pt-[0.3em] pb-[0.55em] text-left", className)}>
    <Login name={name} />
    <div className="mt-[0.3em] flex flex-col gap-[0.4em]">{children}</div>
  </div>
);

/** The place of a reply that the customer does not have yet. */
export const NoAnswer = () => <p className="t-small w-[8em] self-end rounded-xl rounded-br-[0.1875rem] border border-dashed border-muted-foreground py-[0.35em] text-center font-semibold">?</p>;

/** One tool call in one line. A value that is `null` is missing, `lit` marks the values that the words speak about, and `old` is a call from an earlier message. */
export const CallLine = ({ tool, input = {}, lit = [], on, old, sign, id, strongId, className, ms }: { tool: string; input?: Record<string, string | null>; lit?: string[]; on?: boolean; old?: boolean; sign?: Sign; id?: string; strongId?: boolean; className?: string; ms?: number }) => (
  <p {...now(!!on)} className={cn("flex w-fit max-w-full items-start gap-[0.5em] rounded-md border bg-card px-[0.6em] py-[0.25em] text-left", old && "text-muted-foreground", on && LIT, ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <code className={cn(MONO, "min-w-0")}>
      {id ? <span className={strongId ? "font-semibold text-foreground" : "text-muted-foreground"}>{id} </span> : null}
      {tool}({Object.keys(input).length ? <wbr /> : null}
      {Object.entries(input).map(([name, value], i) => (
        <Fragment key={name}>
          {i ? <>, <wbr /></> : null}{name}:{" "}
          {value === null ? <span className="rounded border border-dashed border-muted-foreground px-[0.5em]">?</span> : <span className={cn("whitespace-nowrap", value.length > 14 && "whitespace-normal", lit.includes(name) && "rounded-[0.1875rem] bg-accent font-bold underline decoration-2 underline-offset-[0.2em]")}>{value === "..." ? "..." : JSON.stringify(value)}</span>}
        </Fragment>
      ))}
      )
    </code>
    {sign ? <SignIcon sign={sign} className="mt-[0.1em]" /> : null}
  </p>
);

/** What came back from a tool, in short. With `id`, it also says which call it answers. */
export const ResultLine = ({ children, on, sign, id, className, ms }: { children: ReactNode; on?: boolean; sign?: Sign; id?: string; className?: string; ms?: number }) => (
  <p {...now(!!on)} className={cn("t-small flex w-fit max-w-full items-start gap-[0.4em] rounded-md border bg-card px-[0.6em] py-[0.25em] text-left", on && LIT, ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>
    <span aria-label="result:">→</span><span className="min-w-0">{id ? <code className={cn(MONO, "block")}>tool_use_id: "{id}"</code> : null}{children}</span>{sign ? <SignIcon sign={sign} /> : null}
  </p>
);

export interface ToolRow { name: string; text?: ReactNode; on?: boolean; sign?: Sign; side?: ReactNode }
/** Tools with their descriptions, as the model gets them. */
export const ToolList = ({ tools, title, className }: { tools: ToolRow[]; title?: ReactNode; className?: string }) => (
  <div className={cn("w-full text-left", className)}>
    {title ? <p className="t-small mb-[0.25em] text-muted-foreground">{title}</p> : null}
    <ul className="overflow-hidden rounded-lg border bg-card">
      {tools.map((t, i) => (
        <li key={t.name} {...now(!!t.on)} className={cn("flex items-center gap-[0.6em] border-[1.5px] border-transparent px-[0.6em] py-[0.18em]", i && !t.on && !tools[i - 1]!.on && "[border-top-color:var(--border)]", t.on && "rounded-md border-foreground bg-accent")}>
          <p className="t-small min-w-0 flex-1 leading-snug"><code className={cn(MONO, "font-semibold")}>{t.name}</code>{t.text ? <> {t.text}</> : null}</p>
          {t.side}{t.sign ? <SignIcon sign={t.sign} /> : null}
        </li>
      ))}
    </ul>
  </div>
);

export const Arrow = ({ way, ms = 0 }: { way: "right" | "left"; ms?: number }) => (
  <span aria-hidden="true" className="relative block h-[0.7em] w-full">
    <span className={cn("sc-bar absolute inset-x-0 top-[0.3em] h-[2px] bg-foreground", way === "left" && "!origin-right")} style={wait(ms)} />
    <span className={cn("sc-fade absolute top-[0.05em] border-y-[0.3em] border-y-transparent", way === "right" ? "right-0 border-l-[0.5em] border-l-foreground" : "left-0 border-r-[0.5em] border-r-foreground")} style={wait(ms + 300)} />
  </span>
);

export const DatabaseBox = ({ on }: { on?: boolean }) => <End on={on} className="flex items-center gap-[0.3em] !px-[0.45em]"><DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em]" /><span className="t-small">Database</span></End>;

/** What stands in your code. It begins exactly under the box "Your code" of a `Stage`. */
export const InCode = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className="flex w-full text-left">
    <span aria-hidden="true" className="invisible flex h-0 shrink-0 overflow-hidden"><DatabaseBox /><span className="w-[1.5em]" /></span>
    <div className={cn("flex min-w-0 flex-1 flex-col items-start gap-[0.5em]", className)}>{children}</div>
  </div>
);

/** The way that the model does not have: from its box, under your code, to the database. The cross stands before the database. */
const NoWay = () => (
  <span role="img" aria-label="The model has no way to the database." className="relative block h-[1.9em] w-full">
    <span className="sc-fade absolute top-0 right-[1.9em] h-[1.1em] w-[2px] bg-foreground" />
    <span className="sc-bar absolute top-[1.1em] right-[1.9em] left-[4.7em] h-[2px] !origin-right bg-foreground" style={wait(200)} />
    <XIcon aria-hidden="true" strokeWidth={3} className="sc-stamp absolute top-[0.4em] left-[3.3em] size-[1.5em] text-bad" style={wait(700)} />
    <span className="absolute top-0 left-[2.2em] h-[1.1em] w-[1.1em] border-b-[1.5px] border-l-[1.5px] border-dashed border-muted-foreground" />
  </span>
);

/**
 * The database, your code and the model, always in these places. `way` sends something between your code and the model, and `shut` stops it.
 * The line starts at the one who acts. A call with `way` left arrives at your code, which refuses it, so the cross stands before the database.
 * `barred` draws another thing under the row: the model can't reach the database.
 * `read` says if your code reads the database now, and `apart` leaves out the line between your code and the model.
 */
export const Stage = ({ way, label, read, shut, barred, apart, on, model = "Model" }: { way?: "right" | "left"; label?: ReactNode; read?: boolean; shut?: boolean; barred?: boolean; apart?: boolean; on?: "code" | "model" | "database"; model?: ReactNode }) => (
  <div className="w-full text-left">
    <div className="flex w-full items-stretch">
      <DatabaseBox on={on === "database"} />
      <span className="flex w-[1.5em] shrink-0 items-center">{shut && way === "left" ? <XIcon aria-label="stopped" strokeWidth={3} className="sc-stamp size-[1.5em] text-bad" style={wait(500)} /> : <span aria-hidden="true" className={cn("w-full", read ? "sc-bar h-[3px] bg-foreground" : "border-t-[1.5px] border-dashed border-muted-foreground")} />}</span>
      <End on={on === "code"} className="flex items-center !px-[0.5em] whitespace-nowrap">Your code</End>
      <span className="flex min-w-0 flex-1 flex-col items-center justify-center px-[0.15em]">
        {label ? <span key={`label-${way}`} className="sc-fade t-small text-center leading-tight font-semibold">{label}</span> : null}
        {shut && way !== "left" ? <span className="flex w-full items-center"><span aria-hidden="true" className="h-[2px] flex-1 bg-foreground" /><XIcon aria-label="stopped" strokeWidth={3} className="sc-stamp size-[1.5em] text-bad" /><span aria-hidden="true" className="flex-1 border-t-[1.5px] border-dashed border-muted-foreground" /></span>
          : way ? <Arrow key={`arrow-${way}`} way={way} /> : apart ? null : <span aria-hidden="true" className="w-full border-t-[1.5px] border-dashed border-muted-foreground" />}
      </span>
      <End on={on === "model"} className="flex items-center !px-[0.5em]"><span>{model}</span></End>
    </div>
    {barred ? <NoWay /> : null}
  </div>
);

/** "ask" goes to the model, "reply" comes back, and "run" is what your code does by itself: it runs a tool, or with `only` it only checks. `count` is a number in a circle, to count the calls or the runs. */
export interface Move { kind: "ask" | "reply" | "run"; text: ReactNode; on?: boolean; only?: boolean; count?: number }
export const Count = ({ n }: { n: ReactNode }) => <b className="sc-stamp -my-[0.2em] inline-grid size-[1.5em] shrink-0 place-items-center rounded-full bg-foreground font-sans font-semibold text-background">{n}</b>;
/**
 * The round between your code and the model, from top to bottom. Two calls to the model with a run between them are one round.
 * With `fold`, a phone shows "..." for that many moves at the start, because eight moves and a chat do not fit there.
 */
export const Round = ({ moves, fold = 0, className }: { moves: Move[]; fold?: number; className?: string }) => (
  <div className={cn("w-full", className)}>
    <div className="flex justify-between"><End className="w-[6.4em]">Your code</End><End className="w-[6.4em]">Model</End></div>
    <div className="relative flex flex-col gap-[0.3em] py-[0.45em]">
      <span aria-hidden="true" className="absolute inset-y-0 left-[3.2em] w-[1.5px] bg-muted-foreground/60" /><span aria-hidden="true" className="absolute inset-y-0 right-[3.2em] w-[1.5px] bg-muted-foreground/60" />
      {fold ? <p className="t-small text-center text-muted-foreground min-[900px]:hidden">...</p> : null}
      {moves.map((m, i) => (m.kind === "run" ? (
        <p key={i} {...now(!!m.on)} className={cn("t-small relative z-1 ml-[0.4em] flex w-fit max-w-[86%] items-center gap-[0.35em] rounded-md border bg-card px-[0.5em] py-[0.2em] text-left", m.on && cn(LIT, "sc-in"), i < fold && "max-[899px]:hidden")}>
          {m.only ? null : <DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em] shrink-0" />}<span className="min-w-0">{m.text}</span>
        </p>
      ) : (
        <div key={i} {...now(!!m.on)} className={cn("mx-[3.2em] text-center", i < fold && "max-[899px]:hidden")}>
          <p className={cn("t-small mx-auto w-fit max-w-full px-[0.4em] leading-snug", m.on && "sc-fade rounded border-[1.5px] border-foreground bg-accent font-semibold", m.count && "flex items-center gap-[0.4em]")}>{m.count ? <Count n={m.count} /> : null}<span>{m.text}</span></p>
          <Arrow way={m.kind === "ask" ? "right" : "left"} ms={m.on ? 100 : 0} />
        </div>
      )))}
    </div>
  </div>
);

/** One square for each case. "full" and "dot" are two kinds that count, "lines" is a third kind, and "no" is empty. */
export type Square = "full" | "dot" | "lines" | "no" | "cut" | "cross";
const FILL: Record<Square, string> = { dot: "border-foreground bg-foreground text-background", full: "border-foreground bg-foreground", lines: "border-foreground [background-image:repeating-linear-gradient(135deg,var(--foreground)_0_1px,transparent_1px_4px)]", no: "border-muted-foreground bg-card", cut: "border-dashed border-foreground bg-card", cross: "border-foreground bg-card" };
const Mark = ({ kind }: { kind: Square }) => (kind === "dot" ? <span className="size-[35%] rounded-full bg-background" /> : kind === "cross" ? <XIcon strokeWidth={3} className="size-[80%] text-bad" /> : null);
export const Squares = ({ list, small, className }: { list: Square[]; small?: boolean; className?: string }) => (
  <span aria-hidden="true" className={cn("grid w-full gap-[0.25em]", small ? "grid-cols-20" : "grid-cols-10", className)}>
    {list.map((k, i) => <i key={i} className={cn("sc-in grid aspect-square place-items-center rounded-[0.2em] border-[1.5px]", !small && "max-h-[1.7em] w-full", FILL[k])} style={wait(i * 12)}><Mark kind={k} /></i>)}
  </span>
);
export const Key = ({ kind, children }: { kind: Square; children: ReactNode }) => (
  <p className="t-small flex items-center gap-[0.45em] text-left"><i aria-hidden="true" className={cn("grid size-[1.1em] shrink-0 place-items-center rounded-[0.2em] border-[1.5px]", FILL[kind])}><Mark kind={kind} /></i>{children}</p>
);
export const many = (n: number, k: Square) => range(n).map(() => k);

/** What stands in the database of the shop. */
export const Shop = ({ rows, sign, className }: { rows: [string, ReactNode][]; sign?: Sign; className?: string }) => (
  <div className={cn("t-small w-full rounded-lg border-[1.5px] border-muted-foreground bg-card px-[0.6em] py-[0.35em] text-left", className)}>
    <p className="flex items-center gap-[0.35em] font-semibold"><DatabaseIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em]" />the shop’s database</p>
    {rows.map(([name, value], i) => <p key={i} className="flex gap-[0.4em]"><span className="text-muted-foreground">{name}:</span><span className={cn("min-w-0 flex-1", i === rows.length - 1 && "font-semibold")}>{value}</span>{sign && i === rows.length - 1 ? <SignIcon sign={sign} /> : null}</p>)}
  </div>
);

/** A thing that is missing, or not known. */
export const Dashed = ({ children, className, ms }: { children: ReactNode; className?: string; ms?: number }) => <p className={cn("rounded-md border-[1.5px] border-dashed border-foreground px-[0.7em] py-[0.25em] font-semibold", ms !== undefined && "sc-in", className)} style={ms === undefined ? undefined : wait(ms)}>{children}</p>;
