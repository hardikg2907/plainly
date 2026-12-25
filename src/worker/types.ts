/** With `near`, a number may differ from the wanted one by that much, also inside a list, a tuple or a dict. */
export interface Test { call: string; want: string; near?: number }
export interface Problem { line: number | null; text: string }
export interface TestResult { call: string; want: string; got: string | null; ok: boolean; error: Problem | null; printed: string }
/** `error` is set when the code itself does not load, and then no test runs. */
export interface RunResult { error: Problem | null; printed: string; tests: TestResult[] }

/** What must be there before the reader's code: Python that runs first, and files from public/data by their name without the ending. */
export interface Setup { given?: string; data?: string[] }
/** What did not start. None of these is a mistake of the reader. */
export type Fault = "python" | "data" | "given";
/** The setup is the first message, and it comes once. */
export type Ask = ({ t: "setup" } & Setup) | { t: "run"; id: number; code: string; tests: string };
export type Reply = { t: "ready" } | { t: "failed"; fault: Fault } | { t: "done"; id: number; result: RunResult } | { t: "crashed"; id: number };
