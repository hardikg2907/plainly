import { data, placeOf, recall, titleOf } from "../../lib/search";
import type { Lesson } from "../types";

const six = [14, 17, 19, 22, 24, 28];
const inTop = six.filter((q) => { const p = placeOf("meaning", q); return p > 0 && p <= 3; }).length;
const m = { plain: recall("meaning", "plain"), code: recall("meaning", "code"), all: recall("meaning") };
const j = { plain: recall("position", "plain"), code: recall("position", "code"), all: recall("position") };
export const traffic = (r: { plain: { hits: number; n: number }; code: { hits: number; n: number } }, codeShare: number) => (1 - codeShare) * (r.plain.hits / r.plain.n) + codeShare * (r.code.hits / r.code.n);
const pct = (x: number) => `${Math.round(100 * x)}%`;
const base = ["question", "pages", "cut", "meaning", "keyword", "join", "prompt", "model", "answer"] as const;
const tested = [...base, "test"] as const;

export const measure: Lesson = {
  id: "measure", chapter: "search", title: "Prove that it got better", minutes: 13, question: "measure",
  steps: [
    {
      kind: "choice",
      teach: ["You tell your team that the new search is better. Someone asks: “How do you know?”"],
      ask: "What is the best thing to show?",
      options: ["Three examples where it works well", "A score for the old and the new search, on the same questions", "The name of the new model"], ok: 1,
      hint: "Could you also find three good examples for the old search?",
      then: ["You can find three good examples for any search. A fixed list of questions with known right pages is much harder to fool.", "This list is called a [[test-set|test set]]. You run it before and after each change."],
      keep: "Use a fixed test set, before and after each change.",
      pipe: { show: [...base] },
      pipeAfter: { show: [...tested], focus: "test" },
      panelAfter: { p: "table", title: `A test set is a list like this. Ours has ${data.questions.length} rows.`, head: ["Question", "Right page"], rows: [0, 4, 8, 11, 17].map((i) => [data.questions[i]!.question, titleOf[data.questions[i]!.page]!]) },
    },
    {
      kind: "number", value: inTop, tolerance: 0, unit: `of ${six.length}`,
      teach: ["The simplest score counts how often the right page is in the first three results. We use three, because we send three pieces to the model."],
      ask: "Here are six questions with vector search. How many have the right page in the top three?",
      hint: "Count the rows where the place is 1, 2 or 3.",
      then: [`${inTop} of ${six.length}. This score is called [[recall|recall@3]]. The number after the @ is how many results you look at.`, "If you send ten pieces to the model, measure recall@10."],
      keep: "Recall@3: how often the right page is in the top three.",
      pipe: { show: [...tested], focus: "test" },
      panel: { p: "places", method: "meaning", qs: six },
    },
    {
      kind: "number", value: 0.5, tolerance: 0.011,
      teach: ["Recall does not care if the right page is first or third. A second score does.", "[[mrr|MRR]] gives 1 point for first place, 1/2 for second, 1/3 for third, and 0 if the page is missing. Then you take the average."],
      ask: "Three questions: the right page is first, second, and missing. What is the MRR?",
      hint: "Add 1, 1/2 and 0. Then divide by 3.",
      then: ["1 + 1/2 + 0 is 1.5, and divided by 3 that is **0.5**.", "Use recall to check that the page arrives at all. Use MRR to check that it comes early."],
      keep: "MRR also rewards an early place.",
      pipe: { show: [...tested], focus: "test" },
      panel: { p: "table", title: "Points for each question", head: ["Question", "Place of the right page", "Points"], rows: [["Question 1", "First", "?"], ["Question 2", "Second", "?"], ["Question 3", "Missing", "?"], ["Average", "", "?"]] },
      panelAfter: { p: "table", title: "Points for each question", head: ["Question", "Place of the right page", "Points"], strong: 3, rows: [["Question 1", "First", "1"], ["Question 2", "Second", "1/2"], ["Question 3", "Missing", "0"], ["Average", "", "1.5 ÷ 3 = 0.5"]] },
    },
    {
      kind: "choice",
      teach: [`In the last lesson, the joined search went up from ${m.all.hits} to ${j.all.hits} of ${j.all.n}. That looks ready to ship.`, `But ${m.code.n} of the ${m.all.n} test questions are about codes. In the real shop, only 1 in 10 customers asks about a code.`],
      ask: "What is wrong with the total?",
      options: ["Nothing, a higher total is better", "The test set does not look like the real questions", `${m.all.n} is not a round number`], ok: 1,
      hint: "Move the slider to the share of code questions in the real shop.",
      then: [`With 1 code question in 10, the old search finds the right page about ${pct(traffic(m, 0.1))} of the time, and the new one about ${pct(traffic(j, 0.1))}. **For real customers, the “better” search is worse.**`, "So count what people really ask, and give each group its real weight."],
      keep: "A test set must look like real use, or its total lies.",
      pipe: { show: [...tested], focus: "test" },
      panel: { p: "traffic" },
      panelAfter: { p: "traffic", at: 10 },
    },
    {
      kind: "choice",
      ask: "Where do good test questions come from?",
      options: ["Read each page and write a question about it", "Take real customer questions and mark the right page", "Ask a model for 1,000 questions"], ok: 1,
      hint: "If you have just read the page, whose words will you use?",
      then: ["If you read the page first, you copy its words, and search looks better than it is. A model does the same.", "Start with 30 to 50 real questions. Include codes, spelling mistakes, and questions that no page answers."],
      keep: "Start with 30 to 50 real questions, and include the difficult ones.",
      pipe: { show: [...tested], focus: "test" },
      panelAfter: { p: "table", title: "The same fact, asked in two ways", head: ["After reading the page", "From a customer"], rows: [
        ["How do I report a lost delivery?", data.questions[0]!.question],
        ["Which instalment plans do you offer?", data.questions[3]!.question],
        ["How do I cancel an order before it ships?", data.questions[6]!.question],
      ] },
    },
    {
      kind: "choice",
      ask: "Search finds the right page, but the answer is still wrong. Which test catches this?",
      options: ["Recall@3", "MRR", "A second test that reads the answers"], ok: 2,
      hint: "Which of these scores looks at the text that the model wrote?",
      then: ["Recall and MRR only look at search. The model can still misread a good page.", "So test the answers too. One common check is [[faithfulness]]: is each claim backed by the pages? A later chapter teaches this."],
      keep: "Test search and answers separately. They fail in different ways.",
      pipe: { show: [...tested], focus: "answer", notes: { answer: { t: "test this too" } } },
      panelAfter: { p: "table", title: "Which test sees which mistake", head: ["What went wrong", "What shows it"], strong: 2, rows: [
        ["The right page is not in the top three", "Recall@3 goes down"],
        ["The right page is third, not first", "MRR goes down"],
        ["The right page is first, and the answer is wrong", "Only a test of the answers"],
      ] },
    },
    {
      kind: "choice",
      ask: "When do you run the test?",
      options: ["Once, before the launch", "After every change to the pieces, the model, the search or the prompt", "When customers complain"], ok: 1,
      hint: "Which changes can break search without any error?",
      then: ["A small change can make one group worse, and nothing crashes. Only the test shows it.", "When a customer finds a bad answer, add that question to the set. Then the same mistake can’t come back unseen."],
      keep: "Run it on every change, and add each real failure.",
      pipe: { show: [...tested], focus: "test" },
    },
  ],
  links: [
    { title: "Stop using LGTM@Few as a metric", from: "Jason Liu", url: "https://jxnl.co/writing/2024/02/05/when-to-lgtm-at-k/", type: "Article", length: "10 min", why: "Recall, MRR and a simple loop: measure, change, measure." },
  ],
};
