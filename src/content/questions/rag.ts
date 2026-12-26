import type { Question } from "../types";

export const question: Question = {
  id: "rag", topic: "Search", text: "Our assistant gives wrong answers about our own documents. Why does this happen, and how would you fix it?",
  short: "Our assistant gives wrong answers about our own documents. Why?",
  followUp: { from: 1, more: [] },
  parts: [
    { name: "The cause", text: "The model never saw our documents, so it writes what sounds likely. That is a hallucination." },
    { name: "The fix", text: "For each question, I retrieve the best few of our pages and put them into the prompt. That is RAG." },
    { name: "Why not send everything", text: "All pages may not fit in the context window. Even if they fit, each question gets slower and more expensive, and a model can miss a fact in a very long prompt." },
    { name: "The limit", text: "If retrieval brings the wrong page, the answer is wrong. So I show the source, allow “I don’t know” in the system prompt, and test retrieval." },
  ],
  more: [
    { q: "When would you not use RAG?", a: "When the answer is one row in a database, or when all the text is small enough to send every time." },
    { q: "RAG is in place, and an answer is still wrong. Where do you look first?", a: "At the prompt that went to the model. If the right page is not in it, I repair the retrieval. If the page is there, I look at the page and at the model." },
  ],
};
