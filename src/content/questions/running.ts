import type { Question } from "../types";

export const question: Question = {
  id: "running", topic: "Models", text: "Why does the first word of an answer take longer than the next one, and what fills the memory?",
  short: "Why is the first word slow, and what fills the memory?",
  followUp: { from: 2, more: [0, 1] },
  parts: [
    { name: "Why the start is slow", text: "The wait for the first token is the time to first token, TTFT. The whole prompt goes through the model first, which is prefill. Each later token takes one forward pass, which is decode." },
    { name: "What is kept", text: "The model keeps a key and a value for each token in each layer, the KV cache. So old tokens are not computed again." },
    { name: "What fills the memory", text: "The parameters, once, and a KV cache for each chat, which grows with each token." },
    { name: "What I do", text: "I put fixed text first, and set a cache breakpoint where the provider needs one. Before I pick a model and a machine, I count the memory for both parts." },
  ],
  more: [
    { q: "Why does one changed word at the start of a prompt cost so much?", a: "Every later token looked back at it, so their keys and values change. Only the unchanged start can be used again." },
    { q: "What is continuous batching?", a: "Several chats share each forward pass. A finished chat leaves at once, and a waiting one takes its place." },
  ],
};
