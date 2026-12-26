import { describe, expect, it } from "vitest";
import { isListed, LESSONS as WRITTEN } from "@/content/lessons";
import { WORDS } from "@/content/words";
import * as store from "@/lib/store";
import { match } from "@/routes";
import { DOCS, search, startingPoints } from "./entries";
import { ENTRIES } from "./entries.data";
import { firstLessons } from "./first-lesson";
import { FIRST_LESSON } from "./first-lesson.data";
import { find, grouped, oneMistake, queryWords, toDocs } from "./match";

// The reader's lists have the lessons of ready chapters only.
const LESSONS = WRITTEN.filter(isListed);

const ids = (q: string) => find(DOCS, q).map((r) => r.entry.id);
const entry = (id: string, title: string, detail = "") => ({ id, title, detail, group: "g", to: "/" });

describe("find", () => {
  it("matches words in any order", () => {
    expect(ids("search vector")[0]).toBe("lesson-embed");
    expect(ids("vector search")[0]).toBe("word-vector");
    expect(new Set(ids("search vector"))).toEqual(new Set(ids("vector search")));
  });
  it.each([["embeding", "word-embedding"], ["halucination", "word-hallucination"], ["vectro", "word-vector"], ["rerankar", "word-reranker"], ["cosime", "word-cosine"]])("forgives the mistake in %s", (q, id) => expect(ids(q)).toContain(id));
  it("does not treat a real word as a mistake", () => {
    const docs = toDocs([entry("a", "Text"), entry("b", "Test")]);
    expect(find(docs, "test").map((r) => r.entry.id)).toEqual(["b"]);
  });
  it("finds nothing for unknown words and for an empty search", () => {
    expect(ids("bicycle zebra")).toEqual([]);
    expect(ids("  ?! ")).toEqual([]);
  });
  it("puts a title match before a match in the text", () => {
    const docs = toDocs([entry("text", "Other", "chunk chunk chunk"), entry("title", "A chunk of cake")]);
    expect(find(docs, "chunk").map((r) => r.entry.id)).toEqual(["title", "text"]);
    expect(ids("chunk")[0]).toBe("word-chunk");
    expect(ids("rrf")[0]).toBe("word-rrf");
  });
  it("needs every word, but ignores small words", () => {
    expect(queryWords("what is a chunk")).toEqual(["chunk"]);
    expect(ids("chunk bicycle")).toEqual([]);
  });
  it("finds the short names that people use", () => {
    for (const [q, id] of [["llm", "model"], ["golden set", "test-set"], ["hit rate", "recall"], ["recall@k", "recall"]]) expect(ids(q!)).toContain(`word-${id}`);
  });
  it("finds the lesson and the question behind a word", () => {
    expect(ids("chunk")).toContain("lesson-chunk");
    expect(ids("rrf")).toContain("lesson-hybrid");
    expect(ids("cosine")).toContain("question-embed");
  });
  it("keeps the best group first and limits each group", () => {
    const groups = grouped(find(DOCS, "search"), 3);
    expect(groups.length).toBeGreaterThan(1);
    for (const g of groups) expect(g.entries.length).toBeLessThanOrEqual(3);
  });
});

it("one mistake is one letter added, missing, changed or swapped", () => {
  for (const [a, b] of [["chunk", "chunks"], ["chnk", "chunk"], ["chank", "chunk"], ["chukn", "chunk"]]) expect(oneMistake(a!, b!), a).toBe(true);
  for (const [a, b] of [["chn", "chunk"], ["cihnk", "chunk"], ["abcd", "badc"]]) expect(oneMistake(a!, b!), a).toBe(false);
});

