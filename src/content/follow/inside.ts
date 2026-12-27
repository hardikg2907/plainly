import data from "../../data/inside.json";
import type { Round } from "../types";

const { box } = data.toy;
const [boxShare, isShare] = box.percent_without_division as [number, number, number];
const [short, long] = data.real.cost.rows as [(typeof data.real.cost.rows)[number], (typeof data.real.cost.rows)[number]];
const times = Math.round(long.pairs / short.pairs);

export const round: Round = [
  {
    ask: "You said the dot product is divided by a square root. Why?",
    fact: {
      say: `Without the division, the scores of our example are ${box.products.join(", ")}.\nThen “box” gets ${boxShare}% and “is” only ${isShare}%.`,
      pic: `A table: without the division, “box” gets ${boxShare}%, and with it ${box.percent[0]}%.`,
      panel: { p: "table", title: "The same three tokens", head: ["Token", "Divided", "Not divided"], rows: box.words.map((word, i) => [word, `${box.percent[i]}%`, `${box.percent_without_division[i]}%`]) },
    },
    options: [
      { text: "So that the weights of all tokens add up to 100% again", why: "Softmax does that, with or without the division." },
      { text: "Large dot products give one token nearly all the weight", why: "Long vectors make large dot products, and softmax then puts almost everything on the largest." },
      { text: "Because the computer can’t store numbers above 1", why: "Computers store large numbers well. The problem is what softmax makes of them." },
    ],
    ok: 1,
    strong: "With long keys, dot products get large, and softmax then gives nearly all the weight to one token. The authors suspect that this makes training slow, so they divide by the square root of the key size.",
  },
  {
    ask: "Why does a layer have several heads, and not one large one?",
    options: [
      { text: "Each head can look for another thing at the same time", why: "Each has its own query table, so one layer can look in several ways." },
      { text: "Each head reads its own part of the prompt, so they share the work", why: "Every head reads the same tokens. They differ in what they look for." },
      { text: "Several heads give the same result, so a fault in one does not matter", why: "Heads are not copies. In our test, they put their weight in very different places." },
    ],
    ok: 0,
    strong: "Each head has its own query table, and often its own or a shared key and value table. So one layer can follow several kinds of link at once. Their results are joined by one more table.",
  },
  {
    ask: "Your prompts are ten times longer now. What happens to the work inside the model?",
    options: [
      { text: "It grows ten times, because the model reads ten times more tokens", why: "Most work is done once for each token, but the pairs of attention grow much faster." },
      { text: "Nothing changes much, because a model reads the whole prompt at once", why: "Working on tokens at the same time does not remove the work." },
      { text: `The pairs of attention grow about ${times} times, and the other work about 10`, why: "Each token looks at all before it, so pairs grow with the square of the length." },
    ],
    ok: 2,
    strong: `The pairs grow about ${times} times, and the rest about 10 times. So in our model, the pairs are ${short.percent}% of the multiplications at ${short.tokens.toLocaleString("en-US")} tokens and ${long.percent}% at ${long.tokens.toLocaleString("en-US")}. I send what the question needs.`,
  },
];
