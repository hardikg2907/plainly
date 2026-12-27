import type { Question } from "../types";

export const question: Question = {
  id: "inside", topic: "Models", text: "What is attention, and why did it change what language models can do?",
  short: "What is attention, and why did it change so much?",
  followUp: { from: 1, more: [0, 1] },
  parts: [
    { name: "What it does", text: "Each token takes a weighted average of values from itself and the tokens before it, and adds it to its own vector. So a word gets another vector in another sentence." },
    { name: "How", text: "A query is compared with each key, by a dot product divided by the square root of how many numbers a key has. Softmax turns these scores into weights. A layer has several heads, each with its own query table." },
    { name: "Why it changed things", text: "Older networks read one token after the other. Attention alone lets a token look straight at any earlier one. A whole prompt can be worked on at once, so training takes much less time." },
    { name: "Where it needs care", text: "Attention alone does not know the order, so the model gets the positions. The work for pairs grows with the square of the length." },
  ],
  more: [
    { q: "What is a token embedding?", a: "It is the row of a learned table that the token ID picks. It is the same for that token in every text. The layers then change it." },
    { q: "What is the causal mask?", a: "It blocks all later tokens before softmax, so their weights are 0. A model that writes must not use what it has not written." },
  ],
};
