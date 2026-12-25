import model from "../../data/model.json";
import { data, tokensPerPage } from "../../lib/search";
import type { Lesson } from "../types";
import { scene } from "./scene";

const start = ["question", "prompt", "model", "answer"] as const;
const paged = ["question", "pages", "prompt", "model", "answer"] as const;
const full = ["question", "pages", "search", "prompt", "model", "answer"] as const;
const runs = model.runs;
const invented = (c: Record<string, number>) => runs - (c["no number"] ?? 0);
const say = (n: number) => (Math.round(n / 100) * 100).toLocaleString("en-US");
const tokens = model.tokens.map((t) => `“${t.trim()}”`);

export const rag: Lesson = {
  id: "rag", chapter: "search", title: "Why assistants make things up", minutes: 9, question: "rag",
  see: `You will see a model get the same customer question wrong again and again, and then you will see one page fix it.`,
  steps: [
    {
      id: "wrong", kind: "show", title: "A wrong answer that sounds right",
      keep: "The model never saw your pages, so it writes what sounds likely.",
      pipe: { show: [...start], focus: "prompt" },
      beats: [
        { say: "You work at Deskly, a small online shop. Its new AI assistant answers customers. One of them opened a pair of earbuds.", pic: "The customer’s question stands alone in the prompt.", panel: scene("days", 0) },
        { say: "Deskly has a help page for this. Opened earbuds can go back for 14 days.", pic: "The help page “Refund policy”, with “14 days” marked. It stands outside the prompt.", panel: scene("days", 1) },
        { say: `We sent the question to a real model ${runs} times. ${model.none["30 days"]} answers say 30 days.`, pic: `${runs} dots: ${model.none["14 days"]} at 14 days, ${model.none["30 days"]} at 30 days, and a few others.`, panel: scene("days", 2) },
        { say: "The help page was never in the prompt. So the model wrote a time that sounds normal for a shop. A false answer that sounds right is called a [[hallucination]].", pic: "The help page gets a stamp: never sent to the model.", panel: scene("days", 3) },
      ],
    },
    {
      id: "wrong-ask", kind: "choice",
      ask: "The assistant also promises free gift wrapping. Deskly has never offered that. Where does the promise come from?",
      options: ["Someone wrote it on a help page", "Many shops offer it, so it sounds likely", "The app sent it the page of another shop"], ok: 1,
      miss: { 0: "The model has not seen any help page yet.", 2: "The app sent no page at all. The prompt had only the question." },
      hint: "Where did the 30 days come from?",
      then: ["The model has read about many shops, but not about yours. It fills the gap with what is common."],
      panel: scene("days", 3),
    },
    {
      id: "page", kind: "show", title: "Put the page into the prompt",
      keep: "Put the right page into the prompt, next to the question.",
      beats: [
        { say: "Remember what the model can see: its training and the prompt. Training it again is slow and expensive. But we write the prompt ourselves.", pic: "The prompt has only the question. The help page stands outside.", panel: scene("days", 4) },
        { say: "So we put the help page into the prompt, next to the question.", pic: "The help page moves into the prompt.", pipe: { show: [...paged], focus: "prompt" }, panel: scene("days", 5) },
        { say: `We ask ${runs} times again. Now ${model.page["14 days"]} answers say 14 days.`, pic: `The dots move from 30 days to 14 days. ${model.page["30 days"]} stay at 30 days.`, panel: scene("days", 6) },
        { say: `${model.page["30 days"]} answers are still wrong. The page also names 30 days, for other items, and these answers mix up the two rules. So this is a big step, but not a guarantee.`, pic: `${model.page["14 days"]} dots at 14 days, and ${model.page["30 days"]} at 30 days.`, panel: scene("days", 7) },
      ],
    },
    {
      id: "page-ask", kind: "choice",
      ask: "Tomorrow Deskly changes the rule to 21 days. How does the assistant learn about it?",
      options: ["You train the model again", "You change the help page that goes into the prompt", "It finds out by itself after a few customers"], ok: 1,
      miss: { 0: "Training is slow and expensive, and you would repeat it after each change.", 2: "A model does not learn from its answers. It reads only the prompt." },
      hint: "Which of the two things that the model can see do you control?",
      then: ["The next prompt has the new page, so the next answer can say 21 days. This is why teams keep facts in pages, and not in the model."],
      panel: scene("days", 7),
    },
    {
      id: "all", kind: "show", title: "Why not send every page?",
      keep: "All pages may not fit into one prompt, you pay for each token, and a model can miss facts in a very long prompt.",
      beats: [
        { say: `We said that a model writes word by word. In fact it uses [[token|tokens]]: short words, or pieces of longer ones. Our model cuts “earbuds” into ${tokens.length}: ${tokens.slice(0, -1).join(", ")} and ${tokens.at(-1)}.`, pic: "The word “earbuds” falls into its tokens.", panel: scene("stack", 0) },
        { say: `One Deskly page has about ${tokensPerPage} tokens. All ${data.pages.length} pages have about ${say(data.pages.length * tokensPerPage)}.`, pic: "Two bars. Both are very short.", panel: scene("stack", 1) },
        { say: "Each model has a limit for one prompt, the [[context-window|context window]]. For some models it is 200,000 tokens, and for others a million or more.", pic: "A line marks a limit of 200,000 tokens. Deskly’s bar is far below it.", panel: scene("stack", 2) },
        { say: "5,000 pages are too many for the smaller limit. And you usually pay for each token, again with every question.", pic: `A third bar for 5,000 pages, about ${say(5000 * tokensPerPage)} tokens, crosses the line.`, panel: scene("stack", 3) },
        { say: "Even when all pages fit, a model can miss a fact among so many. A short prompt with the right page is safer.", pic: "The third bar is still far longer than the other two.", panel: scene("stack", 3) },
      ],
    },
    {
      id: "all-ask", kind: "choice",
      ask: "You have 3,000 pages. A customer asks how long a gift card lasts. What do you send to the model?",
      options: ["All 3,000 pages, so that nothing is missing", "The question, and the page about gift cards", "Only the question, because it is short"], ok: 1,
      miss: { 0: "They may not fit, and you would pay for 3,000 pages to answer one small question.", 2: "Then the model has no facts and writes what sounds likely." },
      hint: "Which text does the model need for this one answer?",
      then: ["Send what this question needs, and leave the rest out. So something must find the right page first."],
      panel: scene("stack", 3),
    },
    {
      id: "find", kind: "show", title: "Find the page first",
      keep: "RAG: search finds the page, the prompt carries it, and the model writes. A wrong page gives a wrong answer.",
      pipe: { show: [...full], focus: "search" },
      beats: [
        { say: "So the app searches its pages before it calls the model. It looks for the page that fits the question.", pic: "Six help pages. Search picks “Refund policy”.", panel: scene("find", 0) },
        { say: "The found page goes into the prompt, and the model writes the answer from it. This is [[rag|RAG]], short for retrieval-augmented generation: first find, then write.", pic: "The page moves from the shelf into the prompt.", panel: scene("find", 1) },
        { say: `But search can pick the wrong page. We sent the page about the guarantee, which has no return time. ${invented(model.wrong)} of ${runs} answers still name one.`, pic: `The wrong page is in the prompt. ${invented(model.wrong)} dots stand at a return time, but the page gives none.`, panel: scene("find", 2) },
        { say: `A rule helps: “If the page does not answer the question, say that you don’t know.” Now ${invented(model.wrongRule)} answers name a time. That is fewer, but not zero.`, pic: `The rule is in the prompt. ${invented(model.wrong) - invented(model.wrongRule)} dots move to “no time”.`, panel: scene("find", 3) },
      ],
    },
    {
      id: "find-ask", kind: "choice",
      ask: "Your assistant uses RAG. It tells a customer a wrong price, and it sounds sure. What do you check first?",
      options: ["Which page search put into the prompt", "Whether a larger model gives the right price", "Whether the temperature is too high"], ok: 0,
      miss: { 1: "A larger model can’t know your price either. It must be in the prompt.", 2: "Less luck makes the answers more alike, but not more true." },
      hint: "What did the model write when it had the guarantee page?",
      then: ["If the wrong page went in, the model had no right text to read. So good assistants show their source page, and good teams test their search."],
      panel: scene("find", 3),
    },
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "An answer is only as good as the page that search finds.",
      beats: [
        {
          say: "Follow one question through a RAG system. The model comes near the end. Most of the work is finding the right page, and the next lessons show how.", pic: "A dot moves from the question through search, prompt and model to the answer.",
          pipe: { show: [...full], ride: ["question", "search", "prompt", "model", "answer"] },
          panel: { p: "walk", stops: [
            { at: "question", text: "“I opened the earbuds. How many days do I have?”" },
            { at: "search", text: "It looks through the help pages and finds “Refund policy”." },
            { at: "prompt", text: "Rules, the found page and the question, in one text." },
            { at: "model", text: "It reads the page and writes the answer." },
            { at: "answer", text: "“You have 14 days.” The source page stands next to it." },
          ] },
        },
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
