import { BrainIcon, ChevronDownIcon, CircleCheckIcon, CircleDashedIcon, CircleDotDashedIcon, CircleDotIcon, type LucideIcon, RotateCcwIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { QUESTION_LINES as QUESTIONS } from "@/content/lines";
import { LESSON_LIST as LESSONS, PLANNED_QUESTIONS } from "@/content/outline";
import { dayKey, sayDay } from "@/lib/dates";
import { get, lastCold, type Progress as Saved, useProgress } from "@/lib/store";
import { cn } from "@/lib/utils";
import { BeforeAfter } from "@/progress/before-after";
import { answersOf, count, finished, READY_IDS, remembered, rememberedLine, type State, STATE_NAMES, stateOf } from "@/progress/logic";
import { Right, SaveWarning } from "@/progress/parts";
import { RememberedLine } from "@/progress/remembered-line";
import { SavedData } from "@/progress/saved-data";
import { StudyCalendar } from "@/streak/calendar";

type Question = (typeof QUESTIONS)[number];

/** The question whose newest answer is the most recent, so the page opens with then and now. */
const freshest = (p: Saved) => READY_IDS.filter((q) => answersOf(p, q).length > 1).sort((a, b) => answersOf(p, b).at(-1)!.day.localeCompare(answersOf(p, a).at(-1)!.day))[0];

const SIGNS: Record<State, { icon: LucideIcon; look: string }> = {
  new: { icon: CircleDashedIcon, look: "text-muted-foreground" },
  started: { icon: CircleDotDashedIcon, look: "text-foreground" },
  learned: { icon: CircleDotIcon, look: "text-foreground" },
  remembered: { icon: BrainIcon, look: "text-primary-ink" },
  unwritten: { icon: CircleDashedIcon, look: "text-muted-foreground" },
};

function Big({ icon: Icon, n, of, name, text }: { icon: LucideIcon; n: number; of: number; name: string; text: string }) {
  return (
    <div className="flex gap-4">
      <Icon aria-hidden="true" className="mt-2 size-7 shrink-0 text-primary-ink" />
      <div>
        <p className="flex items-baseline gap-2.5"><b className="text-[2.75rem] leading-none font-bold tracking-[-0.028em]">{n}</b><span className="type-row">of {of} {name}</span></p>
        <p className="type-label mt-1.5 text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

function Row({ q, p, open }: { q: Question; p: Saved; open: boolean }) {
  const lesson = LESSONS.find((l) => l.question === q.id)!;
  const state = stateOf(p, q.id), cold = lastCold(p, q.id), due = p.due[q.id], answers = answersOf(p, q.id);
  const { icon: Icon, look } = SIGNS[state], now = due !== undefined && due.day <= dayKey();
  return (
    <li>
      <details open={open} className="group">
        <summary className="press grid list-none grid-cols-[1.375rem_minmax(0,1fr)_1.25rem] items-center gap-x-4 gap-y-1 px-4 py-3.5 transition-colors hover:bg-muted focus-visible:-outline-offset-2 min-[900px]:grid-cols-[1.375rem_minmax(0,1fr)_9.5rem_7.5rem_10.5rem_1.25rem] [&::-webkit-details-marker]:hidden">
          <Icon aria-hidden="true" className={cn("size-[1.375rem]", look)} />
          <span className="type-row font-medium">{q.text}</span>
          <ChevronDownIcon aria-hidden="true" className="size-5 text-muted-foreground transition-transform duration-(--calm) group-open:rotate-180 min-[900px]:order-last" />
          <span className="type-label col-start-2 font-medium min-[900px]:col-start-auto">{STATE_NAMES[state]}</span>
          <span className="type-label col-start-2 text-muted-foreground min-[900px]:col-start-auto">{cold ? <Right got={cold.got} of={cold.of} /> : null}</span>
          <span className={cn("type-label col-start-2 inline-flex items-center gap-1.5 min-[900px]:col-start-auto", now ? "font-semibold text-primary-ink" : "text-muted-foreground")}>
            {due ? <><RotateCcwIcon aria-hidden="true" className="size-4 shrink-0" />Back {sayDay(due.day)}</> : null}
          </span>
        </summary>
        <div className="flex flex-col gap-5 px-4 pt-2 pb-6 min-[700px]:pl-[3.375rem]">
          {answers.length ? <BeforeAfter answers={answers} /> : null}
          {state === "new" || state === "started" ? <div><Button asChild variant="outline" size="sm"><Link to={`/lesson/${lesson.id}`}>Open “{lesson.title}”</Link></Button></div>
            : now ? <div><Button asChild variant="outline" size="sm"><Link to="/check">Answer it now</Link></Button></div> : null}
        </div>
      </details>
    </li>
  );
}

function When({ p }: { p: Saved }) {
  const due = Object.keys(p.due).filter((q) => READY_IDS.includes(q)).sort((a, b) => p.due[a]!.day.localeCompare(p.due[b]!.day))[0];
  return (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 rounded-[0.625rem] border border-dashed border-control-border px-6 py-8 text-center">
      <RotateCcwIcon aria-hidden="true" className="size-6 text-primary-ink" />
      <p className="type-row">{due ? (p.due[due]!.day <= dayKey() ? "Your first question is back today" : `Your first question comes back ${sayDay(p.due[due]!.day)}`) : "Your line starts after the first lesson"}</p>
      <p className="max-w-[44ch] text-muted-foreground">{due ? "From that day, this place shows how many questions you remember." : "Two days after a lesson, its question comes back. From then on, this place shows how many you remember."}</p>
    </div>
  );
}

export default function Progress() {
  const p = useProgress();
  const [open] = useState(() => freshest(get()));
  const { n, of } = finished(p), points = rememberedLine(p);
  const later = PLANNED_QUESTIONS;
  return (
    <Page wide title="Progress" className="[&>div:last-child]:gap-10">
      <SaveWarning />
      <div className="grid gap-6 min-[900px]:grid-cols-[27rem_minmax(0,1fr)]">
        <StudyCalendar p={p} />
        <div className="flex flex-col gap-7 rounded-xl border px-5 py-6 min-[900px]:p-6">
          <div className="grid gap-6 min-[600px]:grid-cols-2">
            <Big icon={CircleCheckIcon} n={n} of={of} name="finished" text="Lessons that you have done." />
            <Big icon={BrainIcon} n={remembered(p)} of={READY_IDS.length} name="remembered" text="Questions with all three cases right on the last return day." />
          </div>
          <section aria-labelledby="line" className="flex flex-1 flex-col">
            <h2 id="line" className="type-row mb-4">Remembered questions, day by day</h2>
            <div className="flex-1">{points.length ? <RememberedLine points={points} top={READY_IDS.length} /> : <When p={p} />}</div>
          </section>
        </div>
      </div>
      <section aria-labelledby="answers">
        <h2 id="answers" className="type-section">Your questions</h2>
        <p className="mb-4 text-muted-foreground">Open one to see your first answer next to your newest one.</p>
        <ul className="divide-y overflow-hidden rounded-[0.625rem] border">{QUESTIONS.map((q) => <Row key={q.id} q={q} p={p} open={q.id === open} />)}</ul>
        {later ? <p className="type-label mt-3 text-muted-foreground">{count(later, "more question belongs", "more questions belong")} to chapters that are planned.</p> : null}
      </section>
      <SavedData />
    </Page>
  );
}
