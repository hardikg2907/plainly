import type { Question } from "./types";

/** The interview questions of the written lessons. The planned ones stand in planned.ts. */
export const QUESTIONS: Question[] = [
  {
    id: "model", topic: "Model basics", text: "What does a language model do when it writes an answer, and why can the same question get two different answers?",
    short: "What does a language model do when it writes an answer?",
    parts: [
      { name: "One token at a time", text: "It reads the text so far and picks a likely next token. Then it does this again, until the answer is complete." },
      { name: "Why answers differ", text: "Several next tokens are likely, and the model samples one of them by its probability. A setting called temperature makes this more or less random." },
      { name: "What it knows", text: "It knows its training text and the prompt. It can’t see our files, our database or earlier chats." },
      { name: "What follows", text: "Likely is not the same as true. So I put the facts into the prompt, and I check the answers." },
    ],
    more: [
      { q: "Why does a long chat cost more with each message?", a: "The model is stateless: it keeps nothing between two answers. So the app sends all earlier messages again. The tenth question carries nine old ones and their answers, and you pay to read them each time." },
      { q: "Are the answers correct at temperature 0?", a: "No. They are nearly always the same, but not more true. If the most likely token is wrong, you get the same wrong token each time." },
    ],
  },
  {
    id: "rag", topic: "Search", text: "Our assistant gives wrong answers about our own documents. Why does this happen, and how would you fix it?",
    short: "Our assistant gives wrong answers about our own documents. Why?",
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
  },
  {
    id: "embed", topic: "Search", text: "How does vector search find a page that shares no words with the question?",
    short: "How does vector search find a page that shares no words?",
    parts: [
      { name: "The idea", text: "An embedding model turns a text into an embedding, a vector. Similar meanings get similar vectors." },
      { name: "The steps", text: "I embed all pages once and store the vectors. When a question arrives, I embed it as the query and take the top results." },
      { name: "The score", text: "“Close” is measured with cosine similarity. I compare the scores of one query with each other, because a good match can be far below 1." },
      { name: "The trap", text: "Queries and pages must use the same embedding model. If I change the model, I embed every page again first." },
    ],
    more: [
      { q: "Where would you store the vectors?", a: "In Postgres with the extension pgvector, if we already run Postgres. A separate vector database makes sense when the size or a special feature needs it." },
      { q: "Is it still fast with 10 million pages?", a: "Not if it compares the query with every page. An index such as HNSW links each point to its neighbours and skips most of the others. It is much faster, but it can miss a few right results." },
    ],
  },
  {
    id: "docs", topic: "Search", text: "Your assistant answers well from your help pages, and badly from your PDF files. Why, and what do you do?",
    short: "Answers from PDF files are bad. Why, and what do you do?",
    parts: [
      { name: "Look first", text: "I print the extracted text of a few files and read it next to them. A bad read gives no error." },
      { name: "The cause", text: "A PDF stores text at positions, so columns can mix and table numbers can lose their column names. A scan can turn one character into another." },
      { name: "The repair", text: "I read one column after the other, and write the column names into each row. For scans, I check codes and numbers." },
      { name: "Changes", text: "I save a hash of each file, so that I read changed files again and remove the text of deleted ones." },
    ],
    more: [
      { q: "Which library do you use to read PDFs?", a: "It depends on the files. I try a few on our own files and read what comes out. A table tool can find no row at all with its normal settings." },
      { q: "How do you know that the repair helped?", a: "I ask the same questions before and after, and I read the answers. The search can find the same rows while the answers change." },
      { q: "What do you do with a bad scan?", a: "I scan again at a higher quality if I can. I check codes against a list, and a person checks the ones that fit no list." },
    ],
  },
  {
    id: "chunk", topic: "Search", text: "How do you chunk documents for search, and how do you choose the chunk size?",
    short: "How do you chunk documents, and choose the chunk size?",
    parts: [
      { name: "Why chunk", text: "One chunk should hold one idea, so retrieval can find it and the prompt stays short." },
      { name: "Too small", text: "Tiny chunks lose their meaning. A number gets cut away from the word that explains it." },
      { name: "Too large", text: "Large chunks mix many topics into one point, and they send text that nobody needs." },
      { name: "How I choose", text: "I cut at headings and add the page title to each chunk. For long sections I start with a chunk size near 500 tokens, and I compare sizes on real questions." },
    ],
    more: [
      { q: "What is overlap for?", a: "Each chunk repeats the end of the one before, so a sentence at the cut is not lost. It costs extra storage and gives some repeated results." },
      { q: "What about tables and PDFs?", a: "I read the extracted text first. I keep a table together with its header row, and scanned pages need OCR before anything else." },
    ],
  },
  {
    id: "hybrid", topic: "Search", text: "Users say the assistant can’t find error codes, but the pages exist. Why, and what do you do?",
    short: "Users say the assistant can’t find error codes. Why?",
    parts: [
      { name: "The cause", text: "Vector search matches meaning. A code has very little, and pages full of codes look alike, so it often picks the wrong one." },
      { name: "The fix", text: "I add keyword search, such as BM25, and run both. That is hybrid search." },
      { name: "Fusion", text: "I fuse the two lists by rank, with reciprocal rank fusion, because the scores use different scales." },
      { name: "The cost", text: "Weak keyword results can push down good pages for normal questions. I measure each group, with enough questions to rule out luck. I add a reranker only if it helps there." },
    ],
    more: [
      { q: "Why not add the two scores?", a: "Cosine similarity stops at 1, and BM25 has no fixed limit. So the keyword score can decide almost everything." },
      { q: "What does a reranker do?", a: "It is often a cross-encoder: it reads the query and one page together and gives a better score. It adds latency, so it only gets a short list, such as the top 50." },
    ],
  },
  {
    id: "measure", topic: "Search", text: "How do you know that your new search is better than the old one?",
    short: "How do you know that your new search is better?",
    parts: [
      { name: "The test set", text: "I collect real questions and mark the right page for each. I start with 30 to 50." },
      { name: "The score", text: "I run old and new on the same set, and compare recall@k and MRR." },
      { name: "The groups", text: "I look at each kind of question, because one total can hide a group that got worse. A small difference may not be statistically significant, so I add more questions." },
      { name: "The habit", text: "I run it after every change to catch regressions, add real mistakes to the set, and test the answers separately." },
    ],
    more: [
      { q: "Recall is high, but users are unhappy. Why?", a: "Search may find the right page while the answer is still wrong. Or the test questions don’t look like the real ones." },
      { q: "Can a model write the test questions?", a: "It can help to add more, but it often uses words from the page that a customer would not know. That can make search look too good, so I check them and keep real questions as the base." },
    ],
  },
  {
    id: "grounded", topic: "Search", text: "The right page was in the prompt, and the answer is still wrong. What do you do?",
    short: "The right page was in the prompt. Why is the answer wrong?",
    parts: [
      { name: "Find the place", text: "I look at the steps of one wrong answer, from the front: the search, the prompt, the answer. Then I ask several times with only the right page. If the answers get much better, the other pages were distractors." },
      { name: "Help the model", text: "I send a few good chunks. I ask for a quote for each claim, and I allow “I don’t know”." },
      { name: "Check the answer", text: "Code checks that each quote is really on the page. Then a person or an LLM judge checks that the quote backs up the claim." },
      { name: "The price", text: "A strict instruction can also refuse good questions. So I count two errors: wrong answers, and wrong refusals, when the page has the answer." },
    ],
    more: [
      { q: "Would a larger model fix it?", a: "Sometimes. If the answer is wrong with only the right page in the prompt, I try a stronger model. First I read the page myself, because the text may be unclear." },
      { q: "Where in the prompt do you put the best page?", a: "In some tests, models were lost in the middle: they used the start and the end of a long prompt best. Other tests saw no clear effect. So I keep the prompt short, and I test the order on our own questions." },
    ],
  },
  {
    id: "chat", topic: "Search", text: "Our assistant answers a first question well, but follow-up questions get wrong pages. Why, and what do you do?",
    short: "Follow-up questions get wrong pages. Why, and what do you do?",
    parts: [
      { name: "The cause", text: "The query is only the last message. A follow-up question such as “How long do I have?” does not name its topic, so the search can't find the right chunks." },
      { name: "The repair", text: "Query rewriting: a model writes a standalone question from the last few messages. The whole chat as the query is simpler, but old topics then pull the search." },
      { name: "Keep it safe", text: "I send the first message as it is, and use temperature 0. Code checks that no code got lost, and falls back to the message." },
      { name: "The price", text: "It is one more model call for each later message, so it adds latency and tokens. A rewrite can also be wrong or a hallucination, so I test it on real chats." },
    ],
    more: [
      { q: "Why not just send the whole chat to the search?", a: "It is free, and it works well while the chat keeps one topic. After a change of topic, the old words can pull the search away from the new question." },
      { q: "Do you rewrite every message?", a: "Every message that has an earlier one. A word rule saves calls, but it misses follow-up questions with no word such as “it” or “that”." },
      { q: "How do you test a rewrite?", a: "I collect real follow-up questions with their right page, and compare recall@3 on the same list. I also read the rewrites, because a score can't show why one failed." },
    ],
  },
  {
    id: "scale", topic: "Search", text: "We go from 40 pages to 10 million, and each customer may see only their own. What changes in the search?",
    short: "10 million pages, and each customer sees only their own. What changes?",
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
    ],
  },
];
export const questionOf = (id: string) => QUESTIONS.find((q) => q.id === id)!;
