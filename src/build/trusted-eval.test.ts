import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { projectOf } from "@/content/projects";
import { PACKS } from "./pack";
import { unzip } from "./unzip";

const PACK = "public/takehome/trusted-eval";
const read = (file: string) => readFileSync(`${PACK}/${file}`, "utf8");
const files = () => readdirSync(PACK, { recursive: true, encoding: "utf8" })
  .map((f) => f.replaceAll("\\", "/"))
  .filter((f) => !f.includes("__pycache__") && statSync(`${PACK}/${f}`).isFile())
  .sort();

interface Reply { id: string; group: number; message: string; page: string; order: string | null; reply: string }
interface Grade { grade: "pass" | "fail"; reason?: string; right_answer: string }
const replies = () => JSON.parse(read("replies.json")) as Reply[];
const ours = () => (JSON.parse(read("our-grades.json")) as { grades: Record<string, Grade> }).grades;

it("the zip holds the files of the folder, and the page names each one", () => {
  const zip = unzip(readFileSync("public/takehome/trusted-eval.zip"));
  const rebuild = "Run: python3 scripts/make_trusted_eval.py";
  expect(Object.keys(zip).sort(), rebuild).toEqual(files().map((f) => `trusted-eval/${f}`));
  for (const f of files()) expect(zip[`trusted-eval/${f}`]!.toString("utf8"), `${f}. ${rebuild}`).toBe(read(f));
  const named = PACKS["trusted-eval"]!.files.flatMap((f) => f.name.split(", "));
  expect(named.sort()).toEqual([...new Set(files().map((f) => f.replace(/\/.*/, "/")))].sort());
});

it("no grade is in the files that the reader opens first", () => {
  const all = replies(), grades = ours();
  expect(projectOf("trusted-eval")!.line).toContain(`${all.length} replies`);
  for (const [i, r] of all.entries()) {
    expect(Object.keys(r)).toEqual(["id", "group", "message", "page", "order", "reply"]);
    expect(r.id).toBe(`r${String(i + 1).padStart(3, "0")}`);
  }
  // The mix: no run through the file has nearly only passes or only fails.
  for (let at = 0; at < all.length; at += 40) {
    const part = all.slice(at, at + 40);
    const share = part.filter((r) => grades[r.id]!.grade === "pass").length / part.length;
    expect(share).toBeGreaterThan(0.15);
    expect(share).toBeLessThan(0.65);
  }
  const reasons = [...new Set(Object.values(grades).flatMap((g) => g.reason ?? []))];
  for (const f of files().filter((f) => f !== "our-grades.json" && f !== "recorded.json")) {
    const text = read(f);
    for (const reason of reasons) expect(text, f).not.toContain(reason);
    expect(text, f).not.toMatch(/planted|on purpose/i);
  }
});

const hasPython = spawnSync("python3", ["-c", "import sys; sys.exit(sys.version_info < (3, 10))"]).status === 0;

describe.skipIf(!hasPython)("the pack, run as a reader runs it", () => {
  it("goes from no labels to a finished report", () => {
    const dir = mkdtempSync(join(tmpdir(), "trusted-eval-"));
    const run = (args: string[], input = "") => spawnSync("python3", args, { cwd: dir, input, encoding: "utf8", env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } });
    const file = (name: string) => readFileSync(join(dir, name), "utf8");
    try {
      cpSync(PACK, dir, { recursive: true });
      expect(run(["label.py"]).stderr).toContain("rules.md is not ready");
      writeFileSync(join(dir, "rules.md"), "## Right answer\nPasses when: it is right.\nFails when: it is wrong.\nExample: a wrong day.\n");

      // One label, a stop, and the same label is still there.
      expect(run(["label.py"], "p\n\nyes\nq\n").status).toBe(0);
      expect(file("labels.csv")).toBe("id,label,failure,note,right_answer\nr001,pass,,,yes\n");
      expect(run(["judge.py", "first", "--recorded", "qwen3.5:2b", "ref"]).stderr).toContain("Label first");

      const grades = ours();
      writeFileSync(join(dir, "labels.csv"), "id;label;failure\r\n" + replies().map((r) => `${r.id};${grades[r.id]!.grade.toUpperCase()};wrong\r\n`).join(""));
      writeFileSync(join(dir, "limits.json"), '{"tpr": 85, "tnr": 70}');
      expect(run(["split.py"]).status).toBe(0);
      expect(run(["judge.py", "first", "--recorded", "llama3.2:3b", "ref"]).status).toBe(0);
      expect(run(["judge.py", "second", "--recorded", "llama3.2:3b", "ref"]).status).toBe(0);
      expect(run(["judge.py", "second", "--recorded", "qwen3.5:2b", "ref"]).stderr).toContain("another judge");

      const counts = run(["check.py"]).stdout.match(/passed (\d+) of your (\d+) passes, and failed (\d+) of your (\d+) fails/)!;
      const range = (right: string, total: string) => run(["check.py", "range", right, total]).stdout.match(/= (\d+)%, 95% range (\d+)% to (\d+)%/)!.slice(1).map(Number);
      const [tpr, ...tprRange] = range(counts[1]!, counts[2]!), [tnr, ...tnrRange] = range(counts[3]!, counts[4]!);
      const report = { tpr, tpr_range: tprRange, tnr, tnr_range: tnrRange, decision: "too few labels", may_decide: "It may not decide alone, so a person reads each reply that it passes." };
      writeFileSync(join(dir, "report.json"), JSON.stringify(report));

      const done = run(["check.py"]);
      expect(done.stdout).toContain("Your eval is complete.");
      expect(done.status).toBe(0);
      const shown = projectOf("trusted-eval")!.example.split("\n").slice(1).filter((l) => l !== "…");
      for (const line of shown) expect(done.stdout.split("\n")).toContain(line);

      expect(run(["check.py", "--compare"]).stdout).toContain(`Agreement: ${replies().length} of ${replies().length}`);
      writeFileSync(join(dir, "report.json"), "[");
      expect(run(["check.py"]).stdout).toContain("✗ report.json is not valid JSON");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});
