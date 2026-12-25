import { CircleCheckIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { IconButton } from "@/components/icon-button";
import { Link } from "@/components/link";
import { ThemeButton } from "@/components/theme-button";
import type { Lesson } from "@/content/types";
import { useEscape } from "@/lib/escape";
import { useSelect } from "@/lib/store";
import { cn } from "@/lib/utils";
import { go } from "@/lib/router";
import { type LessonPart, partList, reached } from "./parts";
import type { Place } from "./place";
import { Parts } from "./so-far";

interface Props {
  lesson: Lesson;
  place: Place;
  /** Opens a part that the reader has seen. */
  onJump: (part: LessonPart) => void;
  /** Why no part opens at the moment. */
  closed?: string;
  children?: ReactNode;
}

const LATER = "A part opens when you have done the parts before it.";

/** Close, the title, one segment for each part, and the tools. The segments are full only when the lesson is done. */
export function LessonBar({ lesson, place, onJump, closed, children }: Props) {
  const done = place.share >= 1;
  const seen = useSelect((p) => (closed ? 0 : reached(lesson, p)));
  useEscape(() => go("/"));
  return (
    <header className="lesson-bar">
      <div className="flex min-w-0 items-center gap-2">
        <IconButton asChild label="Close the lesson" keys="Esc" aria-keyshortcuts="Escape"><Link to="/"><XIcon className="!size-[1.375rem]" /></Link></IconButton>
        <h1 tabIndex={-1} className="type-row truncate">{lesson.title}</h1>
      </div>
      <div className="lesson-count flex items-center gap-4">
        <div role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * place.share)} aria-valuetext={done ? "Lesson finished" : `Part ${place.part} of ${place.parts}`} className="sr-only" />
        {/* For the pointer. The list of parts does the same for the keyboard and for a screen reader. */}
        <div aria-hidden="true" className="flex flex-1">
          {partList(lesson).map((part, i) => {
            const open = i < seen, here = !done && i + 1 === place.part;
            return (
              <button key={part.title} type="button" tabIndex={-1} data-tip={open ? part.title : `${part.title}. ${closed ?? LATER}`} className={cn("group flex h-8 flex-1 items-center px-[0.1875rem]", open ? null : "cursor-default!")} onClick={open ? () => onJump(part) : undefined}>
                <span className={cn("w-full overflow-hidden rounded-[0.1875rem] bg-track transition-[height] duration-150", here ? "h-[0.5rem]" : "h-[0.3125rem]", open && "group-hover:h-[0.5rem]")}>
                  <span className="block h-full w-full origin-left bg-ring transition-transform duration-300 ease-out" style={{ transform: `scaleX(${place.fill[i] ?? 0})` }} />
                </span>
              </button>
            );
          })}
        </div>
        <p aria-hidden="true" className="type-label flex min-w-[3.2em] items-center gap-1.5 font-medium whitespace-nowrap text-muted-foreground max-[899px]:text-sm">
          {done ? <><CircleCheckIcon className="size-[1.125rem] text-good" />Done</> : `${place.part} of ${place.parts}`}
        </p>
      </div>
      <div className="flex items-center justify-end gap-1">
        {children}
        <Parts lesson={lesson} here={done ? 0 : place.part} seen={seen} why={closed ?? LATER} onJump={onJump} />
        <ThemeButton className="max-[599px]:hidden" />
      </div>
    </header>
  );
}
