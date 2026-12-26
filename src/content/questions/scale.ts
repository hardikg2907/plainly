import type { Question } from "../types";

export const question: Question = {
  id: "scale", topic: "Search", text: "We go from 40 pages to 10 million, and each customer may see only their own. What changes in the search?",
  short: "10 million pages, and each customer sees only their own. What changes?",
  followUp: { from: 0, more: [0, 1] },
  parts: [
    { name: "The index", text: "Exact search is too slow at this size. An ANN index such as HNSW compares only a small part, but it can miss some. So I measure its recall against exact search." },
    { name: "The rights", text: "The app takes the tenant from the login, never from the prompt. Every search uses it as a metadata filter while it searches, so private text never reaches the model." },
    { name: "Fresh pages", text: "The index is a copy. When a page changes or is deleted, I re-index it. I also compare both lists regularly, so the index does not go stale." },
    { name: "The order", text: "A reranker can sort a short list again. I add it only when my test shows that it helps enough for the extra time." },
  ],
  more: [
    { q: "Why not give each tenant their own index?", a: "This is the strongest wall between them, and it is a good choice for a few large tenants. With many thousands of small ones, it is a lot to run. Then I share one index and filter by tenant in every search." },
    { q: "Do you always need an index?", a: "No. If a tenant has only a few thousand chunks, I can use exact search. It is fast enough, and it misses nothing." },
    { q: "How do you estimate the memory of a vector index?", a: "For each chunk, I count the numbers of its vector times the bytes for one number, and then the links, which M sets. That times the number of chunks is a good first estimate. If it is too much, I use quantization and measure what the search loses." },
    { q: "What is IVF, and when would you choose it?", a: "IVF, IVFFlat in pgvector, puts the vectors into groups and searches only the closest groups. It builds faster and uses less memory than HNSW, but has a worse balance of speed and recall." },
  ],
};
