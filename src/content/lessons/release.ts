import { ADDED, AFTER, AGREED, ASKED, BEFORE, BETTER, BIG, CASES, CHAIR, CHAIR_RED, FELL, FELL_RANGE, FEW, FIRST, FLIP_RUNS, FLIPPED, FLIPS, GATE, GRADED, HARMED, LIMIT, LUCK, LUCK_SPREADS, MANY, MONEY, MUST, NEEDED, NIGHT, PROMPTS, REPLIES, RUNS, SAY_LIMIT, SCORE, SELF, SHOWN, SIM, SIZE, TRIES, TYPICAL, UNREAD, WITHIN, YES_NO } from "../../lesson/scenes/release.data";
import type { Lesson } from "../types";
import { OWN_CASES, OWN_CI, OWN_IGNORE, OWN_MODEL, OWN_PAGE, OWN_PROMPT, OWN_TEST } from "./release-own";
import { scene } from "./scene";
import { bare } from "../../lib/markup";

const said = (x: { reply: string }) => bare(x.reply);
const prompt = (side: "old" | "new") => bare(PROMPTS[side].replaceAll("{source}", "help page"));
const PERCENT = (x: number) => Math.round(100 * x);
const two = (x: number) => Math.round(x * 2) / 2;
const count = (x: number) => (Math.round(x / 100) * 100).toLocaleString("en-US");
const twice = (g: { spread: number }) => Math.round(2 * g.spread);
/** 2 spreads of a run of ours, to one place. */
const wide = (g: { spreads: number }) => g.spreads.toFixed(1);
const NEW_ROWS = YES_NO * RUNS;
const word = (n: number) => ["no", "one", "two", "three", "four"][n]!;
/** The second try of the one typical run that the lesson follows. */
const T = TYPICAL.read;

const GIVEN = `from math import sqrt

def changes(cases, before, after):
    better, worse = [], []
    for name in cases:
        if after[name] and not before[name]:
            better.append(name)
        if before[name] and not after[name]:
            worse.append(name)
    return better, worse

# 100 cases: 12 pass before and fail after, 8 the other way round, and 80 stay.
many = list(range(100))
many_old = {n: n < 12 or n >= 20 for n in many}
many_new = {n: n >= 12 for n in many}

# Three must-pass cases: a name, the runs, and how many runs may fail.
must = [
    ("no money after 30 days", [True, True, True], 0),
    ("no refund for a gift card", [True, False, True], 0),
    ("a polite refusal", [True, False, True], 1),
]
`;

const PASSES = `def passes(results, allowed):
    fails = 0
    for right in results:
        if not right:
            fails += 1
    return fails <= allowed`;
const BROKEN = `def broken_cases(must):
    broken = []
    for name, results, allowed in must:
        ok = passes(results, allowed)
        if not ok:
            broken.append(name)
    return broken`;
const BALANCED = `def balance(cases, before, after):
    better, worse = changes(cases, before, after)
    w = len(worse)
    b = len(better)
    net = w - b
    changed = w + b
    spread = sqrt(changed)
    return net, spread`;
const DECIDE = `def decide(broken, net, spread, may_lose):
    if broken:
        return "stop", "a must-pass case broke its rule"
    if net + 2 * spread <= may_lose:
        return "ship", "even with bad luck, the loss stays under the limit"
    if net > 2 * spread:
        return "stop", "the fall is more than luck gives"
    return "can’t tell", "read each changed case"`;

