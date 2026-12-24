import type { ReactNode } from "react";
import { useTitle } from "@/lib/title";
import { cn } from "@/lib/utils";

interface Props {
  /** Used for the heading and for the document title. */
  title: string;
  /** Replaces the visible heading text, when it is not the same as the title. */
  heading?: ReactNode;
  intro?: ReactNode;
  /** For pages with two columns or a table. */
  wide?: boolean;
  className?: string;
  children?: ReactNode;
}

/** Width, heading and spacing for every page that has the top bar. */
export function Page({ title, heading, intro, wide, className, children }: Props) {
  useTitle(title);
  return (
    <main className={cn("mx-auto w-full px-5 pt-10 pb-20 min-[900px]:pt-14", wide ? "max-w-5xl" : "max-w-2xl", className)}>
      <h1 tabIndex={-1} className="font-serif text-[28px] leading-tight font-medium min-[900px]:text-[32px]">{heading ?? title}</h1>
      {intro ? <div className="prose-teach mt-3 text-muted-foreground">{intro}</div> : null}
      {children ? <div className="mt-8 flex flex-col gap-8">{children}</div> : null}
    </main>
  );
}
