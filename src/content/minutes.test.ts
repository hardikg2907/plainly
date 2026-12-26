import { expect, test } from "vitest";
import { CHECKS } from "./all-checks";
import { LESSONS } from "./lessons";
import { ideaMinutes, minutesFor } from "./minutes";

test.each(LESSONS.map((l) => [l.id, l] as const))("%s takes about as long as it says", (_, l) => {
  const real = minutesFor(l, CHECKS[l.question]!.slice(0, 3));
  expect(Math.abs(real - l.minutes), `Set minutes of the lesson ${l.id} to about ${Math.round(real)}.`).toBeLessThan(1);
});
test("only a lesson with a place to stop has a time for the idea, and it is a part of the whole", () => {
  for (const l of LESSONS) {
    const idea = ideaMinutes(l);
    expect(idea !== undefined, l.id).toBe(l.steps.some((s) => s.kind === "rest"));
    if (idea !== undefined) { expect(idea).toBeGreaterThan(0); expect(idea).toBeLessThan(minutesFor(l, [])); }
  }
});
