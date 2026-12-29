import { existsSync, readFileSync } from "node:fs";
import { loadPyodide } from "pyodide";
import { expect } from "vitest";
import type { BuildStep } from "../content/types";
import { assemble, fillIn, gapsIn, isEmpty } from "../lesson/gaps";
import runner from "./run.py?raw";
import type { RunResult, Test } from "./types";

async function start() {
  const python = await loadPyodide();
  python.runPython(runner);
  const raw = python.globals.get("run") as (code: string, tests: string) => string;
  return {
    run: (code: string, tests: Test[] = []) => JSON.parse(raw(code, JSON.stringify(tests))) as RunResult,
    prepare: python.globals.get("prepare") as (given: string, data: string) => void,
  };
}
export type Python = Awaited<ReturnType<typeof start>>;

let started: Promise<Python> | undefined;
/** This is the real Python, not a fake. It starts once, because a start takes longer than most tests. */
export const startPython = () => (started ??= start());

/** The data files that a build names, as the site loads them. */
export const dataOf = (step: BuildStep) => Object.fromEntries((step.data ?? []).map((name) => { const path = `public/data/${name}.json`; expect(existsSync(path), path).toBe(true); return [name, readFileSync(path, "utf8")]; }));

/** The solution passes every test, and the starter does not. */
export function solves({ run, prepare }: Python, step: BuildStep, data: Record<string, string>) {
  prepare(step.given ?? "", JSON.stringify(data));
  expect(run(step.solution, step.tests).tests.filter((t) => !t.ok)).toEqual([]);
  expect(run(step.starter, step.tests).tests.some((t) => !t.ok)).toBe(true);
}

/** The parts need the idea, and together they are the whole task. */
export function fitsTogether({ run, prepare }: Python, name: string, step: BuildStep, data: Record<string, string>, fewest = 3) {
  prepare(step.given ?? "", JSON.stringify(data));
  const parts = step.parts!, fills = parts.map((p) => p.fill), all = (r: RunResult) => !r.error && r.tests.every((t) => t.ok);
  const many = `${name}: a build has 3 to 5 small parts.`;
  expect(parts.length, many).toBeGreaterThanOrEqual(fewest);
  expect(parts.length, many).toBeLessThanOrEqual(5);
  parts.forEach((p, i) => {
    const at = `${name}, ${p.title}`, before = fills.slice(0, i), check = (texts: string[]) => run(assemble(parts, [...before, texts]), p.tests);
    expect(gapsIn(p.code), at).toBe(p.fill.length);
    expect(p.fill.length, at).toBeGreaterThan(0);
    expect(p.fill.some(isEmpty), at).toBe(false);
    expect(check(p.fill).tests.filter((t) => !t.ok), at).toEqual([]);
    p.fill.forEach((_, g) => { for (const bad of ["", "None", "0", "nothing_here"]) expect(all(check(p.fill.map((f, n) => (n === g ? bad : f)))), `${at}, gap ${g + 1} with “${bad}”`).toBe(false); });
    // The meaning of a line stands next to a line that is there.
    for (const x of p.python ?? []) expect(x.code.split("…").every((piece) => fillIn(p.code, p.fill).includes(piece)), `${at}: ${x.code}`).toBe(true);
  });
  expect(run(assemble(parts, fills), step.tests).tests.filter((t) => !t.ok)).toEqual([]);
  if (step.play) { const out = run(`${assemble(parts, fills)}\n${step.play}`); expect(out.error).toBeNull(); expect(out.printed).not.toBe(""); }
  for (const t of step.tries?.lines ?? []) expect(run(`${assemble(parts, fills)}\n${t.code}`).error, t.name).toBeNull();
}
