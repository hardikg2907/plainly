import type { Word } from "./types";
export const WORDS: Word[] = [
  { id: "model", name: "Language model", text: "A program that learned from a huge amount of text and writes the next words. ChatGPT and Claude are built on one. Often called an LLM." },
  { id: "hallucination", name: "Hallucination", text: "When a model writes something that sounds right but is false or has no source." },
  { id: "prompt", name: "Prompt", text: "Everything you send to the model in one call: your rules, the question and any pages." },
  { id: "token", name: "Token", text: "A small piece of text, about four characters of English. Models read, write and charge in tokens." },
  { id: "context-window", name: "Context window", text: "The most text, in tokens, that a model can handle in one call." },
  { id: "rag", name: "RAG", text: "Retrieval-augmented generation. You search your own text first, then the model answers from what you found." },
  { id: "embedding", name: "Embedding", text: "A list of numbers that stands for the meaning of a text. An embedding model makes it." },
  { id: "vector", name: "Vector search", text: "Search that compares embeddings, so it finds text with a similar meaning. A vector is a list of numbers." },
  { id: "cosine", name: "Cosine similarity", text: "A score for how much two embeddings point in the same direction. 1 means the same direction." },
  { id: "hnsw", name: "HNSW", text: "An index for vector search. It links each point to near points and walks towards the best ones, so it skips most rows." },
  { id: "chunk", name: "Chunk", text: "One piece of a longer document. Search works on chunks, not on whole documents." },
  { id: "overlap", name: "Overlap", text: "Text that two neighbouring chunks both contain, so nothing is lost at the cut." },
  { id: "bm25", name: "BM25", text: "The usual formula for keyword search. A word counts more when few pieces contain it." },
  { id: "hybrid", name: "Hybrid search", text: "Vector search and keyword search together, joined into one list." },
  { id: "rrf", name: "Reciprocal rank fusion", text: "A way to join result lists by place. Each list gives a page 1 ÷ (60 + place) points. Short name: RRF." },
  { id: "reranker", name: "Reranker", text: "A second model that reads the question together with each found page and puts the pages in a better order." },
  { id: "test-set", name: "Test set", text: "Fixed questions with known right answers. You use the same set before and after a change. Also called a golden set." },
  { id: "recall", name: "Recall@k", text: "How often the right page is in the first k results. When each question has one right page, some people call it hit rate." },
  { id: "mrr", name: "MRR", text: "Mean reciprocal rank. 1 point for first place, 1/2 for second, 1/3 for third, then the average over all questions." },
  { id: "faithfulness", name: "Faithfulness", text: "Whether every claim in an answer is backed by the pages that the model was given." },
];
export const wordOf = (id: string) => WORDS.find((w) => w.id === id);
