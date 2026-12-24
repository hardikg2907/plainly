import { useEffect, useRef } from "react";
import { Cases } from "@/components/cases";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { CHECKS } from "@/content/checks";
import { questionOf } from "@/content/questions";
import type { Lesson } from "@/content/types";
import { WORDS } from "@/content/words";
import { useAttempt } from "@/lib/draft";
import { type Draft, finishLesson } from "@/lib/store";
import { FIRST_LESSON } from "@/search/first-lesson";
import { CasesResult, Deeper, isDue, MainPoints, Onward, ReturnDay, Saved, useDue, YourAnswer } from "./what-you-have";

/** Say or write, compare, three cases, done. Every part is saved as it happens. */
export function End({ lesson }: { lesson: Lesson }) {
  const question = questionOf(lesson.question);
  const key = `l-${question.id}`;
  const cases = CHECKS[question.id]!.slice(0, 3);
  const [draft, change] = useAttempt(key, 0);
  const { stage, text, picks, at } = draft;
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  // A new part of the page starts at its top and takes focus. The cases move focus to their own question.
  useEffect(() => {
    if (!first.current) window.scrollTo(0, 0);
    first.current = false;
    if (stage !== "cases") heading.current?.focus({ preventScroll: true });
  }, [stage]);

  const pick = (option: number) => {
    const next = [...picks, option];
    change({ picks: next });
    if (next.length === cases.length) finishLesson(lesson.id, question.id, { got: next.filter((o, i) => o === cases[i]!.ok).length, text }, cases.length);
  };

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 py-8">
      {stage === "write" || stage === "compare" ? <p className="-mb-3 text-[15px] text-muted-foreground">{stage === "write" ? "Now you can answer this. Say it in your own words." : "Compare your answer with a strong one."}</p> : null}
      <h2 tabIndex={-1} id="ask" ref={heading} className={stage === "cases" ? "max-w-[40em] text-[15px] text-muted-foreground" : "max-w-[28em] font-serif text-[26px] leading-snug font-medium min-[900px]:text-[30px]"}>
        {stage === "done" ? "Lesson finished." : question.text}
      </h2>
      {stage === "write" ? <Write draft={draft} change={change} parts={question.parts.map((p) => p.name)} /> : null}
      {stage === "compare" ? (
        <>
          <YourAnswer question={question.id} text={text} />
          <div className="flex flex-wrap items-center gap-3 border-t pt-6">
            <Button onClick={() => change({ stage: "cases" })}>Next: three new cases</Button>
            <Button variant="ghost" className="max-sm:px-0" onClick={() => change({ stage: "write" })}>‹ Change my words</Button>
          </div>
        </>
      ) : null}
      {stage === "cases" ? <Cases cases={cases} picks={picks} at={at} onPick={pick} onNext={() => change(at + 1 < cases.length ? { at: at + 1 } : { stage: "done" })} last="See what is new" /> : null}
      {stage === "done" ? <Done lesson={lesson} right={picks.filter((o, i) => o === cases[i]?.ok).length} of={cases.length} text={text} /> : null}
    </main>
  );
}

function Write({ draft, change, parts }: { draft: Draft; change: (next: Partial<Draft>) => void; parts: string[] }) {
  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <p id="again" className="prose-teach text-muted-foreground">Now say it yourself. Say it out loud, or write a few lines. Both are fine, and this part has no score.</p>
      <ol aria-label="The parts of a strong answer" className="flex list-decimal flex-wrap gap-x-10 gap-y-1 pl-5 font-serif text-[18px]">
        {parts.map((p) => <li key={p}>{p}</li>)}
      </ol>
      <textarea className="field min-h-36 resize-y" aria-labelledby="ask" aria-describedby="again" maxLength={4000} value={draft.text} onChange={(e) => change({ text: e.target.value })}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) change({ stage: "compare" }); }} />
      <div><Button onClick={() => change({ stage: "compare" })}>Compare with a strong answer</Button></div>
    </div>
  );
}

function Done({ lesson, right, of, text }: { lesson: Lesson; right: number; of: number; text: string }) {
  const question = questionOf(lesson.question);
  // On a due day the main points would give the cases away.
  const due = isDue(useDue(question.id));
  const words = WORDS.filter((w) => FIRST_LESSON.get(w.id) === lesson);
  return (
    <div className="flex animate-fade flex-col gap-10">
      <section aria-label="What is new" className="flex flex-col gap-3">
        <CasesResult right={right} of={of} />
        {right >= 2 ? <p className="prose-teach">You can now answer a new interview question: “{question.text}”</p> : (
          <>
            <p className="prose-teach">These ideas need one more look.</p>
            {due ? null : (
              <details>
                <summary className="w-fit font-medium underline underline-offset-4">Read the main points again</summary>
                <div className="mt-3"><MainPoints lesson={lesson} /></div>
              </details>
            )}
          </>
        )}
        <ReturnDay question={question.id} />
        <p className="prose-teach">These cases do not count for your readiness, because you have just read the lesson.</p>
        <Saved />
      </section>

      {words.length ? (
        <section>
          <h3 className="mb-2 font-semibold">Words from this lesson</h3>
          <dl className="grid gap-x-8 sm:grid-cols-2">
            {words.map((w) => <div key={w.id} className="border-b py-2.5"><dt className="font-semibold">{w.name}</dt><dd className="font-serif text-[16px] leading-snug text-muted-foreground">{w.text}</dd></div>)}
          </dl>
        </section>
      ) : null}

      <details>
        <summary className="w-fit font-medium">Your words and the strong answer</summary>
        <div className="mt-4"><YourAnswer question={question.id} text={text} /></div>
      </details>

      <section>
        <h3 className="mb-2 font-semibold">Two follow-up questions</h3>
        <p className="text-muted-foreground">Interviewers often ask these next. Think of your answer first, and then open it.</p>
        {question.more.map((m) => (
          <details key={m.q} className="border-b py-3">
            <summary className="font-serif text-[19px]">{m.q}</summary>
            <p className="prose-teach mt-2 text-muted-foreground"><RichText text={m.a} /></p>
          </details>
        ))}
      </section>

      <Deeper lesson={lesson} />
      <Onward lesson={lesson} />
    </div>
  );
}
