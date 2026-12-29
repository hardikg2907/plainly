import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "judge-1", ask: "A model judge says that 95% of your new replies pass. Nobody has compared its verdicts with grades. What do you do first?", ok: 2, options: [
      o("Ship the change, as the judge gives a high pass rate", "A pass rate from an untested judge can be far from the truth. It may pass bad replies."),
      o("Ask the judge to write a reason for each of its passes", "A reason can read well and be false. It does not show how often the judge is right."),
      o("Grade a sample yourself, and measure the judge on it", "Only replies with a known grade show what the judge misses and what it stops."),
    ] },
    { id: "judge-2", ask: "Your team moves the judge to a newer and larger model, with the same prompt. What about the rates that you measured?", ok: 0, options: [
      o("Measure both rates again, on the same graded replies", "The rates belong to one judge. Another model can pass and catch other replies."),
      o("Keep them, as a larger model can only do the same or better", "A larger model can stop more good replies, or miss other bad ones."),
      o("Keep them, as the prompt did not change at all", "The verdicts come from the model and the prompt together."),
    ] },
    { id: "judge-3", ask: "Your judge stops 30 of 100 good replies, so a person reads them all again. What do you do first?", ok: 1, options: [
      o("Turn the judge off and let each reply pass", "Then bad replies reach customers. First find out why the judge stops good ones."),
      o("Read the stopped ones, and find the cause", "The stopped replies show what the rule or the judge gets wrong. Then you change it, and measure on other replies."),
      o("Ask for a score from 1 to 10, and pass from 3 upward", "A score has no written rule for each step, and a low bar lets bad replies in too."),
    ] },
    { id: "judge-4", ask: "Your limit for bad replies caught was 70%. The judge catches 65%. A teammate suggests a limit of 60%, so that it passes. What do you say?", ok: 1, options: [
      o("Fine, as 65% is close to the old limit anyway", "A limit that moves after the result can always be met. Then it checks nothing."),
      o("The limit stays: repair the judge or keep a person", "You set the limit before the results. A judge that misses it does not decide alone."),
      o("Fine, if the judge also passes 90% of the good ones", "A high TPR does not catch more bad replies. It is another kind of mistake."),
    ] },
    { id: "judge-5", ask: "A judge passes 95% of good replies and 90% of bad ones. It judged 50 replies each week, and passed 46 last week and 47 this week. Did your app get better?", ok: 0, options: [
      o("You can’t tell, as one reply makes this difference", "TPR + TNR is only 105%. Here one reply of 50 moves the corrected result from 40% to 80%."),
      o("Yes, by about 2 points, as the pass rate went up by 2", "The report of this judge can only move from 90% to 95%, so 2 points of it are a lot of the way."),
      o("Yes, and by much more than 2 points, after correction", "The formula divides by a tiny number here, so one reply moves the result by many points. That is chance, and not a gain."),
    ] },
    { id: "judge-6", ask: "Two judges both pick reply B over reply A. Both replies offer a discount that the shop does not give. What do you know now?", ok: 2, options: [
      o("B can ship, as two judges chose it over the other one", "Two judges that pick the same reply still only compare. Neither asked if it is good enough."),
      o("A can ship, as it lost, so it has less to get wrong", "Losing a comparison does not make a reply right. Both offer the false discount."),
      o("B looked better to both, and neither one passes", "A pick compares two replies. Both offer a false discount, so a check of pass or fail stops both."),
    ] },
    { id: "judge-7", ask: "A judge fails a good reply, and writes a clear reason that names a shop rule. The page has no such rule. What do you do?", ok: 1, options: [
      o("Change your grade, as the judge gave a clear reason", "A clear reason can still be false. Check it against the page first."),
      o("Check the reason against the page, and keep your grade", "The reason says where to look. The page shows that it is wrong, and your grade stays."),
      o("Remove this reply from the graded set, as it is hard", "A reply that the judge gets wrong is exactly one that your set needs."),
    ] },
    { id: "judge-8", ask: "You correct a pass rate, and the formula gives −20%. What does that say?", ok: 0, options: [
      o("That the two rates do not fit these replies", "The judge makes its mistakes in another way on these replies, or the rates come from too few. Grade some of them."),
      o("That no reply is good, so you stop the release", "No share can be under 0%. If you cut it to 0% and stop, you hide that something is wrong."),
      o("That 20% more replies fail than you can count", "No share of replies can be under 0%. The number only says that the formula got rates that don’t fit."),
    ] },
    { id: "judge-9", ask: "A tool of a partner team reports a judge with a TPR of 95%. Their team calls a failure positive. What does their number mean?", ok: 1, options: [
      o("The judge passes 95 of 100 good replies", "That is TPR when a pass is positive. Here positive means a failure."),
      o("The judge catches 95 of 100 bad replies", "With failure as positive, the true positives are bad replies that it catches."),
      o("95 of 100 of its failed replies are truly bad", "That is precision: it looks at what the judge failed, and not at all bad replies."),
    ] },
];
