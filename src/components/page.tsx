import type { ReactNode } from "react";
import { type BackTo, BackLink } from "@/components/back";
import { useTitle } from "@/lib/title";
import { cn } from "@/lib/utils";

interface Props {
  /** Used for the heading and for the document title. */
  title: string;
  /** Replaces the visible heading text, when it is not the same as the title. */
  heading?: ReactNode;
  intro?: ReactNode;
  /** The page above this one. Escape goes there too. */
  back?: BackTo;
  /** Counts at the right of the heading. */
  stats?: ReactNode;
  /** For pages with two columns, a list or a table. */
  wide?: boolean;
  className?: string;
  children?: ReactNode;
}

/** Heading, counts and spacing for every page that has the side menu. */
export function Page({ title, heading, intro, back, stats, wide, className, children }: Props) {
  useTitle(title);
  return (
    <main className={cn("mx-auto w-full max-w-[77.5rem] px-5 pt-6 pb-16 min-[900px]:px-10 min-[900px]:pt-[1.875rem]", className)}>
      {back ? <BackLink {...back} /> : null}
      <div className="flex items-start justify-between gap-x-6 gap-y-2 max-[699px]:flex-col">
        <h1 tabIndex={-1} className={cn("type-page min-w-0 text-balance max-[699px]:text-[1.75rem]", !wide && "max-w-2xl")}>{heading ?? title}</h1>
        <div className="flex shrink-0 items-center gap-6 max-[699px]:max-w-full max-[699px]:flex-wrap max-[699px]:gap-y-1 min-[700px]:min-h-9 min-[900px]:-my-0.5 min-[900px]:min-h-10">
          {stats}
        </div>
      </div>
      {intro ? <div className="mt-2 max-w-[65ch] text-[1.0625rem] leading-normal text-muted-foreground">{intro}</div> : null}
      {children ? <div className={cn("mt-6 flex flex-col gap-8", !wide && "max-w-2xl")}>{children}</div> : null}
    </main>
  );
}
