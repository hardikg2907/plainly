import type { ComponentType } from "react";
import type { SceneId } from "@/content/types";
import { Large, Shatter, Stamp, Topics } from "./chunk";
import { Models, Numbers, Words } from "./embed";
import { Broken, Crowd, Proof, Refuse } from "./grounded";
import { Code, Join, Lists, Price } from "./hybrid";
import { Answers, Examples, Mix, Run } from "./measure";
import { Facts, Grow, Memory, Pile } from "./model";
import { Days, Find, Stack } from "./rag";
import { Effort, Fresh, Rights, Skip } from "./scale";

/** Every scene draws one beat from its number. The Stage moves the parts between two beats. */
export const SCENES: Record<SceneId, ComponentType<{ at: number }>> = {
  grow: Grow, pile: Pile, facts: Facts, memory: Memory,
  days: Days, stack: Stack, find: Find,
  words: Words, numbers: Numbers, models: Models,
  topics: Topics, shatter: Shatter, large: Large, stamp: Stamp,
  lists: Lists, code: Code, join: Join, price: Price,
  examples: Examples, run: Run, mix: Mix, answers: Answers,
  broken: Broken, crowd: Crowd, refuse: Refuse, proof: Proof,
  skip: Skip, effort: Effort, rights: Rights, fresh: Fresh,
};
