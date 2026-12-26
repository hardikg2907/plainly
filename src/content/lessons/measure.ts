import model from "../../data/model.json";
import { BAG, BAG_HIGH, BAG_LOW, CHANGED, CODES, DRAWS, FOUND, HUNDRED, MRR, NEW, OLD, PLACES, PLAIN, RECALL, REPAIRED, TEN, TYPED } from "../../lesson/scenes/measure-deep.data";
import { change } from "../../lib/measured";
import { data, mrr, placeOf, recall, titleOf } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const earbuds = 4;
const four = [14, 22, 24, 28];
const inTop = four.filter((q) => { const p = placeOf("meaning", q); return p > 0 && p <= 3; }).length;
const m = { plain: recall("meaning", "plain"), code: recall("meaning", "code"), all: recall("meaning") };
const j = { plain: recall("position", "plain"), code: recall("position", "code"), all: recall("position") };
const moved = { plain: change("meaning", "position", "plain"), code: change("meaning", "position", "code"), all: change("meaning", "position") };
const traffic = (r: { plain: { hits: number; n: number }; code: { hits: number; n: number } }, codeShare: number) => (1 - codeShare) * (r.plain.hits / r.plain.n) + codeShare * (r.code.hits / r.code.n);
const pct = (x: number) => `${Math.round(100 * x)}%`;
const share = (r: { hits: number; n: number }) => pct(r.hits / r.n);
const choose = (n: number, k: number): number => (k === 0 ? 1 : (choose(n, k - 1) * (n - k + 1)) / k);
/** When `n` coins are thrown, one side comes up `k` times or more in 1 of this many tries. */
const uneven = (n: number, k: number) => Math.round(2 ** (n - 1) / Array.from({ length: n - k + 1 }, (_, i) => choose(n, k + i)).reduce((a, b) => a + b, 0));
const changed = moved.all.better + moved.all.worse;
/** The two-sided p-value of the sign test for all changed questions. */
const allP = Math.min(1, (2 * Array.from({ length: changed - Math.max(moved.all.better, moved.all.worse) + 1 }, (_, i) => choose(changed, i)).reduce((a, b) => a + b, 0)) / 2 ** changed).toFixed(2);
const codesFirst = data.questions.filter((q, i) => q.kind === "code" && placeOf("position", i) === 1 && placeOf("meaning", i) !== 1).length;
/** A share that fails, and how often 24 right results in a row still happen then. */
const HIDDEN = 8;
const lucky = Math.round(1 / (1 - 1 / HIDDEN) ** CODES.n);

/** The number of customers in 10 who must ask about a code before the new search has the higher score. */
const wins = Array.from({ length: 11 }, (_, i) => i).find((i) => traffic(j, i / 10) > traffic(m, i / 10))!;

