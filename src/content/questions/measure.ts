import type { Question } from "../types";

export const question: Question = {
  id: "measure", topic: "Search", text: "How do you know that your new search is better than the old one?",
  short: "How do you know that your new search is better?",
  followUp: { from: 1, more: [] },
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
};
