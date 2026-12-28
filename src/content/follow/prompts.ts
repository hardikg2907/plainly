import type { Round } from "../types";

export const round: Round = [
  {
    ask: "Your prompt sends refunds to the wrong team. Which do you add first, a rule or examples?", ok: 1,
    options: [
      { text: "Examples, as a model learns more from them than from rules", why: "An example shows only what it contains. The fact about refunds may not be in it." },
      { text: "A rule that states the fact, and then a test on refunds", why: "The model can’t know how your shop works. A rule says it in words, and the test says if it holds." },
      { text: "Both at once, so that the score rises as fast as it can", why: "Then you can’t tell which part helped, or which one broke other messages." },
    ],
    strong: "First the rule, because it states a fact that only we know. Then I run the test set. I add an example when a decision is hard to put into words, and I test that too.",
  },
  {
    ask: "A year later, the prompt has 60 rules. What do you do?", ok: 2,
    options: [
      { text: "Number them, and ask the model to check each one", why: "That is one more rule in the same prompt. It does not tell you which rules hold." },
      { text: "Keep them all, as each one was added for a mistake", why: "A rule that no test needs costs tokens on each call, and is one more to keep right." },
      { text: "Remove what no test needs, and move checks into code", why: "Fewer rules are easier to keep, and code is sure about what it can check." },
    ],
    strong: "I test which rules the set needs, and I remove the others. Code takes what code can check, such as a form. If the job still needs many rules, I split it into two calls.",
  },
  {
    ask: "Write a prompt for this: “hi my lamp stopped working and also u charged me twice??” Which line decides it?", ok: 0,
    options: [
      { text: "“With two requests, the first one decides. Safety comes first.”", why: "It closes the choice that this message leaves open, with a fact of the shop." },
      { text: "“Read the whole message with care, and pick what fits best.”", why: "Both teams fit. This line does not say which one wins." },
      { text: "“With two requests, answer with the names of both teams.”", why: "Your code sends a message to one team. An answer with two names is no decision." },
    ],
    strong: "My template has the task, a line for each team, the rules and the form of the answer. One rule says which of two requests wins. The message stands between marks, and I add messages like this one to the test set.",
  },
];
