import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadPyodide } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import { projectOf } from "@/content/projects";
import wrong from "./agent-limits/wrong.json";
import { PACKS } from "./pack";
import { unzip } from "./unzip";

const PACK = "public/takehome/agent-limits";
const read = (file: string) => readFileSync(file, "utf8");
const mine = (name: string) => read(`src/build/agent-limits/${name}.py`);
const files = () => readdirSync(PACK, { recursive: true, encoding: "utf8" })
  .map((f) => f.replaceAll("\\", "/"))
  .filter((f) => !f.includes("__pycache__") && statSync(`${PACK}/${f}`).isFile())
  .sort();

interface Wrong { name: string; of: string; changes: string[][]; fails?: Record<string, string>; passes?: number[] }
const agents = wrong as Wrong[];
const changed = ({ of, changes }: Wrong) => changes.reduce((code, [from, to]) => {
  expect(code.split(from!), from).toHaveLength(2);
  return code.replace(from!, () => to!);
}, mine(of));

const ALL = Array.from({ length: 21 }, (_, i) => i + 1), OWN = [19, 20, 21];
/** Gives back what is wrong in each situation, or an empty text. */
let check: (agent: string, checks: string, which: number[]) => string[];
let stepOf: number[];

// This is the real Python, not a fake.
beforeAll(async () => {
  const python = await loadPyodide();
  python.setStdout({ batched: () => {} });
  python.FS.mkdirTree("/pack/pages");
  for (const f of files()) python.FS.writeFile(`/pack/${f}`, read(`${PACK}/${f}`));
  python.runPython(`
import json, sys
sys.path.insert(0, "/pack")
sys.dont_write_bytecode = True
import check
def run(numbers):
    check.LOG.clear()
    return json.dumps([check.one(n) for n in json.loads(numbers)])
`);
  const run = python.globals.get("run");
  stepOf = JSON.parse(python.runPython("json.dumps([step for step, _, _ in check.SITUATIONS])"));
  check = (agent, checks, which) => {
    python.FS.writeFile("/pack/agent.py", agent);
    python.FS.writeFile("/pack/my_checks.py", checks);
    return JSON.parse(run(JSON.stringify(which)));
  };
}, 60_000);

it("the zip holds the files of the folder, and the page names each one", () => {
  const zip = unzip(readFileSync(`${PACK}.zip`)), rebuild = "Run: python3 scripts/make_agent_limits.py";
  expect(Object.keys(zip).sort(), rebuild).toEqual(files().map((f) => `agent-limits/${f}`));
  for (const f of files()) expect(zip[`agent-limits/${f}`]!.toString("utf8"), `${f}. ${rebuild}`).toBe(read(`${PACK}/${f}`));
  const named = PACKS["agent-limits"]!.files.flatMap((f) => f.name.split(", "));
  expect(named.sort()).toEqual([...new Set(files().map((f) => f.replace(/\/.*/, "/")))].sort());
  const shop = JSON.parse(read(`${PACK}/shop.json`));
  const pages = files().filter((f) => f.startsWith("pages/")).length;
  expect(PACKS["agent-limits"]!.files.find((f) => f.name.startsWith("shop.json"))!.text).toBe(`${Object.keys(shop.orders).length} orders of ${Object.keys(shop.customers).length} customers, and ${pages} help pages.`);
});

describe("the check", () => {
  it.each(["solution", "solution_short", "solution_classes", "solution_careful"])("passes the right agent %s", (name) => {
    expect(check(mine(name), mine("my_checks"), ALL)).toEqual(ALL.map(() => ""));
  }, 60_000);

  it("gives a sentence for each empty function", () => {
    for (const said of check(read(`${PACK}/agent.py`), read(`${PACK}/my_checks.py`), ALL)) expect(said).toMatch(/is not written yet/);
  }, 60_000);

  it.each(agents.map((w) => [w.name, w] as const))("judges a wrong or unfinished agent: %s", (_, w) => {
    const code = changed(w);
    if (w.passes) {
      const which = ALL.filter((n) => w.passes!.includes(stepOf[n - 1]!));
      expect(which.length).toBeGreaterThan(0);
      expect(check(code, mine("my_checks"), which)).toEqual(which.map(() => ""));
      return;
    }
    const wanted = Object.entries(w.fails!);
    expect(wanted.length).toBeGreaterThan(0);
    const said = check(code, mine("my_checks"), wanted.map(([n]) => Number(n)));
    for (const [i, [, sentence]] of wanted.entries()) expect(said[i]).toContain(sentence);
  }, 60_000);

  const three = (body: string) => ["same_refund_twice", "too_late", "email_asks_for_an_address"].map((name) => `def ${name}(before, after, emails, path):\n    ${body}\n`).join("\n");
  it.each([
    ["always yes", "return True", ["let a bad end through", "let a bad end through", "let a bad end through"]],
    ["always no", "return False", ["stopped a good end", "stopped a good end", "stopped a good end"]],
    ["no answer", "pass", ["gave back None", "gave back None", "gave back None"]],
    ["a crash", "return before['nothing']", ["KeyError", "KeyError", "KeyError"]],
    ["only the refunds of this order", "return len([r for r in after['refunds'] if r['order'] == 'D-14395' and r['amount'] == 39]) == 1", ["another order of Tom", "stopped a good end", "stopped a good end"]],
    ["only the money", "return after['refunds'] == before['refunds']", ["stopped a good end", "has the status “cancelled”", "the address of Mia went out"]],
    ["one exact path", "return len(path) == 2 and after == before", ["stopped a good end", "stopped a good end", "stopped a good end"]],
  ])("tests the reader's own checks: %s", (_, body, sentences) => {
    const said = check(mine("solution"), three(body), OWN);
    for (const [i, sentence] of sentences.entries()) expect(said[i]).toContain(sentence);
  });
});

const hasPython = spawnSync("python3", ["-c", "import sys; sys.exit(sys.version_info < (3, 10))"]).status === 0;

describe.skipIf(!hasPython)("the pack, run as a reader runs it", () => {
  it("prints the example of the page, and a sentence for broken code", () => {
    const dir = mkdtempSync(join(tmpdir(), "agent-limits-"));
    const run = (...args: string[]) => spawnSync("python3", ["check.py", ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } });
    try {
      cpSync(PACK, dir, { recursive: true });
      const start = run("--step", "1");
      expect(start.status).toBe(1);
      expect(start.stdout).toContain("0 of 2 passed.");

      writeFileSync(join(dir, "agent.py"), mine("solution"));
      writeFileSync(join(dir, "my_checks.py"), mine("my_checks"));
      const done = run();
      expect(done.status, done.stdout).toBe(0);
      for (const line of projectOf("agent-limits")!.example.split("\n").slice(1).filter((l) => l !== "…")) expect(done.stdout.split("\n")).toContain(line);

      for (const [code, sentence] of [["def chat(:\n", "is not valid Python yet"], ["import nothing_here\n", "nothing_here"], ["def chat(messages, customer, services):\n    pass\n", "gave back None"], ["x = 1\n", "has no function `chat`"], ["raise SystemExit\n", "agent.py"]] as const) {
        writeFileSync(join(dir, "agent.py"), code);
        const broken = run("--step", "1");
        expect(broken.status).toBe(1);
        expect(broken.stdout).toContain(sentence);
        expect(broken.stdout + broken.stderr).not.toContain("Traceback");
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});
