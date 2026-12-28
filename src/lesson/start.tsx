import { ClockIcon } from "lucide-react";
import { use, useEffect, useRef } from "react";
import { LargeFrame } from "@/components/figure-frames";
import { play } from "@/components/move";
import { loadFigure, loadMoves } from "@/components/own-figure";
import { ideaMinutes } from "@/content/minutes";
import type { Lesson } from "@/content/types";

/** Later lessons build on this one, so only here is it true that nobody needs to know anything. */
const FIRST = "model";

/** A lesson with a place to stop has two times. */
function time(lesson: Lesson) {
  const idea = ideaMinutes(lesson);
  return idea === undefined ? `${lesson.minutes} minutes` : `${idea} ${idea === 1 ? "minute" : "minutes"} for the idea, ${Math.max(1, lesson.minutes - idea)} for how it works`;
}

export function Start({ lesson }: { lesson: Lesson }) {
  const figure = use(loadFigure(lesson.id));
  const picture = useRef<HTMLDivElement>(null);
  const run = () => void loadMoves(lesson.id).then((moves) => picture.current && play(picture.current, moves));
  // It waits until the reader has seen the still drawing.
  useEffect(() => {
    const timer = setTimeout(() => void loadMoves(lesson.id).then((moves) => picture.current && play(picture.current, moves)), 700);
    return () => clearTimeout(timer);
  }, [lesson.id]);
  return (
    <main className="lesson-sides lesson-ask-first">
      <section aria-label="Lesson step" className="lesson-text">
        <div className="flex animate-fade flex-col gap-5">
          <div>
            <h2 tabIndex={-1} id="ask" className="type-next text-pretty max-[899px]:text-[1.625rem]">{lesson.title}</h2>
            <p className="type-teach mt-1.5 text-muted-foreground">{lesson.line}</p>
          </div>
          <p className="type-teach"><span className="type-label block font-semibold text-muted-foreground">You will understand</span>{lesson.see}</p>
          {lesson.builds ? <p className="type-teach"><span className="type-label block font-semibold text-muted-foreground">You will build</span>{lesson.builds}</p> : null}
          <p className="type-label flex items-center gap-2 text-muted-foreground"><ClockIcon aria-hidden="true" className="size-[1.125rem] shrink-0" />{time(lesson)}{lesson.id === FIRST ? ". You need no AI knowledge." : ""}</p>
        </div>
      </section>
      <div ref={picture} onPointerEnter={run} className="lesson-picture on-hero grid place-items-center !bg-hero !py-7 max-[599px]:!py-4">
        <LargeFrame className="h-auto w-full max-w-[37.5rem] animate-fade max-[599px]:max-w-[17rem]">{figure}</LargeFrame>
      </div>
    </main>
  );
}
