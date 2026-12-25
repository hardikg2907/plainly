import { ArrowRightIcon, MessageSquareIcon } from "lucide-react";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import type { Lesson } from "@/content/types";
import { useProgress, useSelect } from "@/lib/store";
import { ROUND_MINUTES, roundState } from "./logic";

export const useRoundState = (lesson: Pick<Lesson, "id" | "question">) => roundState(useProgress(), lesson);

/** The main button after a lesson, while its round is open. */
export function RoundButton({ lesson }: { lesson: Lesson }) {
  const half = useRoundState(lesson) === "half";
  return <Button asChild size="lg" className="h-auto min-h-12 max-w-full shrink py-2 whitespace-normal"><Link to={`/follow/${lesson.id}`}>{half ? "Continue the follow-up round" : "Answer three follow-up questions"}<ArrowRightIcon /></Link></Button>;
}

/** Says why the round is there, or what came out of it. On a due day it says nothing. */
export function RoundLine({ lesson }: { lesson: Pick<Lesson, "id" | "question"> }) {
  const state = useRoundState(lesson), last = useSelect((p) => p.rounds[lesson.id]?.days.at(-1));
  if (state === "due" || state === "locked") return null;
  return (
    <p className="type-body flex items-start gap-2.5 text-muted-foreground">
      <MessageSquareIcon aria-hidden="true" className="mt-[0.1875rem] size-[1.125rem] shrink-0" />
      <span>{state === "done" && last ? <>Follow-up round: you chose {last.got} of 3 strong replies. <Link to={`/follow/${lesson.id}`} className="font-medium text-primary-ink underline underline-offset-4">Read them again</Link>.</>
        : `An interviewer does not stop after your first answer. The follow-up round has three harder questions and takes about ${ROUND_MINUTES} minutes. You can skip it and do it later.`}</span>
    </p>
  );
}
