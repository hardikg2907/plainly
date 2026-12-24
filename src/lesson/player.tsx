import { RotateCcwIcon } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Lesson } from "@/content/types";
import { get, saveFailed, saveStep, useSelect } from "@/lib/store";
import { useTitle } from "@/lib/title";
import { cn } from "@/lib/utils";
import { LessonBar } from "./bar";
import { End } from "./end";
import { type Answer, allPipes, lastShow, looksBack, mixed, optionOrder, panelAt, pipeAt } from "./logic";
import { PanelView } from "./panel-view";
import { PipeDiagram, useNarrow } from "./pipe";
import { NARROW, NAMES, WIDE } from "./pipe-layout";
import { ShowText } from "./show";
import { KeptLines, SoFar } from "./so-far";
import { settle } from "./stage";
import { Start } from "./start";
import { StepText } from "./step";

/** Where the reader is. `still` shows the picture at its end, for a reader who goes back or comes back. */
interface Place { index: number; beat: number; replay: number; still: boolean }

const LOOK_BACK = "The last picture, to look back at";

/**
 * The saved step number: 0 is the first screen, 1 to N are the steps, and N + 1 is the last question.
 */
export function Player({ lesson }: { lesson: Lesson }) {
  const last = lesson.steps.length + 1;
  const [place, setPlace] = useState<Place>(() => ({ index: Math.min(get().lessons[lesson.id]?.step ?? 0, last), beat: 0, replay: 0, still: false }));
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [picks, setPicks] = useState<string[]>([]);
  const [hint, setHint] = useState(false);
  const moved = useRef(false);
  const page = useRef<HTMLElement>(null);
  const narrow = useNarrow();
  useTitle(lesson.title);
  // The done screen has no way back into the ending, and a replay has no first screen.
  const ended = useSelect((p) => p.drafts[`l-${lesson.question}`]?.stage === "done");
  const first = useSelect((p) => (p.lessons[lesson.id]?.done ? 1 : 0));

  const { index, beat, replay, still } = place;
  const step = lesson.steps[index - 1];
  const show = step?.kind === "show" ? step : null;
  const question = step && step.kind !== "show" ? step : null;
  const order = question ? optionOrder(lesson, index - 1) : [];
  const answer = question ? answers[index] : undefined;

  const go = (to: number, back = false) => {
    const target = lesson.steps[to - 1];
    moved.current = true;
    saveStep(lesson.id, to);
    setPlace({ index: to, beat: back && target?.kind === "show" ? target.beats.length - 1 : 0, replay: 0, still: back });
    setPicks([]);
    setHint(false);
    window.scrollTo(0, 0);
  };
  const next = () => {
    if (show && beat < show.beats.length - 1) setPlace({ ...place, beat: beat + 1, still: false });
    else go(index + 1);
  };
  const back = () => {
    if (show && beat > 0) setPlace({ ...place, beat: beat - 1, still: true });
    else if (index > first && !ended) go(index - 1, true);
  };
  const again = () => setPlace({ ...place, replay: replay + 1, still: false });
  // Enter first jumps to the end of a movement, and then it moves on.
  const enter = () => { if (![...(page.current?.querySelectorAll("[data-moves]") ?? [])].map(settle).some(Boolean)) next(); };

  const give = (a: Answer) => setAnswers((all) => ({ ...all, [index]: a }));
  const pick = (item: string) => setPicks((p) => (p.includes(item) ? p : [...p, item]));
  const undo = () => setPicks((p) => p.slice(0, -1));

  // A screen reader and the keyboard start from the new text. An answered step keeps focus on Continue.
  const focusAsk = useEffectEvent(() => {
    if (moved.current && answer === undefined) document.getElementById("ask")?.focus({ preventScroll: true });
  });
  useEffect(() => focusAsk(), [index]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (t.closest("input, textarea, select, [contenteditable], [role=dialog], [role=slider]")) return;
    if (e.key === "Backspace" || e.key === "ArrowLeft") {
      // In an order step, Backspace first takes back the last click.
      if (e.key === "Backspace" && picks.length && answer === undefined) undo();
      else if (index > 0 && !t.closest("pre")) back();
      else return;
      e.preventDefault();
      return;
    }
    // A focused button or link handles Enter by itself.
    const free = !t.closest("button, a, summary");
    if (index === 0 && e.key === "Enter" && free) return go(1);
    if (show && e.key === "Enter" && free) return enter();
    if (!question) return;
    const n = Number(e.key);
    if (answer === undefined && n >= 1) {
      if (question.kind === "choice" && n <= order.length) give(order[n - 1]!);
      else if (question.kind === "order" && n <= question.items.length) pick(mixed(question.items)[n - 1]!);
    } else if (e.key.toLowerCase() === "h" && answer === undefined) setHint(true);
    else if (e.key === "Enter" && free) {
      if (answer !== undefined) next();
      else if (question.kind === "order" && picks.length === question.items.length) give(picks);
    }
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const bar = (
    <LessonBar title={lesson.title} done={index + (show ? beat / show.beats.length : 0)} total={last}>
      {question && answer === undefined && !hint ? <Button variant="link" size="bare" aria-keyshortcuts="H" onClick={() => setHint(true)}>Hint</Button> : null}
    </LessonBar>
  );
  const backButton = index > first && !ended ? <Button variant="ghost" size="sm" onClick={back}>‹ Back</Button> : <span />;
  const warning = saveFailed ? <p role="alert" className="text-[14px] text-bad">Your browser did not save this step.</p> : null;

  if (!step) {
    return (
      <div className="flex min-h-dvh flex-col">
        {bar}
        {index === 0 ? <Start lesson={lesson} onStart={() => go(1)} /> : (
          <>
            <End lesson={lesson} />
            <footer className="mx-auto flex w-full max-w-4xl justify-between gap-3 px-3 pb-4">{backButton}{warning}</footer>
          </>
        )}
      </div>
    );
  }

  const at = show ? beat : answer === undefined ? 0 : 1;
  const pipe = pipeAt(lesson, index - 1, at);
  const before = at > 0 ? pipeAt(lesson, index - 1, at - 1) : index > 1 ? pipeAt(lesson, index - 2, 99) : undefined;
  const panel = panelAt(lesson, index - 1, at);
  const old = looksBack(lesson, index - 1, at);
  const kept = lesson.steps.slice(0, answer !== undefined ? index : index - 1).filter((s) => s.kind === "show").map((s) => s.keep);
  const layout = narrow ? NARROW : WIDE;
  // The arrow would point at a wrong box when another one stands below the box in focus.
  const covered = pipe?.focus && pipe.show.some((n) => n !== pipe.focus && layout.at[n].x === layout.at[pipe.focus!].x && layout.at[n].y > layout.at[pipe.focus!].y);
  const focusAt = pipe?.focus && !covered ? (100 * layout.at[pipe.focus].x) / layout.width : null;
  const shown = lastShow(lesson, index - 1);
  const replayButton = show ? <Button variant="ghost" size="sm" className="-my-1.5 text-muted-foreground" onClick={again}><RotateCcwIcon className="size-3.5" />Play again</Button> : null;

  return (
    <div className="flex min-h-dvh flex-col">
      {bar}
      <main ref={page} className={cn("grid flex-1 grid-cols-1 content-start min-[900px]:grid-cols-[44%_56%] min-[900px]:grid-rows-[auto_1fr_auto] min-[900px]:content-stretch min-[900px]:[grid-template-areas:'text_pipe'_'text_panel'_'foot_panel']",
        // On a phone the picture stands right above the words that belong to it.
        show ? "[grid-template-areas:'pipe'_'panel'_'text'_'foot']" : "[grid-template-areas:'pipe'_'text'_'panel'_'foot']")}>
        <section aria-label="Lesson step" className="min-w-0 px-5 py-6 [grid-area:text] min-[900px]:py-7 min-[900px]:pr-8 min-[900px]:pl-10">
          {show ? <ShowText key={index} step={show} beat={beat} onNext={next} onEnter={enter} />
            : question ? <StepText key={index} step={question} order={order} answer={answer} onAnswer={give} picks={picks} onPick={pick} onUndo={undo} onNext={next} onAgain={shown < 0 ? undefined : () => go(shown + 1)} hint={hint} /> : null}
        </section>
        {pipe ? (
          <div data-moves className={cn("relative min-w-0 px-4 pt-3 [grid-area:pipe] min-[900px]:border-l min-[900px]:px-6", panel && panel.p !== "walk" && "max-[899px]:hidden")}>
            <PipeDiagram key={replay} pipe={pipe} seen={still ? pipe.show : (before?.show ?? [])} used={allPipes(lesson).flatMap((p) => p.show)} />
            {panel ? null : <div className="absolute top-3 right-4">{replayButton}</div>}
          </div>
        ) : null}
        <aside data-moves aria-label={old ? LOOK_BACK : "A closer look"} className="min-w-0 px-4 pb-4 [grid-area:panel] min-[900px]:border-l min-[900px]:px-6">
          {panel ? (
            <div className="relative mt-2 border-t-[1.5px] border-foreground pt-3 max-[899px]:border-t-0">
              {focusAt === null ? null : (
                <span aria-hidden="true" className="absolute -top-[7px] size-3 -translate-x-1/2 rotate-45 border-t-[1.5px] border-l-[1.5px] border-foreground bg-background transition-[left] duration-200 max-[899px]:hidden" style={{ left: `${focusAt}%` }} />
              )}
              <div className="mb-2 flex min-h-6 items-center justify-between gap-3">
                <p className="text-[14px] text-muted-foreground">{old ? LOOK_BACK : pipe?.focus ? `A closer look: ${NAMES[pipe.focus]}` : ""}</p>
                {replayButton}
              </div>
              {/* The same scene goes on between steps. Any other panel starts fresh, so a slider never keeps the last step's value. */}
              <div key={panel.p === "scene" ? panel.id : `${index}-${panel.p}-${"at" in panel ? panel.at : ""}`} className={cn("animate-fade", old && answer === undefined && "look-back")}>
                <PanelView panel={panel} answered={answer !== undefined} replay={replay} still={still} onPick={question?.kind === "pick-page" && answer === undefined ? give : undefined} />
              </div>
              {show ? <p className="sr-only">{show.beats[beat]!.pic}</p> : null}
            </div>
          ) : kept.length ? (
            <div className="mt-2 border-t-[1.5px] border-foreground pt-3 max-[899px]:hidden">
              <h3 className="mb-3 text-[14px] text-muted-foreground">What you know so far</h3>
              <KeptLines lines={kept} />
            </div>
          ) : null}
        </aside>
        <footer className="flex items-center justify-between gap-3 px-3 pb-4 [grid-area:foot] min-[900px]:pr-6 min-[900px]:pl-7">
          {backButton}
          {warning}
          <SoFar lines={kept} />
        </footer>
      </main>
    </div>
  );
}
