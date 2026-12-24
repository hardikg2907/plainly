import { useEffect, useRef, useState } from "react";
import { AnswerReview } from "@/components/answer-review";
import { Link } from "@/components/link";
import { PractiseLinks } from "@/components/practise-links";
import { Button } from "@/components/ui/button";
import { LESSONS } from "@/content/lessons";
import { questionOf } from "@/content/questions";
import type { Lesson } from "@/content/types";
import { interviewPrompt } from "@/lib/ask";
import { dayKey, sayDay } from "@/lib/dates";
import { finishLesson, get } from "@/lib/store";

export function End({ lesson, start }: { lesson: Lesson; start: string }) {
  const question = questionOf(lesson.question);
  const [phase, setPhase] = useState<"write" | "review" | "done">("write");
  const [answer, setAnswer] = useState("");
  const [ticks, setTicks] = useState<number[]>([]);
  const [startTicks, setStartTicks] = useState<number[]>([]);
  const of = question.parts.length;
  const heading = useRef<HTMLHeadingElement>(null);
  // Only a new part of the page moves focus, never a key press in the answer box.
  useEffect(() => heading.current?.focus({ preventScroll: true }), [phase]);

  const move = (to: "review" | "done") => {
    setPhase(to);
    window.scrollTo(0, 0);
  };
  const save = () => {
    finishLesson(lesson.id, question.id, { got: ticks.length, text: answer }, { got: start ? startTicks.length : 0, text: start }, of);
    move("done");
  };
  const due = phase === "done" ? get().due[question.id]?.day : undefined;
  const next = LESSONS[LESSONS.indexOf(lesson) + 1];

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 py-8">
      <h2 tabIndex={-1} id="ask" ref={heading} className="max-w-[28em] font-serif text-[26px] leading-snug font-medium min-[900px]:text-[30px]">
        {phase === "done" ? "Lesson finished." : question.text}
      </h2>

      {phase === "write" ? (
        <div className="flex max-w-2xl flex-col gap-5">
          <p id="again" className="prose-teach text-muted-foreground">The same question as at the start. The diagram is gone on purpose. Say your answer out loud, then write the short version.</p>
          <textarea className="field min-h-36 resize-y" aria-labelledby="ask" aria-describedby="again" maxLength={4000} value={answer} onChange={(e) => setAnswer(e.target.value)} />
          <div><Button onClick={() => move("review")}>Compare with a strong answer</Button></div>
        </div>
      ) : null}

      {phase === "review" ? (
        <>
          <AnswerReview parts={question.parts} answer={answer} ticks={ticks} onTicks={setTicks} start={start ? { answer: start, ticks: startTicks, onTicks: setStartTicks } : undefined} />
          <div><Button onClick={save}>Finish the lesson</Button></div>
        </>
      ) : null}

      {phase === "done" ? (
        <div className="flex animate-fade flex-col gap-10">
          <section aria-label="Before and after" className="grid gap-4 sm:grid-cols-2">
            {([["At the start", start, start ? startTicks.length : 0], ["Now", answer, ticks.length]] as const).map(([title, text, got]) => (
              <div key={title} className="border-t-2 border-foreground pt-2">
                <h3 className="text-[14px] font-semibold text-muted-foreground">{title}</h3>
                <p className="font-serif text-[30px]">{got} of {of} parts</p>
                <p className="line-clamp-4 font-serif text-[16px] break-words">{text.trim() || (title === "Now" ? "You wrote nothing this time." : "You did not know yet.")}</p>
              </div>
            ))}
          </section>

          <p className="prose-teach">
            {due && due > dayKey() ? `This question comes back ${sayDay(due)}. ` : "This question is due now. "}
            Today’s answer does not count for your readiness, because you have just read the lesson. Only an answer without help counts.
            {due && due <= dayKey() ? <> <Link to="/check" className="underline underline-offset-4">Answer it now</Link>.</> : null}
          </p>

          <section>
            <h3 className="mb-2 font-semibold">Two follow-up questions</h3>
            {question.more.map((m) => (
              <details key={m.q} className="border-b py-3">
                <summary className="font-serif text-[19px]">{m.q}</summary>
                <p className="prose-teach mt-2 text-muted-foreground">{m.a}</p>
              </details>
            ))}
          </section>

          <section>
            <h3 className="font-semibold">Practise this with AI</h3>
            <p className="mb-3 text-muted-foreground">It opens a chat with the question and your answer filled in.</p>
            <PractiseLinks prompt={interviewPrompt(question.text, answer)} />
          </section>

          <section>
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

          <div className="flex flex-wrap gap-3 pb-6">
            {next ? <Button asChild><Link to={`/lesson/${next.id}`}>Next: {next.title}</Link></Button> : null}
            <Button asChild variant={next ? "outline" : "default"}><Link to="/">Back to Today</Link></Button>
          </div>
        </div>
      ) : null}
    </main>
  );
}
