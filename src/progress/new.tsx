import { CHAPTERS, LESSONS } from "@/content/lessons";
import { questionOf } from "@/content/questions";
import type { Progress } from "@/lib/store";
import { cn } from "@/lib/utils";
import { chapterCount, doneLessons } from "./logic";
import "./progress.css";

/** What the reader can do now, in the chapter that they worked on last. `fresh` holds lessons that Today has not shown yet. */
export function CanAnswer({ p, fresh }: { p: Progress; fresh: string[] }) {
  const done = doneLessons(p);
  const latest = [...done].sort((a, b) => p.lessons[a.id]!.done!.localeCompare(p.lessons[b.id]!.done!)).at(-1);
  if (!latest) return null;
  const chapter = CHAPTERS.find((c) => c.id === latest.chapter)!;
  const { done: n, of } = chapterCount(p, chapter.id);
  const added = LESSONS.filter((l) => fresh.includes(l.id));
  return (
    <section aria-label="What you can answer" className={cn("max-w-2xl", added.length && "new-in")}>
      <p className="font-serif text-[21px] leading-snug">You can now answer {n} of {of} questions in this chapter.</p>
      <div aria-hidden="true" className="mt-2 flex max-w-72 gap-1">
        {Array.from({ length: of }, (_, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < n ? "bg-foreground" : "bg-border", i >= n - added.length && i < n && "bar-grow")} />)}
      </div>
      {added.length ? <p className="mt-2 text-muted-foreground"><b className="font-semibold text-foreground">New:</b> “{questionOf(added.at(-1)!.question).text}”{added.length > 1 ? ` and ${added.length - 1} more.` : ""}</p> : null}
    </section>
  );
}
