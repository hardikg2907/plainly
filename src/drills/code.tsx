import { useEffect, useRef, useState } from "react";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import Code from "@/lesson/panels/code";
import { notify } from "@/lib/notice";
import { finishDrill } from "@/lib/store";
import { cn } from "@/lib/utils";
import { type Outcome, type Python, startPython, type Status } from "@/worker/client";
import type { Problem, RunResult } from "@/worker/types";
import { useDraft } from "./draft";
import { Editor } from "./editor";
import { sound } from "@/sound/play";
import type { OfKind } from "./kinds";
import { DrillEnd, Prose, Sides, Verdict } from "./parts";

const passed = (o: Outcome | null) => o !== null && typeof o !== "string" && !o.error && o.tests.every((t) => t.ok);
const badLine = (o: Outcome | null) => (o === null || typeof o === "string" ? null : (o.error?.line ?? o.tests.find((t) => t.error)?.error?.line ?? null));

export default function CodeDrill({ drill }: { drill: OfKind<"code"> }) {
  const [code, setCode] = useDraft(drill.id, drill.starter);
  const [status, setStatus] = useState<Status>("starting");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [ran, setRan] = useState("");
  const [hints, setHints] = useState(0);
  const [solution, setSolution] = useState(false);
  const [finished, setFinished] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const python = useRef<Python>(null);
  const stale = ran !== code;

  useEffect(() => {
    const p = startPython(setStatus);
    python.current = p;
    return p.stop;
  }, [attempt]);

  const finish = (how: "passed" | "shown") => {
    if (how === "passed") sound("right", "finished");
    else sound("finished");
    finishDrill(drill.id);
    setFinished(true);
  };
  const run = async () => {
    if (busy || status === "failed" || !python.current) return;
    setBusy(true);
    const result = await python.current.run(code, drill.tests);
    setBusy(false);
    setRan(code);
    setOutcome(result);
    if (passed(result)) finish("passed");
    else if (result !== "crashed") sound("notquite");
  };

  return (
    <Sides drill={drill} task={
      <>
        <Prose lines={[...drill.intro, ...drill.task]} className="[&_p]:text-[1.0625rem]" />
        {hints ? (
          <ol aria-label="Hints" aria-live="polite" className="flex flex-col gap-3">
            {drill.hints.slice(0, hints).map((h, i) => <li key={h} className="animate-under rounded-[0.625rem] border bg-panel px-4 py-3 text-[1rem] text-muted-foreground"><b className="font-semibold">Hint {i + 1}.</b> <RichText text={h} /></li>)}
          </ol>
        ) : null}
        <div className="flex flex-wrap gap-2.5">
          {hints < drill.hints.length ? <Button variant="outline" size="sm" onClick={() => setHints(hints + 1)}>{hints ? "Next hint" : "Hint"} ({hints + 1} of {drill.hints.length})</Button> : null}
          {outcome && !solution ? <Button variant="ghost" size="sm" onClick={() => setSolution(true)}>Show a solution</Button> : null}
        </div>
        {outcome || solution ? null : <p className="type-label text-muted-foreground">You can open a solution after your first try.</p>}
      </>
    }>
      <Editor value={code} badLine={stale ? null : badLine(outcome)} onRun={run} onChange={setCode} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button aria-disabled={busy || status === "failed"} className="aria-disabled:opacity-45" onClick={run}>{busy ? "Running" : "Run the tests"}</Button>
        {code === drill.starter ? null : <Button variant="ghost" size="sm" onClick={() => { const mine = code; setCode(drill.starter); notify("Your code is at the start again.", () => setCode(mine)); }}>Start again</Button>}
        <p role="status" className="type-label text-muted-foreground">
          {status === "starting" ? (busy ? "Python is starting. Your code runs right after." : "Python is starting. The first time takes a few seconds.") : status === "ready" ? "Python is ready." : ""}
        </p>
      </div>
      {status === "failed" ? (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p className="text-bad">Python did not start. Check your connection, then try again.</p>
          <Button size="sm" variant="outline" onClick={() => { setStatus("starting"); setAttempt(attempt + 1); }}>Try again</Button>
        </div>
      ) : null}
      <div aria-live="polite" className={cn(busy && "opacity-50")}>
        {outcome === "slow" ? <Verdict right={false} title="We stopped your code after 5 seconds.">Look for a loop that never ends. Your code is still here.</Verdict>
          : outcome === "crashed" ? (status === "failed" ? null : <Verdict right={false} title="Python stopped working.">We started it again. Your code is still here.</Verdict>)
            : outcome ? <Results result={outcome} stale={stale} /> : null}
      </div>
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

const say = (p: Problem) => `${p.line ? `Line ${p.line}: ` : ""}${p.text}`;
const Printed = ({ text }: { text: string }) => (text ? <div className="mt-1"><span className="type-label text-muted-foreground">Printed</span><pre className="max-h-40 overflow-auto font-mono text-sm whitespace-pre-wrap">{text.trimEnd()}</pre></div> : null);

function Results({ result, stale }: { result: RunResult; stale: boolean }) {
  const good = result.tests.filter((t) => t.ok).length;
  const all = good === result.tests.length;
  return (
    <div className={cn("flex animate-fade flex-col gap-3", stale && "opacity-70")}>
      {result.error ? <Verdict right={false} title="Your code does not run yet."><span className="font-mono text-sm">{say(result.error)}</span></Verdict>
        : <p className={cn("font-semibold", all ? "text-good" : "text-bad")}>{all ? "✓ All" : `✕ ${good} of`} {result.tests.length} tests pass.{stale ? <span className="font-normal text-muted-foreground"> This is from your last run.</span> : null}</p>}
      <Printed text={result.printed} />
      {result.tests.length ? (
        <ol className="divide-y border-y">
          {result.tests.map((t) => (
            <li key={t.call} className="grid grid-cols-[1.5rem_1fr] py-2">
              <span className={cn("font-semibold", t.ok ? "text-good" : "text-bad")}><span aria-hidden="true">{t.ok ? "✓" : "✕"}</span><span className="sr-only">{t.ok ? "Passed" : "Failed"}</span></span>
              <div className="min-w-0">
                <code className="font-mono text-sm break-words">{t.call}</code>
                <p className="flex flex-wrap gap-x-5 type-label text-muted-foreground">
                  <span>Expected <code className="font-mono text-foreground">{t.want}</code></span>
                  {t.error ? <span className="text-bad">{say(t.error)}</span> : <span>Got <code className={cn("font-mono break-all", t.ok ? "text-foreground" : "text-bad")}>{t.got}</code></span>}
                </p>
                <Printed text={t.printed} />
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      {!result.error && result.tests.length && result.tests.every((t) => t.got === "None") ? <p className="text-muted-foreground">Your function gives back None. Did you forget <code className="font-mono">return</code>?</p> : null}
    </div>
  );
}
