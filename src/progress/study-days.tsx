import { setPlanDays, useSelect } from "@/lib/store";
import { cn } from "@/lib/utils";
import { count, WEEK } from "./logic";

const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function StudyDays() {
  const days = useSelect((p) => p.planDays);
  return (
    <fieldset>
      <legend className="mb-3 font-semibold">Which days do you want to study?</legend>
      <div className="flex flex-wrap gap-2">
        {WEEK.map((d) => {
          const on = days.includes(d);
          return (
            <button key={d} type="button" aria-pressed={on} aria-label={NAMES[d]} onClick={() => setPlanDays(on ? days.filter((x) => x !== d) : [...days, d])}
              className={cn("min-h-11 min-w-14 rounded-full border-[1.5px] px-3 font-medium transition-colors", on ? "border-foreground bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-accent")}>
              {NAMES[d]!.slice(0, 3)}
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="mt-3 text-[14px] text-muted-foreground">
        {days.length ? `${count(days.length, "day")} a week, one lesson a day. You can change this later.` : "No fixed days. Study when it suits you."}
      </p>
    </fieldset>
  );
}
