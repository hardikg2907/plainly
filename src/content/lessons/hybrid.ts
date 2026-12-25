import { change, coins } from "../../lib/measured";
import { data, keywords, placeOf, rank, recall, titleOf } from "../../lib/search";
import { pieces } from "../../lib/say";
import type { Lesson } from "../types";
import { scene } from "./scene";

const code = 37; // E-781
const parts = 3; // How do I pay in parts?
const kw = keywords("section");
const m = { plain: recall("meaning", "plain"), code: recall("meaning", "code"), all: recall("meaning") };
const j = { plain: recall("position", "plain"), code: recall("position", "code"), all: recall("position") };
const added = recall("sum");
const codes = change("meaning", "position", "code"), normal = change("meaning", "position", "plain");
const first = { plain: change("position", "minilm", "plain"), code: change("position", "minilm", "code") };
const second = { plain: change("position", "mxbai", "plain"), code: change("position", "mxbai", "code") };
const one = ["question", "pages", "cut", "search", "prompt", "model", "answer"] as const;
const two = ["question", "pages", "cut", "meaning", "keyword", "prompt", "model", "answer"] as const;
const joined = ["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer"] as const;

export const hybrid: Lesson = {
  id: "hybrid", chapter: "search", title: "When meaning is not enough", minutes: 10, question: "hybrid",
  see: "You will see vector search fail on an error code, an older kind of search find it, and the two work together.",
  steps: [
    {
      id: "alike", kind: "show", title: "24 pages that look alike",
      keep: "An exact code has very little meaning, so vector search often mixes codes up.",
      pipe: { show: [...one], focus: "search" },
      beats: [
        { say: "Deskly has 24 lists of error codes. A customer asks what E-781 means, and one of the lists has the answer.", pic: "The question, and the list that has the line for E-781.", panel: scene("lists", 0) },
        { say: "But every list says nearly the same: a code, a problem, and what to do. Their meanings are very similar.", pic: "A second list comes next to it. It has other codes, and it looks much the same.", panel: scene("lists", 1) },
        { say: "So all 24 lists are about equally close to the question. Vector search can’t see well which one is right.", pic: "Each page is a dot on a line of scores. The 24 lists stand in one narrow group.", panel: scene("lists", 2) },
        { say: `The right list lands at place ${placeOf("meaning", code)}. Only the first three pages go to the model, so it never sees the answer.`, pic: `The first three lists are wrong. The right one is at place ${placeOf("meaning", code)} and is left out.`, panel: scene("lists", 3) },
      ],
    },
    {
      id: "alike-ask", kind: "choice",
      ask: "Your company searches its own documents with vector search. Which question will it find hardest?",
      options: ["“How do I ask for time off?”", "“Where is invoice INV-20418?”", "“My laptop is too slow, what can I do?”"], ok: 1,
      miss: { 0: "This has a clear meaning, so it lands close to the page about holidays.", 2: "This has a clear meaning, so it lands close to the page about computers." },
      hint: "Which question has a part that says very little by itself?",
      then: ["To the model, INV-20418 means little more than “some invoice”, and many invoices look alike. Names and part numbers can have this problem too."],
      panel: scene("lists", 3),
    },
    {
      id: "exact", kind: "show", title: "Look for the exact word",
      keep: "Keyword search finds exact words, and a rare word counts most. The usual formula is BM25.",
      beats: [
        { say: `Remember the simple search that compares words. It is usually called keyword search, and it looks through the same pieces. “E-781” is in only ${kw.piecesWith("E-781")} of ${kw.size} pieces.`, pic: `A field of ${kw.size} small pieces. One lights up.`, pipe: { show: [...two], focus: "keyword" }, panel: scene("code", 0) },
        { say: "A rare word says a lot about a page, so it gets many points. A word that is in many pieces gets few. The usual formula for this is [[bm25|BM25]].", pic: `Two bars. “E-781” is in ${pieces(kw.piecesWith("E-781"))} and gets the long bar. “order” is in ${pieces(kw.piecesWith("order"))} and gets a short one.`, panel: scene("code", 1) },
        { say: "Now the right list comes first.", pic: `Vector search has the right list at place ${placeOf("meaning", code)}, and keyword search has it at place ${placeOf("keyword", code)}.`, panel: scene("code", 2) },
      ],
    },
    {
      id: "exact-ask", kind: "choice",
      ask: "“Is SKU-4471 in stock?” Which word gets the most points in keyword search?",
      options: ["“stock”", "“SKU-4471”", "Neither gets more"], ok: 1,
      miss: { 2: "A rare word gets more points than a common one.", 0: `“stock” is in ${kw.piecesWith("stock")} pieces. The other word is in fewer.` },
      hint: "Which word is in the fewest pieces?",
      then: [`“SKU-4471” is in only ${kw.piecesWith("SKU-4471")} pieces, so it counts most.`],
      panel: scene("code", 1),
    },
    {
      id: "join", kind: "show", title: "Two lists, one prompt",
      keep: "Hybrid search runs both searches and joins the lists by place, with reciprocal rank fusion.",
      beats: [
        { say: "Vector search understands meaning, and keyword search finds codes. So run both. This is [[hybrid|hybrid search]]. But now you have two lists for one prompt.", pic: "Two lists for E-781. The right page is far down in one, and first in the other.", pipe: { show: [...joined], focus: "join" }, panel: scene("join", 0) },
        { say: "Can you add the two scores? The scales don’t fit. A vector score stops at 1. A keyword score has no fixed limit, so it can decide almost alone.", pic: "A short bar for the best vector score, and a long one for the best keyword score.", panel: scene("join", 1) },
        { say: "So forget the scores and use the place. First place gets the most points, second place a little less, and so on.", pic: "The scores in both lists change into points: 1/61, 1/62, 1/63.", panel: scene("join", 2) },
        { say: "Then add the points for each page. The right list is in both, so it comes first. This is [[rrf|reciprocal rank fusion]], or RRF.", pic: "A third list. The right page has points from both searches and is at the top.", panel: scene("join", 3) },
      ],
    },
    {
      id: "join-ask", kind: "choice",
      ask: "Page A is first in one list and missing in the other. Page B is second in both lists. Which one wins with RRF?",
      options: ["Page A", "Page B"], ok: 1,
      miss: { 0: "It gets the points for one first place, and nothing from the other list." },
      hint: "Page A gets points once. How often does page B get points?",
      then: ["Two second places are worth nearly twice as much as one first place.", `On our small test, adding the raw scores also finds ${added.hits} of ${j.all.n}. With other scores it can go wrong. RRF never looks at the scores, so there is no scale to repair.`],
      panel: { p: "points" },
    },
    {
      id: "price", kind: "show", title: "What it costs",
      keep: "Joining found every code. Plain questions may have got worse, and a reranker did not simply repair them.",
      pipe: { show: [...joined], focus: "join", notes: { join: { t: "by place" } } },
      beats: [
        { say: `We tested both searches together. For codes, the right pages went from ${m.code.hits} to ${j.code.hits} of ${j.code.n}. ${codes.better} got better and ${codes.worse || "none"} got worse, so this is hardly luck.`, pic: `Two bars for codes: ${m.code.hits} of ${m.code.n}, and ${j.code.hits} of ${j.code.n}.`, panel: scene("price", 0) },
        { say: `Plain questions went from ${m.plain.hits} to ${j.plain.hits} of ${j.plain.n}. Only ${normal.worse} of them changed, so this can be luck. To be sure, we need many more.`, pic: `Two bars for plain questions: ${m.plain.hits}, and then ${j.plain.hits}. All ${normal.worse} changes go in one direction, and that happens with ${normal.worse} coins in 1 of ${coins(normal.worse)} tries.`, panel: scene("price", 1) },
        { say: `One of them shows a cause. For “How do I pay in parts?”, keyword search puts “Spare parts” first, and that page gets points too.`, pic: `Vector search has the right page first. The two others start with “Spare parts”. In the joined list it is at place ${placeOf("position", parts)}.`, panel: scene("price", 2) },
        { say: "A [[reranker]] is a second model. It reads the question with each of the best 20 pages, and sorts them again. It is too slow for all pages.", pic: "20 pages go into a reranker, and three come out in a new order.", pipe: { show: [...joined], focus: "join", notes: { join: { t: "by place" }, prompt: { t: "best 3 of 20" } } }, panel: scene("price", 3) },
        { say: `We tried two. One helped no group. The other found ${second.plain.after - second.plain.before} more plain questions, but lost ${second.code.worse} codes. So measure first.`, pic: `A table. The joined list has ${j.plain.hits} plain questions and ${j.code.hits} codes. The first reranker has ${first.plain.after} and ${first.code.after}, and the second one ${second.plain.after} and ${second.code.after}.`, panel: scene("price", 4) },
      ],
    },
    {
      id: "price-ask", kind: "choice",
      ask: "You add keyword search to your company’s assistant. The total score goes up. What do you look at before you ship it?",
      options: ["Each kind of question by itself", "The total, which shows that it got better", "The questions with codes, which you built it for"], ok: 0,
      miss: { 1: `Our total went up too, and ${normal.worse} plain questions still got worse.`, 2: `The codes got better for us too. But ${normal.worse} plain questions got worse, and you would not see that.` },
      hint: "What happened to our plain questions?",
      then: [`Our total went from ${m.all.hits} to ${j.all.hits} of ${j.all.n}. That number hides that no plain question got better, and ${normal.worse} got worse. So test more plain questions before you ship. The next lesson is about this.`],
      panel: { p: "board", methods: ["meaning", "position"] },
    },
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "Two searches, one joined list, and the best three go to the model.",
      beats: [
        {
          say: "Follow E-781 through the full system. Both searches run each time. The dot takes the way that finds the code.", pic: "A dot moves from the question through keyword search and the join to the answer.",
          pipe: { show: [...joined], ride: ["question", "keyword", "join", "prompt", "model", "answer"] },
          panel: { p: "walk", stops: [
            { at: "question", text: `“${data.questions[code]!.question}”` },
            { at: "keyword", text: `It finds the code in one piece. Vector search has this page at place ${placeOf("meaning", code)}.` },
            { at: "join", text: `Both places give points, and “${titleOf[rank("position", code)[0]!.page]}” comes first.` },
            { at: "prompt", text: "The best three pages go in." },
            { at: "model", text: "It reads the line for E-781." },
            { at: "answer", text: "“The bank did not answer. Try again in five minutes.”" },
          ] },
        },
      ],
    },
  ],
  links: [
    { title: "Hybrid search in Postgres", from: "Neon guides", url: "https://neon.com/guides/hybrid-search-postgres-bm25-vector-rrf", type: "Article", length: "15 min", why: "BM25, vector search and RRF in one query, with the same 60 as here. It uses two extensions of this company." },
  ],
  sources: [
    { title: "Contextual Retrieval in AI Systems", from: "Anthropic", url: "https://www.anthropic.com/research/contextual-retrieval", year: 2024, backs: "Vector search can miss an exact error code, and BM25 finds it. A reranker sorts the best 150." },
    { title: "Hybrid search overview", from: "Azure AI Search docs", url: "https://learn.microsoft.com/en-us/azure/search/hybrid-search-overview", year: 2026, backs: "Product codes, dates and names often work better with keyword search." },
    { title: "The Probabilistic Relevance Framework: BM25 and Beyond", from: "Robertson and Zaragoza", url: "https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf", year: 2009, backs: "The formula for keyword search, in which a rare word counts more." },
    { title: "Reciprocal Rank Fusion", from: "Cormack, Clarke and Büttcher", url: "https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf", year: 2009, backs: "The first paper about RRF, with the number 60." },
    { title: "Hybrid search scoring (RRF)", from: "Azure AI Search docs", url: "https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking", year: 2026, backs: "BM25 scores have no upper limit, so the two lists are joined by place." },
    { title: "Retrieve & Re-Rank", from: "Sentence Transformers docs", url: "https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html", year: 2026, backs: "A reranker reads the question and a page together. It is slow, so it gets about 100 results." },
  ],
};
