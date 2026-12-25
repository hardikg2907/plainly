import { use, useEffect, useEffectEvent, useRef } from "react";
import { Cases } from "@/components/cases";
import type { Lesson } from "@/content/types";
import { useAttempt } from "@/lib/draft";
import { LAST } from "@/lib/old-steps";
import { finishLesson, useProgress } from "@/lib/store";
import { answered as answerSound, sound } from "@/sound/play";
import { useWarmMoment } from "@/streak/use-moment";
import { LessonBar } from "./bar";
import { Done } from "./done";
import { loadCases } from "./load";
import type { LessonPart } from "./parts";
import { placeIn } from "./place";
import { focusNext, Foot, isTyping, MainButton, Screen } from "./screen";
import { seen } from "./seen";

/** Three cases, then the done screen. Every answer is saved as it happens. */
export function End({ lesson, onLeave, onJump }: { lesson: Lesson; onLeave?: () => void; onJump: (part: LessonPart) => void }) {
  const cases = use(loadCases(lesson.id));
  const [draft, change] = useAttempt(`l-${lesson.question}`, 0);
  const { picks, at } = draft, done = draft.stage === "done";
  const page = useRef<HTMLElement>(null);
  const p = useProgress();
  // A new screen starts at its top. The cases move the focus to their own question.
  useEffect(() => {
    if (page.current) for (const el of [page.current, ...page.current.children]) el.scrollTop = 0;
    if (done) document.getElementById("ask")?.focus({ preventScroll: true });
  }, [done, at]);
  // The option that had focus is gone after an answer.
  const answered = picks.length > at;
  useEffect(() => { if (!done && answered) focusNext(); }, [done, answered]);

  useWarmMoment(!done && at === cases.length - 1);

  const pick = (option: number) => {
    const next = [...picks, option];
    answerSound(option === cases[at]!.ok);
    change({ stage: "cases", picks: next });
    if (next.length === cases.length) finishLesson(lesson.id, lesson.question, { got: next.filter((o, i) => o === cases[i]!.ok).length, text: draft.text }, cases.length);
  };
  const next = () => {
    if (!seen()) return;
    const last = at + 1 === cases.length;
    sound(last ? "finished" : "next");
    change(last ? { stage: "done" } : { stage: "cases", at: at + 1 });
  };
  const back = done ? undefined : at > 0 ? () => change({ stage: "cases", at: at - 1 }) : onLeave;

  // The cases handle Enter and the number keys.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (isTyping(e) || !back || (e.key !== "Backspace" && e.key !== "ArrowLeft")) return;
    back();
    e.preventDefault();
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const place = placeIn(lesson, { lessons: { [lesson.id]: { step: LAST, done: null } }, drafts: p.drafts, gaps: p.gaps });
  const bar = <LessonBar lesson={lesson} place={place} onJump={onJump} />;

  if (done) return <Screen bar={bar}><Done lesson={lesson} right={picks.filter((o, i) => o === cases[i]?.ok).length} of={cases.length} onJump={onJump} /></Screen>;
  return (
    <Screen bar={bar} foot={
      <Foot onBack={back}>
        {answered ? <MainButton onClick={next}>{at + 1 < cases.length ? "Next case" : "See your result"}</MainButton> : <MainButton disabled enter={false}>Choose an answer</MainButton>}
      </Foot>
    }>
      <main ref={page} className="lesson-page lesson-alone">
        <section aria-label="Lesson step" className="lesson-text"><Cases cases={cases} picks={picks} at={at} onPick={pick} onNext={next} /></section>
      </main>
    </Screen>
  );
}
