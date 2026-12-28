import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { loadPyodide } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import { projectOf } from "@/content/projects";
import { PACKS } from "./pack";
import wrong from "./broken-call/wrong.json";

const PACK = "public/takehome/broken-call";
const read = (file: string) => readFileSync(file, "utf8");
const apps = {
  app: read(`${PACK}/app.py`),
  repaired: read("src/build/broken-call/repaired.py"),
  classes: read("src/build/broken-call/repaired_classes.py"),
  third: read("src/build/broken-call/repaired_third.py"),
};
const files = () => readdirSync(PACK).filter((f) => f !== "__pycache__").sort();

type Line = [ok: boolean, line: string];
interface Wrong { name: string; of: string; changes: string[][]; fails: Record<string, string> }
let check: (app: string) => Line[];
let checkExample: (app: string, entry: string, rule: string, line: string) => Line;

// This is the real Python, not a fake.
beforeAll(async () => {
  const python = await loadPyodide();
  python.setStdout({ batched: () => {} });
  python.FS.mkdirTree("/pack");
  for (const f of ["pretend.py", "check.py"]) python.FS.writeFile(`/pack/${f}`, read(`${PACK}/${f}`));
  python.runPython(`
import json, sys
sys.path.insert(0, "/pack")
sys.dont_write_bytecode = True
import check, pretend

def run_all():
    return json.dumps([check.one(n)[:2] for n in range(1, len(pretend.SITUATIONS) + 1)])

def run_added(entry, rule, line):
    pretend.SITUATIONS.append(eval("[" + entry + "]", vars(pretend))[0])
    exec(rule, vars(check))
    check.CHECKS.update(eval("{" + line + "}", vars(check)))
    try:
        return json.dumps(check.one(len(pretend.SITUATIONS))[:2])
    finally:
        pretend.SITUATIONS.pop()
        check.CHECKS.popitem()
`);
  const run = python.globals.get("run_all");
  check = (app) => {
    python.FS.writeFile("/pack/app.py", app);
    return JSON.parse(run()) as Line[];
  };
  const added = python.globals.get("run_added");
  checkExample = (app, entry, rule, line) => {
    python.FS.writeFile("/pack/app.py", app);
    return JSON.parse(added(entry, rule, line)) as Line;
  };
}, 60_000);

const passed = (lines: Line[]) => lines.flatMap(([ok], i) => (ok ? [i + 1] : []));

describe("the program that the reader repairs", () => {
  it("works for the first message only", () => expect(passed(check(apps.app))).toEqual([1]));

  it.each(["repaired", "classes", "third"] as const)("passes all thirteen when repaired: %s", (name) => {
    const lines = check(apps[name]);
    expect(lines.filter(([ok]) => !ok)).toEqual([]);
    expect(lines).toHaveLength(13);
  });

  it.each(wrong as unknown as Wrong[])("is not passed by a wrong repair: $name", ({ of, changes, fails }) => {
    let code = apps[of as keyof typeof apps];
    for (const [from, to] of changes as [string, string][]) {
      // Each change must still fit the program, or this test proves nothing.
      expect(code.split(from), from).toHaveLength(2);
      code = code.replace(from, () => to);
    }
    const lines = check(code);
    for (const [number, part] of Object.entries(fails)) {
      expect(lines[Number(number) - 1]![0], part).toBe(false);
      expect(lines[Number(number) - 1]![1]).toContain(part);
    }
  });

  it("shows lines on its page that the check really prints", () => {
    const shown = projectOf("broken-call")!.example.split("\n").slice(1);
    const printed = check(apps.repaired).map(([, line]) => line.replace(/\s+/g, " "));
    for (const line of shown.slice(0, -1).filter((l) => l !== "…")) expect(printed.some((p) => p.startsWith(line)), line).toBe(true);
    expect(shown.at(-1)).toBe(`${printed.length} of ${printed.length} passed.`);
  });

  it("has a situation in its README that works when a reader adds it", () => {
    const part = read(`${PACK}/README.md`).split("## A situation of your own")[1]!.split("\n## ")[0]!;
    const [entry, rule, line] = [...part.matchAll(/```python\n([\s\S]*?)```/g)].map((m) => m[1]!);
    expect(checkExample(apps.repaired, entry!, rule!, line!.trim())).toEqual([true, expect.stringContaining("14  One of two chairs: 120 euros paid")]);
  });
});

/** The files of a zip with their bytes, read from its own list at the end. */
function unzip(zip: Buffer) {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const found: Record<string, Buffer> = {};
  for (let i = 0, at = zip.readUInt32LE(end + 16); i < zip.readUInt16LE(end + 10); i++) {
    const method = zip.readUInt16LE(at + 10), size = zip.readUInt32LE(at + 20), local = zip.readUInt32LE(at + 42);
    const name = zip.toString("utf8", at + 46, at + 46 + zip.readUInt16LE(at + 28));
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const data = zip.subarray(start, start + size);
    if (!name.endsWith("/")) found[name] = method === 8 ? inflateRawSync(data) : data;
    at += 46 + zip.readUInt16LE(at + 28) + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  return found;
}

it("the zip holds the files of the folder, and the page names each one", () => {
  const zip = unzip(readFileSync("public/takehome/broken-call.zip"));
  const rebuild = "Run: cd public/takehome && rm broken-call.zip && zip -X -r broken-call.zip broken-call";
  expect(Object.keys(zip).sort(), rebuild).toEqual(files().map((f) => `broken-call/${f}`));
  for (const f of files()) expect(zip[`broken-call/${f}`]!.toString("utf8"), `${f}. ${rebuild}`).toBe(read(`${PACK}/${f}`));
  expect(PACKS["broken-call"]!.files.map((f) => f.name).sort()).toEqual(files());
});

// The command itself starts a process for each situation, which the Python in this test can't do.
const hasPython = spawnSync("python3", ["-c", "import sys; sys.exit(sys.version_info < (3, 10))"]).status === 0;

it.skipIf(!hasPython)("check.py runs from the command line", () => {
  const dir = mkdtempSync(join(tmpdir(), "broken-call-"));
  try {
    cpSync(PACK, dir, { recursive: true });
    const run = () => spawnSync("python3", ["check.py"], { cwd: dir, encoding: "utf8" });
    expect(run()).toMatchObject({ status: 1, stdout: expect.stringContaining("1 of 13 passed. To see the first one that failed: python3 check.py 2") });
    writeFileSync(join(dir, "app.py"), apps.repaired);
    expect(run()).toMatchObject({ status: 0, stdout: expect.stringContaining("13 of 13 passed.") });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 60_000);
