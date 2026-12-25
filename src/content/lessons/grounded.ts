import data from "../../data/grounded.json";
import type { Lesson } from "../types";
import { scene } from "./scene";

const full = ["question", "pages", "search", "prompt", "model", "answer"] as const;
const { counts, each } = data;
const n = data.questions.direct.length * each;
const refused = counts.threeRule.direct.refused + counts.threeRule.step.refused;
const cost = refused === 0 ? "In our test, the rule caused none" : `In our test, the rule caused only ${refused} in ${2 * n} answers`;

export const grounded: Lesson = {
  id: "grounded", chapter: "search", title: "Right page, wrong answer", minutes: 10, question: "grounded",
  see: "You will see a model read the right page and still answer wrong, and you will learn where to look first.",
  steps: [
    {
      id: "places", kind: "show", title: "Three places can break",
      keep: "Look at the search, then at the prompt, then at the answer. Repair the first place that broke.",
      pipe: { show: [...full] },
      beats: [
        { say: "A customer opened a keyboard. The page gives 30 days, but the assistant says 14. This is a real answer from our small model.", pic: "The question, the wrong answer with 14 days, and the page with “30 days” marked.", pipe: { show: [...full], focus: "answer" }, panel: scene("broken", 0) },
        { say: "An app can save each step of a question. Look at three places, in this order.", pic: "A list with three places: the search, the prompt and the answer. Each has its own question.", pipe: { show: [...full] }, panel: scene("broken", 1) },
        { say: "First the search: is the right page among the results? If not, repair the search. No prompt can bring back a missing page.", pic: "Place 1, the search: yes, the page is there.", pipe: { show: [...full], focus: "search", notes: { search: { t: "page found", tone: "ok" } } }, panel: scene("broken", 2) },
        { say: "Then the prompt: can the model use the page? Other pages can get in the way, or a rule can be missing.", pic: "Place 2, the prompt: not sure yet.", pipe: { show: [...full], focus: "prompt", notes: { search: { t: "page found", tone: "ok" }, prompt: { t: "not sure yet" } } }, panel: scene("broken", 3) },
        { say: "Last the answer: does it say what the page says? Here it does not, and nobody compared the two.", pic: "Place 3, the answer: no, 14 is not 30.", pipe: { show: [...full], focus: "answer", notes: { search: { t: "page found", tone: "ok" }, prompt: { t: "not sure yet" }, answer: { t: "not checked", tone: "bad" } } }, panel: scene("broken", 4) },
      ],
    },
    {
      id: "places-ask", kind: "choice",
      ask: "A library assistant names a wrong closing time. The right page was in the prompt. A teammate wants to improve the search. What do you say?",
      options: ["Good idea, because each wrong answer starts with the search", "The search did its job, so I look at the prompt next", "The page is the problem, so we write it again first"], ok: 1,
      miss: { 0: "Here the right page was found, so a better search changes nothing.", 2: "The page has the right time. First find out if the model could use it." },
      hint: "Which of the three places is already fine?",
      then: ["Start at the front, and you don’t repair something that works."],
      pipe: { show: [...full] }, panel: scene("broken", 4),
    },
    {
      id: "use", kind: "show", title: "Can the model use the page?",
      keep: "Ask again with only the right page. Then you see if the other pages are in the way, or if the model can’t use the page.",
      pipe: { show: [...full], focus: "prompt" },
      beats: [
        { say: "Test it: ask 20 times with all the pages, and 20 times with only the right one. If that is much better, the others were in the way.", pic: "The prompt holds only the page “Refund policy” and the question. Two other pages stand outside.", panel: scene("crowd", 0) },
        { say: `We did this with ten questions. With only the right page, ${counts.one.direct.right} of ${n} answers are right. With 9 others, it is ${counts.ten.direct.right}. Here, the others do no harm.`, pic: `Three bars: ${counts.one.direct.right} right answers with only the right page, ${counts.three.direct.right} with 2 other pages, and ${counts.ten.direct.right} with 9.`, panel: scene("crowd", 1) },
        { say: "Our pages are short. In tests with long prompts, one page on the same topic made answers worse: a [[distractor]]. So send few, good pages.", pic: "Three pages: one has the answer, one has the same topic but no answer, and one has another topic.", panel: scene("crowd", 2) },
        { say: `Ten other questions need one step of thinking: is 8 kg less than 10 kg? Only ${counts.three.step.right} of ${n} are right.`, pic: `The answer says that 8 kg is above the limit of 10 kg. Two bars: ${counts.three.direct.right} right answers when the model only reads, and ${counts.three.step.right} when it must think one step.`, panel: scene("crowd", 3) },
        { say: "A better search can’t repair this. Try a stronger model, or plainer words on the page.", pic: "Two things to try: a stronger model, and plainer words on the page.", panel: scene("crowd", 4) },
      ],
    },
    {
      id: "use-ask", kind: "choice",
      ask: "With the right page and 8 others in the prompt, most of 20 answers are wrong. With only the right page, most are still wrong. What do you do next?",
      options: ["Send fewer pages, because the other 8 were in the way", "Repair the search, because it brought the wrong pages", "Read the page yourself, and try a stronger model"], ok: 2,
      miss: { 0: "In your test the 8 pages were gone, and the answers were still wrong.", 1: "The right page was there both times, so the search did its job." },
      hint: "The other pages are gone now. What is left?",
      then: ["The text may be unclear, or the question is too hard for this model."],
      panel: scene("crowd", 4),
    },
    {
      id: "refuse", kind: "show", title: "Let it say “I don’t know”",
      keep: "A rule for “I don’t know” stops some made-up answers. Count two errors: made-up answers and wrong refusals.",
      pipe: { show: [...full], focus: "prompt" },
      beats: [
        { say: `What if the right page is missing? We ask the ten questions again, with 3 other pages. ${counts.missing.direct.wrong} of ${n} answers are made up.`, pic: `The model says that a gift card lasts 12 months. No page in the prompt says this. A bar shows ${counts.missing.direct.wrong} made-up answers.`, panel: scene("refuse", 0) },
        { say: `You know this rule: “If the pages do not answer the question, say that you don’t know.” With it, ${counts.missingRule.direct.wrong} are made up.`, pic: `The rule is in the prompt. A second bar shows ${counts.missingRule.direct.wrong} made-up answers and ${counts.missingRule.direct.refused} times “I don’t know”.`, panel: scene("refuse", 1) },
        { say: "But the rule can also do harm. The page has the answer, and the model still says “I don’t know”. This is a [[wrong-refusal|wrong refusal]].", pic: "The page “Gift cards” is in the prompt, and the answer is “I don’t know”.", panel: scene("refuse", 2) },
        { say: `${cost}. But in another test, one model refused over 60% of the questions that it could answer.`, pic: `Two bars with the right page in the prompt. Without the rule and with it, the parts are nearly the same, and “I don’t know” is ${refused} of ${2 * n}.`, panel: scene("refuse", 3) },
        { say: "So count both errors. A model that always refuses makes nothing up, but helps nobody.", pic: "A table. When the pages have the answer, a refusal is wrong. When they don’t, a refusal is honest and an answer is made up.", panel: scene("refuse", 4) },
      ],
    },
    {
      id: "refuse-ask", kind: "number", value: 2, tolerance: 0, unit: "of 6",
      ask: "Your turn. You test six questions. How many of them get a wrong refusal?",
      hint: "Look for “I don’t know”, and then look if a page has the answer.",
      then: ["The questions about cash and about Japan: a page has the answer, and the assistant refused.", "“I don’t know” about old desks is honest, because no page has the answer. The shop in Paris is the other error: a made-up answer."],
      panel: { p: "table", title: "Six test questions (made up)", head: ["Question", "Is it on a page?", "The assistant says"], rows: [
        ["How long does a gift card last?", "Yes", "Three years"],
        ["Do you buy old desks?", "No", "I don’t know"],
        ["Can I get my refund in cash?", "Yes", "I don’t know"],
        ["Do you have a shop in Paris?", "No", "Yes, near the station"],
        ["Do you deliver to Japan?", "Yes", "I don’t know"],
        ["How heavy can a parcel be?", "Yes", "30 kg"],
      ] },
    },
    {
      id: "proof", kind: "show", title: "Check the answer against the page",
      keep: "Ask for a quote. Code checks that it is real, and a reader checks that it backs up the answer.",
      pipe: { show: [...full], focus: "answer" },
      beats: [
        { say: "Ask the model for a quote with each answer: the sentence on the page that it used. A pointer to the source is called a [[citation]].", pic: "An answer with 30 days, and under it the sentence from the page.", panel: scene("proof", 0) },
        { say: "Code can check if the page has this sentence. It does not: the page says this about earbuds.", pic: "The quote says “opened items”, and the page says “opened headphones and earbuds”. The check fails.", panel: scene("proof", 1) },
        { say: "A real quote is not enough. This one is on the page, word for word. But read the answer.", pic: "The quote says that gift cards last three years. The answer says that a card of two years does not work. Code finds the quote on the page.", panel: scene("proof", 2) },
        { say: "So a reader checks if the quote backs up the answer. This is a test of [[faithfulness]]. A person can read some answers, and a second model many.", pic: "A second check: a reader compares the quote with the answer. It fails, because two years is less than three.", panel: scene("proof", 3) },
        { say: `And a quote does not make a model honest. Without the right page, ours made up ${counts.missingQuote.direct.wrong} answers, and not ${counts.missingRule.direct.wrong}. But this is a small test.`, pic: `Two bars: ${counts.missingRule.direct.wrong} made-up answers with the rule, and ${counts.missingQuote.direct.wrong} with the rule and a quote.`, panel: scene("proof", 4) },
      ],
    },
    {
      id: "proof-ask", kind: "choice",
      ask: "A bike shop assistant writes: “Yes, the repair is free.” Its quote: “A bike light is free with each repair.” Your code finds this sentence on the page. What do you do?",
      options: ["Send it, because the quote is real and stands on the page", "Stop it, because the quote does not say this", "Stop it, because the model invented the quote"], ok: 1,
      miss: { 0: "The sentence is real, but only the light is free in it.", 2: "The code found the sentence on the page, so it is not invented." },
      hint: "What exactly is free in the quote?",
      then: ["A real quote must also back up the answer. And if the page is old, a wrong answer can pass both checks."],
      panel: scene("proof", 3),
    },
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "Three places, one order: the search, the prompt, the answer.",
      beats: [
        {
          say: "Follow the question once more. Each of the three places has its own check. When an answer is wrong, start at the front.", pic: "A dot moves from the question through the search, the prompt and the model to the answer.",
          pipe: { show: [...full], ride: ["question", "search", "prompt", "model", "answer"] },
          panel: { p: "walk", stops: [
            { at: "question", text: "“I opened a keyboard. How many days do I have?”" },
            { at: "search", text: "Place 1: is the right page among the results?" },
            { at: "prompt", text: "Place 2: few, good pages, and a rule for “I don’t know”." },
            { at: "model", text: "It writes an answer and a quote." },
            { at: "answer", text: "Place 3: is the quote real, and does it back up the answer?" },
          ] },
        },
      ],
    },
  ],
  links: [
    { title: "There Are Only 6 RAG Evals", from: "Jason Liu", url: "https://jxnl.co/writing/2025/05/19/there-are-only-6-rag-evals/", type: "Article", length: "10 min", why: "It compares the question, the found text and the answer with each other, two at a time." },
  ],
  sources: [
    { title: "How should I approach evaluating my RAG system?", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/how-should-i-approach-evaluating-my-rag-system.html", year: 2026, backs: "Look at the search first, and then at what the model writes from the pages." },
    { title: "Sufficient Context: A New Lens on RAG Systems", from: "Joren and others", url: "https://arxiv.org/abs/2411.06037", year: 2024, backs: "Models also give wrong answers when the prompt has everything they need, and smaller models do it often." },
    { title: "Context Rot: How Increasing Input Tokens Impacts LLM Performance", from: "Chroma", url: "https://www.trychroma.com/research/context-rot", year: 2025, backs: "One text on the same topic without the answer already made the results worse." },
    { title: "RefusalBench", from: "Muhamed and others", url: "https://arxiv.org/abs/2510.10390", year: 2025, backs: "Some models refuse too often. The most careful one refused over 60% of the questions that it could answer." },
    { title: "Reduce hallucinations", from: "Claude docs", url: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations", year: 2026, backs: "Allow “I don’t know”, ask for exact quotes, and check each claim against a quote." },
    { title: "Enabling Large Language Models to Generate Text with Citations", from: "Gao and others", url: "https://arxiv.org/abs/2305.14627", year: 2023, backs: "Even the best models of that year often gave sources that did not fully back up the answer." },
  ],
};
