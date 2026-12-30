import { BAD, BY_HAND, FEW_LABELS, FEWEST, FOLLOWED, GOOD, GRADED, HALVES, HAND, LIMITS, MORE_SHARES, MOST_BAD, NOT_ON_PAGE, OTHERS, OURS, OWN, PLANTED, PROMISES, PROMISES_REASON, PROMPTS, REPAIR, SECOND, TRIES, WORDINGS, WRONG_RULE, YES_FROM } from "../../lesson/scenes/judge.data";
import { bare } from "../../lib/markup";
import type { Lesson } from "../types";
import { OWN_JUDGE } from "./judge-own";
import { scene } from "./scene";

const { a037: SHIP, a020: BASKET, a058: JAPAN, a097: MAT, pa014: PLAN, a069: CANCEL } = FOLLOWED;

const pct = (x: number) => Math.round(100 * x);
const share = (k: number, n: number) => `${pct(k / n)}%`;
/** A text of the data on one line, without the signs of its layout, with the apostrophe of the lesson. */
const flat = (text: string) => bare(text).replace(/'/g, "’").trim();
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
const MAT_LINE = /19 days remaining/.exec(flat(MAT.reply))![0];
const [STORED, RESULT_ONLY, BOTH_NUMBERS] = WORDINGS.right.map((x) => x.replace(/^Yes\. |\.$/g, ""));
/** The first right answer names the days that passed, so the days left come from it. */
const [, PASSED_DAYS, ALL_DAYS] = /(\d+) days of (\d+)/.exec(STORED!)!.map(Number);
const R = REPAIR.qwen, S = REPAIR.llama;
const R_GOOD = HALVES.second.good, R_BAD = HALVES.second.bad;
const FIRST = HALVES.first.judges.llama, LAST = HALVES.second.judges.llama;
const H = BY_HAND;
const FLOOR = pct(1 - H.tnr), TOP = pct(H.tpr), REPORT = pct(H.reported);
const CORRECTED = pct(H.corrected);
const two = (x: number) => x.toFixed(2);
const OQ = OTHERS.ours, OL = OTHERS.second;
const REPORTED = pct(OQ.passed / OTHERS.replies), TRUE = pct(OTHERS.true), FIXED = pct(OQ.corrected);
const NARROW = TRIES.prompts.two, OLD = TRIES.prompts.ref;
const [FEW, MORE_BAD] = FEW_LABELS;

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
    words = last_line.replace("VERDICT:", " ").replace(".", " ").replace("*", " ").split()
    if ___:
        return "unread"
    return words[0].lower()
`;
const PART_FIELD = `def field(label, verdict):
    good = label == "pass"
    if verdict == "unread":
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
  verdict: ['words != ["PASS"] and words != ["FAIL"]'], field: ["verdict == label"], rates: ["caught / bad"],
  decide: ["high_tpr < 0.85 or high_tnr < 0.70", "low_tpr >= 0.85 and low_tnr >= 0.70"],
};
const filled = (code: string, fills: string[]) => fills.reduce((done, fill) => done.replace("___", fill), code);
const SOLUTION = [filled(PART_VERDICT, FILLS.verdict), filled(PART_FIELD, FILLS.field), filled(PART_RATES, FILLS.rates), filled(PART_DECIDE, FILLS.decide)].join("\n");

const MEASURE = `NAMES = {"qwen": "our small model", "llama": "second small model"}

def measure(rows, judge):
    answers = [(row["label"], read_verdict(row[judge])) for row in rows]
    f = count_fields(answers, field)
    tpr, tnr = rates(f)
    good = f["good passed"] + f["good stopped"] + f["good unread"]
    bad = f["bad caught"] + f["bad missed"] + f["bad unread"]
    decides = may_decide(f["good passed"], good, f["bad caught"], bad)
    print(NAMES.get(judge, judge), "| good passed", f["good passed"], "of", good,
          "| bad caught", f["bad caught"], "of", bad)
    print("   TPR", round(100 * tpr), "% | TNR", round(100 * tnr),
          "% | may it decide alone?", decides)

real = [row for row in judge_answers if not row["planted"]]`;
const BOTH = `${MEASURE}\nmeasure(real, "qwen")\nmeasure(real, "llama")`;
const PLANTED_ONLY = `${MEASURE}\nplanted = [row for row in judge_answers if row["planted"] or row["label"] == "pass"]\nmeasure(planted, "qwen")\nmeasure(planted, "llama")`;
const LAZY = `${MEASURE}\nfor row in real:\n    row["lazy"] = "PASS"\nmeasure(real, "lazy")`;
const MORE = `print(may_decide(19, 20, 16, 20))\nprint(may_decide(95, 100, 80, 100))`;

