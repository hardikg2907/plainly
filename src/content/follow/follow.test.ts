import { describe, expect, it } from "vitest";
import { LESSONS } from "../lessons";
import type { Round } from "../types";

const files = import.meta.glob<{ round: Round }>("./*.ts", { eager: true });
const rounds = Object.entries(files).filter(([path]) => !path.endsWith(".test.ts")).map(([path, m]) => [path.slice(2, -3), m.round] as const);
const sentences = (text: string) => text.split(/(?<=[.?!]”?)\s/);

describe("the follow-up rounds", () => {
  it("belong to questions that have a lesson", () => {
    const written = LESSONS.map((l) => l.question);
    expect(rounds.length).toBeGreaterThan(0);
    for (const [id] of rounds) expect(written, id).toContain(id);
  });

  it.each(rounds)("%s has three questions, and each can be marked", (_, round) => {
    expect(round).toHaveLength(3);
    for (const f of round) {
      expect(f.ask.trim().endsWith("?"), f.ask).toBe(true);
      expect(f.options, f.ask).toHaveLength(3);
      expect(f.options[f.ok], f.ask).toBeDefined();
      expect(new Set(f.options.map((o) => o.text)).size, f.ask).toBe(3);
      for (const o of f.options) expect(o.why.length, o.text).toBeGreaterThan(20);
    }
  });

  it.each(rounds)("%s does not give the right reply away by its place or its length", (_, round) => {
    expect(new Set(round.map((f) => f.ok)).size).toBeGreaterThan(1);
    const longest = round.filter((f) => f.options.every((o, i) => i === f.ok || o.text.length < f.options[f.ok]!.text.length));
    expect(longest.length).toBeLessThan(3);
  });

  it("the right reply is the longest one in at most half of all questions", () => {
    const all = rounds.flatMap(([, r]) => r);
    const longest = all.filter((f) => f.options.every((o, i) => i === f.ok || o.text.length < f.options[f.ok]!.text.length));
    expect(longest.length).toBeLessThanOrEqual(all.length / 2);
    for (const place of [0, 1, 2]) expect(all.filter((f) => f.ok === place).length, `place ${place + 1}`).toBeGreaterThanOrEqual(all.length / 5);
  });

  it.each(rounds)("%s has strong replies that a person can say", (_, round) => {
    for (const f of round) {
      const all = sentences(f.strong);
      expect(all.length, f.strong).toBeGreaterThanOrEqual(2);
      expect(all.length, f.strong).toBeLessThanOrEqual(4);
      for (const s of all) expect(s.split(" ").length, s).toBeLessThanOrEqual(24);
    }
  });

  it.each(rounds)("%s has short facts, each with its picture in words", (_, round) => {
    for (const { fact } of round) if (fact) {
      expect(fact.say.length, fact.say).toBeLessThanOrEqual(240);
      expect(fact.pic.length, fact.say).toBeGreaterThan(10);
      expect(fact.panel, fact.say).toBeTruthy();
      for (const s of sentences(fact.say)) expect(s.split(" ").length, s).toBeLessThanOrEqual(24);
    }
  });
});
