import { Link } from "@/components/link";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { DRILLS, KINDS } from "@/content/drills";
import { lessonOf } from "@/content/lessons";
import { type Kind, preloadKind } from "@/drills/kinds";
import { nextLesson, suggest } from "@/drills/logic";
import { sayDay } from "@/lib/dates";
import { useProgress } from "@/lib/store";

const kinds = Object.keys(KINDS) as Kind[];

export default function Drills() {
  const p = useProgress();
  const now = suggest(p);
  const again = now ? p.drills[now.id] : undefined;
  const lesson = nextLesson(p);
  return (
    <Page wide title="Drills" intro={`Short interview-style tasks. Each one uses an idea from a lesson. You have done ${DRILLS.filter((d) => p.drills[d.id]).length} of ${DRILLS.length}.`}>
      <section aria-labelledby="now" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-y border-foreground py-5">
        {now ? (
          <>
            <div>
              <h2 id="now" className="text-[14px] font-semibold text-muted-foreground">{again ? "Do this one again" : "Do this one now"}</h2>
              <p className="font-serif text-[24px] leading-snug font-medium">{now.title}</p>
              <p className="text-muted-foreground">
                {KINDS[now.kind].name}, about {now.minutes} minutes. {again ? `You did it ${sayDay(again)}.` : `You finished the lesson “${lessonOf(now.lesson)?.title}”.`}
              </p>
            </div>
            <Button asChild><Link to={`/drills/${now.id}`} onMouseEnter={() => preloadKind(now.kind)}>Start the drill</Link></Button>
          </>
        ) : lesson ? (
          <>
            <div>
              <h2 id="now" className="text-[14px] font-semibold text-muted-foreground">Start with a lesson</h2>
              <p className="font-serif text-[24px] leading-snug font-medium">{lesson.title}</p>
              <p className="text-muted-foreground">Drills are easier after the lesson. You can also try any drill below now.</p>
            </div>
            <Button asChild><Link to={`/lesson/${lesson.id}`}>Start the lesson</Link></Button>
          </>
        ) : null}
      </section>

      <div className="divide-y">
        {kinds.map((kind) => (
          <section key={kind} aria-labelledby={kind} className="grid gap-x-12 gap-y-1 py-4 first:pt-0 min-[900px]:grid-cols-[2fr_3fr]">
            <div>
              <h2 id={kind} className="font-semibold">{KINDS[kind].name}{kind === "code" ? <span className="font-normal text-muted-foreground"> (optional)</span> : null}</h2>
              <p className="text-muted-foreground">{KINDS[kind].text}{kind === "code" ? " Only for interviews that don’t allow AI." : null}</p>
            </div>
            <ul>
              {DRILLS.filter((d) => d.kind === kind).map((d) => {
                const done = p.drills[d.id];
                return (
                  <li key={d.id}>
                    <Link to={`/drills/${d.id}`} onMouseEnter={() => preloadKind(kind)} className="group flex flex-wrap items-baseline gap-x-3 py-1">
                      <span className="flex-1 basis-56 font-serif text-[19px] underline decoration-border decoration-[1.5px] underline-offset-4 group-hover:decoration-foreground">{d.title}</span>
                      <span className="w-14 text-[14px] text-muted-foreground">{d.minutes} min</span>
                      <span className="w-40 whitespace-nowrap text-[14px] text-muted-foreground">{done ? <><span className="text-good">✓</span> Done {sayDay(done)}</> : p.lessons[d.lesson]?.done ? "Ready for you" : "Lesson not done"}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </Page>
  );
}
