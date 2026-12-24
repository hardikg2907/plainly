import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { QUESTIONS } from "@/content/questions";
import { LESSONS } from "@/content/lessons";
import type { Question } from "@/content/types";
import { dayKey, sayDay } from "@/lib/dates";
import { get, lastCold, type Progress, useProgress } from "@/lib/store";
import { cn } from "@/lib/utils";
import { BeforeAfter } from "@/progress/before-after";
import { ALL_IDS, answersOf, count, GOAL, HIGHEST, history, READY_IDS, score, type State, STATE_NAMES, stateOf, WORTH, WRITTEN_CHAPTERS } from "@/progress/logic";
import { Right, SaveWarning, ScoreBar } from "@/progress/parts";
import { NextRaise } from "@/progress/raise";
import { SavedData } from "@/progress/saved-data";
import { ScoreLine } from "@/progress/score-line";

const STATES: State[] = ["new", "learned", "remembered", "unwritten"];

/** The question whose newest answer is the most recent, so the page opens with then and now. */
const freshest = (p: Progress) => READY_IDS.filter((q) => answersOf(p, q).length > 1).sort((a, b) => answersOf(p, b).at(-1)!.day.localeCompare(answersOf(p, a).at(-1)!.day))[0];

/** Shape carries the state, so it does not depend on colour. */
function Sign({ state }: { state: State }) {
  return (
    <span aria-hidden="true" className={cn("grid size-5 shrink-0 place-content-center rounded-full border-[1.5px]", state === "unwritten" ? "border-transparent" : state === "new" ? "border-dashed border-muted-foreground" : "border-foreground", state === "remembered" && "bg-foreground text-background")}>
      {state === "remembered" ? <CheckIcon className="size-3.5" strokeWidth={3} /> : state === "learned" ? <span className="size-2 rounded-full bg-foreground" /> : state === "unwritten" ? <span className="h-0.5 w-3 bg-muted-foreground" /> : null}
    </span>
  );
}

function Row({ q, p, open }: { q: Question; p: Progress; open: boolean }) {
  const lesson = LESSONS.find((l) => l.question === q.id);
  const state = stateOf(p, q.id);
  const cold = lastCold(p, q.id);
  const due = p.due[q.id];
  const answers = answersOf(p, q.id);
  return (
    <details open={open} className="group border-b">
      <summary className="flex list-none items-start gap-4 py-4 hover:bg-accent/60 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-1 flex-col gap-1.5 min-[700px]:flex-row min-[700px]:justify-between min-[700px]:gap-8">
          <span className="font-serif text-[19px] leading-snug">{q.text}</span>
          <span className="shrink-0 pt-0.5 text-[14px] min-[700px]:w-44">
            <span className={cn("flex items-center gap-2", state === "new" || state === "unwritten" ? "text-muted-foreground" : "font-semibold")}><Sign state={state} />{STATE_NAMES[state]}</span>
            {cold ? <span className="mt-1 block text-muted-foreground"><Right got={cold.got} of={cold.of} /></span> : null}
          </span>
        </span>
        <ChevronDownIcon aria-hidden="true" className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-5 pt-2 pb-8">
        {answers.length ? <BeforeAfter answers={answers} /> : null}
        {!lesson ? <p className="text-[14px] text-muted-foreground">The lesson for this question is not written yet, so it adds nothing to the score.</p>
          : state === "new" ? <p><Link to={`/lesson/${lesson.id}`} className="underline underline-offset-4">Learn it in “{lesson.title}”</Link></p>
            : due ? <p className="text-[14px] text-muted-foreground">{due.day <= dayKey() ? <Link to="/check" className="underline underline-offset-4">This question is due now.</Link> : `This question comes back ${sayDay(due.day)}.`}</p> : null}
      </div>
    </details>
  );
}

export default function Readiness() {
  const p = useProgress();
  const [open] = useState(() => freshest(get()));
  const now = score(p), points = history(p);
  const learned = ALL_IDS.filter((q) => ["learned", "remembered"].includes(stateOf(p, q))).length;
  const counts = STATES.map((s) => ({ state: s, n: ALL_IDS.filter((q) => stateOf(p, q) === s).length }));
  return (
    <Page wide title="Readiness">
      <SaveWarning />
      <div className="-mt-2 grid items-start gap-10 min-[900px]:grid-cols-[2fr_3fr] min-[900px]:gap-16">
        <div>
          <p className="mb-3 font-semibold">{learned ? `You have learned ${count(learned, "question")}.` : "You have not learned a question yet."}</p>
          <p className="mb-3 font-serif text-[72px] leading-none">{now}<span className="ml-3 font-sans text-[15px] text-muted-foreground">out of 100</span></p>
          <ScoreBar score={now} />
          <NextRaise p={p} />
          {HIGHEST < 100 ? <p className="mt-2 text-muted-foreground">{WRITTEN_CHAPTERS === 1 ? "One chapter is" : `${WRITTEN_CHAPTERS} chapters are`} written, so {HIGHEST} is the highest score today.</p> : null}
        </div>
        <ScoreLine points={points} />
      </div>
      <section aria-labelledby="counted">
        <h2 id="counted" className="mb-2 font-semibold">How it is counted</h2>
        <div className="prose-teach text-muted-foreground">
          <p>The score starts at 0. When a question comes back, you answer three new cases. It counts your newest such day, so it can also fall a little.</p>
          <p className="mt-3">Cases right after a lesson do not count, because you have just read it.</p>
          <p className="mt-3">There are {ALL_IDS.length} questions, and each is worth {Number.isInteger(100 / ALL_IDS.length) ? "" : "about "}{WORTH} points. You get a share for each case that is right. The goal is {GOAL}.</p>
          <p className="mt-3">The score shows that you understand the ideas. Saying them well needs practice out loud.</p>
        </div>
      </section>
      <section aria-labelledby="answers">
        <h2 id="answers" className="font-serif text-[26px] font-medium">Your answers, then and now</h2>
        <p className="mt-1 text-muted-foreground">Open a question to compare your first answer with your newest one.</p>
        <ul className="my-4 flex flex-wrap gap-x-6 gap-y-2">
          {counts.filter((c) => c.state !== "unwritten" || c.n > 0).map((c) => <li key={c.state} className="flex items-center gap-2"><Sign state={c.state} /><b className="font-semibold">{c.n}</b> {STATE_NAMES[c.state].toLowerCase()}</li>)}
        </ul>
        <p className="mb-3 text-[14px] text-muted-foreground">A question is remembered when all three cases are right on a return day.</p>
        <div className="border-t">{QUESTIONS.map((q) => <Row key={q.id} q={q} p={p} open={q.id === open} />)}</div>
      </section>
      <SavedData />
    </Page>
  );
}