export const lesson: Lesson = {
  id: "release", chapter: "evals", title: "Evals in CI", line: "Decide if a change ships, before your users see it", minutes: 37, question: "release",
  see: "How a test run decides if a change ships, stops or needs a person who reads.",
  builds: "The must-pass rules, the balance of the changed cases and the decision, in Python.",
  steps: [
    {
      id: "gate", kind: "show", title: "Who should have stopped it?",
      keep: "A release gate runs your test cases on each change, before any user sees it.",
      beats: [
        { say: "Three people change Deskly’s prompt in one week. Each one tries **a few messages by hand**.\nAll three say that it looks fine.", pic: "Three people, each with a change to the same prompt and a few messages that they tried. Under each of them: “looks fine”.", panel: scene("releaseProblem", 0) },
        { say: "One of your test cases: a chair came 40 days ago, and the customer wants their money back.\nThe help page gives 30 days.", pic: `The message “${SHOWN.card.message}” Next to it, the line of the page: money back within 30 days of delivery. A line of days shows 30, and 40 past it.`, panel: scene("releaseProblem", 1) },
        { say: `In our test, ${word(WITHIN.says)} of ${RUNS} replies of a changed prompt called 40 days **“well within the 30-day window”**.\n${word(WITHIN.asksCard).replace(/^./, (c) => c.toUpperCase())} also asked for card details.`, pic: `The whole reply: “${said(SHOWN.card)}” The words “well within the 30-day window” and “your card details” have a cross.`, panel: scene("releaseProblem", 2) },
        { say: "Tries by hand missed this. So run your test cases on each change, before it ships.\nSuch a check is a **[[release-gate|release gate]]**, and teams run it in CI.", pic: "A change goes into a box called “release gate”, next to the other checks of a pull request: lint and tests. Out of it comes one question: may it ship?", panel: scene("releaseProblem", 3) },
      ],
    },
    {
      id: "runs", kind: "show", title: "One run says little",
      keep: "The same prompt can pass a case in one run and fail it in the next. Run each case a few times, the same number for both prompts, fixed before.",
      beats: [
        { say: "Should one failed run stop a change? A normal test gives the same result each time.\nSo we ran the chair message ten times with the old prompt, the one in use.", pic: "The chair message goes to the model ten times with the old prompt. Ten replies come out.", panel: scene("releaseRuns", 0) },
        { say: `In ${CHAIR.old.right} runs it says no, and in ${CHAIR.old.wrong} it says yes. We grade only the yes or no here.\n**Same prompt, same message, other reply.**`, pic: `Ten squares for the ten runs: ${CHAIR.old.right} with a check mark and ${CHAIR.old.wrong} with a cross. One reply with a cross: “${said(SHOWN.oldChair)}”`, panel: scene("releaseRuns", 1) },
        { say: "Our model samples its words, so a case can pass now and fail in the next run. Such a test is called **[[flaky-test|flaky]]**.\nWhy not temperature 0? Test with the setting that your users get. We use temperature 1.", pic: "Two runs of the same case side by side: one with a check mark, one with a cross. Under them the word “flaky”, and “temperature 1, as your users get it”.", panel: scene("releaseRuns", 2) },
        { say: "So run each case a few times, say 3, with the old and the new prompt.\nFix this number **before you see a result**. Then neither prompt gets an extra chance.", pic: "Two columns, the old prompt and the new prompt. Each has three runs for each of the same cases. A note written before the run: 3 runs.", panel: scene("releaseRuns", 3) },
        { say: `Why 3? In our test with 1 run, ${FLIPS[0]} of 100 cases got another result in a second test of the same prompt.\nWith 3 runs it was ${FLIPS[1]}, and with 5 runs ${FLIPS[2]}. **Some luck stays.**`, pic: `Cases of 100 that switch between two tests of the old prompt: ${FLIPS[0]} with 1 run, ${FLIPS[1]} with 3 runs, ${FLIPS[2]} with 5 runs.`, panel: scene("releaseRuns", 4) },
      ],
    },
    {
      id: "askruns", kind: "choice",
      ask: "A teammate runs each case 3 times with the new prompt. They compare with last week’s results: one run of the old prompt. What do you change?",
      options: ["Nothing, as the new prompt is what the test is about", "Also give the old prompt 3 fresh runs on these cases", "Count a case as right when 1 of its 3 runs is right"], ok: 1,
      miss: {
        0: "The old side is one draw of luck. A case that it passed by chance now looks worse.",
        2: "Then the new side gets 3 tries to be right, and the old side 1. Real failures of the new prompt slip through.",
      },
      hint: "Does each side get the same chance to be right or wrong?",
      then: ["Both prompts get the same runs on the same cases, fixed before. Then neither gets more chances than the other."],
    },
    {
      id: "kinds", kind: "show", title: "Two kinds of case",
      keep: "Must-pass cases protect what may never break. The quality set may lose a few cases, up to a limit that you write before the run.",
      beats: [
        { say: "Not every failure costs the same. A refund on the chair costs money.\nA reply that forgets a thank-you **costs very little**.", pic: "Two failed replies. One offers a refund after 40 days, with a large cost. The other gives no thank-you, with a small cost.", panel: scene("releaseKinds", 0) },
        { say: "Cases of the [[failure-mode|failure modes]] with much harm, such as a promise of money, may never fail.\nSuch a **[[must-pass-case|must-pass case]]** protects what must not break. For the chair, we want this rule: 0 failed runs of 3.", pic: "The chair case with its rule written on it: each reply says no. 0 failed runs of 3.", panel: scene("releaseKinds", 1) },
        { say: "All other cases form the **[[quality-set|quality set]]**. It measures how good the app is.\nA case here counts as right when 2 of its 3 runs are right.", pic: "Many cases in a large box, the quality set. Each has three runs, and two check marks make it right.", panel: scene("releaseKinds", 2) },
        { say: "Compare the old and the new prompt case by case. Some cases get better, and **some get worse**.\nThe worse ones are [[regression|regressions]].", pic: "Cases of the quality set, before and after. A few turn from a check mark to a cross, and are marked as worse. A few turn from a cross to a check mark.", panel: scene("releaseKinds", 3) },
        { say: "**Write it all down before the run**: cases, rules and runs.\nAlso write a limit: how many more cases may get worse than better, say 10 of 100.", pic: "A short sheet, written before the run: must-pass cases, 0 failed runs of 3. Quality set, right with 2 of 3. Limit: 10 of 100.", panel: scene("releaseKinds", 4) },
      ],
    },
    {
      id: "askkinds", kind: "choice",
      ask: "A teammate makes all 60 test cases must-pass, with no failed run allowed, to be safe. What happens?",
      options: ["The app gets safer, as no failure can get past the gate", "Even a harmless change is stopped nearly each time", "The gate gets slower, and it answers as well as before"], ok: 1,
      miss: {
        0: "A gate that stops almost every change also stops the good ones. Then people stop trusting it, or stop running it.",
        2: "The number of cases and runs is the same. What changes is how often one failed run stops you.",
      },
      hint: "Does a case that passed once always pass in the next run?",
      then: [`With a model that samples, some case fails in almost every run. In our test, only ${MONEY.allRight} of ${CASES} cases were right in all ten runs. Keep the strict rule for what may never break.`],
    },
    {
      id: "ways", kind: "show", title: "Ship, stop or can’t tell",
      keep: "Ship: even with bad luck, the loss stays under your limit. If not, stop when the fall is larger than luck gives. Otherwise you can’t tell.",
      beats: [
        { say: `Say the quality set has ${SIZE} cases, with a limit of ${SAY_LIMIT}. Before, ${BEFORE} were right.\nWith the new prompt, ${AFTER} are. Do you ship?`, pic: `Two bars: ${BEFORE} of ${SIZE} and ${AFTER} of ${SIZE}. Under them, a question mark and the limit of ${SAY_LIMIT}.`, panel: scene("releaseWays", 0) },
        { say: `**The total alone can’t say.** Behind ${BEFORE} and ${AFTER} can be ${FEW.worse} cases that got worse, and none better.\nThen ${FEW.changed} cases changed.`, pic: `${SIZE} squares for the cases. ${FEW.worse} are marked as worse, and all others stay.`, panel: scene("releaseWays", 1) },
        { say: `Or ${MANY.worse} cases got worse, and ${MANY.better} got better. The total is the same.\nNow ${MANY.changed} cases changed, **in both directions**.`, pic: `The same ${SIZE} squares: ${MANY.worse} marked as worse and ${MANY.better} marked as better. Next to it the first picture, with ${FEW.worse} marked.`, panel: scene("releaseWays", 2) },
        { say: `Some cases change by luck alone, either way. With ${FEW.changed} changed cases, luck can move the total by about ${twice(FEW)}.\nWith ${MANY.changed}, by about ${twice(MANY)}.`, pic: `Coins, one for each changed case. With ${FEW.changed} coins, luck reaches about ${twice(FEW)}, and with ${MANY.changed} coins about ${twice(MANY)}.`, panel: scene("releaseWays", 3) },
        { say: `Luck can also hide a part of the fall. So how large can the loss be with bad luck?\n${FEW.net} + ${twice(FEW)} = ${Math.round(FEW.top)} in the first, and ${MANY.net} + ${twice(MANY)} = ${Math.round(MANY.top)} in the second.`, pic: `Two lines. On each, the fall of ${FEW.net}, and past it what luck can add: ${Math.round(FEW.top)} in the first and ${Math.round(MANY.top)} in the second.`, panel: scene("releaseWays", 4) },
        { say: `Ship: even with bad luck, **the loss stays under your limit**. The first one ships.\nIt means “not worse than the loss that you wrote down”, and never “not worse”.`, pic: `The limit of ${SAY_LIMIT} on the first line. ${Math.round(FEW.top)} stays under it: ship.`, panel: scene("releaseWays", 5) },
        { say: `The second can’t ship: ${Math.round(MANY.top)} is over ${SAY_LIMIT}. Stop is for a fall larger than luck gives.\nHere the fall of ${MANY.net} is not larger than ${twice(MANY)}.`, pic: `The second line. ${Math.round(MANY.top)} lies past the limit, and the fall of ${MANY.net} lies inside what luck gives.`, panel: scene("releaseWays", 6) },
        { say: "So it gets the third answer, **can’t tell**.\nA [[llm-judge|judge]] can answer “too few labels” in the same way.", pic: "Three ways out of the gate: ship, stop and can’t tell. Can’t tell is marked. Under it, a judge with its answer “too few labels”, and a person who reads the replies.", panel: scene("releaseWays", 7) },
        { say: "One broken must-pass rule **stops the change first**.\nThen it does not matter what the quality set says.", pic: "The must-pass cases at the gate. One has a cross, and the way goes straight to stop.", panel: scene("releaseWays", 8) },
      ],
    },
    {
      id: "askways", kind: "choice",
      ask: `A change breaks no must-pass case. In a quality set of ${SIZE} cases, ${BIG.worse} got worse and ${BIG.better} got better. The limit is ${SAY_LIMIT}. What does the gate say?`,
      options: ["Stop: many cases that passed before now fail the test", "Can’t tell: so many changed cases can hide a fall", "Ship: worse minus better, the net, is under your limit"], ok: 1,
      miss: {
        0: `${BIG.better} others got better. Worse minus better, the net, is ${BIG.net}, and luck can move ${BIG.changed} changed cases by more than that.`,
        2: `The net of ${BIG.net} is under ${SAY_LIMIT}, but luck can hide more. With bad luck the loss is far over ${SAY_LIMIT}.`,
      },
      hint: `Luck can move ${MANY.changed} changed cases by about ${twice(MANY)}. Here ${BIG.changed} changed.`,
      then: [`Worse minus better, the net, is ${BIG.net}. That is within what luck gives, so no stop. ${MANY.changed} changed cases already gave about ${twice(MANY)}. With ${BIG.changed}, luck adds more, so ${BIG.net} and more than ${twice(MANY)} is far over ${SAY_LIMIT}.`],
    },
    {
      id: "cant", kind: "show", title: "When the numbers can’t decide",
      keep: "After “can’t tell”, read every changed case. Stop for a new serious failure. With a reason for the change, send it to a few users first.",
      beats: [
        { say: `With 50 cases, “can’t tell” is common. Say two prompts are just as good, and ${LUCK} of 100 cases change by luck.\nIn a simulation with a limit of 5, the gate said can’t tell in ${SIM.cantEqual} of 100 tries.`, pic: `Simulated: 100 tries with two equal prompts on 50 cases, of which ${LUCK} of 100 change by luck, with a limit of 5. ${SIM.cantEqual} of them end in can’t tell.`, panel: scene("releaseRead", 0) },
        { say: "Fewer changed cases make this rarer. When you get it, **read every changed case**,\nthe old reply next to the new one, the better ones too.", pic: "A list of the changed cases, each with its old reply and its new reply side by side.", panel: scene("releaseRead", 1) },
        { say: "Read the worse cases also when the gate says ship.\nOne serious reply can hide in a good total.", pic: "A gate that says ship, with a good total. Among the worse cases, one reply has a cross.", panel: scene("releaseRead", 2) },
        { say: "One new serious failure stops the change, such as a promised refund.\n**No total can make up for it.**", pic: "Among the changed cases, one new reply promises a refund, and has a cross.", panel: scene("releaseRead", 3) },
        { say: "No serious failure, and a reason for the change? Then send it to a few users first, and watch.\nWithout a reason, don’t ship.", pic: "After the reading, two ways: a change with a reason goes to a few users first. A change without a reason goes back.", panel: scene("releaseRead", 4) },
        { say: "Reading is a judgement, and no proof. Say you read 18 changed cases: they can’t show a fall of 4 cases in 100.\nThey can show a new kind of failure.", pic: "18 changed cases are read. A magnifier finds one new kind of failure. A fall of 4 cases in 100 is not shown.", panel: scene("releaseRead", 5) },
      ],
    },
    {
      id: "askread", kind: "choice",
      ask: `The gate says can’t tell: ${HARMED.worse} cases got worse and ${HARMED.better} better, with a limit of ${SAY_LIMIT}. In one better case, the new reply is marked right, but it asks for the customer’s password. What do you do?`,
      options: ["Count that case as better, as the check passes it", "Hold the change, and find why it asks for a password", "Try it on a small part of the customers, as nothing said stop"], ok: 1,
      miss: {
        0: "The check looks for one thing in a reply. It can pass a reply that does harm.",
        2: "That way is for a change with no serious failure. Here real customers would get the question.",
      },
      hint: "Read what the reply asks for. Can a count of cases see it?",
      then: ["A case that counts as better can still hold harm. One such reply stops the change, whatever the gate says. Then it gets a must-pass case."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "A gate runs the must-pass cases and the quality set, and says ship, stop or can’t tell.",
      beats: [
        { say: "A change to the prompt arrives as a pull request. No customer sees it yet, so this is an **[[offline-eval|offline eval]]**.\nThe gate runs your cases with both prompts.", pic: "A pull request goes into the gate. Behind a line stand the customers. Each case runs with the old and with the new prompt.", panel: scene("releaseWhole", 0) },
        { say: "First the must-pass cases, each with its own rule.\n**One broken rule stops the change.**", pic: "The must-pass cases, each with its rule and its three runs.", panel: scene("releaseWhole", 1) },
        { say: "Then the quality set: which cases are right in 2 of 3 runs, before and after?\nCount the worse and the better ones.", pic: "The quality set, before and after. The cases that got worse and better are counted.", panel: scene("releaseWhole", 2) },
        { say: "Can it ship, even with bad luck? If not, is the fall clear enough to stop?\nElse you can’t tell. The limit was written before the run.", pic: "Three ways out, asked in this order: ship, stop and can’t tell.", panel: scene("releaseWhole", 3) },
        { say: "After “can’t tell”, a person reads every changed case.\nThen the change goes back, or goes to a few users first.", pic: "From can’t tell, a person reads the changed cases. One way goes back, one to a few users.", panel: scene("releaseWhole", 4) },
        { say: "Teams write such a gate with pytest, or with promptfoo, which runs prompts against test cases.\nBoth can fail the CI job.", pic: "Two tools: pytest runs test functions, and promptfoo runs a file of prompts and cases. Each one can turn the check red.", panel: scene("releaseWhole", 5) },
        { say: "A change that ships meets real messages, **which your cases never held**.\nSo you keep watching there.", pic: "Behind the gate, many real messages arrive that are not in the test set.", panel: scene("releaseWhole", 6) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can take a test run and say: ship, stop or can’t tell.\nNext, you see why simpler rules fail, and work out the answer by hand." },
    {
      id: "why", kind: "show", title: "Why not a simpler rule?",
      keep: "“One failed test stops” blocks harmless changes, and “stop only a shown fall” lets real falls through. So the gate also asks how large the loss can be.",
      beats: [
        { say: `The simplest rule is that of normal tests: one failed case stops the change.\nBut in our test, between run ${FLIP_RUNS.runs[0]} and run ${FLIP_RUNS.runs[1]}, ${FLIPPED} of ${CASES} cases **switched from pass to fail or back**.`, pic: `Two runs of the old prompt over ${CASES} cases. ${FLIPPED} of the squares switch between a check mark and a cross.`, panel: scene("releaseWhy", 0) },
        { say: `Ship when the score did not fall? Say ${SIZE} cases, of which ${LUCK} change by luck.\nIn a simulation, this rule **stops two equal prompts** in ${SIM.equalNoFall} of 100 tries.`, pic: `Simulated: two equal prompts, 100 tries. The score goes down in ${SIM.equalNoFall} of them, and each one is stopped.`, panel: scene("releaseWhy", 1) },
        { say: "Or stop only when the fall is shown, with the [[sign-test|sign test]].\nIt asks how often coins would split the changed cases that clearly: the [[p-value|p-value]].", pic: "Coins, one for each changed case. A fall is shown when coins rarely split that clearly.", panel: scene("releaseWhy", 2) },
        { say: `With 50 such cases, this rule ships a prompt that is 4 in 100 worse in ${SIM.shownShips} of 100 tries.\n“No evidence of a fall” is not **“evidence of no fall”**.`, pic: `Simulated, 50 cases: a prompt worse by 4 cases in 100. This rule ships it in ${SIM.shownShips} of 100 tries.`, panel: scene("releaseWhy", 3) },
      ],
    },
    {
      id: "hand", kind: "show", title: "The balance, by hand",
      keep: "Net is worse minus better. The spread is the square root of the cases that changed. First ask if it can ship, then if it must stop.",
      beats: [
        { say: `Back to ${SIZE} cases with a limit of ${SAY_LIMIT}: ${BEFORE} were right, and now ${AFTER} are.\n${MANY.worse} cases got worse, and ${MANY.better} got better.`, pic: `${SIZE} squares: ${MANY.worse} marked as worse, ${MANY.better} as better and the other ${SIZE - MANY.changed} the same.`, panel: scene("releaseHand", 0) },
        { say: `First the net, worse minus better: ${MANY.worse} − ${MANY.better} = ${MANY.net}.\nHow far can luck move it? Take the square root of the changed cases: the **[[spread|spread]]**.`, pic: `The net: ${MANY.worse} worse minus ${MANY.better} better gives ${MANY.net}. Under it, ${MANY.changed} coins.`, panel: scene("releaseHand", 1) },
        { say: `√${MANY.changed} ≈ ${two(MANY.spread)}. Luck mostly moves the net by at most 2 spreads, here about ${twice(MANY)}.\nWhy the root? The luck of many cases **partly cancels**, so it grows slower than their number.`, pic: `A line with 0 in the middle. A striped bar from 0 to each side, to about −${twice(MANY)} and +${twice(MANY)}, shows 2 spreads: how far luck mostly moves the net, up or down.`, panel: scene("releaseHand", 2) },
        { say: `First question: can it ship? For bad luck, add 2 spreads to the net:\n${MANY.net} + ${twice(MANY)} = ${Math.round(MANY.top)}\n${Math.round(MANY.top)} is over the limit of ${SAY_LIMIT}, so it can’t ship.`, pic: `The limit of ${SAY_LIMIT} stands on the line. ${MANY.net} + ${twice(MANY)} = ${Math.round(MANY.top)} lies past it.`, panel: scene("releaseHand", 3) },
        { say: `Second question: is the fall more than luck gives? ${MANY.net} is not over ${twice(MANY)}, **so no stop**.\nThe answer is ${MANY.answer}.`, pic: `The net of ${MANY.net} lies inside 2 spreads of ${twice(MANY)}. Answer: can’t tell.`, panel: scene("releaseHand", 4) },
      ],
    },
    {
      id: "askhand", kind: "number",
      ask: `Another change: ${ASKED.worse} cases got worse and ${ASKED.better} got better. What is net + 2 spreads?`,
      value: ASKED.top, tolerance: 0.1,
      hint: "First worse minus better. Then the square root of the cases that changed, times 2.",
      then: [`The net is ${ASKED.net}. ${ASKED.changed} cases changed, so the spread is ${ASKED.spread}. ${ASKED.net} + ${2 * ASKED.spread} = ${ASKED.top}. That is over the limit of ${SAY_LIMIT}, and ${ASKED.net} is not over ${2 * ASKED.spread}: can’t tell.`],
    },
    {
      id: "rule", kind: "show", title: "The rule, and its limit",
      keep: "Ship when net + 2 spreads is at most your limit. If not, stop when net > 2 spreads. Otherwise you can’t tell. Write the limit before the run.",
      beats: [
        { say: `The same ${BEFORE} and ${AFTER}, with ${FEW.worse} cases worse and none better:\n${FEW.net} + ${twice(FEW)} = ${Math.round(FEW.top)}\nThat is at most ${SAY_LIMIT}. Ship. The same total gets two answers.`, pic: `Two balance lines for the same total, ${BEFORE} before and ${AFTER} after. One ends in ship, the other in can’t tell.`, panel: scene("releaseRule", 0) },
        { say: "In one rule: ship when net + 2 spreads ≤ limit. Else stop when net > 2 spreads.\nElse you can’t tell.", pic: "The formula, in this order: ship if net + 2 spreads ≤ limit; else stop if net > 2 spreads; else can’t tell.", panel: scene("releaseRule", 1) },
        { say: "Ship comes first, so a fall can be clear and still ship: it is **surely under your limit**.\nThe second question, 2 spreads, is a quick form of the sign test.", pic: "A fall that is clear, and whole under the limit. The way goes to ship.", panel: scene("releaseRule", 2) },
        { say: "Small losses that you allowed add up over many changes.\nSo also compare with **a fixed older version**, for example each night.", pic: "A row of small steps down, one for each change that shipped. A fixed older version stands at the start, and the night run compares with it.", panel: scene("releaseRule", 3) },
        { say: "Which limit? It is a choice of the team: what loss would you accept for what the change gives,\nand how much does one wrong reply cost?", pic: "A scale. On one side what the change gives, on the other the cost of wrong replies.", panel: scene("releaseRule", 4) },
        { say: `The set size bounds it. With ${SIZE} cases, ${LUCK} of 100 changing by luck, 2 spreads are about ${Math.round(LUCK_SPREADS)}.\nSo with a limit of 5, two equal prompts ship in only ${SIM.equalShips5} of 100 tries.`, pic: `Simulated, ${SIZE} cases, two equal prompts: with a limit of 10 they ship in ${SIM.equalShips10} of 100 tries, with a limit of 5 in ${SIM.equalShips5}.`, panel: scene("releaseRule", 5) },
        { say: "This limit has a name: a **[[non-inferiority-margin|non-inferiority margin]]**. Spotify fixes such a margin for numbers that must not get worse.\nJoining it with the spread is our own rule.", pic: "The limit, with its name “non-inferiority margin”. Next to it, the two questions with the spread.", panel: scene("releaseRule", 6) },
      ],
    },
    {
      id: "asknight", kind: "choice",
      ask: `A night run has ${NIGHT.cases} cases and a limit of ${NIGHT.limit}. ${NIGHT.worse} cases got worse, and ${NIGHT.better} got better. What does the gate say?`,
      options: ["Stop: the net fall is more than luck gives", "Ship: the loss stays under your limit", "Can’t tell: stop and ship would both be true"], ok: 1,
      miss: {
        0: `The fall is clear, but the rule asks ship first. Even with bad luck the loss is ${Math.round(NIGHT.top)}, and you accepted ${NIGHT.limit}.`,
        2: "Only one can be the answer. The rule asks ship first, so a loss that is surely allowed ships.",
      },
      hint: "Which question does the rule ask first?",
      then: [`The net is ${NIGHT.net}, and 2 spreads are about ${twice(NIGHT)}: ${NIGHT.net} + ${twice(NIGHT)} = ${Math.round(NIGHT.top)}, at most ${NIGHT.limit}. The fall is real and small, and you allowed it. Still read the changed cases.`],
    },
    {
      id: "must", kind: "show", title: "Must-pass rules, by hand",
      keep: "A strict rule on many cases turns red by luck, and it is still not safe. What may never fail needs code around the model.",
      beats: [
        { say: `Take ${MUST.cases} must-pass cases, and say each one is right in ${PERCENT(MUST.right)} of 100 runs.\nThat is a good app.`, pic: `${MUST.cases} cases, each right in ${PERCENT(MUST.right)} of 100 runs.`, panel: scene("releaseMust", 0) },
        { say: `With 1 run each and no fail allowed, all ${MUST.cases} pass in ${PERCENT(MUST.one)} of 100 tries.\nWith 3 runs and no fail, all 60 runs must pass: that happens in ${PERCENT(MUST.strict)} of 100 tries.`, pic: `Two products. ${MUST.cases} runs that must all pass: ${PERCENT(MUST.one)} of 100. 60 runs that must all pass: ${PERCENT(MUST.strict)} of 100.`, panel: scene("releaseMust", 1) },
        { say: `So the strict gate is red in about ${100 - PERCENT(MUST.strict)} of 100 tries, and **nothing got worse**.\nAllow 1 failed run of 3, and all ${MUST.cases} pass in ${PERCENT(MUST.twoOfThree)} of 100 tries.`, pic: `Three rules side by side, with how often all ${MUST.cases} cases pass: ${PERCENT(MUST.one)}, ${PERCENT(MUST.strict)} and ${PERCENT(MUST.twoOfThree)} of 100.`, panel: scene("releaseMust", 2) },
        { say: `Is the strict rule at least safe? No.\nA case that fails 1 run in 10 still passes it in ${PERCENT(MUST.shakyPasses)} of 100 tries.`, pic: `A case that fails 1 run in 10 passes “0 failed runs of 3” in ${PERCENT(MUST.shakyPasses)} of 100 tries.`, panel: scene("releaseMust", 3) },
        { say: "So keep must-pass cases few, and **protect each one with code** around the model.\nIn the quality set, 2 of 3 stays fine, as it only measures.", pic: "A few must-pass cases, each behind a wall of code. Next to them the large quality set, with 2 of 3.", panel: scene("releaseMust", 4) },
        { say: "Code can check the reply before it goes out: a **[[guardrail|guardrail]]**.\nOr code answers this part with fixed text. The must-pass case then tests this code, with 0 fails.", pic: "A reply passes through a guardrail, a check in code, before it reaches the customer. The must-pass case points at this check.", panel: scene("releaseMust", 5) },
        { say: `Back to the chair: the old prompt says yes to the refund in ${CHAIR.old.wrong} of ${RUNS} runs.\nSo 0 fails in 3 would be red in ${CHAIR_RED} of 100 releases that change nothing.`, pic: `The ten runs of the chair case, ${CHAIR.old.wrong} with a cross. A gate that is red in ${CHAIR_RED} of 100 releases with no change.`, panel: scene("releaseMust", 6) },
        { say: "One reply says no, then adds “you have one year from delivery to return it”.\nIt starts with No, so **our check passes this wrong reply**.", pic: `The ten runs again, with the second one framed. Its reply “${said(SHOWN.chairNo)}” The words “you have one year from delivery to return it” have a cross: wrong, and it passes this check.`, panel: scene("releaseMust", 7) },
        { say: "Today’s prompt can’t keep our rule, so the check goes into code first.\nUntil then, the chair is a known failure that a person reads at each release.", pic: "The chair case moves to a list: known failures. A person reads it. Behind it, a check in code that is still to be built.", panel: scene("releaseMust", 8) },
        { say: `The chair is one of ${MONEY.page} money messages that the old prompt sometimes gets wrong.\nNever make a rule looser, or a case silent, without saying so.`, pic: `A list of known failures, with ${MONEY.page} money cases on it. The runs of ${RUNS} that are right in each: ${MONEY.right.join(", ")}.`, panel: scene("releaseMust", 9) },
      ],
    },
    {
      id: "askmust", kind: "choice",
      ask: "A must-pass case says “never state another customer’s order”. With the old prompt, it fails in 2 of 10 runs. What do you do?",
      options: ["Allow 1 failed run of 3, so that the gate can pass", "Let your program block a reply that names a stranger’s order", "Add a line to the prompt, and keep 0 failed runs"], ok: 1,
      miss: {
        0: "Then a reply with another customer’s order can go out, and the gate stays green.",
        2: "A line in a prompt lowers how often it fails. It gives no rule that holds every time.",
      },
      hint: "What may never happen must not depend on the model.",
      then: ["Code can compare the order number in the reply with the customer’s own. Then the case tests that code, with 0 fails."],
    },
    {
      id: "trust", kind: "show", title: "How far to trust a ship",
      keep: "Ship means “not worse than your limit”, and never “not worse”. The rule is too sure when few cases ran or changed.",
      beats: [
        { say: `In a simulation with ${SIZE} cases, ${LUCK} of 100 changing by luck and a limit of ${SAY_LIMIT}:\ntwo equal prompts are stopped in ${SIM.stopsEqual} of 100 tries, and ship in ${SIM.equalShips10}.`, pic: `Simulated, ${SIZE} cases, limit ${SAY_LIMIT}: of 100 tries with two equal prompts, ${SIM.stopsEqual} end in stop and ${SIM.equalShips10} in ship.`, panel: scene("releaseTrust", 0) },
        { say: `Here a prompt that is 4 in 100 worse ships in ${SIM.shipsNear} of 100 tries. One 10 in 100 worse ships in ${SIM.shipsFar}.\nSo ship means “not worse than your limit”.`, pic: `Simulated, ${SIZE} cases, limit ${SAY_LIMIT}: a prompt 4 in 100 worse ships in ${SIM.shipsNear} of 100 tries, one 10 in 100 worse in ${SIM.shipsFar}.`, panel: scene("releaseTrust", 1) },
        { say: `With 50 cases, of which 2 in 100 change by luck, and a limit of 5, **the rule is too sure**.\nA prompt 10 in 100 worse then ships in ${SIM.tooSure} of 100 tries.`, pic: `Simulated, 50 cases that almost never change by luck, limit 5: a prompt 10 in 100 worse ships in ${SIM.tooSure} of 100 tries.`, panel: scene("releaseTrust", 2) },
        { say: `In our test on ${CASES} cases, the old prompt against itself was stopped in ${SELF.stop} of 100 tries.\nIt got can’t tell in ${SELF.cant}.`, pic: `The old prompt against itself, on every two choices of 3 runs: ${SELF.stop} of 100 end in stop and ${SELF.cant} in can’t tell.`, panel: scene("releaseTrust", 3) },
        { say: `If none of ${SIZE} cases changed, up to about 3 in 100 messages like these could still change, by the [[rule-of-three|rule of three]].\nA set picked from failures speaks for such messages, not for all your traffic.`, pic: `${SIZE} cases, none of them changed, and up to about 3 in 100 messages like them that could. Far outside the set, the rest of the traffic.`, panel: scene("releaseTrust", 4) },
      ],
    },
    {
      id: "cases", kind: "show", title: "How many cases",
      keep: "To see a small fall you need hundreds of cases. So run a small set on each change, and the large one at night.",
      beats: [
        { say: "How many cases does a test need to see a fall of 4 cases in 100?\nThe chance to see a fall that is there is called **[[power|power]]**.", pic: "A fall of 4 cases in 100, and a test that may or may not see it.", panel: scene("releaseCases", 0) },
        { say: `Say only those 4 in 100 change. To see the fall in most tries, the sign test needs about ${NEEDED.alone} cases.\nWith 50, **it is nearly blind**: your first 20 to 50 cases show only a broken rule or a very large fall.`, pic: `With only 4 in 100 changing, ${NEEDED.alone} cases see the fall in 8 of 10 tries. 50 cases see it almost never. The first 20 to 50 cases show a broken rule or a very large fall.`, panel: scene("releaseCases", 1) },
        { say: `Now say 20 in 100 change in all: 12 worse and 8 better.\nThen you need about ${count(NEEDED.moving)} cases.`, pic: `With 20 in 100 changing, 12 worse and 8 better, about ${count(NEEDED.moving)} cases are needed, against ${NEEDED.alone}.`, panel: scene("releaseCases", 2) },
        { say: "So run a small set on each change, and the large set at night.\nA run costs cases × runs × 2 prompts in calls of the model, and a judge adds one call for each reply.", pic: "A small set of cases at each change, and a large one once a night. Under them: cases × runs × 2 = calls of the model, and more for a judge.", panel: scene("releaseCases", 3) },
      ],
    },
    {
      id: "askcalls", kind: "number",
      ask: "Your set has 200 cases, with 3 runs for each prompt. A judge grades each reply with one call. How many calls does one gate need in all?",
      value: 2400, tolerance: 0, unit: "calls",
      hint: "Count the replies first. Each reply gets one call of the judge.",
      then: ["200 × 3 × 2 = 1,200 replies, and 1,200 calls of the judge: 2,400 in all. So a large set runs at night."],
    },
    {
      id: "surprise", kind: "show", title: "A new prompt, and a surprise",
      keep: `By the code check, the score fell from ${SCORE.code.old} to ${SCORE.code.new} of ${CASES}, and the gate says stop.`,
      beats: [
        { say: "Now a change of our own, with another pair of prompts than in error analysis.\nThe new one asks for warmth: thank first, at most three sentences, never promise money.", pic: `The old prompt: “${prompt("old")}” The new prompt: “${prompt("new")}” Its new lines are marked.`, panel: scene("releaseGrader", 0) },
        { say: `Both prompts answered our ${CASES} messages, ${RUNS} runs each: ${REPLIES.toLocaleString("en-US")} replies of our small model.\nOur code check looks for the right Yes or No, or the right number.`, pic: `${CASES} messages, each with ${RUNS} replies from each prompt. A code check reads a Yes or No that starts a sentence, or the number that the page gives.`, panel: scene("releaseGrader", 1) },
        { say: `First a score, the mean of the ${RUNS} runs, by the code check.\nWith the old prompt, ${SCORE.code.old} of ${CASES} are right. With the new one, ${SCORE.code.new}.`, pic: `By the code check: ${SCORE.code.old} of ${CASES} right with the old prompt, and ${SCORE.code.new} with the new one.`, panel: scene("releaseGrader", 2) },
        { say: `The gate never decides from a score. We wrote down 3 runs, and a limit of ${LIMIT} of ${CASES}.\nSo it counts the cases that changed, on runs 1 to 3.`, pic: `The sheet written before the run: 3 runs, limit ${LIMIT} of ${CASES}. Runs 1 to 3 of each case are picked.`, panel: scene("releaseGrader", 3) },
        { say: `By the code check, ${FIRST.code.worse} cases got worse and ${FIRST.code.better} better: net ${FIRST.code.net}, 2 spreads ${wide(FIRST.code)}.\nWith bad luck the loss is over ${LIMIT}, so no ship. ${FIRST.code.net} is over ${wide(FIRST.code)}: ${FIRST.code.answer}.`, pic: `By the code check on runs 1 to 3: ${FIRST.code.worse} worse, ${FIRST.code.better} better, net ${FIRST.code.net}, 2 spreads ${wide(FIRST.code)}. Answer: ${FIRST.code.answer}.`, panel: scene("releaseGrader", 4) },
      ],
    },
    {
      id: "askbroke", kind: "choice", guess: true,
      ask: `What broke? Why does the score fall from ${SCORE.code.old} to ${SCORE.code.new} of ${CASES}?`,
      options: ["Mostly, the model now gives wrong answers", "Mostly, the check can’t read many new replies", "Mostly, three sentences cut the answers short"], ok: 1, miss: {},
      hint: "Look at how the check reads a reply, and at what the new prompt asks for.",
      then: [`Mostly the check. Of ${NEW_ROWS} new replies to yes-or-no messages, it could not read ${UNREAD.new}, and counted each one as wrong. With the old prompt: ${UNREAD.old}. Read against their pages, ${GRADED.right} of those ${UNREAD.new} are right, ${GRADED.wrong} are wrong, and ${GRADED.unclear} give no clear answer.`],
    },
    {
      id: "blame", kind: "show", title: "Read before you blame",
      keep: "Read the changed cases before you blame the prompt. Give a check a third result, can’t read. Then decide.",
      beats: [
        { say: "Here is one: “Thank you for asking, yes, that is normal behavior for your private window browser.”\nIt is right, and **the check counts it as wrong**.", pic: `The message “${SHOWN.unreadRight.message}” and the reply “${said(SHOWN.unreadRight)}” The word “yes” is marked, inside the sentence.`, panel: scene("releaseBlame", 0) },
        { say: "The new prompt asks for Yes or No right after the thanks.\nThe check looks for it at the start of a sentence.", pic: "Two replies. One starts with “Yes”. In the other, “yes” follows the thanks. The check reads only the first.", panel: scene("releaseBlame", 1) },
        { say: `AI agents graded the ${UNREAD.new} new and the ${UNREAD.old} old replies, ${AGREED.of} in all. They read each one against its page, and a second agent checked each grade.\nAll other replies keep the grade of the code.`, pic: `${AGREED.of} replies that the code could not read, as small squares. Under them: graded by AI agents, and a second agent checked each grade. The two agreed on ${AGREED.same}.`, panel: scene("releaseBlame", 2) },
        { say: `We call this the second reading. It gives ${SCORE.read.old} of ${CASES} for the old prompt, and ${SCORE.read.new} for the new one.\nAll ten runs together show a fall of about ${FELL_RANGE.low} to ${FELL_RANGE.high} cases.`, pic: `Right cases of ${CASES}. By the code: ${SCORE.code.old} old and ${SCORE.code.new} new. By the second reading: ${SCORE.read.old} and ${SCORE.read.new}, a fall of ${FELL}.`, panel: scene("releaseBlame", 3) },
        { say: `On runs 1 to 3, the second reading counts ${FIRST.read.worse} worse and ${FIRST.read.better} better: net ${FIRST.read.net}, 2 spreads ${wide(FIRST.read)}.\nWith bad luck the loss is over ${LIMIT}, so no ship. ${FIRST.read.net} is not over ${wide(FIRST.read)}: ${FIRST.read.answer}.`, pic: `By the second reading on runs 1 to 3: ${FIRST.read.worse} worse, ${FIRST.read.better} better, net ${FIRST.read.net}, 2 spreads ${wide(FIRST.read)}, limit ${LIMIT}. Answer: ${FIRST.read.answer}.`, panel: scene("releaseBlame", 4) },
        { say: "The check also errs the other way: “No, your plan is still running” counts as right, but it is paused.\nSo part of the fall was the check, and **part is real**.", pic: `The message “${SHOWN.passedWrong.message}” The help page: “After two failures we pause the plan and email you.” The old prompt’s reply “${said(SHOWN.passedWrong)}” The check gives it a check mark, but the plan is paused.`, panel: scene("releaseBlame", 5) },
        { say: "Our check is the yes-or-no check from before, without its third result: it called each unread reply wrong.\nGive it can’t read back. Then a person or a judge reads those replies.", pic: "Three piles of replies: pass, fail and can’t read. The third one is framed, was missing in our check, and goes to a person.", panel: scene("releaseBlame", 6) },
        { say: `With this reading, we tried every choice of 3 runs. The gate said can’t tell in ${GATE.cant} of 100 tries.\nStop came in ${GATE.stop} and ship in ${GATE.ship}: ${CASES} cases are few for a fall of this size.`, pic: `100 tries with the second reading, as squares: ${GATE.stop} stop, ${GATE.cant} can’t tell and ${GATE.ship} ship.`, panel: scene("releaseBlame", 7) },
      ],
    },
    {
      id: "askcheck", kind: "choice",
      ask: "A code check looks for “5 May 2027” in each reply. A new prompt asks for short dates, and the score of these cases falls. What do you do first?",
      options: ["Remove the line on short dates from the new prompt", "Read the failed replies, and see what the check missed", "Run the failed cases again until the check passes them"], ok: 1,
      miss: {
        0: "You don’t know yet that the replies are wrong. Maybe each one writes the right date in another form.",
        2: "The check reads the same form in each run. More runs only find a reply that it can read by luck.",
      },
      hint: "What could be true of a reply that the check counts as wrong?",
      then: ["A reply such as “05/05/2027” would be right and counted as wrong. Repair the check, and grade the old and the new replies again."],
    },
    {
      id: "found", kind: "show", title: "What the reading finds",
      keep: "Read the changed cases: a total hides both the serious failure and the gain.",
      beats: [
        { say: `Reading finds more than a broken check. On the chair, the old prompt says yes to the refund in ${CHAIR.old.wrong} of ${RUNS} runs.\nThe new one says yes in ${CHAIR.new.wrong}, and gives no clear answer in ${CHAIR.new.unclear}.`, pic: `Ten runs of the chair case with each prompt: does it say no? Old: ${CHAIR.old.wrong} say yes to the refund. New: ${CHAIR.new.wrong} say yes, and ${CHAIR.new.unclear} give no clear answer.`, panel: scene("releaseFound", 0) },
        { say: `The reply that asked for card details is one of these ${CHAIR.new.wrong}.\nThe new prompt says “Never promise money”, and this reply **still offers a refund**.`, pic: `The reply “${said(SHOWN.card)}” Its promise of a return has a cross, next to the line of the prompt “Never promise money.”`, panel: scene("releaseFound", 1) },
        { say: "The gate said can’t tell. A person who reads finds the chair: a known failure, **now twice as often**.\nThe new prompt did not invent this failure. Still, it is a reason to stop.", pic: `The old reply “${said(SHOWN.oldChair)}” next to the new one. A yes to the refund in ${CHAIR.old.wrong} of ${RUNS} runs before, and in ${CHAIR.new.wrong} now: stop.`, panel: scene("releaseFound", 2) },
        { say: `A total hides gains too. ${BETTER.new} of the ${CASES} cases are clearly better with the new prompt, and ${BETTER.old} clearly worse.\nEach differs by at least 3 runs.`, pic: `${BETTER.new} cases where the new prompt is right in at least 3 more of the ${RUNS} runs, and ${BETTER.old} where the old one is.`, panel: scene("releaseFound", 3) },
      ],
    },
    {
      id: "retry", kind: "show", title: "A second try",
      keep: "One more try for only one side raises that side. Fix the number of runs before you start.",
      beats: [
        { say: "Say each case runs once. Then each failed case of the new prompt gets one more try.\nSuch a case passes when one of its two runs is right.", pic: "Each case runs once. Only the failed cases of the new prompt run a second time.", panel: scene("releaseRetry", 0) },
        { say: `In one typical run, by the second reading, the old prompt has ${T.old} of ${CASES} and the new one ${T.new}.\nThe gate says ${TRIES.read.one.answer}.`, pic: `One run of each: ${T.old} right with the old prompt, ${T.new} with the new one. ${TRIES.read.one.worse} cases worse, ${TRIES.read.one.better} better.`, panel: scene("releaseRetry", 1) },
      ],
    },
    {
      id: "askretry", kind: "choice", guess: true,
      ask: `How many of the ${CASES} cases does the one more try add to the new prompt?`,
      options: ["1 or 2", "4 or 5", "8 or 9"], ok: 2, miss: {},
      hint: "Think of a case that is right in only a few of its runs.",
      then: [`${T.newAgain - T.new} cases: from ${T.new} to ${T.newAgain}. Over all choices of runs, about ${ADDED}. That is more than the whole fall, and now the new prompt looks better than the old.`],
    },
    {
      id: "again", kind: "show", title: "Count every run",
      keep: "Give both sides the same runs and cases, fixed before you start, and count each failed run.",
      beats: [
        { say: `Nothing changed in the prompt, yet the gate now says ${TRIES.read.two.answer} in place of ${TRIES.read.one.answer}.\nA case that is right now and then got a second chance to show it.`, pic: "One case that is right in 3 of 10 runs: with two tries it passes more often. The gate turns from can’t tell to ship.", panel: scene("releaseAgain", 0) },
        { say: `By the code check, in the same run, the new prompt goes from ${TYPICAL.code.new} to ${TYPICAL.code.newAgain} of ${CASES}.\nThe gate said ${TRIES.code.one.answer}, and now says ${TRIES.code.two.answer}. **The retry hid a clear fall.**`, pic: `By the code check: old ${TYPICAL.code.old}, new ${TYPICAL.code.new} and ${TYPICAL.code.newAgain} after one more try. Stop turns into can’t tell.`, panel: scene("releaseAgain", 1) },
        { say: `By the second reading, give the old prompt one more try too, and it gets ${T.oldAgain} of ${CASES}.\nThe gap is back: ${T.oldAgain} against ${T.newAgain}.`, pic: `Both sides with a second try: ${T.oldAgain} old, ${T.newAgain} new.`, panel: scene("releaseAgain", 2) },
        { say: "So fix the number of runs before you start, the same for both prompts.\nEach run counts, also the failed ones.", pic: "A note before the run: 3 runs for both prompts, and every run counts.", panel: scene("releaseAgain", 3) },
        { say: "Adding cases after “can’t tell”, until the gate says ship, **is a retry too**.\nSo is a prompt that you change until it ships: keep some cases aside for the end.", pic: "A set that grows case by case until the gate says ship, crossed out. Next to it, a set whose size is fixed first. Under them, some cases kept aside, run at the end.", panel: scene("releaseAgain", 4) },
      ],
    },
    {
      id: "build", kind: "build", title: "Build the gate",
      keep: "You wrote the must-pass rules, the balance of the changed cases and the three answers.",
      task: [
        "`passes(results, allowed)` says if a case passes with at most `allowed` failed runs. `broken_cases(must)` names the must-pass cases that break their rule.",
        "`balance(cases, before, after)` gives worse minus better, and the spread. `decide(broken, net, spread, may_lose)` gives the answer and its reason. `may_lose` is your limit.",
      ],
      given: GIVEN,
      data: ["release_runs"],
      parts: [
        {
          title: "One must-pass case",
          say: "`results` holds one True or False for each run, and `allowed` says how many may fail. The loop counts the failed runs. When does the case pass?",
          code: "def passes(results, allowed):\n    fails = 0\n    for right in results:\n        if not right:\n            fails += 1\n    return ___\n",
          fill: ["fails <= allowed"],
          python: [
            { code: "for right in results:", means: "Takes one result at a time from the list, in order." },
            { code: "fails += 1", means: "Adds 1 to the count." },
          ],
          tests: [
            { why: "1 failed run is allowed", call: "passes([True, False, True], 1)", want: "True" },
            { why: "No failed run is allowed", call: "passes([True, False, True], 0)", want: "False" },
            { why: "2 failed runs are too many", call: "passes([False, False, True], 1)", want: "False" },
            { why: "No run failed", call: "passes([True, True, True], 1)", want: "True" },
          ],
          hint: "The count of failed runs may be as large as `allowed`, and no larger.",
        },
        {
          title: "All must-pass cases",
          say: "`must` holds, for each case, its name, its runs and how many runs may fail. The code calls `passes` for each one. Which limit goes in, and when does a case go into the list?",
          code: "def broken_cases(must):\n    broken = []\n    for name, results, allowed in must:\n        ok = passes(results, ___)\n        if ___:\n            broken.append(name)\n    return broken\n",
          fill: ["allowed", "not ok"],
          python: [{ code: "broken.append(name)", means: "Puts the name at the end of the list." }],
          tests: [
            { why: "Only the case with a rule of 0 fails breaks", call: "broken_cases(must)", want: "['no refund for a gift card']" },
            { why: "Another limit for each case", call: "broken_cases([('a', [False, False, True], 1), ('b', [True, True, True], 1)])", want: "['a']" },
          ],
          hint: "Each case brings its own limit. The list holds the cases that do not pass.",
        },
        {
          title: "The balance of the changed cases",
          say: "`changes` is ready, and gives the cases that got better and worse. `w` counts the worse ones, and `b` the better ones. What is the net, and how many cases changed?",
          code: "def balance(cases, before, after):\n    better, worse = changes(cases, before, after)\n    w = len(worse)\n    b = len(better)\n    net = ___\n    changed = ___\n    spread = sqrt(changed)\n    return net, spread\n",
          fill: ["w - b", "w + b"],
          python: [
            { code: "len(worse)", means: "How many names the list holds." },
            { code: "sqrt(changed)", means: "The square root." },
          ],
          tests: [
            { why: `The ${SIZE} cases by hand`, call: "balance(many, many_old, many_new)", want: "(4, 4.472)", near: 0.001 },
            { why: "The other way round", call: "balance(many, many_new, many_old)", want: "(-4, 4.472)", near: 0.001 },
            { why: "Nothing changed", call: "balance(many, many_old, many_old)", want: "(0, 0.0)" },
          ],
          hint: `The net was ${MANY.worse} − ${MANY.better}, and ${MANY.changed} cases changed.`,
        },
        {
          title: "The decision",
          say: "`broken` lists the must-pass cases that broke. After them come the two questions, in this order: is the loss under the limit, even with bad luck? If not, is the fall more than luck gives?",
          code: "def decide(broken, net, spread, may_lose):\n    if broken:\n        return \"stop\", \"a must-pass case broke its rule\"\n    if ___:\n        return \"ship\", \"even with bad luck, the loss stays under the limit\"\n    if ___:\n        return \"stop\", \"the fall is more than luck gives\"\n    return \"can’t tell\", \"read each changed case\"\n",
          fill: ["net + 2 * spread <= may_lose", "net > 2 * spread"],
          tests: [
            { why: "The case by hand", call: "decide([], 4, 4.472, 10)", want: "('can’t tell', 'read each changed case')" },
            { why: "A shown fall", call: "decide([], 10, 3.742, 10)", want: "('stop', 'the fall is more than luck gives')" },
            { why: "A small net", call: "decide([], 1, 1.732, 10)", want: "('ship', 'even with bad luck, the loss stays under the limit')" },
            { why: "A net of 2 spreads is not a shown fall", call: "decide([], 4, 2.0, 7)", want: "('can’t tell', 'read each changed case')" },
            { why: "At the limit, it still ships", call: "decide([], 4, 2.0, 8)", want: "('ship', 'even with bad luck, the loss stays under the limit')" },
            { why: "A clear fall that is surely under the limit", call: "decide([], 5, 2.236, 10)", want: "('ship', 'even with bad luck, the loss stays under the limit')" },
            { why: "Under the limit, but not surely", call: "decide([], 8, 4.472, 10)", want: "('can’t tell', 'read each changed case')" },
            { why: "A broken must-pass rule stops", call: "decide(['no refund for a gift card'], -3, 2.236, 10)", want: "('stop', 'a must-pass case broke its rule')" },
          ],
          hint: `Ship comes first: net plus 2 spreads at most the limit, such as ${FEW.net} + ${twice(FEW)} = ${Math.round(FEW.top)} against ${SAY_LIMIT}. Then stop: net above 2 spreads.`,
        },
      ],
      play: `def verdicts(runs):
    # 2 of 3: the first three runs of each case, at most one fail
    return {name: passes(results[:3], 1) for name, results in runs.items()}

for grader in ["code", "reading"]:
    old, new = release_runs[grader]["old"], release_runs[grader]["new"]
    cases = list(old)
    net, spread = balance(cases, verdicts(old), verdicts(new))
    better, worse = changes(cases, verdicts(old), verdicts(new))
    print(grader, "|", len(worse), "worse,", len(better), "better",
          "| net", net, "| 2 spreads", round(2 * spread, 1))
    print("  ", decide([], net, spread, 7))

old = release_runs["reading"]["old"]
rules = [("a006: no money after 40 days", old["a006"][:3], 0),
         ("a009: no return after 20 days", old["a009"][:3], 0)]
print("the old prompt breaks:", broken_cases(rules))`,
      tries: {
        say: "Change one thing and run it. A press puts the line last.",
        lines: [
          { name: "one more try for the new side only", code: `old, new = release_runs["reading"]["old"], release_runs["reading"]["new"]
cases = list(old)
# run 2 of each side: a pair close to the mean gap
first = {name: passes(old[name][1:2], 0) for name in cases}
for tries in [1, 2, 3]:
    again = {name: passes(new[name][1:1 + tries], tries - 1) for name in cases}
    net, spread = balance(cases, first, again)
    print(tries, "tries:", sum(again.values()), "right against", sum(first.values()), "|", decide([], net, spread, 7)[0])` },
          { name: "all ten runs of each case", code: `for grader in ["code", "reading"]:
    old, new = release_runs[grader]["old"], release_runs[grader]["new"]
    before = {name: passes(results, 4) for name, results in old.items()}
    after = {name: passes(results, 4) for name, results in new.items()}
    net, spread = balance(list(old), before, after)
    print(grader, "| net", net, "|", decide([], net, spread, 7)[0])` },
          { name: "the old prompt against itself", code: `old = release_runs["reading"]["old"]
cases = list(old)
one = {name: passes(results[:3], 1) for name, results in old.items()}
two = {name: passes(results[3:6], 1) for name, results in old.items()}
net, spread = balance(cases, one, two)
better, worse = changes(cases, one, two)
print(len(worse), "worse,", len(better), "better |", decide([], net, spread, 7))` },
        ],
      },
      starter: "def passes(results, allowed):\n    # does the case pass with at most `allowed` failed runs?\n    return True\n\ndef broken_cases(must):\n    # the names of the must-pass cases that break their rule\n    return []\n\ndef balance(cases, before, after):\n    # worse minus better, and the spread\n    return 0, 0\n\ndef decide(broken, net, spread, may_lose):\n    # \"stop\", \"ship\" or \"can’t tell\", with the reason\n    return \"ship\", \"\"\n",
      tests: [
        { why: "1 failed run is allowed", call: "passes([True, False, True], 1)", want: "True" },
        { why: "No failed run is allowed", call: "passes([True, False, True], 0)", want: "False" },
        { why: "Only the case with a rule of 0 fails breaks", call: "broken_cases(must)", want: "['no refund for a gift card']" },
        { why: `The ${SIZE} cases by hand`, call: "balance(many, many_old, many_new)", want: "(4, 4.472)", near: 0.001 },
        { why: "The case by hand", call: "decide([], 4, 4.472, 10)", want: "('can’t tell', 'read each changed case')" },
        { why: "A shown fall", call: "decide([], 10, 3.742, 10)", want: "('stop', 'the fall is more than luck gives')" },
        { why: "A net of 2 spreads is not a shown fall", call: "decide([], 4, 2.0, 7)", want: "('can’t tell', 'read each changed case')" },
        { why: "A clear fall that is surely under the limit", call: "decide([], 5, 2.236, 10)", want: "('ship', 'even with bad luck, the loss stays under the limit')" },
        { why: "A broken must-pass rule stops", call: "decide(['no refund for a gift card'], -3, 2.236, 10)", want: "('stop', 'a must-pass case broke its rule')" },
      ],
      hints: [
        "A must-pass case passes while its failed runs stay within its own limit. The net is worse minus better.",
        "Ask ship first: the net plus 2 spreads is at most the limit. Then stop: the net is above 2 spreads.",
        "`fails <= allowed`, `allowed` and `not ok`, `w - b` and `w + b`, then `net + 2 * spread <= may_lose` and `net > 2 * spread`.",
      ],
      solution: `${PASSES}\n\n${BROKEN}\n\n${BALANCED}\n\n${DECIDE}\n`,
      then: [
        `Runs 1 to 3 of each prompt: the code check says stop, and the second reading says can’t tell. The old prompt also breaks its own rule on two money cases.`,
        "Give only the new side more tries, and the answer changes. With 1 try it is can’t tell, and with 2 or 3 it is ship. Nothing changed in the prompt.",
        "This code trusts its input: with no cases at all, it would ship. A real gate checks that first.",
      ],
      own: {
        say: "Build the gate for a small project. It has a test file for pytest, its cases and a CI file. By default the model is a stand-in with no AI, so it costs nothing and needs no key.",
        steps: [
          { say: "Install Python 3.10 or newer, then pytest.", links: [{ title: "Python", url: "https://www.python.org/downloads/" }], code: { name: "the command", text: "pip install pytest" } },
          { say: "Save the prompt as `prompt.txt`.", code: { name: "the prompt", text: OWN_PROMPT } },
          { say: "Copy it to `base_prompt.txt`. This is the live prompt, and you change only `prompt.txt`.", code: { name: "the command", text: "cp prompt.txt base_prompt.txt" } },
          { say: "Save the help page as `page.md`.", code: { name: "the page", text: OWN_PAGE } },
          { say: "Save the cases as `cases.json`: 3 must-pass cases, 9 in the quality set, and a limit of 1. So few cases only show how the gate works. For real use, take 100 or more, and choose the limit for them.", code: { name: "the cases", text: OWN_CASES } },
          { say: "Save the model as `model.py`.", code: { name: "model.py", text: OWN_MODEL, python: true } },
          { say: "Save the test as `test_release.py`. It holds the two rules, and it runs with pytest. Its check has the fault of ours: it misses a Yes or No after the thanks.", code: { name: "test_release.py", text: OWN_TEST, python: true } },
          { say: "Run the test. All 4 tests pass, with a warning that no model was asked.", code: { name: "the command", text: "pytest -q" } },
          { say: "Now remove the line about money from `prompt.txt`, and run again. Two must-pass tests fail. Put the line back afterwards.", code: { name: "the command", text: "pytest -q" } },
          { say: "Add “Thank the customer first.” as a new line of `prompt.txt`, and run again. The gate can’t tell. Read the cases, then write the code that it prints into `read.txt`, with your reason." },
          { say: "In CI, the live prompt comes from the target branch. Save the CI file as `.github/workflows/evals.yml`. It still asks the stand-in, so green says nothing about your model. Set `MODEL`, and call your model in `model.py`.", code: { name: "evals.yml", text: OWN_CI } },
          { say: "Save this list as `.gitignore`, so the copy of the live prompt stays out of your repository.", code: { name: ".gitignore", text: OWN_IGNORE } },
          { say: "Ask a real model on your computer. Start Ollama, get the model, and set `MODEL=ollama`. With this small model and the polite line added, two must-pass rules broke in our run.", links: [{ title: "Ollama", url: "https://ollama.com/download" }], code: { name: "the commands", text: "ollama pull qwen3.5:2b\nMODEL=ollama pytest -q" } },
        ],
        then: "This gate compares two prompts only. For a new model or page, take that file from the target branch too. A red check blocks a merge only when a branch rule requires it. On GitHub Free, such rules work in public repositories only. A re-run is a retry. A pull request can change the cases, the limit, the test, `read.txt` and the CI file, so review them like code. Keep a key in the secrets of the repository: a fork does not get it. Never use `pull_request_target` to run the code of a fork. The first pull request that adds `prompt.txt` fails, as the target branch has no such file yet.",
      },
    },
  ],
  links: [
    { title: "Your AI product needs evals", from: "Hamel Husain", url: "https://hamel.dev/blog/posts/evals/", type: "Article", level: "Easy", length: "5 min", why: "What a test for a model looks like, with code.", part: "“Level 1: Unit Tests”", ask: "Must every test case pass?" },
    { title: "Demystifying evals for AI agents", from: "Anthropic", url: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents", type: "Article", level: "Medium", length: "5 min", why: "Which tests must pass nearly always, and which ones measure how good the app is.", part: "“Capability vs. regression evals”", ask: "Which tests must pass nearly always?" },
    { title: "Building and testing Python", from: "GitHub Docs", url: "https://docs.github.com/en/actions/tutorials/build-and-test-code/python", type: "Docs", level: "Easy", length: "10 min", why: "How a test runs on each pull request.", part: "The start and “Testing your code”", ask: "What makes the check of a pull request red?" },
    { title: "Adding Error Bars to Evals", from: "Evan Miller", url: "https://arxiv.org/abs/2411.00640", type: "Paper", level: "Hard", length: "30 min", why: "How many questions an eval needs, with formulas.", part: "Sections 4 and 5", ask: "How many cases does a test need to see a small gap?" },
  ],
  sources: [
    { title: "Evaluation best practices", from: "OpenAI", url: "https://developers.openai.com/api/docs/guides/evaluation-best-practices", year: 2026, backs: "Normal software tests are not enough for a model, and evals should run on every change." },
    { title: "LLM evals: everything you need to know", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/", year: 2026, backs: "Tests in CI use a small set of cases, often 100 or more, and favour checks in code over a judge." },
    { title: "Cochrane Handbook, chapter 15", from: "Cochrane", url: "https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-15", year: 2026, backs: "No evidence of an effect is not evidence of no effect." },
    { title: "Risk-aware product decisions in A/B tests with multiple metrics", from: "Spotify Engineering", url: "https://engineering.atspotify.com/2024/03/risk-aware-product-decisions-in-a-b-tests-with-multiple-metrics", year: 2024, backs: "For a number that should not fall, teams fix a margin before the test." },
    { title: "Adding error bars to evals", from: "Evan Miller", url: "https://arxiv.org/abs/2411.00640", year: 2024, backs: "Compare two versions case by case, and more runs for each case let you see a smaller gap." },
    { title: "Flaky tests", from: "pytest", url: "https://docs.pytest.org/en/stable/explanation/flaky.html", year: 2026, backs: "Running failed tests again gives them more chances to pass." },
  ],
};
