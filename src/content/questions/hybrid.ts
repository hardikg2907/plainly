import type { Question } from "../types";

export const question: Question = {
  id: "hybrid", topic: "Search", text: "Users say the assistant can’t find error codes, but the pages exist. Why, and what do you do?",
  short: "Users say the assistant can’t find error codes. Why?",
  followUp: { from: 2, more: [] },
  parts: [
    { name: "The cause", text: "Vector search matches meaning. A code has very little, and pages full of codes look alike, so it often picks the wrong one." },
    { name: "The fix", text: "I add keyword search, such as BM25, and run both. That is hybrid search." },
    { name: "Fusion", text: "I fuse the two lists by rank, with reciprocal rank fusion, because the scores use different scales." },
    { name: "The cost", text: "Weak keyword results can push down good pages for normal questions. I measure each group, with enough questions to rule out luck. I add a reranker only if it helps there." },
  ],
  more: [
    { q: "What about product codes that look alike, such as SKU-4417 and SKU-4471?", a: "For vector search, their pages are close. Keyword search treats the two codes as different words. So I run both, and I check how my search cuts a code into words." },
    { q: "Why not add the two scores?", a: "Cosine similarity stops at 1, and BM25 has no fixed limit. So the keyword score can decide almost everything." },
    { q: "What does a reranker do?", a: "It is often a cross-encoder: it reads the query and one page together and gives a better score. It adds latency, so it only gets a short list, such as the top 50." },
  ],
};
