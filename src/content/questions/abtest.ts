import { PEEK } from "../../lesson/scenes/abtest.data";
import type { Question } from "../types";

export const question: Question = {
  id: "abtest", topic: "A/B tests", text: "Your new prompt wins on the test set. How do you find out if it helps real users?",
  followUp: { from: 2, more: [0, 1, 2, 3] },
  parts: [
    { name: "Run both at once", text: "I run the old and the new prompt in the same weeks, and chance picks who gets which. A hash of the test name and an id that stays keeps each user in one group, and I log the version with each trace." },
    { name: "One number, and guards", text: "I pick one primary metric before the start, such as users solved without a person within 24 hours, counted once for each user. Guards watch for harm: users who come back, empty promises, waiting time and cost. Each has a limit." },
    { name: "Size before the start", text: "I choose the number of users from the share now and the smallest gain that matters, and run whole weeks to it. With too few users, I run no A/B test for a small change. I keep the test set and read replies." },
    { name: "Read once", text: "At the planned end I check that the groups are about equal, then look at the range of the gap: better, worse or can’t tell. Before that I stop only for serious harm, or a guard worse by more than 3 standard errors of the gap. At the end, a guard holds when its whole range stays under its limit. A win does not undo a failed must-pass case." },
  ],
  more: [
    { q: "Why not compare the week before with the week after?", a: "The two weeks differ in more than the version: a sale, a holiday, another mix of questions. Both versions must run in the same weeks." },
    { q: "How does a user stay in the same group?", a: "I hash the test name with an id that stays, and take what is left after dividing by 100. The same text gives the same group, so I need no list. I still log the version with each trace, to count from it later." },
    { q: "May you test any change on users?", a: "Not without asking. Before a test that could harm someone, I ask the people in my company who decide about such risks." },
    { q: "Why is looking each day a problem?", a: `Each look is one more chance for luck to make a winner. In a simulation of two equal versions, ${PEEK.daily} of 100 tests had a winner on some day, and ${PEEK.once} at one look.` },
    { q: "Why can the test set and the A/B test disagree?", a: "The test set asks if a reply is good, on its own messages. Users have their own mix, and they show what they do next." },
  ],
};
