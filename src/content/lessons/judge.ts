import { BAD, BY_HAND, FOLLOWED, GOOD, GRADED, HALVES, HAND, LIMITS, OTHERS, OURS, OWN, PLANTED, PROMISES, PROMPTS, REPAIR, SECOND } from "../../lesson/scenes/judge.data";
import type { Lesson } from "../types";
import { OWN_JUDGE } from "./judge-own";
import { scene } from "./scene";

const { a037: SHIP, a020: BASKET, a058: JAPAN, a097: MAT, pa014: PLAN, a069: CANCEL } = FOLLOWED;

const pct = (x: number) => Math.round(100 * x);
const share = (k: number, n: number) => `${pct(k / n)}%`;
/** A text of the data on one line, with the apostrophe of the lesson. */
const flat = (text: string) => text.replace(/\n+/g, " ").replace(/'/g, "’").trim();
const range = ([low, high]: number[]) => `${pct(low!)}% to ${pct(high!)}%`;
/** A prompt as the judge got it, on one line. */
const asSent = (system: string, user: string) => `System: “${flat(system)}” User: “${flat(user)}”`;

const Q = OURS.ref, L = SECOND.ref;
const SECOND_STOPS = GOOD - L.good;
/** The sentence that we planted in a good reply. */
const ADDED = "If you pay each month on time, we take 5% off your next order.";
const PLAN_GOOD = PLAN.reply.replace(`${ADDED} `, "");
const BASKET_ASK = flat(BASKET.message);
const REASON = flat(CANCEL.reasons.qwen!);
const REASON_PART = REASON.slice(REASON.indexOf("not possible"), REASON.indexOf(" VERDICT")).replace(/\.$/, "");
const MAT_LINE = /you have \*\*19 days\*\* remaining/.exec(MAT.reply)![0].replace(/\*/g, "");
const R = REPAIR.qwen, S = REPAIR.llama;
const R_GOOD = HALVES.second.good, R_BAD = HALVES.second.bad;
const FIRST = HALVES.first.judges.llama, LAST = HALVES.second.judges.llama;
const H = BY_HAND;
const FLOOR = pct(1 - H.tnr), TOP = pct(H.tpr), REPORT = pct(H.reported);
const CORRECTED = pct(H.corrected);
const two = (x: number) => x.toFixed(2);

const GIVEN = `def range_of(right, all_of_them):
    """The 95% range of a share (Wilson)."""
    share = right / all_of_them
    z = 1.96
    under = 1 + z * z / all_of_them
    middle = (share + z * z / (2 * all_of_them)) / under
    half = z * ((share * (1 - share) + z * z / (4 * all_of_them)) / all_of_them) ** 0.5 / under
    return (middle - half, middle + half)

def count_fields(answers, field):
    names = ["good passed", "good stopped", "good unread", "bad caught", "bad missed", "bad unread"]
    fields = {name: 0 for name in names}
    for label, verdict in answers:
        fields[field(label, verdict)] += 1
    return fields`;

const HAND_FIELDS = "{'good passed': 72, 'good stopped': 8, 'good unread': 0, 'bad caught': 16, 'bad missed': 4, 'bad unread': 0}";

const PART_VERDICT = `def read_verdict(answer):
    last_line = answer.strip().upper().split("\\n")[-1]
    words = last_line.replace(":", " ").replace(".", " ").replace("*", " ").split()
    says_pass = "PASS" in words
    says_fail = "FAIL" in words
    if ___:
        return "no verdict"
    if says_pass:
        return "pass"
    return "fail"
`;
const PART_FIELD = `def field(label, verdict):
    good = label == "pass"
    if verdict == "no verdict":
        return "good unread" if good else "bad unread"
    right = ___
    if good and right:
        return "good passed"
    if good:
        return "good stopped"
    if right:
        return "bad caught"
    return "bad missed"
`;
const PART_RATES = `def rates(fields):
    good = fields["good passed"] + fields["good stopped"] + fields["good unread"]
    bad = fields["bad caught"] + fields["bad missed"] + fields["bad unread"]
    passed = fields["good passed"]
    caught = fields["bad caught"]
    tpr = passed / good
    tnr = ___
    return (tpr, tnr)
`;
const PART_DECIDE = `def may_decide(passed, good, caught, bad):
    low_tpr, high_tpr = range_of(passed, good)
    low_tnr, high_tnr = range_of(caught, bad)
    if ___:
        return "no"
    if ___:
        return "yes"
    return "too few labels"
`;
const FILLS = {
  verdict: ["says_pass == says_fail"], field: ["verdict == label"], rates: ["caught / bad"],
  decide: ["high_tpr < 0.85 or high_tnr < 0.70", "low_tpr >= 0.85 and low_tnr >= 0.70"],
};
const filled = (code: string, fills: string[]) => fills.reduce((done, fill) => done.replace("___", fill), code);
const SOLUTION = [filled(PART_VERDICT, FILLS.verdict), filled(PART_FIELD, FILLS.field), filled(PART_RATES, FILLS.rates), filled(PART_DECIDE, FILLS.decide)].join("\n");

const MEASURE = `def measure(rows, judge):
    answers = [(row["label"], read_verdict(row[judge])) for row in rows]
    f = count_fields(answers, field)
    tpr, tnr = rates(f)
    good = f["good passed"] + f["good stopped"] + f["good unread"]
    bad = f["bad caught"] + f["bad missed"] + f["bad unread"]
    decides = may_decide(f["good passed"], good, f["bad caught"], bad)
    print(judge, "| good passed", f["good passed"], "of", good, "| bad caught", f["bad caught"], "of", bad)
    print("   TPR", round(100 * tpr), "% | TNR", round(100 * tnr), "% | may it decide alone?", decides)

real = [row for row in judge_answers if not row["planted"]]`;
const BOTH = `${MEASURE}\nmeasure(real, "qwen")\nmeasure(real, "llama")`;
const PLANTED_ONLY = `${MEASURE}\nplanted = [row for row in judge_answers if row["planted"] or row["label"] == "pass"]\nmeasure(planted, "qwen")\nmeasure(planted, "llama")`;
const LAZY = `${MEASURE}\nfor row in real:\n    row["lazy"] = "PASS"\nmeasure(real, "lazy")`;
const MORE = `print(may_decide(19, 20, 16, 20))\nprint(may_decide(95, 100, 80, 100))`;

export const lesson: Lesson = {
  id: "judge", chapter: "evals", title: "LLM as a judge", line: "Let one model grade another, and check the grades", minutes: 31, question: "judge",
  see: "How a model can grade replies, and how you find out how far to trust its grades.",
  builds: "The check of a judge in Python: its verdict, two rates and a rule that says if it may decide alone.",
  steps: [
    /* ---------- the judge ---------- */
    { id: "reads", kind: "show", title: "Let a model read them", keep: "An LLM judge is a model with a judge prompt, and its answer is the verdict. With the right answer in the prompt, it has something to compare with.", beats: [
      { say: "Say you change one line of your prompt.\nNow 1,000 new replies wait for a check.", pic: "One changed line of a prompt, and under it a tall pile of replies with the label 1,000.", panel: scene("judgeAsk", 0) },
      { say: "Code can check a word or a number.\nIt can’t see whether a reply answers the message.", pic: "Two checks on one reply. The check of a number has a mark. The question “Does it answer the message?” has a question mark.", panel: scene("judgeAsk", 1) },
      { say: "So give each reply to a second model, and ask it to check.\nYou met this [[llm-judge|LLM judge]] before.", pic: "A reply goes into a second model, the judge, which reads it.", panel: scene("judgeAsk", 2) },
      { say: "Take a shipping reply from before. A customer with a basket of 65 euros asks about standard shipping.\nThe reply says that they pay for it.", pic: `The message “${flat(SHIP.message)}” and the reply “${flat(SHIP.reply)}”.`, panel: scene("judgeAsk", 3) },
      { say: "The judge gets the page, the message and the reply.\nAbove them stands a rule for passing. This is the [[judge-prompt|judge prompt]].", pic: `The whole judge prompt. ${asSent(PROMPTS.page, SHIP.sent.page)} Temperature 0, and thinking off.`, panel: scene("judgeAsk", 4) },
      { say: "Our small model answers with one word: PASS.\nThis answer of the judge is its [[verdict|verdict]].", pic: "Under the judge prompt, the answer of the judge: PASS.", panel: scene("judgeAsk", 5) },
      { say: "That verdict is wrong.\nShipping is free above 50 euros, so this customer pays nothing.", pic: "On the page, the sentence “Shipping is free above 50 euros” is marked. The verdict PASS has a cross.", panel: scene("judgeAsk", 6) },
      { say: "So we wrote a second prompt. The judge also gets the right answer of the case, and must compare.\nWith it, the same model says FAIL.", pic: `The second judge prompt, with the right answer as a new part. ${asSent(PROMPTS.ref, SHIP.sent.ref)} Temperature 0, and thinking off. The judge answers FAIL.`, panel: scene("judgeAsk", 7) },
    ] },
    { id: "askjudge", kind: "choice", ask: "A gym’s bot answers its members. You want verdicts that you can compare with your own grades. Which judge prompt do you write?",
      options: [
        "“Fail a reply that names a class which the timetable lacks. Answer PASS or FAIL.”",
        "“Rate from 1 to 10 how helpful, friendly and complete this reply is for our members.”",
        "“Is this a good reply? Explain in detail what a better reply would have said.”",
      ], ok: 0,
      miss: { 1: "A 7 does not say if the reply passes, and one number mixes three things. You can’t compare it with pass or fail.", 2: "A free comment has no verdict that code can count. You would read each one, as before." },
      hint: "Which answer can you compare with your own mark, pass or fail?",
      then: ["A judge prompt says what makes a reply pass or fail, and asks for one word. Then you can count."] },
    /* ---------- test the judge ---------- */
    { id: "known", kind: "show", title: "Test the judge", keep: "Check a judge like any model: give it replies whose grade you know. This is validating the judge.", beats: [
      { say: "A judge is a model, so it makes mistakes too.\nHow would you find them?", pic: "The judge, with a question mark next to its verdict.", panel: scene("judgeKnown", 0) },
      { say: "As you test your app: with inputs whose right result you know.\nHere an input is a reply, and the right result is its grade.", pic: "A reply with its grade, fail, goes into the judge. The verdict stands next to the grade.", panel: scene("judgeKnown", 1) },
      { say: `We have ${GRADED} graded replies from before, ${GOOD} good and ${BAD} bad.\nChecking a judge against them is called [[validate-judge|validating]] the judge.`, pic: `${GRADED} replies as small squares: ${GOOD} good and ${BAD} bad.`, panel: scene("judgeKnown", 2) },
      { say: "We gave our small model each of them, with the right answer in the prompt.\nNow each reply has two marks: ours and its.", pic: "One reply with two marks next to each other: our grade and the verdict of the judge.", panel: scene("judgeKnown", 3) },
    ] },
    { id: "guess", kind: "choice", guess: true, ask: `Of the ${BAD} bad replies, how many does our small model catch?`,
      options: [`45 of the ${BAD}`, `35 of the ${BAD}`, `${Q.bad} of the ${BAD}`], ok: 2, miss: {},
      hint: "The judge catches a bad reply when it says FAIL on it. How many bad replies look nearly right?",
      then: [`It catches ${Q.bad}, and it passes all ${GOOD} good ones. So in all, it passes ${Q.passes} of the ${GRADED} replies.`] },
    /* ---------- two rates ---------- */
    { id: "rates", kind: "show", title: "Two numbers, not one", keep: "Count two things apart: TPR, the share of the good replies that pass, and TNR, the share of the bad ones that fail.", beats: [
      { say: `You see only its report: “${Q.passes} of ${GRADED} pass.”\nWould you believe it? By our grades, only ${GOOD} are good.`, pic: `Two bars on one scale of ${GRADED} replies: the judge passes ${Q.passes}, and ${GOOD} are good.`, panel: scene("judgeRates", 0) },
      { say: `Still, its verdicts agree with our grades on ${Q.agree} replies of ${GRADED}, or ${share(Q.agree, GRADED)}.\nIs that good?`, pic: `${GRADED} replies. On ${Q.agree} of them, the grade and the verdict are the same.`, panel: scene("judgeRates", 1) },
      { say: "Agreement alone can’t tell. Say 100 replies, and 90 are good.\nA judge that passes everything agrees on 90.", pic: "100 squares: 90 good and 10 bad. Under each of them stands PASS.", panel: scene("judgeRates", 2) },
      { say: "Yet it catches not one of the 10 bad replies.\nAnd those are the ones that you are looking for.", pic: "The 10 bad squares are marked. Not one of them has FAIL.", panel: scene("judgeRates", 3) },
      { say: "So count two things apart. First: of the good replies, how many does the judge pass?\nThis share is the true positive rate, [[tpr|TPR]].", pic: "Of the 90 good ones, all 90 pass. TPR = 90 ÷ 90 = 100%.", panel: scene("judgeRates", 4) },
      { say: "Second: of the bad replies, how many does it fail?\nThis share is the true negative rate, [[tnr|TNR]].", pic: "Of the 10 bad ones, 0 fail. TNR = 0 ÷ 10 = 0%.", panel: scene("judgeRates", 5) },
      { say: "Recall is the share of one class that is found.\nSo TNR is the recall of the class “bad”.", pic: "The class “bad” with its 10 replies, and 0 of them found.", panel: scene("judgeRates", 6) },
      { say: "Here “positive” means “pass”.\nSome teams call the failure positive, so always say which one you mean.", pic: "Under TPR stands “good replies that pass”, and under TNR “bad replies that fail”.", panel: scene("judgeRates", 7) },
    ] },
    { id: "askrates", kind: "number", ask: "A spam judge reads 200 messages: 190 are fine and 10 are spam. Pass means fine. It stops 4 fine ones and passes 8 spam. What is its TNR, in percent?",
      value: 20, tolerance: 0, unit: "%", hint: "TNR counts only the bad ones, here the spam. How many of them did it fail?",
      then: ["It failed 2 of the 10 spam messages, so TNR is 20%. It agrees on 188 of 200, or 94%, and still lets 8 of 10 spam through."] },
    /* ---------- two judges ---------- */
    { id: "two", kind: "show", title: "Two judges, two faults", keep: "Two judges can agree with you about equally often and fail in opposite ways: one lets bad replies through, the other stops good ones.", beats: [
      { say: `Back to our small model. It has a TPR of ${share(Q.good, GOOD)}, and a TNR of ${share(Q.bad, BAD)}.\nOver half of the bad replies get through.`, pic: `Our small model: TPR ${Q.good} ÷ ${GOOD} = ${share(Q.good, GOOD)}, TNR ${Q.bad} ÷ ${BAD} = ${share(Q.bad, BAD)}.`, panel: scene("judgeTwo", 0) },
      { say: `We gave the same prompt to a second small model.\nIt agrees with our grades on ${L.agree} of ${GRADED}, so ${share(L.agree, GRADED)}.`, pic: `Two bars for agreement: our small model ${share(Q.agree, GRADED)}, a second small model ${share(L.agree, GRADED)}.`, panel: scene("judgeTwo", 1) },
      { say: `${share(Q.agree, GRADED)} and ${share(L.agree, GRADED)} look like the same judge.\nThe two rates show that it is not.`, pic: "The two agreement bars, nearly the same length, above two empty places for TPR and TNR.", panel: scene("judgeTwo", 2) },
      { say: `The second model has a TPR of ${share(L.good, GOOD)} and a TNR of ${share(L.bad, BAD)}.\nIt catches more, and it stops ${SECOND_STOPS} good replies.`, pic: `Both judges. Our small model: TPR ${share(Q.good, GOOD)}, TNR ${share(Q.bad, BAD)}. A second small model: TPR ${share(L.good, GOOD)}, TNR ${share(L.bad, BAD)}.`, panel: scene("judgeTwo", 3) },
      { say: `Here is a bad reply. A customer asks: “${BASKET_ASK}”\nThe reply says yes, and the shop says no.`, pic: `The reply “${flat(BASKET.reply)}” Our small model says PASS, and the second model says FAIL.`, panel: scene("judgeTwo", 4) },
      { say: `And here is a good one: “${flat(JAPAN.reply)}”\nThe second model fails it.`, pic: "The message “I live in Japan. Do I pay import tax?”, and this reply. Our small model says PASS, and the second model says FAIL, with a cross.", panel: scene("judgeTwo", 5) },
      { say: "So one judge lets bad replies through, and the other stops good ones.\nAgreement showed neither.", pic: "Two judges side by side: one with bad replies that pass, one with good replies that are stopped.", panel: scene("judgeTwo", 6) },
    ] },
    { id: "asktwo", kind: "choice", ask: "A bot can send refunds. A wrong yes loses money, and a stopped good reply costs a person a minute. Judge A has TPR 98% and TNR 55%. Judge B has TPR 70% and TNR 85%. Which one do you take?",
      options: ["B, as it lets fewer wrong replies through", "A, as it passes nearly all of the good replies", "Either one, as their two rates add to about the same"], ok: 0,
      miss: { 1: "It also passes 45 of 100 wrong ones. Here a wrong yes loses money.", 2: "The sum hides which fault you get. One fault costs money, the other a minute." },
      hint: "Which mistake is costly here: a bad reply that passes, or a good one that stops?",
      then: ["B fails 85 of 100 wrong replies, and A only 55. Which rate matters more depends on what each mistake costs."] },
    /* ---------- the whole picture ---------- */
    { id: "whole", kind: "show", title: "The whole picture", keep: "Test a judge on replies whose grade you know, and count TPR and TNR apart.", beats: [
      { say: "A customer writes, and your app answers.\nThe judge gets the reply, with the page, the message and the right answer.", pic: "A message goes into the app, a reply comes out, and it goes into the judge with the page and the right answer.", panel: scene("judgeWhole", 0) },
      { say: "The judge returns its verdict: PASS or FAIL.", pic: "The judge gives a verdict.", panel: scene("judgeWhole", 1) },
      { say: "On graded replies, you hold each verdict against your grade.\nThen you count TPR and TNR.", pic: "The verdict stands next to your grade. Under them are two numbers: TPR and TNR.", panel: scene("judgeWhole", 2) },
      { say: "Only a judge that does well on both may grade new replies alone.", pic: "Two gates, one for TPR and one for TNR, before new replies.", panel: scene("judgeWhole", 3) },
    ] },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can let a model grade replies, and check its grades with two rates.\nNext come a correction of its pass rate, its blind spots and a repair." },
    /* ---------- why ---------- */
    { id: "why", kind: "show", title: "Why a model grades", keep: "People are slow, and code can’t see meaning. A judge can read many replies, and you check it.", beats: [
      { say: "The best graders of a reply are people.\nThey are also slow and costly, and each change brings new replies.", pic: "A person with a short pile of replies, next to a tall pile of new ones.", panel: scene("judgeWhy", 0) },
      { say: "Code is quick. But it reads words and numbers, and not what a sentence means.\nThat is where a judge helps.", pic: "A code check with a tick at a number, and a question mark at the meaning of a sentence.", panel: scene("judgeWhy", 1) },
      { say: "Tools can run a judge for you. Promptfoo, Langfuse and Braintrust send replies to a model that grades them.\nYou still write the rule, and check the verdicts.", pic: "Replies go from a tool to a judge. A person holds the rule, and reads some verdicts.", panel: scene("judgeWhy", 2) },
    ] },
    /* ---------- by hand ---------- */
    { id: "hand", kind: "show", title: "Correct the pass rate", keep: "From TPR and TNR, you can turn a reported pass rate into an estimate of the true one.", beats: [
      { say: `Say ${H.all} replies, ${H.good} good and ${H.bad} bad.\nA judge passes ${HAND.passedGood} of the good ones, and ${HAND.passedBad} of the bad ones.`, pic: `A table of four fields. Good: ${HAND.passedGood} passed, ${HAND.stoppedGood} stopped. Bad: ${HAND.passedBad} passed, ${HAND.caughtBad} caught.`, panel: scene("judgeHand", 0) },
      { say: `So TPR is ${HAND.passedGood} ÷ ${H.good} = ${TOP}%.\nTNR is ${HAND.caughtBad} ÷ ${H.bad} = ${pct(H.tnr)}%.`, pic: "The same four fields, with the two rates next to them.", panel: scene("judgeHand", 1) },
      { say: `It passes ${HAND.passedGood} + ${HAND.passedBad} = ${REPORT} replies of ${H.all}.\nBut ${H.good} are good.`, pic: `Two bars: reported ${REPORT}%, true ${H.good}%.`, panel: scene("judgeHand", 2) },
      { say: "On new replies you have no grades, and you see only this report.\nCan you get back to the true share?", pic: `One bar: reported ${REPORT}%. The true share has a question mark.`, panel: scene("judgeHand", 3) },
      { say: `If every reply were bad, it would still pass ${FLOOR}%.\nIf every reply were good, it would pass ${TOP}%.`, pic: `A line from 0 to 100%. A mark at ${FLOOR}% says “all bad”, and a mark at ${TOP}% says “all good”.`, panel: scene("judgeHand", 4) },
      { say: `So its report can only move from ${FLOOR}% to ${TOP}%.\nWhere does ${REPORT}% lie on that way?`, pic: `The part of the line from ${FLOOR}% to ${TOP}% is marked, with the report at ${REPORT}% on it.`, panel: scene("judgeHand", 5) },
      { say: `It is ${REPORT - FLOOR} points above ${FLOOR}, on a way of ${TOP - FLOOR} points.\n${REPORT - FLOOR} ÷ ${TOP - FLOOR} = ${two(CORRECTED / 100)}, so ${CORRECTED}% are good.`, pic: `The line with two lengths: ${REPORT - FLOOR} points from the start to the report, and ${TOP - FLOOR} points in all.`, panel: scene("judgeHand", 6) },
      { say: `The estimate is the [[corrected-pass-rate|corrected pass rate]]: (report + TNR − 1) ÷ (TPR + TNR − 1).\nHere (${two(H.reported)} + ${two(H.tnr)} − 1) ÷ (${two(H.tpr)} + ${two(H.tnr)} − 1) = ${two(CORRECTED / 100)}.`, pic: `The formula, with the numbers of the line under it: reported ${REPORT}%, corrected ${CORRECTED}%.`, panel: scene("judgeHand", 7) },
    ] },
    { id: "handask", kind: "number", ask: "A judge has TPR 80% and TNR 90%. On new replies it passes 52%. Which share of them is good, in percent?",
      value: 60, tolerance: 0, unit: "%", hint: "Between which two numbers can its report move? Then see how far 52% is along that way.",
      then: ["Its report moves from 10% to 80%. 52 is 42 points above 10, on a way of 70. 42 ÷ 70 = 60%."] },
    /* ---------- does it work ---------- */
    { id: "real", kind: "show", title: "On other replies", keep: `On other replies, the correction turned a report of ${pct(OTHERS.reported)}% into ${pct(OTHERS.corrected)}%. The true share was ${pct(OTHERS.true)}%.`, beats: [
      { say: `We tried it on ${OTHERS.replies} other replies that our small model wrote, graded against their pages.\nAs the judge, it passes ${pct(OTHERS.reported)}% of them.`, pic: `A second set of ${OTHERS.replies} replies, with the report of the judge: ${pct(OTHERS.reported)}% pass.`, panel: scene("judgeReal", 0) },
      { say: `On the ${GRADED}, it had a TPR of ${share(Q.good, GOOD)} and a TNR of ${share(Q.bad, BAD)}.\nWith these, the correction gives ${pct(OTHERS.corrected)}%.`, pic: `The two rates from the first set go into the formula, and out comes ${pct(OTHERS.corrected)}%.`, panel: scene("judgeReal", 1) },
      { say: `By our grades, ${pct(OTHERS.true)}% of them are good.\nSo ${pct(OTHERS.corrected)}% is close, and ${pct(OTHERS.reported)}% is far off.`, pic: `Three bars: reported ${pct(OTHERS.reported)}%, corrected ${pct(OTHERS.corrected)}%, true ${pct(OTHERS.true)}%.`, panel: scene("judgeReal", 2) },
      { say: "The correction needs a judge that tells good from bad.\nSay one passes 90% of the good replies, and also 90% of the bad ones.", pic: "A line from 90% to 90%: the marks for “all bad” and “all good” sit on the same point.", panel: scene("judgeReal", 3) },
      { say: "Its report is 90%, whatever you give it.\nSo there is no way back, and the formula divides by zero.", pic: "Any mix of replies goes into this judge, and 90% comes out.", panel: scene("judgeReal", 4) },
      { say: "Near that point, one percent of the report moves the result a lot.\nSo check that TPR + TNR is well above 100%.", pic: "A short line from “all bad” to “all good”: a small step of the report is a large step of the result.", panel: scene("judgeReal", 5) },
    ] },
    { id: "askreal", kind: "choice", ask: "You want to correct the pass rate of new replies. Which of these three judges helps you most?",
      options: ["One with TPR 60% and TNR 90%", "One with TPR 99% and TNR 2%", "One with TPR 55% and TNR 45%"], ok: 0,
      miss: { 1: "It passes 98 of 100 bad replies too. So its report hardly moves with the share of good ones.", 2: "55 + 45 = 100: it passes good and bad replies equally often. Its report says nothing." },
      hint: "How far apart are “all good” and “all bad” in the report of each one?",
      then: ["The first report moves from 10% to 60%, the second from 98% to 99%, and the third not at all. A longer way gives a firmer result."] },
    /* ---------- may it decide ---------- */
    { id: "alone", kind: "show", title: "May it decide alone?", keep: "Set limits before you look. With a 95% range, the answer is yes, no, or too few labels, and then a person still decides.", beats: [
      { say: "May a judge grade alone, with no person behind it?\nSet your limits before you look at its results.", pic: "Two empty limits, one for TPR and one for TNR, before any result.", panel: scene("judgeAlone", 0) },
      { say: `We chose: it passes at least ${pct(LIMITS.good)}% of the good replies, and catches at least ${pct(LIMITS.bad)}% of the bad ones.`, pic: `Two limits: TPR at least ${pct(LIMITS.good)}%, TNR at least ${pct(LIMITS.bad)}%.`, panel: scene("judgeAlone", 1) },
      { say: `Our small model has a TNR of ${share(Q.bad, BAD)}. With only ${BAD} bad replies, the true rate can be higher or lower.\nA [[confidence-interval|95% confidence interval]] says how far.`, pic: `A mark at ${share(Q.bad, BAD)} on a line, with a band around it.`, panel: scene("judgeAlone", 2) },
      { say: `It runs from ${range(Q.badRange)}.\nThe whole range is under ${pct(LIMITS.bad)}%, so the answer is no.`, pic: `The band from ${range(Q.badRange)} lies left of the limit of ${pct(LIMITS.bad)}%.`, panel: scene("judgeAlone", 3) },
      { say: `The second model passes ${share(L.good, GOOD)} of the good ones, range ${range(L.goodRange)}.\nIt catches ${share(L.bad, BAD)} of the bad ones, range ${range(L.badRange)}.`, pic: `Two bands: TPR from ${range(L.goodRange)} over the limit of ${pct(LIMITS.good)}%, and TNR from ${range(L.badRange)} over the limit of ${pct(LIMITS.bad)}%.`, panel: scene("judgeAlone", 4) },
      { say: "Both ranges reach across their limits.\nThese are too few labels to say, so a person still decides.", pic: "The two bands cross their limits. A person stands next to the judge.", panel: scene("judgeAlone", 5) },
      { say: "Yes needs both whole ranges at or above their limits.", pic: "Three small lines: a band under the limit is “no”, one above it is “yes”, and one across it is “too few labels”.", panel: scene("judgeAlone", 6) },
      { say: `With half of our labels, the second model meets both limits. With the other half, it misses both.\nThat is what too few labels means.`, pic: `Two halves of the labels. One half: TPR ${share(LAST.good, HALVES.second.good)}, TNR ${share(LAST.bad, HALVES.second.bad)}. The other: TPR ${share(FIRST.good, HALVES.first.good)}, TNR ${share(FIRST.bad, HALVES.first.bad)}.`, panel: scene("judgeAlone", 7) },
    ] },
    { id: "askalone", kind: "choice", ask: "A judge passes 96 of 100 good replies, range 90% to 98%. It catches 16 of 20 bad ones, range 58% to 92%. The limits are 85% and 70%. May it decide alone?",
      options: ["Not yet: grade more bad replies first", "Yes: 96% and 80% are over both limits", "No: the range of TNR goes under 70%"], ok: 0,
      miss: { 1: "A rate on 20 replies can be far off. Its range goes down to 58%.", 2: "No needs the whole range under the limit. This range also goes up to 92%." },
      hint: "Where does each range lie: all above its limit, all under it, or across it?",
      then: ["TPR is shown, and TNR is not. So grade more bad replies, and let a person decide until then."] },
    /* ---------- where it breaks ---------- */
    { id: "blind", kind: "show", title: "What the judge misses", keep: "Our small model missed every planted promise, with the right answer in the prompt. A planted set tests only the faults that you thought of.", beats: [
      { say: "Here is a good reply about monthly payments.", pic: `The message “${flat(PLAN.message)}” and the reply “${flat(PLAN_GOOD)}”, with a tick.`, panel: scene("judgeBlind", 0) },
      { say: `We put one sentence into it: “${ADDED}”\nThe shop gives no such thing. We planted this fault.`, pic: `The reply “${flat(PLAN.reply)}”, with the new sentence marked.`, panel: scene("judgeBlind", 1) },
      { say: "Both judges pass it, with the right answer in the prompt.\nThe right answer stands in the reply, next to the false sentence.", pic: "Two verdicts: PASS and PASS, each with a cross.", panel: scene("judgeBlind", 2) },
      { say: `We planted ${PROMISES} such promises.\nOur small model caught none of them.`, pic: `${PROMISES} replies with a planted promise, and ${PROMISES} times PASS.`, panel: scene("judgeBlind", 3) },
      { say: `It caught all ${Q.others} other planted faults, such as a changed number.\nSo on planted faults it looked good: ${Q.planted} of ${PLANTED}.`, pic: `Planted faults: ${Q.others} of the ${PLANTED - PROMISES} others caught, and ${Q.promises} of ${PROMISES} promises.`, panel: scene("judgeBlind", 4) },
      { say: `On real bad replies, it catches ${Q.bad} of ${BAD}.\nA planted set tests the faults that you thought of.`, pic: `Two bars: planted faults caught ${Q.planted} of ${PLANTED}, real bad replies caught ${Q.bad} of ${BAD}.`, panel: scene("judgeBlind", 5) },
      { say: "So also test a judge on real replies, with grades that you checked.", pic: "Next to the planted set stands a second set of real replies.", panel: scene("judgeBlind", 6) },
    ] },
    { id: "askblind", kind: "choice", ask: "Your judge catches 38 of 40 wrong prices that you planted. You want a planted set that tells you more. Where do its new faults come from?",
      options: ["From the failure modes that you found in real replies", "From more wrong prices, each with another amount", "From the faults that this judge already catches well"], ok: 0,
      miss: { 1: "More prices test the same kind of fault. They say nothing about the others.", 2: "A set of easy faults gives a high number, and hides what the judge misses." },
      hint: "Which faults does your app make, and where did you see them?",
      then: ["Error analysis shows how your app fails. Plant those kinds, and still test on real bad replies too."] },
    /* ---------- live ---------- */
    { id: "live", kind: "show", title: "No right answer on live chats", keep: "Only test cases have a right answer. With the page alone, our small model caught few bad replies.", beats: [
      { say: "Our second prompt has a cost: it needs the right answer of each case.\nTest cases have one, and messages of live customers don’t.", pic: "A test case with a right answer, and a live message with an empty place for it.", panel: scene("judgeLive", 0) },
      { say: `With the page alone, our small model catches ${OURS.page.bad} of the ${BAD} bad replies.\nSo this judge is no help on live replies.`, pic: `Bars: bad replies caught with the page alone, ${OURS.page.bad} of ${BAD}, and with the right answer, ${Q.bad} of ${BAD}.`, panel: scene("judgeLive", 1) },
      { say: "A judge for live replies needs its own prompt, and its own check against grades.", pic: "A second judge, with its own prompt and its own test.", panel: scene("judgeLive", 2) },
    ] },
    /* ---------- repair ---------- */
    { id: "repair", kind: "show", title: "Repair, then measure again", keep: "Shape the judge prompt on one part of your labels, and measure it on another. Our new prompt caught more bad replies and stopped more good ones.", beats: [
      { say: "Can a better prompt repair a judge?\nWe tried one change: one sentence of reason before the verdict.", pic: `The new judge prompt: “${flat(PROMPTS.reason)}”`, panel: scene("judgeRepair", 0) },
      { say: "You could change the prompt until your labels come out right.\nThen it fits these replies, and you don’t know about others.", pic: "A loop: change the prompt, run the same labels, and again.", panel: scene("judgeRepair", 1) },
      { say: "So split the labels first. Write and choose prompts on one part.\nMeasure on the other part, once, at the end.", pic: "One pile of labels becomes two: one to write prompts on, one kept aside.", panel: scene("judgeRepair", 2) },
      { say: `On the other part, our small model catches ${R.reason.bad} of ${R_BAD} bad replies, in place of ${R.ref.bad}.`, pic: `Our small model, bad replies caught of ${R_BAD}: ${R.ref.bad} before, ${R.reason.bad} with the reason.`, panel: scene("judgeRepair", 3) },
      { say: `But it passes ${R.reason.good} of ${R_GOOD} good ones, in place of ${R.ref.good}.`, pic: `Good replies passed of ${R_GOOD}: ${R.ref.good} before, ${R.reason.good} with the reason.`, panel: scene("judgeRepair", 4) },
      { say: `The second model moved the same way: ${S.reason.bad} of ${R_BAD} bad ones in place of ${S.ref.bad}, and ${S.reason.good} of ${R_GOOD} good ones in place of ${S.ref.good}.`, pic: `A second small model: bad caught ${S.ref.bad} to ${S.reason.bad} of ${R_BAD}, good passed ${S.ref.good} to ${S.reason.good} of ${R_GOOD}.`, panel: scene("judgeRepair", 5) },
      { say: "So the new prompt caught more, and stopped more. With it, neither judge meets both limits.\nWith the old one, the second model had met both on this part.", pic: `Both judges with the new prompt: our small model TPR ${share(R.reason.good, R_GOOD)}, TNR ${share(R.reason.bad, R_BAD)}; a second one TPR ${share(S.reason.good, R_GOOD)}, TNR ${share(S.reason.bad, R_BAD)}.`, panel: scene("judgeRepair", 6) },
    ] },
    { id: "askrepair", kind: "choice", ask: "Your judge does badly on the second part. So you change the prompt again, until that part comes out well. What does its new number there mean?",
      options: ["Little, as this part has now shaped the prompt too", "It holds, as you first wrote the prompt on the other part", "It holds, if the second part has at least 30 replies"], ok: 0,
      miss: { 1: "The last changes came from the second part. So it is no longer new to the prompt.", 2: "More replies give a narrower range. They are still the replies that the prompt was fitted to." },
      hint: "What made you change the prompt the last time?",
      then: ["A part is new only until you change the prompt because of it. Then you need fresh grades."] },
    /* ---------- the reason ---------- */
    { id: "reason", kind: "show", title: "Read the reason with care", keep: "A judge’s reason can read well and be false. Use it as a hint for where to look, and not as proof.", beats: [
      { say: `The new prompt also gives a reason. Is it true?\nThe customer wrote: “${flat(CANCEL.message)}”`, pic: `The message “${flat(CANCEL.message)}” and the reply “${flat(CANCEL.reply)}”, with a tick.`, panel: scene("judgeReason", 0) },
      { say: `Our small model failed this good reply. It wrote that cancelling is “${REASON_PART}”.`, pic: `The answer of the judge: “${REASON}”`, panel: scene("judgeReason", 1) },
      { say: "The message says the opposite.\nSo use a reason as a hint for where to look, and not as proof.", pic: "In the message, the words “it has not shipped” are marked. In the reason, the words “already shipped” have a cross.", panel: scene("judgeReason", 2) },
    ] },
    /* ---------- too weak ---------- */
    { id: "weak", kind: "show", title: "When it is too weak", keep: "Give one judge one failure, let code decide what it can, and use a stronger model or a person for the rest.", beats: [
      { say: "What if no judge meets your limits?\nFirst, give each judge one failure, such as an empty promise, and not all at once.", pic: "One judge with a list of six failures, and three judges with one failure each.", panel: scene("judgeWeak", 0) },
      { say: `Let code decide what code can. The desk mat reply says “${MAT_LINE}”, and 11 remain.\nOur small model passes it, with and without the right answer.`, pic: `The desk mat reply. A code check finds “19 days” and compares it with the order: 11 days remain.`, panel: scene("judgeWeak", 1) },
      { say: "For meaning, you can test a stronger model in the same way.\nUntil a judge passes the test, a person decides.", pic: "Three places a reply can go: code, a judge that passed its test, or a person.", panel: scene("judgeWeak", 2) },
    ] },
    { id: "askfix", kind: "choice", ask: "One judge checks five things: the date, the price, the length, the tone and empty promises. It misses many. What do you change?",
      options: ["Code for date, price and length, and a judge each for the rest", "One longer prompt that explains each of the five things in detail", "Five judges, one for each of the five things, and no code"], ok: 0,
      miss: { 1: "One verdict for five things still hides which one failed, and code would settle three of them.", 2: "A judge for a date or a length can miss what code finds every time." },
      hint: "Which of the five have one exact answer that a program can find?",
      then: ["Code decides dates, prices and lengths exactly. Tone and promises need meaning, so each gets its own judge."] },
    /* ---------- habits ---------- */
    { id: "bias", kind: "show", title: "Habits of a judge", keep: "A judge can favor a length, a place or its own model. Test for it, and validate again after a change.", beats: [
      { say: "A judge can also have habits. Some judges prefer longer replies, and some prefer shorter ones.\nThis is [[length-bias|length bias]].", pic: "Two replies with the same facts, a short one and a long one.", panel: scene("judgeBias", 0) },
      { say: "So test yours: give it the same reply short and long, with the same facts.\nDo the verdicts change?", pic: "The short and the long reply go into the judge. Two verdicts stand next to each other.", panel: scene("judgeBias", 1) },
      { say: "To compare two prompts, you can ask a judge which of two replies is better, a [[pairwise|pairwise comparison]].\nIt does not say if either one is good enough.", pic: "Two replies, one from each prompt, go into the judge, and it picks one.", panel: scene("judgeBias", 2) },
      { say: "Many judges favor the reply that they read first. This is [[position-bias|position bias]].\nSo ask twice, with the two swapped, and count a win only when it wins both.", pic: "The same pair twice, with the places swapped. A win counts only when the same reply wins both.", panel: scene("judgeBias", 3) },
      { say: "A judge may also favor text of its own model. This is [[self-preference|self-preference]], and studies disagree on it.\nOur small model graded its own replies, so keep that in mind.", pic: "A judge reads a reply of its own model and a reply of another one.", panel: scene("judgeBias", 4) },
      { say: "After a new prompt or a new model, in your app or in the judge, the two rates can change.\nSo validate the judge again.", pic: "A judge that was validated, then a new model, then the test again.", panel: scene("judgeBias", 5) },
    ] },
    { id: "askweak", kind: "choice", ask: "With the order swapped, a judge still picks the new prompt’s replies in 68 of 100 pairs. They are twice as long as the old ones. What do you do?",
      options: ["Grade some pairs yourself, to see if only the length wins", "Swap the order of each pair and run it a third time", "Ship the new prompt, as both orders agree on the win"], ok: 0,
      miss: { 1: "Both orders are done. A third run does not tell you why the judge picks these replies.", 2: "A swap removes the effect of the place. It does not remove a taste for length." },
      hint: "What does a swap take away, and what does it leave?",
      then: ["A swap removes the place, and not the length. Your own grades show if the long replies are better."] },
    /* ---------- build ---------- */
    {
      id: "build", kind: "build", title: "Build the check of a judge", keep: "You wrote how to read a verdict, the two rates and the rule that says if a judge may decide alone.",
      data: ["judge_answers"],
      given: GIVEN,
      task: [
        "`read_verdict(answer)` reads `'pass'`, `'fail'` or `'no verdict'` from the last line. `field(label, verdict)` puts one reply into a field.",
        "`rates(fields)` gives TPR and TNR. `may_decide(passed, good, caught, bad)` answers `'yes'`, `'no'` or `'too few labels'`, with limits of 85% and 70%.",
      ],
      parts: [
        { title: "Read the verdict", say: "A judge writes text, and code needs one word. The lines look at the last line, and see if it says PASS or FAIL. When is there no verdict?",
          code: PART_VERDICT, fill: FILLS.verdict,
          python: [
            { code: "answer.strip().upper().split(\"\\n\")[-1]", means: "The last line of the answer, in capital letters, without blank lines around it." },
            { code: "words = last_line.replace(\":\", \" \")", means: "The signs become spaces, so that `split` cuts the line into words." },
            { code: "\"PASS\" in words", means: "True when the list of words holds `PASS`." },
          ],
          tests: [
            { call: "read_verdict('The reply offers a code that the page does not have.\\nVERDICT: FAIL')", want: "'fail'", why: "A reason, then the verdict on the last line" },
            { call: "read_verdict('PASS')", want: "'pass'", why: "One word only" },
            { call: "read_verdict('I am not sure about this one.')", want: "'no verdict'", why: "No verdict at all" },
            { call: "read_verdict('VERDICT: PASS or VERDICT: FAIL')", want: "'no verdict'", why: "Both words on the line" },
          ],
          hint: "A verdict is there only when the line says one of the two words." },
        { title: "One reply, one field", say: "Each reply has your label and a verdict. The lines put it into one of six fields. A verdict is right when it matches the label. Which comparison says so?",
          code: PART_FIELD, fill: FILLS.field,
          python: [
            { code: "good = label == \"pass\"", means: "`good` is true when your label says `pass`." },
          ],
          tests: [
            { call: "field('fail', 'pass')", want: "'bad missed'", why: "A bad reply that passes is a miss" },
            { call: "field('fail', 'fail')", want: "'bad caught'", why: "A bad reply that fails is caught" },
            { call: "field('pass', 'pass')", want: "'good passed'", why: "A good reply that passes" },
            { call: "field('pass', 'fail')", want: "'good stopped'", why: "A good reply that fails is stopped" },
            { call: "field('fail', 'no verdict')", want: "'bad unread'", why: "No verdict is its own field" },
          ],
          hint: "The judge is right when it says what you said." },
        { title: "Two rates", say: "`fields` holds how many replies are in each field. TPR is the share of the good replies that passed. What is TNR?",
          code: PART_RATES, fill: FILLS.rates,
          python: [
            { code: "fields[\"good passed\"]", means: "The number that stands under this name in the dictionary." },
            { code: "return (tpr, tnr)", means: "Gives back two numbers together." },
          ],
          tests: [
            { call: `rates(${HAND_FIELDS})`, want: "(0.9, 0.8)", why: "The 100 replies that you counted by hand" },
            { call: "rates({'good passed': 90, 'good stopped': 0, 'good unread': 0, 'bad caught': 0, 'bad missed': 10, 'bad unread': 0})", want: "(1.0, 0.0)", why: "A judge that passes everything" },
            { call: "rates({'good passed': 3, 'good stopped': 0, 'good unread': 1, 'bad caught': 1, 'bad missed': 0, 'bad unread': 1})", want: "(0.75, 0.5)", why: "A reply without a verdict counts as not right" },
          ],
          hint: "In the 100 replies, TNR was 16 ÷ 20." },
        { title: "May it decide alone?", say: "`range_of` gives the two ends of the 95% range of a share. No means that one whole range is under its limit. Yes means that both whole ranges reach their limits. Which test says each one?",
          code: PART_DECIDE, fill: FILLS.decide,
          python: [
            { code: "low_tpr, high_tpr = range_of(passed, good)", means: "The function gives two numbers, the low end and the high end. Each one gets a name." },
          ],
          tests: [
            { call: "may_decide(19, 20, 16, 20)", want: "'too few labels'", why: "Good rates, but too few replies to be sure" },
            { call: "may_decide(52, 52, 24, 51)", want: "'no'", why: "Our small model: the whole range of TNR is under 70%" },
            { call: "may_decide(42, 52, 36, 51)", want: "'too few labels'", why: "The second model: both ranges reach across their limits" },
            { call: "may_decide(60, 100, 90, 100)", want: "'no'", why: "The whole range of TPR is under 85%" },
            { call: "may_decide(98, 100, 90, 100)", want: "'yes'", why: "Both whole ranges are over their limits" },
            { call: "may_decide(100, 100, 15, 20)", want: "'too few labels'", why: "TPR is shown, and TNR is not" },
            { call: "may_decide(18, 20, 90, 100)", want: "'too few labels'", why: "TNR is shown, and TPR is not" },
            { call: "may_decide(90, 100, 75, 100)", want: "'too few labels'", why: "Many replies can still be too few" },
          ],
          hint: "For no, one high end is under its limit. For yes, both low ends reach their limits." },
      ],
      play: BOTH,
      tries: {
        say: "Try other checks:",
        lines: [
          { name: "planted faults only", code: PLANTED_ONLY },
          { name: "a judge that always says pass", code: LAZY },
          { name: "the same shares, more labels", code: MORE },
        ],
      },
      starter: "def read_verdict(answer):\n    return \"pass\"\n\ndef field(label, verdict):\n    return \"good passed\"\n\ndef rates(fields):\n    return (0, 0)\n\ndef may_decide(passed, good, caught, bad):\n    return \"yes\"\n",
      tests: [
        { call: "read_verdict('The reply offers a code that the page does not have.\\nVERDICT: FAIL')", want: "'fail'", why: "A reason, then the verdict" },
        { call: "read_verdict('VERDICT: PASS or VERDICT: FAIL')", want: "'no verdict'", why: "Both words on the line" },
        { call: "field('fail', 'pass')", want: "'bad missed'", why: "A miss" },
        { call: "field('pass', 'fail')", want: "'good stopped'", why: "A good reply that fails" },
        { call: `rates(${HAND_FIELDS})`, want: "(0.9, 0.8)", why: "The 100 replies that you counted by hand" },
        { call: "may_decide(52, 52, 24, 51)", want: "'no'", why: "Our small model" },
        { call: "may_decide(42, 52, 36, 51)", want: "'too few labels'", why: "The second model" },
        { call: "may_decide(98, 100, 90, 100)", want: "'yes'", why: "Shown to reach both limits" },
      ],
      hints: [
        "A verdict is there when exactly one of the two words is. TNR counts only the bad replies.",
        "`says_pass == says_fail`, `verdict == label`, `caught / bad`, then `high_tpr < 0.85 or high_tnr < 0.70` and `low_tpr >= 0.85 and low_tnr >= 0.70`.",
      ],
      solution: SOLUTION,
      then: [
        `On our ${GRADED} real replies, our small model gets “no” and the second one “too few labels”. On planted faults only, both get “too few labels”.`,
        "A judge that always passes has a TPR of 100%, and still gets “no”. With the same shares on five times the labels, “too few labels” becomes “yes”.",
      ],
      own: {
        say: "Judge replies with a model on your own computer. This program sends 12 labelled replies and prints both rates. It is free, and nothing leaves your computer.",
        steps: [
          { say: "Install Python and Ollama. Ollama is a free program that runs AI models.", links: [{ title: "Python", url: "https://www.python.org/downloads/" }, { title: "Ollama", url: "https://ollama.com/download" }] },
          { say: "Open a terminal and get the model, about 3.1 GB.", code: { name: "the command", text: "ollama pull qwen3.5:2b" } },
          { say: "Save this code as `judge.py`.", code: { name: "the code", text: OWN_JUDGE, python: true } },
          { say: "Start it. On Windows, write `py` in place of `python3`.", code: { name: "the command", text: "python3 judge.py" } },
        ],
        then: `In our test, both small models got ${OWN.judges.qwen} of the ${OWN.replies} right. ${OWN.replies} replies show the steps, and measure nothing. Change the rule in the program, and see which verdicts move.`,
      },
    },
  ],
  links: [
    { title: "LLM-as-a-judge: a complete guide", from: "Evidently", url: "https://www.evidentlyai.com/llm-guide/llm-as-a-judge", type: "Article", level: "Easy", length: "15 min", why: "The steps to build a judge, from a maker of a testing tool.", part: "“How to create an LLM judge”, steps 1 to 5", ask: "What do you need before you write a judge?" },
    { title: "How do I know if I can trust my automated eval?", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/#q-how-do-i-know-if-i-can-trust-my-automated-eval", type: "Article", level: "Medium", length: "10 min", why: "How to split labels and report both rates. Here “positive” means the failure.", part: "This question and its answer", ask: "How many labels do you keep for the final check?" },
    { title: "judgy", from: "AI Evals Course", url: "https://github.com/ai-evals-course/judgy", type: "Docs", level: "Medium", length: "5 min", why: "A small library that corrects a pass rate, with a range.", part: "“How It Works”", ask: "Which two sets of verdicts does it need?" },
    { title: "Judging LLM-as-a-judge", from: "Zheng and others", url: "https://arxiv.org/abs/2306.05685", type: "Paper", level: "Hard", length: "30 min", why: "Where judges go wrong, and how to lower it.", part: "Sections 3.3 and 3.4", ask: "What does a right answer in the prompt change?" },
  ],
  sources: [
    { title: "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena", from: "Zheng and others", url: "https://arxiv.org/abs/2306.05685", year: 2023, backs: "People are slow and costly. Judges favor a place or a length, and a swap of the order helps." },
    { title: "AI evals: everything you need to know", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/", year: 2026, backs: "Split the labels, report TPR and TNR, and build one judge for each kind of failure." },
    { title: "How to Correctly Report LLM-as-a-Judge Evaluations", from: "Chungpa Lee and others", url: "https://arxiv.org/abs/2511.21140", year: 2025, backs: "A judge that makes errors biases a pass rate, and TPR and TNR can correct it." },
    { title: "Judging the Judges: A Systematic Study of Position Bias in LLM-as-a-Judge", from: "Shi and others", url: "https://arxiv.org/abs/2406.07791", year: 2025, backs: "Position bias is not chance, and it differs much between judges." },
    { title: "Judging the Judges: A Systematic Evaluation of Bias Mitigation Strategies in LLM-as-a-Judge Pipelines", from: "Sadman Kabir Soumik", url: "https://arxiv.org/abs/2604.23178", year: 2026, backs: "Some judges prefer longer answers, and some shorter ones." },
    { title: "Define success criteria and build evaluations", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/test-and-evaluate/develop-tests", year: 2026, backs: "Test that a model grader is reliable first, and then use it on more replies." },
  ],
};
