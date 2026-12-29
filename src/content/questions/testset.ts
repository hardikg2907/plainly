import type { Question } from "../types";

export const question: Question = {
  id: "testset", topic: "Error analysis and test sets", text: "You have an AI feature and no tests. How do you build the first test set?",
  followUp: { from: 0, more: [0, 1, 2, 3] },
  parts: [
    { name: "Read", text: "I read what the app wrote, each reply next to what the model saw. With no users yet, I write synthetic inputs that mix who asks and about what. I note each failure that has its own cause." },
    { name: "Name and count", text: "Notes that mean the same get one name, a failure mode, which says what happened. I count the modes for each kind of message, and weigh them by harm. I read every kind, at least about 100 replies, until new ones bring no new mode." },
    { name: "Turn them into cases", text: "The modes that come often or do much harm become test cases. A case is the input, what the model sees, and a written rule to pass. A start of 20 to 50 from real failures is good." },
    { name: "Check the rules, and keep them fresh", text: "One domain expert owns the rules. A second person marks the same replies alone, and each difference gets a sentence in the rules. After a new prompt or model I read again, and add cases for new modes." },
  ],
  more: [
    { q: "How many replies do you read?", a: "I read until new ones bring no new mode, and at least about 100. A new kind of message can bring a new mode late, so I read some of each kind." },
    { q: "Why not a ready score, such as helpfulness?", a: "It has no name for my failure, so it does not say what to repair. I score what my own reading found." },
    { q: "How do you check that two people agree?", a: "They mark the same replies alone. I count the agreement and Cohen’s kappa, which takes out what luck would give. With fewer than about 30 replies, the number says little." },
    { q: "How do you test a chat of many turns?", a: "I judge the whole chat once: did the user reach their goal? To test the next reply, I keep the turns before it fixed." },
  ],
};
