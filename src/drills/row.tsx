import { Figure } from "@/components/figures";
import { Minutes, Row } from "@/components/list";
import { type DrillLine, LESSON_LIST as LESSONS } from "@/content/outline";
import { sayDay } from "@/lib/dates";
import type { Progress } from "@/lib/store";
import { preloadKind } from "./kinds";

const titleOf = (lesson: string) => LESSONS.find((l) => l.id === lesson)!.title;

/** One drill in a list, on the practice page and on the interview page. */
export function DrillRow({ p, drill, here }: { p: Progress; drill: DrillLine; here?: boolean }) {
  const done = p.drills[drill.id], ready = Boolean(p.lessons[drill.lesson]?.done);
  return (
    <Row to={`/drills/${drill.id}`} onPoint={() => preloadKind(drill.kind)} art={<Figure lesson={drill.lesson} />} title={drill.title} line={`${drill.name}${drill.kind === "code" ? " (optional)" : ""}. ${drill.line}`} here={here} later={!done && !ready}
      state={done ? "finished" : ready ? "next" : "open"} strong={!done && ready}
      note={done ? `Done ${sayDay(done)}` : <><span>{ready ? "Ready" : `After: ${titleOf(drill.lesson)}`}</span><Minutes className="whitespace-nowrap min-[700px]:w-[4.75rem]">{drill.minutes} min</Minutes></>} />
  );
}
