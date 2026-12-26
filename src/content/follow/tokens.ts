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
      say: `We asked our small model to count one letter in each of ${words} words.\nWhen we asked for the number only, it answered “1” ${ones} times. When it wrote the letters first, it was right ${right(3)} times.`,
      pic: `A table: right answers were ${only} with the number only, and ${spelled} with the letters written first.`,
      panel: { p: "table", title: `Count a letter in ${words} words`, head: ["What we asked for", "Right answers"], rows: [["The number only", only], ["The letters first, then the number", spelled]] },
    },
    options: [
      { text: "It is too small, so a larger model will count every letter right", why: "A larger model also reads tokens. Our small one could do much of it, when it wrote the letters first." },
      { text: "It reads token IDs and not letters, and counting is weak too", why: "Both matter. So let it write the letters first, or better, count in code." },
      { text: "Its temperature is too high, so it picks another number each time", why: "A low temperature gives the same answer each time, and that answer can be wrong." },
    ],
    ok: 1,
    strong: "The model gets token IDs, so it does not see the letters of a word. It can learn some spelling, but counting is a weak point too. In an app, I count letters with code.",
  },
  {
    ask: "The same page costs more in Hindi than in English. Why?",
    options: [
      { text: "The provider asks a higher price for each token of a Hindi text", why: "The price for one token is the same. The Hindi page needs more tokens." },
      { text: "The model has to think longer about a language that it knows less", why: "The count is fixed by the tokenizer, before the model sees the text." },
      { text: "A Hindi letter takes more bytes, and fewer of its pairs were joined", why: "Both raise the number of tokens, and the second depends on which tokenizer you use." },
    ],
    ok: 2,
    strong: "A Hindi letter takes 3 bytes in UTF-8, and an English letter takes 1. The tokenizer also joined fewer Hindi pairs, likely because its text had little Hindi. So I count with the tokenizer of my model.",
  },
  {
    ask: "You plan the cost by counting words, with 135 tokens for 100 words. What can go wrong?",
    options: [
      { text: "Codes, numbers and other languages need more tokens per word", why: "The rule comes from plain English. Real requests can be far from it." },
      { text: "Nothing large, because the mistakes of the rule even out over time", why: "A customer base that writes codes or another language is always above the rule." },
      { text: "Capital letters count double, so all text must be made small first", why: "Small letters can change a code, and the rule still fails for other languages." },
    ],
    ok: 0,
    strong: "The rule was made for plain English. Codes, long numbers and other scripts need more tokens for each word. So I take a sample of real requests and count it with the tokenizer.",
  },
];
