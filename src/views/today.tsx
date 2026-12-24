import { type ReactNode, useEffect } from "react";
import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { DRILLS } from "@/content/drills";
import { PROJECTS } from "@/content/projects";
import { questionOf } from "@/content/questions";
import { sayDay } from "@/lib/dates";
import { type Progress, useProgress } from "@/lib/store";
import { CountUp } from "@/progress/count-up";
import { count, doneLessons, gainThisWeek, type Next, nextStep, reachable, score } from "@/progress/logic";
import { CanAnswer } from "@/progress/new";
import { Over, SaveWarning, ScoreBar } from "@/progress/parts";
import { Path } from "@/progress/path";
import { NextRaise } from "@/progress/raise";
import { useSeen, writeSeen } from "@/progress/seen";
import { Week } from "@/progress/week";
import { Welcome } from "@/views/welcome";

const quiet = "underline underline-offset-4 hover:text-foreground";

interface Hero { over: string; title: string; text: ReactNode; to: string; button: string; also?: ReactNode }

function heroOf(next: Exclude<Next, { kind: "welcome" }>): Hero {
  switch (next.kind) {
    case "check": {
      const n = next.ids.length;
      return { over: "Due today", title: n === 1 ? "A question came back" : `${n} questions came back`, text: questionOf(next.ids[0]!).text, to: "/check", button: n === 1 ? "Answer it" : "Answer them" };
    }
    case "lesson":
      return { over: next.half ? "Half finished" : `Next lesson, about ${next.lesson.minutes} minutes`, title: next.lesson.title, text: questionOf(next.lesson.question).text, to: `/lesson/${next.lesson.id}`, button: next.half ? "Continue the lesson" : "Start the lesson" };
    case "drill":
      return { over: `The chapter is done. Next drill, about ${next.drill.minutes} minutes`, title: next.drill.title, text: "Drills use what you learned in the lessons, on small problems from real work.", to: `/drills/${next.drill.id}`, button: "Start the drill", also: <>Or <Link to="/build" className={quiet}>build a take-home</Link></> };
    case "project":
      return { over: `The drills are done. Next take-home: ${next.project.time.toLowerCase()}`, title: next.project.title, text: next.project.line, to: `/build/${next.project.id}`, button: "Open the take-home" };
    case "wait":
      return { over: "Nothing is due", title: "You are done for now", text: next.day ? `The next question comes back ${sayDay(next.day)}. Until then, you can rest or read your old answers.` : "You can read your old answers.", to: "/readiness", button: "See your answers", also: <>Or <Link to="/check" className={quiet}>practise early</Link></> };
  }
}

export default function Today() {
  const p = useProgress();
  const next = nextStep(p);
  return next.kind === "welcome" ? <Welcome /> : <Dashboard p={p} next={next} />;
}

function Dashboard({ p, next }: { p: Progress; next: Exclude<Next, { kind: "welcome" }> }) {
  const hero = heroOf(next);
  const now = score(p), gain = gainThisWeek(p), reach = reachable(p);
  const seen = useSeen();
  const done = doneLessons(p).map((l) => l.id);
  const fresh = done.filter((id) => !seen.lessons.includes(id));
  const saved = done.join();
  useEffect(() => writeSeen({ lessons: saved ? saved.split(",") : [], score: now }), [saved, now]);
  return (
    <Page wide title="Today" heading={<><Over>{hero.over}</Over><span className="block text-[34px] leading-tight min-[900px]:text-[42px]">{hero.title}</span></>} intro={<p className="text-pretty">{hero.text}</p>}>
      <div className="-mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button asChild className="min-h-12 px-7 text-[17px]"><Link to={hero.to}>{hero.button}</Link></Button>
        {hero.also ? <p className="text-muted-foreground">{hero.also}</p> : null}
      </div>
      <SaveWarning />
      <CanAnswer p={p} fresh={fresh} />
      <div className="mt-2 grid gap-10 border-t pt-8 min-[900px]:grid-cols-[2fr_3fr] min-[900px]:gap-16">
        <section aria-labelledby="ready">
          <h2 id="ready" className="font-semibold">Readiness</h2>
          <p className="my-1 flex items-baseline gap-3 font-serif text-[56px] leading-tight">
            <CountUp from={seen.score} to={now} /><span className="font-sans text-[15px] text-muted-foreground">{gain > 0 ? <b className="font-semibold text-good">Up {gain} this week</b> : "out of 100"}</span>
          </p>
          <ScoreBar score={now} reach={reach} />
          {reach > now ? <p className="mb-2">If you remember your newest answers when the questions come back, you reach <b className="font-semibold">{reach}</b>.</p> : null}
          <NextRaise p={p} className="mb-2" />
          <p className="text-[14px] text-muted-foreground"><Link to="/readiness" className={quiet}>How it is counted, and your answers</Link></p>
        </section>
        <Week p={p} />
      </div>
      <div className="border-t pt-8"><Path p={p} nextId={next.kind === "lesson" ? next.lesson.id : undefined} fresh={fresh} /></div>
      <p className="text-[14px] text-muted-foreground">
        Do you want to do something else? There are <Link to="/drills" className={quiet}>{count(DRILLS.length, "short drill")}</Link> and <Link to="/build" className={quiet}>{count(PROJECTS.length, "take-home")}</Link>.
      </p>
    </Page>
  );
}
