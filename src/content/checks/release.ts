import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "release-1", ask: "A score falls from 88 to 85 of 100 cases after a change. Your manager wants a yes or a no today. What do you look at first?", ok: 0, options: [
      o("Which cases got worse, and which got better", "3 points can be 3 cases worse, or 15 worse and 12 better. Only the changed cases tell them apart."),
      o("Whether 85 is above the goal of 80 that the team set", "A goal says nothing about this change. One lost case may be a refund that the shop can’t give."),
      o("How long the new prompt takes to answer each case", "Speed matters too, but it does not say why the score moved."),
    ] },
    { id: "release-2", ask: "After a run, a teammate says that one must-pass case is too strict, and changes its rule so that the gate turns green. What do you say?", ok: 1, options: [
      o("Fine, as the team agreed on the rule and can change it", "A rule that changes after the result protects nothing. Each red result could be agreed away."),
      o("The rule stands for this run. We change it openly for the next", "A rule written before the run is a test. A rule written after it is a way to pass."),
      o("Fine, if the case still passes 2 of 3 runs under the new rule", "The new rule was chosen to fit this result, so it says nothing about the change."),
    ] },
    { id: "release-3", ask: "A pull request changes the prompt and also moves your judge to a newer model. The old score is from last week’s run, with the old judge. The score falls. What is wrong?", ok: 2, options: [
      o("Nothing, as the newer judge is better at grading", "A better judge gives other grades. The fall can be the judge’s doing, and you can’t tell."),
      o("The must-pass cases should not be graded by any judge", "A judge can grade them. The fault is that two things changed at once."),
      o("The old replies had another grader, so the two can’t be compared", "Grade both prompts with one version of the grader. Change the judge in its own step."),
    ] },
    { id: "release-4", ask: "The gate can’t tell. You read 10 changed cases, and none holds a serious failure. The change was made so that replies come in the customer’s language. What next?", ok: 1, options: [
      o("Ship it to everyone, as the reading found no failure", "10 cases can’t show a small fall. A few users first limit the harm of one that you missed."),
      o("Send it to a few users first, and watch their chats", "The change has a reason, and nothing serious showed. A few users show what your cases did not."),
      o("Drop it, as the gate did not say that it may ship", "Can’t tell is not a no. You read, and the change has a reason."),
    ] },
    { id: "release-5", ask: "Each pull request now runs 1,000 cases, and takes 40 minutes. People start to merge without the gate. What do you change?", ok: 0, options: [
      o("Run a small set on each change, and all 1,000 at night", "A fast gate gets used. The large set still finds the small falls, a few hours later."),
      o("Run the 1,000 cases once each, and drop the planned runs", "One run says little about a case that samples, so the answer gets worse."),
      o("Ask people to run the gate only for large changes", "A small change of one line can break a case. Nobody knows that before the run."),
    ] },
    { id: "release-6", ask: "A must-pass case checks that each reply ends with a greeting. It fails in 1 run of 20, and stops changes every week. What do you do?", ok: 2, options: [
      o("Keep it must-pass, and run the gate again when it fails", "Running until green hides every failure of this case, and teaches the team to press the button."),
      o("Keep it must-pass, and add a line to the prompt about it", "A line lowers how often it fails. It does not stop the gate on the next miss."),
      o("Move it to the quality set, where a case may be lost", "A missed greeting does little harm. A must-pass rule is for what may never break."),
    ] },
    { id: "release-7", ask: "The gate says ship. A release note reads: “The new prompt is not worse than the old one.” Is that right?", ok: 0, options: [
      o("No: it is not worse than the loss that you wrote down", "A small fall can still pass. Say what the limit was, and how many cases you ran."),
      o("Yes: the gate ships only a version that is at least as good", "With 100 cases, a version that is 4 in 100 worse still ships in some tries."),
      o("Yes, as long as each must-pass case passed all its runs", "Must-pass cases cover their own rules only. They say nothing about the quality set."),
    ] },
    { id: "release-8", ask: "Your gate has 40 cases. After a change, no case is worse and none is better. A teammate says that nothing got worse. What do you answer?", ok: 1, options: [
      o("Right, as not one of the 40 cases changed", "40 cases see large falls only. A failure in a few replies of 100 can stand in none of them."),
      o("Not proven: a fall of a few cases in 100 can hide in 40", "A test of 40 cases can miss a failure that comes in 5 of 100. No change seen is not no change."),
      o("Right, if the 40 cases all come from real failures", "Cases from real failures look for known failures. They can’t show one that no case looks for."),
    ] },
    { id: "release-9", ask: "In a quality set of 100 cases, 9 got worse and none got better. You wrote that you may lose 10. What does the rule say?", ok: 2, options: [
      o("Ship, as 9 is under the limit of 10", "Under the limit is not enough. With bad luck the loss is 9 + 6 = 15, over 10."),
      o("Can’t tell, as 9 is close to the limit", "Ship is out, as 9 + 6 = 15. But 9 is above 2 spreads of 6, so the fall is clear."),
      o("Stop: all 9 changed one way, more than luck gives", "It can’t ship, as 9 + 2 × 3 = 15 is over 10. And 9 is above 2 spreads of 6: stop."),
    ] },
];
