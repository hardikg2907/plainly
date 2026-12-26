import { describe, expect, it } from "vitest";
import type { BuildPart } from "@/content/types";
import { fitting } from "./gaps";

const part: BuildPart = { title: "", say: "", hint: "", tests: [], code: "def f(logits, t):\n    return ___\n", fill: ["logits / t"], was: { scores: "logits" } };

describe("answers from before a name changed", () => {
  it("get the new name, and what the reader types now stays", () => {
    const old = { at: 1, typed: [["scores / t"]], right: [["scores / t"]], shown: [] };
    const now = fitting([part], old);
    expect(now).toEqual({ at: 1, typed: [["logits / t"]], right: [["logits / t"]], shown: [] });
    expect(fitting([part], now)).toEqual(now);
    expect(fitting([part], { ...old, typed: [["scores"]] }).typed).toEqual([["scores"]]);
  });
});
