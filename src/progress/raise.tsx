import { Link } from "@/components/link";
import { sayDay } from "@/lib/dates";
import { lastCold, type Progress } from "@/lib/store";
import { count, nextRaise, reachWith, score } from "./logic";

const quiet = "underline underline-offset-4 hover:text-foreground";

/** One short sentence: when the next questions come back, and what remembering them does. */
export function NextRaise({ p, className }: { p: Progress; className?: string }) {
  const next = nextRaise(p);
  if (next.kind === "lesson") return <p className={className}><Link to={`/lesson/${next.lesson.id}`} className={quiet}>{next.half ? "Finish" : "Learn"} “{next.lesson.title}”</Link>, and its question comes back two days later.</p>;
  if (next.kind === "none") return <p className={className}>New chapters will bring new questions.</p>;
  const n = next.ids.length, them = n === 1 ? "it" : "them";
  const now = score(p), reach = reachWith(p, next.ids);
  const full = next.ids.every((q) => { const m = lastCold(p, q); return m && m.got === m.of; });
  return (
    <p className={className}>
      {next.kind === "due"
        ? <><Link to="/check" className={quiet}>{count(n, "question is", "questions are")} back today</Link>. </>
        : <>{count(n, "question comes", "questions come")} back {sayDay(next.day)}. </>}
      {reach > now ? <>Remember {them}, and you reach <b className="font-semibold">{reach}</b>.</>
        : full ? <>Remember {them}, and you keep your {now}.</>
          : <>Say more parts than last time, and your score goes up.</>}
    </p>
  );
}
