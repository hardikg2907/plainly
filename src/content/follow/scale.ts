import { scale } from "../../lib/measured";
import type { Round } from "../types";

const { filter, large } = scale;
const usual = filter.inside.find((r) => r.effort === 40)!, more = filter.inside.find((r) => r.effort === 400)!;
const count = (n: number) => n.toLocaleString("en-US");

export const round: Round = [
  {
    ask: "Your index is fast, but it can miss close pieces. No error message tells you this. How do you notice it?",
    options: [
      { text: "I count the results. If ten come back, then nothing was missed", why: "An index nearly always returns ten. If it missed a close piece, a worse one takes its place." },
      { text: "I look at the scores. A missed piece shows up as a low score", why: "A missed piece has no score at all, because the search never compared it." },
      { text: "I ask some real questions with the exact search too, and compare", why: "The exact search shows the true top ten, so you can count what the index missed." },
    ],
    ok: 2,
    strong: "I take a few hundred real questions, run each with the index and with the exact search, and compare the two top tens. The exact search is slow, but nobody waits for this test. I repeat it when the data grows or a setting changes. If the number falls, the search needs a longer list, or I build the index again.",
  },
  {
    ask: `One customer has ${count(filter.ownPieces)} of our ${count(large.pieces)} pieces. How do you search for them?`,
    fact: {
      say: "With the free program FAISS, we measured three ways for a made-up customer with 1% of the pieces, picked at random. Some databases do more. pgvector 1.0, for example, goes on through the index when too few results pass.",
      pic: "A table with three ways, how many of the right ten each one found, and the time.",
      panel: {
        p: "table", title: "How many of the customer’s true top 10 are found?", head: ["Way", "Found", "Time"],
        rows: [["Follow the index, and keep only their pieces", `${usual.found.toFixed(1)} of 10`, `${usual.ms.toFixed(1)} ms`], ["The same, with a list ten times longer", `${more.found.toFixed(1)} of 10`, `${more.ms.toFixed(1)} ms`], ["No index: compare all of their pieces", `${filter.own.back} of 10`, `${filter.own.ms.toFixed(1)} ms`]],
      },
    },
    options: [
      { text: "With the index, and I filter the results after, because the index is fastest", why: "Most of the best results belong to others, so nearly nothing is left for this customer." },
      { text: "I compare the question with all of their pieces, without the index", why: `${count(filter.ownPieces)} pieces are few. It is just as fast here, and it misses nothing.` },
      { text: "I follow the index and filter on the way, with the usual setting", why: `Nobody else’s text comes back, but in our test it found only ${usual.found.toFixed(1)} of 10. Most links lead to pieces of others.` },
    ],
    ok: 1,
    strong: "The filter belongs inside the search, but how depends on the size of the customer. For a small one, I compare all of their pieces, which is exact and still fast. For a large one, I use the index with the filter, and give it a longer list. Some databases choose the way by themselves, so I measure what mine does.",
  },
  {
    ask: "A page was deleted an hour ago. Its pieces are gone from the index too. But the assistant still quotes it. What do you check next?",
    fact: {
      say: "Many apps save finished answers. When the same question comes again, they send the saved answer and skip the search. This store is called a cache.",
      pic: "The log of one request. The search and the model did not run.",
      panel: { p: "code", text: "10:04  question  Is there a summer sale?\n10:04  cache     found, saved yesterday\n10:04  search    skipped\n10:04  model     skipped\n10:04  answer    Yes, 20% off all lamps.", mark: [1], note: "A made-up log." },
    },
    options: [
      { text: "If the answer was saved before, and the app sends it again", why: "A saved answer is one more copy of the page. It must go when the page goes." },
      { text: "If the language model learned the page from earlier questions", why: "The model keeps nothing between two calls. It knows only its training and the prompt." },
      { text: "If the embedding model still has the numbers of this page", why: "It makes numbers and does not keep them. They were in the index, and there they are gone." },
    ],
    ok: 0,
    strong: "I follow one request through the log and look for the first place with the old text. Here the index is clean, so I look for other copies, such as saved answers or earlier messages of the chat. Then I make the delete reach every copy, and I test it with a search.",
  },
];
