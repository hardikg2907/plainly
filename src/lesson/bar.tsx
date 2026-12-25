import { CircleCheckIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { IconButton } from "@/components/icon-button";
import { Link } from "@/components/link";
import { ThemeButton } from "@/components/theme-button";
import type { Lesson } from "@/content/types";
import { fillOf, type Place } from "./place";

interface Props { lesson: Lesson; place: Place; children?: ReactNode }

/** Close, the title, one segment for each part, and the tools. The segments are full only when the lesson is done. */
export function LessonBar({ lesson, place, children }: Props) {
  const done = place.finished >= place.of;
  return (
    <header className="lesson-bar">
      <div className="flex min-w-0 items-center gap-2">
        <IconButton asChild label="Close the lesson"><Link to="/"><XIcon className="!size-[22px]" /></Link></IconButton>
        <h1 tabIndex={-1} className="type-row truncate">{lesson.title}</h1>
      </div>
      <div className="lesson-count flex items-center gap-4">
        <div role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuemax={place.of} aria-valuenow={Math.round(10 * place.finished) / 10} aria-valuetext={done ? "Lesson finished" : `Part ${place.part} of ${place.parts}`} className="flex flex-1 gap-1.5">
          {fillOf(lesson, place.finished).map((share, i) => (
            <span key={i} className="h-[5px] flex-1 overflow-hidden rounded-[3px] bg-track">
              <span className="block h-full w-full origin-left bg-ring transition-transform duration-300 ease-out" style={{ transform: `scaleX(${share})` }} />
            </span>
          ))}
        </div>
        <p aria-hidden="true" className="type-label flex min-w-[3.2em] items-center gap-1.5 font-medium whitespace-nowrap text-muted-foreground max-[899px]:text-[14px]">
          {done ? <><CircleCheckIcon className="size-[18px] text-good" />Done</> : `${place.part} of ${place.parts}`}
        </p>
      </div>
      <div className="flex items-center justify-end gap-1">
        {children}
        <ThemeButton className="max-[599px]:hidden" />
      </div>
    </header>
  );
}
