import type { Question } from "../types";

export const question: Question = {
  id: "choose", topic: "Model choice", text: "How do you choose which model to use for a new task in your app?",
  short: "How do you choose the model for a new task?",
  followUp: { from: 1, more: [] },
  parts: [
    { name: "Conditions first", text: "I drop each model that fails a condition: where the data may go, the licence, the languages, the context window and the form of the answer. A public score only helps me pick a few names to try." },
    { name: "My own test", text: "I run each of them on the same test set from our job, with the same prompt, settings and code. The ones that come close each get their own tries at a prompt. I look at the groups that matter, not only the total. A small gap on a small set does not rank two models." },
    { name: "Good enough, then cost", text: "I set limits before I look at results. Among the models that pass, I take the lowest total: the calls and the expected mistakes together. I also check the p95 latency." },
    { name: "It does not last", text: "I write the exact model version into the code, and keep the test set. A new version, a new prompt or a new setting runs the test again." },
  ],
  more: [
    { q: "Why not take the first model on a leaderboard?", a: "It was scored on other questions, and public questions can be in the training text. It tells me what to try, and my own test decides." },
    { q: "Does a cascade always save money?", a: "No. Each message pays for the first model, and some pay for a second one too. It helps only when code can see which answers are doubtful, so I test the pair as one system." },
  ],
};
