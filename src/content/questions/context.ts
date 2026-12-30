import type { Question } from "../types";

export const question: Question = {
  id: "context", topic: "Context engineering", text: "Your agent is at step 30, and its context is full of old tool results. What do you keep, and what do you drop?",
  followUp: { from: 1, more: [] },
  parts: [
    { name: "Clear old results of reading", text: "The context is all that the model reads in one call, and my code builds it for each step. I first clear old results that the agent can look up again, such as pages. The newest stay." },
    { name: "Keep what was done", text: "Each call stays, and results of actions stay whole. A very long call becomes short: the tool, the file and how it ended. Without its calls, the model can’t see that a refund is done, and may ask for it again." },
    { name: "Then a summary, with the own words", text: "When this is not enough, a model writes a summary. Next to it, my code puts the user’s own words, a list of what is done and the newest messages. All of it comes from the full list, and never from the last summary." },
    { name: "Know the limits", text: "I clear seldom and much at once, as each clearing breaks the prompt cache. And a context only informs the model. Before money moves, code looks into the database." },
  ],
  more: [
    { q: "The user changed their wish in message 20. What does your context say?", a: "Both messages stand there, in their order, and above them: the newest wish counts. Before an action that can’t be undone, the agent reads the wish back, and waits for a yes." },
    { q: "When do you leave the context as it is?", a: "When everything fits, and I can pay for it. In a short run, clearing gains nothing, and it breaks the prompt cache." },
    { q: "How do you test a summary?", a: "I take long chats with a wish at the start, and let the agent go on after the summary. Then code compares the values of its call with the wish. A search for one word is not enough, as the sentence can say the opposite." },
    { q: "What do you do before the context gets full?", a: "I let less come in. Search gives back titles, and the agent opens one page. Each tool gives back only the fields that the model needs." },
  ],
};
