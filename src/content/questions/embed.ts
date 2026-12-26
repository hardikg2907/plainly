import type { Question } from "../types";

export const question: Question = {
  id: "embed", topic: "Search", text: "How does vector search find a page that shares no words with the question?",
  short: "How does vector search find a page that shares no words?",
  followUp: { from: 1, more: [1] },
  parts: [
    { name: "The idea", text: "An embedding model turns a text into an embedding, a vector. Similar meanings get similar vectors." },
    { name: "The steps", text: "I embed all pages once and store the vectors. When a question arrives, I embed it as the query and take the top results." },
    { name: "The score", text: "“Close” is measured with cosine similarity. I compare the scores of one query with each other, because a good match can be far below 1." },
    { name: "The trap", text: "Queries and pages must use the same embedding model. If I change the model, I embed every page again first." },
  ],
  more: [
    { q: "Where would you store the vectors?", a: "In Postgres with the extension pgvector, if we already run Postgres. A separate vector database makes sense when the size or a special feature needs it." },
    { q: "Is it still fast with 10 million pages?", a: "Not if it compares the query with every page. Then the database builds a shortcut, called an index. One kind, HNSW, links each vector to near ones, and the search follows these links and skips most vectors. It is much faster, but it can miss a few right results." },
  ],
};
