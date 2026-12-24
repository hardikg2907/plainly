import { CheckIcon } from "lucide-react";
import { Link } from "@/components/link";
import { dayKey, parseDay } from "@/lib/dates";
import { type Progress, streak } from "@/lib/store";
import { cn } from "@/lib/utils";
import { anyLessonDone, count, day0At, type PlanDay, weekPlan } from "./logic";

const SAY = { done: "Done", planned: "Planned", missed: "Planned, no study", free: "Free day" };

function Sign({ state }: { state: PlanDay["state"] }) {
  return (
    <span aria-hidden="true" className={cn("mt-px grid size-5 shrink-0 place-content-center rounded-full", state === "done" && "bg-foreground text-background", state === "planned" && "border-[1.5px] border-foreground", state === "missed" && "border-[1.5px] border-dashed border-muted-foreground")}>
      {state === "done" ? <CheckIcon className="size-3.5" strokeWidth={3} /> : state === "free" ? <span className="size-1 rounded-full bg-muted-foreground" /> : null}
    </span>
  );
}

export function Week({ p }: { p: Progress }) {
  const today = dayKey();
  const run = streak(p, today);
  return (
    <section aria-labelledby="week">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="week" className="font-semibold">This week</h2>
        <p className="text-[14px] text-muted-foreground">{run ? <><b className="font-semibold text-foreground">{count(run, "study day")} in a row</b></> : "A streak starts with one study day"}</p>
      </div>
      <ol>
        {weekPlan(p, today).map((d) => (
          <li key={d.day} aria-current={d.day === today ? "date" : undefined} className={cn("flex gap-3 rounded-[10px] px-2 py-1.5", d.day === today && "bg-accent")}>
            <Sign state={d.state} />
            <span className={cn("w-12 shrink-0", d.day === today ? "font-semibold" : "text-muted-foreground")}>{d.day === today ? "Today" : parseDay(d.day).toLocaleDateString("en-GB", { weekday: "short" })}</span>
            <span className="sr-only">{SAY[d.state]}{d.items.length ? ":" : ""}</span>
            <span className={cn("min-w-0 flex-1", d.state === "done" && "text-muted-foreground")}>
              {d.items.length ? d.items.join(", ") : <span aria-hidden="true" className="text-muted-foreground">{d.state === "done" ? "Studied" : d.state === "missed" ? "No study" : d.state === "planned" ? "Open" : d.day === today ? "Free day" : ""}</span>}
            </span>
          </li>
        ))}
      </ol>
      {/* Until day 0 is over, /start shows its questions and not the study days. */}
      {anyLessonDone(p) || day0At(p) < 0 ? <p className="mt-2 pl-2 text-[14px]"><Link to="/start" className="text-muted-foreground underline underline-offset-4 hover:text-foreground">Change study days</Link></p> : null}
    </section>
  );
}
