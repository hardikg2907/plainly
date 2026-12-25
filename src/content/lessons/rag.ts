import model from "../../data/model.json";
import { data, tokensPerPage } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const start: NodeId[] = ["question", "prompt", "model", "answer"];
const full: NodeId[] = ["question", "pages", "search", "prompt", "model", "answer"];
const ride: NodeId[] = ["question", "search", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: full, focus: at, past: ride.slice(0, ride.indexOf(at)) });
const runs = model.runs;
const invented = (c: Record<string, number>) => runs - (c["no number"] ?? 0);
const say = (n: number) => (Math.round(n / 100) * 100).toLocaleString("en-US");
const NUMBERS = ["no", "one", "two", "three", "four", "five"];

export const rag: Lesson = {
  id: "rag", chapter: "search", title: "Why assistants make things up", minutes: 11, question: "rag",
  see: `You will see a model get the same customer question wrong again and again, and then you will see one page fix it.`,
  steps: [
    {
      id: "wrong", kind: "show", title: "A wrong answer that sounds right",
      keep: "The model never saw your pages, so it writes what sounds likely.",
      beats: [
        { say: "This is the assistant from the last lesson. The question goes into the prompt, and the model writes the answer.\nNow it gets a real job, in a shop. The two pale boxes come later in this lesson.", pic: "The diagram with four boxes: question, prompt, model, answer. Two more boxes are pale.", pipe: { show: start } },
        { say: "You work at Deskly, a small online shop. Its new assistant answers the customers.\nOne of them has opened a pair of earbuds, and wants to send them back.", pic: "The customer’s question stands alone in the prompt: “I opened the earbuds. How many days do I have to return them?”", panel: scene("days", 0) },
        { say: "Let us first look up the right answer. Deskly has a help page about it.\nOpened earbuds can go back for 14 days.", pic: "The help page “Refund policy”, with “14 days” marked. It stands outside the prompt.", panel: scene("days", 1) },
        { say: `Now we send the question to a real model, ${runs} times. Each dot is one answer.\n${model.none["30 days"]} answers say 30 days. Only ${model.none["14 days"]} say 14.`, pic: `${runs} dots: ${model.none["14 days"]} at 14 days, ${model.none["30 days"]} at 30 days, and a few others.`, panel: scene("days", 2) },
        { say: "Why 30? The model never saw our help page, because nobody put it into the prompt.\nSo it wrote a time that sounds normal for a shop. Even the right answers were only luck.", pic: "The help page gets a stamp: not in the prompt.", panel: scene("days", 3) },
        { say: "A false answer that sounds right has a name: [[hallucination]].\nThe model did not break. It did what it always does, and wrote likely words.", pic: "The same picture. The help page still stands outside the prompt.", panel: scene("days", 3) },
      ],
    },
    {
      id: "wrong-ask", kind: "choice",
      ask: "The assistant also promises free gift wrapping. Deskly has never offered that. Where does the promise come from?",
      options: ["Someone wrote it on a help page", "Many shops offer it, so it sounds likely", "The app sent it the page of another shop"], ok: 1,
      miss: { 0: "The model has not seen any help page yet.", 2: "The app sent no page at all. The prompt had only the question." },
      hint: "Where did the 30 days come from?",
      then: ["The model has read about many shops, but not about yours. It fills the gap with what is common."],
    },
    {
      id: "page", kind: "show", title: "Put the page into the prompt",
      keep: "Put the right page into the prompt, next to the question.",
      beats: [
        { say: "How can we repair this? The model knows only two things: its training and the prompt.\nWe could train it again, with our own pages. But that is slow and expensive.", pic: "The prompt has only the question. The help page stands outside.", panel: scene("days", 4) },
        { say: "The prompt is much easier to change, because our own app writes it.\nSo we put the help page into the prompt, together with the question.", pic: "The help page moves into the prompt.", panel: scene("days", 5) },
        { say: `Then we ask the same model the same question, again ${runs} times.\nNow ${model.page["14 days"]} answers say 14 days. The model did not change. It only got the right page.`, pic: `The dots move from 30 days to 14 days. ${model.page["30 days"]} stay at 30 days.`, panel: scene("days", 6) },
        { say: `But ${model.page["30 days"]} answers still say 30 days. The page names this number too, for other items, and these answers mixed up the two rules.\nSo the page helps a lot, but it is not a guarantee.`, pic: "On the page, “30 days” is marked too. It stands in the rule for all other opened items.", panel: scene("days", 7) },
      ],
    },
    {
      id: "page-ask", kind: "choice",
      ask: "Tomorrow Deskly changes the rule to 21 days. How does the assistant learn about it?",
      options: ["You train the model again", "You change the help page that goes into the prompt", "It finds out by itself after a few customers"], ok: 1,
      miss: { 0: "Training is slow and expensive, and you would repeat it after each change.", 2: "A model does not learn from its answers. It reads only the prompt." },
      hint: "Which of the two things that the model knows can you change easily?",
      then: ["The next prompt has the new page, so the next answer can say 21 days. This is why teams keep facts in pages, and not in the model."],
    },
    {
      id: "all", kind: "show", title: "Why not send every page?",
      keep: "All pages may not fit into one prompt, you pay for each token, and a model can miss facts in a very long prompt.",
      beats: [
        { say: `One page helped. But Deskly has ${data.pages.length} help pages, and the next customer asks something else.\nSo why don’t we just send all of them, every time?`, pic: `${data.pages.length} small pages, side by side.`, panel: scene("stack", 0) },
        { say: `For this, we need to measure text. A model cuts it into [[token|tokens]]: short words, or pieces of longer ones.\nOur model cuts “earbuds” into ${NUMBERS[model.tokens.length]}. So “word by word” really means token by token.`, pic: `The word “earbuds” falls into its tokens: ${model.tokens.map((t) => `“${t.trim()}”`).join(", ")}.`, panel: scene("stack", 1) },
        { say: `Now we can count. One Deskly page has about ${tokensPerPage} tokens.\nAll ${data.pages.length} pages together have about ${say(data.pages.length * tokensPerPage)}. Is that a lot?`, pic: "Two bars. Both are very short.", panel: scene("stack", 2) },
        { say: "No. Each model has a limit for one prompt, called the [[context-window|context window]].\nFor some models it is 200,000 tokens, and for others a million or more. Our pages fit easily.", pic: "A line marks a limit of 200,000 tokens. Deskly’s bar is far below it.", panel: scene("stack", 3) },
        { say: `But think of a company with 5,000 pages. That makes about ${say(5000 * tokensPerPage)} tokens.\nThis is more than twice the smaller limit, so the pages don’t fit.`, pic: "A third bar for 5,000 pages crosses the line.", panel: scene("stack", 4) },
        { say: "With a larger limit, they would fit. But you usually pay for each token.\nAnd you pay for all the pages again with every question, even a small one.", pic: "Three questions, one under the other. Each one has the same full bar.", panel: scene("stack", 5) },
        { say: "There is one more problem. In tests, models got less reliable as the prompt got longer.\nSo even when the right page is there, the model can miss it among so many others.", pic: "A large field of small pages. One of them is marked, and it is hard to find.", panel: scene("stack", 6) },
      ],
    },
    {
      id: "all-ask", kind: "choice",
      ask: "You have 3,000 pages. A customer asks how long a gift card lasts. What do you send to the model?",
      options: ["All 3,000 pages, so that nothing is missing", "The question, and the page about gift cards", "Only the question, because it is short"], ok: 1,
      miss: { 0: "They may not fit, and you would pay for 3,000 pages to answer one small question.", 2: "Then the model has no facts and writes what sounds likely." },
      hint: "Which text does the model need for this one answer?",
      then: ["Send what this question needs, and leave the rest out. So something must find the right page first."],
    },
    {
      id: "find", kind: "show", title: "Find the page first",
      keep: "RAG: search finds the page, the prompt carries it, and the model writes. A wrong page gives a wrong answer.",
      beats: [
        { say: "So for each question, we send only the page that fits. But who finds this page?\nThe app does. Before it calls the model, it searches the help pages.", pic: "The diagram has two new boxes: the pages, and the search between the question and the prompt.", pipe: { show: full, focus: "search" } },
        { say: "Here is our question about the earbuds again, with a few of the help pages.\nThe search picks “Refund policy”.", pic: "Six help pages under the prompt. “Refund policy” is marked.", panel: scene("find", 0) },
        { say: "The app puts this page into the prompt, and the model writes its answer from it.\nThis is called [[rag|RAG]], short for retrieval-augmented generation. “Retrieval” means finding.", pic: "The page “Refund policy” moves into the prompt.", panel: scene("find", 1) },
        { say: "But what happens when the search picks the wrong page?\nWe tried it with the page about the guarantee. It says nothing about sending things back.", pic: "Now the page “Two-year guarantee” is in the prompt.", panel: scene("find", 2) },
        { say: `“I don’t know” would be the honest answer now. But ${invented(model.wrong)} of ${runs} answers still name a return time.\nSome of them even say 14 days. That is only luck, because the page does not say it.`, pic: `${invented(model.wrong)} dots stand at a return time, and ${runs - invented(model.wrong)} at “no time”.`, panel: scene("find", 3) },
        { say: `We can add a rule to the prompt: “If the page does not answer the question, say that you don’t know.”\nNow only ${invented(model.wrongRule)} answers name a time. That is better, but it is not zero.`, pic: `The rule stands in the prompt. ${invented(model.wrong) - invented(model.wrongRule)} dots move to “no time”.`, panel: scene("find", 4) },
      ],
    },
    {
      id: "find-ask", kind: "choice",
      ask: "Your assistant uses RAG. It tells a customer a wrong price, and it sounds sure. What do you check first?",
      options: ["Which page search put into the prompt", "Whether a larger model gives the right price", "Whether the temperature is too high"], ok: 0,
      miss: { 1: "A larger model can’t know your price either. It must be in the prompt.", 2: "Less luck makes the answers more alike, but not more true." },
      hint: "What did the model write when it had the guarantee page?",
      then: ["If the wrong page went in, the model had no right text to read. So good assistants show their source page, and good teams test their search."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "An answer is only as good as the page that search finds.",
      beats: [
        { say: "Let us follow the earbuds question through the whole assistant.", pic: "The box “Question” is marked, with the text “I opened the earbuds. How many days do I have?”", pipe: stop("question"), panel: { p: "stop", lines: ["“I opened the earbuds. How many days do I have?”"] } },
        { say: "The search looks through the help pages and picks the one that fits.", pic: "The box “Search” is marked, with the page “Refund policy”.", pipe: stop("search"), panel: { p: "stop", title: "The found page", lines: ["Refund policy"] } },
        { say: "The app writes one text for the model: the rule, the found page and the question.", pic: "The box “Prompt” is marked. It holds the rule, the page and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: ["Say if you don’t know", "Refund policy: … 14 days …", "“I opened the earbuds …”"] } },
        { say: "The model reads all of it. This time the fact is there, so it does not have to guess.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads the rule, the page and the question"] } },
        { say: "The customer gets the right answer, with its source. It is only as good as the page that the search finds, so the next lessons are about the search.", pic: "The box “Answer” is marked, with the finished answer and its source page.", pipe: stop("answer"), panel: { p: "stop", lines: ["“You have 14 days to return them.”", "Source: Refund policy"] } },
      ],
    },
  ],
  links: [
    { title: "What is Retrieval-Augmented Generation (RAG)?", from: "IBM Technology", url: "https://www.youtube.com/watch?v=T-D1OfcDW1M", type: "Video", length: "7 min", why: "The same idea, drawn on a board." },
  ],
  sources: [
    { title: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks", from: "Lewis and others", url: "https://arxiv.org/abs/2005.11401", year: 2020, backs: "The first paper about RAG: search first, then write. New facts need new pages, not new training." },
    { title: "Reduce hallucinations", from: "Claude docs", url: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations", year: 2026, backs: "Let the model say “I don’t know”. This helps, but it does not stop every wrong answer." },
    { title: "Fine-Tuning or Retrieval?", from: "Ovadia and others", url: "https://arxiv.org/abs/2312.05934", year: 2023, backs: "In their tests, search added facts better than more training did." },
    { title: "Understanding and counting tokens", from: "OpenAI Help Center", url: "https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens", year: 2026, backs: "A token is a short word or a part of one. 100 tokens are about 75 English words." },
    { title: "Context windows", from: "Claude docs", url: "https://platform.claude.com/docs/en/build-with-claude/context-windows", year: 2026, backs: "Each model has a limit for one call, such as 200,000 or a million tokens." },
    { title: "Context Rot: How Increasing Input Tokens Impacts LLM Performance", from: "Chroma", url: "https://www.trychroma.com/research/context-rot", year: 2025, backs: "In tests with 18 models, answers got less reliable as the prompt got longer." },
  ],
};
