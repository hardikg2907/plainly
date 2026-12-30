import { BM25, CODE, CONSTANT, COPIES, COUNTED, ERROR, HAND, LENGTHS, ORDER, OTHER_WORDS, PIECES, REPAIRED, RRF, TYPED, WEIGHTED } from "../../lesson/scenes/hybrid-deep.data";
import { change, reranker } from "../../lib/measured";
import { data, keywords, placeOf, qIndex, rank, recall, titleOf, tokens } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const code = 37; // E-781
const parts = 3; // How do I pay in parts?
const kw = keywords("section");
const m = { plain: recall("meaning", "plain"), code: recall("meaning", "code"), all: recall("meaning") };
const j = { plain: recall("position", "plain"), code: recall("position", "code"), all: recall("position") };
const codes = change("meaning", "position", "code"), normal = change("meaning", "position", "plain");
const sorted = { plain: change("position", "mxbai", "plain"), code: change("position", "mxbai", "code"), places: reranker("mxbai").places };
const vector = recall("meaning");
const reranked = change("position", "mxbai").after;
const tenths = (ms: number) => (ms / 1000).toFixed(1);
const inBoth = rank("keyword", parts).filter((k) => rank("meaning", parts).some((m) => m.page === k.page)).length;
/** The chunk with E-781 as keyword search counts it: with its page title, and without the common words. */
const lengths = data.sets.section.chunks.map((c) => tokens(`${titleOf[c.page]} ${c.head ?? ""} ${c.text}`).length);
const listLength = lengths[data.sets.section.chunks.findIndex((c) => c.text.includes("E-781"))]!;
const average = lengths.reduce((a, b) => a + b, 0) / lengths.length;
const listPart = 0.25 + (0.75 * listLength) / average;
const listScore = (CODE.points * 2.2) / (1 + 1.2 * listPart);
const best = { meaning: rank("meaning", code)[0]!.score.toFixed(2), keyword: rank("keyword", code)[0]!.score.toFixed(2) };
const two2 = (x: number) => x.toFixed(2);
const vectorScore = Object.fromEntries(rank("meaning", qIndex("Is SKU-4471 in stock?")).map((h) => [h.page, two2(h.score)]));
const odds = (1 + (PIECES - CODE.pieces + 0.5) / (CODE.pieces + 0.5)).toFixed(1);
const four = (x: number) => x.toFixed(4);
const handPiece = two2(HAND);
const two: NodeId[] = ["question", "pages", "cut", "meaning", "keyword", "prompt", "model", "answer"];
const joined: NodeId[] = ["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer"];
const ride: NodeId[] = ["question", "meaning", "keyword", "join", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: joined, focus: at, past: ride.slice(0, ride.indexOf(at)) });

const ASKED = ["What does E-781 mean?", "What does E781 mean?", "error 781", "Is SKU-4471 in stock?", "My parcel never showed up"];
const ask = (question: string) => `print(best(bm25(words_of(${JSON.stringify(question)}), hybrid_chunks)))`;

