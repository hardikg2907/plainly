import { PlayIcon } from "lucide-react";
import { Figure } from "@/components/figures";
import { Hero, HeroTime } from "@/components/hero";
import { Link } from "@/components/link";
import { LessonGo } from "@/components/lesson-go";
import { List, Row } from "@/components/list";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { drillLine, questionOf } from "@/content/lines";
import { CHAPTER_LIST as CHAPTERS, type LessonBase, LESSON_LIST as LESSONS } from "@/content/outline";
import { drillsOf } from "@/drills/logic";
import { DrillRow } from "@/drills/row";
import { ROUND_MINUTES, roundState } from "@/follow/logic";
import { type Tried, triedOf } from "@/interview/logic";
import { type Progress, useProgress } from "@/lib/store";
import { count, drillsIn, isHalf, lessonsIn, lessonsLeft } from "@/progress/logic";

const Go = ({ to, children }: { to: string; children: string }) => (
  <Button asChild variant="hero" size="lg"><Link to={to}><PlayIcon aria-hidden="true" strokeWidth={2.4} />{children}</Link></Button>
);

/** A new question of a finished lesson, then an open follow-up round, then the next lesson. A question that is back today has its own page. */
function Next({ p }: { p: Progress }) {
  const known = LESSONS.filter((l) => p.lessons[l.id]?.done && roundState(p, l) !== "due");
  const fresh = known.find((l) => triedOf(p, l) === "new");
  if (fresh) return (
    <Hero lesson={fresh.id} title={fresh.title} text={questionOf(fresh.question).text}>
      <Go to={`/interview/${fresh.question}`}>Answer this question</Go>
    </Hero>
  );
  const round = known.find((l) => ["new", "half"].includes(roundState(p, l)));
  if (round) return (
    <Hero lesson={round.id} title={round.title} text="An interviewer does not stop after your first answer. Three harder questions wait for you.">
      <Go to={`/follow/${round.id}`}>{roundState(p, round) === "half" ? "Continue the round" : "Start the follow-up round"}</Go>
      <HeroTime>{ROUND_MINUTES} min</HeroTime>
    </Hero>
  );
  const lesson = lessonsLeft(p)[0];
  if (lesson) return (
    <Hero lesson={lesson.id} title={isHalf(p, lesson) ? "Go on with your lesson" : "Start with a lesson"} text={`Each question comes from a lesson. Do “${lesson.title}” first, or open any question below.`}>
      <LessonGo p={p} id={lesson.id} />
    </Hero>
  );
  const first = LESSONS[0]!;
  return (
    <Hero lesson={first.id} title="Say one again" text="You have tried every question. A second answer, out loud, is often much better than the first.">
      <Go to={`/interview/${first.question}`}>Answer the first one</Go>
    </Hero>
  );
}

const LOOK: Record<Tried, { state: "open" | "started" | "finished"; note: string }> = {
  new: { state: "open", note: "Not tried" },
  tried: { state: "started", note: "Tried" },
  followed: { state: "finished", note: "Follow-up done" },
};

function QuestionRow({ p, lesson }: { p: Progress; lesson: LessonBase }) {
  const look = LOOK[triedOf(p, lesson)];
  return <Row to={`/interview/${lesson.question}`} art={<Figure lesson={lesson.id} />} title={lesson.title} line={questionOf(lesson.question).short} state={look.state} value={0.5} note={look.note} />;
}

const label = "type-label font-semibold text-muted-foreground";

export default function Interview() {
  const p = useProgress();
  const tried = LESSONS.filter((l) => triedOf(p, l) !== "new").length;
  const chapters = CHAPTERS.map((c) => ({ ...c, lessons: lessonsIn(c.id), drills: drillsOf("interview", drillsIn(c.id)) })).filter((c) => c.lessons.length);
  return (
    <Page wide title="Interview" intro="Practise for a job interview: explain an idea, defend a choice, design a system."
      stats={<p className="type-label text-muted-foreground"><b className="text-[1.1875rem] leading-6 font-bold text-foreground">{tried}</b> of {count(LESSONS.length, "question")} tried</p>} className="[&>div:last-child]:mt-5 [&>div:last-child]:gap-6">
      <Next p={p} />
      {chapters.map((c) => (
        <section key={c.id} aria-labelledby={`c-${c.id}`} className="flex flex-col gap-3">
          <h2 id={`c-${c.id}`} className="type-section">{c.title}</h2>
          <h3 className={label}>Interview questions</h3>
          <List aria-label={`Interview questions, ${c.title}`}>{c.lessons.map((l) => <QuestionRow key={l.id} p={p} lesson={l} />)}</List>
          {c.drills.length ? (
            <>
              <h3 className={`${label} mt-3`}>Talk, choose and design</h3>
              <List aria-label={`Talk, choose and design, ${c.title}`}>{c.drills.map((d) => <DrillRow key={d.id} p={p} drill={drillLine(d.id)} />)}</List>
            </>
          ) : null}
        </section>
      ))}
    </Page>
  );
}
