import { ArrowDownIcon, ArrowRightIcon, CheckIcon, CopyIcon, RotateCcwIcon } from "lucide-react";
import { type ReactNode, use, useState } from "react";
import { Link } from "@/components/link";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { loadQuestion } from "@/content/load-question";
import type { Lesson, Round } from "@/content/types";
import { questionAfter } from "@/interview/logic";
import { Closed } from "@/lesson/closed";
import { Saved } from "@/lesson/what-you-have";
import { dayKey } from "@/lib/dates";
import { STILL } from "@/lib/media";
import { get, saveRound } from "@/lib/store";
import { cn } from "@/lib/utils";
import { useStudyMoment } from "@/streak/use-moment";
import { strongOnes } from "./logic";

/** The three questions with their strong replies, as text for a note or a chat. */
export const asText = (round: Round) => round.map((f, i) => `${i + 1}. ${f.ask}\n${f.strong}`).join("\n\n");

function CopyAll({ round }: { round: Round }) {
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const copy = () => {
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(asText(round)))
      .then(() => setCopied("yes"), () => setCopied("no"));
  };
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span aria-live="polite" className="type-label text-muted-foreground empty:-mr-3">{copied === "yes" ? "Copied." : copied === "no" ? "Your browser did not allow the copy." : ""}</span>
      <Button variant="outline" onClick={copy}>{copied === "yes" ? <CheckIcon /> : <CopyIcon />}Copy all three</Button>
    </div>
  );
}

function Replies({ round }: { round: Round }) {
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h3 id="three" tabIndex={-1} className="type-section scroll-mt-6">Read these out loud</h3><CopyAll round={round} /></div>
      <ol className="flex flex-col divide-y border-t">
        {round.map((f, i) => (
          <li key={f.ask} className="grid grid-cols-[1.5rem_minmax(0,1fr)] py-5 short:py-3.5">
            <span aria-hidden="true" className="type-row text-muted-foreground">{i + 1}</span>
            <div>
              <p className="type-body font-medium text-pretty text-muted-foreground">{f.ask}</p>
              <p className="mt-1.5 text-[1.125rem] leading-[1.55] text-pretty short:text-[1.0625rem] short:leading-normal">{f.strong}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

function toReplies() {
  const title = document.getElementById("three")!;
  title.focus({ preventScroll: true });
  title.scrollIntoView({ block: "start", behavior: matchMedia(STILL).matches ? "auto" : "smooth" });
}

/** A round needs these of its lesson only, so its page does not load the lesson text. */
export type RoundLesson = Pick<Lesson, "id" | "title" | "question">;
interface Props { lesson: RoundLesson; round: Round; picks: number[] }

/** A round from an earlier day has no moment, also when something else counted today. */
export function End(props: Props) {
  const [today] = useState(() => get().rounds[props.lesson.id]?.days.at(-1)?.day === dayKey());
  return today ? <WithMoment {...props} /> : <Result {...props} />;
}
const WithMoment = (props: Props) => <Result {...props} moment={useStudyMoment()} />;

/** What the reader takes along: the three questions with their strong replies, and the way on. */
function Result({ lesson, round, picks, moment }: Props & { moment?: ReactNode }) {
  const n = strongOnes(round, picks), next = questionAfter(lesson.question);
  const question = use(loadQuestion(lesson.question))!, more = question.more.filter((_, i) => question.followUp.more.includes(i));
  return (
    <main className="lesson-page">
      <div className={cn("lesson-top lesson-top-two", moment ? "lesson-top-moment" : null)}>
        <div className="lesson-top-text">
          <div className="flex animate-fade flex-col gap-5">
            <p className="type-label font-medium text-muted-foreground">Follow-up round finished</p>
            <h2 tabIndex={-1} id="ask" className="type-step lesson-title -mt-2 text-balance">You chose {n}{"\u00a0"}of{"\u00a0"}{round.length} strong replies.</h2>
            <p className="type-teach text-pretty">{n >= 2 ? "You can go on after your first answer." : "These questions are harder than the lesson."} Read the three replies out loud now, as you would say them in an interview.</p>
            <div className="flex flex-wrap items-center gap-3">
              {moment ? <Button size="lg" onClick={toReplies}>Read the three replies<ArrowDownIcon /></Button> : null}
              {next ? <Button asChild size="lg" variant={moment ? "outline" : "default"} className="h-auto min-h-12 max-w-full shrink py-2 whitespace-normal"><Link to={`/interview/${next.question}`}>Next question: {next.title}<ArrowRightIcon /></Link></Button> : null}
              <Button asChild size="lg" variant={next || moment ? "ghost" : "default"}><Link to="/interview">All interview questions</Link></Button>
            </div>
            <p className="type-body text-muted-foreground">This result does not change what counts as finished or remembered.</p>
          </div>
        </div>
        {moment ? <div className="lesson-top-stage">{moment}</div> : <section aria-labelledby="three" className="lesson-top-picture"><div className="lesson-inner max-w-[46rem]"><Replies round={round} /></div></section>}
      </div>
      <div className="lesson-more">
        {moment ? <section aria-labelledby="three" className="max-w-[46rem]"><Replies round={round} /></section> : null}
        {more.length ? (
          <section>
            <h3 className="type-section">More questions like these</h3>
            <p className="type-body mb-2 text-muted-foreground">Think of your answer first, and then open it.</p>
            {more.map((x) => <Closed key={x.q} title={x.q}><p className="max-w-[65ch] text-[1.0625rem] leading-relaxed text-muted-foreground"><RichText text={x.a} /></p></Closed>)}
          </section>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={() => saveRound(lesson.id, { step: 0, picks: [] })}><RotateCcwIcon />Do the round again</Button>
          <Button asChild variant="ghost"><Link to={`/lesson/${lesson.id}`}>Open the lesson</Link></Button>
        </div>
        <Saved />
      </div>
    </main>
  );
}
