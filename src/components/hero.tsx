import { ClockIcon } from "lucide-react";
import type { ReactNode } from "react";
import { LargeFigure } from "@/components/figures";

interface Props { title: ReactNode; text: ReactNode; /** The lesson whose drawing stands at the right. */ lesson: string; children: ReactNode }

/** The next step. It is the only filled panel on a page. The buttons and facts under the text are the children. */
export function Hero({ title, text, lesson, children }: Props) {
  return (
    <section aria-labelledby="next" className="on-hero relative flex min-h-[13.5rem] items-center justify-between gap-8 overflow-hidden rounded-xl bg-hero px-5 py-6 text-hero-foreground min-[700px]:px-8 min-[700px]:py-4">
      <div className="min-w-0">
        <h2 id="next" className="type-next text-balance max-[699px]:text-[1.75rem]">{title}</h2>
        <p className="mt-2 mb-6 max-w-[62ch] text-[1.125rem] leading-[1.4] text-hero-muted">{text}</p>
        <div className="flex flex-wrap items-center gap-x-[1.375rem] gap-y-3">{children}</div>
      </div>
      <LargeFigure lesson={lesson} className="-mr-2 hidden min-[1044px]:block" />
    </section>
  );
}

export const Fact = ({ children }: { children: ReactNode }) => <span className="type-label inline-flex items-center gap-[0.4375rem] text-hero-muted">{children}</span>;
export const HeroTime = ({ children }: { children: ReactNode }) => <Fact><ClockIcon aria-hidden="true" className="size-[1.0625rem]" />{children}</Fact>;
export const Place = ({ part, parts, share }: { part: number; parts: number; share: number }) => (
  <Fact>
    <span aria-hidden="true" className="h-[0.3125rem] w-[6.875rem] overflow-hidden rounded-full bg-hero-line/35"><span className="block h-full bg-hero-mark" style={{ width: `${100 * share}%` }} /></span>
    <span className="sr-only">Part </span>{part} of {parts}
  </Fact>
);
