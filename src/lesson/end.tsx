import { useEffect, useRef, useState } from "react";
import { AnswerReview } from "@/components/answer-review";
import { Link } from "@/components/link";
import { PractiseLinks } from "@/components/practise-links";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { LESSONS } from "@/content/lessons";
import { questionOf } from "@/content/questions";
import type { Lesson } from "@/content/types";
import { WORDS } from "@/content/words";
import { interviewPrompt } from "@/lib/ask";
import { dayKey, sayDay } from "@/lib/dates";
import { finishLesson, get } from "@/lib/store";
import { FIRST_LESSON } from "@/search/first-lesson";

export function End({ lesson }: { lesson: Lesson }) {
  const question = questionOf(lesson.question);
  const [phase, setPhase] = useState<"say" | "compare" | "done">("say");
  const [answer, setAnswer] = useState("");
  const [ticks, setTicks] = useState<number[]>([]);
  const of = question.parts.length;
  const heading = useRef<HTMLHeadingElement>(null);
  // Only a new part of the page moves focus, never a key press in the answer box.
  useEffect(() => heading.current?.focus({ preventScroll: true }), [phase]);

  const move = (to: "compare" | "done") => {
    setPhase(to);
    window.scrollTo(0, 0);
  };
  const save = () => {
    finishLesson(lesson.id, question.id, { got: ticks.length, text: answer }, of);
    move("done");
  };
  const due = phase === "done" ? get().due[question.id]?.day : undefined;
  const next = LESSONS[LESSONS.indexOf(lesson) + 1];
  const words = WORDS.filter((w) => FIRST_LESSON.get(w.id) === lesson);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 py-8">
      {phase === "done" ? null : <p className="-mb-3 text-[15px] text-muted-foreground">{phase === "say" ? "Now you can answer this. Say it in your own words." : "Compare your answer with a strong one."}</p>}
      <h2 tabIndex={-1} id="ask" ref={heading} className="max-w-[28em] font-serif text-[26px] leading-snug font-medium min-[900px]:text-[30px]">
        {phase === "done" ? "Now you can answer:" : question.text}
      </h2>

      {phase === "say" ? (
        <div className="grid gap-8 min-[900px]:grid-cols-[2fr_3fr]">
          <section id="outline">
            <h3 className="mb-2 text-[15px] text-muted-foreground">A strong answer has {of} parts</h3>
            <ol className="flex flex-col border-t">
              {question.parts.map((p, i) => <li key={p.name} className="flex gap-3 border-b py-2.5 font-serif text-[20px]"><span className="text-muted-foreground">{i + 1}</span>{p.name}</li>)}
            </ol>
          </section>
          <div className="flex flex-col gap-4">
            <label htmlFor="own" className="prose-teach">Say one or two sentences for each part out loud. You can also write a few lines, if you like that more.</label>
            <textarea id="own" className="field min-h-32 resize-y" aria-describedby="outline" maxLength={4000} value={answer} onChange={(e) => setAnswer(e.target.value)} />
            <div><Button onClick={() => move("compare")}>Compare with a strong answer</Button></div>
          </div>
        </div>
      ) : null}

      {phase === "compare" ? (
        <>
          <AnswerReview parts={question.parts} answer={answer.trim() || "You said it out loud."} ticks={ticks} onTicks={setTicks} />
          <div><Button onClick={save}>Finish the lesson</Button></div>
        </>
      ) : null}

      {phase === "done" ? (
        <div className="flex animate-fade flex-col gap-9">
          <p className="-mt-3 max-w-[34em] border-l-[3px] border-foreground pl-4 font-serif text-[22px] leading-snug">{question.text}</p>

          <p className="prose-teach">
            You had {ticks.length} of {of} parts. {due && due > dayKey() ? `The question comes back ${sayDay(due)}, ` : "The question is due now, "}
            when the lesson is no longer fresh. Only that answer counts for your readiness, because it shows what stayed.
            {due && due <= dayKey() ? <> <Link to="/check" className="underline underline-offset-4">Answer it now</Link>.</> : null}
          </p>

          <div className="flex flex-wrap gap-3">
            {next ? <Button asChild><Link to={`/lesson/${next.id}`}>Next: {next.title}</Link></Button> : null}
            <Button asChild variant={next ? "outline" : "default"}><Link to="/">Back to Today</Link></Button>
          </div>

          <section>
            <h3 className="mb-2 font-semibold">Words that you know now</h3>
            <dl className="grid gap-x-8 sm:grid-cols-2">
              {words.map((w) => <div key={w.id} className="border-b py-2.5"><dt className="font-semibold">{w.name}</dt><dd className="font-serif text-[16px] leading-snug text-muted-foreground">{w.text}</dd></div>)}
            </dl>
          </section>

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

          <section>
            <h3 className="font-semibold">Practise this with AI</h3>
            <p className="mb-3 text-muted-foreground">It opens a chat with the question and your answer filled in.</p>
            <PractiseLinks prompt={interviewPrompt(question.text, answer)} />
          </section>

          <section className="pb-6">
            <h3 className="mb-2 font-semibold">Go deeper</h3>
            <ul className="flex flex-col gap-3">
              {lesson.links.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="font-serif text-[19px] underline underline-offset-4">{l.title}</a>
                  <p className="text-[14px] text-muted-foreground">{l.type}, {l.length}, from {l.from}. {l.why}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}
    </main>
  );
}
