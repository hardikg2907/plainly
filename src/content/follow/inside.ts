import data from "../../data/inside.json";
import type { Round } from "../types";

const { box } = data.toy;
const boxShare = box.percent_without_division[0]!;
const [short, long] = data.real.cost.rows as [(typeof data.real.cost.rows)[number], (typeof data.real.cost.rows)[number]];

export const round: Round = [
  {
    ask: "A teammate takes the square root out of the scores, to save work. The keys have many numbers. What do you expect?",
    options: [
      { text: "The weights of a token no longer add up to 100%", why: "Softmax makes them add up to 100%, with or without the square root." },
      { text: "The weights get sharp, with one token far above the rest", why: "The dot products get large, and softmax spreads large scores far apart." },
      { text: "Nothing changes, as the order of the scores stays the same", why: "The largest stays the largest. But the gaps grow, and softmax turns gaps into weights." },
    ],
    ok: 1,
    strong: `A key with many numbers gives large dot products, and softmax then gives nearly all the weight to one token. In our small example, “box” would get ${boxShare}% and not ${box.percent[0]}%. The authors suspect that this makes training slow.`,
  },
  {
    ask: "A teammate wants one head with a query four times as long, and not four heads. What do they lose?",
    options: [
      { text: "Four separate sets of weights, so four kinds of link at once", why: "One head gives each token one set of weights, however long its query is." },
      { text: "The chance to work on several tokens of the prompt at the same time", why: "Tokens are still worked on at the same time. That does not depend on the heads." },
      { text: "Nothing, because four heads always end with the same weights", why: "Heads are not copies. In our test, one gave 93% to “box”, and most gave their largest weight to the first token." },
    ],
    ok: 0,
    strong: "Each head has its own query table, and so its own weights. One layer can follow several kinds of link at once. The results are joined by one more table.",
  },
  {
    ask: "Your prompts are four times longer now. What happens to the work inside the model?",
    options: [
      { text: "All of it grows four times, like the length of the prompt", why: "Most work is done once for each token, but the pairs of attention grow faster." },
      { text: "Nothing much, as the tokens are worked on at the same time", why: "Working at the same time does not remove any of the work." },
      { text: "The pairs grow about 16 times, and the other work about 4", why: "Each token looks at all before it, so pairs grow with the square of the length." },
    ],
    ok: 2,
    strong: `The pairs grow about 16 times, and the rest about 4 times. Counting only pairs that a token may see, they are ${short.percent}% of the multiplications at ${short.tokens.toLocaleString("en-US")} tokens and ${Math.round(long.percent)}% at ${long.tokens.toLocaleString("en-US")}. So I send what the question needs.`,
  },
];
