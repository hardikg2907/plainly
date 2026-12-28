import type { ReactNode } from "react";
import { LargeFigure, playFigure } from "@/components/figures";

interface Props { /** Where this step stands, such as "Lesson 5 of 10". */ over?: ReactNode; title: ReactNode; text: ReactNode; /** The lesson whose drawing stands at the right. */ lesson: string; children: ReactNode }

/** The next step. The buttons and facts under the text are the children. */
export function Hero({ over, title, text, lesson, children }: Props) {
  return (
    <section aria-labelledby="next" onPointerEnter={(e) => playFigure(lesson, e.currentTarget)} className="flex items-center justify-between gap-10">
      <div className="min-w-0 max-w-[36rem]">
        {over ? <p className="mb-1 text-[1.0625rem] text-hero-muted">{over}</p> : null}
        <h2 id="next" className="type-step text-balance">{title}</h2>
        <p className="mt-2.5 mb-6 max-w-[34rem] text-[1.1875rem] leading-[1.4] text-pretty text-hero-muted">{text}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">{children}</div>
      </div>
      <LargeFigure lesson={lesson} className="hidden h-auto w-[27rem] min-w-0 shrink min-[1044px]:block" />
    </section>
  );
}

export const Fact = ({ children }: { children: ReactNode }) => <span className="type-body inline-flex items-center gap-2.5 text-hero-muted">{children}</span>;
export const HeroTime = Fact;
export const Place = ({ part, parts, share }: { part: number; parts: number; share: number }) => (
  <Fact>
    <span aria-hidden="true" className="h-1.5 w-[7.5rem] overflow-hidden rounded-full bg-hero-line/35"><span className="block h-full bg-hero-mark" style={{ width: `${100 * share}%` }} /></span>
    <span className="sr-only">Part </span>{part} of {parts}
  </Fact>
);
