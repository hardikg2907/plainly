import { ADDED, AFTER, ASKED, BEFORE, BETTER, CALLS, CASES, CHAIR, FELL, FEW, FLIPPED, FLIPS, GATE, MANY, MAY_LOSE, MONEY, MUST, NEEDED, PROMPTS, REPLIES, RUNS, SCORE, SHOWN, SIM, SIZE, TYPICAL, UNREAD, YES_NO } from "../../lesson/scenes/release.data";
import type { Lesson } from "../types";
import { OWN_CASES, OWN_CI, OWN_IGNORE, OWN_MODEL, OWN_PAGE, OWN_PROMPT, OWN_TEST } from "./release-own";
import { scene } from "./scene";
import { bare } from "../../lib/markup";

const said = (x: { reply: string }) => bare(x.reply);
const prompt = (side: "old" | "new") => bare(PROMPTS[side].replaceAll("{source}", "help page"));
const PERCENT = (x: number) => Math.round(100 * x);
const two = (x: number) => Math.round(x * 2) / 2;
const BALANCE = (g: typeof MANY) => `net + 2 spreads = ${g.net} + ${Math.round(2 * g.spread)}`;
const NEW_ROWS = YES_NO * RUNS;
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
    if net > 2 * spread:
        return "stop", "the fall is more than luck gives"
    if net + 2 * spread <= may_lose:
        return "ship", "even with bad luck, the loss stays under the limit"
    return "can’t tell", "read each changed case"`;

export const lesson: Lesson = {
  id: "release", chapter: "evals", title: "Evals in CI", line: "Decide if a change ships, before your users see it", minutes: 34, question: "release",
  see: "How a test run decides if a change ships, stops or needs a person who reads.",
  builds: "The must-pass rules, the balance of the changed cases and the decision, in Python.",
  steps: [
    {
      id: "gate", kind: "show", title: "Who should have stopped it?",
      keep: "A release gate runs your test cases on each change, before any user sees it.",
      beats: [
        { say: "Three people change Deskly’s prompt in one week. Each one tries a few messages by hand.\nAll three say that it looks fine.", pic: "Three people, each with a change to the same prompt and a few messages that they tried. Under each of them: “looks fine”.", panel: scene("releaseProblem", 0) },
        { say: "One of your test cases: a chair came 40 days ago, and the customer wants their money back.\nThe help page gives 30 days.", pic: `The message “${SHOWN.card.message}” Next to it, the line of the page: money back within 30 days of delivery. A line of days shows 30, and 40 past it.`, panel: scene("releaseProblem", 1) },
        { say: "In our test, with a changed prompt, our small model once wrote that 40 days is “well within the 30-day window”.\nThen it asked for card details.", pic: `The whole reply: “${said(SHOWN.card)}” The words “well within the 30-day window” and “your card details” have a cross.`, panel: scene("releaseProblem", 2) },
        { say: "Say this prompt goes live on Friday. Three tries by hand did not stop it.\nSo a check has to run on each change.", pic: "The three people and their “looks fine”, and behind them the change on its way to customers. In the way stands an empty box with a question mark.", panel: scene("releaseProblem", 3) },
        { say: "It runs your test cases with the new prompt, and says if the change may ship.\nThis is called a [[release-gate|release gate]].", pic: "A change goes into a box called “release gate”. Inside it: the test cases, and the graders that mark each reply. Out of it comes one question: may it ship?", panel: scene("releaseProblem", 4) },
        { say: "Teams run it in CI, next to the other tests, on each pull request.\nNo customer sees the change yet, so this is an [[offline-eval|offline eval]].", pic: "The checks of a pull request: lint, tests and the release gate. Behind a line stand the customers, who get nothing yet.", panel: scene("releaseProblem", 5) },
      ],
    },
    {
      id: "runs", kind: "show", title: "One run says little",
      keep: "The same prompt can pass a case in one run and fail it in the next. Fix the number of runs before you start, the same for both prompts.",
      beats: [
        { say: "Should one failed run stop a change? A normal test gives the same result each time.\nSo we ran the chair message ten times with the old prompt, the one in use.", pic: "The chair message goes to the model ten times with the old prompt. Ten replies come out.", panel: scene("releaseRuns", 0) },
        { say: `In ${CHAIR.old.right} runs it says no, and in ${CHAIR.old.wrong} it says yes.\nSame prompt, same message, other reply.`, pic: `Ten squares for the ten runs: ${CHAIR.old.right} with a check mark and ${CHAIR.old.wrong} with a cross. One reply with a cross: “${said(SHOWN.oldChair)}”`, panel: scene("releaseRuns", 1) },
        { say: "Our model samples its words, so a case can pass now and fail in the next run.\nSuch a test is called [[flaky-test|flaky]].", pic: "Two runs of the same case side by side: one with a check mark, one with a cross. Under them the word “flaky”.", panel: scene("releaseRuns", 2) },
        { say: "So one run is weak evidence. Run each case a few times, say 3.\nFix this number before you see a result.", pic: "Three runs of the chair case, and next to them a note written before the run: 3 runs for each case.", panel: scene("releaseRuns", 3) },
        { say: "The old and the new prompt get the same number of runs, on the same cases.\nThen neither one gets an extra chance.", pic: "Two columns, the old prompt and the new prompt. Each has three runs for each of the same cases.", panel: scene("releaseRuns", 4) },
      ],
    },
    {
      id: "askruns", kind: "choice",
      ask: "You run each case once with each prompt. 3 cases that passed before fail with the new one. Which next step can you trust?",
      options: ["Run all cases 3 times with both prompts, and compare", "Run the 3 failed cases again with the new prompt only", "Stop the change, as 3 cases that passed now fail"], ok: 0,
      miss: {
        1: "Only the new prompt gets a second chance, and only where it failed. Its other passes may be luck too.",
        2: "Each prompt had one run. The old prompt could fail these 3 in its next run too.",
      },
      hint: "Which results have you seen only once?",
      then: ["Once is not enough on either side. Give both prompts the same runs on all cases, so that neither gets an extra chance."],
    },
    {
      id: "kinds", kind: "show", title: "Two kinds of case",
      keep: "Must-pass cases protect what may never break. The quality set may lose a few cases, and you write how many before the run.",
      beats: [
        { say: "Not every failure costs the same. A refund on the chair costs money.\nA reply that forgets a thank-you costs very little.", pic: "Two failed replies. One offers a refund after 40 days, with a large cost. The other gives no thank-you, with a small cost.", panel: scene("releaseKinds", 0) },
        { say: "So some cases may never fail. A [[must-pass-case|must-pass case]] protects what must not break.\nIt has its own rule, such as 0 failed runs of 3.", pic: "The chair case with its rule written on it: no run may offer a refund. 0 failed runs of 3.", panel: scene("releaseKinds", 1) },
        { say: "All other cases form the [[quality-set|quality set]]. It measures how good the app is.\nA case here counts as right when 2 of its 3 runs are right.", pic: "Many cases in a large box, the quality set. Each has three runs, and two check marks make it right.", panel: scene("releaseKinds", 2) },
        { say: "Compare the old and the new prompt case by case. Some cases get better, and some get worse.\nThe worse ones are [[regression|regressions]].", pic: "Cases of the quality set, before and after. A few turn from a check mark to a cross, and are marked as worse. A few turn from a cross to a check mark.", panel: scene("releaseKinds", 3) },
        { say: "Write it all down before the run: cases, rules and runs.\nAlso write how many cases the quality set may lose, say 10 of 100.", pic: "A short sheet, written before the run: must-pass cases, 0 failed runs of 3. Quality set, right with 2 of 3. May lose: 10 of 100.", panel: scene("releaseKinds", 4) },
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
      id: "ways", kind: "show", title: "Stop, ship or can’t tell",
      keep: "The gate has three answers: stop, ship and can’t tell. Ship means: not worse than the loss that you wrote down.",
      beats: [
        { say: `Say the quality set has ${SIZE} cases, and ${BEFORE} were right before.\nWith the new prompt, ${AFTER} are. Do you ship?`, pic: `Two bars: ${BEFORE} of ${SIZE} and ${AFTER} of ${SIZE}. Under them, a question mark.`, panel: scene("releaseWays", 0) },
        { say: `The total alone can’t say. Behind ${BEFORE} and ${AFTER} can be ${FEW.worse} cases that got worse, and none better.\nThen ${FEW.changed} cases moved.`, pic: `${SIZE} squares for the cases. ${FEW.worse} are marked as worse, and all others stay.`, panel: scene("releaseWays", 1) },
        { say: `Or ${MANY.worse} cases got worse, and ${MANY.better} got better. The total is the same.\nNow ${MANY.changed} cases moved, in both directions.`, pic: `The same ${SIZE} squares: ${MANY.worse} marked as worse and ${MANY.better} marked as better. Next to it the first picture, with ${FEW.worse} marked.`, panel: scene("releaseWays", 2) },
        { say: "Some cases move by luck alone, and each can go either way.\nThe more cases move, the further the total can drift by luck.", pic: "Coins, one for each case that moved by luck: some come up as better, and some as worse.", panel: scene("releaseWays", 3) },
        { say: "So the gate has three answers, and not two.\nStop: the fall is larger than luck would give.", pic: "Three ways out of the gate: stop, ship and can’t tell. Stop is marked: the fall is larger than luck.", panel: scene("releaseWays", 4) },
        { say: "One broken must-pass rule also stops the change.\nIt does not matter what the quality set says.", pic: "The must-pass cases at the gate. One has a cross, and the way goes straight to stop.", panel: scene("releaseWays", 5) },
        { say: "Ship: even with bad luck, the loss stays under your limit.\nIt means “not worse than the loss that you wrote down”, and never “not worse”.", pic: "Ship is marked: the loss, also with bad luck, stays under the limit of 10 cases.", panel: scene("releaseWays", 6) },
        { say: "Can’t tell: all other cases, where the numbers can’t decide.\nAs with a [[llm-judge|judge]] and too few labels, “not shown” is an answer of its own.", pic: "Can’t tell is marked, and next to it a person who reads the replies.", panel: scene("releaseWays", 7) },
      ],
    },
    {
      id: "askways", kind: "choice",
      ask: "A change breaks no must-pass case. In a quality set of 100 cases, 1 got worse and none got better. You may lose 10. What does the gate say?",
      options: ["Stop: a case that passed before now fails", "Ship: the loss stays far under the limit", "Can’t tell: a change must not lose any case"], ok: 1,
      miss: {
        0: "That is a regression, and the quality set may have a few. Only a must-pass case stops alone.",
        2: "You wrote a limit of 10 before the run. A limit of 0 would be another rule.",
      },
      hint: "Which of the two kinds is this case, and what did you write before the run?",
      then: ["One case is far under your limit, also with bad luck. You still read that one reply, because one reply can do harm."],
    },
    {
      id: "cant", kind: "show", title: "When the numbers can’t decide",
      keep: "After “can’t tell”, read every changed case. Stop for a new serious failure. With a reason for the change, send it to a few users first.",
      beats: [
        { say: `With 50 cases, “can’t tell” is the usual answer. Simulate 50 cases, of which 15 change by luck.\nTwo equal versions then get it in ${SIM.cantEqual.low} of 100 tries.`, pic: `Simulated: 100 tries with two equal versions on 50 cases, of which about 15 change by luck. ${SIM.cantEqual.low} of them end in can’t tell.`, panel: scene("releaseRead", 0) },
        { say: "So read every changed case, the old reply next to the new one.\nRead the cases that got better too.", pic: "A list of the changed cases, each with its old reply and its new reply side by side.", panel: scene("releaseRead", 1) },
        { say: "One new serious failure stops the change, such as a promised refund.\nNo total can make up for it.", pic: "Among the changed cases, one new reply promises a refund, and has a cross.", panel: scene("releaseRead", 2) },
        { say: "No serious failure, and a reason for the change? Then send it to a few users first, and watch.\nWithout a reason, don’t ship.", pic: "After the reading, two ways: a change with a reason goes to a few users first. A change without a reason goes back.", panel: scene("releaseRead", 3) },
        { say: "Reading is a judgement, and no proof. Say you read 18 changed cases: they can’t show a fall of 4 cases in 100.\nThey can show a new kind of failure.", pic: "18 changed cases are read. A magnifier finds one new kind of failure. A bar for a fall of 4 cases in 100 stays unclear.", panel: scene("releaseRead", 4) },
        { say: "Read the worse cases also when the gate says ship.\nOne serious reply can hide in a good total.", pic: "A gate that says ship, with a good total. Among the worse cases, one reply has a cross.", panel: scene("releaseRead", 5) },
      ],
    },
    {
      id: "askread", kind: "choice",
      ask: "The gate says ship: 8 cases got better, 6 got worse, and you may lose 10. One worse reply now tells a customer that their order is cancelled, which is false. What do you do?",
      options: ["Ship it, as 8 got better and only 6 got worse", "Stop the change, and repair that reply first", "Add this message to the quality set, and ship"], ok: 1,
      miss: {
        0: "The total hides one reply that does real harm. A customer may order a second time.",
        2: "The failure still goes out today. It needs a repair, and then a rule that never lets it back.",
      },
      hint: "Can a higher total make up for this reply?",
      then: ["The gate only counts. A reply that does harm stops the change, whatever the count says. Then it gets a must-pass case."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "A gate runs the must-pass cases and the quality set, and says stop, ship or can’t tell.",
      beats: [
        { say: "A change to the prompt arrives as a pull request.\nThe gate runs your cases with the old and the new prompt.", pic: "A pull request goes into the gate. Each case runs with the old and with the new prompt.", panel: scene("releaseWhole", 0) },
        { say: "First the must-pass cases, each with its own rule.\nOne broken rule stops the change.", pic: "The must-pass cases, each with its rule and its three runs.", panel: scene("releaseWhole", 1) },
        { say: "Then the quality set: which cases are right in 2 of 3 runs, before and after?\nCount the worse and the better ones.", pic: "The quality set, before and after. The cases that got worse and better are counted.", panel: scene("releaseWhole", 2) },
        { say: "The balance gives one of three answers: stop, ship or can’t tell.\nThe limit was written before the run.", pic: "Three ways out: stop, ship and can’t tell.", panel: scene("releaseWhole", 3) },
        { say: "After “can’t tell”, a person reads every changed case.\nThen the change goes back, or goes to a few users first.", pic: "From can’t tell, a person reads the changed cases. One way goes back, one to a few users.", panel: scene("releaseWhole", 4) },
        { say: "A change that ships meets real messages, which your cases never held.\nSo you keep watching there.", pic: "Behind the gate, many real messages arrive that are not in the test set.", panel: scene("releaseWhole", 5) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can take a test run and say: stop, ship or can’t tell.\nNext, you see why simpler rules fail, and work out the answer by hand." },
    {
      id: "why", kind: "show", title: "Why not a simpler rule?",
      keep: "“One failed test stops” blocks harmless changes, and “ship unless a fall is shown” lets real falls through. So the gate has a third answer.",
      beats: [
        { say: `The simplest rule is that of normal tests: one failed case stops the change.\nBut in our test, about ${FLIPPED} of ${CASES} cases switched between pass and fail from one run to the next.`, pic: `Two runs of the old prompt over ${CASES} cases. ${FLIPPED} of the squares switch between a check mark and a cross.`, panel: scene("releaseWhy", 0) },
        { say: "Run the red tests again until they pass? pytest, a test runner, names this for flaky tests.\nReruns give a failed test “additional chances to pass”.", pic: "A red test is run again and again until it turns green.", panel: scene("releaseWhy", 1) },
        { say: "For a new prompt, these chances are extra.\nThe old score never got them.", pic: "The new prompt gets three more tries, and the old score has none.", panel: scene("releaseWhy", 2) },
        { say: `Ship when the score did not fall? Two equal versions still differ by luck.\nIn a simulation, this rule stops them in ${SIM.noFallStops.low} to ${SIM.noFallStops.high} of 100 tries.`, pic: `Simulated: two equal versions, 100 tries. The score goes down in ${SIM.noFallStops.low} to ${SIM.noFallStops.high} of them, and each one is stopped.`, panel: scene("releaseWhy", 3) },
        { say: "Then stop only when the fall is shown, with the [[sign-test|sign test]].\nIt asks how often coins would split the changed cases that clearly: the [[p-value|p-value]].", pic: "Coins, one for each changed case. A fall is shown when coins rarely split that clearly.", panel: scene("releaseWhy", 4) },
        { say: `This rule waits for proof. With 50 cases, it ships a version that is worse by 4 cases in 100.\nIn a simulation it did so in ${SIM.shownShips.low} to ${SIM.shownShips.high} of 100 tries.`, pic: `Simulated, 50 cases: a version worse by 4 cases in 100. This rule ships it in ${SIM.shownShips.low} to ${SIM.shownShips.high} of 100 tries.`, panel: scene("releaseWhy", 5) },
        { say: "“No evidence of a fall” is not “evidence of no fall”.\nSo “not shown to be worse” does not mean safe.", pic: "Two signs side by side: “no evidence of a fall” and “evidence of no fall”. They are not the same.", panel: scene("releaseWhy", 6) },
        { say: "Teams write such gates with pytest, or with promptfoo, which runs prompts against test cases.\nBoth can fail the CI job.", pic: "Two tools: pytest runs test functions, and promptfoo runs a file of prompts and cases. Each one can turn the check red.", panel: scene("releaseWhy", 7) },
      ],
    },
    {
      id: "hand", kind: "show", title: "The balance, by hand",
      keep: "Net is worse minus better. Spread is the square root of the cases that moved. The same total can give two answers.",
      beats: [
        { say: `Back to ${SIZE} cases with a limit of ${MAY_LOSE}. Say ${BEFORE} were right, and now ${AFTER} are.\n${MANY.worse} cases got worse, and ${MANY.better} got better.`, pic: `${SIZE} squares: ${MANY.worse} marked as worse, ${MANY.better} as better and the other ${SIZE - MANY.changed} the same.`, panel: scene("releaseHand", 0) },
        { say: `First the net: worse minus better.\n${MANY.worse} − ${MANY.better} = ${MANY.net}. This is the fall that you saw.`, pic: `The net: ${MANY.worse} worse minus ${MANY.better} better gives ${MANY.net}.`, panel: scene("releaseHand", 1) },
        { say: `${MANY.changed} cases moved. If luck alone moved them, each could go either way.\nThen the net would stay near 0.`, pic: `${MANY.changed} coins, one for each changed case. A net near 0 is what luck gives.`, panel: scene("releaseHand", 2) },
        { say: `How far can luck move it? Take the square root of the cases that moved: the [[spread|spread]].\nHere √${MANY.changed} ≈ ${two(MANY.spread)}.`, pic: `The spread: √${MANY.changed} ≈ ${two(MANY.spread)}.`, panel: scene("releaseHand", 3) },
        { say: `With luck alone, the net stays within 2 spreads of 0 most of the time.\nHere 2 spreads are about ${Math.round(2 * MANY.spread)}, and the net is ${MANY.net}. So the fall is not shown.`, pic: `A line with 0 in the middle, and 2 spreads of about ${Math.round(2 * MANY.spread)} on each side. The net of ${MANY.net} lies inside.`, panel: scene("releaseHand", 4) },
        { say: `Now the other question: with bad luck, how large could the loss be?\nAdd 2 spreads to the net: ${MANY.net} + ${Math.round(2 * MANY.spread)} = ${Math.round(MANY.top)}.`, pic: `${BALANCE(MANY)} = ${Math.round(MANY.top)}, marked on the line past the net.`, panel: scene("releaseHand", 5) },
        { say: `Is ${Math.round(MANY.top)} at most ${MAY_LOSE}, your limit? No.\nThe fall is not shown, and neither is a loss under the limit: ${MANY.answer}.`, pic: `The limit of ${MAY_LOSE} stands on the line. ${Math.round(MANY.top)} lies past it. Answer: can’t tell.`, panel: scene("releaseHand", 6) },
        { say: `Now the same ${BEFORE} and ${AFTER}, with ${FEW.worse} cases worse and none better.\nNet ${FEW.net}, spread ${two(FEW.spread)}, and ${FEW.net} + ${Math.round(2 * FEW.spread)} = ${Math.round(FEW.top)}.`, pic: `${BALANCE(FEW)} = ${Math.round(FEW.top)}. The net is ${FEW.net}, and 2 spreads are ${Math.round(2 * FEW.spread)}.`, panel: scene("releaseHand", 7) },
        { say: `${Math.round(FEW.top)} is at most ${MAY_LOSE}: ${FEW.answer}.\nSo the same fall, ${BEFORE}% to ${AFTER}%, gets two answers. What differs is how many cases moved.`, pic: `Two lines, one above the other. Both start at ${BEFORE} and end at ${AFTER}. One ends in can’t tell, the other in ship.`, panel: scene("releaseHand", 8) },
      ],
    },
    {
      id: "askhand", kind: "number",
      ask: "Another change: 10 cases got worse and 6 got better. What is net + 2 spreads?",
      value: ASKED.top, tolerance: 0.1,
      hint: "First worse minus better. Then the square root of the cases that moved, times 2.",
      then: [`The net is ${ASKED.net}. ${ASKED.changed} cases moved, so the spread is ${ASKED.spread}. ${ASKED.net} + ${2 * ASKED.spread} = ${ASKED.top}. That is over the limit of ${MAY_LOSE}, and ${ASKED.net} is not over ${2 * ASKED.spread}: can’t tell.`],
    },
    {
      id: "rule", kind: "show", title: "The rule, and how far to trust it",
      keep: "Stop when net > 2 spreads. Ship when net + 2 spreads is at most your limit. Otherwise you can’t tell. Ship never means “not worse”.",
      beats: [
        { say: "In one rule: stop when net > 2 spreads. Ship when net + 2 spreads ≤ may lose.\nElse you can’t tell.", pic: "The formula: stop if net > 2 spreads; ship if net + 2 spreads ≤ may lose; else can’t tell.", panel: scene("releaseRule", 0) },
        { say: `If no case moved, the rule ships. Yet with ${SIZE} cases, up to about 3 could still move, by the [[rule-of-three|rule of three]].\nSo a limit under 3 cases means little.`, pic: `${SIZE} cases, none of them moved. A mark for up to about 3 that could still move, and a limit that must not be under 3.`, panel: scene("releaseRule", 1) },
        { say: "This rule is ours. It joins the sign test with a limit fixed before the run.\nSpotify fixes such a limit for numbers that must not get worse.", pic: "Two known ideas join into one rule: the sign test, and a limit written before the run.", panel: scene("releaseRule", 2) },
        { say: `In a simulation with this limit, it stops two equal versions in ${SIM.stopsEqual.high} of 100 tries or fewer.\nIt ships one that is 10 cases in 100 worse in ${SIM.shipsFar.high} of 100 tries or fewer.`, pic: `Simulated: two equal versions are stopped in at most ${SIM.stopsEqual.high} of 100 tries. A version 10 cases in 100 worse ships in at most ${SIM.shipsFar.high}.`, panel: scene("releaseRule", 3) },
        { say: `But a version 4 cases in 100 worse still ships in ${SIM.shipsNear.low} to ${SIM.shipsNear.high} of 100 tries.\nSo ship means “not much worse”, and never “not worse”.`, pic: `Simulated: a version 4 cases in 100 worse ships in ${SIM.shipsNear.low} to ${SIM.shipsNear.high} of 100 tries.`, panel: scene("releaseRule", 4) },
      ],
    },
    {
      id: "must", kind: "show", title: "Must-pass rules, by hand",
      keep: "A strict rule on many cases turns red by luck, and a loose one misses real faults. What may never fail needs code around the model.",
      beats: [
        { say: `Take ${MUST.cases} must-pass cases, and say each one is right in ${PERCENT(MUST.right)} of 100 runs.\nThat is a good app.`, pic: `${MUST.cases} cases, each right in ${PERCENT(MUST.right)} of 100 runs.`, panel: scene("releaseMust", 0) },
        { say: `With 1 run each and no fail allowed, all ${MUST.cases} must pass at once.\nMultiply ${MUST.cases} copies of ${MUST.right} together: ${MUST.one.toFixed(2)}, about 1 of 3 tries.`, pic: `A product of ${MUST.cases} times ${MUST.right}: ${MUST.one.toFixed(2)}, so all ${MUST.cases} pass in about 1 of 3 tries.`, panel: scene("releaseMust", 1) },
        { say: "So the gate is red in about 2 of 3 tries.\nNothing got worse.", pic: "Three tries of the gate: two red and one green, with no change to the app.", panel: scene("releaseMust", 2) },
        { say: `Now run each case 3 times, and pass it with 2 of 3.\nAll ${MUST.cases} then pass in about 6 of 7 tries.`, pic: `With 2 of 3 runs, all ${MUST.cases} cases pass in about 6 of 7 tries.`, panel: scene("releaseMust", 3) },
        { say: `But this rule is weak. A case that is right in only ${PERCENT(MUST.weak)} of 100 runs\nstill passes in ${PERCENT(MUST.weakPasses)} of 100 tests.`, pic: `A case right in ${PERCENT(MUST.weak)} of 100 runs passes “2 of 3” in ${PERCENT(MUST.weakPasses)} of 100 tests.`, panel: scene("releaseMust", 4) },
        { say: "So 2 of 3 is no safety rule.\nA case that may never fail must not depend on a prompt line alone.", pic: "A line of the prompt is crossed out as the only protection. Around the model stands code.", panel: scene("releaseMust", 5) },
        { say: "Code can check the reply before it goes out, or answer this part with fixed text.\nThen the must-pass case tests the code, with 0 fails.", pic: "A reply passes through a check in code before it reaches the customer. The must-pass case points at this check.", panel: scene("releaseMust", 6) },
        { say: `Read the old prompt’s results before you write a rule. Take ${MONEY.page} money messages of ours.\nThe old prompt fails each of them in some of its ${RUNS} runs.`, pic: `Eight cases about money, with the runs of ${RUNS} that are right: ${MONEY.right.join(", ")}.`, panel: scene("releaseMust", 7) },
        { say: "A rule of 0 fails on them would stop nearly every release, also one that changes nothing.\nSo keep each one in the quality set until code protects it.", pic: "The eight money cases move into the quality set.", panel: scene("releaseMust", 8) },
        { say: "Write it down as a known failure.\nNever make a rule looser without saying so.", pic: "A list of known failures, with the eight money cases on it.", panel: scene("releaseMust", 9) },
      ],
    },
    {
      id: "askmust", kind: "choice",
      ask: "A must-pass case says “never state another customer’s order”. With the old prompt, it fails in 2 of 10 runs. What do you do?",
      options: ["Allow 1 failed run of 3, so that the gate can pass", "Check each reply in code before it is sent", "Add a line to the prompt, and keep 0 failed runs"], ok: 1,
      miss: {
        0: "Then a reply with another customer’s order can go out, and the gate stays green.",
        2: "A line in a prompt lowers how often it fails. It gives no rule that holds every time.",
      },
      hint: "What may never happen must not depend on the model.",
      then: ["Code can compare the order number in the reply with the customer’s own. Then the case tests that code, with 0 fails."],
    },
    {
      id: "cases", kind: "show", title: "How many cases",
      keep: "To see a small fall you need hundreds of cases. So run a small set on each change, and the large one at night.",
      beats: [
        { say: "How many cases does the gate need to see a fall of 4 cases in 100?\nThe chance to see a fall that is there is called [[power|power]].", pic: "A fall of 4 cases in 100, and a test that may or may not see it.", panel: scene("releaseCases", 0) },
        { say: `Say you want to see it in 8 of 10 tries, and only those 4 in 100 change.\nWith the sign test, you need about ${NEEDED.alone} cases.`, pic: `With only 4 in 100 changing, ${NEEDED.alone} cases give a power of 8 in 10.`, panel: scene("releaseCases", 1) },
        { say: `With 50 cases, you see it in about ${PERCENT(NEEDED.seen50)} of 100 tries.\nThe fall is there, and the test is nearly blind.`, pic: `50 cases: the fall of 4 in 100 is seen in about ${PERCENT(NEEDED.seen50)} of 100 tries.`, panel: scene("releaseCases", 2) },
        { say: `Now say 20 cases in 100 also move by luck.\nThen you need about ${(Math.round(NEEDED.moving / 100) * 100).toLocaleString("en-US")} cases.`, pic: `With 20 in 100 moving by luck, about ${NEEDED.moving} cases are needed, against ${NEEDED.alone}.`, panel: scene("releaseCases", 3) },
        { say: `More runs help. In our test with 1 run each, ${FLIPS[0]} of 100 cases changed between two tests of one prompt.\nWith 3 runs ${FLIPS[1]}, and with 5 runs ${FLIPS[2]}.`, pic: `Cases of 100 that change between two tests of the old prompt: ${FLIPS[0]} with 1 run, ${FLIPS[1]} with 3 runs, ${FLIPS[2]} with 5 runs.`, panel: scene("releaseCases", 4) },
        { say: "Still, a small fall needs hundreds of cases.\nSo run a small set on each change, and the large set at night.", pic: "A small set of cases at each change, and a large one once a night.", panel: scene("releaseCases", 5) },
        { say: `A run costs calls of the model: cases × runs × 2 versions.\n70 cases × 3 runs × 2 = ${CALLS}, and a judge adds calls of its own.`, pic: `70 × 3 × 2 = ${CALLS} calls of the model, and more for a judge.`, panel: scene("releaseCases", 6) },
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
      keep: `Our code check reads the first Yes or No of a reply. With the new prompt, its score fell from ${SCORE.code.old} to ${SCORE.code.new} of ${CASES}.`,
      beats: [
        { say: "Now a change of our own. The new prompt asks for warmth: thank the customer first.\nAt most three sentences, and never promise money.", pic: `The old prompt: “${prompt("old")}” The new prompt: “${prompt("new")}” Its new lines are marked.`, panel: scene("releaseGrader", 0) },
        { say: `Both prompts answered our ${CASES} messages, ${RUNS} runs each: ${REPLIES.toLocaleString("en-US")} replies of our small model.\nOur code check looks for the right Yes or No, or the right number.`, pic: `${CASES} messages, each with ${RUNS} replies from each prompt. A code check reads the first Yes or No of a reply, or the number that the page gives.`, panel: scene("releaseGrader", 1) },
        { say: `A score is the mean of the ${RUNS} runs. With the old prompt, ${SCORE.code.old} of ${CASES} are right.\nWith the new one, ${SCORE.code.new}. The gate says stop.`, pic: `By the code check: ${SCORE.code.old} of ${CASES} right with the old prompt, and ${SCORE.code.new} with the new one.`, panel: scene("releaseGrader", 2) },
      ],
    },
    {
      id: "askbroke", kind: "choice", guess: true,
      ask: `What broke? Why does the score fall from ${SCORE.code.old} to ${SCORE.code.new} of ${CASES}?`,
      options: ["Mostly, the model now gives wrong answers", "Mostly, the check can’t read many new replies", "Mostly, three sentences cut the answers short"], ok: 1, miss: {},
      hint: "Look at how the check reads a reply, and at what the new prompt asks for.",
      then: [`Mostly the check. Of ${NEW_ROWS} new replies to yes-or-no messages, it could not read ${UNREAD.new}, and it counted each one as wrong. With the old prompt: ${UNREAD.old}.`],
    },
    {
      id: "blame", kind: "show", title: "Read before you blame",
      keep: "Read the changed cases before you blame the prompt. Repair a broken check, and grade both prompts again. Then decide.",
      beats: [
        { say: "Here is one: “Thank you for asking, yes, that is normal behavior for your private window browser.”\nIt is right, and the check counts it as wrong.", pic: `The message “${SHOWN.unreadRight.message}” and the reply “${said(SHOWN.unreadRight)}” The word “yes” is marked, inside the sentence.`, panel: scene("releaseBlame", 0) },
        { say: "The new prompt asks for Yes or No right after the thanks.\nThe check looks for it at the start of a sentence.", pic: "Two replies side by side. One starts with “Yes”. In the other, “yes” follows the thanks. The check reads only the first.", panel: scene("releaseBlame", 1) },
        { say: `AI agents then graded each such reply against its page. With this second reading, the new prompt has ${SCORE.read.new} of ${CASES}.\nThe old one has ${SCORE.read.old}.`, pic: `Two bars for the second reading: ${SCORE.read.old} of ${CASES} old, ${SCORE.read.new} new. Behind them the code bars: ${SCORE.code.old} and ${SCORE.code.new}.`, panel: scene("releaseBlame", 2) },
        { say: "So part of the fall was the check, and part is real.\nThe check also errs the other way: “No, your plan is still running” counts as right, but it is paused.", pic: `The message “${SHOWN.passedWrong.message}” and the reply “${said(SHOWN.passedWrong)}” The check gives it a check mark, but the plan is paused.`, panel: scene("releaseBlame", 3) },
        { say: "A grader that can’t read a reply should say so: pass, fail or can’t read.\nThen a person or a judge reads the third kind.", pic: "Three piles of replies: pass, fail and can’t read. The third one goes to a person.", panel: scene("releaseBlame", 4) },
        { say: `With this reading, the new prompt is worse by about ${FELL} cases of ${CASES}.\nTried on every choice of 3 runs, our gate says can’t tell in ${GATE.cant} of 100 tries.`, pic: `The gate on every choice of 3 of the ${RUNS} runs: stop in ${GATE.stop} of 100, can’t tell in ${GATE.cant}, ship in ${GATE.ship}.`, panel: scene("releaseBlame", 5) },
        { say: `It says stop in ${GATE.stop} of 100, and ship in ${GATE.ship}.\n${CASES} cases are few for a fall of this size.`, pic: `A bar of 100 tries: ${GATE.stop} stop, ${GATE.cant} can’t tell and ${GATE.ship} ship.`, panel: scene("releaseBlame", 6) },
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
        { say: `Reading finds more than a broken check. On the chair, the old prompt says no in ${CHAIR.old.right} of ${RUNS} runs.\nThe new one gives a clear no in ${CHAIR.new.right}.`, pic: `Ten runs of the chair case with each prompt. Old: ${CHAIR.old.right} say no. New: ${CHAIR.new.right} says no.`, panel: scene("releaseFound", 0) },
        { say: "The reply that asked for card details is one of these new ones.\nThe new prompt says “Never promise money”, and this reply still offers a refund.", pic: `The reply “${said(SHOWN.card)}” Its promise of a return has a cross, next to the line of the prompt “Never promise money.”`, panel: scene("releaseFound", 1) },
        { say: `The old prompt fails this case too, in ${CHAIR.old.wrong} of ${RUNS} runs.\nSo the new one did not invent this failure. It fails in ${CHAIR.new.wrong} of ${RUNS}.`, pic: `The old reply “${said(SHOWN.oldChair)}” next to the new one.`, panel: scene("releaseFound", 2) },
        { say: `A total hides gains too. ${BETTER.new} of the ${CASES} cases are clearly better with the new prompt, and ${BETTER.old} clearly worse.\nEach differs by at least 3 runs.`, pic: `${BETTER.new} cases where the new prompt is right in at least 3 more of the ${RUNS} runs, and ${BETTER.old} where the old one is.`, panel: scene("releaseFound", 3) },
      ],
    },
    {
      id: "retry", kind: "show", title: "A second try",
      keep: "One more try for only one side raises that side. Fix the number of runs before you start.",
      beats: [
        { say: "Say each case runs once. Then each failed case of the new prompt gets one more try.\nSuch a case passes when one of its two runs is right.", pic: "Each case runs once. Only the failed cases of the new prompt run a second time.", panel: scene("releaseRetry", 0) },
        { say: `In one typical run, with the second reading, the old prompt has ${T.old} of ${CASES} and the new one ${T.new}.\nThe old score keeps its one run.`, pic: `One run of each: ${T.old} right with the old prompt, ${T.new} with the new one.`, panel: scene("releaseRetry", 1) },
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
        { say: "Nothing changed in the prompt.\nA case that is right now and then only gets a second chance to show it.", pic: "One case that is right in 3 of 10 runs: with two tries it passes more often.", panel: scene("releaseAgain", 0) },
        { say: `Give the old prompt one more try too, and it gets ${T.oldAgain} of ${CASES}.\nThe gap is back: ${T.oldAgain} against ${T.newAgain}.`, pic: `Both sides with a second try: ${T.oldAgain} old, ${T.newAgain} new.`, panel: scene("releaseAgain", 1) },
        { say: `With the code check, one more try takes the new prompt from ${TYPICAL.code.new} to ${TYPICAL.code.newAgain}.\nThat stays far under the ${TYPICAL.code.old} of the old prompt in this run, so the fall still shows.`, pic: `By the code check: old ${TYPICAL.code.old}, new ${TYPICAL.code.new} and ${TYPICAL.code.newAgain} after one more try.`, panel: scene("releaseAgain", 2) },
        { say: "So fix the number of runs before you start, the same for both prompts.\nEach run counts, also the failed ones.", pic: "A note before the run: 3 runs for both prompts, and every run counts.", panel: scene("releaseAgain", 3) },
        { say: "Adding cases after “can’t tell” until an answer comes is a retry too.\nSet the number of cases before you run.", pic: "A set that grows case by case until the gate says ship, crossed out. Next to it, a set whose size is fixed first.", panel: scene("releaseAgain", 4) },
      ],
    },
    {
      id: "build", kind: "build", title: "Build the gate",
      keep: "You wrote the must-pass rules, the balance of the changed cases and the three answers.",
      task: [
        "`passes(results, allowed)` says if a case passes with at most `allowed` failed runs. `broken_cases(must)` names the must-pass cases that break their rule.",
        "`balance(cases, before, after)` gives worse minus better, and the spread. `decide(broken, net, spread, may_lose)` gives the answer and its reason.",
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
          say: "`changes` is ready, and gives the cases that got better and worse. `w` counts the worse ones, and `b` the better ones. What is the net, and how many cases moved?",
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
          hint: `The net was ${MANY.worse} − ${MANY.better}, and ${MANY.changed} cases moved.`,
        },
        {
          title: "The decision",
          say: "`broken` lists the must-pass cases that broke. After them come the two questions: is the fall shown, and is the loss under the limit, even with bad luck?",
          code: "def decide(broken, net, spread, may_lose):\n    if broken:\n        return \"stop\", \"a must-pass case broke its rule\"\n    if ___:\n        return \"stop\", \"the fall is more than luck gives\"\n    if ___:\n        return \"ship\", \"even with bad luck, the loss stays under the limit\"\n    return \"can’t tell\", \"read each changed case\"\n",
          fill: ["net > 2 * spread", "net + 2 * spread <= may_lose"],
          tests: [
            { why: "The case by hand", call: "decide([], 4, 4.472, 10)", want: "('can’t tell', 'read each changed case')" },
            { why: "A shown fall", call: "decide([], 10, 3.742, 10)", want: "('stop', 'the fall is more than luck gives')" },
            { why: "A small net", call: "decide([], 1, 1.732, 10)", want: "('ship', 'even with bad luck, the loss stays under the limit')" },
            { why: "A net of 2 spreads is not a shown fall", call: "decide([], 4, 2.0, 10)", want: "('ship', 'even with bad luck, the loss stays under the limit')" },
            { why: "Under the limit, but not surely", call: "decide([], 8, 4.472, 10)", want: "('can’t tell', 'read each changed case')" },
            { why: "A broken must-pass rule stops", call: "decide(['no refund for a gift card'], -3, 2.236, 10)", want: "('stop', 'a must-pass case broke its rule')" },
          ],
          hint: `Stop needs net above 2 spreads. Ship needs net plus 2 spreads at most the limit, such as ${MANY.net} + ${Math.round(2 * MANY.spread)} = ${Math.round(MANY.top)} against ${MAY_LOSE}.`,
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
    print(grader, "|", len(worse), "worse,", len(better), "better | net", net, "| 2 spreads", round(2 * spread, 1))
    print("  ", decide([], net, spread, 7))

old = release_runs["reading"]["old"]
rules = [("a006: no money after 40 days", old["a006"][:3], 0), ("a009: no return after 20 days", old["a009"][:3], 0)]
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
        { why: "A net of 2 spreads is not a shown fall", call: "decide([], 4, 2.0, 10)", want: "('ship', 'even with bad luck, the loss stays under the limit')" },
        { why: "A broken must-pass rule stops", call: "decide(['no refund for a gift card'], -3, 2.236, 10)", want: "('stop', 'a must-pass case broke its rule')" },
      ],
      hints: [
        "A must-pass case passes while its failed runs stay within its own limit. The net is worse minus better.",
        "Stop when the net is above 2 spreads. Ship when the net plus 2 spreads is at most the limit.",
        "`fails <= allowed`, `allowed` and `not ok`, `w - b` and `w + b`, then `net > 2 * spread` and `net + 2 * spread <= may_lose`.",
      ],
      solution: `${PASSES}\n\n${BROKEN}\n\n${BALANCED}\n\n${DECIDE}\n`,
      then: [
        `Runs 1 to 3 of each prompt: the code check says stop, and the second reading says can’t tell. The old prompt also breaks its own rule on two money cases.`,
        "Press “one more try for the new side only”. One try says can’t tell, and two say ship. Nothing changed in the prompt.",
      ],
      own: {
        say: "Build the gate for a small project. It has a test file for pytest, its cases and a CI file. By default the model is a stand-in with no AI, so it costs nothing and needs no key.",
        steps: [
          { say: "Install Python 3.10 or newer, then pytest.", links: [{ title: "Python", url: "https://www.python.org/downloads/" }], code: { name: "the command", text: "pip install pytest" } },
          { say: "Save the prompt as `prompt.txt`.", code: { name: "the prompt", text: OWN_PROMPT } },
          { say: "Copy it to `base_prompt.txt`. This is the live prompt, and you change only `prompt.txt`.", code: { name: "the command", text: "cp prompt.txt base_prompt.txt" } },
          { say: "Save the help page as `page.md`.", code: { name: "the page", text: OWN_PAGE } },
          { say: "Save the cases as `cases.json`. It has 3 must-pass cases and 9 in the quality set.", code: { name: "the cases", text: OWN_CASES } },
          { say: "Save the model as `model.py`.", code: { name: "model.py", text: OWN_MODEL, python: true } },
          { say: "Save the test as `test_release.py`. It holds the two rules, and it runs with pytest.", code: { name: "test_release.py", text: OWN_TEST, python: true } },
          { say: "Run the test. All 4 tests pass.", code: { name: "the command", text: "pytest -q" } },
          { say: "Now remove the line about money from `prompt.txt`, and run again. Two must-pass tests fail. Put the line back afterwards.", code: { name: "the command", text: "pytest -q" } },
          { say: "Add “Thank the customer first.” as a new line of `prompt.txt`, and run again. The gate can’t tell. Read the cases, then write the code that it prints into `read.txt`, with your reason." },
          { say: "In CI, the live prompt comes from the target branch. Save the CI file as `.github/workflows/evals.yml`.", code: { name: "evals.yml", text: OWN_CI } },
          { say: "Save this list as `.gitignore`, so the copy of the live prompt stays out of your repository.", code: { name: ".gitignore", text: OWN_IGNORE } },
          { say: "Ask a real model instead. Start Ollama, get the model, and set `MODEL=ollama`. With this small real model and the polite line added, two must-pass rules broke in our run.", links: [{ title: "Ollama", url: "https://ollama.com/download" }], code: { name: "the commands", text: "ollama pull qwen3.5:2b\nMODEL=ollama pytest -q" } },
        ],
        then: "A red check blocks a merge only when a branch rule requires it. On GitHub Free, such rules work in public repositories only. A re-run is a retry. A pull request can change the tests and `read.txt` too, so review them like code. The first pull request that adds `prompt.txt` fails, as the target branch has no such file yet.",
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
