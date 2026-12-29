import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "abtest-1", ask: "A shop tries a new reply prompt on its phone app only, and keeps the old one on the website. The new one is ahead. What do you say?", ok: 0, options: [
      o("App users may differ, so let chance split the users", "The group came from the device that a user chose, so it can differ in more than the prompt."),
      o("It is fair, as both prompts ran in the same two weeks", "The same weeks take out the sale and the holiday, and not the difference between the two kinds of user."),
      o("It is fair, if both groups have the same number of users", "The same number does not make the groups alike. An app user and a website user can ask other things."),
    ] },
    { id: "abtest-2", ask: "A chat team looks at its test in 15 user segments. The new prompt is up in one of them, and the team reports that segment. What is wrong?", ok: 1, options: [
      o("One segment has too few users to show any gain", "A large gain can show in a segment. The fault is that it was picked after the result."),
      o("With 15 to choose from, one can be up by luck", "Name the segment before the start, or test again on that segment alone."),
      o("Nothing, as all 15 segments were part of the test", "Being in the test is fine. Choosing which one counts after the result is not."),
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
    { id: "abtest-5", ask: "A new prompt raises the main number by 4 points at the planned end. In the graded sample, empty promises of a refund are past the limit. What do you do?", ok: 2, options: [
      o("Ship it, since the main number rose by 4 points", "The guard is there for this case. A main number can rise while replies do harm."),
      o("Ship it, and raise the limit of the guard to match", "A limit that moves after the result is no limit."),
      o("Hold it back, and repair the reply before a new test", "The guard says what the gain broke. Repair it, and test again."),
    ] },
    { id: "abtest-6", ask: "A test splits users half and half. At the end, one group has 5,000 users and the other 4,300. The variant is well ahead. What do you do?", ok: 0, options: [
      o("Trust no result yet, and find where users are lost", "700 apart is far more than luck gives for half and half. The lost users may be the unhappy ones."),
      o("Ship it, as more than 9,000 users are plenty", "Many users do not help when one group has lost some of its users."),
      o("Cut the larger group to 4,300 by chance, and read it", "Cutting by chance does not bring back the lost users, who may differ from the rest."),
    ] },
    { id: "abtest-7", ask: "A test ends at its planned size with “can’t tell”. The variant is a little ahead, and a colleague wants one more week. What do you say?", ok: 2, options: [
      o("Yes, as more users can only make the result exact", "You add the week because of what you saw, so this is one more look with a new chance for luck."),
      o("Yes, and stop on the first day that it wins", "That is a daily look with no end. Sooner or later luck gives a winner."),
      o("No, stop as planned and decide with what you have", "Keep the old version, unless the new one is cheaper or simpler. A gain, if there is one, is likely small."),
    ] },
    { id: "abtest-8", ask: "At the planned end, a new model wins on the main number. A chat now costs twice as much. The limit of the cost guard was 20% more. What do you do?", ok: 0, options: [
      o("Hold it back, as it broke a limit that you set", "The guard is there for this case. Make the new model cheaper, and test again."),
      o("Ship it, since the main number rose at the end", "The main number says nothing about cost. That is why cost had its own limit."),
      o("Raise the limit to fit, as the gain is worth it", "A limit that moves after the result is no limit."),
    ] },
    { id: "abtest-9", ask: "Your change touches a return form that 1 user in 20 opens. All users are in the test, and it says “can’t tell”. What do you change next time?", ok: 1, options: [
      o("Keep all users, and wait for the range to clear 0", "Waiting for a winner is peeking, and the other users still hide the gain."),
      o("Count only the users who open the form", "The other 19 in 20 get nothing new, so they hide the gain."),
      o("Count each time the form is opened, for more results", "Openings by one user are not new users. Counting them finds gaps that are luck."),
    ] },
];
