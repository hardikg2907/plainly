import { PlayIcon } from "lucide-react";
import { HeroTime } from "@/components/hero";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { LESSON_LINES } from "@/content/lines";
import { placeIn } from "@/lesson/place";
import type { Progress } from "@/lib/store";
import { isHalf } from "@/progress/logic";

/** The button to the next lesson, and the time that it still takes. */
export function LessonGo({ p, id }: { p: Progress; id: string }) {
  const lesson = LESSON_LINES.find((l) => l.id === id)!, half = isHalf(p, lesson);
  return (
    <>
      <Button asChild variant="hero" size="lg"><Link to={`/lesson/${id}`}><PlayIcon aria-hidden="true" strokeWidth={2.4} />{half ? "Continue the lesson" : "Start the lesson"}</Link></Button>
      <HeroTime>{half ? `${placeIn(lesson, p).minutesLeft} min left` : `${lesson.minutes} min`}</HeroTime>
    </>
  );
}
