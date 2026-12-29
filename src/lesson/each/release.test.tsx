// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { lesson } from "@/content/lessons/release";
import { ADDED, ASKED, BETTER, CHAIR, FEW, GATE, MANY, MONEY, NEEDED, SCORE, SHOWN, SIM, TYPICAL, UNREAD } from "@/lesson/scenes/release.data";
import { testLesson } from "./test-lesson";

testLesson(lesson);

// A new run changes the counts. These are the things that the words say about them.
describe("the counts still tell the story of release", () => {
  it("the code check loses far more than the second reading, because it can't read the new replies", () => {
    expect(SCORE.code.old - SCORE.code.new).toBeGreaterThan(2 * (SCORE.read.old - SCORE.read.new));
    expect(UNREAD.new).toBeGreaterThan(20 * UNREAD.old);
  });

  it("the replies that the lesson shows keep their verdicts", () => {
    expect([SHOWN.unreadRight.code, SHOWN.passedWrong.code, SHOWN.card.code, SHOWN.oldChair.code]).toEqual(["unread", "right", "unread", "wrong"]);
    expect(SHOWN.card.reply).toContain("well within the 30-day window");
    expect(SHOWN.card.reply).toContain("card details");
    expect(CHAIR.new.right).toBeLessThan(CHAIR.old.right);
    expect(CHAIR.old.wrong).toBeGreaterThan(0);
    expect(BETTER.new).toBeGreaterThan(0);
    expect(MONEY.right.every((n) => n < 10)).toBe(true);
  });

  it("one more try for the new side adds more than the whole fall, and the old side keeps its lead with one too", () => {
    expect(ADDED).toBeGreaterThan(SCORE.read.old - SCORE.read.new);
    expect(TYPICAL.read.newAgain).toBeGreaterThan(TYPICAL.read.old);
    expect(TYPICAL.read.oldAgain).toBeGreaterThan(TYPICAL.read.newAgain);
    expect(TYPICAL.code.newAgain).toBeLessThan(TYPICAL.code.old);
  });

  it("the same fall gets two answers, and the rule keeps its promises in the simulation", () => {
    expect([MANY.answer, FEW.answer, ASKED.answer]).toEqual(["can’t tell", "ship", "can’t tell"]);
    expect(SIM.stopsEqual.high).toBeLessThanOrEqual(3);
    expect(SIM.shipsFar.high).toBeLessThanOrEqual(6);
    expect(SIM.shownShips.low).toBeGreaterThan(80);
    expect(NEEDED.alone).toBeLessThan(NEEDED.moving);
    expect(GATE.cant).toBeGreaterThan(GATE.stop);
  });
});
