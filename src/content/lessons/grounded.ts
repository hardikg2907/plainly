import data from "../../data/grounded.json";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const full: NodeId[] = ["question", "pages", "search", "prompt", "model", "answer"];
const ride: NodeId[] = ["question", "search", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: full, focus: at, past: ride.slice(0, ride.indexOf(at)) });
/** What we know about each place, when we have looked at the first ones. */
const looked: NonNullable<Pipe["notes"]>[] = [
  { search: { t: "page found", tone: "ok" } },
  { prompt: { t: "not sure yet" } },
  { answer: { t: "not the same", tone: "bad" } },
];
const place = (n: number, focus?: NodeId): Pipe => ({ show: full, focus, notes: Object.assign({}, ...looked.slice(0, n)) });
const { counts, each, samples } = data;
const n = data.questions.direct.length * each;
const refused = counts.threeRule.direct.refused + counts.threeRule.step.refused;
const keyboard = data.questions.direct.find((q) => q.id === "keyboard")!;

export const grounded: Lesson = {
  id: "grounded", chapter: "search", title: "Grounded answers", line: "Right page, wrong answer: find what broke", minutes: 13, question: "grounded",
  see: "You will see a model read the right page and still answer wrong, and you will learn where to look first.",
  steps: [
    {
      id: "places", kind: "show", title: "Three places can break",
      keep: "Look at the search, then at the prompt, then at the answer. Repair the first place that broke.",
      beats: [
        { say: "A customer opened a keyboard, and wants to send it back.\nDeskly’s refund page has the answer: 30 days.", pic: "The question, and the page “Refund policy” with “30 days” marked.", panel: scene("broken", 0) },
        { say: "The search found this page. It is short, so for this test the whole page went into the prompt.\nBut our small model says 14 days. On the page, that is the rule for earbuds.", pic: "The answer of the model appears under the page: “Opened items must be returned within 14 days.”", panel: scene("broken", 1) },
        { say: "Where did it go wrong? The answer alone does not tell us.\nBut an app can save each step of a question. So we look at three places.", pic: "The diagram of the assistant. The search is place 1, the prompt is place 2, and the answer is place 3.", pipe: { show: full, notes: { search: { t: "place 1" }, prompt: { t: "place 2" }, answer: { t: "place 3" } } } },
        { say: "First the search: is the right page among the results?\nHere it is. So the search did its job, and we leave it as it is.", pic: "The box “Search” is marked. A tick under it says: page found.", pipe: place(1, "search") },
        { say: "Then the prompt: can the model use the page?\nOther texts can get in the way, or a rule can be missing. We test this in the next part.", pic: "The box “Prompt” is marked. The note under it says: not sure yet.", pipe: place(2, "prompt") },
        { say: "Last the answer: does it say what the page says?\nHere it does not. Nobody compared the two before the customer got the answer.", pic: "The box “Answer” is marked. A cross under it says: not the same.", pipe: place(3, "answer") },
        { say: "Why in this order? Each place needs the one before it.\nNo prompt can bring back a page that the search missed. So we repair the first place that broke.", pic: "The whole diagram, with the notes under the three places.", pipe: place(3) },
      ],
    },
    {
      id: "places-ask", kind: "choice",
      ask: "A library assistant names a wrong closing time. The right page was in the prompt. A teammate wants to improve the search. What do you say?",
      options: ["Good idea, because each wrong answer starts with the search", "The search did its job, so I look at the prompt next", "The page is the problem, so we write it again first"], ok: 1,
      miss: { 0: "Here the right page was found, so a better search changes nothing.", 2: "The page has the right time. First find out if the model could use it." },
      hint: "Which of the three places is already fine?",
      then: ["Start at the front, and you don’t repair something that works."],
    },
    {
      id: "use", kind: "show", title: "Can the model use the page?",
      keep: "Ask again with only the right page. Then you see if the other pages are in the way, or if the model can’t use the page.",
      beats: [
        { say: "Let us go back to the prompt of the keyboard question. Two other pages were next to the right one.\nDid they lead the model to the wrong answer?", pic: "The prompt holds three pages and the question. “Refund policy” is the right page.", panel: scene("crowd", 0) },
        { say: "To find out, we take them out and ask again. If the answers get much better, they were in the way.\nBut one answer can be luck. So ask 20 times with them, and 20 times without.", pic: "The two other pages leave the prompt. Only “Refund policy” and the question stay.", panel: scene("crowd", 1) },
        { say: `We tried it with ten questions. Each row here stands for ${n} answers.\nThe three results are almost the same. So in our test, the other pages did no harm.`, pic: `Three bars with right answers: ${counts.one.direct.right} of ${n} with only the right page, ${counts.three.direct.right} with 2 other pages, and ${counts.ten.direct.right} with 9.`, panel: scene("crowd", 2) },
        { say: "But our pages are short. In tests with long prompts, one other text on the same topic made answers worse.\nSuch a text is called a [[distractor]]. So we send only a few good pieces.", pic: "The page “Refund policy” has the answer. The page “Cancel an order” has the same topic, but no answer.", panel: scene("crowd", 3) },
        { say: "So why were some of our answers still wrong? Perhaps the question itself is too hard.\nIn this one, the parcel weighs 8 kg, and the limit is 10.", pic: "The question “My parcel weighs 8 kg. Can I collect it at a pickup point?”, and the page with “up to 10 kg” marked.", panel: scene("crowd", 4) },
        { say: "For you, this is easy: 8 is less than 10.\nBut our model says no. It found the right number on the page, and then compared it in the wrong way.", pic: "The answer of the model appears: the parcel exceeds the limit of 10 kg.", panel: scene("crowd", 5) },
        { say: `We asked ten questions like this one. The model must read, and then think one step.\nOnly ${counts.three.step.right} of ${n} answers are right. When it only had to read, it was ${counts.three.direct.right}.`, pic: `Two bars with right answers: ${counts.three.direct.right} of ${n} when the model only reads, and ${counts.three.step.right} of ${n} when it must think one step.`, panel: scene("crowd", 6) },
        { say: "A better search can’t repair this, because the right page is there. So we read the page ourselves.\nIf it is unclear, we write it in plainer words. If not, we try a stronger model.", pic: "Two things to try. The page in plainer words: “Up to 10 kg: yes. Above 10 kg: no.” And the same page with a stronger model.", panel: scene("crowd", 7) },
      ],
    },
    {
      id: "use-ask", kind: "choice",
      ask: "With the right page and 8 others in the prompt, most of 20 answers are wrong. With only the right page, most are still wrong. What do you do next?",
      options: ["Send fewer pages, because the other 8 were in the way", "Repair the search, because it brought the wrong pages", "Read the page yourself, and try a stronger model"], ok: 2,
      miss: { 0: "In your test the 8 pages were gone, and the answers were still wrong.", 1: "The right page was there both times, so the search did its job." },
      hint: "The other pages are gone now. What is left?",
      then: ["The text may be unclear, or the question is too hard for this model."],
    },
    {
      id: "refuse", kind: "show", title: "Let it say “I don’t know”",
      keep: "A rule for “I don’t know” stops some made-up answers. Count two errors: made-up answers and wrong refusals.",
      beats: [
        { say: "Until now, the right page was in the prompt. But what if the search misses it?\nHere, the page about gift cards is missing. The honest answer is “I don’t know”.", pic: "The prompt holds three lists of error codes and the question “How long can I use a gift card?”", panel: scene("refuse", 0) },
        { say: `But our model says 12 months. No page in the prompt says this, so it is made up.\nWe asked the first ten questions without their page. Of ${n} answers, ${counts.missing.direct.wrong} were made up.`, pic: `The answer “12 months” appears, and then a bar: ${counts.missing.direct.wrong} of ${n} answers are made up.`, panel: scene("refuse", 1) },
        { say: `You already know a rule that helps: the model may say that it doesn’t know.\nWith this rule, ${counts.missingRule.direct.wrong} of ${n} answers are made up. That is better, but not zero.`, pic: `The rule comes into the prompt. A second bar shows ${counts.missingRule.direct.wrong} of ${n} made-up answers.`, panel: scene("refuse", 2) },
        { say: "So should the rule be as strict as possible? No, because it can also stop a good answer.\nHere the page has the answer, and the model still says “I don’t know”. This is a [[wrong-refusal|wrong refusal]].", pic: "Now the page “Gift cards” is in the prompt, with “last three years” marked. The answer is still “I don’t know”.", panel: scene("refuse", 3) },
        { say: `How often does this happen? With the right page and the rule, our model refused only ${refused} of ${2 * n} times.\nBut in another test, one model refused more than half of the questions that it could answer.`, pic: `A field of ${2 * n} small boxes, one for each answer. ${refused} of them are marked as wrong refusals.`, panel: scene("refuse", 4) },
        { say: "So a model can be wrong in two ways. First, take the questions that a page answers.\nHere we want an answer, and “I don’t know” is a wrong refusal.", pic: "A table with one row. The page has the answer: an answer can be right, and “I don’t know” is a wrong refusal.", panel: scene("refuse", 5) },
        { say: "For questions that no page answers, it is the other way round.\n“I don’t know” is honest, and an answer is made up.", pic: "The second row. No page has the answer: an answer is made up, and “I don’t know” is honest.", panel: scene("refuse", 6) },
        { say: "So we always count both errors. A model that refuses every question makes nothing up.\nBut it helps nobody.", pic: "The same table. The two errors stand out: the wrong refusal and the made-up answer.", panel: scene("refuse", 7) },
      ],
    },
    {
      id: "refuse-ask", kind: "number", value: 2, tolerance: 0, unit: "of 6",
      ask: "Your turn. You test six questions. How many of them get a wrong refusal?",
      hint: "Look for “I don’t know”, and then look if a page has the answer.",
      then: ["The questions about cash and about Japan: a page has the answer, and the assistant refused.", "“I don’t know” about old desks is honest. The shop in Paris is the other error: it is made up."],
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
      beats: [
        { say: "The last place is the answer. How do we check that it says what the page says?\nWe also ask the model for a quote: the sentence on the page that it used.", pic: "The keyboard question and the refund page. Under them stand a quote and an answer with 30 days.", panel: scene("proof", 0) },
        { say: "Then code looks for this sentence on the page. Here it finds it, word for word.\nA pointer from an answer to its source is called a [[citation]].", pic: "A line joins the quote with the same sentence on the page.", panel: scene("proof", 1) },
        { say: "But a model can change a quote. This one says “opened items”, and the page says “headphones and earbuds”.\nSo the code finds nothing, and we can stop this answer.", pic: "Another quote and an answer with 14 days. The line from the quote ends before the page: not on the page.", panel: scene("proof", 2) },
        { say: "So is a real quote enough? The code finds this one on the page, word for word.\nNow read the quote and the answer together. Do they fit?", pic: "The page about gift cards. A line joins it with the quote “last three years”. The answer says that a card of two years will not work.", panel: scene("proof", 3) },
        { say: "They don’t. The card lasts three years, so after two years it still works.\nBut the answer says the opposite. The code can’t see this, because it only looks for the sentence.", pic: "Between the quote and the answer stands a cross. “Three years” and “two years old” are marked.", panel: scene("proof", 4) },
        { say: "So we need a second check: does the quote back up the answer? This is a test of [[faithfulness]].\nA person can read some answers. A second model can read many, but it can be wrong too.", pic: "The two checks get their names. Code checks the quote against the page, and a reader checks the answer against the quote.", panel: scene("proof", 5) },
        { say: `Does asking for a quote make a model more honest? Not in our small test.\nWithout the right page, ${counts.missingRule.direct.wrong} of ${n} answers were made up with the rule. With the rule and a quote, it was ${counts.missingQuote.direct.wrong}.`, pic: `Two bars with made-up answers: ${counts.missingRule.direct.wrong} of ${n} with the rule, and ${counts.missingQuote.direct.wrong} of ${n} with the rule and a quote.`, panel: scene("proof", 6) },
      ],
    },
    {
      id: "proof-ask", kind: "choice",
      ask: "A bike shop assistant writes: “Yes, the repair is free.” Its quote: “A bike light is free with each repair.” Your code finds this sentence on the page. What do you do?",
      options: ["Send it, because the quote really stands on the page", "Stop it, because the quote does not say this", "Stop it, because the model invented the quote"], ok: 1,
      miss: { 0: "The sentence is real, but only the light is free in it.", 2: "The code found the sentence on the page, so it is not invented." },
      hint: "What exactly is free in the quote?",
      then: ["A real quote must also back up the answer. And if the page is old, a wrong answer can pass both checks."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Three places, one order: the search, the prompt, the answer.",
      beats: [
        { say: "Let us follow the keyboard question once more, and check each of the three places.", pic: "The box “Question” is marked, with the question about the keyboard.", pipe: stop("question"), panel: { p: "stop", lines: [`“${keyboard.ask}”`] } },
        { say: "The search is place one. The right page is among the results.", pic: "The box “Search” is marked, with the page “Refund policy”.", pipe: stop("search"), panel: { p: "stop", title: "Among the results", lines: ["Refund policy"] } },
        { say: "The prompt is place two. We send only a few good pieces, and a rule that allows “I don’t know”.", pic: "The box “Prompt” is marked. It holds the rule, a piece of the refund page and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: ["Say if you don’t know", "Refund policy › Opened items", "“I opened a keyboard …”"] } },
        { say: "The model reads the pieces. With its answer, it also gives us the sentence that it used.", pic: "The box “Model” is marked, with the quote from the page.", pipe: stop("model"), panel: { p: "stop", title: "The quote", lines: [`“${samples.good.quote}”`] } },
        { say: "The answer is place three. Code finds the quote on the page, and a reader checks that it backs up the answer.", pic: "The box “Answer” is marked, with an answer that says 30 days.", pipe: stop("answer"), panel: { p: "stop", lines: [`“${samples.good.answer}”`] } },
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
