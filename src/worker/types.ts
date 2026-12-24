export interface Problem { line: number | null; text: string }
export interface TestResult { call: string; want: string; got: string | null; ok: boolean; error: Problem | null; printed: string }
/** `error` is set when the code itself does not load, and then no test runs. */
export interface RunResult { error: Problem | null; printed: string; tests: TestResult[] }

export interface Ask { id: number; code: string; tests: string }
export type Reply = { t: "ready" } | { t: "failed" } | { t: "done"; id: number; result: RunResult } | { t: "crashed"; id: number };
