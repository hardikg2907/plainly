import { type ReactNode, use, useEffect, useEffectEvent, useRef, useState } from "react";
import { AnswerReview } from "@/components/answer-review";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { isHidden, type LessonLine } from "@/content/outline";
import { loadQuestion } from "@/content/load-question";
import { roundState } from "@/follow/logic";
import { RoundLine } from "@/follow/way-in";
import { Foot, isTyping, MainButton, onControl, Screen } from "@/lesson/screen";
import { seen, showResult } from "@/lesson/seen";
import { interviewPrompt } from "@/lib/ask";
import { useAttempt } from "@/lib/draft";
import { plain } from "@/lib/markup";
import { go } from "@/lib/router";
import { dueNow, useSelect } from "@/lib/store";
import { useTitle } from "@/lib/title";
import { sound } from "@/sound/play";
import { QuestionBar } from "./bar";
import { draftKey, questionAfter } from "./logic";

const lessonLink = "font-medium text-primary-ink underline underline-offset-4";

/** One interview question: say or write, and then compare with a strong answer. Nothing is marked. */
export function Answer({ lesson }: { lesson: LessonLine }) {
  const question = use(loadQuestion(lesson.question))!;
  const [draft, change] = useAttempt(draftKey(question.id), 0);
  const { stage, text } = draft, comparing = stage === "compare";
  const [typing, setTyping] = useState(false);
  const finished = useSelect((p) => Boolean(p.lessons[lesson.id]?.done));
  // On the day when the question is back, the strong answer would give the cases away.
  const due = useSelect((p) => dueNow(p).includes(question.id) && !isHidden(question.id));
  const round = useSelect((p) => roundState(p, lesson));
  const after = questionAfter(question.id);
  const page = useRef<HTMLElement>(null);
  const moved = useRef(false);
  useTitle(`Interview: ${lesson.title}`, question.text);

  const compare = () => { sound("next"); moved.current = true; showResult(); change({ stage: "compare" }); };
  // `done` is the answer box again after a comparison, so the question stays tried.
  const back = comparing ? () => { moved.current = true; change({ stage: "done" }); } : undefined;
  const leave = (to: string) => { if (!seen()) return; sound("next"); go(to); };
  const onward = after ? { to: `/interview/${after.question}`, name: "Next question" } : { to: "/interview", name: "All interview questions" };
  const open = round === "new" || round === "half";
  const main = due ? { to: "/check", name: "Answer it now" }
    : open ? { to: `/follow/${lesson.id}`, name: round === "half" ? "Continue the follow-up round" : "Answer three follow-up questions" }
    : onward;
  const next = comparing ? () => leave(main.to) : compare;

  // The part that had focus is gone after a change. A new page takes the focus itself.
  useEffect(() => {
    if (!moved.current) return;
    if (page.current) for (const el of [page.current, ...page.current.children]) el.scrollTop = 0;
    document.getElementById("ask")?.focus({ preventScroll: true });
  }, [comparing]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (isTyping(e)) return;
    if ((e.key === "Backspace" || e.key === "ArrowLeft") && back) back();
    else if (e.key === "Enter" && !onControl(e)) next();
    else return;
    e.preventDefault();
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const bar = <QuestionBar title={lesson.title} />;
  const source = <Link to={`/lesson/${lesson.id}`} className={lessonLink}>{lesson.title}</Link>;

  if (comparing) {
    return (
      <Screen bar={bar} foot={
        <Foot onBack={back}>
          <MainButton onClick={next}>{main.name}</MainButton>
          {main === onward ? null : <Button size="lg" variant="ghost" className="max-[599px]:px-3 max-[599px]:text-base" aria-label={after ? "Skip to the next question" : undefined} onClick={() => leave(onward.to)}>{after ? "Skip" : "All questions"}</Button>}
        </Foot>
      }>
        <main ref={page} className="lesson-page">
          <div className="mx-auto flex min-h-full w-full max-w-[79rem] animate-fade flex-col justify-center gap-5 px-(--side) py-4 short:gap-4 short:py-3">
            <h2 tabIndex={-1} id="ask" className="lesson-ask max-w-[34em]">{question.text}</h2>
            {due ? <Hidden text={text} /> : <AnswerReview parts={question.parts} answer={text} prompt={interviewPrompt(question.text, text, question.parts.map((p) => `${p.name}: ${plain(p.text)}`))} />}
            {/* While the round is open, the buttons say it all. */}
            {!finished ? <Note>The lesson {source} explains it. The follow-up round opens when you finish the lesson.</Note> : open ? null : <RoundLine lesson={lesson} />}
          </div>
        </main>
      </Screen>
    );
  }
  return (
    <Screen bar={bar} foot={<Foot><MainButton enter={!typing} onClick={next}>Compare with a strong answer</MainButton></Foot>}>
      <main ref={page} className="lesson-sides lesson-ask-first">
        <section aria-label="The question" className="lesson-text">
          <div className="flex animate-fade flex-col gap-5">
            <h2 tabIndex={-1} id="ask" className="lesson-ask">{question.text}</h2>
            {finished ? null : <Note>The lesson {source} explains it.</Note>}
            <div>
              <label htmlFor="mine" className="type-label mb-2 block font-semibold">Your answer</label>
              <textarea id="mine" className="field min-h-48" placeholder="Write a few lines here, or say your answer out loud. Both are fine, and this part has no score." maxLength={4000} value={text}
                onChange={(e) => change({ text: e.target.value })} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); compare(); } }} />
            </div>
          </div>
        </section>
        <div className="lesson-picture lesson-middle">
          <div className="lesson-inner look-size">
            <h3 className="t-title">Cover these points</h3>
            <ol aria-label="The parts of a strong answer" className="flex flex-col">
              {question.parts.map((part, i) => <li key={part.name} className="flex gap-[0.9em] border-b py-[0.7em] text-[1.1em] font-medium last:border-b-0"><span aria-hidden="true" className="w-[1em] text-muted-foreground">{i + 1}</span>{part.name}</li>)}
            </ol>
          </div>
        </div>
      </main>
    </Screen>
  );
}

const Note = ({ children }: { children: ReactNode }) => <p className="type-body text-muted-foreground">{children}</p>;

function Hidden({ text }: { text: string }) {
  return (
    <div className="max-w-2xl">
      <h3 className="type-label mb-2 font-semibold text-muted-foreground">Your words</h3>
      <p className="text-[1.0625rem] leading-relaxed break-words whitespace-pre-wrap">{text.trim() || "You wrote nothing this time."}</p>
      <p className="mt-3 text-muted-foreground">This question is back today. The strong answer is hidden, because it would give away the cases that are due.</p>
    </div>
  );
}
