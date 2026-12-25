import { use, useEffect, useEffectEvent, useRef, useState } from "react";
import { Cases } from "@/components/cases";
import { questionOf } from "@/content/questions";
import type { Lesson } from "@/content/types";
import { useAttempt } from "@/lib/draft";
import { finishLesson, useProgress } from "@/lib/store";
import { answered as answerSound, sound } from "@/sound/play";
import { useWarmMoment } from "@/streak/use-moment";
import { LessonBar } from "./bar";
import { Done } from "./done";
import { loadCases } from "./load";
import { WholePicture } from "./picture";
import type { LessonPart } from "./parts";
import { placeIn } from "./place";
import { focusNext, Foot, isTyping, MainButton, onControl, Screen } from "./screen";
import { seen } from "./seen";
import { YourAnswer } from "./what-you-have";

/** Say or write, compare, three cases, done. Every part is saved as it happens. */
export function End({ lesson, onLeave, onJump }: { lesson: Lesson; onLeave?: () => void; onJump: (part: LessonPart) => void }) {
  const question = questionOf(lesson.question);
  const cases = use(loadCases(lesson.id));
  const [draft, change] = useAttempt(`l-${question.id}`, 0);
  const { stage, text, picks, at } = draft;
  const [typing, setTyping] = useState(false);
  const page = useRef<HTMLElement>(null);
  const p = useProgress();
  // A new part starts at its top and takes focus. The cases move focus to their own question.
  useEffect(() => {
    if (page.current) for (const el of [page.current, ...page.current.children]) el.scrollTop = 0;
    if (stage !== "cases") document.getElementById("ask")?.focus({ preventScroll: true });
  }, [stage, at]);
  // The option that had focus is gone after an answer.
  const answered = picks.length > at;
  useEffect(() => { if (stage === "cases" && answered) focusNext(); }, [stage, answered]);

  useWarmMoment(stage === "cases" && at === cases.length - 1);

  const pick = (option: number) => {
    const next = [...picks, option];
    answerSound(option === cases[at]!.ok);
    change({ picks: next });
    if (next.length === cases.length) finishLesson(lesson.id, question.id, { got: next.filter((o, i) => o === cases[i]!.ok).length, text }, cases.length);
  };
  const nextCase = () => {
    if (!seen()) return;
    const last = at + 1 === cases.length;
    sound(last ? "finished" : "next");
    change(last ? { stage: "done" } : { at: at + 1 });
  };
  const next = { write: () => { sound("next"); change({ stage: "compare" }); }, compare: () => { sound("part"); change({ stage: "cases" }); }, cases: nextCase, done: () => {} }[stage];
  const back = { write: onLeave, compare: () => change({ stage: "write" }), cases: () => change({ stage: "compare" }), done: undefined }[stage];

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (stage === "done" || isTyping(e)) return;
    if ((e.key === "Backspace" || e.key === "ArrowLeft") && back) back();
    // The cases handle Enter together with their number keys.
    else if (e.key === "Enter" && stage !== "cases" && !onControl(e)) next();
    else return;
    e.preventDefault();
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const place = placeIn(lesson, { lessons: { [lesson.id]: { step: lesson.steps.length + 1, done: null } }, drafts: p.drafts });
  const bar = <LessonBar lesson={lesson} place={place} onJump={onJump} />;

  if (stage === "done") return <Screen bar={bar}><Done lesson={lesson} right={picks.filter((o, i) => o === cases[i]?.ok).length} of={cases.length} text={text} /></Screen>;
  if (stage === "compare") {
    return (
      <Screen bar={bar} foot={<Foot onBack={back}><MainButton onClick={next}>Go to the three cases</MainButton></Foot>}>
        <main ref={page} className="lesson-page">
          <div className="mx-auto flex min-h-full w-full max-w-[79rem] animate-fade flex-col justify-center gap-7 px-(--side) py-8">
            <h2 tabIndex={-1} id="ask" className="lesson-ask max-w-[34em]">{question.text}</h2>
            <YourAnswer question={question.id} text={text} />
          </div>
        </main>
      </Screen>
    );
  }
  return (
    <Screen bar={bar} foot={
      <Foot onBack={back}>
        {stage === "write" ? <MainButton enter={!typing} onClick={next}>Compare with a strong answer</MainButton>
          : answered ? <MainButton onClick={next}>{at + 1 < cases.length ? "Next case" : "See your result"}</MainButton>
            : <MainButton disabled enter={false}>Choose an answer</MainButton>}
      </Foot>
    }>
      <main ref={page} className="lesson-sides lesson-ask-first">
        <section aria-label="Lesson step" className="lesson-text">
          {stage === "write" ? (
            <div className="flex animate-fade flex-col gap-5">
              <h2 tabIndex={-1} id="ask" className="lesson-ask">{question.text}</h2>
              <div>
                <label htmlFor="mine" className="type-label mb-2 block font-semibold">Your answer</label>
                <textarea id="mine" className="field min-h-48" placeholder="Write a few lines here, or say your answer out loud. Both are fine, and this part has no score." maxLength={4000} value={text}
                  onChange={(e) => change({ text: e.target.value })} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}
                  onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) next(); }} />
              </div>
            </div>
          ) : <Cases cases={cases} picks={picks} at={at} onPick={pick} onNext={next} />}
        </section>
        <WholePicture lesson={lesson}>
          {stage === "write" ? (
            <>
              <h3 className="t-title">Cover these points</h3>
              <ol aria-label="The parts of a strong answer" className="flex flex-col">
                {question.parts.map((part, i) => <li key={part.name} className="flex gap-[0.9em] border-b py-[0.7em] text-[1.1em] font-medium last:border-b-0"><span aria-hidden="true" className="w-[1em] text-muted-foreground">{i + 1}</span>{part.name}</li>)}
              </ol>
            </>
          ) : (
            <>
              <h3 className="t-small mb-[0.4em] text-muted-foreground">The interview question</h3>
              <p className="text-[1.22em] leading-snug font-medium text-pretty">{question.text}</p>
            </>
          )}
        </WholePicture>
      </main>
    </Screen>
  );
}
