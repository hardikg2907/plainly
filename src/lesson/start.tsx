import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Lesson } from "@/content/types";
import { questionOf } from "@/content/questions";
import { sayDay } from "@/lib/dates";
import { get } from "@/lib/store";

export function Start({ lesson, onStart }: { lesson: Lesson; onStart: (answer: string) => void }) {
  const [text, setText] = useState(() => get().lessons[lesson.id]?.start || (get().day0[lesson.question] ?? ""));
  const done = get().lessons[lesson.id]?.done;
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 animate-fade flex-col gap-5 px-5 py-10 min-[900px]:justify-center">
      <p className="text-[14px] text-muted-foreground">
        {done ? `You finished this lesson ${sayDay(done)}. You can play it again.` : `An interview question. The lesson takes about ${lesson.minutes} minutes.`}
      </p>
      <h2 tabIndex={-1} id="ask" className="font-serif text-[28px] leading-snug font-medium min-[900px]:text-[32px]">{questionOf(lesson.question).text}</h2>
      <p id="try" className="prose-teach text-muted-foreground">Try it first. A rough answer is fine.</p>
      <textarea className="field min-h-28 resize-y" aria-labelledby="ask" aria-describedby="try" maxLength={4000} value={text} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) onStart(text.trim()); }} />
      <div className="flex flex-wrap gap-3">
        <Button disabled={!text.trim()} onClick={() => onStart(text.trim())}>Start the lesson</Button>
        <Button variant="outline" onClick={() => onStart("")}>I don’t know yet</Button>
      </div>
    </main>
  );
}
