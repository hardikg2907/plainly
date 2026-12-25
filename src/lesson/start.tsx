import { ClockIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { LargeFigure } from "@/components/figures";
import { questionOf } from "@/content/questions";
import type { Lesson } from "@/content/types";

// The large drawings are made for a dark panel. Here they take the colours of the page.
const ON_PANEL = { "--hero": "var(--panel)", "--hero-foreground": "var(--foreground)", "--hero-line": "var(--muted-foreground)", "--hero-mark": "var(--primary-ink)" } as CSSProperties;

/** Later lessons build on this one, so only here is it true that nobody needs to know anything. */
const FIRST = "model";

export function Start({ lesson }: { lesson: Lesson }) {
  return (
    <main className="lesson-sides lesson-ask-first">
      <section aria-label="Lesson step" className="lesson-text">
        <div className="flex animate-fade flex-col gap-5">
          <div>
            <h2 tabIndex={-1} id="ask" className="type-next text-pretty max-[899px]:text-[1.625rem]">{lesson.title}</h2>
            <p className="type-teach mt-1.5 text-muted-foreground">{lesson.line}</p>
          </div>
          <p className="type-teach">{lesson.see}</p>
          <p className="type-teach"><span className="block text-muted-foreground">After this lesson, you can answer:</span>{questionOf(lesson.question).text}</p>
          <p className="type-label flex items-center gap-2 text-muted-foreground"><ClockIcon aria-hidden="true" className="size-[1.125rem]" />{lesson.minutes} minutes{lesson.id === FIRST ? ". You need no AI knowledge." : ""}</p>
        </div>
      </section>
      <div className="lesson-picture grid place-items-center !py-7" style={ON_PANEL}>
        <LargeFigure lesson={lesson.id} className="h-auto w-full max-w-[37.5rem] animate-fade" />
      </div>
    </main>
  );
}
