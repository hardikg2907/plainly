import { ArrowRightIcon } from "lucide-react";
import { type ReactNode, use } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { loadQuestion } from "@/content/load-question";
import { lessonLine } from "@/content/outline";
import { RoundBar } from "@/follow/bar";
import type { RoundLesson } from "@/follow/end";
import { loadRound, ROUNDS } from "@/follow/rounds";
import { Talk } from "@/follow/talk";
import { useRoundState } from "@/follow/way-in";
import { panelsOfRound } from "@/lesson/every-panel";
import { filesFor, loadFile } from "@/lesson/load";
import { Screen } from "@/lesson/screen";
import { keep } from "@/lib/load";
import { useSelect } from "@/lib/store";
import { useTitle } from "@/lib/title";

/** Says why the round is closed, and leads to what opens it. */
function Shut({ lesson, title, children, to, button }: { lesson: RoundLesson; title: string; children: ReactNode; to: string; button: string }) {
  useTitle(`Follow-up: ${lesson.title}`);
  return (
    <Screen bar={<RoundBar title={lesson.title} />}>
      <main className="lesson-page grid items-center px-(--side) py-8">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
          <h2 className="type-next text-balance max-[899px]:text-[1.625rem]">{title}</h2>
          <p className="type-teach text-pretty">{children}</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to={to}>{button}<ArrowRightIcon /></Link></Button>
            <Button asChild size="lg" variant="ghost"><Link to="/interview">All interview questions</Link></Button>
          </div>
        </div>
      </main>
    </Screen>
  );
}

const Open = ({ lesson }: { lesson: RoundLesson }) => <Talk lesson={lesson} round={use(loadRound(lesson.id))} />;

function Gate({ lesson }: { lesson: RoundLesson }) {
  const state = useRoundState(lesson), started = useSelect((p) => Boolean(p.lessons[lesson.id]?.step));
  if (state === "locked") return <Shut lesson={lesson} title="First the lesson, then the follow-up round" to={`/lesson/${lesson.id}`} button={started ? "Continue the lesson" : "Start the lesson"}>In this round, the interviewer goes on from your answer to the question of the lesson “{lesson.title}”. The round opens when you finish the lesson.</Shut>;
  if (state === "due") return <Shut lesson={lesson} title="The question of this lesson is back today" to="/check" button="Answer it now">This round would give its answer away. It opens again when you have answered the question. Your place in the round is saved.</Shut>;
  return <Open lesson={lesson} />;
}

const loadPage = keep(async (id) => {
  if (!Object.hasOwn(ROUNDS, id)) return;
  const [round] = await Promise.all([loadRound(id), loadQuestion(id)]);
  await Promise.all(filesFor(panelsOfRound(round)).map(loadFile));
});
/** Loads everything that the first render needs, so the router can wait for it. */
export const prepare = (id: string): Promise<unknown> => loadPage(id);

export default function FollowView({ id }: { id: string }) {
  use(loadPage(id));
  const lesson = lessonLine(id);
  if (lesson && Object.hasOwn(ROUNDS, id)) return <Gate key={id} lesson={lesson} />;
  return (
    <Page title="Round not found" intro="There is no follow-up round at this address.">
      <div><Button asChild><Link to="/interview">Go to Interview</Link></Button></div>
    </Page>
  );
}
