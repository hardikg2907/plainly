import type { Question } from "../types";

export const question: Question = {
  id: "agentic", topic: "Agentic search", text: "Your RAG app searches once and answers. When do you let the model search several times instead?",
  followUp: { from: 1, more: [] },
  parts: [
    { name: "Where one search ends", text: "One search knows only the words of the question. When the first page names the second one, such as a part number, no query can hold it yet. More pages or a rewritten query may not repair that." },
    { name: "Sort the questions", text: "I look at how our pages are built. Does the question name each page that it needs? Then one search stays. A word that fits 40 pages names none of them. When the path is always the same, my code follows it. For the others, the search becomes a tool, and the model searches again with what it has read. This is agentic search, or agentic RAG." },
    { name: "Test the cheap way first", text: "I take real questions of both kinds, with the right answers. I compare one search, the agent, and the agent with one more rule in its system prompt. I count right answers, false answers that go out, and tokens." },
    { name: "Check what it opened", text: "An agent can also stop too early, and a step limit does not see that. So my code compares each answer with the opened pages: was one opened, does each number stand on an opened page, was each part number looked up? It sends an answer back once. Then the user reads that we could not find it." },
  ],
  more: [
    { q: "Why not just put more pages into the prompt?", a: "With few pages, that can be enough, so I try it. With many pages that look alike, the right one is often still missing, and the model can take a number from the wrong page." },
    { q: "Is a rule in the system prompt enough, such as “read the page of each part”?", a: "I try it first, as it costs almost nothing. In one test with a small model, it repaired nearly everything, but two false answers still went out. With checks in code behind it, none did. So I use both: the rule makes good answers more frequent, and the checks look at each one." },
    { q: "What do you pay for it?", a: "Several calls in place of one, and each call reads everything before it again. In one test with a small model, an easy question took about 5 times the input tokens. That is why I sort the questions first." },
  ],
};
