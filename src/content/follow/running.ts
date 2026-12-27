import type { Round } from "../types";

export const round: Round = [
  {
    ask: "How much memory does a model with 7 billion parameters need?",
    options: [
      { text: "7 GB, one byte for each parameter, and that is all", why: "It is 1 byte only with 8 bits. The KV cache of each chat comes on top." },
      { text: "14 GB at 16 bits, plus a KV cache for each chat", why: "7 billion × 2 bytes = 14 GB, and the caches grow with the chats." },
      { text: "It depends only on how long the chats are", why: "The parameters are there before the first chat, and they are the larger part here." },
    ],
    ok: 1,
    strong: "At 16 bits, the parameters take 14 GB. With 4 bits, the simple count is 3.5 GB, and a real file is larger. On top comes a KV cache for each chat.",
  },
  {
    ask: "You store the parameters with 4 bits. What do you lose?",
    options: [
      { text: "Nothing, as the same questions give the same answers", why: "A few questions can miss it. A finer test of next tokens showed a difference for one small model." },
      { text: "Some speed, because the numbers must be unpacked", why: "In our test, the 4-bit file wrote faster, because there is less to read for each token." },
      { text: "Possibly some quality, so I test with many of my own questions", why: "The loss depends on the model and the task, and only your test shows it." },
    ],
    ok: 2,
    strong: "Quantization can lose some quality, and how much depends on the model and the task. So I compare the 4-bit file with the larger one on many of my own questions.",
  },
  {
    ask: "Twenty users ask at the same moment. What happens?",
    options: [
      { text: "They share runs while their caches fit, and others wait or pause", why: "Batching shares each run, and each chat needs memory for its own cache." },
      { text: "The server answers them one by one, as a model runs one chat", why: "A server can run many chats in one batch." },
      { text: "All run at once, as the parameters are loaded only once", why: "The parameters are shared, but each chat has its own KV cache." },
    ],
    ok: 0,
    strong: "The server runs them in a batch. The total speed rises, and each chat writes more slowly. Memory sets how many caches fit, so others wait or are paused.",
  },
];
