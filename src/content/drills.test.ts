import { describe, expect, it } from "vitest";
import { drillOf, DRILLS } from "./drills";

describe("the drills", () => {
  it("mark real lines, and keep notes off the right ones", () => {
    for (const d of DRILLS) if (d.kind === "bug" || d.kind === "log") {
      for (const i of [...d.bad, ...Object.keys(d.notes).map(Number)]) expect(d.lines[i]?.trim(), `${d.id}, line ${i + 1}`).toBeTruthy();
      for (const i of d.bad) expect(d.notes[i], d.id).toBeUndefined();
    }
  });

  it("show a gate log that follows the rule of the lesson in each attempt", () => {
    const d = drillOf("third-try")!;
    if (d.kind !== "log") throw new Error("not a log");
    const limit = Number(/lose (\d+)/.exec(d.lines[0]!)![1]);
    const attempts = d.lines.flatMap((line, i) => {
      const found = /worse (\d+), better (\d+), net (-?\d+), 2 spreads ([\d.]+)/.exec(line);
      return found ? [[...found.slice(1).map(Number), d.lines[i + 1]!] as [number, number, number, number, string]] : [];
    });
    expect(attempts.map(([worse, better, net, spreads, verdict]) => {
      const two = 2 * Math.sqrt(worse + better);
      expect([net, spreads]).toEqual([worse - better, Number(two.toFixed(1))]);
      expect(verdict).toContain(net + two <= limit ? "SHIP, exit code 0" : net > two ? "STOP, exit code 1" : "CAN’T TELL, exit code 1");
      return net;
    })).toEqual([8, 4, -3]);
  });

  it("correct the judge report as the lesson does", () => {
    const d = drillOf("judge-report")!;
    expect(d.kind === "numbers" && d.parts.map((p) => p.value)).toEqual([40, 74.5, 200]);
  });

  it("count a week of grading as the prices say", () => {
    const d = drillOf("week-of-grading")!;
    expect(d.kind === "numbers" && d.parts.map((p) => p.value)).toEqual([450, 5.2, 48.9]);
  });

  it("let the check for equal calls stop the run at the marked step", () => {
    const d = drillOf("one-test-fails")!;
    if (d.kind !== "log") throw new Error("not a log");
    let seen: string[] = [];
    const again = d.lines.findIndex((line) => {
      const [call, result] = line.split(" → ") as [string, string];
      if (seen.includes(call)) return true;
      // A saved edit changes the program, so the check forgets what was only read. The edits stay.
      if (result === "saved") seen = seen.filter((c) => c.startsWith("edit_file"));
      seen.push(call);
      return false;
    });
    expect([again]).toEqual(d.bad);
    expect(d.lines).toHaveLength(12);
  });

  it("leave one line of the ferry answer with a number that no opened page has", () => {
    const d = drillOf("camper-ferry")!;
    if (d.kind !== "log") throw new Error("not a log");
    const numbers = (text: string) => text.match(/\d+(:\d+)?/g) ?? [];
    const pages = d.lines.filter((l) => l.startsWith("opened")).flatMap(numbers);
    const missing = d.lines.flatMap((l, i) => (l.startsWith("answer") && numbers(l).some((x) => !pages.includes(x)) ? [i] : []));
    expect(missing).toEqual(d.bad);
  });

  it("price the run over 40 turbines as the lesson counts a prompt cache", () => {
    const run = (each: boolean) => {
      let last: number[] = [], cost = 4000 * 1.25;
      for (let i = 0; i < 40; i++) {
        const now = [...last, 1600], full = 6000 + now.reduce((a, b) => a + b, 0) > 50_000;
        const next = each || full ? now.map((size, at) => (at < now.length - 5 ? 60 : size)) : now;
        const change = next.findIndex((size, at) => size !== last[at]);
        const sum = (sizes: number[]) => sizes.reduce((a, b) => a + b, 0);
        cost += (4000 + sum(next.slice(0, change))) * 0.1 + sum(next.slice(change)) * 1.25;
        last = next;
      }
      return Math.round(cost);
    };
    const d = drillOf("forty-turbines")!;
    if (d.kind !== "numbers") throw new Error("no numbers");
    expect([run(true), run(false)]).toEqual([388_795, 188_701]);
    expect(d.parts.map((p) => p.value)).toEqual([27, 10_559, 5440, 200]);
    for (const cost of ["388,795", "188,701"]) expect(d.parts[3]!.ask).toContain(cost);
    expect(d.parts[3]!.then).toContain("12,125");
  });

  it("stop the open page only when its row has the second mark", () => {
    const d = drillOf("trip-marks")!;
    if (d.kind !== "bug") throw new Error("not a bug");
    const marks = (repaired: boolean) => Object.fromEntries(d.lines.filter((l) => l.startsWith("tool(")).map((l) => {
      const [name, , ...own] = [...l.matchAll(/"([^"]*)"/g)].map((m) => m[1]!);
      return [name!, repaired && name === "open_page" ? [...own, "way out"] : own];
    }));
    const mayRun = (all: Record<string, string[]>, run: string[]) => new Set(run.flatMap((name) => all[name]!)).size < 3;
    const run = ["get_trip", "read_tour", "open_page"];
    expect([mayRun(marks(false), run), mayRun(marks(true), run)]).toEqual([true, false]);
    expect(mayRun(marks(false), ["get_trip", "read_tour", "write_to_guide"])).toBe(false);
    expect(d.bad.map((i) => d.lines[i]!.includes("open_page"))).toEqual([true]);
  });

  it("count the runs of the two versions, group by group", () => {
    const d = drillOf("vet-versions")!;
    if (d.kind !== "numbers") throw new Error("no numbers");
    const rows = [...d.parts[0]!.ask.matchAll(/(?:\d, ){7}\d/g)].map(([row]) => row.split(", ").map(Number));
    const share = (row: number[], k: number) => {
      let sum = 0;
      for (const good of row) {
        // Each bit is one of the five runs, and the first ones are good.
        const groups = Array.from({ length: 32 }, (_, i) => i).filter((i) => i.toString(2).replaceAll("0", "").length === k);
        sum += groups.filter((i) => i < 2 ** good).length / groups.length;
      }
      return (sum / row.length) * 100;
    };
    const [old, next] = rows as [number[], number[]];
    expect([1, 3, 5].map((k) => share(old, k))).toEqual([85, 76.25, 75]);
    expect([1, 3, 5].map((k) => share(next, k))).toEqual([87.5, 62.5, 37.5]);
    expect(d.parts.map((p) => p.value)).toEqual([87.5, 37.5, 40, 76.25]);
  });
});
