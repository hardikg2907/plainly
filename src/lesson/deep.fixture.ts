import type { BuildStep, Lesson } from "@/content/types";

/** A made-up lesson for tests, with every kind of step. It has the id of a real one, so that the drawings, the cases and the lists know it. */
export const build: BuildStep = {
  id: "build", kind: "build", title: "Build a small search", keep: "You wrote a function that finds the best page.",
  task: ["Write `best(question)`. It gives back the name of the page with the highest score.", "`points` holds a made-up number for each page."],
  given: "def score(a, b):\n    return -abs(a - b)\n",
  data: ["points"],
  starter: "def best(question):\n    # compare the question with every page\n    pass\n",
  tests: [
    { why: "The closest page wins", call: "best(4)", want: "'Lost deliveries'" },
    { why: "Another question gives another page", call: "best(9)", want: "'Spare parts'" },
    { why: "Its number, divided by 3", call: "best(4) and points[best(4)] / 3", want: "1.667", near: 0.001 },
  ],
  hints: ["`score` is there already.", "`max(points, key=...)` gives you the best name.", "The key of a name is `score(question, points[name])`."],
  solution: "def best(question):\n    return max(points, key=lambda name: score(question, points[name]))\n",
  then: ["Your function looks at every page. That is fine for a small shop."],
};
/** The same task in parts. One part has two gaps. */
export const inParts: BuildStep = {
  ...build,
  parts: [
    {
      title: "The score of a page", say: "This function gives the score of one page. Which two numbers do we compare?",
      code: "def of(question, name):\n    number = points[name]\n    return score(___, ___)\n", fill: ["question", "number"],
      python: [{ code: "number = points[name]", means: "`number` is now the number of this page." }],
      tests: [{ why: "One away", call: "of(4, 'Lost deliveries')", want: "-1" }, { why: "Nearly the same", call: "of(9.999, 'Spare parts')", want: "0", near: 0.01 }],
      hint: "One is the question, and the other is the number of the page.",
    },
    {
      title: "The best page", say: "This function goes through all pages. How do we get the score of one page?",
      code: "def best(question):\n    return max(points, key=lambda name: ___)\n", fill: ["of(question, name)"],
      tests: [{ why: "The closest page wins", call: "best(4)", want: "'Lost deliveries'" }, { why: "Another question gives another page", call: "best(9)", want: "'Spare parts'" }],
      hint: "You wrote a function for this in part 1.",
    },
  ],
  play: "print(best(9))",
};
export const POINTS = { "Lost deliveries": 5, "Spare parts": 10 };

export const deep: Lesson = {
  id: "embed", chapter: "search", title: "A deep lesson for tests", line: "Find the closest page", minutes: 9, question: "embed",
  see: "How a search finds the closest page.",
  builds: "A small search in Python.",
  steps: [
    { id: "one", kind: "show", title: "Words are not enough", keep: "Word search misses other words.", beats: [
      { say: "A customer asks about a parcel.", pic: "The question of a customer stands alone.", panel: { p: "scene", id: "words", at: 0 } },
      { say: "The page says “order”.\nSo word search misses it.", pic: "A page about large parcels comes in.", panel: { p: "scene", id: "words", at: 1 } },
    ] },
    { id: "one-ask", kind: "choice", ask: "Why does word search miss the page?", options: ["The page is too long", "The page uses other words", "The page is old"], ok: 1, miss: { 0: "The length does not matter here.", 2: "Word search does not know the age." }, hint: "Compare the words.", then: ["It only compares words."] },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know what this search does.\nNext, you see how the score is made." },
    { id: "two", kind: "show", title: "Close means a small difference", keep: "A score says how close two numbers are.", beats: [
      { say: "Now we make the score ourselves.", pic: "Two texts become numbers.", panel: { p: "scene", id: "numbers", at: 0 } },
      { say: "We take one number away from the other.", pic: "More numbers come out of the model.", panel: { p: "scene", id: "numbers", at: 1, enter: true } },
    ] },
    { id: "two-guess", kind: "choice", guess: true, ask: "Which page is closest to 4?", options: ["Lost deliveries, at 5", "Spare parts, at 10"], ok: 0, miss: { 1: "10 is 6 away from 4." }, hint: "Take 4 away from each number.", then: ["5 is only 1 away from 4."] },
    build,
  ],
  links: [
    { title: "A deep source", from: "Somebody", url: "https://example.com/deep", type: "Video", length: "10 min", why: "The same idea, drawn.", level: "Easy", part: "Minutes 2 to 5", ask: "Why is a small difference good?" },
    { title: "An old source", from: "Somebody else", url: "https://example.com/old", type: "Article", length: "5 min", why: "Another example." },
  ],
  sources: [{ title: "A source", from: "Somebody", url: "https://example.com/source", year: 2026, backs: "Nothing, because this lesson is made up." }],
};
/** The same lesson with the build in parts. */
export const deepParts: Lesson = { ...deep, steps: deep.steps.map((s) => (s === build ? inParts : s)) };
