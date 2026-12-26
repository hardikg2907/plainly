import { type ReactNode, useEffect, useRef, useState } from "react";
import { RichText } from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import { plainError } from "@/lesson/gaps";
import { cn } from "@/lib/utils";
import { type Outcome, type Python, startPython, type Status } from "@/worker/client";
import type { Fault, Problem, RunResult, Setup, Test } from "@/worker/types";
import { Verdict } from "./said";

/* What a code drill and the build step of a lesson share: a running Python, and how the page shows what came out. */

export const passed = (o: Outcome | null) => o !== null && typeof o !== "string" && !o.error && o.tests.every((t) => t.ok);
export const badLine = (o: Outcome | null) => (o === null || typeof o === "string" ? null : (o.error?.line ?? o.tests.find((t) => t.error)?.error?.line ?? null));

/** Python starts with the component and stops with it. `ran` is the code of the last run. */
export function usePython(tests: Test[], setup?: Setup) {
  const [status, setStatus] = useState<Status>("starting");
  const [fault, setFault] = useState<Fault>("python");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [ran, setRan] = useState("");
  const [attempt, setAttempt] = useState(0);
  const python = useRef<Python>(null);
  const first = useRef(setup);

  useEffect(() => {
    const p = startPython((s, why) => { setStatus(s); if (why) setFault(why); }, first.current);
    python.current = p;
    return p.stop;
  }, [attempt]);

  /** Runs other code or other tests, and keeps nothing. Gives nothing when Python can't take the code now. */
  const ask = async (code: string, tests: Test[]) => {
    if (busy || status === "failed" || !python.current) return null;
    setBusy(true);
    const result = await python.current.run(code, tests);
    setBusy(false);
    return result;
  };
  const run = async (code: string) => {
    const result = await ask(code, tests);
    if (result) { setRan(code); setOutcome(result); }
    return result;
  };
  const retry = () => { setStatus("starting"); setOutcome(null); setAttempt(attempt + 1); };
  return { status, fault, outcome, busy, ran, ask, run, retry };
}
export type Running = ReturnType<typeof usePython>;

export const PythonStatus = ({ status, busy }: Pick<Running, "status" | "busy">) => (
  <p role="status" className="type-label text-muted-foreground">
    {status === "starting" ? (busy ? "Python is starting. Your code runs right after." : "Python is starting. The first time takes a few seconds.") : status === "ready" ? "Python is ready." : ""}
  </p>
);

const FAULTS: Record<Fault, string> = {
  python: "Python did not start. Check your connection, then try again.",
  data: "The data for this code did not load. This is not a mistake in your code. Check your connection, then try again.",
  given: "The code that we give you did not start. This is our mistake, and not yours. You can try again.",
};
export const PythonFault = ({ status, fault, onRetry }: Pick<Running, "status" | "fault"> & { onRetry: () => void }) => status === "failed" ? (
  <div role="alert" className="flex flex-wrap items-center gap-3">
    <p className="text-bad">{FAULTS[fault]}</p>
    <Button size="sm" variant="outline" onClick={onRetry}>Try again</Button>
  </div>
) : null;

/** On a narrow screen, the key H also opens a hint that stands above the visible part. */
const intoView = (el: HTMLElement | null) => {
  el?.scrollIntoView?.({ block: "nearest" });
  // The button of the last hint is gone, so that hint takes its focus.
  if (el && !document.getElementById("hint")) el.focus({ preventScroll: true });
};

/** The hints so far, and the button for the next one. `children` stand next to that button. */
export function Hints({ hints, shown, onMore, children }: { hints: string[]; shown: number; onMore: () => void; children?: ReactNode }) {
  return (
    <>
      {shown ? (
        <ol aria-label="Hints" aria-live="polite" className="flex flex-col gap-3">
          {hints.slice(0, shown).map((h, i) => <li key={h} ref={intoView} tabIndex={-1} className="animate-under scroll-mt-6 scroll-mb-20 rounded-[0.625rem] border bg-panel px-4 py-3 text-[1rem] text-muted-foreground"><b className="font-semibold">Hint {i + 1}.</b> <RichText text={h} /></li>)}
        </ol>
      ) : null}
      <div className="flex flex-wrap gap-2.5">
        {shown < hints.length ? <Button id="hint" variant="outline" size="sm" onClick={onMore}>{shown ? "Next hint" : "Hint"} ({shown + 1} of {hints.length})</Button> : null}
        {children}
      </div>
    </>
  );
}

