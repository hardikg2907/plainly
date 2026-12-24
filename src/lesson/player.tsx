import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Lesson } from "@/content/types";
import { get, saveFailed, saveStep } from "@/lib/store";
import { useTitle } from "@/lib/title";
import { LessonBar } from "./bar";
import { End } from "./end";
import { type Answer, mixed } from "./logic";
import { PanelView } from "./panel-view";
import { PipeDiagram, useNarrow } from "./pipe";
import { NARROW, NAMES, WIDE } from "./pipe-layout";
import { KeptLines, SoFar } from "./so-far";
import { Start } from "./start";
import { StepText } from "./step";

/**
 * The saved step number: 0 is the start screen, 1 to N are the steps, and N + 1 is the last question.
 */
export function Player({ lesson }: { lesson: Lesson }) {
  const last = lesson.steps.length + 1;
  const [index, setIndex] = useState(() => Math.min(get().lessons[lesson.id]?.step ?? 0, last));
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [picks, setPicks] = useState<string[]>([]);
  const [hint, setHint] = useState(false);
  const moved = useRef(false);
  const narrow = useNarrow();
  useTitle(lesson.title);

  const step = lesson.steps[index - 1];
  const answer = step?.kind === "explore" ? true : answers[index];

  const go = (to: number, start?: string) => {
    moved.current = true;
    saveStep(lesson.id, to, start);
    setIndex(to);
    setPicks([]);
    setHint(false);
    window.scrollTo(0, 0);
  };
  const give = (a: Answer) => setAnswers((all) => ({ ...all, [index]: a }));
  const pick = (item: string) => setPicks((p) => (p.includes(item) ? p : [...p, item]));
  const undo = () => setPicks((p) => p.slice(0, -1));

  // A screen reader and the keyboard start from the new question. An answered step keeps focus on Continue.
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
      else if (index > 0 && !t.closest("pre")) go(index - 1);
      else return;
      e.preventDefault();
      return;
    }
    if (!step) return;
    const n = Number(e.key);
    if (answer === undefined && n >= 1) {
      if (step.kind === "choice" && n <= step.options.length) give(n - 1);
      else if (step.kind === "order" && n <= step.items.length) pick(mixed(step.items)[n - 1]!);
    } else if (e.key.toLowerCase() === "h" && answer === undefined && step.hint) setHint(true);
    // A focused button or link handles Enter by itself.
    else if (e.key === "Enter" && !t.closest("button, a, summary")) {
      if (answer !== undefined) go(index + 1);
      else if (step.kind === "order" && picks.length === step.items.length) give(picks);
    }
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const bar = (
    <LessonBar title={lesson.title} done={index} total={last}>
      {step?.hint && answer === undefined && !hint ? <Button variant="link" size="bare" aria-keyshortcuts="H" onClick={() => setHint(true)}>Hint</Button> : null}
    </LessonBar>
  );
  const back = index > 0 ? <Button variant="ghost" size="sm" onClick={() => go(index - 1)}>‹ Back</Button> : <span />;
  const warning = saveFailed ? <p role="alert" className="text-[14px] text-bad">Your browser did not save this step.</p> : null;

  if (!step) {
    return (
      <div className="flex min-h-dvh flex-col">
        {bar}
        {index === 0 ? <Start lesson={lesson} onStart={(text) => go(1, text)} /> : (
          <>
            <End lesson={lesson} start={get().lessons[lesson.id]?.start ?? ""} />
            <footer className="mx-auto flex w-full max-w-4xl justify-between gap-3 px-3 pb-4">{back}{warning}</footer>
          </>
        )}
      </div>
    );
  }

  const answered = answer !== undefined;
  const pipe = (answered && step.pipeAfter) || step.pipe;
  const panel = (answered && step.panelAfter) || step.panel;
  const kept = lesson.steps.slice(0, step.kind !== "explore" && answered ? index : index - 1).map((s) => s.keep);
  const layout = narrow ? NARROW : WIDE;
  const focusAt = pipe?.focus ? (100 * layout.at[pipe.focus].x) / layout.width : null;
  const pickPage = step.kind === "pick-page" && !answered ? give : undefined;

  return (
    <div className="flex min-h-dvh flex-col">
      {bar}
      <main className="grid flex-1 grid-cols-1 content-start [grid-template-areas:'pipe'_'text'_'panel'_'foot'] min-[900px]:grid-cols-[44%_56%] min-[900px]:grid-rows-[auto_1fr_auto] min-[900px]:content-stretch min-[900px]:[grid-template-areas:'text_pipe'_'text_panel'_'foot_panel']">
        <section aria-label="Lesson step" className="min-w-0 px-5 py-6 [grid-area:text] min-[900px]:py-7 min-[900px]:pr-8 min-[900px]:pl-10">
          <StepText key={index} step={step} answer={answer} onAnswer={give} picks={picks} onPick={pick} onUndo={undo} onNext={() => go(index + 1)} hint={hint} />
        </section>
        {pipe ? (
          <div className="min-w-0 px-4 pt-3 [grid-area:pipe] min-[900px]:border-l min-[900px]:px-6">
            <PipeDiagram pipe={pipe} />
          </div>
        ) : null}
        <aside aria-label="A closer look" className="min-w-0 px-4 pb-4 [grid-area:panel] min-[900px]:border-l min-[900px]:px-6">
          {panel ? (
            <div className="relative mt-2 border-t-[1.5px] border-foreground pt-3">
              {focusAt === null ? null : (
                <span aria-hidden="true" className="absolute -top-[7px] size-3 -translate-x-1/2 rotate-45 border-t-[1.5px] border-l-[1.5px] border-foreground bg-background transition-[left] duration-200" style={{ left: `${focusAt}%` }} />
              )}
              {pipe?.focus ? <p className="mb-2 text-[14px] text-muted-foreground">A closer look: {NAMES[pipe.focus]}</p> : null}
              {/* A new step gets a new panel, so a slider never keeps the last step's value. An answer can also move the slider to the point that explains it. */}
              <div key={`${index}-${panel.p}-${"at" in panel ? panel.at : ""}`} className="animate-fade">
                <PanelView panel={panel} answered={answered} onPick={pickPage} />
              </div>
            </div>
          ) : kept.length ? (
            <div className="mt-2 border-t-[1.5px] border-foreground pt-3 max-[899px]:hidden">
              <h3 className="mb-3 text-[14px] text-muted-foreground">What you know so far</h3>
              <KeptLines lines={kept} />
            </div>
          ) : null}
        </aside>
        <footer className="flex items-center justify-between gap-3 px-3 pb-4 [grid-area:foot] min-[900px]:pr-6 min-[900px]:pl-7">
          {back}
          {warning}
          <SoFar lines={kept} />
        </footer>
      </main>
    </div>
  );
}
