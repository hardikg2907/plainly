import { Button } from "@/components/ui/button";
import type { Lesson } from "@/content/types";
import { questionOf } from "@/content/questions";

export function Start({ lesson, onStart }: { lesson: Lesson; onStart: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 animate-fade flex-col gap-5 px-5 py-10 min-[900px]:justify-center">
      <p className="text-[15px] text-muted-foreground">After this lesson, you can answer:</p>
      <h2 tabIndex={-1} id="ask" className="font-serif text-[28px] leading-snug font-medium min-[900px]:text-[32px]">“{questionOf(lesson.question).text}”</h2>
      <p className="prose-teach">{lesson.see}</p>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <Button autoFocus aria-keyshortcuts="Enter" onClick={onStart}>Start</Button>
        <span className="text-[14px] text-muted-foreground">About {lesson.minutes} minutes. You need no AI knowledge, because we show everything first.</span>
      </div>
    </main>
  );
}
