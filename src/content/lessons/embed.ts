import { rank, titleOf } from "../../lib/search";
import type { Lesson } from "../types";

const parcel = 0;
const keywordFirst = rank("keyword", parcel)[0]!.page;
const right = rank("meaning", parcel)[0]!;
const base = ["question", "pages", "search", "prompt", "model", "answer"] as const;

export const embed: Lesson = {
  id: "embed", chapter: "search", title: "Text as points", minutes: 12, question: "embed",
  steps: [
    {
      kind: "choice",
      teach: ["Search has one job: find the right page. Let’s start with normal search, which looks for the customer’s words."],
      ask: "A customer writes “My parcel never showed up”. Which page comes first?",
      options: ["Lost deliveries", titleOf[keywordFirst]!, "No page at all"], ok: 1,
      hint: "Which page uses the word “parcel” the most?",
      then: ["The word “parcel” is all over the page about sizes. The right page, “Lost deliveries”, does not use it once.", "Word search can’t see that “never showed up” and “lost” mean nearly the same thing."],
      keep: "Word search misses pages that say the same thing in other words.",
      pipe: { show: [...base], focus: "search" },
      panel: { p: "match", q: parcel, pages: ["lost-deliveries", "parcel-size"] },
    },
    {
      kind: "pick-page", page: right.page,
      teach: ["We need search that compares meaning. An [[embedding]] model reads a text and returns a list of numbers. Texts with a similar meaning get similar numbers.", "Our model returns 768 numbers for each text. You can think of them as a place on a map."],
      ask: "Each point is a help page. Click the page where “My parcel never showed up” should land.",
      hint: "Forget the words. What does the customer want to know?",
      then: ["It landed next to “Lost deliveries”, with no shared words. Search that uses this map is called [[vector|vector search]].", "The map is only a rough picture, because it squeezes 768 numbers into two. The scores next to the lines use all 768."],
      keep: "An embedding is a list of numbers for meaning. Similar texts land close together.",
      pipe: { show: [...base], focus: "search" },
      panel: { p: "map" }, panelAfter: { p: "map", q: parcel },
    },
    {
      kind: "explore",
      ask: "Try some other questions. Look for one where the first page surprises you.",
      then: [],
      keep: "Nearly every plain question lands next to its page.",
      pipe: { show: [...base], focus: "search" },
      panel: { p: "map", q: 3, free: true },
    },
    {
      kind: "choice",
      teach: ["How do we measure “close”? Think of each list of numbers as an arrow from the centre. We look at the angle between two arrows.", "The score is called [[cosine|cosine similarity]]. Move the slider to see how it changes."],
      ask: "Two arrows point in exactly the same direction. What is the score?",
      options: ["0", "1", "100"], ok: 1,
      hint: "Set the angle to 0.",
      then: [`The same direction gives 1, and a right angle gives 0. Real matches are often far below 1. Here the right page won with only ${right.score.toFixed(2)}.`, "So compare the scores of one search with each other. Don’t expect every good match to pass a fixed number."],
      keep: "Cosine similarity compares directions. Compare scores with each other.",
      pipe: { show: [...base], focus: "search" },
      panel: { p: "angle" },
      panelAfter: { p: "angle", at: 0 },
    },
    {
      kind: "choice",
      teach: ["You can start without a new database. Postgres stores these lists with an extension called `pgvector`. The sign `<=>` means cosine distance, so the smallest one is the closest.", "This query compares the question with every row."],
      ask: "The table grows to 10 million rows. What do you do?",
      options: ["Nothing, Postgres is fast enough for any size", "Add an index that skips most rows, and accept that it may miss a few", "Delete old rows until it is fast again"], ok: 1,
      hint: "What do you normally add when a query reads every row?",
      then: ["The common index is [[hnsw|HNSW]]. It links each point to its neighbours and walks towards the closest ones.", "There is a trade-off. It is much faster, but it can miss some of the right rows. A setting lets you search harder and miss fewer."],
      keep: "An index such as HNSW is fast, but it can miss a few results.",
      pipe: { show: [...base], focus: "search" },
      panel: { p: "code", text: "SELECT page, text\nFROM pieces\nORDER BY embedding <=> $1   -- the question, as numbers\nLIMIT 3;", mark: [2] },
      panelAfter: { p: "code", text: "CREATE INDEX ON pieces\nUSING hnsw (embedding vector_cosine_ops);\n\nSELECT page, text\nFROM pieces\nORDER BY embedding <=> $1\nLIMIT 3;", mark: [0, 1] },
    },
    {
      kind: "choice",
      ask: "A better embedding model comes out. You switch the questions to it today, but not the pages. What happens?",
      options: ["Search gets a little better", "The results become useless", "Only new pages are affected"], ok: 1,
      hint: "Does the new model draw the same map?",
      then: ["Each model draws its own map. The same numbers mean different things on two maps, so the distances mean nothing.", "You must embed every page again with the new model, and then switch both sides together."],
      keep: "Questions and pages must use the same embedding model.",
      pipe: { show: [...base], focus: "search", notes: { question: { t: "new model" }, pages: { t: "old model" } } },
    },
  ],
  links: [
    { title: "Embeddings: What they are and why they matter", from: "Simon Willison", url: "https://simonwillison.net/2023/Oct/23/embeddings/", type: "Article", length: "22 min", why: "The best single read on this topic, with real projects." },
    { title: "Cosine Similarity, Clearly Explained!!!", from: "StatQuest", url: "https://www.youtube.com/watch?v=e9U0QAFbfLI", type: "Video", length: "10 min", why: "The score, worked out step by step." },
  ],
};
