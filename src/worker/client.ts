import type { Ask, Fault, Reply, RunResult, Setup } from "./types";

export const LIMIT_MS = 5000;
export type Status = "starting" | "ready" | "running" | "failed";
/** "slow" means that we stopped the code. "crashed" means that Python itself broke. */
export type Outcome = RunResult | "slow" | "crashed";
export interface Python { run: (code: string, tests: { call: string; want: string }[]) => Promise<Outcome>; stop: () => void }

export const newWorker = () => new Worker(new URL("./python.worker.ts", import.meta.url), { type: "module" });

/** Python in a worker. The page stays usable, and a run that takes too long can be stopped from outside. */
export function startPython(onStatus: (s: Status, fault?: Fault) => void, setup: Setup = {}, make: () => Worker = newWorker): Python {
  let worker: Worker | undefined;
  let ready = false;
  let id = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waiting: { ask: Extract<Ask, { t: "run" }>; done: (o: Outcome) => void } | null = null;

  const end = (outcome: Outcome) => {
    clearTimeout(timer);
    if (!waiting) return;
    const { done } = waiting;
    waiting = null;
    done(outcome);
  };
  const send = () => {
    onStatus("running");
    worker!.postMessage(waiting!.ask);
    // The clock starts here, so a slow download of Python or of the data never counts as slow code.
    timer = setTimeout(() => { begin(); end("slow"); }, LIMIT_MS);
  };
  const fail = (fault: Fault = "python") => {
    worker?.terminate();
    onStatus("failed", fault);
    if (waiting) end("crashed");
  };
  function begin() {
    worker?.terminate();
    ready = false;
    onStatus("starting");
    try {
      worker = make();
    } catch {
      return fail();
    }
    worker.onerror = () => fail();
    worker.onmessage = (e: MessageEvent<Reply>) => {
      const m = e.data;
      if (m.t === "failed") return fail(m.fault);
      if (m.t === "ready") {
        ready = true;
        if (waiting) send();
        else onStatus("ready");
      } else if (waiting?.ask.id === m.id) {
        if (m.t === "crashed") { begin(); end("crashed"); }
        else { onStatus("ready"); end(m.result); }
      }
    };
    worker.postMessage({ t: "setup", ...setup } satisfies Ask);
  }
  begin();
  return {
    run: (code, tests) => new Promise((done) => {
      waiting = { ask: { t: "run", id: ++id, code, tests: JSON.stringify(tests) }, done };
      if (ready) send();
    }),
    stop: () => { clearTimeout(timer); worker?.terminate(); },
  };
}
