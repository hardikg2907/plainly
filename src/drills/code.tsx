import { useState } from "react";
import { Button } from "@/components/ui/button";
import Code from "@/lesson/panels/code";
import { notify } from "@/lib/notice";
import { finishDrill } from "@/lib/store";
import { sound } from "@/sound/play";
import { useDraft } from "./draft";
import { Editor } from "./editor";
import type { OfKind } from "./kinds";
import { DrillEnd, Sides } from "./parts";
import { badLine, Hints, OutcomeView, passed, PythonFault, PythonStatus, usePython } from "./python";
import { Prose } from "./said";

export default function CodeDrill({ drill }: { drill: OfKind<"code"> }) {
  const [code, setCode] = useDraft(drill.id, drill.starter);
  const { status, fault, outcome, busy, ran, run: runCode, retry } = usePython(drill.tests);
  const [hints, setHints] = useState(0);
  const [solution, setSolution] = useState(false);
  const [finished, setFinished] = useState(false);
  const stale = ran !== code;

  const finish = (how: "passed" | "shown") => {
    if (how === "passed") sound("right", "finished");
    else sound("finished");
    finishDrill(drill.id);
    setFinished(true);
  };
  const run = async () => {
    const result = await runCode(code);
    if (passed(result)) finish("passed");
    else if (result && result !== "crashed") sound("notquite");
  };

  return (
    <Sides drill={drill} task={
      <>
        <Prose lines={[...drill.intro, ...drill.task]} className="[&_p]:text-[1.0625rem]" />
        <Hints hints={drill.hints} shown={hints} onMore={() => setHints(hints + 1)}>
          {outcome && !solution ? <Button variant="ghost" size="sm" onClick={() => setSolution(true)}>Show a solution</Button> : null}
        </Hints>
        {outcome || solution ? null : <p className="type-label text-muted-foreground">You can open a solution after your first try.</p>}
      </>
    }>
      <Editor value={code} badLine={stale ? null : badLine(outcome)} onRun={run} onChange={setCode} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button aria-disabled={busy || status === "failed"} className="aria-disabled:opacity-45" onClick={run}>{busy ? "Running" : "Run the tests"}</Button>
        {code === drill.starter ? null : <Button variant="ghost" size="sm" onClick={() => { const mine = code; setCode(drill.starter); notify("Your code is at the start again.", () => setCode(mine)); }}>Start again</Button>}
        <PythonStatus status={status} busy={busy} />
      </div>
      <PythonFault status={status} fault={fault} onRetry={retry} />
      <OutcomeView outcome={outcome} status={status} busy={busy} stale={stale} />
      {solution ? (
        <section className="flex animate-fade flex-col gap-3">
          <h2 className="type-section">A solution</h2>
          <Code p="code" text={drill.solution.trimEnd()} />
          {finished ? null : <div className="flex flex-wrap items-center gap-3"><Button variant="outline" onClick={() => finish("shown")}>Finish the drill</Button><span className="type-label text-muted-foreground">Or write it yourself first, and run the tests.</span></div>}
        </section>
      ) : null}
      {finished ? <DrillEnd drill={drill}><Prose lines={drill.then} /></DrillEnd> : null}
    </Sides>
  );
}