/** What each test checks, in the order of the results, and how exact its number must be. */
type About = { why: string; near?: number }[];

/** What the last run gave. */
export const OutcomeView = ({ outcome, status, busy, stale, about, fold }: Pick<Running, "outcome" | "status" | "busy"> & { stale: boolean; about?: About; fold?: boolean }) => (
  <div aria-live="polite" className={cn(busy && "opacity-50")}>
    {outcome === null ? null : <div data-result="" className="scroll-mt-4 scroll-mb-6">
    {outcome === "slow" ? <Verdict right={false} title="We stopped your code after 5 seconds.">Look for a loop that never ends. Your code is still here.</Verdict>
      : outcome === "crashed" ? (status === "failed" ? null : <Verdict right={false} title="Python stopped working.">We started it again. Your code is still here.</Verdict>)
        : <Results result={outcome} stale={stale} about={about} fold={fold} />}
    </div>}
  </div>
);

export const say = (p: Problem) => `${p.line ? `Line ${p.line}: ` : ""}${p.text}`;
const Printed = ({ text }: { text: string }) => (text ? <div className="mt-1"><span className="type-label text-muted-foreground">Printed</span><pre className="max-h-40 overflow-auto font-mono text-sm whitespace-pre-wrap">{text.trimEnd()}</pre></div> : null);

/** `why` says what each test checks, and stands before its call. With `fold`, the rows of a run without a mistake open on a press. */
function Results({ result, stale, about, fold }: { result: RunResult; stale: boolean; about?: About; fold?: boolean }) {
  const good = result.tests.filter((t) => t.ok).length;
  const all = good === result.tests.length;
  const rows = (
    <ol className="divide-y border-y">
      {result.tests.map((t, i) => (
        <li key={t.call} className="grid grid-cols-[1.5rem_1fr] py-2">
          <span className={cn("font-semibold", t.ok ? "text-good" : "text-bad")}><span aria-hidden="true">{t.ok ? "✓" : "✕"}</span><span className="sr-only">{t.ok ? "Passed" : "Failed"}</span></span>
          <div className="min-w-0">
            {about?.[i] ? <p className="mb-0.5 font-medium">{about[i].why}</p> : null}
            <code className="font-mono text-sm break-words">{t.call}</code>
            <p className="flex flex-wrap gap-x-5 type-label text-muted-foreground">
              <span>Expected {about?.[i]?.near === undefined ? null : "about "}<code className="font-mono text-foreground">{t.want}</code></span>
              {t.error ? <span className="text-bad">{say(t.error)}</span> : <span>Got <code className={cn("font-mono break-all", t.ok ? "text-foreground" : "text-bad")}>{t.got}</code></span>}
            </p>
            <Printed text={t.printed} />
          </div>
        </li>
      ))}
    </ol>
  );
  return (
    <div className={cn("flex animate-fade flex-col gap-3", stale && "opacity-70")}>
      {result.error ? <Verdict right={false} title="Your code does not run yet."><RichText text={plainError(result.error.text)} /><span className="type-label mt-1.5 block wrap-anywhere text-muted-foreground">Python says: <span className="font-mono">{say(result.error)}</span></span></Verdict>
        : <p data-head={about && !all ? "" : undefined} className={cn("scroll-mb-36 font-semibold", all ? "text-good" : "text-bad")}>{all ? "✓ All" : `✕ ${good} of`} {result.tests.length} tests pass.{stale ? <span className="font-normal text-muted-foreground"> This is from your last run.</span> : null}</p>}
      {!result.error && result.tests.length && result.tests.every((t) => t.got === "None") ? <p className="text-muted-foreground">Your function gives back None. Did you forget <code className="font-mono">return</code>?</p> : null}
      <Printed text={result.printed} />
      {!result.tests.length ? null : fold && all ? <details><summary className="type-label w-fit cursor-pointer rounded-sm text-muted-foreground hover:text-primary-ink">See each test</summary><div className="mt-2">{rows}</div></details> : rows}
    </div>
  );
}
