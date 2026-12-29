import { SIZES, WEEK } from "../../lesson/scenes/live.data";
import type { Question } from "../types";

export const question: Question = {
  id: "live", topic: "Monitoring quality in production", text: "The feature is live. How do you notice that the answers get worse?",
  followUp: { from: 3, more: [0, 1, 2] },
  parts: [
    { name: "Grade a sample", text: "Servers see no error in a wrong reply. So I grade a random sample of live replies each day, each with what the model saw, and follow the share that passes. A judge does this only after it passed a test without the right answer." },
    { name: "Alert without noise", text: "I alert when the last 7 days fall 3 standard errors under the normal share of the same grader. I try the rule on quiet days first, as a line picked by hand can alert every week for nothing. A small group that matters gets its own sample and line." },
    { name: "Find what moved", text: "First complaints per 1,000 chats. Then the test set, after I rule out luck, the grader and old cases. If it fell, the app moved. If it did not, that proves little, so I read a sample of today’s messages." },
    { name: "Find new failures", text: "Complaints, thumbs down and chats that ask for a person go into a second pile, which stays out of the number. A failure that can come back and does harm becomes a test case, and one that must never reach a user gets a guardrail." },
  ],
  more: [
    { q: "How many replies do you grade a day?", a: `As many as the alert needs. More graded replies give a smaller standard error, so a fall shows sooner. In a simulation, a fall of 10 points showed by day ${WEEK.days[0]} with ${SIZES[0]} a day, and by day ${WEEK.days[2]} with ${SIZES[2]}, in half of the tries.` },
    { q: "Why not alert on the test set, run each night?", a: "It asks old messages, so it can’t see new ones, and it is small. I run it to find what moved, and I watch a sample of live traffic to see that something moved." },
    { q: "Can a judge grade the sample alone?", a: "Only after it passed a test with what it gets live, without the right answer. Then I draw the line from its own quiet weeks, and test it again after a new model." },
  ],
};
