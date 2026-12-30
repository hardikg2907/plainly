import { ServerIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { End, Line } from "./api-parts";
import { DatabaseBox } from "./tool-parts";
import { now } from "./shapes";

// What the lesson on MCP draws: an app, a server of MCP, and the row from the database to the model.
// An MCP server has the same icon and the same words in every picture. It stands between the database and your code.

const LIT = "border-[1.5px] border-foreground bg-accent";

/** The server in a row or next to an app. */
export const ServerEnd = ({ name = "MCP server", on, className }: { name?: ReactNode; on?: boolean; className?: string }) => (
  <End on={on} className={cn("flex items-center justify-center gap-[0.3em] !border-foreground !px-[0.4em]", className)}>
    <ServerIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em] shrink-0" /><span className="t-small">{name}</span>
  </End>
);

/** The server with what is in it. */
export const ServerBox = ({ name = "MCP server", children, className, on }: { name?: ReactNode; children?: ReactNode; className?: string; on?: boolean }) => (
  <div {...now(!!on)} className={cn("flex w-full flex-col gap-[0.3em] rounded-lg border-[1.5px] border-foreground bg-card px-[0.6em] py-[0.4em] text-left", on && "bg-accent", className)}>
    <p className="t-small flex items-center gap-[0.35em] font-semibold"><ServerIcon aria-hidden="true" strokeWidth={1.9} className="size-[1.1em] shrink-0" />{name}</p>
    {children}
  </div>
);

export const Box = ({ children, on, dashed, className }: { children: ReactNode; on?: boolean; dashed?: boolean; className?: string }) => (
  <div {...now(!!on)} className={cn("t-small rounded-md border bg-card px-[0.55em] py-[0.25em] text-center", on && cn(LIT, "font-semibold"), dashed && "border-dashed border-muted-foreground", className)}>{children}</div>
);

export const APPS = ["Support agent", "Phone app", "Customer’s AI app"];

/**
 * The three apps in one column. `link` draws what stands between an app and the thing at the right, which spans all three rows.
 * The apps stay at the same place from one picture to the next.
 */
export const Apps = ({ inside, link, right, on }: { inside?: (i: number) => ReactNode; link?: (i: number) => ReactNode; right?: ReactNode; on?: number }) => (
  <div className={cn("grid w-full items-stretch gap-y-[0.4em] text-left", right ? "grid-cols-[minmax(0,8.5em)_minmax(2.4em,1fr)_minmax(0,11em)]" : link ? "grid-cols-[minmax(0,8.5em)_minmax(0,1fr)]" : "grid-cols-1")}>
    {APPS.map((name, i) => (
      <Fragment key={name}>
        <Box on={on === i} className={cn("flex min-h-[3.6em] flex-col justify-center gap-[0.15em] !text-left", !right && !link && "items-start")}>
          <p className="font-semibold">{name}</p>
          <p className="text-muted-foreground">{i < 2 ? "yours" : "made by others"}</p>
          {inside?.(i)}
        </Box>
        {link ? <span className="flex min-w-0 items-center">{link(i)}</span> : null}
        {right && i === 0 ? <span className="col-start-3 row-span-3 row-start-1 flex [&>*]:h-full [&>*]:justify-center">{right}</span> : null}
      </Fragment>
    ))}
  </div>
);

/** A line from an app to the program that it calls. */
export const Wire = ({ label, ms }: { label?: string; ms?: number }) => <Line way="right" label={label} ms={ms} />;

export type Way = "left" | "right" | "both" | undefined;
const Join = ({ way, on }: { way: Way; on?: boolean }) => (
  <span className={cn("flex min-w-[0.9em] flex-1 items-center self-stretch rounded px-[0.05em]", on && LIT)} {...now(!!on)}>
    {way ? (way === "both" ? <span className="flex w-full flex-col"><Line way="right" /><Line way="left" /></span> : <Line key={way} way={way} />) : <span aria-hidden="true" className="w-full border-t-[1.5px] border-dashed border-muted-foreground" />}
  </span>
);

/** The database, the server, your code and the model, always in these places. A line with no way has no message now. */
export const Row = ({ read, toCode, toModel, marked, on }: { read?: Way; toCode?: Way; toModel?: Way; marked?: boolean; on?: "server" | "code" | "model" | "database" }) => (
  <div className="flex w-full items-stretch text-left">
    <DatabaseBox on={on === "database"} />
    <Join way={read} />
    <ServerEnd on={on === "server"} className="!px-[0.25em] !gap-[0.2em]" />
    <Join way={toCode} on={marked} />
    <End on={on === "code"} className="flex items-center !px-[0.25em]"><span className="t-small">Your code</span></End>
    <Join way={toModel} />
    <End on={on === "model"} className="flex items-center !px-[0.25em]"><span className="t-small">Model</span></End>
  </div>
);
