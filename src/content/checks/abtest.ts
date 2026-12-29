import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "abtest-1", ask: "A shop tries a new reply prompt on its phone app only, and keeps the old one on the website. The new one is ahead. What do you say?", ok: 0, options: [
      o("App users may differ, so let chance split the users", "The group came from the device that a user chose, so it can differ in more than the prompt."),
      o("It is fair, as both prompts ran in the same two weeks", "The same weeks take out the sale and the holiday, and not the difference between the two kinds of user."),
      o("It is fair, if both groups have the same number of users", "The same number does not make the groups alike. An app user and a website user can ask other things."),
    ] },
    { id: "abtest-2", ask: "A chat team logs twelve numbers, picks the one that rose after the test, and reports it as the result. What is wrong?", ok: 1, options: [
      o("Twelve numbers are too few for a fair test of a chat", "More numbers would make this worse, as each one is one more chance to rise by luck."),
      o("With twelve to choose from, one can rise by luck", "The main number is chosen before the start, so that the result can’t pick it."),
      o("Nothing, as all twelve were logged before the start", "Logging them early is fine. Choosing which one counts after the result is not."),
    ] },
    { id: "abtest-3", ask: "A test ends at its planned size. The range of the gap goes from −0.5 to +3.5 points. What do you report?", ok: 2, options: [
      o("The variant is better, as the gap is 1.5 points", "The range reaches below 0, so a gap like this can come from luck."),
      o("The two versions are equal, so keep the old one", "Can’t tell is not the same as equal. The variant could still be better by 3 points."),
      o("The test can’t tell whether the variant is better", "The range crosses 0. Say so, and decide what to do with that knowledge."),
    ] },
    { id: "abtest-4", ask: "A team now wants to see a gain of 1 point, and not of 3 points. The share now is the same. What happens to the number of users?", ok: 1, options: [
      o("About three times as many users are needed", "The gain is in the rule twice, so a third of the gain needs nine times as many."),
      o("About nine times as many users are needed", "The gain is in the rule twice: 3 × 3 = 9 times as many users."),
      o("The same number, as the share now does not change", "A smaller gain is harder to tell from luck, so it needs many more users."),
    ] },
    { id: "abtest-5", ask: "A new prompt raises the main number by 4 points at the planned end. The graded sample now finds refunds that the shop does not give, past the limit. What do you do?", ok: 2, options: [
      o("Ship it, since the main number rose by 4 points", "The guard is there for this case. A main number can rise while replies do harm."),
      o("Ship it, and raise the limit of the guard to match", "A limit that moves after the result is no limit."),
      o("Hold it back, and repair the reply before a new test", "The guard says what the gain broke. Repair it, and test again."),
    ] },
    { id: "abtest-6", ask: "Half of your users come back in the first week. A teammate lets chance pick a version at each chat. What do you change?", ok: 0, options: [
      o("Give each user one version, by a hash of the id", "A user then meets one version, and you can say which one did what."),
      o("Nothing, as chance also splits the chats in half", "The chats split in half, but one user meets both versions, and their chats are not separate results."),
      o("Count each chat once, so that all count the same", "Chats of one user are alike, so counting chats finds winners that are not there."),
    ] },
    { id: "abtest-7", ask: "A colleague stops each test as soon as the range lies above 0. Many wins then vanish after release. Why?", ok: 2, options: [
      o("The test set was too small to predict what users do", "The test set does not take part here. The stop rule chose the good days."),
      o("The users changed their minds after the release", "Nothing about the users needs to change. Luck made some days look good."),
      o("Stopping at the first good day picks out luck", "Each look is one more chance for a winner that luck made, and later days take it back."),
    ] },
    { id: "abtest-8", ask: "An internal tool has 120 users. You want to know if a new prompt helps them. What do you do?", ok: 0, options: [
      o("Run the test set, read replies, and ask some users", "With 60 users a side, only a huge gain would show. Reading and asking tell you more."),
      o("Run an A/B test for a month, and ship the leader", "A month adds no users, and the leader with so few users is mostly luck."),
      o("Count every chat, so that the test has more results", "Chats of one user are not new users. This finds winners that are not there."),
    ] },
    { id: "abtest-9", ask: "The test set says the new prompt is better. A full A/B test, run to the end, says it is worse for users. Which do you trust on that?", ok: 1, options: [
      o("The test set, as its cases have known right answers", "It asks if a reply is good on its own messages. It can’t show what users do next."),
      o("The A/B test, and then read replies to find why", "It counted real users. The replies then show what the test set did not ask."),
      o("Neither, so ship it and watch for complaints", "A full test showed harm. Shipping and waiting lets users meet it first."),
    ] },
];
