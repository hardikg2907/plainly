import type { Question } from "../types";

export const question: Question = {
  id: "release", topic: "Evals in CI", text: "You change the prompt, and the score falls from 90% to 86%. Do you ship it?",
  followUp: { from: 0, more: [0, 1, 2, 3] },
  parts: [
    { name: "Look under the total", text: "The total alone does not say. I count which cases got worse and which got better. 4 worse and none better is another story than 12 worse and 8 better." },
    { name: "Two rules, written before", text: "Must-pass cases have their own rules, and one broken rule stops the change. For the quality set I wrote before the run how many cases it may lose. Both prompts get the same number of runs." },
    { name: "Three answers", text: "I ship if, even with bad luck, the loss stays under my limit. If not, I stop when the fall is larger than luck gives. Otherwise I can’t tell. Ship means not worse than the limit, and never not worse." },
    { name: "When you can’t tell", text: "I read every changed case, and check that the grader read the replies right. I stop for one new serious failure. With a reason for the change, I send it to a few users first, and watch. I don’t run it again until it passes." },
  ],
  more: [
    { q: "Why not fail the build on one failed test?", a: "A model that samples fails some case on most runs. That rule would stop nearly every change, also a harmless one." },
    { q: "Why not stop only when a fall is shown?", a: "A small set can miss a real fall. With 50 cases, a version worse by 4 in 100 then passes nearly every time." },
    { q: "Your grader is a model. What can go wrong?", a: "It can miss a failure, or fail a good reply. I use one version of it for both prompts, and I read the changed cases." },
    { q: "How do you keep the cost of each change low?", a: "I run a small set on each pull request, mostly with checks in code, and the large set at night." },
  ],
};
