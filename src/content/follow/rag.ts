import counted from "../../data/rag-tokens.json";
import { data } from "../../lib/search";
import type { Round } from "../types";

const say = (n: number) => (Math.round(n / 100) * 100).toLocaleString("en-US");
const perPage = counted.all.tokens / counted.all.pages;
const few = say(counted.all.tokens), many = say(Math.round(5000 * perPage / 10000) * 10000);

export const round: Round = [
  {
    ask: "You search the help pages for each question. Now a customer writes: “Where is my order 5521?” Do you search the pages for this too?", ok: 1,
    fact: {
      say: "Deskly keeps its orders in a database, one row for each order. A program can read a row by its number.\nThe status can change every hour.",
      pic: "A table with three made-up orders: the number, the item and the status. Order 5521 is with the courier.",
      panel: { p: "table", title: "Orders in the database (made up)", head: ["Order", "Item", "Status"], rows: [["5520", "Desk", "Delivered"], ["5521", "Lamp", "With the courier"], ["5522", "Chair", "Being packed"]], strong: 1 },
    },
    options: [
      { text: "Yes. I save each order as a page, and the search finds the right one", why: "Those pages are old after an hour. And a search for similar text can bring order 5522." },
      { text: "No. My code reads the row by its number and puts it into the prompt", why: "The number leads to exactly one row, and the row is always up to date." },
      { text: "No. I send only the question, because it is simple enough for a model", why: "The model has never seen this order, so it would write a status that sounds likely." },
    ],
    strong: "No, here I don’t need a search. The answer is one row, and I know its number. My code reads the row and puts it into the prompt, and the model writes the sentence. I search when the answer stands somewhere in our texts and I don’t know where.",
  },
  {
    ask: "For the texts, you search again with every question. Fine-tuning means that you train a model further on your own texts. Why don’t you do that once, and drop the search?", ok: 2,
    options: [
      { text: "Because a model can’t learn any new facts from more training", why: "It can learn some. But tests show that it learns new facts less well than it reads them in the prompt." },
      { text: "Good idea. After that, the model knows our pages and stops hallucinating", why: "It still writes likely words, and some of the facts will be missing or wrong." },
      { text: "Because facts change, and I want to show the source", why: "A page is quick to change, and an answer from a page can name that page." },
    ],
    strong: "Fine-tuning is good for changing how a model writes, for example its tone. It is weaker at adding facts. When a page changes, I would have to train again, and the model could not show me where a fact comes from. So I keep the facts in pages.",
  },
  {
    ask: "Then keep the pages, but drop the search. Some models have a context window of a million tokens. Why don’t you send all your pages?", ok: 0,
    fact: {
      say: `Deskly’s ${data.pages.length} short pages have about ${few} tokens. A company with 5,000 pages like these has about ${many}.\nA model with a context window of a million could take both.`,
      pic: `A table: ${data.pages.length} pages have about ${few} tokens, and 5,000 pages about ${many}. Both are under a limit of 1,000,000.`,
      panel: { p: "table", title: "Tokens for each question", head: ["You send", "Tokens", "Under 1,000,000?"], rows: [[`All ${data.pages.length} pages`, few, "Yes"], ["All 5,000 pages", many, "Yes"]] },
    },
    options: [
      { text: `With ${data.pages.length} pages I might. With 5,000, each question gets slow and expensive, and the model can miss the fact`, why: "The size decides. A small shop can send everything, and a large one should not." },
      { text: "I would do it for both. If all pages fit, nothing is missing, so the answers are right", why: "The right page is then there, but among thousands. A model can miss a fact in so much text." },
      { text: "I would never do it, because a model only reads the first pages of a long prompt", why: "It reads all of the prompt. It only gets less reliable when the text is very long." },
    ],
    strong: `It depends on the size. I could send ${data.pages.length} short pages every time, and then I need no search. With 5,000 pages, each question costs about ${many} tokens, and the model can miss one fact among so many. So there I search first and send a few pages.`,
  },
];
