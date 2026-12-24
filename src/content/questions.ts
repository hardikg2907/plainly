import type { Question } from "./types";

/** The ten questions of the day 0 check. `parts` is empty while the chapter for the topic is not written. */
export const QUESTIONS: Question[] = [
  {
    id: "rag", topic: "Search", text: "Our assistant gives wrong answers about our own documents. Why does this happen, and how would you fix it?",
    parts: [
      { name: "The cause", text: "The model never saw our documents, so it writes what sounds likely." },
      { name: "The fix", text: "For each question, I search our pages and put the best few into the prompt. That is RAG." },
      { name: "Why not send everything", text: "All pages may not fit in the context window, and they make each question slower and more expensive." },
      { name: "The limit", text: "If search finds the wrong page, the answer is wrong. So I show the source, allow “I don’t know”, and test the search." },
    ],
    more: [
      { q: "When would you not use RAG?", a: "When the answer is one row in a database, or when all the text is small enough to send every time." },
      { q: "Why not fine-tune the model on the documents?", a: "Fine-tuning is better at changing how a model writes than at adding facts. You would repeat it when a page changes, and it can’t show a source." },
    ],
  },
  {
    id: "embed", topic: "Search", text: "How does vector search find a page that shares no words with the question?",
    parts: [
      { name: "The idea", text: "An embedding model turns text into a list of numbers. Similar meanings get similar numbers." },
      { name: "The steps", text: "I embed all pieces once, embed the question when it arrives, and take the pieces with the highest cosine similarity." },
      { name: "The speed", text: "With a lot of data I add an index such as HNSW. It is fast, but it can miss a few right results." },
      { name: "The trap", text: "Questions and pages must use the same embedding model. If I change the model, I embed everything again." },
    ],
    more: [
      { q: "Where would you store the vectors?", a: "In Postgres with pgvector, if we already run Postgres. A separate vector database makes sense when the size or a special feature needs it." },
      { q: "Is a score of 0.54 good?", a: "It depends on the model. I compare scores of the same search with each other, and I check the limit on real questions." },
    ],
  },
  {
    id: "chunk", topic: "Search", text: "How do you split documents for search, and how do you choose the size?",
    parts: [
      { name: "Why split", text: "One piece should hold one idea, so search can find it and the prompt stays short." },
      { name: "Too small", text: "Tiny pieces lose their meaning. A number gets cut away from the word that explains it." },
      { name: "Too large", text: "Large pieces mix many topics into one point, and they send text that nobody needs." },
      { name: "How I choose", text: "I cut at headings, add the page title to each piece, and compare sizes on real questions." },
    ],
    more: [
      { q: "What is overlap for?", a: "Each piece repeats the end of the one before, so a sentence at the cut is not lost. It costs extra storage and gives some repeated results." },
      { q: "What about tables and PDFs?", a: "I read the extracted text first. I keep a table together with its header row, and scanned pages need text recognition before anything else." },
    ],
  },
  {
    id: "hybrid", topic: "Search", text: "Users say the assistant can’t find error codes, but the pages exist. Why, and what do you do?",
    parts: [
      { name: "The cause", text: "Vector search matches meaning. A code has almost none, and pages full of codes all look alike." },
      { name: "The fix", text: "I add keyword search, such as BM25, and run both. That is hybrid search." },
      { name: "How to join", text: "I join by place with reciprocal rank fusion, because the two scores use different scales." },
      { name: "The cost", text: "Weak keyword results can push down good pages for normal questions. I measure both groups, and I may add a reranker." },
    ],
    more: [
      { q: "Why not add the two scores?", a: "Cosine similarity stops at 1 and BM25 has no limit. So the keyword score decides almost everything." },
      { q: "What does a reranker do?", a: "It reads the question and one page together and gives a better score. It is slow, so it only gets the best 20 or so." },
    ],
  },
  {
    id: "measure", topic: "Search", text: "How do you know that your new search is better than the old one?",
    parts: [
      { name: "The test set", text: "I collect real questions and mark the right page for each. I start with 30 to 50." },
      { name: "The score", text: "I run old and new on the same set, and compare recall@k and MRR." },
      { name: "The groups", text: "I look at each kind of question, because one total can hide a group that got worse." },
      { name: "The habit", text: "I run it on every change, add real failures to the set, and test the final answers separately." },
    ],
    more: [
      { q: "Recall is high, but users are unhappy. Why?", a: "Search may find the right page while the answer is still wrong. Or the test questions don’t look like the real ones." },
      { q: "Can a model write the test questions?", a: "It can help to add more, but it copies words from the page. That makes search look too good, so I check them and keep real questions as the base." },
    ],
  },
  { id: "json", topic: "Model basics", text: "Your model must return JSON, but sometimes it breaks your app. What do you do?", parts: [], more: [] },
  { id: "agent", topic: "Agents", text: "Your agent calls the same tool again and again. How do you find out why, and how do you stop it?", parts: [], more: [] },
  { id: "judge", topic: "Evals", text: "You use one model to grade the answers of another. Why should anyone trust that grade?", parts: [], more: [] },
  { id: "inject", topic: "Security", text: "A user uploads a document that says “ignore your rules”. What can go wrong, and how do you protect the app?", parts: [], more: [] },
  { id: "cost", topic: "Cost and speed", text: "Your AI feature is slow and costs too much. Where do you look first?", parts: [], more: [] },
];
export const questionOf = (id: string) => QUESTIONS.find((q) => q.id === id)!;
