import { CircleCheckIcon, CircleXIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "@/components/link";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { NEEDS } from "@/content/drills";
import { LESSON_LIST } from "@/content/outline";
import type { Drill } from "@/content/types";
import { STILL } from "@/lib/media";
import { get, useSelect } from "@/lib/store";
import { cn } from "@/lib/utils";
import { useStudyMoment } from "@/streak/use-moment";
import { preloadKind } from "./kinds";
import { clock, drillsOf, nextDrill, SECTIONS, sectionOf } from "./logic";

export const Prose = ({ lines, className }: { lines: string[]; className?: string }) => (
  <div className={cn("flex flex-col gap-3", className)}>{lines.map((t) => <p key={t} className="prose-teach"><RichText text={t} /></p>)}</div>
);

/** The idea to know first stands last, because most readers come from its lesson. */
function KnowFirst({ drill }: { drill: Drill }) {
  const learned = useSelect((p) => Boolean(p.lessons[drill.lesson]?.done));
  const lesson = LESSON_LIST.find((l) => l.id === drill.lesson);
  return (
    <aside aria-label="Know this first" className="mt-auto border-t pt-4">
      <p><b className="font-semibold">Know this first.</b> <RichText text={NEEDS[drill.id] ?? ""} /></p>
      {lesson ? (
        <p className="type-label mt-1.5 text-muted-foreground">
          {learned ? "You saw it in " : "It comes from the lesson "}
          <Link to={`/lesson/${lesson.id}`} className="font-medium text-primary-ink underline underline-offset-4">{lesson.title}</Link>
          {learned ? "." : ". You have not done that lesson yet, and you can still try this drill."}
        </p>
      ) : null}
    </aside>
  );
}

/** Every kind of drill in one order: the task and its hint at the left, the reader's work and the answer at the right. */
export function Sides({ drill, task, children }: { drill: Drill; task: ReactNode; children: ReactNode }) {
  return (
    <div className="grid rounded-xl border min-[900px]:min-h-[min(calc(100dvh-10.5rem),50rem)] min-[900px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section aria-label="The task" className="flex min-w-0 flex-col gap-5 p-5 min-[900px]:p-7">{task}<KnowFirst drill={drill} /></section>
      <section aria-label="Your work" className="flex min-w-0 flex-col gap-5 rounded-b-xl border-t bg-panel p-5 min-[900px]:rounded-r-xl min-[900px]:rounded-bl-none min-[900px]:border-t-0 min-[900px]:border-l min-[900px]:p-7">{children}</section>
    </div>
  );
}

/** The question of a drill. With `arrive`, it takes the focus when a new part of the drill opens. */
export function Ask({ text, id = "ask", arrive }: { text: string; id?: string; arrive?: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (arrive) ref.current?.focus(); }, [arrive]);
  return <h2 ref={ref} tabIndex={-1} id={id} className="max-w-[30em] type-section"><RichText text={text} /></h2>;
}

/** Without `right`, the reader asked to see the answer, so it is not marked. */
export function Verdict({ right, title, children }: { right?: boolean; title: string; children?: ReactNode }) {
  return (
    <div className={cn("animate-fade rounded-[0.625rem] border px-4 py-3.5", right === undefined ? "bg-background" : right ? "border-good/40 bg-good-soft" : "border-bad/40 bg-bad-soft")}>
      <p className={cn("flex items-start gap-2 font-semibold", right === undefined ? null : right ? "text-good" : "text-bad")}>{right === undefined ? null : right ? <CircleCheckIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0" /> : <CircleXIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />}{title}</p>
      {children ? <div className="mt-1 text-[1rem] leading-normal">{children}</div> : null}
    </div>
  );
}

export const Hint = ({ text }: { text: string }) => (
  <p className="animate-under rounded-[0.625rem] border bg-panel px-4 py-3 text-[1rem] text-muted-foreground"><b className="font-semibold">Hint.</b> <RichText text={text} /></p>
);

/** The points of a strong answer. */
export const Points = ({ points }: { points: string[] }) => (
  <ul className="flex max-w-[65ch] list-disc flex-col gap-2 pl-5 text-[1rem] leading-normal marker:text-muted-foreground">
    {points.map((p) => <li key={p}><RichText text={p} /></li>)}
  </ul>
);

/** The last part of every drill. The caller has already saved the drill as done. */
export function DrillEnd({ drill, children }: { drill: Drill; children?: ReactNode }) {
  const next = nextDrill(get(), drill.id);
  const section = sectionOf(drill), here = drillsOf(section), done = here.filter((d) => get().drills[d.id]).length;
  const moment = useStudyMoment(), top = useRef<HTMLElement>(null);
  // The end of a drill opens under the reader's work, where the fire would burn unseen.
  useEffect(() => { if (moment) top.current?.scrollIntoView({ block: "start", behavior: matchMedia(STILL).matches ? "auto" : "smooth" }); }, []);
  return (
    <section ref={top} aria-label="Drill finished" className="flex scroll-mt-4 animate-fade flex-col gap-6 border-t pt-6">
      <div role="status">
        <h2 className="flex items-center gap-2.5 type-section"><CircleCheckIcon aria-hidden="true" className="size-6 text-good" />Drill done</h2>
        <p className="mt-1 text-muted-foreground">It is saved. You have done {done} of {here.length} {section === "interview" ? "interview drills" : "drills"}.</p>
      </div>
      {moment ? null : children}
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild><Link to={`/drills/${next.id}`} onMouseEnter={() => preloadKind(next.kind)}>Next: {next.title}</Link></Button>
        <Button asChild variant="ghost"><Link to={SECTIONS[section].to}>{section === "interview" ? "Back to Interview" : "All drills"}</Link></Button>
      </div>
      {moment ? <><div className="moment-panel">{moment}</div>{children}</> : null}
    </section>
  );
}

/** Counts down from the click. It uses the clock, because a hidden tab slows timers down. */
export function useTimer(seconds: number) {
  const [end, setEnd] = useState<number | null>(null);
  const [left, setLeft] = useState(seconds);
  const over = left === 0;
  useEffect(() => {
    if (end === null || over) return;
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 250);
    return () => clearInterval(t);
  }, [end, over]);
  return { left, started: end !== null, start: () => setEnd(Date.now() + seconds * 1000) };
}

export function Timer({ left, seconds, big, over }: { left: number; seconds: number; big?: boolean; over: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline gap-4">
        <span role="timer" aria-label="Time left" className={cn("tabular-nums", big ? "text-[4rem] leading-none font-bold tracking-[-0.03em]" : "text-[1.625rem] leading-none font-bold")}>{clock(left)}</span>
        <span aria-live="polite" className="text-muted-foreground">{left === 0 ? over : ""}</span>
      </div>
      <div aria-hidden="true" className="h-1 rounded-full bg-track">
        <div className="h-full rounded-full bg-ring transition-[width] duration-300 ease-linear" style={{ width: `${(100 * left) / seconds}%` }} />
      </div>
    </div>
  );
}
