import model from "../../data/model.json";
import { change, coins } from "../../lib/measured";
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
/** The test question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: tested, focus: at, past: ride.slice(0, ride.indexOf(at)) });

export const measure: Lesson = {
  id: "measure", chapter: "search", title: "Measuring search quality", line: "Prove that a change made search better", minutes: 13, question: "measure",
  see: "You will see a new search win a small test, and then look worse with another mix of questions.",
  steps: [
    {
      id: "ask", kind: "show", title: "“How do you know?”",
      keep: "Use a fixed test set: real questions, each with its right page.",
      beats: [
        { say: "In the last lesson, we joined two searches. Now you want to use this new search for all customers.\nSo you show your team three questions where it puts the right page first.", pic: "Three questions with error codes. The new search has the right page at place 1 for each.", panel: scene("examples", 0) },
        { say: "A colleague asks: “How do you know that it is better?”\nThen they show you three questions where the old one, vector search alone, does the same.", pic: "Three other questions appear next to them. Here, the old search has the right page at place 1.", panel: scene("examples", 1) },
        { say: "Who is right? We can’t say. Each of you chose the questions that fit.\nYou can find a few good examples for almost every search, so they prove very little.", pic: "The same two lists, side by side.", panel: scene("examples", 1) },
        { say: "So we need questions that nobody chose for one of the searches.\nThe best ones come from real customers, for example from the messages to the help desk.", pic: "A list with three questions. Next to each one is an empty place for the right page.", panel: scene("examples", 2) },
        { say: "But how do we see if a search did well? For this, we must know the right page.\nSo a person writes it next to each question.", pic: "The right pages appear, one after another.", panel: scene("examples", 3) },
        { say: "This list is called a [[test-set|test set]]. The old and the new search get exactly the same questions.\nThen no search can win only because its questions were easier.", pic: "The diagram of the assistant has a new box: “Test set”.", pipe: { show: tested, focus: "test" } },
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
      keep: "Recall@3 counts how often the right page is in the first three. MRR also looks at its place.",
      beats: [
        { say: "Let us test one question. Only the best three pieces go to the model.\nSo we ask: is the right page in the first three? Here it is, so this question counts.", pic: "The parcel question and five places. The right page is at place 1, and it counts.", panel: scene("run", 0) },
        { say: `Now the question about the broken lamp. Its right page is only at place ${placeOf("meaning", 5)}.\nThe model gets no piece of this page, so the question does not count.`, pic: `A second question. Its right page is at place ${placeOf("meaning", 5)}, and it does not count.`, panel: scene("run", 1) },
        { say: `We do this with all ${m.all.n} questions of our test set. The old search gets ${m.all.hits} of them right.\nThis score is called [[recall|recall@3]]. The 3 stands for the first three places.`, pic: `${m.all.n} boxes, one for each question. ${m.all.hits} have a tick.`, panel: scene("run", 2) },
        { say: `Then the new search gets the same ${j.all.n} questions, and ${j.all.hits} are right.\nThat is ${j.all.hits - m.all.hits} more. But is it the same ${m.all.hits} and ${j.all.hits - m.all.hits} new ones?`, pic: `A second row of boxes under the first one, with ${j.all.hits} ticks. The same question stands in the same column.`, panel: scene("run", 3) },
        { say: `No. Let us look only at the questions that changed.\n${moved.all.better} got better, but ${moved.all.worse} got worse. The score alone does not show this.`, pic: `Only the ${changed} columns that changed stay strong. In ${moved.all.better} the tick is new, and in ${moved.all.worse} it is gone.`, panel: scene("run", 4) },
        { say: `Is ${moved.all.better} against ${moved.all.worse} a proof? Luck can do this too. Throw ${changed} coins: in about 1 of ${uneven(changed, moved.all.better)} tries, one side comes up ${moved.all.better} times or more.\nSo we can’t be sure yet. The test is small.`, pic: `Two rows of ${changed}. The questions: ${moved.all.better} better, ${moved.all.worse} worse. One try with coins: ${moved.all.better} of one side, ${moved.all.worse} of the other.`, panel: scene("run", 5) },
        { say: "There is something else that recall@3 does not show. Place 1 and place 3 count the same.\nSo a second score gives points for the place. The first place gets 1 point, the second 1/2, the third 1/3.", pic: "Bars for the points: 1, 1/2, 1/3, 1/4, and 0 when the page is not found.", panel: scene("run", 6) },
        { say: `The average of these points is called [[mrr|MRR]]. It goes from ${mrr("meaning").toFixed(2)} to ${mrr("position").toFixed(2)}.\nThe codes did this: for ${codesFirst} of them, the right page moved up to place 1.`, pic: `Two bars: ${mrr("meaning").toFixed(2)} for the old search, and ${mrr("position").toFixed(2)} for the new one.`, panel: scene("run", 7) },
      ],
    },
    {
      id: "count-ask", kind: "number", value: inTop, tolerance: 0, unit: `of ${four.length}`,
      ask: "Your turn. In how many of these four questions is the right page in the first three?",
      hint: "Count the rows with place 1, 2 or 3.",
      then: [`${inTop} of ${four.length}, so recall@3 is ${pct(inTop / four.length)} for these rows. If you send ten pieces to the model, you measure recall@10.`, "Each of our questions has one right page. Then some people call the same score hit rate."],
      panel: { p: "places", method: "meaning", qs: four },
    },
    {
      id: "total", kind: "show", title: "A total can hide a group",
      keep: "Look at each group, and make the test set look like real use.",
      beats: [
        { say: `Let us write recall@3 in percent. The old search gets ${share(m.all)}, and the new one ${share(j.all)}.\nThat looks like a clear win. But a total can hide something.`, pic: "Two bars. The new search has the longer one.", panel: scene("mix", 0) },
        { say: `We know this from the last lesson. With codes, the new search went up, from ${m.code.hits} to ${j.code.hits}.\nWith plain questions, it went down, from ${m.plain.hits} to ${j.plain.hits}. The total shows only the sum.`, pic: `Two pairs of bars. Codes: ${m.code.hits} and ${j.code.hits} of ${m.code.n}. Plain questions: ${m.plain.hits} and ${j.plain.hits} of ${m.plain.n}.`, panel: scene("mix", 1) },
        { say: `But we have only ${m.plain.n} plain questions, and ${moved.plain.better + moved.plain.worse} of them changed. ${moved.plain.worse} coins all show the same side in 1 of ${coins(moved.plain.worse)} tries.\nSo this fall is a warning, and not a proof.`, pic: `Two rows of ${m.plain.n} boxes. Three columns are marked, because the tick is gone there.`, panel: scene("mix", 2) },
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
      then: [`With 8 codes in 10 questions, the new search gets ${pct(traffic(j, 0.8))}, and the old one ${pct(traffic(m, 0.8))}. This is hardly luck: ${moved.code.better} codes got better, and ${moved.code.worse || "none"} got worse.`],
    },
    {
      id: "answers", kind: "show", title: "Test the answers too",
      keep: "Search and answers can fail alone, so test both after every change.",
      beats: [
        { say: "Now we can test the search. But does the right page also give the right answer?\nRemember the earbuds. The page says 14 days, and it was in the prompt.", pic: "The prompt with the refund page and the question about the earbuds. “14 days” is marked.", panel: scene("answers", 0) },
        { say: `Still, ${model.page["30 days"]} of ${model.runs} answers said 30 days. The search did its job, and these answers were wrong.\nRecall@3 and MRR can’t see this, because they look only at the pages.`, pic: `${model.page["14 days"]} dots stand at 14 days, and ${model.page["30 days"]} at 30 days.`, panel: scene("answers", 1) },
        { say: "So we need a second test, and this one reads the answers. It asks: does the page back up every claim?\nThis is called [[faithfulness]]. Our answer fails.", pic: "The answer says 30 days for the earbuds. The page says 14 days for them. The answer gets a stamp: the page says something else.", panel: scene("answers", 2) },
        { say: "Who reads all these answers? A person can read some of them, and a second model can check many.\nThe model makes mistakes too, so a person still looks at some of its checks.", pic: "Two rows of answers. A person has checked a few, and a second model has checked all.", panel: scene("answers", 3) },
        { say: "When do we run the two tests? After every change: other pieces, another search, a new prompt.\nThen we compare with the result before, group by group.", pic: "A circle with three stops: change, test, compare. From there it goes back to change.", panel: scene("answers", 4) },
        { say: "And when a customer finds a mistake? We add this question to the test set, with its right page.\nThen we test old and new again, so that both have the same list.", pic: "A fourth stop appears on the circle: add the mistake.", panel: scene("answers", 5) },
      ],
    },
    {
      id: "answers-ask", kind: "choice",
      ask: "The right page is at place 1, but the answer names a wrong price. Which test finds this mistake?",
      options: ["Recall@3, which looks at the first three pages", "MRR, which looks at the place of the right page", "A test that compares the answer with the page"], ok: 2,
      miss: { 0: "The page is in the first three, so recall@3 says that all is well.", 1: "The page is first, so it gets the full point." },
      hint: "Which of these tests reads the answer?",
      then: ["Search did its work, and the model misread the page. Only a test that reads the answers can see it."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Same questions, before and after, group by group.",
      beats: [
        { say: "Let us follow one question through the whole assistant. This time it comes from the test set, so we know its right page.", pic: "The box “Test set” is marked, with the question about the earbuds and its right page.", pipe: stop("test"), panel: { p: "stop", title: `Right page: ${titleOf[data.questions[earbuds]!.page]}`, lines: [`“${data.questions[earbuds]!.question}”`] } },
        { say: "Both searches run, and the join makes one list. Here we test the search: is the right page in the first three, and at which place?", pic: "The box “Join” is marked, with the place of the right page.", pipe: stop("join"), panel: { p: "stop", title: titleOf[data.questions[earbuds]!.page]!, lines: [`Place ${placeOf("position", earbuds)}, so recall@3 counts it`, `MRR: ${1 / placeOf("position", earbuds)} point`] } },
        { say: "The best three pieces go into the prompt, the same as for a real customer.", pic: "The box “Prompt” is marked. It holds three pieces and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: ["The best three pieces", "“I opened the earbuds …”"] } },
        { say: "The model reads them and writes. The test of the search can’t see what happens here.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads three pieces and the question"] } },
        { say: "So we test the answer too. If it says 30 days, it fails, although the search did its job.", pic: "The box “Answer” is marked, with a wrong answer and what the page says.", pipe: stop("answer"), panel: { p: "stop", title: "The page says 14 days", lines: ["“You have 30 days to return them.”"] } },
        { say: "Then we change something, and all the same questions go through again. So we see what got better, and what got worse.", pic: "The box “Test set” is marked again. All other boxes on the way are done.", pipe: { show: tested, focus: "test", past: ride.slice(1) }, panel: { p: "stop", lines: ["The same questions, before and after", "Each group by itself"] } },
      ],
    },
  ],
  links: [
    { title: "Stop using LGTM@Few as a metric", from: "Jason Liu", url: "https://jxnl.co/writing/2024/02/05/when-to-lgtm-at-k/", type: "Article", length: "10 min", why: "Recall, MRR and a simple loop: measure, change, measure." },
  ],
  sources: [
    { title: "Demystifying evals for AI agents", from: "Anthropic", url: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents", year: 2026, backs: "20 to 50 tasks from real failures are a good start, and small tests show only large changes." },
    { title: "Develop a RAG solution: preparation phase", from: "Azure Architecture Center", url: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-preparation-phase", year: 2026, backs: "Collect real questions from customers, for example from the help desk." },
    { title: "Search metrics", from: "DataTalksClub", url: "https://datatalks.club/courses/llm-zoomcamp/04-evaluation/05-search-metrics", year: 2026, backs: "With one right page for each question, recall@k and hit rate are the same score." },
    { title: "The TREC-8 Question Answering Track Report", from: "Ellen Voorhees, NIST", url: "https://trec.nist.gov/pubs/trec8/papers/qa_report.pdf", year: 1999, backs: "MRR: the average of 1, 1/2, 1/3 and so on, and 0 when nothing right is found." },
    { title: "Ragas: Automated Evaluation of Retrieval Augmented Generation", from: "Es and others", url: "https://arxiv.org/abs/2309.15217", year: 2023, backs: "Faithfulness asks if every claim in the answer follows from the text that the model was given." },
    { title: "Judging LLM-as-a-Judge", from: "Zheng and others", url: "https://arxiv.org/abs/2306.05685", year: 2023, backs: "A strong model can grade many answers. It mostly agrees with people, but it has weak spots." },
  ],
};
