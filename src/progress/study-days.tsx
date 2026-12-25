import { CheckIcon } from "lucide-react";
import { setPlanDays, useSelect } from "@/lib/store";
import { cn } from "@/lib/utils";
import { count, WEEK } from "./logic";

const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function StudyDays() {
  const days = useSelect((p) => p.planDays);
  return (
    <fieldset>
      <legend className="type-section">Study days</legend>
      <p className="mt-1 mb-4 text-muted-foreground">Choose the days when you want to learn. Only a missed study day ends your days in a row.</p>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {WEEK.map((d) => {
          const on = days.includes(d);
          return (
            <button key={d} type="button" aria-pressed={on} aria-label={NAMES[d]} onClick={() => setPlanDays(on ? days.filter((x) => x !== d) : [...days, d])}
              className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-lg border text-[0.9375rem] font-medium transition-colors", on ? "border-ring bg-primary-soft text-primary-ink inset-ring inset-ring-ring" : "border-control-border hover:bg-accent")}>
              {on ? <CheckIcon aria-hidden="true" className="size-4" strokeWidth={2.6} /> : <span aria-hidden="true" className="size-4" />}
              {NAMES[d]!.slice(0, 3)}
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="mt-3 type-label text-muted-foreground">
        {days.length ? `${count(days.length, "day")} a week, one lesson a day.` : "No fixed days. Study when it suits you."}
      </p>
    </fieldset>
  );
}
