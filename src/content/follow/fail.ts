import type { Round } from "../types";

export const round: Round = [
  {
    ask: "A refund times out. How do you try it again without paying twice?", ok: 2,
    options: [
      { text: "Try it only once, and never again after a timeout", why: "Then a refund that did not happen is lost. You don’t know which of the two it was." },
      { text: "Wait long before the second try, so the first is done", why: "A long wait does not tell you if it was done, and the second request can still pay." },
      { text: "Send one id for this refund with every try", why: "The payment service saves the id, and does not pay again when it comes back." },
    ],
    strong: "My code makes an idempotency key for this one refund, before the first try. I save the key, and every try sends it, so the payment service pays once. When the tries run out, I mark the refund as not known and look it up.",
  },
  {
    ask: "A thousand of your workers get a 429 in the same second. What happens next?", ok: 0,
    options: [
      { text: "When they wait the same time, they all come back at once", why: "They failed together and they wait together. A random part in each wait spreads them." },
      { text: "The server keeps them in a line, and answers each in turn", why: "A rejected request is gone. Your code has to send it again." },
      { text: "With exponential backoff, they spread out by themselves", why: "Doubled waits are the same for all of them, so they stay together." },
    ],
    strong: "If all wait the same time, they all come back in the same second. So I add jitter, a random part, to each wait. I wait as long as the server asks, then add my part, and I limit the tries.",
  },
  {
    ask: "You have a second model. When does your app change to it?", ok: 1,
    options: [
      { text: "At the first error, as the second model is there for that", why: "Many errors pass soon, and the second model answers in its own way. Try again first, while time allows." },
      { text: "When tries or time run out, and only if I tested it for this job", why: "A fallback is the last step, and only a tested one is safe to use." },
      { text: "When the request is wrong, as another model may still accept it", why: "A wrong request is a fault in your code. Repair it, and don’t hide it behind another model." },
    ],
    strong: "When my tries or my deadline run out, with time left for its answer. I tested it first with my test set, and it gets a few normal calls. When it fails too, the customer gets an honest message.",
  },
];