export const lesson: Lesson = {
  id: "hybrid", chapter: "search", title: "Hybrid search and reranking", line: "Find error codes and exact words too", minutes: 32, question: "hybrid",
  see: "Why vector search mixes up codes that look alike, how keyword search finds them, and how to calculate both the score and the fused list.",
  builds: "BM25 and reciprocal rank fusion in Python, run on the real chunks of our help pages.",
  steps: [
    {
      id: "alike", kind: "show", title: "24 pages that look alike",
      keep: "An exact code has very little meaning, so vector search often mixes codes up.",
      beats: [
        { say: "Your assistant finds help pages with [[vector|vector search]], which compares meaning. For most questions, this works well.\nNow a customer types an error code: what does E-781 mean?", pic: "The question “What does E-781 mean?”", panel: scene("lists", 0) },
        { say: "Deskly has a help page with the answer. It is a short list of error codes, so it is just one [[chunk|chunk]]. E-781 is one of the codes.", pic: "The list with the line for E-781, which is marked.", panel: scene("lists", 1) },
        { say: "But Deskly has 24 lists like this one. Each line is a code, a problem and what to do.\nSo the meanings of **all these lists are very similar**.", pic: "A second list comes next to it. It has other codes, and it looks much the same.", panel: scene("lists", 2) },
        { say: "How close is each page to the question? The score is the [[cosine|cosine similarity]].\nAll 24 lists land in one narrow group, so vector search can hardly tell them apart.", pic: "Each page is a dot on a line of scores, at the score of its best chunk. The 24 lists stand in one narrow group.", panel: scene("lists", 3) },
        { say: `So which list comes first? Not the right one.\nTen other lists score a little higher, so the right list is only at **[[rank|rank]]** ${placeOf("meaning", code)}, its number in the results.`, pic: `A table of results with their scores. The right list is at rank ${placeOf("meaning", code)}.`, panel: scene("lists", 4) },
        { say: "Your app sends only the [[top-results|top 3]] chunks to the model.\nSo the model **never sees the line for E-781**, and it can’t give the answer.", pic: `The first three lists go to the model. The right one is left out.`, panel: scene("lists", 5) },
      ],
    },
    {
      id: "alike-ask", kind: "choice",
      ask: "Your company searches its own documents with vector search. Which question will it find hardest?",
      options: ["“How do I ask for 10 days off?”", "“Where is invoice INV-20418?”", "“My 5-year-old laptop is slow, what can I do?”"], ok: 1,
      miss: { 0: "This has a clear meaning, so it lands close to the page about holidays.", 2: "This has a clear meaning, so it lands close to the page about computers." },
      hint: "Which question has a part that says very little by itself?",
      then: ["To an embedding model, INV-20418 means little more than “some invoice”, and many invoices look alike. Names and part numbers can have this problem too."],
    },
    {
      id: "exact", kind: "show", title: "Look for the word itself",
      keep: "Keyword search matches words and not meaning, so it does not take SKU-4417 for SKU-4471. A rare word counts most.",
      beats: [
        { say: "In this question, **one word matters**: E-781. You know a search that looks for the same words.\nIt is [[keyword|keyword search]], and it reads the same chunks as vector search.", pic: "The diagram has a new box: “Keyword search” stands next to “Vector search”.", pipe: { show: two, focus: "keyword" } },
        { say: `Keyword search does not read all ${kw.size} chunks for each query. Before any query, it lists for each word the chunks that have it.\nThis is an **[[inverted-index|inverted index]]**. The list for “E-781” has one chunk.`, pic: "A table of words. Each word has the numbers of the chunks that have it. The list for “e-781” has one.", panel: scene("code", 0) },
        { say: `But what about a longer question, such as “What does E-781 mean for my order?”\nThe word “order” is in ${kw.piecesWith("order")} chunks. It **tells us much less** about the right one.`, pic: `Two fields of chunks. For “E-781” one chunk lights up, and for “order” ${kw.piecesWith("order")} chunks.`, panel: scene("code", 1) },
        { say: "So the two words don’t count the same. A rare word gets many points, and a common word gets few.\nThe usual formula for this is called **[[bm25|BM25]]**.", pic: "Two bars. The one for “E-781” is long, and the one for “order” is short.", panel: scene("code", 2) },
        { say: `Now your customer gets help. With keyword search, **the right list is at rank ${placeOf("keyword", code)}**.\nWith vector search, it was at rank ${placeOf("meaning", code)}.`, pic: `Two results. Vector search has the right list at rank ${placeOf("meaning", code)}, and keyword search has it at rank ${placeOf("keyword", code)}.`, panel: scene("code", 3) },
        { say: `What about codes that look alike? Deskly sells lamps with the codes SKU-4417, SKU-4471 and SKU-4741.\nFor “Is SKU-4471 in stock?”, vector search scores them ${vectorScore["sku-4417"]}, ${vectorScore["sku-4471"]} and ${vectorScore["sku-4741"]}.`, pic: "The three lamp pages with their scores in vector search. The right one is first, but the others are close.", panel: scene("code", 4) },
        { say: "Here vector search got it right, but not by much. For keyword search, **these are three different words**.\nOnly one page has “SKU-4471”, so the other two get nothing for it.", pic: "A new column says which page has the word “SKU-4471”. Only one does.", panel: scene("code", 5) },
      ],
    },
    {
      id: "exact-ask", kind: "choice",
      ask: "Each of your 50 pump manuals says “clean after 500 hours”. In the query “clean XR-200 after 500 hours”, which word counts most?",
      options: ["“500”", "“XR-200”", "“hours”"], ok: 1,
      miss: { 0: "All 50 manuals say this number, so it can’t tell them apart.", 2: "All 50 manuals have this word too." },
      hint: "Which word is in the fewest chunks?",
      then: ["Only one of the 50 manuals is about the XR-200. A word that is in few chunks counts most."],
    },
    {
      id: "join", kind: "show", title: "Two lists, one prompt",
      keep: "Hybrid search runs both searches and fuses the two lists by rank, with reciprocal rank fusion.",
      beats: [
        { say: "So can you drop vector search? No. Think of “My parcel never showed up”. The right page does not have these words.\nEach search finds **what the other one misses**.", pic: "Two questions and two searches. The parcel question works only with vector search, and E-781 only with keyword search.", panel: scene("join", 0) },
        { say: "So you run both searches for every [[query|query]]. This is called **[[hybrid|hybrid search]]**.\nBut now you have two lists and need one. To make one from two is called fusion.", pic: "The diagram. The two searches lead into the new box “Fusion”.", pipe: { show: joined, focus: "join" } },
        { say: `Can you just add the two scores? Look at the best score of each list for E-781.\nVector search gives ${best.meaning}, and keyword search gives ${best.keyword}.`, pic: "A short bar for the best vector score, and a long one for the best keyword score.", panel: scene("join", 1) },
        { say: "These numbers don’t fit together. A cosine similarity is never higher than 1, but **a BM25 score has no fixed limit**.\nSo in a sum, the BM25 score can decide almost alone.", pic: "A frame shows how long each bar can be. The one for vector search ends at 1, and the one for keyword search has no end.", panel: scene("join", 2) },
        { say: "So you forget the scores, and look **only at the rank** in each list.\nRank 1 gets the highest new score, rank 2 a little less, and so on.", pic: "Two lists for E-781. Each rank has its score, from high to low.", panel: scene("join", 3) },
        { say: "Then you add the new scores of each page. The right list has a score from both searches, so now it has rank 1.\nThis way of fusion has a name: **[[rrf|reciprocal rank fusion]]**, or RRF.", pic: "The scores fly into a third list. The right page has a score from both searches and is at the top.", panel: scene("join", 4) },
      ],
    },
    {
      id: "join-ask", kind: "choice",
      ask: "Page A has rank 1 in one list and is missing in the other. Page B has rank 2 in both lists. Which one wins with RRF?",
      options: ["Page A", "Page B"], ok: 1,
      miss: { 0: "It gets a score from one list only." },
      hint: "Page A gets a score once. How often does page B get one?",
      then: ["Rank 2 twice is worth nearly double one rank 1.", "RRF skips the scores, so their size can’t matter. But a weak list still counts in full."],
      panel: { p: "points" },
    },
    {
      id: "price", kind: "show", title: "What it costs",
      keep: "Fusion found every code, but plain questions may have got worse. Count each kind of question by itself.",
      beats: [
        { say: `Does this help your assistant? We asked ${j.code.n} questions with a code, and looked for the right page in the top 3.\nVector search found ${m.code.hits}. Hybrid search found ${j.code.hits === j.code.n ? "all of them" : j.code.hits}.`, pic: `Two bars for codes: ${m.code.hits} of ${m.code.n}, and ${j.code.hits} of ${j.code.n}.`, panel: scene("price", 0) },
        { say: `Then we asked our ${j.plain.n} plain questions: the ones in everyday words, such as the one about the parcel.\nHere, **the result got worse**. It fell from ${m.plain.hits} to ${j.plain.hits}.`, pic: `Two bars for plain questions: ${m.plain.hits} of ${m.plain.n}, and then ${j.plain.hits}.`, panel: scene("price", 1) },
        { say: "Why? Look at one of them: “How do I pay in parts?” Vector search puts the right page at rank 1.\nBut keyword search sees the word “parts”, and puts “Spare parts” there.", pic: "Two lists. Vector search starts with “Instalment plans”, and keyword search starts with “Spare parts”.", panel: scene("price", 2) },
        { say: `${inBoth} pages are in both lists, so each of them gets two scores. The right page has only one.\nTwo small scores add up to **more than one big one**, so the right page falls to rank ${placeOf("position", parts)}.`, pic: `The fused list with its scores. ${inBoth} pages have two scores, and “Instalment plans” with one score is at rank ${placeOf("position", parts)}.`, panel: scene("price", 3) },
        { say: `Now we must be careful. Only ${normal.worse} plain questions got worse, and so few can be luck. We need to test more of them.\nWith the codes, ${codes.better} got better and ${codes.worse || "none"} got worse. **That is hardly luck.**`, pic: `Two rows of marks: ${codes.better} codes got better, and ${normal.worse} plain questions got worse.`, panel: scene("price", 4) },
      ],
    },
    {
      id: "price-ask", kind: "choice",
      ask: "You try a new chunk size. In your test, the total rises from 70 to 78 of 100. What do you check before you ship it?",
      options: ["Which questions were right before and are wrong now", "Nothing, because 8 more right pages is too many for luck", "Only the kind of question that you changed the size for"], ok: 0,
      miss: { 1: "The 8 is a sum of better and worse. Some questions can still be worse now.", 2: "The other kinds of question use the same chunks, so they can get worse." },
      hint: "What happened to our plain questions, when our total went up?",
      then: [`Our total rose from ${m.all.hits} to ${j.all.hits} of ${j.all.n}, and ${normal.worse} plain questions got worse.`, `We then asked the plain questions again, in other words. There, hybrid search found only ${OTHER_WORDS.meaning - OTHER_WORDS.joined} fewer than vector search.`],
    },
    {
      id: "rerank", kind: "show", title: "Sort the list again",
      keep: "A reranker reads the query and one chunk together. It adds latency, and it can help and hurt, so test it.",
      beats: [
        { say: "Can you get those plain questions back? Fusion only looks at ranks, so it reads no text.\nA **[[reranker]]** reads the best 20 chunks of the fused list, and sorts them again.", pic: "20 chunks go into a reranker, and three come out for the model.", panel: scene("rerank", 0) },
        { say: "Why can’t your embedding model do this? It reads each text alone, so it never sees query and chunk together.\nSuch a model is called a **[[bi-encoder|bi-encoder]]**.", pic: "The query and the chunk go into the embedding model one by one. Each one gets its own vector.", panel: scene("rerank", 1) },
        { say: "A reranker is often a **[[cross-encoder|cross-encoder]]**: it reads the query and one chunk together.\nSo it can see how their words fit, and it gives the pair one score.", pic: "The query and one chunk go into the reranker together. One score comes out.", panel: scene("rerank", 2) },
        { say: `But then nothing is ready before the query comes, and the user waits. This wait is called **[[latency]]**.\nFor 20 chunks, our two small rerankers took about ${tenths(reranker("minilm").ms)} and ${tenths(reranker("mxbai").ms)} seconds.`, pic: "Two bars with the time of each reranker for 20 chunks.", panel: scene("rerank", 3) },
        { say: `We tried the slower one. For “How do I pay in parts?”, the right page went from rank ${placeOf("position", parts)} back to rank ${sorted.places[parts]}.\nOf the plain questions, ${sorted.plain.better} got better and ${sorted.plain.worse} got worse.`, pic: "Plain questions with the old and the new rank of the right page. Three moved up, and one moved down.", panel: scene("rerank", 4) },
        { say: `But it also pushed ${sorted.code.worse} codes out of the top 3.\nIt gives only a score, so **you can’t see why**.`, pic: "Three questions with codes. The right page was at rank 1, and now it is far down.", panel: scene("rerank", 5) },
        { say: `In total, it found ${reranked} of ${j.all.n}, hybrid search ${j.all.hits}, and vector search alone ${vector.hits}. So **do not ship this one**.\nIt was a small model, so test each reranker on your own questions.`, pic: `Three bars: vector search ${vector.hits}, hybrid search ${j.all.hits}, and with the reranker ${reranked} of ${j.all.n}.`, panel: scene("rerank", 6) },
      ],
    },
    {
      id: "rerank-ask", kind: "choice",
      ask: "For one question, the right chunk is at rank 35 of the fused list. Your reranker gets the best 20. What happens to this chunk?",
      options: ["It moves up to the top, because the reranker reads with care", "It stays out, because the reranker never reads it", "The reranker finds it among all the other chunks"], ok: 1,
      miss: { 0: "It reads with care, but only the chunks that it gets.", 2: "A reranker does not search. It only sorts the list that you give it." },
      hint: "Which chunks does the reranker read?",
      then: ["A reranker can only sort what the searches put in its list. When right chunks often stand lower, give it more of them, and measure the wait."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Two searches, one fused list, and the top 3 go to the model.",
      beats: [
        { say: "Let us follow E-781 through the whole assistant. This time, two searches look for it.", pic: "The box “Question” is marked, with the question about E-781.", pipe: stop("question"), panel: { p: "stop", lines: [`“${data.questions[code]!.question}”`] } },
        { say: "Vector search looks for the meaning. It finds many lists that look alike, and the right one is far down.", pic: "The box “Vector search” is marked.", pipe: stop("meaning"), panel: { p: "stop", title: "The right list", lines: [`Rank ${placeOf("meaning", code)}`] } },
        { say: "Keyword search looks for the word “E-781”, and finds it in one chunk.", pic: "The box “Keyword search” is marked.", pipe: stop("keyword"), panel: { p: "stop", title: "The right list", lines: [`Rank ${placeOf("keyword", code)}`] } },
        { say: "Fusion gives a score for each rank and adds them. The right list gets rank 1.", pic: "The box “Fusion” is marked, with the page at rank 1.", pipe: stop("join"), panel: { p: "stop", title: "Rank 1 in the fused list", lines: [titleOf[rank("position", code)[0]!.page]!] } },
        { say: "The top 3 chunks go into the prompt, together with the question.", pic: "The box “Prompt” is marked. It holds three chunks and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: ["The top 3 chunks", `“${data.questions[code]!.question}”`] } },
        { say: "The model finds the line for E-781, and uses it for the answer.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads the line for E-781"] } },
        { say: "The customer knows what to do, although the code itself has very little meaning.", pic: "The box “Answer” is marked, with the finished answer.", pipe: stop("answer"), panel: { p: "stop", lines: ["“The bank did not answer. Try again in five minutes.”"] } },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You know why codes are hard to find, how hybrid search works, and what a reranker does.\nNext, you calculate BM25 and RRF by hand, and build them in Python.",
    },
    {
      id: "count", kind: "show", title: "Why not just count the words?",
      keep: "Counting words fails on common words, repeated words and long chunks. BM25 repairs all three.",
      beats: [
        { say: "How does keyword search score a chunk? The simple way is to count.\nHow often do the words of the [[query|query]] stand in the chunk? **The highest count wins.**", pic: "A query and a chunk. Each word of the query that stands in the chunk is counted.", panel: scene("counted", 0) },
        { say: "The chunk says “means”, and you asked “mean”. A search cuts such endings first, which is called **[[stemming|stemming]]**.\nIt also skips common words, such as “what”. A code such as E-781 stays as it is.", pic: "The question and the chunk as words. “what” and “does” are skipped, “means” becomes “mean”, and “e-781” stays.", panel: scene("counted", 1) },
        { say: "But take “What does E-781 mean for my order?” Here, “order” counts as much as “E-781”.\nAnd a chunk that says “order” ten times gets ten points for it.", pic: "Two chunks. One has the code once and gets 1 point. The other has “order” ten times and gets 10 points.", panel: scene("counted", 2) },
        { say: "A long chunk has one more advantage. It has more words, so **it collects more points**.\nThis says little about whether it answers the question.", pic: "A short chunk and a long chunk. The long one has more marked words.", panel: scene("counted", 3) },
        { say: `BM25 repairs these three problems in three steps.\nOf ${COUNTED.n} questions, counting got ${COUNTED.hits} right, and BM25 ${BM25.hits}.`, pic: `Two bars: counting words ${COUNTED.hits} of ${COUNTED.n}, BM25 ${BM25.hits} of ${BM25.n}.`, panel: scene("counted", 4) },
      ],
    },
    {
      id: "rare", kind: "show", title: "Rare words, and repeated words",
      keep: "A word in few chunks has a high IDF. A higher term frequency counts more, but each step adds less.",
      beats: [
        { say: `Step one: **a rare word counts more.** We have ${PIECES} chunks.\n“E-781” is in ${CODE.pieces} of them, “order” in ${ORDER.pieces}, and “error” in ${ERROR.pieces}.`, pic: `Three rows of ${PIECES} small squares, one for each chunk. In each row, the squares with that word are filled.`, panel: scene("weigh", 0) },
        { say: `For “E-781”, divide the chunks without it by the chunks with it, each plus 0.5: ${PIECES - CODE.pieces}.5 ÷ ${CODE.pieces}.5.\nThe added half is there so that we never divide by 0. Then add 1: about ${odds}.`, pic: `The sum (${PIECES - CODE.pieces}.5 ÷ ${CODE.pieces}.5) + 1.`, panel: scene("weigh", 1) },
        { say: `Then take the **[[logarithm|logarithm]]** of this number.\nA logarithm grows much more slowly than its number: ${odds} becomes ${two2(CODE.points)}. Because of the added 1, it is never below 0, also for a word in most chunks.`, pic: `One bar: ln(${odds}) = ${two2(CODE.points)}.`, panel: scene("weigh", 2) },
        { say: `This result is the **[[idf|inverse document frequency]]**, or IDF, with each chunk as one document.\n“E-781” has ${two2(CODE.points)}, “order” ${two2(ORDER.points)}, and “error” only ${two2(ERROR.points)}.`, pic: `Three bars of IDF: ${two2(CODE.points)}, ${two2(ORDER.points)} and ${two2(ERROR.points)}.`, panel: scene("weigh", 3) },
        { say: "Step two: a word can stand in one chunk more than once. How often it does is its **[[tf|term frequency]]**, or TF.\nSay a chunk has “error” twice: its TF is 2.", pic: "A chunk with the word “error” marked twice.", panel: scene("weigh", 4) },
        { say: "A second time should count, but **less than the first**. So BM25 multiplies the IDF by TF × 2.2 ÷ (TF + 1.2).\nThe 2.2 makes a TF of 1 count exactly 1.", pic: "The sum for a TF of 1: 1 × 2.2 ÷ (1 + 1.2) = 1.", panel: scene("weigh", 5) },
        { say: `For a TF of 2, that is:\n2 × 2.2 ÷ (2 + 1.2) = ${COPIES[1]!.factor.toFixed(3)}\nThe second time added only ${(COPIES[1]!.factor - 1).toFixed(3)}, and not another 1.`, pic: `Two bars: 1 for a TF of 1, and ${COPIES[1]!.factor.toFixed(3)} for a TF of 2.`, panel: scene("weigh", 6) },
      ],
    },
    {
      id: "rare-ask", kind: "number",
      ask: "A word has a term frequency of 3 in a chunk. What is 3 × 2.2 ÷ (3 + 1.2)?",
      value: Number(two2(COPIES[2]!.factor)), tolerance: 0.006,
      hint: "First, 3 × 2.2 = 6.6. Then add 3 + 1.2, and divide.",
      then: [`6.6 ÷ 4.2 = ${two2(COPIES[2]!.factor)}. The third time added only ${(COPIES[2]!.factor - COPIES[1]!.factor).toFixed(2)}. A TF of 10 gives ${two2(COPIES[3]!.factor)}, and no TF reaches 2.2.`],
    },
    {
      id: "long", kind: "show", title: "A long chunk gets less",
      keep: "BM25 adds, for each word of the query, its IDF times a factor for its term frequency and the length of the chunk.",
      beats: [
        { say: "Step three: the length. BM25 multiplies the 1.2 by a length part, L, so **a larger L gives a smaller result**.\nL = 0.25 + 0.75 × length ÷ average length. For an average chunk, L is 1.", pic: "The calculation with 1.2 × L in it, and under it the line for L.", panel: scene("weigh", 7) },
        { say: "Where do these numbers come from? 1.2 is called k1, and 0.75 is called b: both are usual settings.\nThe 2.2 is k1 + 1, and the 0.25 is 1 − b. Change them only with a test.", pic: "The settings k1 = 1.2 and b = 0.75, and where 2.2 and 0.25 come from.", panel: scene("weigh", 8) },
        { say: `A chunk twice as long as the average has L = ${LENGTHS[2]!.long}.\nSo there, a TF of 1 does not count 1, but less:\n2.2 ÷ (1 + 1.2 × ${LENGTHS[2]!.long}) = ${two2(LENGTHS[2]!.factor)}`, pic: `Two bars for a TF of 1: 1 in an average chunk, ${two2(LENGTHS[2]!.factor)} in a chunk twice as long.`, panel: scene("weigh", 9) },
        { say: `A chunk half as long as the average has L = ${LENGTHS[0]!.long}.\nThere, a TF of 1 counts ${two2(LENGTHS[0]!.factor)}. In a short chunk, one word says more about the chunk.`, pic: `Three bars for a TF of 1: ${two2(LENGTHS[0]!.factor)}, 1 and ${two2(LENGTHS[2]!.factor)}.`, panel: scene("weigh", 10) },
        { say: "Now put the three steps together. For each word of the query, multiply its IDF by the factor.\nThen add the results of all words. This sum is the BM25 score of the chunk.", pic: "Each word of the query has a line: IDF × factor. The lines are added to one score.", panel: scene("weigh", 11) },
        { say: `Now take E-781 in its real list of error codes. The list has ${listLength} words that count, and the average chunk has ${average.toFixed(1)}, so L is ${two2(listPart)}.\nSo E-781 does not score ${two2(CODE.points)}, but:\n${two2(CODE.points)} × 2.2 ÷ (1 + 1.2 × ${two2(listPart)}) = ${two2(listScore)}`, pic: `The length of the list, then L = ${two2(listPart)}, and the score ${two2(listScore)}.`, panel: scene("weigh", 12) },
      ],
    },
    {
      id: "long-ask", kind: "number",
      ask: `A chunk of average length has “E-781” once and “error” twice. “E-781” has an IDF of ${two2(CODE.points)}, “error” ${two2(ERROR.points)}. A TF of 1 counts 1, a TF of 2 counts ${COPIES[1]!.factor.toFixed(3)}. What is its BM25 score for “E-781 error”?`,
      value: Number(handPiece), tolerance: 0.02,
      hint: "Multiply the IDF of each word by its own factor, and then add.",
      then: [`${two2(CODE.points)} × 1 + ${two2(ERROR.points)} × ${COPIES[1]!.factor.toFixed(3)} = about ${handPiece}. You calculated a BM25 score.`, "As one formula, for each word: IDF × TF × 2.2 ÷ (TF + 1.2 × L). Then add the words."],
    },
    {
      id: "places", kind: "show", title: "Fuse two lists by hand",
      keep: "RRF gives 1 ÷ (60 + rank) from each list and adds these scores. The 60 sets how much “in both lists” is worth.",
      beats: [
        { say: "Now do the fusion by hand. Say vector search lists pages A, B and C, in this order. Keyword search lists D, B and C.\nEach list gives a page a score of 1 ÷ (60 + rank).", pic: "Two lists side by side. The first is A, B, C. The second is D, B, C.", panel: scene("byhand", 0) },
        { say: `A has rank 1 in one list, so it gets 1 ÷ 61 = ${four(RRF.first)}.\nB has rank 2 in both lists, so it gets 2 × 1 ÷ 62 = ${four(RRF.second)}, **almost twice as much**.`, pic: `A has ${four(RRF.first)}. B has ${four(RRF.second)}.`, panel: scene("byhand", 1) },
        { say: "So the formula is short. For each page, add one part for each list that has the page.\nscore = 1 ÷ (60 + rank) + 1 ÷ (60 + rank)", pic: "The formula, with 62 under both ranks for page B.", panel: scene("byhand", 2) },
        { say: "The 60, often called k, decides how much “in both lists” is worth. With k = 0, one rank 1 gets 1.\nTwo times rank 2 gets 0.5 + 0.5, also 1. A tie.", pic: "With 0: A gets 1, and B gets 0.5 + 0.5 = 1.", panel: scene("byhand", 3) },
        { say: `Is 60 the best? Its first paper found it good, and not critical. On our ${CONSTANT.n} questions, k = 0 found ${CONSTANT.zero} and k = 60 found ${CONSTANT.sixty}.\nAll ${CONSTANT.zero - CONSTANT.sixty} are plain questions. That is **too few to decide**, so test more questions.`, pic: `Two bars: ${CONSTANT.zero} of ${CONSTANT.n} with 0, and ${CONSTANT.sixty} of ${CONSTANT.n} with 60.`, panel: scene("byhand", 4) },
      ],
    },
    {
      id: "places-ask", kind: "number",
      ask: "Page C has rank 3 in both lists. What is its RRF score with 60? Give four decimal places.",
      value: Number(four(RRF.third)), tolerance: 0.0003,
      hint: "Each list gives 1 ÷ 63. There are two lists.",
      then: [`2 ÷ 63 = ${four(RRF.third)}. So C beats A, which has rank 1 in one list, with ${four(RRF.first)}. The order is B, C, then A and D with the same score.`],
    },
    {
      id: "forms", kind: "show", title: "The customer types it differently",
      keep: "Customers do not type codes the way the page writes them.",
      beats: [
        { say: "Each code in our test was typed exactly as on the page, “E-781”.\nBut customers are not so careful. Some of them type “E781”, without the hyphen.", pic: "The page says “E-781”. The customer types “E781”.", panel: scene("typed", 0) },
        { say: `So we asked the ${TYPED.joined.n} code questions again, with each code typed without its hyphen.\nThe pages did not change.`, pic: "The same questions, with and without the hyphen.", panel: scene("typed", 1) },
      ],
    },
    {
      id: "forms-ask", kind: "choice", guess: true,
      ask: "In how many of these questions does keyword search find the right page in the top 3?",
      options: [`In about 20 of ${TYPED.joined.n}`, `In about 12 of ${TYPED.joined.n}`, "In none"], ok: 2, miss: {},
      hint: "Think about what counts as the same word.",
      then: [`In ${TYPED.joined.keyword} of ${TYPED.joined.n}. With the hyphen, it found all ${TYPED.written.keyword}.`],
    },
    {
      id: "typed", kind: "show", title: "A code must match",
      keep: "Keyword search needs the same words. Look how your search cuts a code, and write codes in one way.",
      beats: [
        { say: "Why? A search program first cuts text into words, and a language model cuts it into tokens.\nBoth are called **[[tokenization]]**. On the page, “E-781” stays one word.", pic: "The page gives the word “e-781”.", panel: scene("typed", 2) },
        { say: "But “E781” becomes two words, “e” and “781”, and no page has them.\nOther programs cut in another way, so look what yours does.", pic: "The page gives the word “e-781”. The question gives the words “e” and “781”. No line joins them.", panel: scene("typed", 3) },
        { say: `Vector search **does not need the same letters**. It finds ${TYPED.joined.meaning} of ${TYPED.joined.n}, and hybrid search finds ${TYPED.joined.joined}.\nThis is still far from all ${TYPED.joined.n}.`, pic: `Three bars for “E781”: keyword ${TYPED.joined.keyword}, vector ${TYPED.joined.meaning}, hybrid ${TYPED.joined.joined}.`, panel: scene("typed", 4) },
        { say: `It can even get worse. Some customers type “error 781”. The word “error” is in ${ERROR.pieces} chunks.\nSo keyword search gives a full list, and most of it is wrong.`, pic: `The keyword list for “error 781”. It is long, and the right page is not at the top.`, panel: scene("typed", 5) },
        { say: `RRF gives this weak list the same weight as the good one. Hybrid search finds ${TYPED.word.joined} of ${TYPED.word.n}.\nVector search alone found ${TYPED.word.meaning}. **Fusion made it worse.**`, pic: `Three bars for “error 781”: keyword ${TYPED.word.keyword}, vector ${TYPED.word.meaning}, hybrid ${TYPED.word.joined}.`, panel: scene("typed", 6) },
        { say: "Fusion can trust one list less. Give it a smaller weight, and multiply its scores by it.\nSay the keyword list gets 0.5. Elasticsearch has this setting, so test a weight on your questions.", pic: "The score of each list, with a weight of 1 for vector search and 0.5 for keyword search.", panel: scene("typed", 7) },
        { say: `A smaller weight **does not always help**. On our ${WEIGHTED.n} plain questions, 0.5 changed nothing: ${WEIGHTED.half} right pages in the top 3, as before. Vector search alone finds ${WEIGHTED.vector}.\nA page in both lists still beats rank 1 in one list.`, pic: `Three bars for plain questions: vector search ${WEIGHTED.vector} of ${WEIGHTED.n}, hybrid search ${WEIGHTED.same}, and ${WEIGHTED.half} with the weight 0.5.`, panel: scene("typed", 11) },
        { say: "Another repair: cut every code into its letters and its number, in the pages and in the questions.\nThen “E-781”, “E781” and “error 781” all share the word “781”.", pic: "“E-781”, “E781” and “error 781” are cut, and each one has the word “781”.", panel: scene("typed", 8) },
        { say: `With this cut, keyword search finds ${REPAIRED.keyword} of ${TYPED.written.n} in all ${REPAIRED.ways} ways of typing we tried. Hybrid search finds ${REPAIRED.least} to ${REPAIRED.most}.\nFor codes typed as on the page, hybrid search fell from ${TYPED.written.joined} to ${TYPED.written.splitJoined}.`, pic: `A table: the ${REPAIRED.ways} ways of typing, each with the result after the repair.`, panel: scene("typed", 9) },
        { say: "But the repair was built for exactly these questions, so **test it on new ones**.\nA bare number could also match a price. When a code has a clear pattern, your program can also look it up directly.", pic: "The word “781” matches a code and also a price.", panel: scene("typed", 10) },
      ],
    },
    {
      id: "typed-ask", kind: "choice",
      ask: "The catalogue says “PN-30812”. Staff type “PN 30 812”, and keyword search finds nothing. What do you change?",
      options: ["Show more keyword results", "Write part numbers in one form on both sides", "Nothing, because hybrid search will find it"], ok: 1,
      miss: { 0: "A document without any of these words gets a BM25 score of 0, so a longer list still does not have it.", 2: `With our codes typed in another way, hybrid search found only ${TYPED.joined.joined} of ${TYPED.joined.n}.` },
      hint: "Which two texts must have the same word?",
      then: ["Turn “PN 30 812” into “PN-30812” before the search. Then both sides have the same word. Test it on real questions."],
    },
    {
      id: "build", kind: "build", title: "Build both searches",
      keep: "You wrote BM25 and reciprocal rank fusion.",
      task: [
        "Now you write the two calculations of this lesson: `bm25(query, chunks)` and `rrf(lists)`.",
        `A text is already cut into words here. \`chunks\` has a list of words for each name. \`hybrid_chunks\` holds our ${PIECES} real chunks in this form.`,
      ],
      data: ["hybrid_chunks"],
      given: "# 58 chunks of 5 words. One has the code, and 25 have the word \"error\".\nhand = {\"list\": [\"e-781\", \"error\", \"error\", \"x\", \"x\"]}\nfor n in range(24):\n    hand[f\"other {n}\"] = [\"error\", \"x\", \"x\", \"x\", \"x\"]\nfor n in range(33):\n    hand[f\"plain {n}\"] = [\"x\", \"x\", \"x\", \"x\", \"x\"]\n\ndef best(scores):\n    found = [name for name in scores if scores[name] > 0]\n    return sorted(found, key=lambda name: -scores[name])[:3]\n\nimport re\nSMALL = set(\"a an and are at be by can do does for from get has have how i in is it its me my not of on or that the to up was what when where which will with you your we our\".split())\n\n# Cuts a text into words, as our search does: in small letters, without stop words such as \"the\", and without endings such as \"ing\" (stemming).\ndef words_of(text):\n    found = re.findall(r\"[a-z]+-[a-z]?[0-9]+|[a-z]+|[0-9]+\", text.lower())\n    return [re.sub(r\"(ing|ed|es|s)$\", \"\", word) if len(word) > 4 else word for word in found if word not in SMALL]\n",
      parts: [
        {
          title: "The IDF of a rare word",
          say: "`total` is the number of all chunks, and `with_word` is the number with the word. The IDF uses the chunks without the word, divided by the chunks with it. How many chunks are without it?",
          code: "from math import log\n\ndef idf(total, with_word):\n    without = ___\n    return log(1 + (without + 0.5) / (with_word + 0.5))\n",
          fill: ["total - with_word"],
          python: [
            { code: "from math import log", means: "This gets the function for the logarithm. It comes with Python." },
            { code: "def idf(total, with_word):", means: "This starts a function with the name `idf`. It takes two numbers." },
            { code: "return …", means: "This gives the result back." },
          ],
          tests: [
            { why: "The IDF of the code, from the lesson", call: "idf(58, 1)", want: "3.672", near: 0.001 },
            { why: "The common word “error”", call: "idf(58, 25)", want: "0.839", near: 0.001 },
          ],
          hint: `You calculated ${PIECES - CODE.pieces}.5 ÷ ${CODE.pieces}.5 with ${PIECES} chunks and ${CODE.pieces} with the word.`,
        },
        {
          title: "Term frequency and length",
          say: "`count` is the term frequency of the word in one chunk. The code first makes `length_part`, the number L from the length. Then comes the factor: TF × 2.2, divided by a number. By what do we divide?",
          code: "def tf_part(count, length, average):\n    length_part = 0.25 + 0.75 * length / average\n    return count * 2.2 / (___)\n",
          fill: ["count + 1.2 * length_part"], was: { b: "length_part" },
          tests: [
            { why: "A TF of 2 in an average chunk", call: "tf_part(2, 5, 5)", want: "1.375", near: 0.001 },
            { why: "The TF of 3 that you calculated", call: "tf_part(3, 5, 5)", want: "1.571", near: 0.001 },
            { why: "A TF of 1 in a chunk twice as long", call: "tf_part(1, 10, 5)", want: "0.71", near: 0.001 },
          ],
          hint: "You saw a TF of 2: 2 × 2.2 ÷ (2 + 1.2). L makes the 1.2 larger or smaller.",
        },
        {
          title: "The BM25 score of each chunk",
          say: "`chunks` has the words of each chunk, and the tests use `hand`, 58 short chunks. `word_idf` is the IDF of the word, and `part` is the factor for its TF. What do we add to the score?",
          code: "def bm25(query, chunks):\n    average = sum(len(words) for words in chunks.values()) / len(chunks)\n    scores = {name: 0 for name in chunks}\n    for word in set(query):\n        with_word = sum(word in words for words in chunks.values())\n        word_idf = idf(len(chunks), with_word)\n        for name, words in chunks.items():\n            count = words.count(word)\n            if count:\n                part = tf_part(count, len(words), average)\n                scores[name] += ___\n    return scores\n",
          fill: ["word_idf * part"], was: { points: "word_idf", times: "part" },
          python: [
            { code: "average = sum(len(words) …) / len(chunks)", means: "The average length of a chunk. `len` counts the items in a list." },
            { code: "scores = {name: 0 for name in chunks}", means: "A table from each name to the score 0." },
            { code: "for word in set(query):", means: "Once for each word of the query. `set` drops repeats." },
            { code: "with_word = sum(word in words …)", means: "The number of chunks with the word." },
            { code: "for name, words in chunks.items():", means: "Each chunk in turn, with its name and its words." },
            { code: "count = words.count(word)", means: "The term frequency in this chunk. `+=` adds to its score." },
          ],
          tests: [
            { why: "The chunk that you calculated", call: "bm25([\"e-781\", \"error\"], hand)[\"list\"]", want: "4.826", near: 0.001 },
            { why: "A chunk without the code gets nothing for it", call: "bm25([\"e-781\"], hand)[\"other 0\"]", want: "0" },
            { why: "With the same TF, a short chunk beats a long one", call: "bm25([\"lamp\"], {\"short\": [\"lamp\"], \"long\": [\"lamp\", \"x\", \"x\", \"x\"]})[\"short\"] > bm25([\"lamp\"], {\"short\": [\"lamp\"], \"long\": [\"lamp\", \"x\", \"x\", \"x\"]})[\"long\"]", want: "True" },
          ],
          hint: "By hand, you multiplied the IDF of each word by its factor.",
        },
        {
          title: "Fuse the lists",
          say: "`lists` holds several lists of names, the best first. Each list gives a name a score, and the scores are added. What score does one rank give?",
          code: "def rrf(lists, k=60):\n    scores = {}\n    for ranked in lists:\n        for rank, name in enumerate(ranked, start=1):\n            scores[name] = scores.get(name, 0) + ___\n    return sorted(scores, key=lambda name: (-scores[name], name))\n",
          fill: ["1 / (k + rank)"], was: { place: "rank" },
          python: [
            { code: "def rrf(lists, k=60):", means: "`k` is 60 when you give no other number." },
            { code: "scores = {}", means: "An empty table from names to numbers." },
            { code: "for rank, name in enumerate(ranked, start=1):", means: "This goes through one list. `rank` is 1, then 2, and so on. `name` is the page at that rank." },
            { code: "scores.get(name, 0)", means: "The score of this name so far, or 0 when it has none yet." },
            { code: "sorted(scores, key=lambda name: (-scores[name], name))", means: "This gives all names, the highest score first. Equal scores stand in the order of the alphabet." },
          ],
          tests: [
            { why: "The two lists from the lesson", call: "rrf([[\"A\", \"B\", \"C\"], [\"D\", \"B\", \"C\"]])", want: "['B', 'C', 'A', 'D']" },
            { why: "A page from one list only stays in the result", call: "rrf([[\"z\"], []])", want: "['z']" },
          ],
          hint: "By hand, page B got 1 ÷ 62 from each list: 60 and its rank.",
        },
      ],
      play: ask(ASKED[0]!),
      tries: {
        say: "Press a question to ask it. You can also type your own in the last line: keyword search needs no model, so all words work. The list is empty when no chunk has one of them.",
        lines: ASKED.map((q) => ({ name: q, code: ask(q) })),
      },
      starter: "from math import log\n\ndef bm25(query, chunks):\n    # one score for each name in chunks\n    pass\n\ndef rrf(lists, k=60):\n    # all names, the best first\n    pass\n",
      tests: [
        { why: "The chunk that you calculated", call: "bm25([\"e-781\", \"error\"], hand)[\"list\"]", want: "4.826", near: 0.001 },
        { why: "A word counts once, even when the query repeats it", call: "bm25([\"e-781\", \"e-781\"], hand)[\"list\"]", want: "3.672", near: 0.001 },
        { why: "A chunk without the word gets nothing", call: "bm25([\"e-781\"], hand)[\"other 0\"]", want: "0" },
        { why: "With the same TF, a short chunk beats a long one", call: "bm25([\"lamp\"], {\"short\": [\"lamp\"], \"long\": [\"lamp\", \"x\", \"x\", \"x\"]})[\"short\"] > bm25([\"lamp\"], {\"short\": [\"lamp\"], \"long\": [\"lamp\", \"x\", \"x\", \"x\"]})[\"long\"]", want: "True" },
        { why: "The two lists from the lesson", call: "rrf([[\"A\", \"B\", \"C\"], [\"D\", \"B\", \"C\"]])", want: "['B', 'C', 'A', 'D']" },
        { why: "A page from one list only stays in the result", call: "rrf([[\"z\"], []])", want: "['z']" },
      ],
      hints: [
        "Write `rrf` first. Keep a table from name to score. A rank starts at 1, not 0.",
        "For `bm25`, go through the words one by one. First count the chunks that have the word. This gives its IDF.",
        "For each chunk: `count = words.count(word)` and `length_part = 0.25 + 0.75 * len(words) / average`. Add `word_idf * count * 2.2 / (count + 1.2 * length_part)`.",
      ],
      solution: "from math import log\n\ndef idf(total, with_word):\n    without = total - with_word\n    return log(1 + (without + 0.5) / (with_word + 0.5))\n\ndef tf_part(count, length, average):\n    length_part = 0.25 + 0.75 * length / average\n    return count * 2.2 / (count + 1.2 * length_part)\n\ndef bm25(query, chunks):\n    average = sum(len(words) for words in chunks.values()) / len(chunks)\n    scores = {name: 0 for name in chunks}\n    for word in set(query):\n        with_word = sum(word in words for words in chunks.values())\n        word_idf = idf(len(chunks), with_word)\n        for name, words in chunks.items():\n            count = words.count(word)\n            if count:\n                part = tf_part(count, len(words), average)\n                scores[name] += word_idf * part\n    return scores\n\ndef rrf(lists, k=60):\n    scores = {}\n    for ranked in lists:\n        for rank, name in enumerate(ranked, start=1):\n            scores[name] = scores.get(name, 0) + 1 / (k + rank)\n    return sorted(scores, key=lambda name: (-scores[name], name))\n",
      then: [
        "`words_of` cuts the query into words, as our search does. `bm25` gives each of our real chunks a score, and `best` takes the three highest. It leaves out chunks with 0. Do this before you fuse two lists too, or chunks without any of the words get an RRF score.",
        "Now ask with “E781” and with “error 781”. The first finds nothing, and the second finds the wrong lists. Last, ask about the lost parcel. Keyword search misses “Lost deliveries”, because that page says “order” and “courier”. Vector search is for this.",
      ],
    },
  ],
  links: [
    { title: "Practical BM25, part 2: the BM25 algorithm and its variables", from: "Elastic", url: "https://www.elastic.co/blog/practical-bm25-part-2-the-bm25-algorithm-and-its-variables", type: "Article", length: "10 min", level: "Medium", why: "The same formula, with each letter explained for a real search engine.", part: "The part “The BM25 model”", ask: "What would a k1 of 0 mean?" },
    { title: "Reciprocal Rank Fusion", from: "Cormack, Clarke and Büttcher", url: "https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf", type: "Paper", length: "5 min", level: "Medium", why: "The two pages where the number 60 comes from.", part: "Part 1 and table 1", ask: "In table 1, which value of k is the worst?" },
    { title: "Hybrid search in Postgres", from: "Neon guides", url: "https://neon.com/guides/hybrid-search-postgres-bm25-vector-rrf", type: "Article", length: "15 min", level: "Medium", why: "BM25, vector search and RRF in one query, with the same 60 as here. It uses two extensions of this company.", part: "The first query and “Weight one side”", ask: "How would you let the keyword list count more?" },
  ],
  sources: [
    { title: "Contextual Retrieval in AI Systems", from: "Anthropic", url: "https://www.anthropic.com/research/contextual-retrieval", year: 2024, backs: "Vector search can miss an exact error code, and BM25 finds it. A reranker sorts the best 150." },
    { title: "Hybrid search overview", from: "Azure AI Search docs", url: "https://learn.microsoft.com/en-us/azure/search/hybrid-search-overview", year: 2026, backs: "Product codes, dates and names often work better with keyword search." },
    { title: "The Probabilistic Relevance Framework: BM25 and Beyond", from: "Robertson and Zaragoza", url: "https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf", year: 2009, backs: "A rare word counts more, a higher term frequency adds less each time, and long texts are corrected for their length." },
    { title: "Reciprocal Rank Fusion", from: "Cormack, Clarke and Büttcher", url: "https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf", year: 2009, backs: "The first paper about RRF, with the number 60, which it calls near the best and not critical." },
    { title: "Hybrid search scoring (RRF)", from: "Azure AI Search docs", url: "https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking", year: 2026, backs: "BM25 scores have no upper limit, so the two lists are fused by rank." },
    { title: "Retrieve & Re-Rank", from: "Sentence Transformers docs", url: "https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html", year: 2026, backs: "A reranker reads the query and a page together. It is slow, so it gets about 100 results." },
  ],
};
