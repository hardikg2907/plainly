import { data, keywords, placeOf, rank, recall, titleOf } from "../../lib/search";
import type { Lesson } from "../types";

const code = 17; // E-339
const parcel = 0;
const kw = keywords("section");
const m = { plain: recall("meaning", "plain"), code: recall("meaning", "code"), all: recall("meaning") };
const k = { plain: recall("keyword", "plain"), code: recall("keyword", "code") };
const j = { plain: recall("position", "plain"), code: recall("position", "code"), all: recall("position") };
const router = recall("router");
const wrong = rank("sum", parcel)[0]!;
const one = ["question", "pages", "cut", "search", "prompt", "model", "answer"] as const;
const two = ["question", "pages", "cut", "meaning", "keyword", "prompt", "model", "answer"] as const;
const joined = ["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer"] as const;

export const hybrid: Lesson = {
  id: "hybrid", chapter: "search", title: "When meaning is not enough", minutes: 14, question: "hybrid",
  steps: [
    {
      kind: "choice",
      teach: ["Deskly has 24 lists of error codes. Each list explains eight codes. A customer asks “What does E-339 mean?”", `Vector search puts the right list in place ${placeOf("meaning", code)}. The model only gets the first three.`],
      ask: "Why does vector search fail here?",
      options: ["The right list was never embedded", "All 24 lists mean nearly the same thing, so their points sit close together", "The customer made a typing mistake"], ok: 1,
      hint: "What does “E-339” mean to someone who does not have the list?",
      then: ["To the embedding model, every list says “some error codes and what to do”. One exact code changes the meaning very little.", "The same thing happens with part numbers, names and invoice numbers."],
      keep: "Exact codes carry almost no meaning, so vector search mixes them up.",
      pipe: { show: [...one], focus: "search" },
      panel: { p: "results", q: code, methods: ["meaning"] },
    },
    {
      kind: "choice",
      teach: ["Word search is good at exact codes. The usual formula is called [[bm25|BM25]]. It gives more points to a word that few pieces contain."],
      ask: "Which word in “What does E-339 mean?” gets the most points?",
      options: ["what", "mean", "E-339"], ok: 2,
      hint: `There are ${kw.size} pieces. How many of them contain each word?`,
      then: [`“E-339” is in only ${kw.piecesWith("E-339")} of ${kw.size} pieces, so it counts a lot. Very common words such as “what” are usually left out completely.`, "Now the right list comes first."],
      keep: "BM25 finds exact words, and rare words count most.",
      pipe: { show: [...one], focus: "search" },
      pipeAfter: { show: [...two], focus: "keyword" },
      panelAfter: { p: "results", q: code, methods: ["meaning", "keyword"] },
    },
    {
      kind: "choice",
      teach: [`We asked all ${data.questions.length} test questions. A question passes when the right page is in the top three.`],
      ask: "Which search do you keep?",
      options: ["Vector search", "Keyword search", "Both"], ok: 2,
      hint: "Look at each row. Who wins the codes, and who wins the plain questions?",
      then: [`Vector search is better at plain questions, ${m.plain.hits} against ${k.plain.hits}. Keyword search is better at codes, ${k.code.hits} against ${m.code.hits}. Each one covers what the other misses.`, "Using both is called [[hybrid|hybrid search]]."],
      keep: "Hybrid search runs both, because they fail on different questions.",
      pipe: { show: [...two], focus: "keyword" },
      panel: { p: "board", methods: ["meaning", "keyword"] },
    },
    {
      kind: "choice",
      teach: ["Now there are two lists, but the prompt needs one. You ask an AI tool to write the code, and it adds the two scores."],
      ask: "Which page comes first for “My parcel never showed up”?",
      options: ["Lost deliveries, the right page", titleOf[wrong.page]!], ok: 1,
      hint: "Look at the size of the numbers in the two lists.",
      then: ["A cosine score can’t go above 1. A BM25 score has no limit. When you add them, the keyword score decides almost everything.", "The code runs and looks fine. You only see the problem if you check the results."],
      keep: "Don’t add the raw scores. They use different scales.",
      pipe: { show: [...joined], focus: "join", notes: { join: { t: "add scores" } } },
      panel: { p: "results", q: parcel, methods: ["meaning", "keyword"] },
      panelAfter: { p: "results", q: parcel, methods: ["meaning", "keyword", "sum"] },
      pipeAfter: { show: [...joined], focus: "join", notes: { join: { t: "add scores", tone: "bad" } } },
    },
    {
      kind: "choice",
      teach: ["Here is a better way. Forget the scores and use only the place in each list. First place gets 1/61 points, second place gets 1/62, and so on. Then add the points from both lists."],
      ask: "Page A is first in one list and missing from the other. Page B is second in both lists. Who wins?",
      options: ["Page A", "Page B"], ok: 1,
      hint: "Page A gets 1/61. Page B gets 1/62 two times.",
      then: ["Page B gets nearly twice the points. Pages that both searches like move up.", "This is [[rrf|reciprocal rank fusion]], or **RRF**. The 60 is a common default. The size of the scores no longer matters, so there is little to tune."],
      keep: "RRF joins lists by place: 1 ÷ (60 + place), added up.",
      pipe: { show: [...joined], focus: "join", notes: { join: { t: "add scores", tone: "bad" } } },
      panel: { p: "points" },
      pipeAfter: { show: [...joined], focus: "join", notes: { join: { t: "by place", tone: "ok" } } },
    },
    {
      kind: "choice",
      teach: ["We run the test again with the joined list."],
      ask: "What did the join cost us?",
      options: ["Nothing, every number went up", "Plain questions got worse"], ok: 1,
      hint: "Compare the last column with the first one, row by row.",
      then: [`The total went up from ${m.all.hits} to ${j.all.hits} of ${j.all.n}. But plain questions fell from ${m.plain.hits} to ${j.plain.hits}.`, "For a plain question, the keyword list is often weak. Its pages still get points and push better pages down. The total hides this, so always look at each group."],
      keep: "Hybrid search has a cost. A total can hide a group that got worse.",
      pipe: { show: [...joined], focus: "join", notes: { join: { t: "by place", tone: "ok" } } },
      panel: { p: "board", methods: ["meaning", "keyword", "position"] },
    },
    {
      kind: "choice",
      ask: "How do you win the plain questions back and keep the codes?",
      options: ["Remove keyword search again", "Let a slower, better model re-order the best 20 pages", "Send all 20 pages to the model"], ok: 1,
      hint: "Who could judge a page better than a score that never read the question and the page together?",
      then: ["That model is a [[reranker]]. It reads the question and a page together, so it judges better. It is too slow for all pages, so it only gets the best 20 or so.", `There is a simpler idea too: use keyword search only when the question contains a code. On our test set that scores ${router.hits} of ${router.n}. A drill asks you what is wrong with it.`],
      keep: "A reranker re-orders a short list. It is better, but slower.",
      pipe: { show: [...joined], focus: "join", notes: { join: { t: "by place" }, prompt: { t: "best 3 of 20" } } },
      panelAfter: { p: "board", methods: ["meaning", "position", "router"] },
    },
  ],
  links: [
    { title: "Hybrid search", from: "Supabase docs", url: "https://supabase.com/docs/guides/ai/hybrid-search", type: "Article", length: "10 min", why: "RRF built in Postgres, with the full query." },
  ],
};
