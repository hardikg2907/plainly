import type { Question } from "../types";

export const question: Question = {
  id: "approve", topic: "Limits and approvals", text: "What do you put in place before an agent may send money or delete data?",
  followUp: { from: 2, more: [0, 1, 2] },
  parts: [
    { name: "Take away, and make it repairable", text: "First I ask which actions the agent needs at all. What no user needs gets no tool. And I delete nothing at once: it is marked, and goes away after 30 days. So a mistake can be taken back." },
    { name: "Rules and limits in code", text: "My code checks before the action: first an open entry for the same thing, then the rules, then what is left, then the limits. My own list of refunds stops a repeat. The sum of the day stops many small ones: it is the most that refunds without a person can cost in one day." },
    { name: "A person for the rest", text: "What is over a limit, or hard to take back, waits for a person of the company. The user’s yes says only what the user wants. My code writes the request from real data, and the yes holds for exactly this request." },
    { name: "After the yes", text: "The run is saved, and the yes can come hours later. After each yes, also a late one of the customer, my code looks again. Then it saves “started”, and pays with the number of the entry as the key. It writes down who asked, who approved and what was done." },
  ],
  more: [
    { q: "Is a sentence such as “ask before you act” enough?", a: "It is a good habit, and no limit. In one test with a small model, the agent still acted without a yes for 8 of 51 messages. And once the customers said yes, it had done something forbidden for 17 of 22." },
    { q: "How do you choose the limits?", a: "I ask how much may be lost in one day, and take that as the sum of the day. Then I count how many requests a normal day gives. When there are too many to read, I change the limits, and not the reading." },
    { q: "What do you do when the agent runs its own code?", a: "There is no list of actions then. So the code runs in a sandbox: no files, no keys, no network, and a time limit. I put in only the data that the job needs." },
    { q: "How do you notice that something is wrong, and who switches the agent off?", a: "When the sum of the day is reached early, a person gets a message. Either something is wrong, or the limit is too small. This person can switch the agent off, and refunds then go to the team as before." },
  ],
};
