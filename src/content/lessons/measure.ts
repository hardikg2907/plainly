import model from "../../data/model.json";
import { BAG, BAG_HIGH, BAG_LOW, CHANGED, CODES, DRAWS, FOUND, HUNDRED, MRR, NEW, OLD, PLACES, PLAIN, RECALL, TEN, TYPED } from "../../lesson/scenes/measure-deep.data";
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
const codesFirst = data.questions.filter((q, i) => q.kind === "code" && placeOf("position", i) === 1 && placeOf("meaning", i) !== 1).length;

/** The number of customers in 10 who must ask about a code before the new search has the higher score. */
const wins = Array.from({ length: 11 }, (_, i) => i).find((i) => traffic(j, i / 10) > traffic(m, i / 10))!;

const tested: NodeId[] = ["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer", "test"];
const ride: NodeId[] = ["test", "question", "meaning", "keyword", "join", "prompt", "model", "answer"];
/** The chance that `n` coins all show one side, whichever side it is. */
const oneSided = (n: number) => 2 * 0.5 ** n;
/** The line of Python that prints the range of one saved list of ranks. */
const rangeLine = (name: string) => `print(score_range(hits(measure_ranks["${name}"])))`;
const bag = BAG.length, bagRight = BAG.filter(Boolean).length;
/** Draws in the small example, and the part of them that is cut at each end. */
const TRIES = 1000, CUT = 0.025;
const points = PLACES.map((p) => (p === 0 ? "0" : p === 1 ? "1" : `1/${p}`)).join(" + ");
const marks = PLACES.map((p) => (p > 0 && p <= 3 ? 1 : 0)).join(" + ");
/** The test question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: tested, focus: at, past: ride.slice(0, ride.indexOf(at)) });

export const measure: Lesson = {
  id: "measure", chapter: "search", title: "Measuring search quality", line: "Prove that a change made search better", minutes: 30, question: "measure",
  see: "Why a higher score is not yet a proof, how to calculate a score and its range by hand, and how to test what changed.",
  builds: "A test runner in Python: recall, MRR and a range for each score.",
  steps: [
    {
      id: "ask", kind: "show", title: "“How do you know?”",
      keep: "Use a fixed test set: real questions, each with its right page.",
      beats: [
        { say: "In the last lesson, we built [[hybrid|hybrid search]]. Now you want to use this new search for all customers.\nSo you show your team three questions where it puts the right page at [[rank|rank]] 1.", pic: "Three questions with error codes. The new search has the right page at rank 1 for each.", panel: scene("examples", 0) },
        { say: "A colleague asks: “How do you know that it is better?”\nThen they show you three questions where the old one, vector search alone, does the same.", pic: "Three other questions appear next to them. Here, the old search has the right page at rank 1.", panel: scene("examples", 1) },
        { say: "Who is right? We can’t say. Each of you chose the questions that fit.\nYou can find a few good examples for almost every search, so they prove very little.", pic: "The same two lists, side by side.", panel: scene("examples", 1) },
        { say: "So we need questions that nobody chose for one of the searches.\nThe best ones come from real customers, for example from the messages to the help desk.", pic: "A list with three questions. Next to each one is an empty place for the right page.", panel: scene("examples", 2) },
        { say: "But how do we see if a search did well? For this, we must know the right page.\nSo a person writes it next to each question.", pic: "The right pages appear, one after another.", panel: scene("examples", 3) },
        { say: "This list is called a [[test-set|test set]]. Running it is called an [[eval]], short for evaluation.\nThe old and the new search get the same questions, so neither wins only because its questions were easier.", pic: "The diagram of the assistant has a new box: “Test set”.", pipe: { show: tested, focus: "test" } },
      ],
    },
    {
      id: "ask-ask", kind: "choice",
      ask: "You want to test the search of a library. Which list do you use?",
      options: ["20 questions that the new search answers well", "40 questions from readers, each with the right book", "40 questions from readers, without the right books"], ok: 1,
      miss: { 0: "Then the new search wins before the test begins.", 2: "Without the right book, you can’t say if a result is right." },
      hint: "Our test set has two columns.",
      then: ["Real questions keep the test fair, and the right books make it possible to count. 30 to 50 questions are a good start. So few show only large changes, but you can still check each one by hand."],
    },
    {
      id: "count", kind: "show", title: "Count how often it works",
      keep: "Recall@3 counts how often the right page is in the top 3. MRR also looks at its rank.",
      beats: [
        { say: "Let us test one question. Only the [[top-results|top 3]] chunks go to the model.\nSo we ask: is the right page in the top 3? Here it is, so this question counts.", pic: "The parcel question and five ranks. The right page is at rank 1, and it counts.", panel: scene("run", 0) },
        { say: `Now the question about the broken lamp. Its right page is only at rank ${placeOf("meaning", 5)}.\nThe model gets no chunk of this page, so the question does not count.`, pic: `A second question. Its right page is at rank ${placeOf("meaning", 5)}, and it does not count.`, panel: scene("run", 1) },
        { say: `We do this with all ${m.all.n} questions. The old search gets ${m.all.hits} right. This score is [[recall|recall@3]], for the top 3.\n[[precision|Precision@k]] asks another thing: what share of the top k is right.`, pic: `${m.all.n} boxes, one for each question. ${m.all.hits} have a tick.`, panel: scene("run", 2) },
        { say: `Then the new search gets the same ${j.all.n} questions, and ${j.all.hits} are right.\nThat is ${j.all.hits - m.all.hits} more. But is it the same ${m.all.hits} and ${j.all.hits - m.all.hits} new ones?`, pic: `A second row of boxes under the first one, with ${j.all.hits} ticks. The same question stands in the same column.`, panel: scene("run", 3) },
        { say: `No. Let us look only at the questions that changed.\n${moved.all.better} got better, but ${moved.all.worse} got worse. A question that worked before and fails now is a [[regression]].`, pic: `Only the ${changed} columns that changed stay strong. In ${moved.all.better} the tick is new, and in ${moved.all.worse} it is gone.`, panel: scene("run", 4) },
        { say: `Is ${moved.all.better} against ${moved.all.worse} a proof? Luck can do this too. Throw ${changed} coins: in about 1 of ${uneven(changed, moved.all.better)} tries, one side comes up ${moved.all.better} times or more.\nSo we can’t be sure yet. The test is small.`, pic: `Two rows of ${changed}. The questions: ${moved.all.better} better, ${moved.all.worse} worse. One try with coins: ${moved.all.better} of one side, ${moved.all.worse} of the other.`, panel: scene("run", 5) },
        { say: "There is something else that recall@3 does not show. Rank 1 and rank 3 count the same.\nSo a second score gives points for the rank. Rank 1 gets 1 point, rank 2 gets 1/2, rank 3 gets 1/3.", pic: "Bars for the points: 1, 1/2, 1/3, 1/4, and 0 when the page is not found.", panel: scene("run", 6) },
        { say: `These points, 1 ÷ rank, have an average called [[mrr|MRR]], mean reciprocal rank. It goes from ${mrr("meaning").toFixed(2)} to ${mrr("position").toFixed(2)}.\nThe codes did this: for ${codesFirst} of them, the right page moved up to rank 1.`, pic: `Two bars: ${mrr("meaning").toFixed(2)} for the old search, and ${mrr("position").toFixed(2)} for the new one.`, panel: scene("run", 7) },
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
      id: "total", kind: "show", title: "A total can hide a group",
      keep: "Look at each group, and make the test set look like real use.",
      beats: [
        { say: `Let us write recall@3 in percent. The old search gets ${share(m.all)}, and the new one ${share(j.all)}. (Its MRR is also ${mrr("position").toFixed(2)}, but that is a coincidence.)\nThat looks like a clear win. But a total can hide something.`, pic: "Two bars. The new search has the longer one.", panel: scene("mix", 0) },
        { say: `We know this from the last lesson. With codes, the new search went up, from ${m.code.hits} to ${j.code.hits}.\nWith plain questions, it went down, from ${m.plain.hits} to ${j.plain.hits}. So few can be luck, but the total does not even show it.`, pic: `Two pairs of bars. Codes: ${m.code.hits} and ${j.code.hits} of ${m.code.n}. Plain questions: ${m.plain.hits} and ${j.plain.hits} of ${m.plain.n}.`, panel: scene("mix", 1) },
        { say: `The total has one more problem. ${m.code.n} of our ${m.all.n} test questions are about codes, so codes decide most of it.\nBut this is only the mix of our list. We chose it ourselves.`, pic: `The two bars again. Under them are ${m.all.n} boxes, one for each test question: ${m.code.n} codes and ${m.plain.n} plain ones.`, panel: scene("mix", 3) },
        { say: "Real customers can have another mix. Let us say that only 1 of 10 asks about a code, and 9 ask something plain.\nSo here we count people, and not the questions on our list.", pic: "Ten people appear under the boxes. One of them is marked, because this one asks about a code.", panel: scene("mix", 4) },
        { say: `Now we count again for these ten people. The score of each group stays the same, but plain questions count much more.\nThe old search gets ${pct(traffic(m, 0.1))}, and the new one only ${pct(traffic(j, 0.1))}.`, pic: "The bars move. Now the old search has the longer one.", panel: scene("mix", 5) },
        { say: "So the same two searches can win or lose, and only the customers are different.\nMove the slider. When does the new search win?", pic: "A slider for the number of customers who ask about a code, from 0 to 10. The people and the two bars follow it.", panel: scene("mix", 6) },
        { say: `It wins when ${wins} or more of 10 ask about a code. So first find out what your customers ask.\nThen look at each group by itself. Our plain group needs more questions, because ${m.plain.n} are too few.`, pic: `The ${m.plain.n} plain questions as boxes, and many empty boxes after them.`, panel: scene("mix", 7) },
      ],
    },
    {
      id: "total-ask", kind: "choice",
      ask: "Deskly opens a second chat for repair shops. It uses the same help pages, but there 8 of 10 questions have a code. Which search is better for this chat?",
      options: ["The old one, because it looked better for the customers", "The new one, because it is better at codes", "Nobody can say, before the whole test runs again"], ok: 1,
      miss: { 0: "It looked better there because few customers ask about codes. Repair shops often do.", 2: "The pages are the same, and each group is measured. Only the mix is new." },
      hint: "Which search was better at codes, and how many codes are there now?",
      then: [`With 8 codes in 10 questions, the new search gets ${pct(traffic(j, 0.8))}, and the old one ${pct(traffic(m, 0.8))}.`],
    },
    {
      id: "answers", kind: "show", title: "Test the answers too",
      keep: "Search and answers can fail alone, so test both after every change.",
      beats: [
        { say: "Now we can test the search. But does the right page also give the right answer?\nRemember the earbuds. The page says 14 days, and it was in the prompt.", pic: "The prompt with the refund page and the question about the earbuds. “14 days” is marked.", panel: scene("answers", 0) },
        { say: `Still, ${model.page["30 days"]} of ${model.runs} answers said 30 days. The search did its job, and these answers were wrong.\nRecall@3 and MRR can’t see this, because they look only at the pages.`, pic: `${model.page["14 days"]} dots stand at 14 days, and ${model.page["30 days"]} at 30 days.`, panel: scene("answers", 1) },
        { say: "So we need a second test, and this one reads the answers. It asks: does the page back up every claim?\nThis is called [[faithfulness]]. Our answer fails.", pic: "The answer says 30 days for the earbuds. The page says 14 days for them. The answer gets a stamp: the page says something else.", panel: scene("answers", 2) },
        { say: "Who reads all these answers? A person can read some, and a second model, an LLM judge, can check many.\nThe judge makes mistakes too, so a person still looks at some of its checks.", pic: "Two rows of answers. A person has checked a few, and an LLM judge has checked all.", panel: scene("answers", 3) },
        { say: "When do we run the two tests? After every change: other chunks, another search, a new prompt.\nThen we compare with the result before, group by group.", pic: "A circle with three stops: change, test, compare. From there it goes back to change.", panel: scene("answers", 4) },
        { say: "And when a customer finds a mistake? We add this question to the test set, with its right page.\nThen we test old and new again, so that both have the same list.", pic: "A fourth stop appears on the circle: add the mistake.", panel: scene("answers", 5) },
      ],
    },
    {
      id: "answers-ask", kind: "choice",
      ask: "The right page is at rank 1, but the answer names a wrong price. Which test finds this mistake?",
      options: ["Recall@3, which looks at the top 3 pages", "MRR, which looks at the rank of the right page", "A test that compares the answer with the page"], ok: 2,
      miss: { 0: "The page is in the top 3, so recall@3 says that all is well.", 1: "The page has rank 1, so it gets the full point." },
      hint: "Which of these tests reads the answer?",
      then: ["Search did its work, and the model misread the page. Only a test that reads the answers can see it."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Same questions, before and after, group by group.",
      beats: [
        { say: "Let us follow one question through the whole assistant. This time it comes from the test set, so we know its right page.", pic: "The box “Test set” is marked, with the question about the earbuds and its right page.", pipe: stop("test"), panel: { p: "stop", title: `Right page: ${titleOf[data.questions[earbuds]!.page]}`, lines: [`“${data.questions[earbuds]!.question}”`] } },
        { say: "Both searches run, and fusion makes one list. Here we test the search: is the right page in the top 3, and at which rank?", pic: "The box “Fusion” is marked, with the rank of the right page.", pipe: stop("join"), panel: { p: "stop", title: titleOf[data.questions[earbuds]!.page]!, lines: [`Rank ${placeOf("position", earbuds)}, so recall@3 counts it`, `MRR: ${1 / placeOf("position", earbuds)} point`] } },
        { say: "The top 3 chunks go into the prompt, the same as for a real customer.", pic: "The box “Prompt” is marked. It holds three chunks and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: ["The top 3 chunks", "“I opened the earbuds …”"] } },
        { say: "The model reads them and writes. The test of the search can’t see what happens here.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads three chunks and the question"] } },
        { say: "So we test the answer too. If it says 30 days, it fails, although the search did its job.", pic: "The box “Answer” is marked, with a wrong answer and what the page says.", pipe: stop("answer"), panel: { p: "stop", title: "The page says 14 days", lines: ["“You have 30 days to return them.”"] } },
        { say: "Then we change something, and all the same questions go through again. So we see what got better, and what got worse.", pic: "The box “Test set” is marked again. All other boxes on the way are done.", pipe: { show: tested, focus: "test", past: ride.slice(1) }, panel: { p: "stop", lines: ["The same questions, before and after", "Each group by itself"] } },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You know how to test a search fairly, before and after a change.\nNext, you calculate the scores by hand, see how far luck can move them, and build the test in Python.",
    },
    {
      id: "again", kind: "show", title: "Would other questions say the same?",
      keep: "Our questions are only some of all questions. With other ones, the scores would differ.",
      beats: [
        { say: `In our test, the old search found ${OLD.hits} of ${OLD.n} pages, and the new one ${NEW.hits}. ${NEW.hits} is more than ${OLD.hits}.\nSo do we know that the new search is better? Not yet.`, pic: `Two scores side by side: ${OLD.hits} of ${OLD.n}, and ${NEW.hits} of ${NEW.n}.`, panel: scene("doubt", 0) },
        { say: `Our ${OLD.n} questions are only a few of all the questions that customers can ask.\nWith ${OLD.n} other questions, both scores would be different, although the two searches stay the same.`, pic: `The ${OLD.n} questions are a small group inside a much larger cloud of questions.`, panel: scene("doubt", 1) },
        { say: "So a gap between two scores can come from the searches, or from the questions that we happened to have.\nHow far can a score move by itself? To find out, we first calculate both scores by hand.", pic: "One score on a line, with a question mark on each side of it.", panel: scene("doubt", 2) },
      ],
    },
    {
      id: "by-hand", kind: "show", title: "Two scores by hand",
      keep: "Recall@3 counts the right pages in the top 3. MRR gives each rank its points, and takes the average.",
      beats: [
        { say: "Take four made-up questions. The right page is at rank 1 for the first one, and at rank 3 for the second.\nFor the third, the search does not find it. For the fourth, it is at rank 2.", pic: "Four questions, each with the rank of the right page: 1, 3, not found, 2.", panel: scene("sums", 0) },
        { say: `Recall@3 only asks if the page is in the top 3. That is true for ${FOUND} of the ${PLACES.length} questions.\nSo recall@3 is ${FOUND} ÷ ${PLACES.length} = ${RECALL}.`, pic: `A tick next to ${FOUND} questions, and none next to the one without a page.`, panel: scene("sums", 1) },
        { say: "MRR gives points for the rank: 1 for rank 1, then 1/2 for rank 2, and 1/3 for rank 3.\nA page that is not found gets 0. Then we take the average of the points over all questions.", pic: "A table of points: rank 1 gets 1, rank 2 gets 1/2, rank 3 gets 1/3, not found gets 0.", panel: scene("sums", 2) },
      ],
    },
    {
      id: "by-hand-ask", kind: "number",
      ask: "The ranks are 1, 3, not found and 2. What is the MRR? Give two decimal places.",
      value: Number(MRR.toFixed(2)), tolerance: 0.006,
      hint: "Add the points of the four questions. Then divide by the number of questions.",
      then: [`(${points}) ÷ ${PLACES.length} = ${MRR.toFixed(2)}. We divide by all ${PLACES.length} questions, also by the one without a page.`],
    },
    {
      id: "formula", kind: "show", title: "The same as formulas",
      keep: "Both scores are an average over the questions.",
      beats: [
        { say: `You have just used the formula: MRR = the sum of 1 ÷ rank, divided by the number of questions.\nWith your numbers, that is (${points}) ÷ ${PLACES.length}. A page that is not found adds 0.`, pic: `The formula for MRR, with (${points}) under the sum and ${PLACES.length} under the number of questions.`, panel: scene("sums", 3) },
        { say: `Recall@3 is an average too, where each question counts 1 or 0: (${marks}) ÷ ${PLACES.length}.\nSo with four questions, one question moves the score by 25 points.`, pic: `The formula for recall@3, with (${marks}) ÷ ${PLACES.length} under it.`, panel: scene("sums", 4) },
      ],
    },
    {
      id: "bag", kind: "show", title: "New tests from the same questions",
      keep: "Draw new tests from your own results, with repeats, and keep the middle 95% of their scores.",
      beats: [
        { say: "How far can a score move with other questions? We have no others, but we can use ours in a new way.\nTake five made-up results: four right, and one wrong.", pic: "A bag with five balls: four say right, and one says wrong.", panel: scene("draw", 0) },
        { say: "Draw one result from the bag, write it down, and put it back. Do this five times.\nThat is one new test, for example: right, wrong, right, right, right.", pic: "One ball comes out, its result is written down, and it goes back. Five results stand in a row.", panel: scene("draw", 1) },
        { say: "Because each result goes back, one can come twice, and another one not at all.\nSo a new test can have five right, or only three. It is like a different mix of customers.", pic: "Three new tests under each other, with 5, 4 and 3 right results.", panel: scene("draw", 2) },
        { say: `Now do this many times, say ${TRIES.toLocaleString("en-US")} times, and sort the scores from low to high.\nCut off the lowest 2.5% and the highest 2.5%. What stays is the middle 95%.`, pic: "Many scores in a sorted row. A small part at each end is cut off, and the middle stays.", panel: scene("draw", 3) },
      ],
    },
    {
      id: "bag-ask", kind: "number",
      ask: `You draw ${TRIES.toLocaleString("en-US")} new tests. How many scores do you cut off at each end?`,
      value: TRIES * CUT, tolerance: 0,
      hint: `First find 1% of ${TRIES.toLocaleString("en-US")}.`,
      then: [`2.5% of ${TRIES.toLocaleString("en-US")} is ${TRIES * CUT}. So you drop the ${TRIES * CUT} lowest and the ${TRIES * CUT} highest scores, and ${TRIES * (1 - 2 * CUT)} stay.`],
    },
    {
      id: "range", kind: "show", title: "A score has a range",
      keep: "A score stands with its confidence interval. More questions make the interval narrower.",
      beats: [
        { say: `For our five results, the middle 95% runs from ${BAG_LOW} of ${bag} to ${BAG_HIGH} of ${bag}.\nSo ${bagRight} of ${bag} gets a 95% [[confidence-interval|confidence interval]] of ${(100 * BAG_LOW) / bag}% to ${(100 * BAG_HIGH) / bag}%, found by the [[bootstrap|bootstrap]].`, pic: `A line from 0% to 100%. A point stands at ${(100 * bagRight) / bag}%, and a band runs from ${(100 * BAG_LOW) / bag}% to ${(100 * BAG_HIGH) / bag}%.`, panel: scene("bounds", 0) },
        { say: `Now our real results. We drew ${DRAWS.toLocaleString("en-US")} new tests for each search.\nThe old one has ${OLD.score}, with an interval of ${OLD.from} to ${OLD.to}. The new one has ${NEW.score}, with ${NEW.from} to ${NEW.to}.`, pic: `Two points with their bands: ${OLD.score} from ${OLD.from} to ${OLD.to}, and ${NEW.score} from ${NEW.from} to ${NEW.to}.`, panel: scene("bounds", 1) },
        { say: `The two intervals share a part, from ${NEW.from} to ${OLD.to}.\nSo the intervals alone don’t show that the new search is better. They don’t show that it isn’t, either.`, pic: "The part that both bands share is marked.", panel: scene("bounds", 2) },
        { say: `More questions give a narrower interval. Take two made-up tests with the same score: ${TEN.hits} of ${TEN.n}, and ${HUNDRED.hits} of ${HUNDRED.n}.\nThe first has an interval of ${TEN.from} to ${TEN.to}, the second of ${HUNDRED.from} to ${HUNDRED.to}.`, pic: `Two bands around ${TEN.score}. The one for ${TEN.n} questions is wide, the one for ${HUNDRED.n} is narrow.`, panel: scene("bounds", 3) },
      ],
    },
    {
      id: "range-ask", kind: "choice",
      ask: "A teammate says: “The new search found 9 of 10, so it finds 90% of all questions.” What do you say?",
      options: ["Yes, because 9 of 10 is exactly 90%", "Run the same 10 questions again, to make sure of the score", "10 questions leave the score very unsure, so collect more"], ok: 2,
      miss: { 0: "That is true for these 10 questions. With other questions, the score can be much lower.", 1: "The same questions give the same score again, so you learn nothing new." },
      hint: "How wide was the confidence interval with 10 questions?",
      then: ["The score is true for these questions only. A test of 10 questions can show a very large change, and not much more."],
    },
    {
      id: "coin", kind: "show", title: "Look at what changed",
      keep: "Compare old and new question by question. The p-value says how often luck alone would split the changed ones that clearly.",
      beats: [
        { say: "There is a sharper test than two intervals, because both searches got the same questions.\nA question that both got right, or both wrong, says nothing about the difference. So look only at the changed ones.", pic: "Pairs of results for each question. The pairs that are equal turn pale, and the changed ones stay.", panel: scene("flips", 0) },
        { say: `Take the plain questions: ${CHANGED.plain.better} got better, and ${CHANGED.plain.worse} got worse.\nIf the change did nothing, each of these would be a coin, which falls on “better” or on “worse” by luck.`, pic: `${CHANGED.plain.worse} coins, all with “worse” on top.`, panel: scene("flips", 1) },
        { say: `The probability that all ${CHANGED.plain.worse} coins fall on “worse” is 1/2 × 1/2 × 1/2 = 1/8.\nBut ${CHANGED.plain.worse} times “better” would surprise us just as much. So we count both sides: 2 × 1/8 = ${oneSided(CHANGED.plain.worse)}.`, pic: "Two rows of three coins, one all “worse” and one all “better”. Each row has 1/8, and together they have 0.25.", panel: scene("flips", 2) },
        { say: `So luck alone gives such a clear split in 1 of ${1 / oneSided(CHANGED.plain.worse)} tries: a [[p-value|p-value]] of ${oneSided(CHANGED.plain.worse)}.\nThat is often, so the loss may or may not be real. This count is called the [[sign-test|sign test]].`, pic: `Four tries as small groups of coins. In one of them, all ${CHANGED.plain.worse} show the same side.`, panel: scene("flips", 3) },
        { say: `With the codes, ${CHANGED.code.better} got better, and ${CHANGED.code.worse || "none"} got worse. So p = 2 × (1/2)⁸ = ${oneSided(CHANGED.code.better).toFixed(3)}.\nBelow a limit set before a test, often 0.05, a result is [[significant|statistically significant]]. We believe this gain.`, pic: `${CHANGED.code.better} coins, all with “better” on top, and the number ${oneSided(CHANGED.code.better).toFixed(3)}.`, panel: scene("flips", 4) },
      ],
    },
    {
      id: "coin-ask", kind: "number",
      ask: "After another change, 4 questions got better, and none got worse. What is the p-value of this sign test?",
      value: oneSided(4), tolerance: 0.006,
      hint: "Multiply 1/2 four times. Then count both sides.",
      then: ["2 × 1/16 = 0.125, so luck does this in 1 of 8 tries. That is above 0.05, so it is not statistically significant. In short: 2 × (1/2)ⁿ, when all n changed questions go the same way."],
    },
    {
      id: "full", kind: "show", title: "All codes found",
      keep: "The new search found every code in our test.",
      beats: [
        { say: `There is one more result to check. For the ${CODES.n} questions with a code, the new search put the right page in the top 3 every time.\nThat is ${CODES.score}.`, pic: `${CODES.n} boxes, one for each code question, all with a tick.`, panel: scene("certain", 0) },
        { say: `So we put these ${CODES.n} results into the bag, as before. Every one of them says “right”.\nThen we draw ${DRAWS.toLocaleString("en-US")} new tests and take the middle 95%.`, pic: `A bag with ${CODES.n} balls, and all say right.`, panel: scene("certain", 1) },
      ],
    },
    {
      id: "sure-ask", kind: "choice", guess: true,
      ask: `What confidence interval comes out for these ${CODES.n} results of ${CODES.n}?`,
      options: ["About 85% to 100%", "100% to 100%", "About 95% to 100%"], ok: 1, miss: {},
      hint: "Which results are in the bag?",
      then: [`Each of the ${DRAWS.toLocaleString("en-US")} new tests has ${CODES.n} of ${CODES.n} right. So the interval is ${CODES.from} to ${CODES.to}. But can we trust it?`],
    },
    {
      id: "sure", kind: "show", title: "An interval of 100% to 100%",
      keep: "When all n results are right, this interval shows no luck. Up to about 3 ÷ n can still fail, and more for other kinds of questions.",
      beats: [
        { say: "This interval looks like certainty, as if the search can never fail on a code.\nBut the bag holds only “right”. However often we draw, no “wrong” can come out. So the bootstrap fails at 0% and at 100%.", pic: `A bag with ${CODES.n} balls, and all say right. The band is only a point at 100%.`, panel: scene("certain", 2) },
        { say: `For this case there is the rule of three. When all n results are right, up to about 3 ÷ n of such questions can still fail.\nHere that is 3 ÷ ${CODES.n}, or about ${Math.round(300 / CODES.n)}%. So “${100 - Math.round(300 / CODES.n)}% to 100%” is the honest interval.`, pic: `A bag with ${CODES.n} balls, and all say right.`, panel: scene("certain", 1) },
        { say: `And for other questions, it is worse. In the last lesson, customers typed “E781”, without the hyphen.\nBefore our repair, hybrid search found ${TYPED.hits} of ${TYPED.n}.`, pic: `Two scores: ${CODES.hits} of ${CODES.n} for “E-781”, and ${TYPED.hits} of ${TYPED.n} for “E781”.`, panel: scene("certain", 3) },
        { say: "Those questions were not in the bag, so no interval could know about them.\nEach interval, also the one with 3 ÷ n, is only about questions like yours. It shows nothing about other kinds.", pic: "The bag on one side. The questions without a hyphen lie outside of it.", panel: scene("certain", 4) },
        { say: "So be careful with an interval at 0% or 100%. Add questions of other kinds, such as codes typed in other ways.\nAnd say what you tested: all codes found, when they are typed as on the page.", pic: "The score of 100% gets a label: codes typed as on the page.", panel: scene("certain", 5) },
      ],
    },
    {
      id: "sure-use-ask", kind: "choice",
      ask: "All 30 test questions pass, so the confidence interval is 100% to 100%. May your manager promise that search always works?",
      options: ["Yes, because even the low end of the interval is 100%", "Not yet. Let us add real questions from customers first", "Not yet. Let us draw 100,000 new tests, not 10,000"], ok: 1,
      miss: { 0: "The interval only mixes your 30 results. It never sees another question.", 2: "The bag still holds only “right”, so each new test still gives 100%." },
      hint: "What can never come out of this bag?",
      then: ["Even for questions like these, about 3 ÷ 30, so 10%, can still fail. And other questions can fail more often."],
    },
    {
      id: "build", kind: "build", title: "Build the test",
      keep: "You wrote recall, MRR and a bootstrap confidence interval.",
      task: [
        "Now you write the test of this lesson. `scores(ranks, k)` gives recall@k and MRR. `score_range(marks)` gives the confidence interval of a score, where `marks` has a 1 for each right question and a 0 for each wrong one.",
        "`ranks` has the rank of the right page for each question, and 0 when the search did not find it. `measure_ranks` holds the real ranks from our tests.",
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
          say: "We draw many new tests and sort their scores. Then we cut the same share off both ends, so that the middle 95% stays. Which share do we cut at each end? Write it as a number: 10% is 0.1.",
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
            { why: "Our old search: 29 of 38", call: "score_range([1] * 29 + [0] * 9)", want: "(0.6316, 0.8947)", near: 0.001 },
          ],
          hint: "You cut 25 of 1,000 scores at each end.",
        },
      ],
      play: rangeLine("codes"),
      tries: {
        say: "Press one of these to see the interval for that group of questions.",
        miss: "This file has only the lists on the buttons, so there is no list with that name. Press one of the buttons.",
        lines: [
          { name: "Codes, typed as on the page", code: rangeLine("codes") },
          { name: "The same codes, typed as “E781”", code: rangeLine("codes_typed") },
          { name: "The plain questions, without a code", code: rangeLine("plain") },
        ],
      },
      starter: "from random import Random\n\ndef scores(ranks, k=3):\n    # recall at k, and MRR\n    pass\n\ndef score_range(marks, rounds=10000, seed=1):\n    # the low and the high end of the middle 95%\n    pass\n",
      tests: [
        { why: "The sum from this lesson", call: "scores([1, 3, 0, 2])", want: "(0.75, 0.4583)", near: 0.001 },
        { why: "With k = 5, more questions count, and MRR keeps its rule", call: "scores([1, 3, 0, 5], 5)", want: "(0.75, 0.3833)", near: 0.001 },
        { why: "The five results from this lesson", call: "score_range([1, 1, 1, 1, 0])", want: "(0.4, 1.0)" },
        { why: "Our old search: 29 of 38", call: "score_range([1] * 29 + [0] * 9)", want: "(0.6316, 0.8947)", near: 0.03 },
        { why: "When all results are right, every new test is right too", call: "score_range([1] * 24)", want: "(1.0, 1.0)" },
      ],
      hints: [
        "For recall, count the ranks from 1 to `k`. A 0 means “not found”, so never divide by it.",
        "One new test is `rng.choices(marks, k=len(marks))`, with `rng = Random(seed)`. Take its average.",
        "Make `rounds` averages and sort them. Then take the two that are 2.5% from each end.",
      ],
      solution: "from random import Random\n\ndef hits(ranks, k=3):\n    marks = []\n    for rank in ranks:\n        if rank > 0 and rank <= k:\n            marks.append(1)\n        else:\n            marks.append(0)\n    return marks\n\ndef scores(ranks, k=3):\n    points = 0\n    for rank in ranks:\n        if rank > 0:\n            points = points + 1 / rank\n    total = len(ranks)\n    recall = sum(hits(ranks, k)) / total\n    return recall, points / total\n\ndef draw(marks, rng):\n    size = len(marks)\n    drawn = rng.choices(marks, k=size)\n    return sum(drawn) / size\n\ndef score_range(marks, rounds=10000, seed=1):\n    rng = Random(seed)\n    results = []\n    for i in range(rounds):\n        results.append(draw(marks, rng))\n    results.sort()\n    cut = int(rounds * 0.025)\n    return results[cut], results[-1 - cut]\n",
      then: [
        `The codes, typed as on the page, give ${CODES.from} to ${CODES.to}. Typed as “E781”, they give ${TYPED.from} to ${TYPED.to}. The plain questions give ${PLAIN.from} to ${PLAIN.to}.`,
        "The interval for the codes is too good: with 24 of 24, about 3 ÷ 24 can still fail. Which of the three is true for Deskly depends on what its customers ask, and how they type.",
      ],
    },
  ],
  links: [
    { title: "Stop using LGTM@Few as a metric", from: "Jason Liu", url: "https://jxnl.co/writing/2024/02/05/when-to-lgtm-at-k/", type: "Article", length: "10 min", level: "Easy", why: "Recall, MRR and other scores, and a simple loop: measure, change, measure.", part: "From “Simple Metrics” to the part on MRR", ask: "Why can a system with high recall still not be useful?" },
    { title: "Creating Confidence Intervals for Machine Learning Classifiers", from: "Sebastian Raschka", url: "https://sebastianraschka.com/blog/2022/confidence-intervals-for-ml.html", type: "Article", length: "10 min", level: "Medium", why: "A confidence interval from a formula, and one from the bootstrap.", part: "“Method 1” and “Method 3”. You can skip the code that trains the model", ask: "His first interval ends above 1.0. What is wrong with that?" },
    { title: "A Comparison of Statistical Significance Tests for Information Retrieval Evaluation", from: "Smucker and others", url: "https://ciir-publications.cs.umass.edu/pub/web/getpdf.php?id=744", type: "Paper", length: "20 min", level: "Hard", why: "Which test to use when a score can have many values, such as MRR. The paper advises against the sign test there. Our results are only right or wrong.", part: "Parts 2.1 and 2.3, and the conclusion", ask: "What does the sign test throw away?" },
  ],
  sources: [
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
