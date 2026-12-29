import { CHOOSE, FELL, LESS, NORMAL } from "../../lesson/scenes/live.data";
import type { Question } from "../types";

export const question: Question = {
  id: "live", topic: "Monitoring quality in production", text: "The feature is live. How do you notice that the answers get worse?",
  followUp: { from: 3, more: [0, 1, 2] },
  parts: [
    { name: "Grade a sample", text: "Servers see no error in a wrong reply. So each day I grade a random sample of live replies, at most one from a chat, with what the model saw, and follow the share that passes. A judge grades only after it passed a test without the right answer. Code counts on every reply, each hour, to catch a bad hour. Traces hold personal data, so I limit who reads them and delete them." },
    { name: "Alert without noise", text: "I alert when the last 7 days fall 3 standard errors under the normal share of the same grader. I grade enough that this line stands at the smallest fall that I must see. Real days differ, so I run the rule over my own quiet weeks, and move the line down if it alerts there. A small group that matters gets its own sample and line." },
    { name: "Find what moved", text: "For complaints I count per 1,000 chats, read some with their traces, and look at what changed. Then I run the test set. If it fell, I compare traces to see if a page, the model or a setting moved. If it did not, that proves little, so I read a sample of today’s messages." },
    { name: "Find new failures", text: "Complaints, thumbs down and chats that ask for a person go into a chosen pile, which stays out of the number. A failure that can come back and does harm becomes a test case, and one that must never reach a user gets a guardrail." },
  ],
  more: [
    { q: "How many replies do you grade a day?", a: `Enough that the line stands at the smallest fall that I must see. In a simulation where ${NORMAL * 100}% was normal, ${CHOOSE[0]!.graded} a day did that for a fall to ${FELL * 100}%, and ${CHOOSE[1]!.graded} for a fall to ${LESS * 100}%. In both, half of the tries alerted by day ${CHOOSE[0]!.half}.` },
    { q: "One line for single days, or one for 7 days?", a: "The line of 7 days finds a small fall sooner, and the line of one day a large and sudden one. I can watch both, and accept more false alarms." },
    { q: "Why not alert on the test set, run each night?", a: "It asks old messages, so it can’t see new ones, and it is small. I run it to find what moved, and I watch a sample of live traffic to see that something moved." },
    { q: "Can a judge grade the sample alone?", a: "Only after it passed a test with what it gets live, without the right answer. Even then it may be too weak to decide on one reply. I draw the line from its own quiet weeks, and test it again after a new model." },
  ],
};
