import { describe, expect, it } from "vitest";
import { lesson as chunk } from "@/content/lessons/chunk";
import { data, hasAnswer } from "@/lib/search";

const step = (id: string) => chunk.steps.find((s) => s.id === id)!;
/** The average of the lists, place by place. */
const average = (lists: number[][]) => lists[0]!.map((_, i) => lists.reduce((s, l) => s + l[i]!, 0) / lists.length);
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);
const cosine = (a: number[], b: number[]) => dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
const pieces = (words: number, size: number, overlap: number) => Math.ceil((words - overlap) / (size - overlap));
const topics = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => (i === j ? 4 : 0)));

describe("the made-up numbers of the lesson", () => {
  it("give the average page and its scores", () => {
    expect(average(topics)).toEqual([1, 1, 1, 1]);
    expect(average(topics.slice(0, 2))).toEqual([2, 2, 0, 0]);
    expect(cosine(topics[0]!, average(topics.slice(0, 2))).toFixed(2)).toBe("0.71");
    expect(step("average-ask")).toMatchObject({ value: cosine(topics[0]!, average(topics)) });
  });
  it("count the pieces with and without overlap", () => {
    expect([pieces(1000, 200, 0), pieces(1000, 200, 50), pieces(3000, 380, 95)]).toEqual([5, 7, 11]);
    expect(step("repeat-ask")).toMatchObject({ value: pieces(1000, 200, 100) });
  });
});

it("the top 5 answer the same questions as the top 3", () => {
  const missed = (k: number) => data.questions.flatMap((q, i) => (q.kind === "plain" && !hasAnswer(i, "section", k) ? [q.question] : []));
  expect(missed(5)).toEqual(missed(3));
  expect(missed(3)).toEqual(["My lamp stopped working after a year"]);
});
