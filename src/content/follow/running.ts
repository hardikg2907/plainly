import type { Round } from "../types";

export const round: Round = [
  {
    ask: "How much memory does a model with 7 billion parameters need?",
    options: [
      { text: "7 GB at 16 bits, plus a KV cache for each chat", why: "16 bits are 2 bytes for each parameter, and not 1." },
      { text: "14 GB at 16 bits, plus a KV cache for each chat", why: "7 billion × 2 bytes = 14 GB, and the caches grow with the chats." },
      { text: "14 GB at 16 bits, which also holds the KV caches of the chats", why: "The KV caches are not a part of the parameters. They come on top." },
    ],
    ok: 1,
    strong: "At 16 bits, the parameters take 14 GB. With 4 bits, the simple count is 3.5 GB, and a real file is larger. On top comes a KV cache for each chat.",
  },
  {
    ask: "You store the parameters with 4 bits. What do you lose?",
    options: [
      { text: "Nothing, if a few test questions get the same answers as before", why: "A few questions can miss a small loss. A finer test showed one for our small model." },
      { text: "Some speed, because each number must be unpacked before use", why: "In our test, the 4-bit file wrote faster, because there is less to read for each token." },
      { text: "Possibly some quality, so I test with many of my own questions", why: "The loss depends on the model and the task, and only your test shows it." },
    ],
    ok: 2,
    strong: "Quantization can lose some quality, and how much depends on the model and the task. So I compare the 4-bit file with the larger one on many of my own questions.",
  },
  {
    ask: "Twenty users ask at the same moment. What happens?",
    options: [
      { text: "They share forward passes while caches fit, and others wait", why: "Batching shares each pass, and each chat needs memory for its own cache." },
      { text: "The server answers them one by one, as each pass needs all the parameters", why: "One read of the parameters can serve the next token of many chats." },
      { text: "All twenty run at full speed, as the parameters are loaded only once", why: "The parameters are shared, but the calculation and a cache for each chat are not." },
    ],
    ok: 0,
    strong: "The server runs them in a batch. The total speed rises, and each chat can write more slowly. Memory sets how many caches fit, so others wait or are paused.",
  },
];
