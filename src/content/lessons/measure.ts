import model from "../../data/model.json";
import { change } from "../../lib/measured";
import { data, placeOf, recall, titleOf } from "../../lib/search";
import type { Lesson } from "../types";
import { scene } from "./scene";

const five = [14, 22, 24, 28, 37];
const inTop = five.filter((q) => { const p = placeOf("meaning", q); return p > 0 && p <= 3; }).length;
const m = { plain: recall("meaning", "plain"), code: recall("meaning", "code"), all: recall("meaning") };
const j = { plain: recall("position", "plain"), code: recall("position", "code"), all: recall("position") };
const moved = { plain: change("meaning", "position", "plain"), all: change("meaning", "position") };
export const traffic = (r: { plain: { hits: number; n: number }; code: { hits: number; n: number } }, codeShare: number) => (1 - codeShare) * (r.plain.hits / r.plain.n) + codeShare * (r.code.hits / r.code.n);
const pct = (x: number) => `${Math.round(100 * x)}%`;
const base = ["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer"] as const;
const tested = [...base, "test"] as const;

export const measure: Lesson = {
  id: "measure", chapter: "search", title: "Prove that it got better", minutes: 9, question: "measure",
  see: "You will see a new search win a small test, and then look worse with another mix of questions.",
  steps: [
    {
      id: "ask", kind: "show", title: "“How do you know?”",
      keep: "Use a fixed test set: real questions, each with its right page.",
      pipe: { show: [...base], focus: "join" },
      beats: [
        { say: "You built the joined search from the last lesson, and you tell your team that it is better. You show three examples. A colleague asks: “How do you know?”", pic: "Three questions where the new search has the right page at place 1.", panel: scene("examples", 0) },
        { say: "Good question. The old search has three good examples too. You can find some for every search.", pic: "Three other questions where the old search has the right page at place 1.", panel: scene("examples", 1) },
        { say: "So collect questions from real customers, and write down the right page for each. This list is a [[test-set|test set]], and it stays the same for every search.", pic: "A list of questions, each with its right page.", pipe: { show: [...tested], focus: "test" }, panel: scene("examples", 2) },
      ],
    },
    {
      id: "ask-ask", kind: "choice",
      ask: "You want to test the search of a library. Which list do you use?",
      options: ["20 questions that the new search answers well", "40 questions from readers, each with the right book", "40 questions from readers, without the right books"], ok: 1,
      miss: { 0: "Then the new search wins before the test begins.", 2: "Without the right book, you can’t say if a result is right." },
      hint: "Our test set has two columns.",
      then: ["Real questions keep the test fair, and the right answers make it possible to count. 30 to 50 are a good start: you see large changes, and you can still check each one by hand."],
      panel: scene("examples", 2),
    },
    {
      id: "count", kind: "show", title: "Count how often it works",
      keep: "Recall@3 counts how often the right page is in the first three. MRR also likes an early place.",
      beats: [
        { say: "Take one question and look for the right page in the results. We send three pages to the model, so places 1 to 3 count.", pic: "One question has its page at place 1 and counts. Another has it at place 4 and does not.", panel: scene("run", 0) },
        { say: `Now run all ${m.all.n} questions. The old search finds ${m.all.hits}. This score is called [[recall|recall@3]]: how often the right page is in the first 3.`, pic: `${m.all.n} boxes fill with marks. ${m.all.hits} of them are right.`, panel: scene("run", 1) },
        { say: `Then run the same questions with the new search. It finds ${moved.all.after}: ${moved.all.better} questions got better, and ${moved.all.worse} got worse. So few changes can still be luck.`, pic: `A second row of ${j.all.n} boxes, with ${j.all.hits} right.`, panel: scene("run", 2) },
        { say: "A second score also looks at the place. First place gets 1 point, second 1/2, third 1/3, and so on. The average is called [[mrr|MRR]]. Here the new search is higher too.", pic: "Bars for the points: 1, 1/2, 1/3, 1/4, and 0 for a page that is not found. Under them is the MRR of both searches.", panel: scene("run", 3) },
      ],
    },
    {
      id: "count-ask", kind: "number", value: inTop, tolerance: 0, unit: `of ${five.length}`,
      ask: "Your turn. In how many of these five questions is the right page in the first three?",
      hint: "Count the rows with place 1, 2 or 3.",
      then: [`${inTop} of ${five.length}, so recall@3 is ${pct(inTop / five.length)} for these rows. If you send ten pages to the model, you measure recall@10.`, "Each of our questions has one right page. Then some people call the same score hit rate."],
      panel: { p: "places", method: "meaning", qs: five },
    },
    {
      id: "total", kind: "show", title: "A total can lie",
      keep: "Look at each group, and make the test set look like real use.",
      beats: [
        { say: `The new search wins our small test, ${pct(j.all.hits / j.all.n)} against ${pct(m.all.hits / m.all.n)}. Is it ready to ship?`, pic: "Two bars. The new search has the longer one.", panel: scene("mix", 0) },
        { say: `Look at the questions first. In our test set, ${m.code.n} of ${m.all.n} are about codes. Say that only 1 customer in 10 asks about a code.`, pic: "Two strips. The test set is mostly codes, and the customers ask mostly plain questions.", panel: scene("mix", 1) },
        { say: `Now count with this mix. The old search is right ${pct(traffic(m, 0.1))} of the time, and the new one ${pct(traffic(j, 0.1))}. For these customers, the new one looks worse.`, pic: "The bars change. Now the old search has the longer one.", panel: scene("mix", 2) },
        { say: `Only ${moved.plain.better + moved.plain.worse} of ${moved.plain.n} plain questions changed, so this can be luck too. Collect more of them before you decide.`, pic: `Two rows of ${m.plain.n} boxes: ${m.plain.hits} are right with the old search, and ${j.plain.hits} with the new one.`, panel: scene("mix", 3) },
      ],
    },
    {
      id: "total-ask", kind: "choice",
      ask: "Deskly opens a second chat for repair shops. It uses the same help pages, but there 8 of 10 questions have a code. Which search is better for this chat?",
      options: ["The old one, because it looked better for the customers", "The new one, because it is better at codes", "Nobody can say, before the whole test runs again"], ok: 1,
      miss: { 0: "It looked better there because few customers ask about codes. Repair shops often do.", 2: "The pages are the same, and each group is measured. Only the mix is new." },
      hint: "Which search was better at codes, and how many codes are there now?",
      then: [`With 80% codes, the new search is right ${pct(traffic(j, 0.8))} of the time, and the old one ${pct(traffic(m, 0.8))}. Move the slider to see where the winner changes.`],
      panel: scene("mix", 2), panelAfter: { p: "traffic", at: 80 },
    },
    {
      id: "answers", kind: "show", title: "Test the answers too",
      keep: "Search and answers can fail alone, so test both after every change.",
      pipe: { show: [...tested], focus: "answer" },
      beats: [
        { say: `Remember the earbuds. The right page was in the prompt, and still ${model.page["30 days"]} of ${model.runs} answers said 30 days. A search test never sees this.`, pic: `The right page is in the prompt. ${model.page["14 days"]} dots are right, and ${model.page["30 days"]} are wrong.`, panel: scene("answers", 0) },
        { say: "So check the answers too: is every claim on the page? This is called [[faithfulness]]. A person can read some answers, and a second model can check many.", pic: "The answer says 30 days, and the page says 14 days. The answer fails.", pipe: { show: [...tested], focus: "answer", notes: { answer: { t: "test this too" } } }, panel: scene("answers", 1) },
        { say: "Run both tests after every change. When a customer finds a mistake, add the question to your test set.", pic: "Four steps: change, test, look at each group, and add new mistakes to the test set.", panel: scene("answers", 2) },
      ],
    },
    {
      id: "answers-ask", kind: "choice",
      ask: "The right page is at place 1, but the answer names a wrong price. Which test finds this mistake?",
      options: ["Recall@3, which looks at the first three pages", "MRR, which looks at the place of the right page", "A test that compares the answer with the page"], ok: 2,
      miss: { 0: "The page is in the first three, so recall@3 says that all is well.", 1: "The page is first, so it gets the full point." },
      hint: "Which of these tests reads the answer?",
      then: ["Search did its work, and the model misread the page. Only a test that reads the answers can see it."],
      panel: scene("answers", 1),
    },
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "Same questions, before and after, group by group.",
      beats: [
        {
          say: "This is the full system of this chapter, and now it has a test. Follow one test question through it.", pic: "A dot moves from the test set through the join, the prompt and the model to the answer.",
          pipe: { show: [...tested], ride: ["test", "join", "prompt", "model", "answer"] },
          panel: { p: "walk", stops: [
            { at: "test", text: `One of the ${data.questions.length}: “${data.questions[37]!.question}” Its right page is “${titleOf[data.questions[37]!.page]}”.` },
            { at: "join", text: "Recall@3 and MRR: is the right page here, and how early?" },
            { at: "prompt", text: "The best three pieces go in, as for a real customer." },
            { at: "model", text: "It writes an answer." },
            { at: "answer", text: "Faithfulness: is every claim on the page?" },
          ] },
        },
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
