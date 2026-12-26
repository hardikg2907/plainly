import type { Question } from "../types";

export const question: Question = {
  id: "chat", topic: "Search", text: "Our assistant answers a first question well, but follow-up questions get wrong pages. Why, and what do you do?",
  short: "Follow-up questions get wrong pages. Why, and what do you do?",
  followUp: { from: 1, more: [2, 3] },
  parts: [
    { name: "The cause", text: "The query is only the last message. A follow-up question such as “How long do I have?” does not name its topic, so the search can’t find the right chunks." },
    { name: "The repair", text: "Query rewriting: a model writes a standalone question from the last few messages. The whole chat as the query is simpler, but old topics then pull the search." },
    { name: "Keep it safe", text: "I send the first message as it is, and use temperature 0. Code checks that no code got lost, and falls back to the message." },
    { name: "The price", text: "It is one more model call for each later message, so it adds latency and tokens. A rewrite can also be wrong or a hallucination, so I test it on real chats." },
  ],
  more: [
    { q: "Why not just send the whole chat to the search?", a: "It is free, and it works well while the chat keeps one topic. After a change of topic, the old words can pull the search away from the new question." },
    { q: "Do you rewrite every message?", a: "Every message that has an earlier one. A word rule saves calls, but it misses follow-up questions with no word such as “it” or “that”." },
    { q: "How do you test a rewrite?", a: "I collect real follow-up questions with their right page, and compare recall@3 on the same list. I also read the rewrites, because a score can’t show why one failed." },
    { q: "What if the model can call the search itself?", a: "Then the model writes the query, as the input of a tool that my code runs. I log each query and test it on real follow-up questions, as I would test a rewrite." },
  ],
};
