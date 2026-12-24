import { Link } from "@/components/link";
import { sayDay } from "@/lib/dates";
import type { Progress } from "@/lib/store";
import { count, nextRaise, reachWith, score } from "./logic";

const quiet = "underline underline-offset-4 hover:text-foreground";

/** One short sentence: when the next questions come back, and what remembering them does. */
export function NextRaise({ p, className }: { p: Progress; className?: string }) {
  const next = nextRaise(p);
  if (next.kind === "lesson") return <p className={className}><Link to={`/lesson/${next.lesson.id}`} className={quiet}>{next.half ? "Finish" : "Learn"} “{next.lesson.title}”</Link>, and its question comes back two days later.</p>;
  if (next.kind === "none") return <p className={className}>New chapters will bring new questions.</p>;
  const n = next.ids.length;
  const now = score(p), reach = reachWith(p, next.ids);
  return (
    <p className={className}>
      {next.kind === "due"
        ? <><Link to="/check" className={quiet}>{count(n, "question is", "questions are")} back today</Link>. </>
        : <>{count(n, "question comes", "questions come")} back {sayDay(next.day)}. </>}
      Answer all {n === 1 ? "its" : "their"} cases right, and you {reach > now ? <>reach <b className="font-semibold">{reach}</b></> : <>keep your {now}</>}.
    </p>
  );
}
