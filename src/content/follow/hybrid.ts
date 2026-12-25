import { change, coins, reranker } from "../../lib/measured";
import { seconds } from "../../lib/say";
import { recall } from "../../lib/search";
import type { Round } from "../types";

const sum = recall("sum"), rrf = recall("position");
const plain = change("meaning", "position", "plain"), code = change("meaning", "position", "code");

export const round: Round = [
  {
    ask: `On our small test, adding the raw scores finds ${sum.hits} of ${sum.n} pages, and RRF finds ${rrf.hits === sum.hits ? "the same number" : rrf.hits}. Why would you still not just add them?`,
    options: [
      { text: "Because a sum takes more time than RRF for each question", why: "Both are a few additions. The time goes into the two searches." },
      { text: "Because nothing keeps the two scales in balance", why: "A keyword score has no upper limit. With other words or longer pages, it can decide alone." },
      { text: "Because RRF knows which of the two searches is right", why: "RRF does not know it either. It sees only places, and it trusts both lists equally." },
    ],
    ok: 1,
    strong: "A vector score stops at 1, and a keyword score has no fixed limit. On one test the sum can look fine, and with other questions the keyword score decides alone. RRF looks only at the places, so the size of a score does not matter. With enough test questions, I could bring both scores to one scale and compare that with RRF.",
  },
  {
    ask: "A reranker often sorts better than vector search, but it is much slower. What is the reason?",
    options: [
      { text: "It is a larger model, and with a smaller one it could read all pages", why: `The size plays a part. But ours was small, and 20 pages still took about ${seconds(reranker("minilm").ms)}.` },
      { text: "It compares more numbers for each page than vector search does", why: "It does not compare two saved lists. It reads the text itself." },
      { text: "It reads the question and the page together, so no work can be done before", why: "Vector search prepares each page once. A reranker must start again for each question and page." },
    ],
    ok: 2,
    strong: "Vector search turns each page into numbers before anyone asks. A reranker reads the question and one page together, so it can see how the words fit. But nothing can be prepared, and each page costs time again. So it gets only a short list, and I keep it only if my test gets better.",
  },
  {
    ask: `Your test has ${plain.n} plain questions. After you add keyword search, ${plain.worse} of them get worse and none gets better. Is that real?`,
    fact: {
      say: "Think of coins. If a change had no real effect, each question that moves would go up or down by luck, like a coin.",
      pic: `A table. ${plain.worse} plain questions got worse, and ${plain.worse} coins show the same side in 1 of ${coins(plain.worse)} tries. ${code.better} questions with codes got better, and ${code.better} coins do it in 1 of ${coins(code.better)}.`,
      panel: { p: "table", title: "How often do all coins show the same side?", head: ["What moved", "Coins", "By luck alone"], rows: [[`${plain.worse} plain questions got worse`, plain.worse], [`${code.better} questions with codes got better`, code.better]].map(([what, n]) => [String(what), String(n), `1 of ${coins(Number(n))} tries`]) },
    },
    options: [
      { text: "It can be luck, so I test more plain questions", why: `With ${plain.worse} coins, this happens in 1 of ${coins(plain.worse)} tries. That is far too often to be sure.` },
      { text: `Yes. ${plain.worse} of ${plain.n} is ${Math.round((100 * plain.worse) / plain.n)}%, and that is a large loss`, why: "The percentage looks large because the group is small. Only a few questions moved." },
      { text: "No. The group is so small that I can leave the result out", why: "The test does not show that all is well. It is a warning, and more questions can answer it." },
    ],
    ok: 0,
    strong: `I can’t say yet. Only ${plain.worse} questions changed, and luck alone gives this in 1 of ${coins(plain.worse)} tests. For the codes, ${code.better} changed and all got better, and luck does that in 1 of ${coins(code.better)}. So I trust the result for codes, I collect more plain questions, and I read the ${plain.worse} cases to look for a cause.`,
  },
];
