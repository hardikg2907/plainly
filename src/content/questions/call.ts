import type { Question } from "../types";

export const question: Question = {
  id: "call", topic: "LLM API calls", text: "You add a model to an app through its API. What do you send, what comes back, and what do you check before a user sees it?",
  short: "You call a model through its API. What do you send, and what do you check?",
  followUp: { from: 2, more: [2] },
  parts: [
    { name: "What goes out", text: "The model, the system prompt, the messages with their roles, and a limit for the answer. The API keeps nothing by default, so each request holds the chat so far." },
    { name: "What comes back", text: "A reply with a list of parts, a stop reason and the usage. I take the parts of the type text, and not the first part." },
    { name: "What I check", text: "The stop reason, before anything is shown. A cut or refused answer does not go to the customer, and an unknown reason counts as not usable. A whole answer can still be wrong. A call can also fail or take too long, and then my code decides if it tries again." },
    { name: "Cost and safety", text: "Input and output tokens have their own prices, and a chat sends more with each turn. The API key stays on my server." },
  ],
  more: [
    { q: "Some APIs can keep the chat on their server. Does that lower the bill?", a: "Not at OpenAI or Anthropic. The old turns still count as input tokens. It only saves me from sending them." },
    { q: "The system prompt says one thing and the user another. Which one wins?", a: "Models are trained to put the system prompt first. That is no protection, as words from a user can still turn the model. So my code checks what matters." },
    { q: "Why does a change of model often need a change of code?", a: "Field names and stop reason values differ between APIs, and some newer models refuse a setting such as temperature. So I read the page of the model, and I test again." },
  ],
};
