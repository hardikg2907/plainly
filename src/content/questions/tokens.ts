import type { Question } from "../types";

export const question: Question = {
  id: "tokens", topic: "Models", text: "Why do models read tokens and not words, and where do you notice it in an app?",
  short: "Why tokens and not words, and where do you notice it?",
  followUp: { from: 2, more: [0, 1] },
  parts: [
    { name: "Why not words", text: "A list of words always lacks some, such as typing mistakes, names and codes. Single characters would make every text much longer. Tokens stand between the two." },
    { name: "How", text: "The list is built with byte-pair encoding: join the most frequent pair of neighbours, again and again. Common text stays whole, and rare text falls into parts." },
    { name: "Where you notice it", text: "Cost and limits count tokens, not words. Other languages often need more tokens, and so do rare names and codes. A capital letter alone can change the tokens." },
    { name: "What I do", text: "I count with the tokenizer of the model that I use. Text from users or documents must never become a special token." },
  ],
  more: [
    { q: "What is a chat template?", a: "It is the form in which the messages of a chat become one text. Marks, often special tokens, show where each message starts and ends. Each model family has its own." },
    { q: "Why do two models count the same text differently?", a: "Each has its own vocabulary and rules, with merges learned from its own text. So I count again when I change the model." },
  ],
};
