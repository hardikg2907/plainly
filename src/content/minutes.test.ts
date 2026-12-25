import { expect, test } from "vitest";
import { plain } from "../lib/markup";
import { LESSONS } from "./lessons";
import { QUESTIONS } from "./questions";
import type { Lesson } from "./types";

const words = (texts: string[]) => texts.reduce((n, t) => n + plain(t).split(/\s+/).length, 0);

/** A calm reader: 170 words a minute, 4 seconds for each picture, 15 seconds to think about each question, and 2 minutes for the interview question. */
function minutesFor(l: Lesson) {
  let read = 0, look = 0, think = 0;
  for (const s of l.steps) {
    if (s.kind === "show") { read += words(s.beats.map((b) => b.say)); look += s.beats.length; continue; }
    read += words([...(s.teach ?? []), s.ask, ...s.then, ...("options" in s ? s.options : "items" in s ? s.items : [])]);
    think += 1;
  }
  const answer = words(QUESTIONS.find((q) => q.id === l.question)!.parts.map((p) => p.text));
  return (read + answer) / 170 + (look * 4 + think * 15) / 60 + 2;
}
test.each(LESSONS.map((l) => [l.id, l] as const))("%s takes about as long as it says", (_, l) => {
  expect(Math.abs(minutesFor(l) - l.minutes)).toBeLessThan(1);
});
