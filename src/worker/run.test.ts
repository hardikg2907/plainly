import { loadPyodide } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import { DRILLS } from "../content/drills";
import runner from "./run.py?raw";
import type { RunResult } from "./types";

let raw: (code: string, tests: string) => string;
const run = (code: string, tests: { call: string; want: string }[] = []) => JSON.parse(raw(code, JSON.stringify(tests))) as RunResult;

// This is the real Python, not a fake.
beforeAll(async () => {
  const python = await loadPyodide();
  python.runPython(runner);
  raw = python.globals.get("run");
}, 60_000);

describe("the Python runner", () => {
  for (const d of DRILLS) if (d.kind === "code") {
    it(`the solution of ${d.id} passes every test, and the starter does not`, () => {
      expect(run(d.solution, d.tests).tests.map((t) => t.ok)).toEqual(d.tests.map(() => true));
      expect(run(d.starter, d.tests).tests.some((t) => !t.ok)).toBe(true);
    });
  }
  it("uses Python equality, with a tiny difference for floats", () => {
    const ok = (got: string, want: string) => run("", [{ call: got, want }]).tests[0]!.ok;
    expect(ok("0.1 + 0.2", "0.3")).toBe(true);
    expect(ok("[0.1 + 0.2, 'a']", "[0.3, 'a']")).toBe(true);
    expect(ok("0.0", "0")).toBe(true);
    expect(ok("('a',)", "['a']")).toBe(false);
    expect(ok("'0.5'", "0.5")).toBe(false);
    expect(ok("0.501", "0.5")).toBe(false);
    expect(ok("None", "0")).toBe(false);
  });
  it("names the line of a syntax error and of a crash", () => {
    expect(run("def f():\n    return (1\n").error).toMatchObject({ line: 2 });
    const t = run("def f():\n    x = 1\n    return x / 0", [{ call: "f()", want: "1" }]).tests[0]!;
    expect(t.error).toEqual({ line: 3, text: "ZeroDivisionError: division by zero" });
    expect(run("x = 1", [{ call: "f()", want: "1" }]).tests[0]!.error).toEqual({ line: null, text: "NameError: name 'f' is not defined" });
  });
  it("starts each test with fresh names", () => {
    const tests = [{ call: "f()", want: "1" }, { call: "f()", want: "1" }];
    expect(run("n = []\ndef f():\n    n.append(1)\n    return len(n)", tests).tests.map((t) => t.ok)).toEqual([true, true]);
  });
  it("keeps printed output, cuts it when it is long, and survives exit and deep recursion", () => {
    const r = run("print('load')\ndef f():\n    print('call')\n    return 1", [{ call: "f()", want: "1" }]);
    expect(r.printed).toBe("load\n");
    expect(r.tests[0]!.printed).toBe("call\n");
    expect(run("print('x' * 99999)").printed).toMatch(/more output was cut/);
    expect(run("raise SystemExit").error).toMatchObject({ line: 1, text: "SystemExit" });
    expect(run("def f():\n    return f()", [{ call: "f()", want: "1" }]).tests[0]!.error!.text).toMatch(/RecursionError/);
    expect(run("x = 1", [{ call: "x", want: "1" }]).tests[0]!.ok).toBe(true);
  });
});
