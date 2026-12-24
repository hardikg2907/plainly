import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { Page } from "@/components/page";
import { QUESTIONS } from "@/content/questions";
import type { Question } from "@/content/types";
import { dayKey, sayDay } from "@/lib/dates";
import { get, lastCold, type Progress, useProgress } from "@/lib/store";
import { BeforeAfter } from "@/progress/before-after";
import { answersOf, GOAL, HIGHEST, history, READY_IDS, score } from "@/progress/logic";
import { Parts, SaveWarning, ScoreBar } from "@/progress/parts";
import { SavedData } from "@/progress/saved-data";
import { ScoreLine } from "@/progress/score-line";

/** The question whose newest answer is the most recent, so the page opens with a before and after. */
const freshest = (p: Progress) => READY_IDS.filter((q) => answersOf(p, q).length > 1).sort((a, b) => answersOf(p, b).at(-1)!.day!.localeCompare(answersOf(p, a).at(-1)!.day!))[0];

function Row({ q, p, open }: { q: Question; p: Progress; open: boolean }) {
  const written = q.parts.length > 0;
  const cold = written ? lastCold(p, q.id) : null;
  const due = p.due[q.id];
  return (
    <details open={open} className="group border-b">
      <summary className="flex list-none items-start gap-4 py-4 hover:bg-accent/60 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-1 flex-col gap-1.5 min-[700px]:flex-row min-[700px]:justify-between min-[700px]:gap-8">
          <span className="font-serif text-[19px] leading-snug">{q.text}</span>
          <span className="shrink-0 pt-0.5 text-[14px] text-muted-foreground min-[700px]:w-36">{cold ? <Parts got={cold.got} of={cold.of} /> : written ? "Not counted yet" : "No lesson yet"}</span>
        </span>
        <ChevronDownIcon aria-hidden="true" className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-5 pt-2 pb-8">
        <BeforeAfter answers={answersOf(p, q.id)} />
        {written ? due ? <p className="text-[14px] text-muted-foreground">{due.day <= dayKey() ? "This question is due now." : `This question comes back ${sayDay(due.day)}.`}</p> : null
          : <p className="text-[14px] text-muted-foreground">The lesson for this question is not written yet, so it adds nothing to the score.</p>}
      </div>
    </details>
  );
}

export default function Readiness() {
  const p = useProgress();
  const [open] = useState(() => freshest(get()));
  const now = score(p), points = history(p);
  const counted = READY_IDS.filter((q) => lastCold(p, q)).length;
  return (
    <Page wide title="Readiness">
      <SaveWarning />
      <div className="-mt-2 grid items-start gap-10 min-[900px]:grid-cols-[2fr_3fr] min-[900px]:gap-16">
        <div>
          <p className="mb-3 font-serif text-[72px] leading-none">{now}<span className="ml-3 font-sans text-[15px] text-muted-foreground">out of 100</span></p>
          <ScoreBar score={now} />
          <p className="text-muted-foreground">One chapter is written, so {HIGHEST} is the highest score today.</p>
        </div>
        <ScoreLine points={points} />
      </div>
      <section aria-labelledby="counted">
        <h2 id="counted" className="mb-2 font-semibold">How it is counted</h2>
        <div className="prose-teach text-muted-foreground">
          <p>There are ten questions, and each one is worth 10 points. If you said 3 of its 4 parts, you get 7.5 points. The goal is {GOAL}.</p>
          <p className="mt-3">Only an answer without help counts: the one before a lesson, or the one on a day when the question comes back. An answer right after a lesson does not count, because you have just read it.</p>
        </div>
      </section>
      <section aria-labelledby="answers">
        <h2 id="answers" className="font-serif text-[26px] font-medium">Your answers, then and now</h2>
        <p className="mt-1 mb-3 text-muted-foreground">{counted ? `${counted} of ten questions ${counted === 1 ? "has" : "have"} a counted answer.` : "No question has a counted answer yet."} Open one to see how your answer changed.</p>
        <div className="border-t">{QUESTIONS.map((q) => <Row key={q.id} q={q} p={p} open={q.id === open} />)}</div>
      </section>
      <SavedData />
    </Page>
  );
}
