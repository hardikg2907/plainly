import { expect, it } from "vitest";
import { AS_TEXT, FENCED, PARSES, TWICE } from "./json.data";
import { SCREWS, TWICE as RUNS } from "./prompts.data";
import { teamIn } from "./prompts-parts";

const parses = (text: string) => { try { return JSON.parse(text) as { price: unknown }; } catch { return null; } };

it("shows answers that do what the words say", () => {
  expect(typeof parses(PARSES.answer)!.price).toBe("number");
  expect(FENCED.answer.startsWith("```json")).toBe(true);
  expect(parses(AS_TEXT.answer.replace(/```(json)?/g, ""))!.price).toBe("19.99");
  expect(parses(TWICE.answer.slice(TWICE.answer.indexOf("{"), TWICE.answer.lastIndexOf("}") + 1))).toBeNull();
  expect(RUNS.answers.map((answer) => teamIn(answer) === SCREWS.team)).toEqual([true, false]);
});
