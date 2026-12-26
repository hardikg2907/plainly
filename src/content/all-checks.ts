import type { Check } from "./types";

/** The cases of every lesson, for tests and build scripts. A page loads one lesson at a time, with load-checks.ts. */
const files = import.meta.glob<Check[]>("./checks/*.ts", { eager: true, import: "cases" });
export const CHECKS: Record<string, Check[]> = Object.fromEntries(Object.entries(files).map(([file, cases]) => [file.slice("./checks/".length, -".ts".length), cases]));
