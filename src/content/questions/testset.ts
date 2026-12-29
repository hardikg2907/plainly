import type { Question } from "../types";

export const question: Question = {
  id: "testset", topic: "Error analysis and test sets", text: "You have an AI feature and no tests. How do you build the first test set?",
  followUp: { from: 0, more: [0, 1, 2, 3] },
  parts: [
    { name: "Read", text: "I read what the app wrote, each reply next to what the model saw. With no users yet, I write synthetic inputs that mix who asks and about what. I note each failure that has its own cause." },
    { name: "Name and count", text: "Notes that mean the same get one name, a failure mode, which says what happened. I count the modes for each kind of message, and weigh them by harm. I read every topic, at least about 100 replies, until new ones bring no new mode." },
    { name: "Turn them into cases", text: "If the prompt never asked for it, I repair the prompt first. Modes that come often or do much harm become cases: an input, what the model sees and a rule to pass. I start with 20 to 50 from failures, and keep some that pass." },
    { name: "Check the rules, and keep them fresh", text: "One domain expert owns the rules. A second person grades the same replies alone, and each difference gets a sentence in the rules. After a change I run the whole set again, as a repair can break a case that passed. After a new prompt, model or feature I also read again." },
  ],
  more: [
    { q: "How many replies do you read?", a: "I read until new ones bring no new mode, and at least about 100. A new topic can bring a new mode late, so I read some of each topic." },
    { q: "Why not a ready score, such as helpfulness?", a: "It has no name for my failure, so it does not say what to repair. I score what my own reading found." },
    { q: "How do you check that two people agree?", a: "They grade the same replies alone. I count the agreement and Cohen’s kappa, which takes out what luck would give. With fewer than about 30 replies, the number says little." },
    { q: "How do you test a chat of many turns?", a: "I judge the whole chat once: did the customer get what the rules allow, or a clear and right no? To test one reply, I keep the turns before it fixed." },
  ],
};
