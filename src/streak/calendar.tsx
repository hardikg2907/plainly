import { BookOpenIcon, ChevronLeftIcon, ChevronRightIcon, FlameIcon, type LucideIcon, MessageSquareIcon, RotateCcwIcon, SparklesIcon, TargetIcon } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Explain, MEANS, Term } from "@/components/explain";
import { IconButton } from "@/components/icon-button";
import { addDays, dayKey, parseDay, weekday } from "@/lib/dates";
import type { Progress } from "@/lib/store";
import { planned, runs } from "@/lib/streak";
import { cn } from "@/lib/utils";
import { count } from "@/progress/logic";
import { doneOn, type Entry } from "./done-on";

const SIGNS: Record<Entry["kind"], LucideIcon> = { lesson: BookOpenIcon, back: RotateCcwIcon, round: MessageSquareIcon, drill: TargetIcon, other: SparklesIcon };
const KEYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const long = (day: string) => parseDay(day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const monthOf = (day: string) => day.slice(0, 7);
/** The first day of the month that is `n` months later. */
const moveMonth = (month: string, n: number) => { const [y, m] = month.split("-").map(Number); return dayKey(new Date(y!, m! - 1 + n, 1)); };

/** One month of study days. Below it stands what the reader did on the chosen day. */
export function StudyCalendar({ p }: { p: Progress }) {
  const today = dayKey(), { now, best } = runs(p, today);
  const [day, setDay] = useState(today);
  const grid = useRef<HTMLDivElement>(null);
  const month = monthOf(day), first = `${month}-01`, last = addDays(moveMonth(month, 1), -1), from = p.started && p.started < today ? p.started : today;
  const days = Array.from({ length: Number(last.slice(8)) }, (_, i) => addDays(first, i));
  const studied = new Set(p.activeDays), isPlanned = (d: string) => d >= from && planned(p, d);
  const inside = (d: string) => monthOf(d) >= monthOf(from) && monthOf(d) <= monthOf(today);

  /** Another month opens on its newest study day. */
  const turn = (n: number) => { const next = moveMonth(month, n); setDay(monthOf(next) === monthOf(today) ? today : p.activeDays.findLast((d) => monthOf(d) === monthOf(next)) ?? next); };
  const onKey = (e: KeyboardEvent) => {
    const n = KEYS[e.key];
    if (!n || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    const next = addDays(day, n);
    if (!inside(next)) return;
    flushSync(() => setDay(next));
    grid.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
  };
  // The flame in the menu leads here. On this page it brings back today.
  useEffect(() => {
    const onClick = (e: MouseEvent) => { if (e.target instanceof Element && e.target.closest("[data-study-days]")) { setDay(dayKey()); window.scrollTo(0, 0); } };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const entries = doneOn(p, day);
  return (
    <section id="study-days" aria-label="Study days" className="flex flex-col rounded-xl border p-5 min-[900px]:p-6">
      <div className="flex flex-wrap items-center gap-x-7 gap-y-1 border-b pb-4 text-[1.0625rem]">
        <FlameIcon aria-hidden="true" className={cn("-mr-5 size-6 shrink-0", studied.has(today) ? "fill-flame text-flame" : "text-muted-foreground")} />
        <Explain text={MEANS.days}><b className="text-[1.375rem] font-bold">{now}</b> <Term>{now === 1 ? "study day" : "study days in a row"}</Term></Explain>
        <span className="text-muted-foreground">Best run: {best}</span>
      </div>
      <div className="mt-3 mb-2 flex items-center gap-1">
        <h2 aria-live="polite" className="type-row mr-auto">{parseDay(first).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h2>
        <IconButton label="Earlier month" className="text-muted-foreground" disabled={month <= monthOf(from)} onClick={() => turn(-1)}><ChevronLeftIcon /></IconButton>
        <IconButton label="Later month" className="text-muted-foreground" disabled={month >= monthOf(today)} onClick={() => turn(1)}><ChevronRightIcon /></IconButton>
      </div>
      <div ref={grid} role="group" aria-label="Days of this month" onKeyDown={onKey} className="grid grid-cols-7 justify-items-center gap-y-2">
        {[..."MTWTFSS"].map((d, i) => <span key={i} aria-hidden="true" className="type-small pb-1 text-muted-foreground">{d}</span>)}
        {days.map((d, i) => {
          const on = studied.has(d), plan = isPlanned(d), here = d === day;
          return (
            <button key={d} type="button" tabIndex={here ? 0 : -1} aria-pressed={here} aria-current={d === today ? "date" : undefined} aria-label={`${long(d)}${on ? ", studied" : plan ? ", planned" : ""}`} onClick={() => setDay(d)}
              style={i ? undefined : { gridColumnStart: ((weekday(d) + 6) % 7) + 1 }}
              className={cn("relative size-9 rounded-full min-[900px]:size-[2.6rem] border-[1.5px] text-[0.9375rem]", on ? "border-foreground bg-foreground font-semibold text-background" : cn("hover:bg-accent", d === today && "font-semibold", plan ? "border-control-border" : "border-transparent text-muted-foreground"), here && "outline-2 outline-offset-2 outline-ring",
                d === today && "after:absolute after:inset-x-0 after:bottom-[0.3125rem] after:mx-auto after:h-[0.125rem] after:w-3.5 after:rounded-full after:bg-current")}>
              {i + 1}
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="mt-5 min-h-44 border-t pt-4">
        <h3 className="type-row mb-2">{long(day)}</h3>
        {entries.length ? (
          <ul className="flex flex-col gap-2.5">
            {entries.map(({ kind, title, note }, i) => {
              const Icon = SIGNS[kind];
              return <li key={i} className="flex gap-3"><Icon aria-hidden="true" className="mt-0.5 size-[1.1875rem] shrink-0 text-muted-foreground" /><span>{title}<span className="type-label block text-muted-foreground">{note}</span></span></li>;
            })}
          </ul>
        ) : <p className="text-muted-foreground">{day === today ? (p.started ? "Nothing yet today." : "Your study days show here after your first lesson.") : day > today && isPlanned(day) ? "A planned study day." : "Nothing on this day."}</p>}
      </div>
      <p className="sr-only">{count(p.activeDays.length, "study day")} in total.</p>
    </section>
  );
}
