import { BM25, CODE, CONSTANT, COPIES, COUNTED, ERROR, HAND, LENGTHS, ORDER, OTHER_WORDS, PIECES, REPAIRED, RRF, TYPED } from "../../lesson/scenes/hybrid-deep.data";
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
const two2 = (x: number) => x.toFixed(2);
const four = (x: number) => x.toFixed(4);
const handPiece = two2(HAND);
const two: NodeId[] = ["question", "pages", "cut", "meaning", "keyword", "prompt", "model", "answer"];
const joined: NodeId[] = ["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer"];
const ride: NodeId[] = ["question", "meaning", "keyword", "join", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: joined, focus: at, past: ride.slice(0, ride.indexOf(at)) });

const ASKED = ["What does E-781 mean?", "What does E781 mean?", "error 781", "Is SKU-4471 in stock?", "My parcel never showed up"];
const ask = (question: string) => `print(best(bm25(words_of(${JSON.stringify(question)}), hybrid_pieces)))`;

export const hybrid: Lesson = {
  id: "hybrid", chapter: "search", title: "Hybrid search and reranking", line: "Find error codes and exact words too", minutes: 27, question: "hybrid",
  see: "Why vector search fails on an error code, how keyword search finds it, and how to calculate both the score and the joined list.",
  builds: "BM25 and reciprocal rank fusion in Python, run on the real pieces of our help pages.",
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
      then: ["Two second places are worth nearly twice as much as one first place.", `On our small test, adding the raw scores also finds ${added.hits} of ${j.all.n}. With other scores it can go wrong. RRF skips the scores, but a weak list still counts in full.`],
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
        { say: `But it also pushed ${sorted.code.worse} codes out of the first three. It gives us only a score, so we can’t see why.\nSo a reranker can help and hurt at the same time. Without a test, we would not see it.`, pic: "Three questions with codes. The right page was first, and now it is far down.", panel: scene("price", 7) },
      ],
    },
    {
      id: "price-ask", kind: "choice",
      ask: "You add keyword search to your company’s assistant. In total, it finds more right pages. What do you look at before you ship it?",
      options: ["Each kind of question by itself", "The total, which shows that it got better", "The questions with codes, which you built it for"], ok: 0,
      miss: { 1: `Our total went up too, and ${normal.worse} plain questions still got worse.`, 2: `The codes got better for us too. But ${normal.worse} plain questions got worse, and you would not see that.` },
      hint: "What happened to our plain questions?",
      then: [`Our total went from ${m.all.hits} to ${j.all.hits} of ${j.all.n}. That number hides that no plain question got better, and ${normal.worse} got worse. So test more plain questions before you ship. The next lesson is about this.`, `The wording matters too. With the same plain questions in other words, joined search found ${OTHER_WORDS.joined} and vector search ${OTHER_WORDS.meaning}. So the loss was much smaller.`],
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
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You know why codes are hard to find, and how two searches work together.\nNext, you calculate both by hand, see where keyword search breaks, and build them in Python.",
    },
    {
      id: "count", kind: "show", title: "Why not just count the words?",
      keep: "Counting words fails on common words, repeated words and long pages. BM25 repairs all three.",
      beats: [
        { say: "How does keyword search give points to a piece? The simple way is to count.\nHow often do the words of the question stand in the piece? The highest count wins.", pic: "A question and a piece. Each word of the question that stands in the piece is counted.", panel: scene("counted", 0) },
        { say: "But take “What does E-781 mean for my order?” Here, “order” counts as much as “E-781”.\nAnd a piece that says “order” ten times gets ten points for it.", pic: "Two pieces. One has the code once and gets 1 point. The other has “order” ten times and gets 10 points.", panel: scene("counted", 1) },
        { say: "A long piece has one more advantage. It has more words, so it collects more points.\nThis says little about whether it answers the question.", pic: "A short piece and a long piece. The long one has more marked words.", panel: scene("counted", 2) },
        { say: `BM25 repairs these three problems in three steps. Our pieces are short and about equally long, so here the gain is small.\nCounting found ${COUNTED.hits} of ${COUNTED.n} pages, BM25 ${BM25.hits}.`, pic: `Two bars: counting words ${COUNTED.hits} of ${COUNTED.n}, BM25 ${BM25.hits} of ${BM25.n}.`, panel: scene("counted", 3) },
      ],
    },
    {
      id: "rare", kind: "show", title: "Rare words, and repeated words",
      keep: "A word in few pieces gets more points, and each new copy of a word adds less than the one before.",
      beats: [
        { say: `Step one: a rare word gets more points. We have ${PIECES} pieces.\n“E-781” is in ${CODE.pieces} of them, “order” in ${ORDER.pieces}, and “error” in ${ERROR.pieces}.`, pic: `Three rows of ${PIECES} small squares. In each row, the squares with that word are filled.`, panel: scene("weigh", 0) },
        { say: `For “E-781”, divide the pieces without it by the pieces with it, each plus 0.5: ${PIECES - CODE.pieces}.5 ÷ ${CODE.pieces}.5.\nThe added half is there so that we never divide by 0. Then add 1: about ${(1 + (PIECES - CODE.pieces + 0.5) / (CODE.pieces + 0.5)).toFixed(1)}.`, pic: `The sum (${PIECES - CODE.pieces}.5 ÷ ${CODE.pieces}.5) + 1.`, panel: scene("weigh", 1) },
        { say: `Last, take the [[logarithm|logarithm]] of this number, which grows slowly. So “E-781” gets ${two2(CODE.points)} points.\nThe same steps give “order” ${two2(ORDER.points)}, and “error” only ${two2(ERROR.points)}.`, pic: `Three bars of points: ${two2(CODE.points)}, ${two2(ORDER.points)} and ${two2(ERROR.points)}.`, panel: scene("weigh", 2) },
        { say: `Step two: a second copy of a word counts, but less than the first one.\nSo BM25 multiplies the points by copies × 2.2 ÷ (copies + 1.2). For one copy, this is 1.`, pic: "The sum for one copy: 1 × 2.2 ÷ (1 + 1.2) = 1.", panel: scene("weigh", 3) },
        { say: `For two copies, that is 2 × 2.2 ÷ (2 + 1.2) = ${COPIES[1]!.factor.toFixed(3)}.\nThe second copy added only ${(COPIES[1]!.factor - 1).toFixed(3)}, and not another 1.`, pic: `Two bars: 1 for one copy, and ${COPIES[1]!.factor.toFixed(3)} for two copies.`, panel: scene("weigh", 4) },
      ],
    },
    {
      id: "rare-ask", kind: "number",
      ask: "A word stands three times in a piece. What is 3 × 2.2 ÷ (3 + 1.2)?",
      value: Number(two2(COPIES[2]!.factor)), tolerance: 0.006,
      hint: "First, 3 × 2.2 = 6.6. Then add 3 + 1.2, and divide.",
      then: [`6.6 ÷ 4.2 = ${two2(COPIES[2]!.factor)}. The third copy added only ${(COPIES[2]!.factor - COPIES[1]!.factor).toFixed(2)}. Ten copies give ${two2(COPIES[3]!.factor)}, and no number of copies reaches 2.2.`],
    },
    {
      id: "long", kind: "show", title: "A long piece gets less",
      keep: "BM25 adds, for each word of the question, its points times a factor for its copies and the length of the piece.",
      beats: [
        { say: "Step three: the length. In this calculation, BM25 multiplies the 1.2 by a number B.\nB = 0.25 + 0.75 × length ÷ average length. For an average piece, B is 1.", pic: "The calculation with 1.2 × B in it, and under it the line for B.", panel: scene("weigh", 5) },
        { say: "Where do these numbers come from? 1.2 and 0.75 are the usual settings, and 0.25 is the rest up to 1.\nMost search programs let you change them. Do that only with a test, because they work well for many kinds of text.", pic: "The same calculation.", panel: scene("weigh", 5) },
        { say: `A piece twice as long as the average has B = ${LENGTHS[2]!.long}.\nSo one copy counts 2.2 ÷ (1 + 1.2 × ${LENGTHS[2]!.long}) = ${two2(LENGTHS[2]!.factor)} there, and not 1.`, pic: `Two bars for one copy: 1 in an average piece, ${two2(LENGTHS[2]!.factor)} in a piece twice as long.`, panel: scene("weigh", 6) },
        { say: `A piece half as long as the average has B = ${LENGTHS[0]!.long}.\nThere, one copy counts ${two2(LENGTHS[0]!.factor)}. In a short piece, one word says more about the piece.`, pic: `Three bars for one copy: ${two2(LENGTHS[0]!.factor)}, 1 and ${two2(LENGTHS[2]!.factor)}.`, panel: scene("weigh", 7) },
        { say: "Now we put the three steps together. For each word of the question, multiply its points by the factor.\nThen add the results of all words. This sum is the score of the piece.", pic: "Each word of the question has a line: points × factor. The lines are added to one score.", panel: scene("weigh", 8) },
      ],
    },
    {
      id: "long-ask", kind: "number",
      ask: `A piece of average length has “E-781” once and “error” twice. “E-781” has ${two2(CODE.points)} points, “error” ${two2(ERROR.points)}. One copy counts 1, two count ${COPIES[1]!.factor.toFixed(3)}. What is its score for “E-781 error”?`,
      value: Number(handPiece), tolerance: 0.02,
      hint: "Multiply the points of each word by its own factor, and then add.",
      then: [`${two2(CODE.points)} × 1 + ${two2(ERROR.points)} × ${COPIES[1]!.factor.toFixed(3)} = about ${handPiece}. You calculated a BM25 score.`, "As one formula, for each word: points × copies × 2.2 ÷ (copies + 1.2 × B). Then add the words."],
    },
    {
      id: "places", kind: "show", title: "Join two lists by hand",
      keep: "RRF gives 1 ÷ (60 + place) points from each list and adds them. The 60 sets how much “in both lists” is worth.",
      beats: [
        { say: "Now the join. Vector search lists pages A, B and C, in this order. Keyword search lists D, B and C.\nEach list gives a page 1 ÷ (60 + place) points.", pic: "Two lists side by side. The first is A, B, C. The second is D, B, C.", panel: scene("byhand", 0) },
        { say: `A is first in one list, so it gets 1 ÷ 61 = ${four(RRF.first)}.\nB is second in both lists, so it gets 2 × 1 ÷ 62 = ${four(RRF.second)}, almost twice as much.`, pic: `A has ${four(RRF.first)}. B has ${four(RRF.second)}.`, panel: scene("byhand", 1) },
        { say: "So the formula is short. For each page, add one part for each list that has the page.\nscore = 1 ÷ (60 + place) + 1 ÷ (60 + place)", pic: "The formula, with 62 under both places for page B.", panel: scene("byhand", 2) },
        { say: "The 60 decides how much “in both lists” is worth. Use 0 in its place, and one first place gets 1.\nTwo second places get 0.5 + 0.5, also 1. A tie.", pic: "With 0: A gets 1, and B gets 0.5 + 0.5 = 1.", panel: scene("byhand", 3) },
        { say: `Is 60 the best number? Its first paper found it good, and not critical. On our ${CONSTANT.n} questions, 0 found ${CONSTANT.zero} and 60 found ${CONSTANT.sixty}.\nAll ${CONSTANT.zero - CONSTANT.sixty} are plain questions. So few can be luck, so test it on your own.`, pic: `Two bars: ${CONSTANT.zero} of ${CONSTANT.n} with 0, and ${CONSTANT.sixty} of ${CONSTANT.n} with 60.`, panel: scene("byhand", 4) },
      ],
    },
    {
      id: "places-ask", kind: "number",
      ask: "Page C is third in both lists. How many points does it get with 60? Give four decimal places.",
      value: Number(four(RRF.third)), tolerance: 0.0003,
      hint: "Each list gives 1 ÷ 63. There are two lists.",
      then: [`2 ÷ 63 = ${four(RRF.third)}. So C beats A, which is first in one list with ${four(RRF.first)}. The order is B, C, then A and D with the same points.`],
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
      ask: "In how many of these questions does keyword search find the right page in the first three?",
      options: [`In about 20 of ${TYPED.joined.n}`, `In about 12 of ${TYPED.joined.n}`, "In none"], ok: 2, miss: {},
      hint: "Think about what counts as the same word.",
      then: [`In ${TYPED.joined.keyword} of ${TYPED.joined.n}. With the hyphen, it found all ${TYPED.written.keyword}.`],
    },
    {
      id: "typed", kind: "show", title: "Exact means exact",
      keep: "Keyword search needs the very same words. Look how your search cuts a code, and write codes in one way.",
      beats: [
        { say: "Why? Our program first cuts each text into words. “E-781” stays one word, and “E781” becomes two, “e” and “781”. No page has them.\nOther programs cut in another way, so look what yours does.", pic: "The page gives the word “e-781”. The question gives the words “e” and “781”. No line joins them.", panel: scene("typed", 2) },
        { say: `Vector search does not need the same letters. It finds ${TYPED.joined.meaning} of ${TYPED.joined.n}, and the joined list finds ${TYPED.joined.joined}.\nThis is still far from all ${TYPED.joined.n}.`, pic: `Three bars for “E781”: keyword ${TYPED.joined.keyword}, vector ${TYPED.joined.meaning}, joined ${TYPED.joined.joined}.`, panel: scene("typed", 3) },
        { say: `It can even get worse. Some customers type “error 781”. The word “error” is in ${ERROR.pieces} pieces.\nSo keyword search gives a full list, and most of it is wrong.`, pic: `The keyword list for “error 781”. It is long, and the right page is not at the top.`, panel: scene("typed", 4) },
        { say: `RRF gives this weak list the same weight as the good one. Joined, we find ${TYPED.word.joined} of ${TYPED.word.n}.\nVector search alone found ${TYPED.word.meaning}. The join made it worse.`, pic: `Three bars for “error 781”: keyword ${TYPED.word.keyword}, vector ${TYPED.word.meaning}, joined ${TYPED.word.joined}.`, panel: scene("typed", 5) },
        { say: "One repair: cut every code into its letters and its number, in the pages and in the questions.\nThen “E-781”, “E781” and “error 781” all share the word “781”.", pic: "“E-781”, “E781” and “error 781” are cut, and each one has the word “781”.", panel: scene("typed", 6) },
        { say: `With this cut, keyword search finds ${REPAIRED.keyword} of ${TYPED.written.n} in all ${REPAIRED.ways} ways of typing we tried. The joined list finds ${REPAIRED.least} to ${REPAIRED.most}.\nFor codes typed as on the page, it lost ${TYPED.written.joined - TYPED.written.splitJoined === 1 ? "one page" : `${TYPED.written.joined - TYPED.written.splitJoined} pages`}.`, pic: `A table: the ${REPAIRED.ways} ways of typing, each with the result after the repair.`, panel: scene("typed", 7) },
        { say: "We made the repair after we saw the problem, so test it on new questions.\nA bare number could also match a price, which we did not test.", pic: "The word “781” matches a code and also a price.", panel: scene("typed", 8) },
      ],
    },
    {
      id: "typed-ask", kind: "choice",
      ask: "Warehouse staff type “INV20418”. The documents say “INV-20418”, and keyword search finds nothing. What do you change?",
      options: ["Show more results, so that the right document is among them", "Write numbers in one form in documents and questions", "Nothing, because the joined list will find it"], ok: 1,
      miss: { 0: "A document without the same word gets no points at all, so a longer list still does not have it.", 2: `With our codes typed this way, the joined list found only ${TYPED.joined.joined} of ${TYPED.joined.n}.` },
      hint: "Which two texts must have the same word?",
      then: ["Then both sides have the same words. Change the documents and the questions in the same way, and test it on real questions."],
    },
    {
      id: "build", kind: "build", title: "Build both searches",
      keep: "You wrote BM25 and reciprocal rank fusion.",
      task: [
        "Now you write the two calculations of this lesson: `bm25(question, pages)` and `rrf(lists)`.",
        `A text is already cut into words here. \`pages\` has a list of words for each name. \`hybrid_pieces\` holds our ${PIECES} real pieces in this form.`,
      ],
      data: ["hybrid_pieces"],
      given: "# 58 made-up pieces of 5 words. One has the code, and 25 have the word \"error\".\nhand = {\"list\": [\"e-781\", \"error\", \"error\", \"x\", \"x\"]}\nfor n in range(24):\n    hand[f\"other {n}\"] = [\"error\", \"x\", \"x\", \"x\", \"x\"]\nfor n in range(33):\n    hand[f\"plain {n}\"] = [\"x\", \"x\", \"x\", \"x\", \"x\"]\n\ndef best(scores):\n    found = [name for name in scores if scores[name] > 0]\n    return sorted(found, key=lambda name: -scores[name])[:3]\n\nimport re\nSMALL = set(\"a an and are at be by can do does for from get has have how i in is it its me my not of on or that the to up was what when where which will with you your we our\".split())\n\n# Cuts a text into words, as our search does: in small letters, without words such as \"the\", and without endings such as \"ing\".\ndef words_of(text):\n    found = re.findall(r\"[a-z]+-[a-z]?[0-9]+|[a-z]+|[0-9]+\", text.lower())\n    return [re.sub(r\"(ing|ed|es|s)$\", \"\", word) if len(word) > 4 else word for word in found if word not in SMALL]\n",
      parts: [
        {
          title: "Points for a rare word",
          say: "`total` is the number of all pieces, and `with_word` is the number with the word. The points use the pieces without the word, divided by the pieces with it. How many pieces are without it?",
          code: "from math import log\n\ndef rare(total, with_word):\n    without = ___\n    return log(1 + (without + 0.5) / (with_word + 0.5))\n",
          fill: ["total - with_word"],
          python: [
            { code: "from math import log", means: "This gets the function for the logarithm. It comes with Python." },
            { code: "def rare(total, with_word):", means: "This starts a function with the name `rare`. It takes two numbers." },
            { code: "return …", means: "This gives the result back." },
          ],
          tests: [
            { why: "The points of the code, from the lesson", call: "rare(58, 1)", want: "3.672", near: 0.001 },
            { why: "The common word “error”", call: "rare(58, 25)", want: "0.839", near: 0.001 },
          ],
          hint: `You calculated ${PIECES - CODE.pieces}.5 ÷ ${CODE.pieces}.5 with ${PIECES} pieces and ${CODE.pieces} with the word.`,
        },
        {
          title: "Copies and length",
          say: "`count` is the number of copies of the word in one piece. The code first makes `b`, the number B from the length. Then comes the factor: copies × 2.2, divided by a number. By what do we divide?",
          code: "def factor(count, length, average):\n    b = 0.25 + 0.75 * length / average\n    return count * 2.2 / (___)\n",
          fill: ["count + 1.2 * b"],
          tests: [
            { why: "Two copies in an average piece", call: "factor(2, 5, 5)", want: "1.375", near: 0.001 },
            { why: "The three copies that you calculated", call: "factor(3, 5, 5)", want: "1.571", near: 0.001 },
            { why: "One copy in a piece twice as long", call: "factor(1, 10, 5)", want: "0.71", near: 0.001 },
          ],
          hint: "You saw two copies: 2 × 2.2 ÷ (2 + 1.2). B makes the 1.2 larger or smaller.",
        },
        {
          title: "The score of each piece",
          say: "`pages` has the words of each piece, and the tests use `hand`, 58 made-up pieces. `points` is what a word is worth, and `times` is the factor for its copies. What do we add to the score?",
          code: "def bm25(question, pages):\n    average = sum(len(words) for words in pages.values()) / len(pages)\n    scores = {name: 0 for name in pages}\n    for word in set(question):\n        with_word = sum(word in words for words in pages.values())\n        points = rare(len(pages), with_word)\n        for name, words in pages.items():\n            count = words.count(word)\n            if count:\n                times = factor(count, len(words), average)\n                scores[name] += ___\n    return scores\n",
          fill: ["points * times"],
          python: [
            { code: "average = sum(len(words) …) / len(pages)", means: "The average length of a piece. `len` counts the items in a list." },
            { code: "scores = {name: 0 for name in pages}", means: "A table from each name to the score 0." },
            { code: "for word in set(question):", means: "Once for each word of the question. `set` drops repeats." },
            { code: "with_word = sum(word in words …)", means: "The number of pieces with the word." },
            { code: "for name, words in pages.items():", means: "Each piece in turn, with its name and its words." },
            { code: "count = words.count(word)", means: "The copies in this piece. `+=` adds to its score." },
          ],
          tests: [
            { why: "The piece that you calculated", call: "bm25([\"e-781\", \"error\"], hand)[\"list\"]", want: "4.826", near: 0.001 },
            { why: "A piece without the code gets nothing for it", call: "bm25([\"e-781\"], hand)[\"other 0\"]", want: "0" },
            { why: "One copy in a short piece beats one copy in a long piece", call: "bm25([\"lamp\"], {\"short\": [\"lamp\"], \"long\": [\"lamp\", \"x\", \"x\", \"x\"]})[\"short\"] > bm25([\"lamp\"], {\"short\": [\"lamp\"], \"long\": [\"lamp\", \"x\", \"x\", \"x\"]})[\"long\"]", want: "True" },
          ],
          hint: "By hand, you multiplied the points of each word by its factor.",
        },
        {
          title: "Join the lists",
          say: "`lists` holds several lists of names, the best first. Each list gives a name some points, and the points are added. How many points does one place give?",
          code: "def rrf(lists, k=60):\n    points = {}\n    for ranked in lists:\n        for place, name in enumerate(ranked, start=1):\n            points[name] = points.get(name, 0) + ___\n    return sorted(points, key=lambda name: (-points[name], name))\n",
          fill: ["1 / (k + place)"],
          python: [
            { code: "def rrf(lists, k=60):", means: "`k` is 60 when you give no other number." },
            { code: "points = {}", means: "An empty table from names to numbers." },
            { code: "for place, name in enumerate(ranked, start=1):", means: "This goes through one list. `place` is 1, then 2, and so on. `name` is the page at that place." },
            { code: "points.get(name, 0)", means: "The points of this name so far, or 0 when it has none yet." },
            { code: "sorted(points, key=lambda name: (-points[name], name))", means: "This gives all names, the most points first. Equal points stand in the order of the alphabet." },
          ],
          tests: [
            { why: "The two lists from the lesson", call: "rrf([[\"A\", \"B\", \"C\"], [\"D\", \"B\", \"C\"]])", want: "['B', 'C', 'A', 'D']" },
            { why: "A page from one list only stays in the result", call: "rrf([[\"z\"], []])", want: "['z']" },
          ],
          hint: "By hand, page B got 1 ÷ 62 from each list: 60 and its place.",
        },
      ],
      play: ask(ASKED[0]!),
      tries: {
        say: "Press a question to ask it. You can also type your own in the last line: keyword search needs no model, so all words work. The list is empty when no piece has one of them.",
        lines: ASKED.map((q) => ({ name: q, code: ask(q) })),
      },
      starter: "from math import log\n\ndef bm25(question, pages):\n    # one score for each name in pages\n    pass\n\ndef rrf(lists, k=60):\n    # all names, the best first\n    pass\n",
      tests: [
        { why: "The piece that you calculated", call: "bm25([\"e-781\", \"error\"], hand)[\"list\"]", want: "4.826", near: 0.001 },
        { why: "A word counts once, even when the question repeats it", call: "bm25([\"e-781\", \"e-781\"], hand)[\"list\"]", want: "3.672", near: 0.001 },
        { why: "A piece without the word gets nothing", call: "bm25([\"e-781\"], hand)[\"other 0\"]", want: "0" },
        { why: "One copy in a short piece beats one copy in a long piece", call: "bm25([\"lamp\"], {\"short\": [\"lamp\"], \"long\": [\"lamp\", \"x\", \"x\", \"x\"]})[\"short\"] > bm25([\"lamp\"], {\"short\": [\"lamp\"], \"long\": [\"lamp\", \"x\", \"x\", \"x\"]})[\"long\"]", want: "True" },
        { why: "The two lists from the lesson", call: "rrf([[\"A\", \"B\", \"C\"], [\"D\", \"B\", \"C\"]])", want: "['B', 'C', 'A', 'D']" },
        { why: "A page from one list only stays in the result", call: "rrf([[\"z\"], []])", want: "['z']" },
      ],
      hints: [
        "Write `rrf` first. Keep a table from name to points. A place starts at 1, not 0.",
        "For `bm25`, go through the words one by one. First count the pieces that have the word. This gives its points.",
        "For each piece: `count = words.count(word)` and `b = 0.25 + 0.75 * len(words) / average`. Add `points * count * 2.2 / (count + 1.2 * b)`.",
      ],
      solution: "from math import log\n\ndef rare(total, with_word):\n    without = total - with_word\n    return log(1 + (without + 0.5) / (with_word + 0.5))\n\ndef factor(count, length, average):\n    b = 0.25 + 0.75 * length / average\n    return count * 2.2 / (count + 1.2 * b)\n\ndef bm25(question, pages):\n    average = sum(len(words) for words in pages.values()) / len(pages)\n    scores = {name: 0 for name in pages}\n    for word in set(question):\n        with_word = sum(word in words for words in pages.values())\n        points = rare(len(pages), with_word)\n        for name, words in pages.items():\n            count = words.count(word)\n            if count:\n                times = factor(count, len(words), average)\n                scores[name] += points * times\n    return scores\n\ndef rrf(lists, k=60):\n    points = {}\n    for ranked in lists:\n        for place, name in enumerate(ranked, start=1):\n            points[name] = points.get(name, 0) + 1 / (k + place)\n    return sorted(points, key=lambda name: (-points[name], name))\n",
      then: [
        "`words_of` cuts the question into words, as our search does. `bm25` gives each of our real pieces a score, and `best` takes the three highest. It leaves out pieces with 0. Do this before you join two lists too, or pieces without any of the words get points.",
        "Now ask with “E781” and with “error 781”. The first finds nothing, and the second finds the wrong lists. And why does the lost parcel not find the page “Lost deliveries”?",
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
    { title: "The Probabilistic Relevance Framework: BM25 and Beyond", from: "Robertson and Zaragoza", url: "https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf", year: 2009, backs: "A rare word counts more, each new copy of a word adds less, and long texts are corrected for their length." },
    { title: "Reciprocal Rank Fusion", from: "Cormack, Clarke and Büttcher", url: "https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf", year: 2009, backs: "The first paper about RRF, with the number 60, which it calls near the best and not critical." },
    { title: "Hybrid search scoring (RRF)", from: "Azure AI Search docs", url: "https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking", year: 2026, backs: "BM25 scores have no upper limit, so the two lists are joined by place." },
    { title: "Retrieve & Re-Rank", from: "Sentence Transformers docs", url: "https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html", year: 2026, backs: "A reranker reads the question and a page together. It is slow, so it gets about 100 results." },
  ],
};
