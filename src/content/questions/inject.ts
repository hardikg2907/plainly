import type { Question } from "../types";

export const question: Question = {
  id: "inject", topic: "Prompt injection", text: "Your agent reads support emails, and it can send email. An email asks it to forward the customer list. What protects you?",
  followUp: { from: 3, more: [] },
  parts: [
    { name: "No tool for the list", text: "No tool of this agent can read the customer list, so no email can get it." },
    { name: "No private data", text: "Nobody is logged in for an email, so the run can’t read single orders either. Each email gets its own run, so it never sees the emails of other customers." },
    { name: "Limits in code", text: "After an email came in, no tool runs that changes something. The model writes only the text. My code checks it and sends it, only to the sender." },
    { name: "The rule comes last", text: "A rule in the system prompt makes it rarer that the model obeys a stranger. But I plan for the day when it does. A false fact can still get through, so code looks up each number on the pages that the run opened." },
  ],
  more: [
    { q: "Why can’t you repair it as in SQL?", a: "A database gets the command and the value on two separate ways. A model gets one row of tokens. So I can’t repair the input, and I limit what the output can do." },
    { q: "Does a better model solve it?", a: "It obeys fewer of these texts, and I take it. But the makers still count texts that their model obeys, and new texts work better than known ones. So the limits stay." },
    { q: "Who can write the address of the sender?", a: "Anybody. So an email is no login, and the sender can be the attacker. And when a stranger writes Mia’s address there, my answer goes to Mia. So it holds nothing private." },
    { q: "What does the lethal trifecta leave out?", a: "Harm without a way out. A refund or a new address needs only a text from outside and one tool. So I look at each tool that changes something too." },
  ],
};
