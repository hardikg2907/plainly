import type { Round } from "../types";

export const round: Round = [
  {
    ask: "The answer of your assistant stops in the middle of a sentence. Why?", ok: 1,
    options: [
      { text: "The model lost its place, as a long prompt confused it", why: "A model that reads a long prompt still ends its turn. Look at why this one stopped, in the reply." },
      { text: "It reached max output tokens, and the reply says so", why: "The limit stops the answer wherever it is, and the stop reason names this." },
      { text: "The status was not 200, so only a part of it arrived", why: "A cut answer comes with status 200. The call itself worked." },
    ],
    strong: "The answer reached the limit of output tokens, and the stop reason says so. I raise the limit, or ask for shorter answers. My code checks the reason on every reply.",
  },
  {
    ask: "The tenth message of a chat costs more than the first. Why?", ok: 2,
    options: [
      { text: "The model gets slower and dearer the longer it has run", why: "The model keeps nothing between calls. Its price for a token does not change." },
      { text: "The provider asks a higher price for later messages", why: "The price is for a million tokens, whatever their turn." },
      { text: "Each request holds the chat so far, and you pay for it", why: "All earlier turns go in again as input, so the input grows with each turn." },
    ],
    strong: "By default the API keeps nothing, so the tenth request holds all nine turns before it. All of it is input, and I pay for it. I keep the start of each request unchanged, so prompt caching can work. When the chat gets long, I shorten the history.",
  },
  {
    ask: "It would save you a server. Why not call the model from the page in the browser?", ok: 0,
    options: [
      { text: "Anybody who opens the page can read your API key", why: "The page needs the key to call, so the key is in the hands of everyone who opens it." },
      { text: "The model answers more slowly to a call from a browser", why: "The model does not care who calls. The problem is the key." },
      { text: "The answer would be cut, as a browser has its own limit", why: "The limit for an answer is in your request, not in the browser." },
    ],
    strong: "The key would be in the page, where anybody can read it and spend my money. So the page calls my server, and my server holds the key. There I also check the stop reason and count the usage.",
  },
];
