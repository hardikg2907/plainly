import { ArrowLeftIcon, CircleCheckIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BoxNotes } from "@/account/box-notes";
import { Button } from "@/components/ui/button";
import { useDraft } from "@/drills/draft";
import { Editor } from "@/drills/editor";
import { badLine, Hints, OutcomeView, passed, PythonFault, PythonStatus, type Running } from "@/drills/python";
import { Prose } from "@/drills/said";
import { keysOf } from "@/lib/keys";
import { notify } from "@/lib/notice";
import { type Built, saveBuild, useSelect } from "@/lib/store";
import { sound } from "@/sound/play";
import type { BuildProps } from "./build-place";
import { CodeAbove } from "./code-above";
import { OwnComputer } from "./own-computer";
import Code from "./panels/code";
import { focusNext, Foot, MainButton, Screen } from "./screen";
import { seen, showResult } from "./seen";

/** The reader writes everything alone. `onParts` leads to the same task in small parts. */
export function Whole({ lesson, step, active, bar, onBack, onNext, python, onParts }: BuildProps & { python: Running; onParts?: () => void }) {
  const [code, setCode] = useDraft(`${lesson}.${step.id}`, step.starter);
  const { status, fault, outcome, busy, ran, run: runCode, retry } = python;
  const saved = useSelect((p) => p.builds[lesson]?.[step.id]);
  const [hints, setHints] = useState(0);
  const [solution, setSolution] = useState(saved === "shown" && !onParts);
  const [typing, setTyping] = useState(false);
  const answer = useRef<HTMLHeadingElement>(null), opened = useRef(false);
  const now = useRef({ active, code });
  useEffect(() => { now.current = { active, code }; });
  const stale = ran !== code, last = useRef(outcome);
  // The small parts can be done already, and this is still a task of its own.
  const how = !onParts ? saved : passed(outcome) ? "passed" : solution ? "shown" : undefined;

  const run = async () => {
    const result = await runCode(code);
    if (!result) return;
    const good = passed(result);
    if (good) saveBuild(lesson, step.id, "passed");
    // The reader can go back while the code runs, and then nothing on that screen may move or sound.
    if (!now.current.active) return;
    if (good) sound("right");
    else if (result !== "crashed") sound("notquite");
  };
  useEffect(() => {
    if (!outcome || outcome === last.current || !now.current.active) return;
    last.current = outcome;
    showResult();
    // A reader who writes on already keeps the cursor.
    if (passed(outcome) && now.current.code === ran) focusNext();
  }, [outcome]);

  const open = () => { opened.current = true; setSolution(true); saveBuild(lesson, step.id, "shown"); };
  // The button that opened it is gone, so the solution takes the focus. The same press must not go on.
  useEffect(() => {
    if (!opened.current) return;
    showResult();
    answer.current?.focus({ preventScroll: true });
    answer.current?.scrollIntoView?.({ block: "start" });
  }, [solution]);

  if (!active) return null;
  return (
    <Screen bar={bar} foot={
      <Foot onBack={onBack} two={!how}>
        {how ? <MainButton enter={!typing} onClick={() => { if (seen()) onNext(); }}>Continue</MainButton>
          : <MainButton enter={!typing} aria-disabled={busy || status === "failed"} onClick={run}>{busy ? "Running" : "Run the tests"}</MainButton>}
        {how ? null : <Button variant="ghost" size="lg" onClick={onNext}>{saved ? "Continue" : "Skip for now"}</Button>}
      </Foot>
    }>
      <main className="lesson-page lesson-build">
        <section aria-label="The task" className="lesson-build-task">
          <h2 tabIndex={-1} id="ask" className="lesson-ask">{step.title}</h2>
          {/* On a phone the editor is below the visible part, and the reader must see why the button is closed. */}
          <PythonFault status={status} fault={fault} onRetry={() => { retry(); focusNext(); }} />
          <Prose lines={step.task} className="[&_p]:text-[1.125rem]" />
          <Hints hints={step.hints} shown={hints} onMore={() => setHints(hints + 1)}>
            {outcome && !solution ? <Button variant="ghost" size="sm" onClick={open}>Show a solution</Button> : null}
          </Hints>
          {outcome || solution || how ? null : <p className="type-label text-muted-foreground">You can open a solution after your first try.</p>}
          {onParts ? <Button variant="ghost" size="sm" className="-ml-3 w-fit" onClick={onParts}><ArrowLeftIcon />Back to the small parts</Button> : null}
        </section>
        <section aria-label="Your work" className="lesson-build-work">
          <div className="code-stack" onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}>
            <CodeAbove given={step.given} />
            <Editor value={code} badLine={stale ? null : badLine(outcome)} onRun={run} onChange={setCode} run={keysOf("Enter")} label={step.given ? "Your code: you can change it" : undefined} />
          </div>
          <BoxNotes name={`work.${lesson}.${step.id}`} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {how ? <Button variant="outline" size="sm" aria-disabled={busy || status === "failed"} className="aria-disabled:opacity-45" onClick={run}>{busy ? "Running" : "Run the tests again"}</Button> : null}
            {code === step.starter ? null : <Button variant="ghost" size="sm" onClick={() => { const mine = code; setCode(step.starter); focusNext(); notify("Your code is at the start again.", () => setCode(mine)); }}>Start again</Button>}
            <PythonStatus status={status} busy={busy} />
          </div>
          <OutcomeView outcome={outcome} status={status} busy={busy} stale={stale} about={step.tests} fold />
          {solution ? (
            <section className="flex animate-fade flex-col gap-3">
              <h3 ref={answer} tabIndex={-1} className="type-section scroll-mt-6">A solution</h3>
              <Code p="code" text={step.solution.trimEnd()} />
            </section>
          ) : null}
          {how ? <After how={how} lines={step.then} said={outcome !== null || solution} /> : null}
          {how && step.own ? <OwnComputer own={step.own} /> : null}
        </section>
      </main>
    </Screen>
  );
}

/** `said` is true when the screen shows already how the build ended. */
const After = ({ how, lines, said }: { how: Built; lines: string[]; said: boolean }) => (
  <div className="flex animate-fade flex-col gap-3">
    {how === "passed" && !said ? <p className="flex items-center gap-2 font-semibold text-good"><CircleCheckIcon aria-hidden="true" className="size-5 shrink-0" />You have built this.</p> : null}
    <Prose lines={lines} className="[&_p]:text-[1.125rem]" />
  </div>
);
