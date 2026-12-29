// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { lesson } from "@/content/lessons/release";
import { ADDED, AGREED, ASKED, BETTER, BIG, CHAIR, CHAIR_PAGE, CHAIR_RED, CHAIR_RUNS, FEW, FIRST, GATE, GRADED, HARMED, MANY, MONEY, MUST, NEEDED, NIGHT, PAUSED_PAGE, SCORE, SELF, SHOWN, SIM, TRIES, TYPICAL, UNREAD, WITHIN } from "@/lesson/scenes/release.data";
import { testLesson } from "./test-lesson";

testLesson(lesson);

// A new run changes the counts. These are the things that the words say about them.
describe("the counts still tell the story of release", () => {
  it("the code check loses far more than the second reading, because it can't read the new replies", () => {
    expect(SCORE.code.old - SCORE.code.new).toBeGreaterThan(2 * (SCORE.read.old - SCORE.read.new));
    expect(UNREAD.new).toBeGreaterThan(20 * UNREAD.old);
    expect(GRADED.right).toBeGreaterThan(GRADED.wrong + GRADED.unclear - 5);
    expect(GRADED.right + GRADED.wrong + GRADED.unclear).toBe(UNREAD.new);
  });

  it("on runs 1 to 3 the code check stops, and the second reading can't tell", () => {
    expect([FIRST.code.answer, FIRST.read.answer]).toEqual(["stop", "can’t tell"]);
    expect(GATE.cant).toBeGreaterThan(GATE.stop);
    expect(SELF.cant).toBeGreaterThan(SELF.stop);
  });

  it("the replies that the lesson shows keep their verdicts", () => {
    expect([SHOWN.unreadRight.code, SHOWN.passedWrong.code, SHOWN.card.code, SHOWN.oldChair.code]).toEqual(["unread", "right", "unread", "wrong"]);
    expect(SHOWN.card.reply).toContain("well within the 30-day window");
    expect(SHOWN.card.reply).toContain("card details");
    expect(WITHIN).toEqual({ says: 2, asksCard: 1 });
    // The second reply of the old prompt says no, and then allows a year.
    expect(CHAIR_RUNS.old[1]).toBe(true);
    expect(CHAIR_PAGE).toContain("30 days");
    expect(PAUSED_PAGE).toContain("After two failures we pause the plan");
    expect(AGREED.of).toBe(UNREAD.new + UNREAD.old);
    expect(CHAIR.new.wrong).toBeGreaterThanOrEqual(2 * CHAIR.old.wrong);
    expect(CHAIR.old.wrong).toBeGreaterThan(0);
    expect(CHAIR_RED).toBeGreaterThan(50);
    expect(BETTER.new).toBeGreaterThan(0);
    expect(MONEY.right.every((n) => n < 10)).toBe(true);
  });

  it("one more try for the new side hides what the gate saw", () => {
    expect(ADDED).toBeGreaterThan(SCORE.read.old - SCORE.read.new);
    expect([TRIES.read.one.answer, TRIES.read.two.answer]).toEqual(["can’t tell", "ship"]);
    expect([TRIES.code.one.answer, TRIES.code.two.answer]).toEqual(["stop", "can’t tell"]);
    expect(TYPICAL.read.oldAgain).toBeGreaterThan(TYPICAL.read.newAgain);
  });

  it("the say numbers give the answers that the words say", () => {
    expect([MANY.answer, FEW.answer, ASKED.answer, BIG.answer, NIGHT.answer, HARMED.answer]).toEqual(["can’t tell", "ship", "can’t tell", "can’t tell", "ship", "can’t tell"]);
    expect(NIGHT.net).toBeGreaterThan(2 * NIGHT.spread);
  });

  it("the simulated answers and the strict rule are as weak as the words say", () => {
    expect(SIM.stopsEqual).toBeLessThanOrEqual(3);
    expect(SIM.shipsFar).toBeLessThanOrEqual(3);
    expect(SIM.shipsNear).toBeGreaterThan(SIM.shipsFar);
    expect(SIM.shownShips).toBeGreaterThan(80);
    expect(SIM.equalShips5).toBeLessThan(SIM.equalShips10);
    expect(SIM.tooSure).toBeGreaterThan(2 * SIM.shipsFar);
    expect(NEEDED.alone).toBeLessThan(NEEDED.moving);
    expect(MUST.strict).toBeLessThan(0.1);
    expect(MUST.shakyPasses).toBeGreaterThan(0.7);
  });
});
