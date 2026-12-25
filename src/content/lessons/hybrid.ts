import { change, reranker } from "../../lib/measured";
import { data, keywords, placeOf, rank, recall, titleOf } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const code = 37; // E-781
const parts = 3; // How do I pay in parts?
const kw = keywords("section");
const m = { plain: recall("meaning", "plain"), code: recall("meaning", "code"), all: recall("meaning") };
const j = { plain: recall("position", "plain"), code: recall("position", "code"), all: recall("position") };
const added = recall("sum");
const codes = change("meaning", "position", "code"), normal = change("meaning", "position", "plain");
const sorted = { plain: change("position", "mxbai", "plain"), code: change("position", "mxbai", "code"), places: reranker("mxbai").places };
const best = { meaning: rank("meaning", code)[0]!.score.toFixed(2), keyword: rank("keyword", code)[0]!.score.toFixed(2) };
const two: NodeId[] = ["question", "pages", "cut", "meaning", "keyword", "prompt", "model", "answer"];
const joined: NodeId[] = ["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer"];
const ride: NodeId[] = ["question", "meaning", "keyword", "join", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: joined, focus: at, past: ride.slice(0, ride.indexOf(at)) });

export const hybrid: Lesson = {
  id: "hybrid", chapter: "search", title: "Hybrid search and reranking", line: "Find error codes and exact words too", minutes: 12, question: "hybrid",
  see: "Why vector search fails on an error code, how an older kind of search finds it, and how the two work together.",
  steps: [
    {
      id: "alike", kind: "show", title: "24 pages that look alike",
      keep: "An exact code has very little meaning, so vector search often mixes codes up.",
      beats: [
        { say: "Our search compares the meaning, and for most questions this works well.\nBut now a customer types an error code. They want to know what E-781 means.", pic: "The question “What does E-781 mean?”", panel: scene("lists", 0) },
        { say: "Deskly has a help page with the answer. It is a short list of error codes, so it is just one piece. E-781 is one of the codes.", pic: "The list with the line for E-781, which is marked.", panel: scene("lists", 1) },
        { say: "But Deskly has 24 lists like this one. Each line is a code, a problem and what to do.\nSo the meanings of all these lists are very similar.", pic: "A second list comes next to it. It has other codes, and it looks much the same.", panel: scene("lists", 2) },
        { say: "Here you see how close each page is to the question. A page stands where its best piece is.\nAll 24 lists are in one group. Vector search can’t see well which of them is the right one.", pic: "Each page is a dot on a line of scores. The 24 lists stand in one narrow group.", panel: scene("lists", 3) },
        { say: `The right list comes only at place ${placeOf("meaning", code)}. But only the first three pieces go to the model.\nSo the model never sees the answer.`, pic: `The first three lists are wrong. The right one is at place ${placeOf("meaning", code)} and is left out.`, panel: scene("lists", 4) },
      ],
    },
    {
      id: "alike-ask", kind: "choice",
      ask: "Your company searches its own documents with vector search. Which question will it find hardest?",
      options: ["“How do I ask for time off?”", "“Where is invoice INV-20418?”", "“My laptop is too slow, what can I do?”"], ok: 1,
      miss: { 0: "This has a clear meaning, so it lands close to the page about holidays.", 2: "This has a clear meaning, so it lands close to the page about computers." },
      hint: "Which question has a part that says very little by itself?",
      then: ["To the model, INV-20418 means little more than “some invoice”, and many invoices look alike. Names and part numbers can have this problem too."],
    },
    {
      id: "exact", kind: "show", title: "Look for the exact word",
      keep: "Keyword search finds exact words, and a rare word counts most. The usual formula is BM25.",
      beats: [
        { say: "In this question, one exact word matters: E-781. And we already know a search that looks for the same words.\nIt is called keyword search. So let us bring it back.", pic: "The diagram has a new box: “Keyword search” stands next to “Vector search”.", pipe: { show: two, focus: "keyword" } },
        { say: `Keyword search looks through all ${kw.size} pieces of our pages.\nOnly ${kw.piecesWith("E-781") === 1 ? "one of them has" : `${kw.piecesWith("E-781")} of them have`} the word “E-781”, so the right piece is easy to find.`, pic: `A field of ${kw.size} small pieces. One lights up.`, panel: scene("code", 0) },
        { say: `But what about a longer question, such as “What does E-781 mean for my order?”\nThe word “order” is in ${kw.piecesWith("order")} pieces. It tells us much less about the right one.`, pic: `Two fields of pieces. For “E-781” one piece lights up, and for “order” ${kw.piecesWith("order")} pieces.`, panel: scene("code", 1) },
        { say: "So the two words don’t count the same. A rare word gets many points, and a common word gets few.\nThe usual formula for this is called [[bm25|BM25]].", pic: "Two bars. The one for “E-781” is long, and the one for “order” is short.", panel: scene("code", 2) },
        { say: `Now our customer gets help. With keyword search, the right list is at place ${placeOf("keyword", code)}.\nWith vector search, it was at place ${placeOf("meaning", code)}.`, pic: `Two results. Vector search has the right list at place ${placeOf("meaning", code)}, and keyword search has it at place ${placeOf("keyword", code)}.`, panel: scene("code", 3) },
      ],
    },
    {
      id: "exact-ask", kind: "choice",
      ask: "“Is SKU-4471 in stock?” Which word gets the most points in keyword search?",
      options: ["“stock”", "“SKU-4471”", "Neither gets more"], ok: 1,
      miss: { 2: "A rare word gets more points than a common one.", 0: `“stock” is in ${kw.piecesWith("stock")} pieces. The other word is in fewer.` },
      hint: "Which word is in the fewest pieces?",
      then: [`“SKU-4471” is in only ${kw.piecesWith("SKU-4471")} pieces, so it counts most.`],
    },
    {
      id: "join", kind: "show", title: "Two lists, one prompt",
      keep: "Hybrid search runs both searches and joins the lists by place, with reciprocal rank fusion.",
      beats: [
        { say: "So do we still need vector search? Yes. Think of “My parcel never showed up”. The right page does not have these words.\nEach search finds what the other one misses.", pic: "Two questions and two searches. The parcel question works only with vector search, and E-781 only with keyword search.", panel: scene("join", 0) },
        { say: "So we run both searches for every question. This is called [[hybrid|hybrid search]].\nBut now we have two lists of pages, and we need one. That is a new box: “Join”.", pic: "The diagram. The two searches lead into the new box “Join”.", pipe: { show: joined, focus: "join" } },
        { say: `Can we just add the two scores? Look at the best score of each list for E-781.\nVector search gives ${best.meaning}, and keyword search gives ${best.keyword}.`, pic: "A short bar for the best vector score, and a long one for the best keyword score.", panel: scene("join", 1) },
        { say: "These numbers don’t fit together. A vector score is never higher than 1, but a keyword score has no fixed limit.\nSo in a sum, the keyword score can decide almost alone.", pic: "A frame shows how long each bar can be. The one for vector search ends at 1, and the one for keyword search has no end.", panel: scene("join", 2) },
        { say: "So we forget the scores, and look only at the place in each list.\nThe first place gets the most points, the second place a little less, and so on.", pic: "Two lists for E-781. Each place has its points, from high to low.", panel: scene("join", 3) },
        { say: "Then we add the points of each page. The right list has points from both searches, so now it comes first.\nThis way to join has a name: [[rrf|reciprocal rank fusion]], or RRF.", pic: "The points fly into a third list. The right page has points from both searches and is at the top.", panel: scene("join", 4) },
      ],
    },
    {
      id: "join-ask", kind: "choice",
      ask: "Page A is first in one list and missing in the other. Page B is second in both lists. Which one wins with RRF?",
      options: ["Page A", "Page B"], ok: 1,
      miss: { 0: "It gets the points for one first place, and nothing from the other list." },
      hint: "Page A gets points once. How often does page B get points?",
      then: ["Two second places are worth nearly twice as much as one first place.", `On our small test, adding the raw scores also finds ${added.hits} of ${j.all.n}. With other scores it can go wrong. RRF never looks at the scores, so this can’t happen.`],
      panel: { p: "points" },
    },
    {
      id: "price", kind: "show", title: "What it costs",
      keep: "Joining found every code. Plain questions may have got worse, and a reranker repaired some of them but lost codes.",
      beats: [
        { say: `Does it help? We asked ${j.code.n} questions with a code, and looked for the right page in the first three.\nVector search found ${m.code.hits}. Both searches together found ${j.code.hits === j.code.n ? "all of them" : j.code.hits}.`, pic: `Two bars for codes: ${m.code.hits} of ${m.code.n}, and ${j.code.hits} of ${j.code.n}.`, panel: scene("price", 0) },
        { say: `Then we asked ${j.plain.n} plain questions, such as the one about the parcel.\nHere, the result got worse. It fell from ${m.plain.hits} to ${j.plain.hits}.`, pic: `Two bars for plain questions: ${m.plain.hits} of ${m.plain.n}, and then ${j.plain.hits}.`, panel: scene("price", 1) },
        { say: "Why? Look at one of them: “How do I pay in parts?” Vector search puts the right page first.\nBut keyword search sees the word “parts”, and puts “Spare parts” first.", pic: "Two lists. Vector search starts with “Instalment plans”, and keyword search starts with “Spare parts”.", panel: scene("price", 2) },
        { say: `So “Spare parts” gets points from both lists, and it wins.\nThe right page gets points from only one, and falls to place ${placeOf("position", parts)}. The model does not see it.`, pic: `The joined list. “Spare parts” is first, and “Instalment plans” is at place ${placeOf("position", parts)}.`, panel: scene("price", 3) },
        { say: `Now we must be careful. Only ${normal.worse} plain questions got worse, and so few can be luck. We need to test more of them.\nWith the codes, ${codes.better} got better and ${codes.worse || "none"} got worse. That is hardly luck.`, pic: `Two rows of marks: ${codes.better} codes got better, and ${normal.worse} plain questions got worse.`, panel: scene("price", 4) },
        { say: "Some teams add a second model after the join, called a [[reranker]]. It reads the question together with a piece.\nThat is slow, so it gets only a short list, here the best 20 pieces, and sorts them again.", pic: "20 pieces go into a reranker, and three come out.", panel: scene("price", 5) },
        { say: `We tried one. For “How do I pay in parts?”, the right page went from place ${placeOf("position", parts)} back to place ${sorted.places[parts]}.\nOf the plain questions, ${sorted.plain.better} got better and ${sorted.plain.worse} got worse.`, pic: "Three plain questions, with the old and the new place of the right page. All three moved up.", panel: scene("price", 6) },
        { say: `But it also pushed ${sorted.code.worse} codes out of the first three.\nSo a reranker can help and hurt at the same time. Without a test, we would not see it.`, pic: "Three questions with codes. The right page was first, and now it is far down.", panel: scene("price", 7) },
      ],
    },
    {
      id: "price-ask", kind: "choice",
      ask: "You add keyword search to your company’s assistant. In total, it finds more right pages. What do you look at before you ship it?",
      options: ["Each kind of question by itself", "The total, which shows that it got better", "The questions with codes, which you built it for"], ok: 0,
      miss: { 1: `Our total went up too, and ${normal.worse} plain questions still got worse.`, 2: `The codes got better for us too. But ${normal.worse} plain questions got worse, and you would not see that.` },
      hint: "What happened to our plain questions?",
      then: [`Our total went from ${m.all.hits} to ${j.all.hits} of ${j.all.n}. That number hides that no plain question got better, and ${normal.worse} got worse. So test more plain questions before you ship. The next lesson is about this.`],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Two searches, one joined list, and the best three go to the model.",
      beats: [
        { say: "Let us follow E-781 through the whole assistant. This time, two searches look for it.", pic: "The box “Question” is marked, with the question about E-781.", pipe: stop("question"), panel: { p: "stop", lines: [`“${data.questions[code]!.question}”`] } },
        { say: "Vector search looks for the meaning. It finds many lists that look alike, and the right one is far down.", pic: "The box “Vector search” is marked.", pipe: stop("meaning"), panel: { p: "stop", title: "The right list", lines: [`Place ${placeOf("meaning", code)}`] } },
        { say: "Keyword search looks for the exact word, and finds it in one piece.", pic: "The box “Keyword search” is marked.", pipe: stop("keyword"), panel: { p: "stop", title: "The right list", lines: [`Place ${placeOf("keyword", code)}`] } },
        { say: "The join gives points for both places and adds them. The right list comes first.", pic: "The box “Join” is marked, with the page that comes first.", pipe: stop("join"), panel: { p: "stop", title: "First in the joined list", lines: [titleOf[rank("position", code)[0]!.page]!] } },
        { say: "The best three pieces go into the prompt, together with the question.", pic: "The box “Prompt” is marked. It holds three pieces and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: ["The best three pieces", `“${data.questions[code]!.question}”`] } },
        { say: "The model finds the line for E-781, and uses it for the answer.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads the line for E-781"] } },
        { say: "The customer knows what to do, although the code itself has very little meaning.", pic: "The box “Answer” is marked, with the finished answer.", pipe: stop("answer"), panel: { p: "stop", lines: ["“The bank did not answer. Try again in five minutes.”"] } },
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
