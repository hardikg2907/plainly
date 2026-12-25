import { addDays, daysBetween, weekday } from "./dates";
import type { Progress } from "./store";

/** Was this a planned day? It asks the plan that was in use on that day. */
export const planned = (p: Progress, day: string) => (p.plans.find((x) => day < x.until)?.days ?? p.planDays).includes(weekday(day));

/** Days with some study, one after another, and the longest such run. A missed planned day ends a run, and today ends it only when it is over. */
export function runs(p: Progress, today: string) {
  let now = 0, best = 0;
  if (!p.started) return { now, best };
  const studied = new Set(p.activeDays);
  // An imported file can name any first day.
  for (let d = daysBetween(p.started, today) > 5000 ? addDays(today, -5000) : p.started; d <= today; d = addDays(d, 1)) {
    if (studied.has(d)) best = Math.max(best, ++now);
    else if (d !== today && planned(p, d)) now = 0;
  }
  return { now, best };
}

/** The first planned day after this one. */
export const nextPlanned = (p: Progress, day: string) => [1, 2, 3, 4, 5, 6, 7].map((n) => addDays(day, n)).find((d) => p.planDays.includes(weekday(d)));
