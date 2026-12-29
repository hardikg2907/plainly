import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { lesson as fail } from "../content/lessons/fail";
import { lesson as hybrid } from "../content/lessons/hybrid";
import { build, inParts, POINTS } from "../lesson/deep.fixture";
import { data, tokens } from "../lib/search";
import herd from "../data/fail.json";
import { fitsTogether, type Python, solves, startPython } from "./python.fixture";

let python: Python;
const run: Python["run"] = (...x) => python.run(...x), prepare: Python["prepare"] = (...x) => python.prepare(...x);
beforeAll(async () => { python = await startPython(); }, 60_000);
afterEach(() => prepare("", "{}"));

describe("the Python runner", () => {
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
  it("lets a number be a little off when the test says how much", () => {
    const ok = (got: string, want: string, near?: number) => run("", [{ call: got, want, near }]).tests[0]!.ok;
    const chances = "{'be': 0.66524, 'arrive': 0.24473, 'ship': 0.09003}", want = "{'be': 0.665, 'arrive': 0.245, 'ship': 0.09}";
    expect([ok(chances, want, 0.001), ok(chances, want), ok(chances, want, 0.0001)]).toEqual([true, false, false]);
    for (const [got, wanted] of [["0.6652", "0.665"], ["1", "1.0005"], ["-0.0004", "0"], ["[1.0001, (2.0001, {'a': 3.0001})]", "[1, (2, {'a': 3})]"], ["{'a': 'x', 'b': None, 'c': True}", "{'a': 'x', 'b': None, 'c': True}"], ["float('inf')", "float('inf')"]] as const) expect(ok(got, wanted, 0.001), got).toBe(true);
    for (const [got, wanted] of [["0.667", "0.665"], ["float('nan')", "0"], ["float('nan')", "float('nan')"], ["[float('nan')]", "[float('nan')]"], ["float('inf')", "1"], ["10 ** 400", "1.5"], ["True", "1"], ["1", "True"], ["[True]", "[1]"], ["{'a': False}", "{'a': 0}"], ["[1.0]", "(1.0,)"], ["[1.0]", "[1.0, 2.0]"], ["{'a': 1.0}", "{'b': 1.0}"], ["'1'", "1"], ["None", "0"]] as const) expect(ok(got, wanted, 0.001), got).toBe(false);
    expect([ok("0.4", "0.3", 0.1), ok("0.6", "0.5", 0.1), ok("0.61", "0.5", 0.1)]).toEqual([true, true, false]);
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

describe("what is there before the reader's code", () => {
  // Each lesson has the same two checks in src/lesson/each.
  const points = { points: JSON.stringify(POINTS) };
  it("the solution in the test lesson passes every test, and the starter does not", () => solves(python, build, points));
  it("the parts in the test lesson need the idea, and together they are the whole task", () => fitsTogether(python, "the test lesson", inParts, points, 2));
  it("runs the server of the lesson on failed calls as the script behind its numbers does", () => {
    const build = fail.steps.find((s) => s.kind === "build")!;
    prepare(build.given!, "{}");
    const { printed, error } = run(`${build.solution}\n${build.play}`);
    expect(error).toBeNull();
    const blocks = printed.split("\n\n");
    Object.values(herd.ways).forEach(({ served, calls, load }, i) => {
      expect(blocks[i]).toContain(`${served} of ${herd.apps} got an answer, ${calls} calls`);
      const rows = blocks[i]!.split("\n").flatMap((row) => / s .* (\d+)$/.exec(row)?.[1] ?? []).map(Number);
      expect(rows).toEqual(Array.from({ length: rows.length }, (_, second) => load[second] ?? 0));
    });
  });
  it("cuts a question into words in Python as the search of the lessons does", () => {
    prepare(hybrid.steps.find((s) => s.kind === "build")!.given!, "{}");
    const asked = data.questions.map((q) => q.question);
    expect(run(`import json\nprint(json.dumps([words_of(q) for q in ${JSON.stringify(asked)}]))`).printed).toBe(`${JSON.stringify(asked.map(tokens)).replaceAll(",", ", ")}\n`);
  });
  it("the line of an error is a line of the reader, also when the given code breaks", () => {
    prepare("\n\n\n\ndef half(x):\n    return x / 0\n", "{}");
    const tests = [{ call: "f()", want: "1" }];
    expect(run("def f():\n    return half(4)", tests).tests[0]!.error).toMatchObject({ line: 2 });
    expect(run("def f():\n    return (1\n", tests).error).toMatchObject({ line: 2 });
    expect(run("", [{ call: "half(1)", want: "1" }]).tests[0]!.error).toMatchObject({ line: null });
  });
  it("each test gets its own copy of the data and of the given names", () => {
    prepare("seen = []", JSON.stringify({ points: "[1, 2]" }));
    const tests = [{ call: "f()", want: "(1, 1)" }, { call: "f()", want: "(1, 1)" }];
    expect(run("def f():\n    points.pop()\n    seen.append(1)\n    return len(points), len(seen)", tests).tests.map((t) => t.got)).toEqual(["(1, 1)", "(1, 1)"]);
  });
  it("what the given code prints is not the reader's output, and its failure is not the reader's error", () => {
    prepare("print('ours')", "{}");
    expect(run("print('mine')").printed).toBe("mine\n");
    expect(() => prepare("oops", "{}")).toThrow(/NameError/);
    expect(() => prepare("def", "{}")).toThrow(/SyntaxError/);
    expect(() => prepare("", JSON.stringify({ points: "<html>" }))).toThrow();
  });
});
