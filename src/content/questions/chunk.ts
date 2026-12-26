import type { Question } from "../types";

export const question: Question = {
  id: "chunk", topic: "Search", text: "How do you chunk documents for search, and how do you choose the chunk size?",
  short: "How do you chunk documents, and choose the chunk size?",
  followUp: { from: 3, more: [] },
  parts: [
    { name: "Why chunk", text: "One chunk should hold one idea, so retrieval can find it and the prompt stays short." },
    { name: "Too small", text: "Tiny chunks lose their meaning. A number gets cut away from the word that explains it." },
    { name: "Too large", text: "Large chunks mix many topics into one point, and they send text that nobody needs." },
    { name: "How I choose", text: "I cut at headings and add the page title to each chunk. For long sections I start with a chunk size near 500 tokens, and I compare sizes on real questions." },
  ],
  more: [
    { q: "What is overlap for?", a: "Each chunk repeats the end of the one before. So a sentence at the cut stays whole in one chunk, if it is shorter than the overlap. It costs extra storage and gives some repeated results." },
    { q: "What about tables and PDFs?", a: "I read the extracted text first. I keep a table together with its header row, and scanned pages need OCR before anything else." },
  ],
};
