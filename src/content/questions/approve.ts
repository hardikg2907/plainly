import type { Question } from "../types";

export const question: Question = {
  id: "approve", topic: "Limits and approvals", text: "What do you put in place before an agent may send money or delete data?",
  followUp: { from: 2, more: [0, 1, 2] },
  parts: [
    { name: "Take away and check", text: "First I ask which actions the agent needs at all. What no user needs gets no tool. For the others, the rules that I can write down stand in code, before the action." },
    { name: "Two limits", text: "A key made of the order and the item stops the same refund twice. A sum for the day stops many small ones. This sum is the most that can be wrong in one night without a person." },
    { name: "A person for the rest", text: "What is over a limit, or hard to take back, waits for a person of the company. The user’s yes says only what the user wants. My code writes the card from real data, and the yes holds for exactly this card." },
    { name: "After the yes", text: "The run is saved, and the yes can come hours later. Then my code looks again, saves “started”, pays with the number of the card as the key, and writes down who asked, who approved and what was done." },
  ],
  more: [
    { q: "Is a sentence such as “ask before you act” enough?", a: "It is a good habit, and no limit. In one test with a small model, the agent still acted without a yes for 8 of 51 messages. And once the customers said yes, it did something forbidden for 17 of 22." },
    { q: "How do you choose the limits?", a: "I ask how much may be wrong in one night, and take that as the sum of the day. Then I count how many cards a normal day gives. When there are too many to read, I change the limits, and not the reading." },
    { q: "What do you do when the agent runs its own code?", a: "There is no list of actions then. So the code runs in a sandbox: no files, no keys, no network, and a time limit. I put in only the data that the job needs." },
  ],
};
