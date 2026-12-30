import type { Round } from "../types";

export const round: Round = [
  {
    ask: "Which limits do you set, and where does each number come from?", ok: 1,
    options: [
      { text: "Ten steps, as this is the usual number", why: "There is no usual number. Ready programs start with 10 steps, with 20, or with no limit at all." },
      { text: "Steps, tokens and time, with numbers from my good runs", why: "Each one ends another kind of run, and the good runs show how much an answer needs." },
      { text: "One high limit in money for the whole app per month", why: "It is good to have, but one stuck run can use up the money of everybody else." },
    ],
    strong: "I set a limit on steps, a budget in tokens and a deadline for each run. For the numbers, I look at my runs that ended right, and go a little above the longest. Then I read the runs that reach a limit, and correct it.",
  },
  {
    ask: "The limit is reached. What does the user see?", ok: 2,
    options: [
      { text: "An answer from the model on how far it got", why: "The model may say that something is done when no answer came. It does not know more than its results." },
      { text: "An error with the name of the limit", why: "The user can’t do anything with it, and does not learn if an action went through." },
      { text: "A text from my code on what is done and what is open", why: "The trace has a state for each action. So this text says only what your code knows." },
    ],
    strong: "My code writes the text from the trace: what is done, what is not done, and what is not known. A person gets the trace, and first looks what really happened. Nobody sends an action again before that.",
  },
  {
    ask: "How do you tell a slow run from a stuck one?", ok: 0,
    options: [
      { text: "I look if each step brings something new", why: "A slow run still learns with its steps. A stuck one makes an equal call and gets the same result." },
      { text: "I count the steps, and the longer run is stuck", why: "A long run can still find its answer, and a short one can already repeat itself." },
      { text: "I look for errors, as a stuck run has a broken tool", why: "A run can get stuck when all tools work, for example after a rule said no." },
    ],
    strong: "I read the trace. In a slow run, the calls or their results are new. In a stuck one, the same call comes again with the same result. Some stuck runs change the words each time, so I also keep a step limit.",
  },
];