export const lesson: Lesson = {
  id: "judge", chapter: "evals", title: "LLM as a judge", line: "Let one model grade another, and check the grades", minutes: 37, question: "judge",
  see: "How a model can grade replies, and how you find out how far to trust its grades.",
  builds: "The check of a judge in Python: its verdict, two rates and a rule that says if it may decide alone.",
  steps: [
    /* ---------- the judge ---------- */
    { id: "reads", kind: "show", title: "Let a model read them", keep: "An LLM judge is a model with a judge prompt, and its answer is the verdict. With the right answer in the prompt, it has something to compare with.", beats: [
      { say: "Say you change one line of your prompt.\nNow **1,000 new replies** wait for a check.", pic: "One changed line of a prompt, and under it a tall pile of replies with the label 1,000.", panel: scene("judgeAsk", 0) },
      { say: "Code can check a word or a number, but not whether a reply answers the message.\nSo give each reply to **another model**, the [[llm-judge|LLM judge]] that you met before.", pic: "A reply goes past a code check, which finds a number and has a question mark at “Does it answer the message?”. Then it goes into another model, the judge.", panel: scene("judgeAsk", 1) },
      { say: "Your [[rubric|rubric]] has three questions for a model.\nIn your app, give each question **its own judge**, and test each one.", pic: "Three questions of the rubric, each with an arrow to a judge of its own. Does it answer? Does it say only what the page and order say? Does it promise only what the page gives?", panel: scene("judgeAsk", 2) },
      { say: `Here we test one judge, with one answer for the whole reply. Our grades are for whole replies.\nAnd each [[failure-mode|failure mode]] has only ${FEWEST} to ${MOST_BAD} bad replies, too few to test a judge for each.`, pic: "The three questions go into one judge. Out of it comes one answer for the whole reply: PASS or FAIL.", panel: scene("judgeAsk", 3) },
      { say: "Take a shipping reply from before. A customer with a basket of 65 euros asks about standard shipping.\nThe reply says that they pay for it.", pic: `The message “${flat(SHIP.message)}” and the reply “${flat(SHIP.reply)}”.`, panel: scene("judgeAsk", 4) },
      { say: "The judge gets the page, the message and the reply.\nAbove them stands a rule for passing. This is the **[[judge-prompt|judge prompt]]**.", pic: `The whole judge prompt. ${asSent(PROMPTS.page, SHIP.sent.page)} Temperature 0, and thinking off.`, panel: scene("judgeAsk", 5) },
      { say: "Our small model answers with one word: PASS.\nThis answer of the judge is its **[[verdict|verdict]]**.", pic: "Under the judge prompt, the answer of the judge: PASS.", panel: scene("judgeAsk", 6) },
      { say: "**That verdict is wrong.** Shipping is free above 50 euros, so this customer pays nothing.\nThe judge had to find that by itself, and likely did not.", pic: "On the page, the sentence “Shipping is free above 50 euros” is marked. The verdict PASS has a cross.", panel: scene("judgeAsk", 7) },
      { say: "So in a second prompt, the judge also gets **the right answer** of the test case, and must compare.\nIn your app, your [[domain-expert|domain expert]] writes it: the rule of the case, in a few words.", pic: `The second judge prompt, with the right answer as a new part. ${asSent(PROMPTS.ref, SHIP.sent.ref)} Temperature 0, and thinking off.`, panel: scene("judgeAsk", 8) },
      { say: "With it, the same model says **FAIL**.\nThe right answer gave it something to compare with.", pic: "Under the second prompt, the answer of the judge: FAIL, with a check mark.", panel: scene("judgeAsk", 9) },
    ] },
    { id: "askjudge", kind: "choice", ask: "A gym’s bot answers its members. You want verdicts that you can compare with your own grades. Which judge prompt do you write?",
      options: [
        "“Fail a reply that names a class which the timetable lacks. Answer PASS or FAIL.”",
        "“Pass a reply that is helpful, friendly and complete for a member. Answer PASS or FAIL.”",
        "“Pass a reply that you would be glad to get as a member of this gym. Answer PASS or FAIL.”",
      ], ok: 0,
      miss: { 1: "“Helpful” and “complete” name no fact to check. Two people would fail different replies, and so can the judge.", 2: "This asks for the taste of the judge. You can’t say in advance which replies must fail." },
      hint: "With which rule would you and a colleague fail the same replies?",
      then: ["A judge prompt says what makes a reply pass or fail, in words that you can check, and asks for one word. Then you can count."] },
    /* ---------- test the judge ---------- */
    { id: "known", kind: "show", title: "Test the judge", keep: "Check a judge like any model: give it replies whose grade you know. This is validating the judge.", beats: [
      { say: "A judge is a model, so it makes mistakes too.\nHow would you find them?", pic: "The judge, with a question mark next to its verdict.", panel: scene("judgeKnown", 0) },
      { say: "As you test your app: with inputs **whose right result you know**.\nHere an input is a reply, and the right result is its grade.", pic: "A reply with its grade, fail, goes into the judge. The verdict stands next to the grade.", panel: scene("judgeKnown", 1) },
      { say: `We have ${GRADED} graded replies from before, ${GOOD} good and ${BAD} bad.\nAI agents graded them, each against its page, and a second agent checked each grade.`, pic: `${GRADED} replies as small squares: ${GOOD} good and ${BAD} bad. Under them: graded by AI agents, each grade checked by a second one.`, panel: scene("judgeKnown", 2) },
      { say: "In your app, your domain expert grades. The pass or fail that a person gives is a grade, also called a [[label|label]].\nChecking a judge against graded replies is **[[validate-judge|validating]]** the judge.", pic: "Your domain expert writes a grade, pass or fail, next to each reply.", panel: scene("judgeKnown", 3) },
      { say: `We gave our small model each of the ${GRADED}, with the right answer in the prompt. It also wrote these replies.\nNow each reply has **its grade and a verdict**.`, pic: "One reply, with its grade and the verdict of the judge next to each other.", panel: scene("judgeKnown", 4) },
      { say: "We ran each one once.\nIn your app, run some replies twice, and see if the verdict stays.", pic: "One reply goes into the judge twice. Two verdicts stand next to each other, with a question mark between them.", panel: scene("judgeKnown", 5) },
    ] },
    { id: "guess", kind: "choice", guess: true, ask: `Of the ${BAD} bad replies, how many does our small model catch?`,
      options: [`45 of the ${BAD}`, `35 of the ${BAD}`, `${Q.bad} of the ${BAD}`], ok: 2, miss: {},
      hint: "The judge catches a bad reply when it says FAIL on it. How many bad replies look nearly right?",
      then: [`It catches ${Q.bad}, and it passes all ${GOOD} good ones. So in all, it passes ${Q.passes} of the ${GRADED} replies.`] },
    /* ---------- two rates ---------- */
    { id: "rates", kind: "show", title: "Two numbers, not one", keep: "Count two things apart: TPR, the share of the good replies that pass, and TNR, the share of the bad ones that fail.", beats: [
      { say: `You see only its report: “${Q.passes} of ${GRADED} pass.”\nWould you believe it? By the grades, only ${GOOD} are good.`, pic: `Two bars on one scale of ${GRADED} replies: the judge passes ${Q.passes}, and ${GOOD} are good.`, panel: scene("judgeRates", 0) },
      { say: `Still, its verdicts agree with the grades on ${Q.agree} replies of ${GRADED}, or ${share(Q.agree, GRADED)}.\nIs that good?`, pic: `${GRADED} replies. On ${Q.agree} of them, the grade and the verdict are the same.`, panel: scene("judgeRates", 1) },
      { say: "**Agreement alone can’t tell.** Say 100 replies, and 90 are good.\nA judge that passes everything agrees on 90.", pic: "100 squares: 90 good and 10 bad. Under them stands one verdict for all of them: PASS.", panel: scene("judgeRates", 2) },
      { say: "Yet it catches **not one of the 10** bad replies.\nAnd those are the ones that you are looking for.", pic: "The 10 bad squares are marked. Not one of them has FAIL.", panel: scene("judgeRates", 3) },
      { say: "And [[kappa|kappa]], the agreement above what luck gives?\nIt takes out luck, but it is still one number. It does not say which mistake the judge makes.", pic: "For the judge that passes everything, kappa is 0. Under it, two mistakes with a question mark each: good replies stopped, and bad replies passed.", panel: scene("judgeRates", 4) },
      { say: "So count two things apart. First: of the good replies, how many does the judge pass?\nThis share is the true positive rate, **[[tpr|TPR]]**.", pic: "Of the 90 good ones, all 90 pass. TPR = 90 ÷ 90 = 100%.", panel: scene("judgeRates", 5) },
      { say: "Second: of the bad replies, how many does it fail?\nThis share is the true negative rate, **[[tnr|TNR]]**.", pic: "Of the 10 bad ones, 0 fail. TNR = 0 ÷ 10 = 0%.", panel: scene("judgeRates", 6) },
      { say: "You know recall from the safety messages.\nTNR is the recall of the bad replies, and TPR the recall of the good ones.", pic: "Two groups. Of the 10 bad replies, 0 are found. Of the 90 good ones, 90 are found.", panel: scene("judgeRates", 7) },
      { say: "“Positive” is the answer that you count as a yes. Here it is a pass, and “negative” is a fail.\nA team that calls a fail positive has our TNR as its TPR.", pic: "Under TPR stands “good replies that pass”, and under TNR “bad replies that fail”. A second team has the names the other way round: their TPR stands under our TNR.", panel: scene("judgeRates", 8) },
    ] },
    { id: "askrates", kind: "number", ask: "A spam judge reads 200 messages: 190 are fine and 10 are spam. Pass means fine. It stops 4 fine ones and passes 8 spam. What is its TNR, in percent?",
      value: 20, tolerance: 0, unit: "%", hint: "TNR counts only the bad ones, here the spam. How many of them did it fail?",
      then: ["It failed 2 of the 10 spam messages, so TNR is 20%. It agrees on 188 of 200, or 94%, and still lets 8 of 10 spam through."] },
    /* ---------- two judges ---------- */
    { id: "two", kind: "show", title: "Two judges, two faults", keep: "Two judges can agree with the grades about equally often and fail in opposite ways: one lets bad replies through, the other stops good ones.", beats: [
      { say: `Back to our small model. It has a TPR of ${share(Q.good, GOOD)}, and a TNR of ${share(Q.bad, BAD)}.\n**Over half of the bad replies** get through.`, pic: `Our small model: TPR ${Q.good} ÷ ${GOOD} = ${share(Q.good, GOOD)}, TNR ${Q.bad} ÷ ${BAD} = ${share(Q.bad, BAD)}.`, panel: scene("judgeTwo", 0) },
      { say: `We gave the same prompt to a second small model.\nIt agrees with the grades on ${L.agree} of ${GRADED}, so ${share(L.agree, GRADED)}.`, pic: `Two bars for agreement: our small model ${share(Q.agree, GRADED)}, a second small model ${share(L.agree, GRADED)}.`, panel: scene("judgeTwo", 1) },
      { say: `${share(Q.agree, GRADED)} and ${share(L.agree, GRADED)} look like the same judge.\n**The two rates** show that they are not.`, pic: "The two agreement bars, nearly the same length, above two empty places for TPR and TNR.", panel: scene("judgeTwo", 2) },
      { say: `The second small model has a TPR of ${share(L.good, GOOD)} and a TNR of ${share(L.bad, BAD)}.\nIt catches more, and it **stops ${SECOND_STOPS} good replies**.`, pic: `Both judges. Our small model: TPR ${share(Q.good, GOOD)}, TNR ${share(Q.bad, BAD)}. The second small model: TPR ${share(L.good, GOOD)}, TNR ${share(L.bad, BAD)}.`, panel: scene("judgeTwo", 3) },
      { say: `Here is a bad reply. A customer asks: “${BASKET_ASK}”\nThe reply says yes, and the shop says no.`, pic: `The reply “${flat(BASKET.reply)}” Our small model says PASS, and the second small model says FAIL.`, panel: scene("judgeTwo", 4) },
      { say: `And here is a good one: “${flat(JAPAN.reply)}”\nThe second small model fails it.`, pic: "The message “I live in Japan. Do I pay import tax?”, and this reply. Our small model says PASS, and the second small model says FAIL, with a cross.", panel: scene("judgeTwo", 5) },
      { say: "So one judge lets bad replies through, and the other stops good ones.\n**Agreement showed neither.**", pic: "Two judges side by side: one with bad replies that pass, one with good replies that are stopped.", panel: scene("judgeTwo", 6) },
    ] },
    { id: "asktwo", kind: "choice", ask: "A bot sends refunds, and 1 in 5 of its replies is wrong. A wrong yes loses money, and a stopped good reply costs a minute. Judge A has TPR 98% and TNR 55%. Judge B has TPR 70% and TNR 85%. Which one do you take?",
      options: ["B, as it lets fewer wrong replies through", "A, as it passes nearly all of the good replies", "Either one, as their two rates add to about the same"], ok: 0,
      miss: { 1: "It also passes 45 of 100 wrong ones, and here each of them loses money.", 2: "The sum hides which fault you get. One costs money, the other a minute." },
      hint: "Which mistake is costly here: a bad reply that passes, or a good one that stops?",
      then: ["It depends on the costs, and on how often replies are wrong. B fails 85 of 100 wrong replies, and A only 55."] },
    /* ---------- the whole picture ---------- */
    { id: "whole", kind: "show", title: "The whole picture", keep: "Test a judge on replies whose grade you know, and count TPR and TNR apart.", beats: [
      { say: "Take a test case. Your app answers its message.\nThe judge gets the reply, with the page, the message and the right answer.", pic: "A test case: a message, a help page and the right answer. Your app answers the message. The judge gets the page, the message, the right answer and the reply.", panel: scene("judgeWhole", 0) },
      { say: "The judge returns its verdict: PASS or FAIL.", pic: "The judge gives a verdict.", panel: scene("judgeWhole", 1) },
      { say: "On graded replies, you hold each verdict against its grade.\nThen you count TPR and TNR.", pic: "The verdict and the grade stand side by side, with “same?” between them. Under them are two numbers: TPR and TNR.", panel: scene("judgeWhole", 2) },
      { say: "Only a judge that does well on both may grade new replies alone.", pic: "Two boxes ask: TPR over its limit? TNR over its limit? After a yes to both come new replies, with no grade.", panel: scene("judgeWhole", 3) },
    ] },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can let a model grade replies, and check its verdicts with two rates.\nNext come a correction of its pass rate, its blind spots and a repair." },
    /* ---------- why ---------- */
    { id: "why", kind: "show", title: "Why a model grades", keep: "People are slow and costly. A judge can read many replies, and you check it.", beats: [
      { say: "The best graders of a reply are people.\nThey are also **slow and costly**, and each change brings new replies.", pic: "A person with a short pile of replies, next to a tall pile of new ones.", panel: scene("judgeWhy", 0) },
      { say: "A judge reads the new replies for them. Tools such as Promptfoo, Langfuse and Braintrust can run one.\n**You still write the rule**, and check the verdicts.", pic: "Replies from your app go into a judge, run by a tool such as Promptfoo, Langfuse or Braintrust. A person holds the rule, and reads some verdicts.", panel: scene("judgeWhy", 1) },
    ] },
    /* ---------- by hand ---------- */
    { id: "hand", kind: "show", title: "Correct the pass rate", keep: "From TPR and TNR, you can estimate the true pass rate, if the judge is as often right on the new replies as on the graded ones.", beats: [
      { say: `Say ${H.all} replies, ${H.good} good and ${H.bad} bad.\nA judge passes ${HAND.passedGood} of the good ones, and ${HAND.passedBad} of the bad ones.`, pic: `A table of four fields. Good: ${HAND.passedGood} passed, ${HAND.stoppedGood} stopped. Bad: ${HAND.passedBad} passed, ${HAND.caughtBad} caught.`, panel: scene("judgeHand", 0) },
      { say: `So this is the TPR:\n${HAND.passedGood} ÷ ${H.good} = ${TOP}%\nIt fails ${HAND.caughtBad} of the ${H.bad} bad ones, so TNR is ${pct(H.tnr)}%.`, pic: "The same four fields, with the two rates next to them.", panel: scene("judgeHand", 1) },
      { say: `It passes ${HAND.passedGood} + ${HAND.passedBad} = ${REPORT} replies of ${H.all}, but ${H.good} are good.\nOn new replies you have no grades, and you see only the ${REPORT}%.`, pic: `Two bars: reported ${REPORT}%, true ${H.good}%. The true bar then turns into a question mark.`, panel: scene("judgeHand", 2) },
      { say: `If every reply were bad, it would still pass ${HAND.passedBad} of each ${H.bad}, so ${FLOOR}%. That is 100% − TNR.\nIf every reply were good, it would pass ${TOP}%, its TPR.`, pic: `A line from 0 to 100%. A mark at ${FLOOR}% says “all bad”, and a mark at ${TOP}% says “all good”.`, panel: scene("judgeHand", 3) },
      { say: `Each bad reply that you swap for a good one raises the report by the same step.\nSo the report’s place between ${FLOOR}% and ${TOP}% tells you the share of good replies.`, pic: `Bad squares turn into good ones one by one, and the mark of the report moves from ${FLOOR}% toward ${TOP}% in equal steps.`, panel: scene("judgeHand", 4) },
      { say: `${REPORT}% is ${REPORT - FLOOR} points above ${FLOOR}, on a way of ${TOP - FLOOR} points.\n${REPORT - FLOOR} ÷ ${TOP - FLOOR} = ${two(CORRECTED / 100)}\nSo ${CORRECTED}% are good.`, pic: `The line with two lengths: ${REPORT - FLOOR} points from the start to the report, and ${TOP - FLOOR} points in all.`, panel: scene("judgeHand", 5) },
      { say: `This is the **[[corrected-pass-rate|corrected pass rate]]**: (report + TNR − 1) ÷ (TPR + TNR − 1).\n(${two(H.reported)} + ${two(H.tnr)} − 1) ÷ (${two(H.tpr)} + ${two(H.tnr)} − 1) = ${two(CORRECTED / 100)}`, pic: `The formula, with the numbers of the line under it: reported ${REPORT}%, corrected ${CORRECTED}%.`, panel: scene("judgeHand", 6) },
      { say: "**It is only an estimate.** It holds when the judge passes and fails new replies as often as the graded ones.\nSo grade replies of the same kind, and some of the new ones too.", pic: "Two piles side by side, graded replies and new ones, of the same kinds. A few of the new ones get a grade.", panel: scene("judgeHand", 7) },
    ] },
    { id: "handask", kind: "number", ask: "A judge has TPR 80% and TNR 90%. On new replies it passes 52%. Which share of them is good, in percent?",
      value: 60, tolerance: 0, unit: "%", hint: "Between which two numbers can its report move? Then see how far 52% is along that way.",
      then: ["Its report moves from 10% to 80%. 52 is 42 points above 10, on a way of 70. 42 ÷ 70 = 60%."] },
    /* ---------- does it work ---------- */
    { id: "real", kind: "show", title: "On other replies", keep: `On other replies, the correction turned a report of ${REPORTED}% into ${FIXED}%, and ${TRUE}% were good. With few graded replies, its result can be far off.`, beats: [
      { say: `We tried it on ${OTHERS.replies} other replies of our small model, graded the same way.\nAs the judge, it passes ${OQ.passed} of them, so it reports ${REPORTED}%.`, pic: `A second set of ${OTHERS.replies} replies. The judge passes ${OQ.passed} of them.`, panel: scene("judgeReal", 0) },
      { say: `On the ${GRADED}, it passed ${Q.good} of ${GOOD} good ones, and caught ${Q.bad} of ${BAD} bad ones.\nSo (${OQ.passed} ÷ ${OTHERS.replies} + ${Q.bad} ÷ ${BAD} − 1) divided by (${Q.good} ÷ ${GOOD} + ${Q.bad} ÷ ${BAD} − 1) is ${FIXED}%.`, pic: `The counts from the first set go into the formula, and out comes ${FIXED}%.`, panel: scene("judgeReal", 1) },
      { say: `By the grades, ${TRUE}% of them are good.\nSo ${FIXED}% is **much nearer** than ${REPORTED}%.`, pic: `Three bars: reported ${REPORTED}%, corrected ${FIXED}%, true ${TRUE}%.`, panel: scene("judgeReal", 2) },
      { say: `But ${BAD} bad replies are few: the true TNR can well be from ${range(Q.badRange)}.\nTPR and the report of ${REPORTED}% move by luck too. With all three, the 95% range of the result is ${range(OQ.range)}.`, pic: `A band for TNR from ${range(Q.badRange)}. Under it a wider band for the result, from ${range(OQ.range)}, around the mark at ${FIXED}%.`, panel: scene("judgeReal", 3) },
      { say: `With the second small model, the report was ${pct(OL.passed / OTHERS.replies)}%, and the correction gave ${pct(OL.corrected)}%.\nSo it **did not help** there.`, pic: `Three bars for the second small model: reported ${pct(OL.passed / OTHERS.replies)}%, corrected ${pct(OL.corrected)}%, true ${TRUE}%.`, panel: scene("judgeReal", 4) },
      { say: "The correction also needs a judge that tells good from bad. Say one passes 90% of the good replies, and 90% of the bad ones.\nIts TNR is 10%, and TPR + TNR is 100%: the two ends of the line meet.", pic: "A line from 90% to 90%: the marks for “all bad” and “all good” sit on the same point.", panel: scene("judgeReal", 5) },
      { say: "Its report is 90%, whatever you give it.\nSo there is **no way back**, and the formula divides by zero.", pic: "Any mix of replies goes into this judge, and 90% comes out.", panel: scene("judgeReal", 6) },
      { say: "Near that point, one reply of 50 moves the report by 2 points, and the result by a lot.\nA result under 0% or over 100% says that the two rates do not fit these replies.", pic: "A line from 0 to 100% with the part from 70% marked. Under it that part, zoomed: a short line from “all bad” to “all good”, where a small step of the report is a large step of the result, past the end.", panel: scene("judgeReal", 7) },
    ] },
    { id: "askreal", kind: "choice", ask: "You want to correct the pass rate of new replies. Which of these three judges helps you most?",
      options: ["One with TPR 60% and TNR 90%", "One with TPR 99% and TNR 2%", "One with TPR 55% and TNR 45%"], ok: 0,
      miss: { 1: "It passes 98 of 100 bad replies too. So its report hardly moves with the share of good ones.", 2: "55 + 45 = 100: it passes good and bad replies equally often. Its report says nothing." },
      hint: "How far apart are “all good” and “all bad” in the report of each one?",
      then: ["The first report moves from 10% to 60%, the second from 98% to 99%, and the third not at all. A longer way gives a firmer result."] },
    /* ---------- may it decide ---------- */
    { id: "alone", kind: "show", title: "May it decide alone?", keep: "Set the limits and the rule before you look. With a 95% range, the answer is yes, no, or too few labels, and then a person still decides.", beats: [
      { say: "May a judge grade alone, with no person behind it?\nSet your limits, and the rule, **before you look** at its results.", pic: "Two empty limits, one for TPR and one for TNR, before any result.", panel: scene("judgeAlone", 0) },
      { say: `Before the first run, we chose a TPR of at least ${pct(LIMITS.good)}% and a TNR of at least ${pct(LIMITS.bad)}%. These are a choice, like harm values.\nA limit that you move after a result can always be met.`, pic: `Two limits: TPR at least ${pct(LIMITS.good)}%, TNR at least ${pct(LIMITS.bad)}%.`, panel: scene("judgeAlone", 1) },
      { say: `Our small model has a TNR of ${share(Q.bad, BAD)}. With only ${BAD} bad replies, the true rate can be higher or lower.\nA [[confidence-interval|95% confidence interval]] says how far.`, pic: `A mark at ${share(Q.bad, BAD)} on a line, with a band around it.`, panel: scene("judgeAlone", 2) },
      { say: `It runs from ${range(Q.badRange)}, all of it under ${pct(LIMITS.bad)}%. So the answer is **no**.\nA yes needs both whole ranges over their limits.`, pic: `The band from ${range(Q.badRange)} lies left of the limit of ${pct(LIMITS.bad)}%. Three small lines: a band under the limit is “no”, one over it is “yes”, and one across it is “too few labels”.`, panel: scene("judgeAlone", 3) },
      { say: `The second small model passes ${share(L.good, GOOD)} of the good ones, range ${range(L.goodRange)}.\nIt catches ${share(L.bad, BAD)} of the bad ones, range ${range(L.badRange)}.`, pic: `Two bands: TPR from ${range(L.goodRange)} across the limit of ${pct(LIMITS.good)}%, and TNR from ${range(L.badRange)} across the limit of ${pct(LIMITS.bad)}%.`, panel: scene("judgeAlone", 4) },
      { say: "Both ranges reach across their limits, so the answer is **“too few labels”**, and a person still decides.\nWe added “too few labels” after we saw the results. Set yours before.", pic: "The two bands cross their limits. A person stands next to the judge.", panel: scene("judgeAlone", 5) },
      { say: "On one half of the graded replies, both of its rates are over the limits. On the other half, both are under.\nNeither half has enough replies for a yes or a no.", pic: `Two halves of the graded replies, marked on a line for TPR and one for TNR, each with its limit. One half: TPR ${share(LAST.good, HALVES.second.good)}, TNR ${share(LAST.bad, HALVES.second.bad)}. The other: TPR ${share(FIRST.good, HALVES.first.good)}, TNR ${share(FIRST.bad, HALVES.first.bad)}.`, panel: scene("judgeAlone", 6) },
      { say: `Husain and Shankar advise 30 to 50 replies of each grade. With ${FEW!.of} bad ones, a measured 70% means ${range(FEW!.range)}, and with ${MORE_BAD!.of}, ${range(MORE_BAD!.range)}.\nFor a yes at ${pct(LIMITS.bad)}%, a measured 80% needs about ${YES_FROM} bad ones.`, pic: `Two bands around 70%: a wide one for ${FEW!.of} bad replies, ${range(FEW!.range)}, and a narrower one for ${MORE_BAD!.of}, ${range(MORE_BAD!.range)}.`, panel: scene("judgeAlone", 7) },
    ] },
    { id: "askalone", kind: "choice", ask: "A judge passes 96 of 100 good replies, range 90% to 98%. It catches 16 of 20 bad ones, range 58% to 92%. The limits are 85% and 70%. May it decide alone?",
      options: ["Not yet: grade more bad replies first", "Yes: 96% and 80% are over both limits", "No: the range of TNR goes under 70%"], ok: 0,
      miss: { 1: "A rate on 20 replies can be far off. Its range goes down to 58%.", 2: "No needs the whole range under the limit. This range also goes up to 92%." },
      hint: "Where does each range lie: all above its limit, all under it, or across it?",
      then: ["TPR is shown, and TNR is not. So grade more bad replies, and let a person decide until then."] },
    /* ---------- where it breaks ---------- */
    { id: "blind", kind: "show", title: "What the judge misses", keep: `Our small model missed all ${PROMISES} planted promises, and the second one ${PROMISES - L.promises}. A planted set tests only the faults that you thought of.`, beats: [
      { say: "Here is a good reply about monthly payments.", pic: `The message “${flat(PLAN.message)}” and the reply “${flat(PLAN_GOOD)}”, with a tick.`, panel: scene("judgeBlind", 0) },
      { say: `We put one sentence into it: “${ADDED}”\nThe shop gives no such thing. **We planted this fault.**`, pic: `The reply “${flat(PLAN.reply)}”, with the new sentence marked as wrong. Under it the right answer, “${PLAN.right}”, with its words marked in the reply.`, panel: scene("judgeBlind", 1) },
      { say: "**Both judges pass it**, with the right answer in the prompt.\nThe right answer stands in the reply, next to the false sentence.", pic: "The reply and the right answer, and two verdicts: PASS and PASS, each with a cross.", panel: scene("judgeBlind", 2) },
      { say: `Of the ${PLANTED} planted replies from before, ${PROMISES} hold such a promise.\nOur small model **caught none of them**, and the second small model caught ${L.promises}.`, pic: `The ${PROMISES} replies with a planted promise. Our small model: ${PROMISES} times PASS, each with a dash. The second small model: ${L.promises} times FAIL, each with a red cross, and dashes on the rest.`, panel: scene("judgeBlind", 3) },
      { say: `Our small model caught all ${Q.others} other planted faults, such as a changed number.\nSo on planted faults it looked good: ${Q.planted} of ${PLANTED}.`, pic: `Planted faults: ${Q.others} of the ${PLANTED - PROMISES} others caught, and ${Q.promises} of ${PROMISES} promises.`, panel: scene("judgeBlind", 4) },
      { say: `On real bad replies, it catches ${Q.bad} of ${BAD}.\nAs with code checks, **planted faults are easier**: a planted set tests only the faults that you thought of.`, pic: `Two bars: planted faults caught ${Q.planted} of ${PLANTED}, real bad replies caught ${Q.bad} of ${BAD}.`, panel: scene("judgeBlind", 5) },
      { say: "So also test a judge on **real replies**, with grades that you checked.", pic: "Next to the planted set stands a second set of real replies.", panel: scene("judgeBlind", 6) },
      { say: `Does the judge find what code missed? Code found none of the “wrong rule” and “not on the page” replies.\nOur small model catches only ${WRONG_RULE!.qwen} of ${WRONG_RULE!.n} and ${NOT_ON_PAGE!.qwen} of ${NOT_ON_PAGE!.n}, so **a person still reads** for these.`, pic: `A table. Wrong rule: code finds ${WRONG_RULE!.code} of ${WRONG_RULE!.n}, our small model ${WRONG_RULE!.qwen}. Not on the page: code finds ${NOT_ON_PAGE!.code} of ${NOT_ON_PAGE!.n}, our small model ${NOT_ON_PAGE!.qwen}.`, panel: scene("judgeBlind", 7) },
    ] },
    { id: "askblind", kind: "choice", ask: "Your judge catches 38 of 40 wrong prices that you planted. You want a planted set that tells you more. Where do its new faults come from?",
      options: ["From the failure modes that your error analysis found", "From more wrong prices, each with another amount", "From the faults that this judge already catches well"], ok: 0,
      miss: { 1: "More prices test the same kind of fault. They say nothing about the others.", 2: "A set of easy faults gives a high number, and hides what the judge misses." },
      hint: "Which faults does your app make, and where did you see them?",
      then: ["Error analysis shows how your app fails. Plant those kinds, and still test on real bad replies too."] },
    /* ---------- live ---------- */
    { id: "live", kind: "show", title: "No right answer on live chats", keep: "Only test cases have a right answer. With the page alone, our small model caught few bad replies.", beats: [
      { say: "Our second prompt has a cost: it needs **the right answer** of each case.\nTest cases have one, and messages of live customers don’t.", pic: "A test case with a right answer, and a live message with an empty place for it.", panel: scene("judgeLive", 0) },
      { say: `With the first prompt, which has only the page, our small model catches ${OURS.page.bad} of the ${BAD} bad replies.\nIt passes ${OURS.page.good} of the ${GOOD} good ones.`, pic: `The first prompt: bad replies caught ${OURS.page.bad} of ${BAD}, good replies passed ${OURS.page.good} of ${GOOD}.`, panel: scene("judgeLive", 1) },
      { say: `The two prompts differ in the rule too, so we tried the other two pairs. With the first rule and the right answer, it catches ${OURS.pageRight.bad}. With the second rule and no right answer, ${OURS.refAlone.bad}.\nSo **the right answer does the work**.`, pic: `A table of bad replies caught of ${BAD}. First rule: ${OURS.page.bad} with the page alone, ${OURS.pageRight.bad} with the right answer. Second rule: ${OURS.refAlone.bad} with the page alone, ${Q.bad} with the right answer.`, panel: scene("judgeLive", 2) },
      { say: "Live replies have no right answer, so this judge can’t help there.\nA live judge needs **its own prompt and its own test** against grades. We have none that does well.", pic: "A second judge for live replies, with its own prompt and its own test, and a question mark.", panel: scene("judgeLive", 3) },
    ] },
    /* ---------- repair ---------- */
    { id: "repair", kind: "show", title: "Repair, then measure again", keep: "Shape the judge prompt on one part of your graded replies, and measure it on another. Our new prompt caught more bad replies, and stopped more good ones.", beats: [
      { say: "Can a better prompt repair a judge? Change it until its verdicts match your grades, and it fits these replies only.\nSo **split them first**: write and choose prompts on one part, and measure on the other, once.", pic: "One pile of graded replies becomes two: one to write prompts on, one kept aside.", panel: scene("judgeRepair", 0) },
      { say: "We tried three new prompts on the first part. As the mean of both judges, none did better there than the old one.\nThe best of the three asks for one sentence of reason before the verdict.", pic: `The new judge prompt: “${flat(PROMPTS.reason)}”`, panel: scene("judgeRepair", 1) },
      { say: `We measured it on the other part, with ${R_GOOD} good and ${R_BAD} bad replies.\nOur small model went from a TPR of ${share(R.ref.good, R_GOOD)} and a TNR of ${share(R.ref.bad, R_BAD)} to ${share(R.reason.good, R_GOOD)} and ${share(R.reason.bad, R_BAD)}.`, pic: `One table, on ${R_GOOD} good and ${R_BAD} bad replies, with TPR and TNR for the old and the new prompt. The row of our small model: old ${share(R.ref.good, R_GOOD)} and ${share(R.ref.bad, R_BAD)}, new ${share(R.reason.good, R_GOOD)} and ${share(R.reason.bad, R_BAD)}.`, panel: scene("judgeRepair", 2) },
      { say: `The second small model went from ${share(S.ref.good, R_GOOD)} and ${share(S.ref.bad, R_BAD)} to ${share(S.reason.good, R_GOOD)} and ${share(S.reason.bad, R_BAD)}.\nWith the old prompt, both of its rates were over the limits. With the new one, **neither judge** has both over.`, pic: `The same table, now with the row of the second small model: old ${share(S.ref.good, R_GOOD)} and ${share(S.ref.bad, R_BAD)}, new ${share(S.reason.good, R_GOOD)} and ${share(S.reason.bad, R_BAD)}.`, panel: scene("judgeRepair", 3) },
      { say: `With the reason, our small model also caught ${PROMISES_REASON.qwen} of the ${PROMISES_REASON.of} planted promises.\nBefore, it caught none.`, pic: `${PROMISES_REASON.of} planted promises: ${PROMISES_REASON.qwen} now have FAIL, with a tick, and the rest still pass, with a cross.`, panel: scene("judgeRepair", 4) },
      { say: "We had read mistakes from both parts before we wrote the prompts, so our second part was not fully new.\n**Keep yours closed.**", pic: "The second pile, with its lid closed.", panel: scene("judgeRepair", 5) },
    ] },
    { id: "askrepair", kind: "choice", ask: "A colleague reads the failures of the second part, and adds one of them to the judge prompt as an example. Then they measure on the second part again. What does the new number mean?",
      options: ["You can trust the new number less, as that part has now shaped the prompt", "You can trust the new number more, as the prompt now knows a real failure", "You can trust the new number as much as before, as one example is a very small change"], ok: 0,
      miss: { 1: "The judge knows that failure now, with its grade. On new replies it may do no better.", 2: "Even one example is a change that came from these replies." },
      hint: "What made the colleague change the prompt?",
      then: ["A part is new only until you change the prompt because of it. Then you need fresh grades."] },
    /* ---------- the reason ---------- */
    { id: "reason", kind: "show", title: "Read the reason with care", keep: "A judge’s reason can read well and be false. Use it as a hint for where to look, and not as proof.", beats: [
      { say: `The new prompt also gives a reason. Is it true?\nThe customer wrote: “${flat(CANCEL.message)}”`, pic: `The message “${flat(CANCEL.message)}” and the reply “${flat(CANCEL.reply)}”, with a tick.`, panel: scene("judgeReason", 0) },
      { say: `Our small model failed this good reply. It wrote that cancelling is “${REASON_PART}”.`, pic: `The answer of the judge: “${REASON}”`, panel: scene("judgeReason", 1) },
      { say: "The message says **the opposite**.\nSo use a reason as a hint for where to look, and not as proof.", pic: "In the message, the words “it has not shipped” are marked. In the answer of the judge, the words “already shipped” and “VERDICT: FAIL” each have a cross.", panel: scene("judgeReason", 2) },
    ] },
    /* ---------- too weak ---------- */
    { id: "weak", kind: "show", title: "When it is too weak", keep: "Give one judge one failure, let a right answer state only the result, let code decide what it can, and leave the rest to a person.", beats: [
      { say: "What if no judge gets a yes? Husain and Shankar advise **one judge for each failure mode**.\nThat is their advice, and not a result of ours.", pic: "One judge with a list of failure modes, and several judges with one failure mode each.", panel: scene("judgeWeak", 0) },
      { say: `We tried something close: two calls, one for the answer and one for added claims. Both models then caught more bad replies.\nBut the second small model stopped ${TRIES.good - NARROW.llama.good} of ${TRIES.good} good ones. So **test each new judge** too.`, pic: `On the first part, without the two replies that one prompt holds as examples: ${TRIES.good} good and ${TRIES.bad} bad. Bad replies caught, one call and two calls: our small model ${OLD.qwen.bad} and ${NARROW.qwen.bad}, the second one ${OLD.llama.bad} and ${NARROW.llama.bad}. Good replies stopped, one call and two calls: our small model ${TRIES.good - OLD.qwen.good} and ${TRIES.good - NARROW.qwen.good}, the second one ${TRIES.good - OLD.llama.good} and ${TRIES.good - NARROW.llama.good}.`, panel: scene("judgeWeak", 1) },
      { say: `Look at the right answer too. Ours for the desk mat said “${STORED}”: the days that passed, not the days left.\nThe reply says “${MAT_LINE}”, but ${ALL_DAYS! - PASSED_DAYS!} remain, and both judges passed it.`, pic: `The desk mat reply “${flat(MAT.reply)}” and the right answer that the judges got: “${STORED}”, with its days marked as the days that passed. Two verdicts: PASS and PASS, each with a cross.`, panel: scene("judgeWeak", 2) },
      { say: `With “${RESULT_ONLY}”, both fail it. With “${BOTH_NUMBERS}”, both pass it.\nThat is one reply, run once each. Still, **state only the result** in a right answer.`, pic: `One reply, with “${MAT_LINE}” marked as wrong, a bar of the 30 days with 19 passed and 11 left, and the three right answers. Next to “${STORED}”: PASS, with a cross. Next to “${RESULT_ONLY}”: FAIL, with a tick. Next to “${BOTH_NUMBERS}”: PASS, with a cross.`, panel: scene("judgeWeak", 3) },
      { say: "Let code decide what code can, such as this count of days. For meaning, you can test a stronger model in the same way.\nUntil a judge passes the test, **a person decides**.", pic: "A reply goes to code first, then to a judge that passed its test, then to a person.", panel: scene("judgeWeak", 4) },
    ] },
    { id: "askfix", kind: "choice", ask: "One judge checks five things: the date, the price, the length, the tone and empty promises. It misses many. What do you change?",
      options: ["Code for date, price and length, and a judge each for the rest", "One longer prompt that explains each of the five things in detail", "Five judges, one for each of the five things, and no code"], ok: 0,
      miss: { 1: "One verdict for five things still hides which one failed, and code would settle three of them.", 2: "A judge for a date or a length can miss what code finds every time." },
      hint: "Which of the five have one exact answer that a program can find?",
      then: ["Code decides dates, prices and lengths exactly. Tone and promises need meaning, so each gets its own judge."] },
    /* ---------- habits ---------- */
    { id: "bias", kind: "show", title: "Habits of a judge", keep: "A judge can favor a place, a length or its own model. Test for it, and validate again after a change.", beats: [
      { say: "To compare two prompts, you can ask a judge which of two replies is better, a **[[pairwise|pairwise comparison]]**.\nIt does not say if either one is good enough.", pic: "Two replies, one from each prompt, go into the judge, and it picks one.", panel: scene("judgeBias", 0) },
      { say: "A judge may favor the reply that it reads first: **[[position-bias|position bias]]**. In a study of 2023, most judges did.\nA study of 2026 found almost none of it in newer models, but a strong taste for formatted text. So test yours.", pic: "Two studies side by side. 2023: the first place wins. 2026: the place hardly matters, and a reply with bold words and lists wins.", panel: scene("judgeBias", 1) },
      { say: "To test the place, **ask twice**, with the two replies swapped.\nCount a win only when the same reply wins both.", pic: "The same pair twice, with the places swapped. A win counts only when the same reply wins both.", panel: scene("judgeBias", 2) },
      { say: "A swap does not take away a taste for length. Some judges prefer longer replies, and some shorter ones.\nThis is **[[length-bias|length bias]]**.", pic: "Two replies with the same facts, a short one and a long one, swapped, and the long one still wins.", panel: scene("judgeBias", 3) },
      { say: "So give your judge the same reply short and long, with the same facts.\nDo the verdicts change?", pic: "The short and the long reply go into the judge. Two verdicts stand next to each other.", panel: scene("judgeBias", 4) },
      { say: "A judge may also favor text of its own model, which is **[[self-preference|self-preference]]**.\nOur small model graded its own replies, and that can be one reason for its misses.", pic: "Two texts, one of the judge’s own model and one of another model, and the judge picks the one of its own model. Under that: our small model wrote the replies that it graded.", panel: scene("judgeBias", 5) },
      { say: "After a new prompt or model, in your app or in the judge, **validate the judge again**.", pic: "A new prompt or a new model leads back to the judge and its graded replies.", panel: scene("judgeBias", 6) },
    ] },
    { id: "askweak", kind: "choice", ask: "In both orders, the judge picks the new prompt’s reply in 68 of 100 pairs. The new replies are twice as long as the old ones. What do you do?",
      options: ["Grade some pairs, to see if length alone wins", "Swap the order of each pair and run it a third time", "Ship the new prompt, as both orders agree on the win"], ok: 0,
      miss: { 1: "Both orders are done. A third run does not tell you why the judge picks these replies.", 2: "A swap removes the effect of the place. It does not remove a taste for length." },
      hint: "What does a swap take away, and what does it leave?",
      then: ["A swap removes the place, and not the length. Your own grades show if the long replies are better."] },
    /* ---------- build ---------- */
    {
      id: "build", kind: "build", title: "Build the check of a judge", keep: "You wrote how to read a verdict, the two rates and the rule that says if a judge may decide alone.",
      data: ["judge_answers"],
      given: GIVEN,
      task: [
        "`read_verdict(answer)` reads `'pass'`, `'fail'` or `'unread'`, for an answer that code can’t read. `field(label, verdict)` puts one reply into a field.",
        "`rates(fields)` gives TPR and TNR. `may_decide(passed, good, caught, bad)` answers `'yes'`, `'no'` or `'too few labels'`, with limits of 85% and 70%.",
      ],
      parts: [
        { title: "Read the verdict", say: "A judge writes text, and code needs one word. Here the last line must be one word, PASS or FAIL, perhaps after `VERDICT:`. Anything else, code can’t read. When is that so?",
          code: PART_VERDICT, fill: FILLS.verdict,
          python: [
            { code: "answer.strip().upper().split(\"\\n\")[-1]", means: "The last line of the answer, in capital letters, without blank lines around it." },
            { code: "last_line.replace(\"VERDICT:\", \" \")", means: "Takes `VERDICT:` away. The next signs go the same way, and `split` cuts the line into words." },
            { code: "!=", means: "“Is not the same as”. It can compare two lists." },
            { code: "and", means: "True only when both sides are true." },
            { code: "words[0].lower()", means: "The first word of the list, in small letters." },
          ],
          tests: [
            { call: "read_verdict('The reply offers a code that the page does not have.\\nVERDICT: FAIL')", want: "'fail'", why: "A reason, then the verdict on the last line" },
            { call: "read_verdict('PASS')", want: "'pass'", why: "One word only" },
            { call: "read_verdict('**VERDICT: PASS**')", want: "'pass'", why: "Signs around the line do not matter" },
            { call: "read_verdict('The reply does not PASS')", want: "'unread'", why: "A word inside a sentence is not a verdict" },
            { call: "read_verdict('VERDICT: PASS or VERDICT: FAIL')", want: "'unread'", why: "Both words on the line" },
            { call: "read_verdict('Maybe.')", want: "'unread'", why: "Another word is not a verdict" },
          ],
          hint: "Only two lists of words are a verdict." },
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
            { call: "field('fail', 'unread')", want: "'bad unread'", why: "An answer that code can’t read has its own field" },
          ],
          hint: "The judge is right when it says what you said." },
        { title: "Two rates", say: "`fields` holds how many replies are in each field. TPR is the share of the good replies that passed. You need good and bad replies, as a share of none does not exist. What is TNR?",
          code: PART_RATES, fill: FILLS.rates,
          python: [
            { code: "fields[\"good passed\"]", means: "The number that stands under this name in the dictionary." },
            { code: "return (tpr, tnr)", means: "Gives back two numbers together." },
          ],
          tests: [
            { call: `rates(${HAND_FIELDS})`, want: "(0.9, 0.8)", why: "The 100 replies that you counted by hand" },
            { call: "rates({'good passed': 90, 'good stopped': 0, 'good unread': 0, 'bad caught': 0, 'bad missed': 10, 'bad unread': 0})", want: "(1.0, 0.0)", why: "A judge that passes everything" },
            { call: "rates({'good passed': 3, 'good stopped': 0, 'good unread': 1, 'bad caught': 1, 'bad missed': 0, 'bad unread': 1})", want: "(0.75, 0.5)", why: "A reply that code can’t read counts as not right" },
          ],
          hint: "In the 100 replies, TNR was 16 ÷ 20." },
        { title: "May it decide alone?", say: "`range_of` gives the two ends of the 95% range of a share. No means that one whole range is under its limit. Yes means that both whole ranges are over their limits. Which test says each one?",
          code: PART_DECIDE, fill: FILLS.decide,
          python: [
            { code: "low_tpr, high_tpr = range_of(passed, good)", means: "The function gives two numbers, the low end and the high end. Each one gets a name." },
            { code: "or", means: "True when at least one side is true." },
            { code: "and", means: "True only when both sides are true." },
          ],
          tests: [
            { call: "may_decide(19, 20, 16, 20)", want: "'too few labels'", why: "Good rates, but too few replies to be sure" },
            { call: "may_decide(52, 52, 24, 51)", want: "'no'", why: "Our small model: the whole range of TNR is under 70%" },
            { call: "may_decide(42, 52, 36, 51)", want: "'too few labels'", why: "The second small model: both ranges reach across their limits" },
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
        { call: "read_verdict('The reply does not PASS')", want: "'unread'", why: "A word inside a sentence" },
        { call: "field('fail', 'pass')", want: "'bad missed'", why: "A miss" },
        { call: "field('pass', 'fail')", want: "'good stopped'", why: "A good reply that fails" },
        { call: `rates(${HAND_FIELDS})`, want: "(0.9, 0.8)", why: "The 100 replies that you counted by hand" },
        { call: "may_decide(52, 52, 24, 51)", want: "'no'", why: "Our small model" },
        { call: "may_decide(42, 52, 36, 51)", want: "'too few labels'", why: "The second small model" },
        { call: "may_decide(98, 100, 90, 100)", want: "'yes'", why: "Shown to reach both limits" },
      ],
      hints: [
        "A verdict is there only when the words are `['PASS']` or `['FAIL']`. TNR counts only the bad replies.",
        "`words != [\"PASS\"] and words != [\"FAIL\"]`, `verdict == label`, `caught / bad`, then `high_tpr < 0.85 or high_tnr < 0.70` and `low_tpr >= 0.85 and low_tnr >= 0.70`.",
      ],
      solution: SOLUTION,
      then: [
        `On our ${GRADED} real replies, our small model gets “no” and the second one “too few labels”. On planted faults only, both get “too few labels”.`,
        "A judge that always passes has a TPR of 100%, and still gets “no”. With 19 of 20 and 16 of 20, the answer is “too few labels”, and with 95 of 100 and 80 of 100 it is “yes”.",
        `More replies can also bring a “no”: the second small model passes ${share(L.good, GOOD)} of the good ones, under the limit of ${pct(LIMITS.good)}%. With five times its replies and the same shares, it still gets “${MORE_SHARES["5"]}”, and with ten times “${MORE_SHARES["10"]}”.`,
      ],
      own: {
        say: "Judge replies with a model on your own computer. This program sends 12 graded replies and prints both rates. It is free, and nothing leaves your computer.",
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
    { title: "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena", from: "Zheng and others", url: "https://arxiv.org/abs/2306.05685", year: 2023, backs: "People are slow and costly. Judges of that time mostly favored the first place, and a swap of the order helps." },
    { title: "AI evals: everything you need to know", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/", year: 2026, backs: "Split the labels, report TPR and TNR, build one judge for each kind of failure, and measure on 30 to 50 replies of each grade." },
    { title: "How to Correctly Report LLM-as-a-Judge Evaluations", from: "Chungpa Lee and others", url: "https://arxiv.org/abs/2511.21140", year: 2025, backs: "A judge that makes errors biases a pass rate, and TPR and TNR can correct it." },
    { title: "Judging the Judges: A Systematic Study of Position Bias in LLM-as-a-Judge", from: "Shi and others", url: "https://arxiv.org/abs/2406.07791", year: 2025, backs: "Position bias is not chance, and it differs much between judges." },
    { title: "Judging the Judges: A Systematic Evaluation of Bias Mitigation Strategies in LLM-as-a-Judge Pipelines", from: "Sadman Kabir Soumik", url: "https://arxiv.org/abs/2604.23178", year: 2026, backs: "Newer judges showed little position bias and a strong taste for formatted text. Some prefer longer answers, and some shorter ones." },
    { title: "Define success criteria and build evaluations", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/test-and-evaluate/develop-tests", year: 2026, backs: "Test that a model grader is reliable first, and then use it on more replies." },
  ],
};
