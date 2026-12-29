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
});