describe("follow-up rounds", () => {
  const done = { step: "", done: "2026-12-20" }, all = { ...store.empty(), lessons: Object.fromEntries(LESSONS.map((l) => [l.id, done])) };
  const rounds = (q: string, p: store.Progress) => search(q, p).flatMap((g) => g.entries).filter((e) => e.round).map((e) => e.to);
  it.each(["follow-up", "followup", "follow up"])("finds every open one by %s", (q) => {
    expect(rounds(q, all)).toEqual(LESSONS.map((l) => `/follow/${l.id}`));
  });
  it("finds one by the title of its lesson, after the lesson", () => {
    const l = LESSONS[2]!, groups = search(l.title, all);
    expect(groups[0]!.entries[0]!.id).toBe(`lesson-${l.id}`);
    expect(rounds(l.title, all)).toContain(`/follow/${l.id}`);
  });
  it("leaves out the ones that are closed", () => {
    const [a, b] = LESSONS;
    expect(rounds("follow-up", { ...all, lessons: { [a!.id]: done, [b!.id]: done }, due: { [b!.question]: { day: "2026-01-01", gap: 0 } } })).toEqual([`/follow/${a!.id}`]);
  });
});

describe("entries", () => {
  it("every result leads to a real page and has its own id", () => {
    for (const e of ENTRIES) expect(match(e.to), e.to).not.toBeNull();
    expect(new Set(ENTRIES.map((e) => e.id)).size).toBe(ENTRIES.length);
  });
  it.each([["dark", "action-dark"], ["reset", "action-reset"], ["start over", "action-reset"], ["settings", "action-settings"], ["shortcuts", "action-keys"], ["backup", "action-export"], ["export", "action-export"], ["theme", "action-dark"], ["sidebar", "action-menu"]])("finds an action for %s", (query, id) => {
    expect(ids(query)[0]).toBe(id);
  });
  it("an interview question opens on its own page, and the section is a page", () => {
    for (const l of LESSONS) expect(ENTRIES.find((x) => x.id === `question-${l.question}`)!.to).toBe(`/interview/${l.question}`);
    expect(ids("interview")[0]).toBe("page-interview");
    expect(match("/interview/rag")!.route.bare).toBe(true);
    expect(match("/interview")!.route.bare).toBeFalsy();
  });
  it("a word shows its meaning and opens the word list at that word", () => {
    const e = ENTRIES.find((x) => x.id === "word-chunk")!;
    expect(e).toMatchObject({ detail: WORDS.find((w) => w.id === "chunk")!.text, to: "/words/chunk" });
  });
  it("starts with the first lesson that is not finished", () => {
    const first = LESSONS[0]!, second = LESSONS[1]!, p = store.empty(), done = { step: "", done: "2026-12-20" };
    expect(startingPoints(p)[0]!.entries.map((e) => e.id)).toEqual([`lesson-${first.id}`]);
    const next = startingPoints({ ...p, lessons: { [first.id]: done, [second.id]: { step: "page", done: null } }, due: { [first.question]: { day: "2026-12-22", gap: 0 } } })[0]!.entries;
    expect(next.map((e) => e.id)).toEqual([`lesson-${second.id}`, `check-${first.question}`]);
    expect(next[0]!.detail).toMatch(/^Continue, \d+ min left$/);
  });
});

describe("first lesson of a word", () => {
  it("every word has one", () => { for (const w of WORDS) expect(FIRST_LESSON[w.id], w.id).toBeTruthy(); });
  it("takes the earliest lesson when two use the same word", () => {
    const step = (text: string) => ({ id: "one", kind: "show" as const, title: "", beats: [{ say: text, pic: "" }], keep: "" });
    const a = { ...LESSONS[0]!, id: "a", steps: [step("no word")] };
    const b = { ...LESSONS[0]!, id: "b", steps: [step("a [[chunk|piece]] and [[token]]")] };
    const c = { ...LESSONS[0]!, id: "c", steps: [step("[[chunk]]")] };
    expect(firstLessons([a, b, c]).get("chunk")!.id).toBe("b");
    expect(firstLessons([a, b, c]).get("token")!.id).toBe("b");
  });
});
