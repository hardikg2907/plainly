import { expect, it } from "vitest";
import script from "../../../scripts/measure_prompts.py?raw";
import kept from "../../data/choose-answers.json";
import asked from "../../data/prompts-answers.json";
import { MODELS } from "./choose.data";

const words = JSON.parse(`[${/\("safety", \[([^\]]*)\]\)/.exec(script)![1]}]`) as string[];
const TEAMS = ["delivery", "returns", "repairs", "payments", "safety", "other"];
/** The team, when the answer names exactly one, as the script reads it. */
const readTeam = (answer: string) => {
  const inAnswer = new Set(answer.toLowerCase().match(/[a-z]+/g));
  const found = TEAMS.filter((team) => inAnswer.has(team));
  return found.length === 1 ? found[0]! : "";
};

it("the counts with the word check of the lesson on prompts follow from the kept answers", () => {
  const runs = kept.runs.full as unknown as Record<string, [string][]>;
  for (const model of MODELS) {
    const right = asked.messages.map(([, , team, text], i) => {
      const flagged = words.some((w) => text!.toLowerCase().includes(w));
      return (flagged ? "safety" : readTeam(runs[model.name]![i]![0])) === team;
    });
    const safety = right.filter((ok, i) => ok && asked.messages[i]![2] === "safety").length;
    expect([model.checked.right, model.checked.safety]).toEqual([right.filter(Boolean).length, safety]);
  }
});
