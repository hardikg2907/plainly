import { CheckIcon, FlameIcon, RotateCcwIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { questionOf } from "@/content/outline";
import { dayKey, parseDay, sayDay } from "@/lib/dates";
import { type Progress, streak } from "@/lib/store";
import { cn } from "@/lib/utils";
import { CHECK_MINUTES, count, dueIds, waitingIds, week, type WeekDay } from "@/progress/logic";

const Card = ({ icon, title, id, children }: { icon: ReactNode; title: string; id: string; children: ReactNode }) => (
  <section aria-labelledby={id} className="rounded-[0.625rem] border p-[1.125rem]">
    <h2 id={id} className="flex items-center gap-[0.5625rem] text-[1rem] leading-[1.4] font-semibold [&_svg]:size-[1.1875rem] [&_svg]:text-primary-ink">{icon}{title}</h2>
    {children}
  </section>
);

/** The question that is due, or the day when the next one comes. */
export function Back({ p }: { p: Progress }) {
  const due = dueIds(p), next = waitingIds(p)[0];
  if (!due.length) {
    return (
      <Card id="back" icon={<RotateCcwIcon aria-hidden="true" />} title="Questions that come back">
        <p className="mt-2.5 text-muted-foreground">{next ? `The next question comes back ${sayDay(p.due[next]!.day)}.` : "Two days after a lesson, its question comes back, to check what you remember."}</p>
      </Card>
    );
  }
  return (
    <Card id="back" icon={<RotateCcwIcon aria-hidden="true" />} title={due.length === 1 ? "Back today" : `${due.length} questions back today`}>
      <p className="mt-2.5 mb-3.5 leading-[1.45]">{questionOf(due[0]!).text}</p>
      <Button asChild variant="outline" size="sm"><Link to="/check">Answer, {due.length * CHECK_MINUTES} min</Link></Button>
    </Card>
  );
}

const name = (day: string, weekday: "narrow" | "long") => parseDay(day).toLocaleDateString("en-GB", { weekday });
const say = (d: WeekDay, today: string) => [`${name(d.day, "long")}${d.day === today ? ", today" : ""}`, d.done ? "studied" : "", d.due ? `${count(d.due, "question comes", "questions come")} back` : ""].filter(Boolean).join(": ");

/** The seven days of this week. The arrow stands on each day when a question comes back. */
export function StudyWeek({ p }: { p: Progress }) {
  const today = dayKey(), days = week(p, today), run = streak(p, today);
  return (
    <Card id="week" icon={<FlameIcon aria-hidden="true" />} title={run ? `${count(run, "study day")} in a row` : "Your week"}>
      <ol className="type-small mt-3.5 grid grid-cols-7 text-center text-muted-foreground">
        {days.map((d) => (
          <li key={d.day} aria-current={d.day === today ? "date" : undefined} data-tip={d.due ? `${count(d.due, "question comes", "questions come")} back` : undefined}>
            <span className="sr-only">{say(d, today)}</span>
            <span aria-hidden="true" className={cn(d.day === today && "font-semibold text-foreground")}>{name(d.day, "narrow")}</span>
            <span aria-hidden="true" className={cn("mx-auto mt-1.5 grid size-7 place-items-center rounded-full border-[1.5px]", d.done ? "border-foreground bg-foreground text-background" : d.day === today && "border-2 border-primary")}>
              {d.done ? <CheckIcon className="size-[0.9375rem]" strokeWidth={3} /> : null}
            </span>
            {days.some((x) => x.due) ? <span aria-hidden="true" className="mt-1.5 grid h-4 place-items-center">{d.due ? <RotateCcwIcon className="size-4 text-primary-ink" strokeWidth={2.2} /> : null}</span> : null}
          </li>
        ))}
      </ol>
    </Card>
  );
}