const tested: NodeId[] = ["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer", "test"];
const ride: NodeId[] = ["test", "question", "meaning", "keyword", "join", "prompt", "model", "answer"];
/** The chance that `n` coins all show one side, whichever side it is. */
const oneSided = (n: number) => 2 * 0.5 ** n;
/** The line of Python that prints the range of one saved list of ranks. */
const rangeLine = (name: string) => `print("${name}", score_range(hits(measure_ranks["${name}"])))`;
const bag = BAG.length, bagRight = BAG.filter(Boolean).length;
/** How many new tests the small example draws. */
const TRIES = 1000;
/** A made-up third search for the repair shops. */
const THIRD = { code: 0.95, plain: 0.8 };
const points = PLACES.map((p) => (p === 0 ? "0" : p === 1 ? "1" : `1/${p}`)).join(" + ");
/** The test question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: tested, focus: at, past: ride.slice(0, ride.indexOf(at)) });

export const lesson: Lesson = {
  id: "measure", chapter: "search", title: "Measuring search quality", line: "Prove that a change made search better", minutes: 37, question: "measure",
  see: "Why a higher score is not yet a proof, how to calculate a score and its range by hand, and how to test what changed.",
  builds: "A test runner in Python: recall, MRR and a range for each score.",
  steps: [
    {
      id: "ask", kind: "show", title: "“How do you know?”",
      keep: "Use a fixed test set: real questions, each with its right page.",
      beats: [
        { say: "You built [[hybrid|hybrid search]] in the last lesson, and you want to ship it.\nSo you show your team three questions where the right page is at [[rank|rank]] 1.", pic: "Three questions with error codes. The new search has the right page at rank 1 for each.", panel: scene("examples", 0) },
        { say: "A colleague asks: “How do you know that it is better?”\nThen they show you three questions where the old one, vector search alone, does just as well.", pic: "Three other questions appear next to them. Here, the old search has the right page at rank 1.", panel: scene("examples", 1) },
        { say: "Who is right? You can’t say, because each of you chose the questions that fit.\nAlmost every search has a few good examples, so examples prove very little.", pic: "The same two lists, side by side.", panel: scene("examples", 1) },
        { say: "So you need questions that nobody chose to help one search.\nThe best ones come from real customers, for example from their messages to the help desk.", pic: "A list with three questions. Next to each one is an empty place for the right page.", panel: scene("examples", 2) },
        { say: "But how do you see if a search did well? You must know the right page.\nSo a person writes it next to each question.", pic: "The right pages appear, one after another.", panel: scene("examples", 3) },
        { say: "A fixed list of questions with their right answers is called a [[test-set|test set]].\nIn your assistant, it is a new box next to the searches.", pic: "The diagram of the assistant has a new box: “Test set”.", pipe: { show: tested, focus: "test" } },
        { say: "Then you run a search on every question and count the right results. This is an [[eval]], short for evaluation.\nThe old and the new search get the same list.", pic: "The three questions, with an empty result for the old search and for the new one.", panel: scene("examples", 4) },
      ],
    },
    {
      id: "ask-ask", kind: "choice",
      ask: "A library has a new search. A teammate builds a test set: for each real question, they note the book that the new search puts first. What is wrong?",
      options: ["The test set needs more kinds of questions too", "This test can never show a mistake of the new search", "Nothing, because the questions are real"], ok: 1,
      miss: { 0: "More kinds of questions can help later. The fault here is in the right book.", 2: "The questions are real, but the new search chose the “right” books." },
      hint: "Who decided which book is right?",
      then: ["Every first book of the new search counts as right. A person must note the right book, without looking at what a search found. 30 to 50 questions are a good start."],
    },
    {
      id: "count", kind: "show", title: "Count how often it works",
      keep: "Recall@3 counts how often the right page is in the top 3. Then look at which questions changed.",
      beats: [
        { say: "Test one question. Only the [[top-results|top 3]] chunks go to the model, so is the right page in the top 3?\nHere it is at rank 1, so this question counts.", pic: "The parcel question and five ranks. The right page is at rank 1, and it counts.", panel: scene("run", 0) },
        { say: `Now a question about a broken lamp. Its right page is only at rank ${placeOf("meaning", 5)}.\nThe model gets no chunk of this page, so this question does not count.`, pic: `A second question. Its right page is at rank ${placeOf("meaning", 5)}, and it does not count.`, panel: scene("run", 1) },
        { say: `Do this for all ${m.all.n} questions, and the old search gets ${m.all.hits} right.\nThis score is [[recall|recall@3]]: how often the right page is in the top 3. In general, it is recall@k.`, pic: `${m.all.n} boxes, one for each question. ${m.all.hits} have a tick.`, panel: scene("run", 2) },
        { say: "But look at the parcel question again. Its top 3 also holds two pages that don’t help.\n[[precision|Precision@3]] is the share of the top 3 that is right. Here, it is 1 of 3.", pic: "The top 3 pages for the parcel question. One is right, and two are not.", panel: scene("run", 3) },
        { say: "With one right page for each question, precision@3 can never pass 1 of 3.\nSo for this test set, recall@3 tells you more.", pic: "The same three pages. Only one of the three can ever be right.", panel: scene("run", 3) },
        { say: `Now the new search gets the same ${j.all.n} questions, and ${j.all.hits} are right.\nThat is ${j.all.hits - m.all.hits} more. But is it the same ${m.all.hits}, and ${j.all.hits - m.all.hits} new ones?`, pic: `A second row of boxes under the first one, with ${j.all.hits} ticks. The same question stands in the same column.`, panel: scene("run", 4) },
        { say: `No. Look only at the questions that changed.\n${moved.all.better} got better, but ${moved.all.worse} got worse. A question that worked before and fails now is a [[regression]].`, pic: `Only the ${changed} columns that changed stay strong. In ${moved.all.better} the tick is new, and in ${moved.all.worse} it is gone.`, panel: scene("run", 5) },
        { say: `Is ${moved.all.better} better against ${moved.all.worse} worse a proof? Take ${changed} coins, one for each changed question.\nOne side means “better”, and the other “worse”. Now throw them all.`, pic: `The ${changed} changed questions, and under them one throw of ${changed} coins, with another result.`, panel: scene("run", 6) },
        { say: `Throw them again and again. In about 1 of ${uneven(changed, moved.all.better)} throws, one side comes up ${moved.all.better} times or more.\nSo luck alone often splits like this, and you have no proof yet.`, pic: `Four throws of ${changed} coins. In one of them, one side comes up 9 times.`, panel: scene("run", 7) },
      ],
    },
    {
      id: "count-ask", kind: "number", value: inTop, tolerance: 0, unit: `of ${four.length}`,
      ask: "Your turn. In how many of these four questions is the right page in the top 3?",
      hint: "Count the rows with rank 1, 2 or 3.",
      then: [`${inTop} of ${four.length}, so recall@3 is ${pct(inTop / four.length)} for these rows. With one right page for each question, some people call this score hit rate.`],
      panel: { p: "places", method: "meaning", qs: four },
    },
    {
      id: "points", kind: "show", title: "A better rank is worth more",
      keep: "MRR is the average of 1 ÷ rank. It also looks at where the right page is.",
      beats: [
        { say: "Recall@3 has a blind spot. In these two questions, the right page is at rank 1 and at rank 3.\nBoth count the same, although rank 1 is better.", pic: "Two questions. One has the right page at rank 1, the other at rank 3, and both count.", panel: scene("run", 8) },
        { say: "So a second score gives points for the rank. Rank 1 gets 1 point, rank 2 gets 1/2.\nRank 3 gets 1/3, and so on. A page that is not found gets 0.", pic: "Bars for the points: 1, 1/2, 1/3, 1/4, and 0 when the page is not found.", panel: scene("run", 9) },
        { say: "The average of these points over all questions is called [[mrr|MRR]], mean reciprocal rank.\nReciprocal means 1 divided by a number, here by the rank.", pic: "The same bars of points.", panel: scene("run", 9) },
        { say: "“Not found” needs a limit. We look at the first 20 pages of each list, so our score is MRR@20.\nYou will also see MRR@10, with 10 pages.", pic: "The same bars of points.", panel: scene("run", 9) },
        { say: `For the old search, MRR is ${mrr("meaning").toFixed(2)}. For the new one, it is ${mrr("position").toFixed(2)}.\nSo on average, the right page is now nearer to rank 1.`, pic: `Two bars: ${mrr("meaning").toFixed(2)} for the old search, and ${mrr("position").toFixed(2)} for the new one.`, panel: scene("run", 10) },
        { say: `All of this rise comes from the codes: for ${codesFirst} of them, the right page moved up to rank 1.\nFor the plain questions, MRR even went down.`, pic: "MRR for each group. The bar for codes is longer for the new search, the bar for plain questions is shorter.", panel: scene("run", 11) },
      ],
    },
    {
      id: "points-ask", kind: "choice",
      ask: "After a change, recall@3 is the same, but MRR went up. What happened?",
      options: ["More questions have the right page in the top 3", "Some right pages moved closer to rank 1", "The answers of the model became more exact"], ok: 1,
      miss: { 0: "Then recall@3 would be higher too.", 2: "MRR looks only at the ranks of pages, and never at an answer." },
      hint: "Which ranks give more points?",
      then: ["A page that moves from rank 3 to rank 1 stays in the top 3, so recall@3 does not move. Its points go from 1/3 to 1."],
    },
    {
      id: "total", kind: "show", title: "A total can hide a group",
      keep: "Look at each group, and make the test set look like real use.",
      beats: [
        { say: `Write recall@3 in percent. The old search gets ${share(m.all)}, and the new one ${share(j.all)}.\nThat looks like a clear win. But a total can hide something.`, pic: "Two bars. The new search has the longer one.", panel: scene("mix", 0) },
        { say: `You saw it in the last lesson. With codes, the new search went up, from ${m.code.hits} to ${j.code.hits}.\nWith plain questions, it went down, from ${m.plain.hits} to ${j.plain.hits}. The total does not show this.`, pic: `Two pairs of bars. Codes: ${m.code.hits} and ${j.code.hits} of ${m.code.n}. Plain questions: ${m.plain.hits} and ${j.plain.hits} of ${m.plain.n}.`, panel: scene("mix", 1) },
        { say: `The total has one more problem. ${m.code.n} of your ${m.all.n} test questions are about codes, so codes decide most of it.\nBut that is only the mix of this list.`, pic: `The two bars again. Under them are ${m.all.n} boxes, one for each test question: ${m.code.n} codes and ${m.plain.n} plain ones.`, panel: scene("mix", 3) },
        { say: "Your customers can have another mix. Say only 1 of 10 asks about a code, and 9 ask something plain.\nWhat score would these ten get?", pic: "Ten people appear under the boxes. One of them is marked, because this one asks about a code.", panel: scene("mix", 4) },
        { say: `For the old search, take 1 time the score for codes, and 9 times the score for plain questions.\n1 × ${share(m.code)} plus 9 × ${share(m.plain)}, divided by 10, is ${pct(traffic(m, 0.1))}.`, pic: `The sum for the old search: (1 × ${share(m.code)} + 9 × ${share(m.plain)}) ÷ 10 = ${pct(traffic(m, 0.1))}.`, panel: scene("mix", 8) },
        { say: `For the new search, it is 1 × ${share(j.code)} plus 9 × ${share(j.plain)}, divided by 10. That is only ${pct(traffic(j, 0.1))}.\nSo for these customers, the old search has the higher score.`, pic: `The sum for the new search under the first one: ${pct(traffic(j, 0.1))}.`, panel: scene("mix", 9) },
        { say: "The two searches did not change. Only the customers did.\nMove the slider. When does the new search have the higher score?", pic: "A slider for the number of customers who ask about a code, from 0 to 10. The people and the two bars follow it.", panel: scene("mix", 6) },
        { say: `It does when ${wins} or more of 10 ask about a code.\nSo before you choose a search, find out what your customers ask.`, pic: `${wins} of 10 customers ask about a code, and the new search has the longer bar.`, panel: scene("mix", 10) },
        { say: `Then look at each group by itself. Your ${m.plain.n} plain questions are too few for this.\nSo add more of them.`, pic: `The ${m.plain.n} plain questions as boxes, and many empty boxes after them.`, panel: scene("mix", 7) },
      ],
    },
    {
      id: "total-ask", kind: "choice",
      ask: "In a chat for repair shops, 8 of 10 questions have a code. A third search scores 95% on codes and 80% on plain questions. Which search is best for this chat?",
      options: ["The old one", "The new one", "The third one"], ok: 1,
      miss: { 0: "The old one is the best with plain questions, but here only 2 of 10 are plain.", 2: "It is good with both groups. But with 8 codes in 10, work out the new search too." },
      hint: "For each search, take 8 times the score for codes and 2 times the score for plain questions.",
      then: [`The new search gets ${pct(traffic(j, 0.8))}, the third one ${pct(0.8 * THIRD.code + 0.2 * THIRD.plain)}, and the old one ${pct(traffic(m, 0.8))}.`],
    },
    {
      id: "answers", kind: "show", title: "Test the answers too",
      keep: "Search and answers can fail alone, so test both after every change.",
      beats: [
        { say: "Is the right page enough?\nThe earbuds page, with “14 days”, was in the prompt.", pic: "The whole prompt: two sentences for the model, the refund page, and the question about the earbuds. “14 days” is marked.", panel: scene("answers", 0) },
        { say: `We asked our small model this question ${model.runs} times, and ${model.page["30 days"]} answers said 30 days.\nRecall@3 and MRR can’t see this, because they look only at the pages.`, pic: `${model.page["14 days"]} dots stand at 14 days, and ${model.page["30 days"]} at 30 days.`, panel: scene("answers", 1) },
        { say: "So you need a second test, and this one reads the answers. It asks: does the page back up every claim?\nThis is called [[faithfulness]]. This answer fails.", pic: "The answer says 30 days for the earbuds. The page says 14 days for them. The answer gets a stamp: the page says something else.", panel: scene("answers", 2) },
        { say: "Who reads all the answers? You can read some of them.\nBut after every change there are new answers, and soon you can’t read them all.", pic: "A row of answers. An eye marks the few that a person has checked.", panel: scene("answers", 3) },
        { say: "A second model can check all of them. It gets the page and the answer, and says if the page backs it up.\nThis is an [[llm-judge|LLM judge]].", pic: "Page and answer go to the judge. Under the person’s row, an eye marks every answer as checked by the judge.", panel: scene("answers", 4) },
        { say: "The judge is a model, so it makes mistakes too.\nSo you still read some of its checks yourself, and see if you agree.", pic: "You read one check of the judge, and it was wrong. A cross marks this check.", panel: scene("answers", 5) },
        { say: "When do you run the two tests? After every change: other chunks, another search, a new prompt.\nThen compare with the result before, group by group.", pic: "A circle with three stops: change, test, compare. From there it goes back to change.", panel: scene("answers", 6) },
        { say: "And when a customer finds a mistake? Add this question to the test set, with its right page.\nThen test old and new again, so that both have the same list.", pic: "A fourth stop appears on the circle: add the mistake.", panel: scene("answers", 7) },
        { say: "And keep some questions aside. Never tune on them, and check them only at the end.\nOtherwise your score looks better than your search is.", pic: "Next to the circle stands a box of questions that are kept aside.", panel: scene("answers", 8) },
      ],
    },
    {
      id: "answers-ask", kind: "choice",
      ask: "Say that after a new prompt, only 40 of 50 answers are backed by their pages, and before it 46 were. Recall@3 is the same. Where do you look first?",
      options: ["At the search, because it may find the wrong pages now", "At the answers that fail now, and at the new prompt", "At the test questions, because they may be too easy"], ok: 1,
      miss: { 0: "Recall@3 is the same, and nobody changed the search.", 2: "The questions did not change. The prompt did." },
      hint: "What did the change touch?",
      then: ["Only the prompt changed. So read the answers that fail now, next to their pages, and see what the new prompt made the model do."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Same questions, before and after, group by group.",
      beats: [
        { say: "Let us follow one question through the whole assistant. This time it comes from the test set, so you know its right page.", pic: "The box “Test set” is marked, with the question about the earbuds and its right page.", pipe: stop("test"), panel: { p: "stop", title: `Right page: ${titleOf[data.questions[earbuds]!.page]}`, lines: [`“${data.questions[earbuds]!.question}”`] } },
        { say: "Both searches run, and fusion makes one list. The first test looks here: is the right page in the top 3?", pic: "The box “Fusion” is marked, with the rank of the right page.", pipe: stop("join"), panel: { p: "stop", title: titleOf[data.questions[earbuds]!.page]!, lines: [`Rank ${placeOf("position", earbuds)}, so recall@3 counts it`, `MRR: ${1 / placeOf("position", earbuds)} point`] } },
        { say: "The second test reads the answer.\n“30 days” fails here.", pic: "The box “Answer” is marked, with a wrong answer and what the page says.", pipe: stop("answer"), panel: { p: "stop", title: "The page says 14 days", lines: ["“You have 30 days to return them.”"] } },
        { say: "Change something, and send the same questions again.\nSo you see what got better or worse.", pic: "The box “Test set” is marked again. All other boxes on the way are done.", pipe: { show: tested, focus: "test", past: ride.slice(1) }, panel: { p: "stop", lines: ["The same questions, before and after", "Each group by itself"] } },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You know how to test a search fairly, before and after a change.\nNext, you calculate the scores by hand, see how far luck can move them, and build the test in Python.",
    },
    {
      id: "again", kind: "show", title: "Would other questions say the same?",
      keep: "Your questions are only some of all questions. With other ones, the scores would differ.",
      beats: [
        { say: `The old search found the right page for ${OLD.hits} of ${OLD.n} questions, and the new one for ${NEW.hits}.\nIs that enough to ship the new one? Not yet.`, pic: `Two scores side by side: ${OLD.hits} of ${OLD.n}, and ${NEW.hits} of ${NEW.n}.`, panel: scene("doubt", 0) },
        { say: `Your ${OLD.n} questions are only a few of all the questions that customers can ask.`, pic: `The ${OLD.n} questions are a small group inside a much larger cloud of questions.`, panel: scene("doubt", 1) },
        { say: `Say you had collected ${OLD.n} other ones. The searches are the same, but both scores can change.\nThis is luck: a score depends on which questions you got.`, pic: `A second group of ${OLD.n} questions in the same cloud.`, panel: scene("doubt", 2) },
        { say: "So a gap between two scores can come from the searches, or from luck.\nHow far can luck move a score? To find out, first calculate both scores by hand.", pic: "The two scores on one line, each with a question mark on both sides.", panel: scene("doubt", 3) },
      ],
    },
    {
      id: "by-hand", kind: "show", title: "Two scores by hand",
      keep: "Recall@3 counts the right pages in the top 3. MRR gives each rank its points, and takes the average.",
      beats: [
        { say: "Take four questions. The right page is at rank 1 for the first one, and at rank 3 for the second.\nFor the third, the search does not find it. For the fourth, it is at rank 2.", pic: "Four questions, each with the rank of the right page: 1, 3, not found, 2.", panel: scene("sums", 0) },
        { say: `Recall@3 only asks if the page is in the top 3. That is true for ${FOUND} of the ${PLACES.length} questions.\nSo recall@3 is ${FOUND} ÷ ${PLACES.length} = ${RECALL}.`, pic: `A tick next to ${FOUND} questions, and none next to the one without a page.`, panel: scene("sums", 1) },
        { say: "MRR gives points for the rank: 1 for rank 1, then 1/2 for rank 2, and 1/3 for rank 3.\nA page that is not found gets 0. Then take the average of the points over all questions.", pic: "A table of points: rank 1 gets 1, rank 2 gets 1/2, rank 3 gets 1/3, not found gets 0.", panel: scene("sums", 2) },
      ],
    },
    {
      id: "by-hand-ask", kind: "number",
      ask: "The ranks are 1, 3, not found and 2. What is the MRR? Give two decimal places.",
      value: Number(MRR.toFixed(2)), tolerance: 0.006,
      hint: "Add the points of the four questions. Then divide by the number of questions.",
      then: [`(${points}) ÷ ${PLACES.length} = ${MRR.toFixed(2)}. You divide by all ${PLACES.length} questions, also by the one without a page.`, "As a formula: MRR is the sum of 1 ÷ rank, divided by the number of questions.", "With four questions, one question moves recall@3 by 25 points."],
    },
    {
      id: "bag", kind: "show", title: "New tests from the same questions",
      keep: "Draw new tests from your own results, with repeats, and keep the middle 95% of their scores.",
      beats: [
        { say: "To see luck, you want many other sets of questions, and you have only one.\nSay your test has just five questions: four right, and one wrong.", pic: "A bag with five balls: four say right, and one says wrong.", panel: scene("draw", 0) },
        { say: "These results are your best picture of all questions: about 4 right in 5.\nSo you can draw new questions from them, as from a bag.", pic: "The same bag, with its share of right results: 4 in 5.", panel: scene("draw", 1) },
        { say: "Draw one result from the bag, write it down, and put it back.", pic: "One ball comes out, its result is written down, and it goes back.", panel: scene("draw", 2) },
        { say: "Do this five times. That is one new test of five questions.\nFor example: right, wrong, right, right, right.", pic: "Five results stand in a row: one new test.", panel: scene("draw", 3) },
        { say: "Because each result goes back, one can come twice, and another one not at all.\nSo one new test has 5 right, and another one only 3.", pic: "Three new tests under each other, with 5, 4 and 3 right results.", panel: scene("draw", 4) },
        { say: `Now make many such tests, say ${TRIES.toLocaleString("en-US")}. Then sort their scores from low to high.`, pic: "Many scores in a sorted row, from 1 right to 5 right.", panel: scene("draw", 5) },
        { say: "Now cut off the lowest 2.5% of this sorted row, and the highest 2.5%.\nWhat stays is the middle 95%.", pic: "A small part at each end is cut off, and the middle stays.", panel: scene("draw", 6) },
        { say: "5 of 5 is still in it, although it stands at the end.\nAbout 1 of 3 new tests gets it, so there are far more of them than 2.5%.", pic: "The part that stays still reaches the tests with 5 right.", panel: scene("draw", 6) },
      ],
    },
    {
      id: "bag-ask", kind: "choice",
      ask: "The bag holds 4 right and 1 wrong. Can a new test of five have 0 right?",
      options: ["No, because the bag holds 4 right results", "Yes, but very rarely", "Yes, about as often as 5 right"], ok: 1,
      miss: { 0: "Each result goes back. So the one “wrong” can come again and again.", 2: "5 right comes in about 1 of 3 tests. 0 right needs the “wrong” five times in a row." },
      hint: "What happens to a result after you draw it?",
      then: ["Each draw gets the “wrong” 1 time in 5. Five times in a row happens in about 3 of 10,000 tests."],
    },
    {
      id: "range", kind: "show", title: "A score has a range",
      keep: "A score stands with its confidence interval. More questions make the interval narrower.",
      beats: [
        { say: `For these five results, the middle 95% goes from ${BAG_LOW} of ${bag} to ${BAG_HIGH} of ${bag}.\nThis is called a 95% [[confidence-interval|confidence interval]]. Here it is ${(100 * BAG_LOW) / bag}% to ${(100 * BAG_HIGH) / bag}%.`, pic: `A line from 0% to 100%. A point stands at ${(100 * bagRight) / bag}%, and a band runs from ${(100 * BAG_LOW) / bag}% to ${(100 * BAG_HIGH) / bag}%.`, panel: scene("bounds", 0) },
        { say: "You found it by drawing from your own results, with repeats, many times.\nThis way has a name: the [[bootstrap|bootstrap]].", pic: "Three boxes in a row: draw new tests, sort their scores, keep the middle 95%.", panel: scene("bounds", 1) },
        { say: "The interval is about the score on all questions that customers can ask.\nWith many questions, about 95 of 100 intervals that are made this way contain that score.", pic: "The same point and band.", panel: scene("bounds", 0) },
        { say: `So your score of ${(100 * bagRight) / bag}% says little. On all questions, it could well be as low as ${(100 * BAG_LOW) / bag}%.\nFive questions are very few.`, pic: "The band again. It covers more than half of the line.", panel: scene("bounds", 2) },
        { say: `Now your own test. Draw ${DRAWS.toLocaleString("en-US")} new tests from the ${OLD.n} results of the old search.\nIts score is ${OLD.score}, and its interval is ${OLD.from} to ${OLD.to}.`, pic: `One point with its band: ${OLD.score}, from ${OLD.from} to ${OLD.to}.`, panel: scene("bounds", 3) },
        { say: `Do the same for the new search. Its score is ${NEW.score}, and its interval is ${NEW.from} to ${NEW.to}.`, pic: `A second band under the first: ${NEW.score}, from ${NEW.from} to ${NEW.to}.`, panel: scene("bounds", 4) },
        { say: `The two intervals share a part, from ${NEW.from} to ${OLD.to}.\nSo the intervals alone don’t show that the new search is better. They don’t show that it isn’t, either.`, pic: "The part that both bands share is marked.", panel: scene("bounds", 5) },
        { say: `How do you get a narrower interval? With more questions. Say ${TEN.hits} of ${TEN.n} are right.\nThen the interval is ${TEN.from} to ${TEN.to}.`, pic: `One wide band for ${TEN.hits} of ${TEN.n}.`, panel: scene("bounds", 6) },
        { say: `Now say ${HUNDRED.hits} of ${HUNDRED.n} are right. The score is the same, ${HUNDRED.score}.\nBut the interval is only ${HUNDRED.from} to ${HUNDRED.to}.`, pic: `Under the wide band, a narrow one for ${HUNDRED.hits} of ${HUNDRED.n}.`, panel: scene("bounds", 7) },
      ],
    },
    {
      id: "range-ask", kind: "choice",
      ask: "On 50 questions, the old search scores 80% and the new one 84%. A teammate says: “4 points better, ship it.” What do you say?",
      options: ["Yes, because 84% is higher than 80% on the same questions", "Not proven. 4 points are only 2 of 50 questions", "Run both again on the same 50 questions, to be sure of it"], ok: 1,
      miss: { 0: "Higher on these questions is not yet higher on all questions. Look at what changed.", 2: "The same questions give the same scores again, so you learn nothing new." },
      hint: "How many of the 50 questions are 4 points?",
      then: ["2 changes that both go the same way come up half the time with coins. So luck alone can easily do this."],
    },
    {
      id: "coin", kind: "show", title: "Look at what changed",
      keep: "Compare old and new question by question. Treat each changed question as a coin.",
      beats: [
        { say: "There is a sharper test than two intervals, because both searches got the same questions.\nSo you can compare them one question at a time.", pic: "A pair of results for each question: the old search above, the new one below.", panel: scene("flips", 0) },
        { say: "A question that both got right, or both wrong, says nothing about the difference.\nSo keep only the changed ones.", pic: "The pairs that are equal turn pale, and the changed ones stay.", panel: scene("flips", 1) },
        { say: `Take the plain questions. ${CHANGED.plain.better || "None"} got better, and ${CHANGED.plain.worse} got worse.\nThat looks bad. Can luck do it?`, pic: `${CHANGED.plain.worse} changed questions, all “worse”.`, panel: scene("flips", 2) },
        { say: "Say the new search were no better and no worse.\nThen each changed question could go either way, like a coin with “better” and “worse”.", pic: `${CHANGED.plain.worse} coins, each one still in the air: better or worse.`, panel: scene("flips", 3) },
        { say: `How often do all ${CHANGED.plain.worse} coins fall on “worse”? Each one does it half the time.\nSo it is 1/2 × 1/2 × 1/2 = 1/${2 ** CHANGED.plain.worse}.`, pic: `Three coins, all “worse”, with 1/2 under each and 1/${2 ** CHANGED.plain.worse} for the row.`, panel: scene("flips", 4) },
        { say: `But ${CHANGED.plain.worse} times “better” would surprise you just as much.\nSo count both sides: 2 × 1/${2 ** CHANGED.plain.worse} = ${oneSided(CHANGED.plain.worse)}.`, pic: `Two rows of three coins, one all “worse” and one all “better”. Together they have ${oneSided(CHANGED.plain.worse)}.`, panel: scene("flips", 5) },
      ],
    },
    {
      id: "coin-count-ask", kind: "choice",
      ask: "After a change, 10 questions got better and 9 got worse. With coins in mind, what do you say?",
      options: ["The change helped, because 10 is more than 9", "This does not show a difference, because coins split like this too", "The change did harm, because 9 questions now fail"], ok: 1,
      miss: { 0: "Throw 19 coins: one side always comes up 10 times or more.", 2: "9 got worse, but 10 got better. Coins do this all the time." },
      hint: "How would 19 coins fall?",
      then: ["With 19 coins, one side always comes up 10 times or more. So luck alone gives a split like this every time."],
    },
    {
      id: "pvalue", kind: "show", title: "How often would luck do this?",
      keep: "The p-value says how often luck alone would split the changed questions that clearly.",
      beats: [
        { say: `Back to the ${CHANGED.plain.worse} plain questions. Luck alone puts all ${CHANGED.plain.worse} coins on one side in 1 of ${1 / oneSided(CHANGED.plain.worse)} throws.\nThis probability has a name, the [[p-value|p-value]]. Here it is ${oneSided(CHANGED.plain.worse)}.`, pic: `Four throws of three coins. In one of them, all show the same side.`, panel: scene("flips", 6) },
        { say: "That is often. So the loss with plain questions may be real, or it may be luck.\nYou can’t tell yet.", pic: "The same four throws.", panel: scene("flips", 6) },
        { say: "What you just did is called the [[sign-test|sign test]].\nCount the questions that got better and worse, and ask what coins would do.", pic: "Three boxes in a row: count better and worse, think of coins, get the p-value.", panel: scene("flips", 7) },
        { say: `Now the codes: ${CHANGED.code.better} got better, and ${CHANGED.code.worse || "none"} got worse. So p = 2 × (1/2)⁸ = ${oneSided(CHANGED.code.better).toFixed(3)}.\nCoins do that in only 1 of ${1 / oneSided(CHANGED.code.better)} throws.`, pic: `${CHANGED.code.better} coins, all with “better” on top, and the number ${oneSided(CHANGED.code.better).toFixed(3)}.`, panel: scene("flips", 8) },
        { say: `People set a limit before the test, often 0.05. Below it, a result is [[significant|statistically significant]].\n${oneSided(CHANGED.code.better).toFixed(3)} is below it, so you can believe this gain.`, pic: `A line from 0 to 0.3 with the limit at 0.05. ${oneSided(CHANGED.code.better).toFixed(3)} is left of it, ${oneSided(CHANGED.plain.worse)} is right of it.`, panel: scene("flips", 9) },
        { say: `Now the whole set: ${moved.all.better} better and ${moved.all.worse} worse, so p = ${allP}.\nWith ${changed} coins, one side comes up ${moved.all.better} times or more in about 1 of ${uneven(changed, moved.all.better)} throws.`, pic: `Three rows: codes, plain questions and all questions, each with its changes and its p-value. Only the codes are below 0.05.`, panel: scene("flips", 10) },
        { say: "So the gain on codes is shown, and a gain for the whole set is not.\nIs that enough to ship the new search? Not from this test alone.", pic: "The same three rows. The rows for the codes and for all questions are marked.", panel: scene("flips", 12) },
        { say: "What do you do then? Look at each group, and use the mix that your customers ask.\nAdd more plain questions, and test again.", pic: "Four steps: look at each group, use your customers’ mix, add plain questions, test again.", panel: scene("flips", 11) },
      ],
    },
    {
      id: "coin-ask", kind: "number",
      ask: "After another change, 4 questions got better, and none got worse. What is the p-value of this sign test?",
      value: oneSided(4), tolerance: 0.006,
      hint: "Multiply 1/2 four times. Then count both sides.",
      then: ["2 × 1/16 = 0.125, so luck does this in 1 of 8 tries. That is above 0.05, so it is not statistically significant. In short: 2 × (1/2)ⁿ, when all n changed questions go the same way.", `With 5 or fewer changed questions, p can never be below 0.05: 5 of 5 gives ${oneSided(5).toFixed(4)}.`, "When the changes go both ways, use one call: `scipy.stats.binomtest(8, 11).pvalue` gives 0.23."],
    },
    {
      id: "full", kind: "show", title: "All codes found",
      keep: "The new search found every code in our test.",
      beats: [
        { say: `There is one more result to check. For the ${CODES.n} questions with a code, the new search put the right page in the top 3 every time.\nThat is ${CODES.score}.`, pic: `${CODES.n} boxes, one for each code question, all with a tick.`, panel: scene("certain", 0) },
        { say: `So put these ${CODES.n} results into the bag, as before. Every one of them says “right”.\nThen draw ${DRAWS.toLocaleString("en-US")} new tests and take the middle 95%.`, pic: `A bag with ${CODES.n} balls, and all say right.`, panel: scene("certain", 1) },
      ],
    },
    {
      id: "sure-ask", kind: "choice", guess: true,
      ask: `What confidence interval comes out for these ${CODES.n} results of ${CODES.n}?`,
      options: ["About 85% to 100%", "100% to 100%", "About 95% to 100%"], ok: 1, miss: {},
      hint: "Which results are in the bag?",
      then: [`Each of the ${DRAWS.toLocaleString("en-US")} new tests has ${CODES.n} of ${CODES.n} right. So the interval is ${CODES.from} to ${CODES.to}. But can you trust it?`],
    },
    {
      id: "sure", kind: "show", title: "An interval of 100% to 100%",
      keep: "When all results are right, the bootstrap gives 100% to 100%. A share of up to about 3 ÷ n can still fail, and more for other kinds of questions.",
      beats: [
        { say: "This interval looks like certainty, as if the search can never fail on a code.\nBut the bag holds only “right”, so no “wrong” can ever come out of it.", pic: `A bag with ${CODES.n} balls, and all say right. The band is only a point at 100%.`, panel: scene("certain", 2) },
        { say: "So the bootstrap fails when all results are the same.\nWith few questions, or near 0% and 100%, its interval is also too narrow.", pic: "The same bag with only right results.", panel: scene("certain", 2) },
        { say: "When all n results are right, use the [[rule-of-three|rule of three]]. Of all questions like these, a share of up to about 3 ÷ n can still fail.\nThis is a 95% limit too.", pic: "The rule: up to a share of 3 ÷ n can still fail, where n is the number of results, all right.", panel: scene("certain", 6) },
        { say: `Here that is 3 ÷ ${CODES.n}, or about ${Math.round(300 / CODES.n)}%.\nSo “${100 - Math.round(300 / CODES.n)}% to 100%” is a more honest interval.`, pic: `A band from ${100 - Math.round(300 / CODES.n)}% to 100%.`, panel: scene("certain", 7) },
        { say: `How can ${CODES.n} of ${CODES.n} hide failures? Say 1 in ${HIDDEN} such questions fails.\nThen ${CODES.n} right in a row still happen about 1 time in ${lucky}.`, pic: `7/8 multiplied by itself ${CODES.n} times is about 1/${lucky}.`, panel: scene("certain", 8) },
        { say: `And for other questions, it is worse. In the last lesson, customers typed “E781”, without the hyphen.\nBefore the repair, hybrid search found ${TYPED.hits} of ${TYPED.n}.`, pic: `Two rows of boxes. “E-781”: ${CODES.hits} of ${CODES.n} right. “E781” before the repair: ${TYPED.hits} right, and the others wrong.`, panel: scene("certain", 3) },
        { say: `After the repair, which cuts “E-781” into “e” and “781”, it finds ${REPAIRED} of ${TYPED.n}.\nThe search that you test here does not have this repair yet.`, pic: `A third row: after the repair, ${REPAIRED} of ${TYPED.n} are right.`, panel: scene("certain", 9) },
        { say: "Those questions were not in the bag, so no interval could know about them.\nEach interval, also the one with 3 ÷ n, is only about questions like yours.", pic: "The bag on one side. The questions without a hyphen lie outside of it.", panel: scene("certain", 4) },
        { say: "So be careful with an interval at 0% or 100%. Add questions of other kinds, such as codes typed in other ways.\nAnd say what you tested: all codes found, when they are typed as on the page.", pic: "The score of 100% gets a label: codes typed as on the page.", panel: scene("certain", 5) },
      ],
    },
    {
      id: "sure-use-ask", kind: "choice",
      ask: "All 60 test questions pass. Your manager asks how many questions like these can still fail. What do you say?",
      options: ["None, because even the low end of the interval is 100%", "Up to about 5% of them, by the rule of three", "Up to 3 of them, by the rule of three"], ok: 1,
      miss: { 0: "The bag holds only “right”, so the interval can’t show any failure.", 2: "The rule gives a share, 3 ÷ 60, and not a number of questions." },
      hint: "Work out 3 ÷ n for this test.",
      then: ["3 ÷ 60 is 0.05, so up to about 5%. And questions of other kinds can fail far more often."],
    },
    {
      id: "build", kind: "build", title: "Build the test",
      keep: "You wrote recall, MRR and a bootstrap confidence interval.",
      task: [
        "Now you write the test of this lesson. `scores(ranks, k)` gives recall@k and MRR. `score_range(marks)` gives the confidence interval of a score, where `marks` has a 1 for each right question and a 0 for each wrong one.",
        "`ranks` has the rank of the right page for each question, and 0 when the search did not find it.",
        "`measure_ranks` holds the real ranks from our tests, and this page loads it before your code runs. `measure_ranks[\"codes\"]` is the list for the code questions. `codes_typed` has the same codes typed as “E781”, and `plain` has the plain questions.",
      ],
      data: ["measure_ranks"],
      parts: [
        {
          title: "Right or not",
          say: "`ranks` has one number for each question: the rank of the right page, or 0 when it was not found. These lines give each question a 1 or a 0. A page counts when it was found, and is in the first `k`. What is the second condition?",
          code: "def hits(ranks, k=3):\n    marks = []\n    for rank in ranks:\n        if rank > 0 and ___:\n            marks.append(1)\n        else:\n            marks.append(0)\n    return marks\n",
          fill: ["rank <= k"], was: { place: "rank" },
          python: [
            { code: "def hits(ranks, k=3):", means: "This starts a function with the name `hits`. It takes the list `ranks` and a number `k`. If you give no `k`, it is 3." },
            { code: "marks = []", means: "This makes an empty list." },
            { code: "for rank in ranks:", means: "This repeats the lines under it, once for each number in the list. `rank` is that number." },
            { code: "if … and …:", means: "The next line runs only when both conditions are true. The line under `else:` runs in all other cases." },
            { code: "marks.append(1)", means: "This adds 1 to the end of the list `marks`." },
            { code: "return marks", means: "This gives the result back." },
          ],
          tests: [
            { why: "The four questions from this lesson", call: "hits([1, 3, 0, 2])", want: "[1, 1, 0, 1]" },
            { why: "With k = 5, rank 5 counts too", call: "hits([1, 3, 0, 5], 5)", want: "[1, 1, 0, 1]" },
            { why: "Rank 4 is not in the top 3", call: "hits([2, 4, 0, 3])", want: "[1, 0, 0, 1]" },
          ],
          hint: "For recall@3, rank 3 counts, and rank 4 does not. Here, the limit is `k`.",
        },
        {
          title: "The two scores",
          say: "Recall@k is the average of these marks. MRR is the average of the points for the ranks, and a page that was not found adds nothing. How many points does one `rank` give?",
          code: "def scores(ranks, k=3):\n    points = 0\n    for rank in ranks:\n        if rank > 0:\n            points = points + ___\n    total = len(ranks)\n    recall = sum(hits(ranks, k)) / total\n    return recall, points / total\n",
          fill: ["1 / rank"], was: { place: "rank" },
          python: [
            { code: "total = len(ranks)", means: "`len` counts how many numbers the list has." },
            { code: "sum(hits(ranks, k))", means: "`sum` adds all numbers of a list. Here, it counts the right questions." },
            { code: "return recall, points / total", means: "This gives back two results together: first recall, then MRR." },
          ],
          tests: [
            { why: "The sum that you did by hand", call: "scores([1, 3, 0, 2])", want: "(0.75, 0.4583)", near: 0.001 },
            { why: "Two pages at rank 1, and one not found", call: "scores([1, 1, 0])", want: "(0.6667, 0.6667)", near: 0.001 },
          ],
          hint: "By hand, rank 2 gave 1/2, and rank 3 gave 1/3.",
        },
        {
          title: "One new test",
          say: "Now the bag. `rng` is a helper that draws by luck. These lines draw from `marks`, put each result back, and give the share of right ones. How many results do they draw?",
          code: "from random import Random\n\ndef draw(marks, rng):\n    size = len(marks)\n    drawn = rng.choices(marks, k=___)\n    return sum(drawn) / size\n",
          fill: ["size"],
          python: [
            { code: "from random import Random", means: "This gets the helper for drawing. It comes with Python." },
            { code: "rng.choices(marks, k=…)", means: "This draws from the list `marks`, as many times as `k` says. Each result goes back before the next draw." },
          ],
          tests: [
            { why: "A bag with only right results, five of them", call: "draw([1, 1, 1, 1, 1], Random(1))", want: "1.0" },
            { why: "The same with eight of them", call: "draw([1, 1, 1, 1, 1, 1, 1, 1], Random(1))", want: "1.0" },
          ],
          hint: "With five results in the bag, you drew five times.",
        },
        {
          title: "The confidence interval",
          say: "You draw many new tests and sort their scores. Then you cut the same share off both ends, so that the middle 95% stays. Which share do you cut at each end? Write it as a number: 10% is 0.1.",
          code: "def score_range(marks, rounds=10000, seed=1):\n    rng = Random(seed)\n    results = []\n    for i in range(rounds):\n        results.append(draw(marks, rng))\n    results.sort()\n    cut = int(rounds * ___)\n    return results[cut], results[-1 - cut]\n",
          fill: ["0.025"],
          python: [
            { code: "rng = Random(seed)", means: "With the same `seed`, the helper draws the same results each time. So your test gives the same interval on each run." },
            { code: "for i in range(rounds):", means: "This repeats the line under it `rounds` times." },
            { code: "results.sort()", means: "This puts the scores in order, from low to high." },
            { code: "int(…)", means: "This drops everything after the point, so that we get a whole number." },
            { code: "results[cut], results[-1 - cut]", means: "The first is the score after the `cut` lowest ones. The second is the same distance from the high end." },
          ],
          tests: [
            { why: "The five results from this lesson", call: "score_range([1, 1, 1, 1, 0])", want: "(0.4, 1.0)" },
            { why: "The old search: 29 of 38", call: "score_range([1] * 29 + [0] * 9)", want: "(0.6316, 0.8947)", near: 0.001 },
          ],
          hint: "You cut 25 of 1,000 scores at each end.",
        },
      ],
      play: [rangeLine("codes"), rangeLine("codes_typed"), rangeLine("plain")].join("\n"),
      starter: "from random import Random\n\ndef scores(ranks, k=3):\n    # recall at k, and MRR\n    pass\n\ndef score_range(marks, rounds=10000, seed=1):\n    # the low and the high end of the middle 95%\n    pass\n",
      tests: [
        { why: "The sum from this lesson", call: "scores([1, 3, 0, 2])", want: "(0.75, 0.4583)", near: 0.001 },
        { why: "With k = 5, more questions count, and MRR keeps its rule", call: "scores([1, 3, 0, 5], 5)", want: "(0.75, 0.3833)", near: 0.001 },
        { why: "The five results from this lesson", call: "score_range([1, 1, 1, 1, 0])", want: "(0.4, 1.0)" },
        { why: "The old search: 29 of 38", call: "score_range([1] * 29 + [0] * 9)", want: "(0.6316, 0.8947)", near: 0.03 },
        { why: "When all results are right, every new test is right too", call: "score_range([1] * 24)", want: "(1.0, 1.0)" },
      ],
      hints: [
        "For recall, count the ranks from 1 to `k`. A 0 means “not found”, so never divide by it.",
        "One new test is `rng.choices(marks, k=len(marks))`, with `rng = Random(seed)`. Take its average.",
        "Make `rounds` averages and sort them. Then take the two that are 2.5% from each end.",
      ],
      solution: "from random import Random\n\ndef hits(ranks, k=3):\n    marks = []\n    for rank in ranks:\n        if rank > 0 and rank <= k:\n            marks.append(1)\n        else:\n            marks.append(0)\n    return marks\n\ndef scores(ranks, k=3):\n    points = 0\n    for rank in ranks:\n        if rank > 0:\n            points = points + 1 / rank\n    total = len(ranks)\n    recall = sum(hits(ranks, k)) / total\n    return recall, points / total\n\ndef draw(marks, rng):\n    size = len(marks)\n    drawn = rng.choices(marks, k=size)\n    return sum(drawn) / size\n\ndef score_range(marks, rounds=10000, seed=1):\n    rng = Random(seed)\n    results = []\n    for i in range(rounds):\n        results.append(draw(marks, rng))\n    results.sort()\n    cut = int(rounds * 0.025)\n    return results[cut], results[-1 - cut]\n",
      then: [
        `The first line is for the codes, typed as on the page: ${CODES.from} to ${CODES.to}. The second is for the same codes typed as “E781”: ${TYPED.from} to ${TYPED.to}. The third is for the plain questions: ${PLAIN.from} to ${PLAIN.to}.`,
        `These are ranks of hybrid search before the repair. After it, hybrid search finds ${REPAIRED} of ${TYPED.n} codes typed as “E781”.`,
        "The interval for the codes is too good: with 24 of 24, a share of up to about 3 ÷ 24 can still fail. Which of the three counts for Deskly depends on what its customers ask, and how they type.",
      ],
    },
  ],
  links: [
    { title: "Stop using LGTM@Few as a metric", from: "Jason Liu", url: "https://jxnl.co/writing/2024/02/05/when-to-lgtm-at-k/", type: "Article", length: "10 min", level: "Easy", why: "Recall, MRR and other scores, and a simple loop: measure, change, measure.", part: "From “Simple Metrics” to the part on MRR", ask: "Why can a system with high recall still not be useful?" },
    { title: "Creating Confidence Intervals for Machine Learning Classifiers", from: "Sebastian Raschka", url: "https://sebastianraschka.com/blog/2022/confidence-intervals-for-ml.html", type: "Article", length: "10 min", level: "Medium", why: "A confidence interval from a formula, and one from the bootstrap.", part: "“Method 1” and “Method 3”. You can skip the code that trains the model", ask: "His first interval ends above 1.0. What is wrong with that?" },
    { title: "A Comparison of Statistical Significance Tests for Information Retrieval Evaluation", from: "Smucker and others", url: "https://ciir-publications.cs.umass.edu/pub/web/getpdf.php?id=744", type: "Paper", length: "20 min", level: "Hard", why: "Which test to use when a score can have many values, such as MRR. The paper advises against the sign test there. Our results are only right or wrong.", part: "Parts 2.1 and 2.3, and the conclusion", ask: "What does the sign test throw away?" },
  ],
  sources: [
    { title: "Bootstrapping (statistics)", from: "Wikipedia", url: "https://en.wikipedia.org/wiki/Bootstrapping_(statistics)", year: 2026, backs: "The results that you have stand in for all questions, and you draw from them again, with repeats. With small samples, the interval can be too narrow." },
    { title: "scipy.stats.binomtest", from: "SciPy", url: "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.binomtest.html", year: 2026, backs: "One call gives the p-value of the sign test, also when the changes go both ways. It counts both sides unless you say otherwise." },
    { title: "Rule of three (statistics)", from: "Wikipedia", url: "https://en.wikipedia.org/wiki/Rule_of_three_(statistics)", year: 2026, backs: "When all n results are right, up to about 3 ÷ n can still fail, with 95% confidence." },
    { title: "Demystifying evals for AI agents", from: "Anthropic", url: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents", year: 2026, backs: "20 to 50 tasks from real failures are a good start, and small tests show only large changes." },
    { title: "Develop a RAG solution: preparation phase", from: "Azure Architecture Center", url: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-preparation-phase", year: 2026, backs: "Collect real questions from customers, for example from the help desk." },
    { title: "Search metrics", from: "DataTalksClub", url: "https://datatalks.club/courses/llm-zoomcamp/04-evaluation/05-search-metrics", year: 2026, backs: "With one right page for each question, recall@k and hit rate are the same score." },
    { title: "The TREC-8 Question Answering Track Report", from: "Ellen Voorhees, NIST", url: "https://trec.nist.gov/pubs/trec8/papers/qa_report.pdf", year: 1999, backs: "MRR: the average of 1, 1/2, 1/3 and so on, and 0 when nothing right is found." },
    { title: "Ragas: Automated Evaluation of Retrieval Augmented Generation", from: "Es and others", url: "https://arxiv.org/abs/2309.15217", year: 2023, backs: "Faithfulness asks if every claim in the answer follows from the text that the model was given." },
    { title: "Judging LLM-as-a-Judge", from: "Zheng and others", url: "https://arxiv.org/abs/2306.05685", year: 2023, backs: "A strong model can grade many answers. It mostly agrees with people, but it has weak spots." },
    { title: "Creating Confidence Intervals for Machine Learning Classifiers", from: "Sebastian Raschka", url: "https://sebastianraschka.com/blog/2022/confidence-intervals-for-ml.html", year: 2022, backs: "Keep the system fixed, draw again from the test results, and take the middle 95% of the scores as the confidence interval." },
    { title: "Binomial proportion confidence interval", from: "Wikipedia", url: "https://en.wikipedia.org/wiki/Binomial_proportion_confidence_interval", year: 2026, backs: "The simple formula for a confidence interval has no width at 0% and 100%, which wrongly looks certain." },
    { title: "A Comparison of Statistical Significance Tests for Information Retrieval Evaluation", from: "Smucker and others", url: "https://ciir-publications.cs.umass.edu/pub/web/getpdf.php?id=744", year: 2007, backs: "A test must separate real gains from luck. The sign test keeps only the direction of each change." },
  ],
};
