import type { Question } from "../types";

export const question: Question = {
  id: "model", topic: "Model basics", text: "What does a language model do when it writes an answer, and why can the same question get two different answers?",
  short: "What does a language model do when it writes an answer?",
  followUp: { from: 2, more: [] },
  parts: [
    { name: "One token at a time", text: "It reads the text so far and picks a likely next token. Then it does this again, until the answer is complete." },
    { name: "Why answers differ", text: "Several next tokens are likely, and the model samples one of them by its probability. A setting called temperature makes this more or less random." },
    { name: "What it knows", text: "It knows its training text and the prompt. It can’t see our files, our database or earlier chats." },
    { name: "What follows", text: "Likely is not the same as true. So I put the facts into the prompt, and I check the answers." },
  ],
  more: [
    { q: "Why does a long chat cost more with each message?", a: "The model is stateless: it keeps nothing between two answers. So the app sends all earlier messages again. The tenth question carries nine old ones and their answers, and you pay to read them each time." },
    { q: "Are the answers correct at temperature 0?", a: "No. They are nearly always the same, but not more true. If the most likely token is wrong, you get the same wrong token each time." },
  ],
};
