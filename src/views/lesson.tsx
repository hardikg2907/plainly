import { use, useState } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import type { Lesson } from "@/content/types";
import { Finished } from "@/lesson/finished";
import { loadLessonPage } from "@/lesson/load";
import { type LessonPart, openEnding } from "@/lesson/parts";
import { nameAt } from "@/lesson/place";
import { Player } from "@/lesson/player";
import { dropDraft, get, saveDraft, saveStep } from "@/lib/store";

function Opened({ lesson }: { lesson: Lesson }) {
  // Decided once, so that finishing the lesson does not take the done screen away.
  const [playing, setPlaying] = useState(() => !get().lessons[lesson.id]?.done);
  const play = (step?: number, stage?: LessonPart["stage"]) => {
    // A finished ending from an earlier time is not part of this replay.
    const key = `l-${lesson.question}`;
    if (get().drafts[key]?.picks.length === 3) dropDraft(key);
    // The words of the first time stay, so that a second look never empties the box.
    if (stage) saveDraft(key, openEnding(get().drafts[key], stage, get().marks[lesson.question]?.at(-1)?.text));
    if (step !== undefined) saveStep(lesson.id, nameAt(lesson, step));
    window.scrollTo(0, 0);
    setPlaying(true);
  };
  return playing ? <Player lesson={lesson} /> : <Finished lesson={lesson} play={play} />;
}

/** Loads everything that the first render needs, so the router can wait for it. */
export const prepare = (id: string): Promise<unknown> => loadLessonPage(id);

export default function LessonView({ id }: { id: string }) {
  const lesson = use(loadLessonPage(id));
  if (lesson) return <Opened key={id} lesson={lesson} />;
  return (
    <Page title="Lesson not found" intro="There is no lesson at this address.">
      <div><Button asChild><Link to="/">Go to the course</Link></Button></div>
    </Page>
  );
}
