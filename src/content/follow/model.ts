import type { Round } from "../types";

export const round: Round = [
  {
    ask: "You say that the model keeps nothing between two answers. But in a chat, it knows what I wrote ten messages ago. How?", ok: 2,
    options: [
      { text: "The model saves the chat, and forgets it when I close the window", why: "The app saves the chat. The model starts from nothing with each call." },
      { text: "The model learns from my messages while we chat", why: "A model does not learn while it answers. Its training ended before your chat began." },
      { text: "The app sends the earlier messages again with each new one", why: "The model reads the whole chat from the start, each time." },
    ],
    strong: "The app keeps the chat and sends it again with each new message. So the model reads the whole chat each time. This is also why a long chat means more work for each answer.",
  },
  {
    ask: "So the model gets the whole text each time. If I also set the temperature to 0, I nearly always get the same answer. Is it then correct?", ok: 1,
    options: [
      { text: "Yes. Without random sampling, only the true answer is left", why: "What is left is the most likely answer. Likely is not the same as true." },
      { text: "No. The most likely words can be wrong, and then I get the same mistake again and again", why: "The setting changes how the next token is sampled. It does not change what the model knows." },
      { text: "Mostly. At 0 the model is more careful with facts, so it says when it doesn’t know", why: "The setting has nothing to do with care. The model writes just as surely as before." },
    ],
    strong: "No. Temperature 0 takes away the randomness of sampling, but not the mistakes. If the most likely tokens are wrong, I get the same wrong answer each time. For facts, I put the right text into the prompt and check the answer.",
  },
  {
    ask: "Good, you put the right text into the prompt. Now a new model can read twice as much text in one call. What gets better for you?", ok: 0,
    fact: {
      say: "The most text that a model can handle in one call is its context window. You usually pay for all the text that you send.\nIn tests with 18 models, answers got less reliable as the prompt got longer.",
      pic: "A table with two models. The new one takes twice as much text, and a full prompt also costs twice as much. The numbers are made up.",
      panel: { p: "table", title: "One call to two models (made-up numbers)", head: ["", "Old model", "New model"], rows: [["Most text in one call", "300 pages", "600 pages"], ["Price of a full prompt", "1 euro", "2 euros"]] },
    },
    options: [
      { text: "Longer chats and documents fit. I still choose what I send", why: "The window is larger, but each page in it still costs money and attention." },
      { text: "The answers get more reliable, because the model knows twice as much", why: "It can read more in one call. It does not know more, and a long prompt can make it less reliable." },
      { text: "I can stop choosing. I send everything that we have, and the model finds the right part", why: "It may fit, but you pay for all of it each time, and a model can miss a fact in a very long prompt." },
    ],
    strong: "More text fits into one call, so I have to cut long chats and documents less often. But the model does not know more. I pay for what I send, and it can miss a fact in a very long prompt. So I still send only what the question needs.",
  },
];
