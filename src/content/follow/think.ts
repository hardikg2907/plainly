import type { Round } from "../types";

export const round: Round = [
  {
    ask: "The model shows its thoughts, and they look sound. Can you trust them?", ok: 1,
    options: [
      { text: "Yes, as the model writes them before the answer", why: "They come first, but they can still leave out what changed the answer." },
      { text: "Not as proof, so I check the answer itself", why: "Tests showed thoughts that do not name a hint that the model used." },
      { text: "Yes, if the steps in them are all correct", why: "Correct steps do not show that these steps led to the answer." },
    ],
    strong: "I don’t treat them as proof. They can leave out what changed the answer, and many APIs show only a summary. I check the answer against my own data.",
  },
  {
    ask: "It thinks for a minute about an easy question. What do you do?", ok: 2,
    options: [
      { text: "Raise the limit, so the long thinking can finish", why: "A higher limit only allows more, and the user waits longer." },
      { text: "Ask it in the prompt to answer at once", why: "Such a line can help, but the effort setting is the main control, so try that first." },
      { text: "Lower the effort for that kind of question", why: "The effort setting is made for this. A test then shows if the answers stay right." },
    ],
    strong: "I lower the effort for that kind of question, or use a model that does not think for it. Then I run the same test cases and compare the answers, the tokens and the time.",
  },
  {
    ask: "How do you find out if thinking is worth its price?", ok: 0,
    options: [
      { text: "Run my own cases with and without it, and compare", why: "Right answers, extra tokens and time for each kind of question are what the choice needs." },
      { text: "Read the thoughts of a few answers to see if they help", why: "Good-looking thoughts do not show that more answers are right." },
      { text: "Take the score of the model on public sets of questions", why: "Those are other questions than yours, so they can’t say what you gain." },
    ],
    strong: "I run a fixed set of my own questions both ways, and count better and worse answers for each kind, with tokens and time. A small difference on few questions can be chance, so I ask more questions before I decide.",
  },
];
