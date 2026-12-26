import { data, rank, titleOf } from "../../lib/search";
import type { Round } from "../types";

const bytes = 4 * 768 + 8, pieces = 200_000;
// Questions that found the right page first, from the lowest score to the highest.
const first = data.questions.map((q, i) => ({ q, top: rank("meaning", i, "page")[0]! })).filter(({ q, top }) => q.kind === "plain" && top.page === q.page).sort((a, b) => a.top.score - b.top.score);
const shown = [first[0]!, first[Math.floor(first.length / 2)]!, first.at(-1)!];

export const round: Round = [
  {
    ask: `You have ${pieces.toLocaleString("en-US")} texts to search. Your app runs on several servers and already uses Postgres. Where do you save the vectors?`,
    fact: {
      say: "Postgres is a common database.\nIts free extension pgvector saves vectors next to the text, and finds the nearest neighbours.",
      pic: "A small calculation: the vectors of all texts need about 0.6 GB.",
      panel: { p: "table", title: "How much space do the vectors need?", head: ["What", "Size"], rows: [["One vector: 768 numbers with 4 bytes each, and 8 bytes more in Postgres", `${bytes.toLocaleString("en-US")} bytes`], [`${pieces.toLocaleString("en-US")} vectors`, `about ${((bytes * pieces) / 1e9).toFixed(1)} GB`]], strong: 1 },
    },
    options: [
      { text: "In a special vector database, because a normal one can’t compare vectors", why: "Postgres can do it with pgvector. A second database is one more system to run and to keep up to date." },
      { text: "In Postgres, next to each text", why: "The size is small, the team knows the database, and a text and its vector change together." },
      { text: "In the memory of the app, because nothing is faster than that", why: "Each server would need its own copy, and every change must reach all of them. After a restart, the vectors are gone." },
    ],
    ok: 1,
    strong: "I start with Postgres and pgvector, because we already run it. 200,000 vectors need less than one gigabyte, and the index, an extra structure for fast search, needs at least as much again. The text and the vector stay in one place, so they change together. I move to a special vector database when a measurement shows that Postgres is too slow.",
  },
  {
    ask: "You want to change to a newer embedding model, but the search may never stop. What is your plan?",
    options: [
      { text: "Switch the queries today, and renew the pages bit by bit", why: "Until the last page is done, queries and pages stand on two different maps. The search returns wrong pages." },
      { text: "Renew the pages bit by bit in the same list, and switch the queries at the end", why: "The queries still use the old model, so each renewed page gets lost until the switch." },
      { text: "Build a second list of vectors next to the old one, test it, and then switch", why: "The old search works until the new one is complete. Queries and pages switch at the same moment." },
    ],
    ok: 2,
    strong: "I keep the old vectors and build a second set with the new model. During this time, a changed page goes into both. Then I run my test questions on both sets. If the new one is better, I switch queries and pages together, and I keep the old set for some days.",
  },
  {
    ask: "The two right pages are at place 1 and 2, with scores of 0.41 and 0.39. Your boss says: “Less than half. The search is bad.” What do you answer?",
    fact: {
      say: "In our own test, right pages at place 1 had very different scores.",
      pic: `A table with three questions. Each found the right page first, with scores from ${shown[0]!.top.score.toFixed(2)} to ${shown[2]!.top.score.toFixed(2)}.`,
      panel: { p: "table", title: "Right page at place 1, measured", head: ["Question", "Page", "Score"], rows: shown.map(({ q, top }) => [q.question, titleOf[top.page]!, top.score.toFixed(2)]) },
    },
    options: [
      { text: "The order is right. A score is not a percentage", why: "Both right pages are on top, and this is what the search must do. A test on many questions says if it is good." },
      { text: "True, so the search should drop every page under 0.5", why: "This limit would remove both right pages. A good limit depends on the model, and you find it with a test." },
      { text: "True, so we need a model that gives higher scores", why: "Each model has its own scale. Another one can give 0.8 to right and to wrong pages." },
    ],
    ok: 0,
    strong: "The score is not a percentage. It only helps to compare the pages for one query, and here both right pages are on top. To judge the search, I count how often the right page is in the top 3, over many real questions. If I need a lowest score, I choose it from such a test and not by feeling.",
  },
];
