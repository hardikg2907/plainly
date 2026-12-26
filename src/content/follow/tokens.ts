import data from "../../data/tokens.json";
import type { Round } from "../types";

const { letters } = data.model;
const words = letters.length;
const count = (word: string, letter: string) => word.split(letter).length - 1;
const right = (place: 2 | 3) => letters.filter((r) => count(String(r[0]), String(r[1])) === r[place]).length;
const ones = letters.filter((r) => r[2] === 1).length;
const only = `${right(2)} of ${words}`, spelled = `${right(3)} of ${words}`;

export const round: Round = [
  {
    ask: "Why can a model count the letters of a word badly?",
    fact: {
      say: `We asked our model to count a letter in ${words} made-up words. It did not write its reasoning first.\nWith the number only, it was right ${right(2)} times, and it said “1” ${ones} times. With the letters first, it was right ${right(3)} times.`,
      pic: `A table: right answers were ${only} with the number only, and ${spelled} with the letters written first.`,
      panel: { p: "table", title: `Count a letter in ${words} words`, head: ["What we asked for", "Right answers"], rows: [["The number only", only], ["The letters first, then the number", spelled]] },
    },
    options: [
      { text: "It is too small, so a larger model will count every letter right", why: "A larger model also reads tokens. Our small one could do much of it, when it wrote the letters first." },
      { text: "An ID does not say its letters, and counting is weak too", why: "With the number only, it also had to count in one step. So the test does not show one cause alone." },
      { text: "Its temperature is too high, so it picks another number each time", why: "A low temperature gives the same answer each time, and that answer can be wrong." },
    ],
    ok: 1,
    strong: "The model gets IDs, and an ID does not say which letters its token has. It learns some spelling in training, and counting is weak too. So I count letters with code.",
  },
  {
    ask: "The same page costs more in Hindi than in English. Why?",
    options: [
      { text: "The provider asks a higher price for each token of a Hindi text", why: "The price for one token is the same. The Hindi page needs more tokens." },
      { text: "The model has to think longer about a language that it knows less", why: "The count is fixed by the tokenizer, before the model sees the text." },
      { text: "Hindi takes more bytes, and the merges decide what that costs", why: "The bytes are the same for every tokenizer. The merges differ, and so does the number of tokens." },
    ],
    ok: 2,
    strong: "A Hindi letter takes 3 bytes in UTF-8, and an English letter takes 1. The merges of the tokenizer decide how much of this it makes up for. So I count our texts with the tokenizer of our model.",
  },
  {
    ask: "You plan the cost by counting words, with 135 tokens for 100 words. What can go wrong?",
    options: [
      { text: "Codes, numbers and many languages need more tokens per word", why: "The rule comes from plain English. Real requests can be far from it." },
      { text: "Nothing large, because the mistakes of the rule even out over time", why: "A customer base that writes codes or another language is always above the rule." },
      { text: "Capital letters count double, so all text must be made small first", why: "Small letters can change a code, and the rule still fails for other languages." },
    ],
    ok: 0,
    strong: "The rule was made for plain English. Codes, long numbers and other scripts often need more tokens for each word. So I take a sample of real requests and count it with the tokenizer.",
  },
];
