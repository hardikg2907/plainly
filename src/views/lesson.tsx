import { use, useState } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import type { Lesson } from "@/content/types";
import { loadBuild } from "@/lesson/build-place";
import { panelsOf } from "@/lesson/every-panel";
import { Finished } from "@/lesson/finished";
import { filesFor, loadFile, loadLessonPage } from "@/lesson/load";
import { openCases } from "@/lesson/parts";
import { indexOf, nameAt } from "@/lesson/place";
import { Player } from "@/lesson/player";
import { dropDraft, get, saveDraft, saveStep } from "@/lib/store";

function Opened({ lesson }: { lesson: Lesson }) {
  // Decided once, so that finishing the lesson does not take the done screen away.
  const [playing, setPlaying] = useState(() => !get().lessons[lesson.id]?.done);
  const play = (step?: number) => {
    // A finished ending from an earlier time is not part of this replay.
    const key = `l-${lesson.question}`;
    if (get().drafts[key]?.picks.length === 3) dropDraft(key);
    if (step !== undefined && step > lesson.steps.length) saveDraft(key, openCases(get().drafts[key]));
    if (step !== undefined) saveStep(lesson.id, nameAt(lesson, step));
    window.scrollTo(0, 0);
    setPlaying(true);
  };
  return playing ? <Player lesson={lesson} /> : <Finished lesson={lesson} play={play} />;
}

/** Loads everything that the first render needs, so the router can wait for it. */
export async function prepare(id: string) {
  const lesson = await loadLessonPage(id);
  const step = lesson?.steps[indexOf(lesson, get().lessons[id]?.step) - 1];
  // A reader who comes back deep in a lesson must not wait for the pictures of that step.
  if (step) await Promise.all(filesFor(panelsOf([step])).map(loadFile));
  // The step says itself when its code does not come.
  if (step?.kind === "build") await loadBuild().catch(() => {});
}

export default function LessonView({ id }: { id: string }) {
  const lesson = use(loadLessonPage(id));
  if (lesson) return <Opened key={id} lesson={lesson} />;
  return (
    <Page title="Lesson not found" intro="There is no lesson at this address.">
      <div><Button asChild><Link to="/course">Go to the course</Link></Button></div>
    </Page>
  );
}
