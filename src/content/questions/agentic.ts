import type { Question } from "../types";

export const question: Question = {
  id: "agentic", topic: "Agentic search", text: "Your RAG app searches once and answers. When do you let the model search several times instead?",
  followUp: { from: 1, more: [] },
  parts: [
    { name: "Where one search ends", text: "One search knows only the words of the question. When the first page names the second one, such as a part number, no query can hold this name yet. More pages or a rewritten query do not repair that for sure." },
    { name: "Sort the questions", text: "I ask: does the question hold a word of each page that is needed? Then one fixed search stays. It is one call, cheaper, and it always looks. When the path is always the same, my code follows it, without a model." },
    { name: "Let the model search", text: "For the others, the search becomes a tool. The model writes a query, opens a page, and searches again with what it has read. This is agentic search, or agentic RAG. A good ranked search stays under it." },
    { name: "Check what it opened", text: "An agent can also stop too early, and a step limit does not see that. So my code compares the answer with the opened pages: each number and each name. It sends an answer back once. Then the user reads that we could not find it." },
  ],
  more: [
    { q: "Why not just put more pages into the prompt?", a: "With few pages, that can be enough, so I try it. With many pages that look alike, the right one is often still missing, and the model can take a number from the wrong page." },
    { q: "Is a sentence in the prompt enough, such as “read the page of each part”?", a: "I try it first, as it costs almost nothing. In one test it repaired nearly everything. But it only asks the model, and in a study a similar sentence also did harm. So I test it, and keep a check in code." },
    { q: "What do you pay for it?", a: "Several calls in place of one, and each call reads everything before it again. In one test, an easy question took about 5 times the input tokens. That is why I sort the questions first." },
  ],
};
