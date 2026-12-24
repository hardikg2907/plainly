import { Link } from "@/components/link";
import { questionOf } from "@/content/questions";
import { sayDay } from "@/lib/dates";
import type { Progress } from "@/lib/store";
import { count, nextRaise } from "./logic";

const quiet = "underline underline-offset-4 hover:text-foreground";

/** One line that names the next thing that can raise the score. */
export function NextRaise({ p, className }: { p: Progress; className?: string }) {
  const next = nextRaise(p);
  return (
    <p className={className}>
      <b className="font-semibold">Next to raise it: </b>
      {next.kind === "due" ? <><Link to="/check" className={quiet}>answer {count(next.count, "question")}</Link> that came back.</>
        : next.kind === "wait" ? <>answer “{questionOf(next.question).text}” when it comes back {sayDay(next.day)}.</>
          : next.kind === "lesson" ? <><Link to={`/lesson/${next.lesson.id}`} className={quiet}>{next.half ? "finish" : "learn"} “{next.lesson.title}”</Link>. Its question comes back two days later.</>
            : "there is nothing to answer yet. New chapters bring new questions."}
    </p>
  );
}
