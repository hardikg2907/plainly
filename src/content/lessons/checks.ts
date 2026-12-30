import { ANY, BY_NAME, BY_PLANTED, CALLS, CHECKS as C, CLOSE, EXACT, FOLLOWED, FOUND, FOUND_LIVE, HAND, HIDDEN, HOURS, INPUT, IN_EUROS, LENGTHS, MODEL_EUROS, MOST_WORDS as MOST, N, OUTPUT, OUT_EUROS, PERSON_EUROS, PRICE, PROMISE_WORDS, REPAIR, SAY, SKIP_WORDS, UNREAD, ASKED, HANDS } from "../../lesson/scenes/checks.data";
import { RUBRIC } from "../../lesson/scenes/checks-rubric";
import { bare } from "../../lib/markup";
import type { Lesson } from "../types";
import { scene } from "./scene";

const { a047: CABLE, a097: MAT, a011: SWAP, a005: GIFT, a101: LAST, a069: CANCEL } = FOLLOWED;
const n = (x: number) => x.toLocaleString("en-US");
const curly = (text: string) => text.replace(/'/g, "’");
const WORDS = PROMISE_WORDS.map(curly).join(", ").replace(/\bi\b/g, "I");
const name = (label: string) => BY_NAME.find((x) => x.name === label)!;
const f2 = (x: number) => x.toFixed(2);
const WRONG = BY_PLANTED.find((x) => x.name === "another question")!;
const LOOKED_FOR = BY_PLANTED.length - (WRONG.found ? 0 : 1);
const word = (i: number) => ["no", "one", "two", "three", "four", "five", "six"][i] ?? String(i);
const Word = (i: number) => word(i)[0]!.toUpperCase() + word(i).slice(1);
const SLIPPED = bare(HIDDEN).split(". ").at(-1)!;
const NEW = REPAIR.other;
const DAY_REPLIES = C.days.applies.good;

const RUBRIC_WORDS = RUBRIC.map((r) => `${r[0]} Passes when: ${r[1]} Grader: ${r[2]!.toLowerCase()}. ${r[3]}.`).join(" ");

const pyList = (words: string[]) => `[${words.map((w) => `"${w}"`).join(", ")}]`;

const GIVEN = String.raw`import re

PROMISE_WORDS = ${pyList(PROMISE_WORDS)}
SKIP_WORDS = ${pyList(SKIP_WORDS)}

def has_any(text, words):
    # True when one of the words stands in the text as a whole word.
    return any(re.search(r"\b" + re.escape(word) + r"\b", text, re.I) for word in words)

def sentences(text):
    # Cuts after each . ! or ? and at each new line.
    return [s for s in re.split(r"(?<=[.!?])\s+|\n+", text) if s.strip()]
`;

const REFUND = "You can ask for your money back within 30 days of delivery.";
const DAYS_CHECK = "def days_check(named, allowed):\n    if not named:\n        return None\n    for number in named:\n        if number not in allowed:\n            return False\n    return True\n";
const PROMISE_CHECK = "def promise_check(reply, page):\n    new_words = []\n    for word in PROMISE_WORDS:\n        if not has_any(page, [word]):\n            new_words.append(word)\n    for sentence in sentences(reply):\n        if has_any(sentence, new_words) and not has_any(sentence, SKIP_WORDS):\n            return False\n    return True\n";
const FAILED = "def failed_checks(results):\n    failed = []\n    for name in results:\n        result = results[name]\n        if result == False:\n            failed.append(name)\n    return failed\n";
const SHARE = "def share_passed(results):\n    passed = 0\n    seen = 0\n    for result in results:\n        if result is not None:\n            seen += 1\n            if result:\n                passed += 1\n    return passed / seen\n";
const TEST = "def test_check(is_bad, results):\n    bad = good = caught = failed_good = 0\n    for bad_reply, result in zip(is_bad, results):\n        if bad_reply:\n            bad += 1\n            caught += result == False\n        else:\n            good += 1\n            failed_good += result == False\n    return caught / bad, failed_good / good\n";

const MAT_RESULTS = `{"days": False, "yesno": True, "promise": True, "length": False}`;
const TESTED = "test_check([True, True, True, True, False, False], [False, False, False, True, False, True])";

export const lesson: Lesson = {
  id: "checks", chapter: "evals", title: "Choosing a grader", line: "Test text that has no single right answer", minutes: 36, question: "checks",
  see: "How to split a reply into yes-or-no questions, pick a grader for each, and test that grader.",
  builds: "Checks in code for a reply, and the sums that test them, in Python.",
  steps: [
    {
      id: "exact", kind: "show", title: "No single right reply",
      keep: "A written reply has no single right text, and a reply that is close to a right one can still be wrong.",
      beats: [
        { say: "Your [[test-set|test set]] has a rule for each case, and a person grades each reply.\nAfter every change of the prompt, **somebody must grade them all again**.", pic: "A test set of cards, each with a message and a rule. A person with a pencil grades one reply after another. Then the prompt changes, and the pile of replies is ungraded again.", panel: scene("checksExact", 0) },
        { say: "Can a program do this instead? The obvious way: keep one good reply for each message.\nA new reply passes only when `reply == expected`. This is an **[[exact-match|exact match]]**.", pic: "A kept reply and a new reply, with a sign “equal?” between them.", panel: scene("checksExact", 1) },
        { say: `A customer asks how long a lamp’s cable is. We kept this reply: “${bare(EXACT.expected)}”\nThe same prompt, asked again with [[sampling|sampling]], gave: “${bare(EXACT.other)}”`, pic: `The message “${CABLE.message}” The kept reply: “${bare(EXACT.expected)}” A new reply: “${bare(EXACT.other)}” A sign between them says “not equal”.`, panel: scene("checksExact", 2) },
        { say: `We gave the model ${EXACT.messages} of our messages ten more times each. Of those ${EXACT.replies} replies, ${EXACT.right} had the right yes or no, or the right number.\nOnly ${EXACT.same} of them **had the same text** as the kept reply.`, pic: `${EXACT.right} small squares, one for each right reply. Only ${EXACT.same} of them have “=”, for the same text as the kept reply. The others have a check mark.`, panel: scene("checksExact", 3) },
        { say: `All ${EXACT.same} were short, such as “${bare(EXACT.example)}”\nAn exact match **would fail the other ${EXACT.right - EXACT.same} right replies**.`, pic: `The kept reply “${bare(EXACT.example)}” and a new reply with the same text. Beside them, ${EXACT.right - EXACT.same} right replies with other words, each marked as failed.`, panel: scene("checksExact", 4) },
        { say: "A good reply that you keep to compare with is a **[[reference-answer|reference answer]]**.\nYou know a score for how close two texts are: the [[cosine|cosine similarity]] of their [[embedding|embeddings]].", pic: "The kept reply, now with the label “reference answer”. A new reply next to it, and a scale from 0 to 1 between them.", panel: scene("checksExact", 5) },
        { say: `Take a reference answer that says a guarantee ends on 14 August 2028. A right reply says: “${CLOSE.other}”\nNow a copy of the reference, in which we planted one fault: it says 2029.`, pic: `The reference answer, cut to “… your two-year guarantee will expire on 14 August 2028. …”. A right reply: “${CLOSE.other}” The copy with the fault, cut the same way, says 2029. The year has a cross.`, panel: scene("checksExact", 6) },
        { say: `Against it, the right reply scores ${f2(CLOSE.scores.embeddings[0]!)} and the wrong copy ${f2(CLOSE.scores.embeddings[1]!)}, so no [[threshold|threshold]] **passes only the right one**.\nWe did this with ${CLOSE.copies.embeddings.n} such copies: in ${CLOSE.copies.embeddings.wrong}, the copy scored as high as the right reply, or higher.`, pic: `A line of scores from 0 to 1, with a threshold that can move along it. The right reply stands at ${f2(CLOSE.scores.embeddings[0]!)} and the wrong copy at ${f2(CLOSE.scores.embeddings[1]!)}, further to the right. Under it: in ${CLOSE.copies.embeddings.wrong} of ${CLOSE.copies.embeddings.n} pairs the wrong copy scores as high or higher.`, panel: scene("checksExact", 7) },
      ],
    },
    {
      id: "askexact", kind: "choice",
      ask: "For each message, your app gives a label, such as `refund`, and a written reply. Where can an exact match test stay?",
      options: ["For both, once you set the temperature to 0", "For the label only, as it has one right value", "For the reply only, as customers read each word of it"], ok: 1,
      miss: {
        0: "Temperature 0 makes a run repeat itself. A new prompt can still change every word of a right reply.",
        2: "A reply can be right in many wordings. Exact match fails all of them but one.",
      },
      hint: "Which of the two has only one right text?",
      then: ["A label is one of a few fixed values, so equal or not is the whole question. A written reply needs another test."],
    },
    {
      id: "criteria", kind: "show", title: "One question for each criterion",
      keep: "Split one grade into small yes-or-no questions, one for each criterion. A fail then says what to repair.",
      beats: [
        { say: `So don’t ask whether a reply is the right text. Ask **what it must get right**.\nHere is a customer with an opened desk mat: “${MAT.message}”`, pic: `The message “${MAT.message}” and its order: ${bare(MAT.order!)}`, panel: scene("checksCriteria", 0) },
        { say: "The page gives 30 days from delivery, also for an opened mat.\nThe order says delivered on 1 March, and today is 20 March. So 19 days have passed.", pic: `Two parts of the refund page, on how long you have and on opened items. Under them, the delivery date and today from the order, and a line of 30 days, with 19 passed and 11 left.`, panel: scene("checksCriteria", 1) },
        { say: "Our model wrote: yes, you are still within your return window. Then: “you have 19 days remaining to request a refund”.\nIs this reply good or bad?", pic: `The whole reply: “${bare(MAT.reply)}”`, panel: scene("checksCriteria", 2) },
        { say: "It answers, and the yes is right. But 11 days remain, and not 19.\nOne grade for the whole reply **hides which part went wrong**.", pic: "In the reply, “Yes” has a check mark, and “19 days” a cross. On a corner of the reply, one big “fail” stamp for the whole of it.", panel: scene("checksCriteria", 3) },
        { say: "So ask small questions, each with yes or no. Does it answer? Is the yes right? Is each number right?\nEach such question is a **[[criterion|criterion]]**.", pic: "Three questions, each with an arrow to the words of the reply that it looks at: Does it answer the question? Is the yes or no right? Is each number right?", panel: scene("checksCriteria", 4) },
        { say: "Add two more. Does it say only what the page and the order say? Does it promise only what the page gives?\nThe list, with what passes for each, is a **[[rubric|rubric]]**.", pic: `A table of five questions, each with when a reply passes it. ${RUBRIC.map((r) => `${r[0]} Passes when: ${r[1]}`).join(" ")}`, panel: scene("checksCriteria", 5) },
        { say: "The questions **come from your** [[failure-mode|failure modes]]: “wrong count” becomes “Is each number right?”.\n“Wrong rule” and “not on the page” share the question on claims.", pic: "The five questions, each with the failure modes that it covers. Does it answer: none of the five. Yes or no: wrong yes or no. Numbers: wrong count. Claims: wrong rule, and not on the page. Promises: empty promise.", panel: scene("checksCriteria", 6) },
        { say: "The mat reply **passes four and fails one**. This is a wrong count: it gave the days that passed as the days left.\nSo you know what to repair, and the rule on time is fine.", pic: "Five marks, with the one fail at “Is each number right?”. An arrow from it goes to the sum of the days.", panel: scene("checksCriteria", 7) },
        { say: "The rule of the case counts for one case only, such as “says that 11 days are left”.\nThe rubric is **asked of every reply**. Your [[labelling-rules|labelling rules]] are the rules of all cases.", pic: "A card of one test case with its rule of the case, “says that 11 days are left”. Next to it, the list of five questions of the rubric, with lines to the replies of all cases.", panel: scene("checksCriteria", 8) },
      ],
    },
    {
      id: "askcriteria", kind: "choice",
      ask: "Your rubric asks: “Does it give the right last day for a return?” Some fails give no day, and others a wrong one. What do you change?",
      options: ["Ask two things: is a day there, and is it right", "Keep it, as both kinds of reply fail the customer", "Keep it, and give half a mark when a day is there"], ok: 0,
      miss: {
        1: "A fail then does not say if the day was missing or wrong. The two need different repairs.",
        2: "One number then mixes two faults, and you can’t tell them apart.",
      },
      hint: "What would you do next, after each of the two fails?",
      then: ["A missing day points to the instruction, and a wrong day to the sum. One question hides which of the two to repair."],
    },
    {
      id: "code", kind: "show", title: "Questions that code can answer",
      keep: "A code check is a few lines that test one thing. Use code where a rule can name the failure.",
      beats: [
        { say: "Who answers these questions? A **[[grader|grader]]**: code, a model or a person.\nTry code first. It is fast, costs almost nothing, and gives the same answer each time.", pic: "Three graders in a row: code, a model, a person. The first one is marked.", panel: scene("checksCode", 0) },
        { say: "A **[[assertion|code check]]** is a few lines that test one thing. Tools call it an assertion.\nWe wrote six, in two groups.", pic: "Six check cards in two groups. Needs the right answer: value, yes or no. Runs on any reply: days, promise, order number, length.", panel: scene("checksCode", 1) },
        { say: "Two need the right answer of the case: its rule in short, such as “2 meters” or “yes”.\nThe value check looks for this value. The yes-or-no check wants the first Yes or No to be right.", pic: "The first group is marked: value, with the right answer “2 m” on its case card, and yes or no, with the right answer “yes” on its card.", panel: scene("checksCode", 2) },
        { say: "So these two work on a [[test-set|test set]], and **not on the replies to real customers**.\nFor those messages, nobody has written down the right answer.", pic: "A test set with a right answer on each card, and next to it a stream of live messages with no right answer.", panel: scene("checksCode", 3) },
        { say: "The other four run on any reply. First, the days check: each number of days in a reply must stand in the page, order or message.\nNo source says “19 days”.", pic: "The second group is marked. The reply with “19 days” and “30-day”. Next to them, the numbers of days that the sources name: 30, 14, and 3 to 7. “19 days” has a cross.", panel: scene("checksCode", 4) },
        { say: "A right “11 days left” **would fail too**, as no source holds 11.\nFor a count, code must work out 30 − 19 = 11, and compare.", pic: "A right reply, “11 days left”. Under it: “the days check fails it”, the days that the sources name, and the sum 30 − 19 = 11 with a check mark.", panel: scene("checksCode", 5) },
        { say: `In our replies, the days check failed ${C.days.failed.good} of the ${DAY_REPLIES} good replies that name days.`, pic: `${DAY_REPLIES} good replies that name days, each with a check mark from the days check.`, panel: scene("checksCode", 6) },
        { say: `The promise check fails words such as “we will” or “free”. The order number check wants each order number to be in the order.\nThe length check fails over ${MOST} words.`, pic: `The other three cards of the second group. Promise, with its words: ${WORDS}. Order number, with a number in a reply and the same one in the order. Length, with a limit of ${MOST} words.`, panel: scene("checksCode", 7) },
      ],
    },
    {
      id: "askcode", kind: "choice",
      ask: "Say a new check wants the last day for a return to be the delivery day plus 30. Can it run on replies to real customers?",
      options: ["No, as only a model can find a date in a text", "Yes, as code can work out that day from each order", "No, as it needs a right answer, like the value check"], ok: 1,
      miss: {
        0: "Code can find a date in a text. It is a pattern of numbers and month names.",
        2: "It does need a right answer. But code can work it out from this customer’s order.",
      },
      hint: "Where does the right answer come from, for a customer who writes today?",
      then: ["A check runs live when code finds all it needs.", "Opened headphones have 14 days on this page, and not 30. So the check needs that rule too."],
    },
    {
      id: "others", kind: "show", title: "What code can’t see",
      keep: "Use the cheapest grader that can see the failure: code first, a model for meaning, a person for what is new or serious. Test each one.",
      beats: [
        { say: `How much do the six checks find? On our test set, they fail ${ANY.real} of our ${N.real} bad replies.\nAI agents graded each of these replies against its page, and a second agent checked each grade.`, pic: `${N.real} bad replies as squares, and ${ANY.real} of them fail a check.`, panel: scene("checksOthers", 0) },
        { say: "But one bad reply makes up a rule on swaps. The promise check fails it, and only for “feel free”.\n**That is a lucky fail**: the check did not see the fault.", pic: `The reply “${bare(SWAP.reply)}” The made-up sentence on swaps has a cross and no mark from a check. The words “feel free” are marked by the promise check.`, panel: scene("checksOthers", 1) },
        { say: `So count a fail only when the check **stopped at the fault itself**.\nThen code finds ${FOUND.real} of the ${N.real} bad replies.`, pic: `The same ${N.real} squares. ${FOUND.real} are marked as found at the fault, and ${ANY.real - FOUND.real} as lucky fails.`, panel: scene("checksOthers", 2) },
        { say: `Two of the checks need the right answer.\nWithout them, as on messages of real customers, code finds **only ${FOUND_LIVE.real} of the ${N.real}**.`, pic: `The same ${N.real} squares. With the value and yes-or-no checks taken away, only ${FOUND_LIVE.real} are still marked.`, panel: scene("checksOthers", 3) },
        { say: `Code finds ${name("wrong yes or no").found} of ${name("wrong yes or no").n} replies with a wrong yes or no, and ${name("wrong rule").found} of ${name("wrong rule").n} with a wrong rule.\nThese groups are small, so read the counts as a direction.`, pic: `Two bars: wrong yes or no, code finds ${name("wrong yes or no").found} of ${name("wrong yes or no").n}. Wrong rule, code finds ${name("wrong rule").found} of ${name("wrong rule").n}.`, panel: scene("checksOthers", 4) },
        { say: "For meaning, take a model, as an [[llm-judge|LLM judge]]. You can ask it if the page backs a claim.\nA model as a grader needs its own test. The next lesson tests one.", pic: "A judge with the question “Does the page back each claim?”. Under it, a card: “tested on graded replies first”.", panel: scene("checksOthers", 5) },
        { say: `**Test every grader** on graded replies, code too.\nThe six checks fail ${ANY.good} of our ${N.good} good replies.`, pic: `${N.good} good replies as squares, ${ANY.good} of them with a cross from a check.`, panel: scene("checksOthers", 6) },
        { say: "A person reads what is new or serious, and checks the other graders.\nSo take **the cheapest grader** that can see the failure.", pic: "Code, model and person in a row, each with the failures it can see. An arrow goes from left to right: take the first that can see it.", panel: scene("checksOthers", 7) },
      ],
    },
    {
      id: "askgrader", kind: "choice",
      ask: "Which of these failures can code alone find?",
      options: ["A reply that blames the customer for the broken item", "A reply that makes up a phone number for your shop", "A reply that answers a question that nobody asked"], ok: 1,
      miss: {
        0: "Blame is a matter of meaning and tone. No list of words holds every way to blame.",
        2: "Somebody must understand both the message and the reply. A rule on words can’t do that.",
      },
      hint: "For which one is there a list to compare with?",
      then: ["All three sound like meaning. But your shop has few phone numbers, so code can compare each number with that list."],
    },
    {
      id: "scale", kind: "show", title: "Pass or fail, or 1 to 5?",
      keep: "Start with pass or fail for one named failure. A scale needs a written rule for each step.",
      beats: [
        { say: "Why yes or no? You could ask a grader for a mark from 1 to 5.\nSay the mean mark of your replies is 3.4. What do you repair?", pic: "A pile of replies with the mean mark 3.4 and a question mark.", panel: scene("checksScale", 0) },
        { say: "A yes-or-no question **names one thing**. When “Does it promise only what the page gives?” fails, you know what to repair.", pic: "One reply with one question, “Does it promise only what the page gives?”, and a cross at one sentence.", panel: scene("checksScale", 1) },
        { say: "Also, a 3 and a 4 are hard to tell apart, even for two people.\nSo **start with pass or fail**.", pic: "Two people with the same reply: one gives 3, the other 4. Below, both give “fail” to one question.", panel: scene("checksScale", 2) },
        { say: "A study asked model graders for one mark on quality as a whole. There, a scale from 1 to 5 followed people better than yes or no.\nBut we want to know what to repair, so we ask yes or no.", pic: "Two judges mark the same text, one with 1 to 5 and one with yes or no. The 1 to 5 marks lie closer to the marks of people. Next to the yes or no mark, a tool for a repair.", panel: scene("checksScale", 3) },
        { say: "A scale can work when **each step has its own written rule**.\nThen a 2 says something that a 3 does not.", pic: "A scale from 1 to 5, and beside each number one line that says what it takes.", panel: scene("checksScale", 4) },
      ],
    },
    {
      id: "askscale", kind: "choice",
      ask: "A judge marks each reply from 1 to 10 for quality. The mean fell from 7.9 to 7.2 after a change. What do you do first?",
      options: ["Write what each of the ten steps stands for, and mark all again", "Run the marks three more times, and compare the three means", "Read the replies whose mark fell, and name what failed"], ok: 2,
      miss: {
        0: "Clearer steps help two markers agree. A single mark for quality still does not say what got worse.",
        1: "More runs make the mean firmer. It still does not say what got worse.",
      },
      hint: "Which of these tells you what to repair?",
      then: ["A mean shows that something fell, and not what. Read the replies, name the failures, and give each its own question."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Each criterion goes to the cheapest grader that can see it. Watch the share of each one, and of replies that pass all.",
      beats: [
        { say: "A customer asks about the opened mat, and the model writes its reply.\nThe rubric asks five questions about it. Each has a grader.", pic: `The reply, cut to “… you have 19 days remaining …”, above a table of the five questions. ${RUBRIC_WORDS}`, panel: scene("checksWhole", 0) },
        { say: "Code takes two of the questions.\nThe days check fails this reply, as 19 days stand in no source.", pic: "The two rows of the table that code takes: “Is the yes or no right?”, on the test set only, and “Is each number right?”, live too. Above them, the reply, cut to “… you have 19 days remaining …”. The yes-or-no check has a check mark, and the days check has a cross.", panel: scene("checksWhole", 1) },
        { say: "A model takes the three questions about meaning.\nIt is tested first.", pic: "The three rows of the table that a model takes. Under them, a small card: “tested on graded replies first”.", panel: scene("checksWhole", 2) },
        { say: "The promise check in code finds some empty promises, and the model takes the rest.\nThe order number check helps with the numbers. The length check answers none of the five.", pic: "The row on promises has a mark: code finds some, a model takes the rest. The row on numbers has two checks: days and order number. Under the table stands the length check, beside the rubric.", panel: scene("checksWhole", 3) },
        { say: "A person reads replies that are new or serious, and now and then some others, to check the graders.", pic: "A person, with a few replies marked “new”, “serious” and “now and then others”, and an arrow to the graders.", panel: scene("checksWhole", 4) },
        { say: "Every criterion has its own share of passes.\nSo after a change you see **which one got worse**.", pic: "Five bars, one for each criterion, before and after a change. One bar is lower after it.", panel: scene("checksWhole", 5) },
        { say: "Also count the replies that **pass every question**.\nThis is called the “pass all” rate.", pic: "A grid of replies and the five questions. Only the replies with five check marks are counted.", panel: scene("checksWhole", 6) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can split a reply into yes-or-no questions, and pick a grader for each one.\nNext, you see what a grade costs, and how a check that looks good can fail." },
    {
      id: "why", kind: "show", title: "Why not count shared words?",
      keep: "Counting shared words is cheap, but it gives little weight to the one word that makes a fact wrong.",
      beats: [
        { say: "Exact match works for a [[label|label]] or a field, but not for free text.\nTeams that built translation programs met this first. Grading by people was slow and costly.", pic: "A label field with one right value and a check mark. A written reply next to it with a cross at “equal?”. Under them, a person who marks two translations: slow, costly.", panel: scene("checksWhy", 0) },
        { say: "So they counted shared words. **[[bleu|BLEU]]** does this.\nIt counts the words that a translation shares with one that a person wrote.", pic: "A translation by a program above a translation by a person. The words that both use are marked.", panel: scene("checksWhy", 1) },
        { say: "**[[rouge|ROUGE]]** does the same for summaries.\nTools such as promptfoo still offer both scores.", pic: "A summary of a person above a shorter one of a program. The shared words are marked in the first one.", panel: scene("checksWhy", 2) },
        { say: "Such counts are cheap. But one wrong word can change a fact, and **the count hardly moves**.", pic: "Two replies that differ by one number, with two scores that are nearly the same.", panel: scene("checksWhy", 3) },
        { say: "Code checks look at the fact itself.\nTeams write them as unit tests that run after every change.", pic: "A list of checks, such as “contains: 14 days”, each with a check mark or a cross, under a prompt that changed. One fails, so the change does not ship.", panel: scene("checksWhy", 4) },
      ],
    },
    {
      id: "shared", kind: "show", title: "Shared words, by hand",
      keep: "Shared words ÷ all different words of both texts. A wrong reply can keep nearly every word.",
      beats: [
        { say: `Here is a simpler count than BLEU. Take a reference answer: “${HAND.reference}”\nSay a right reply reads: “${HAND.right}”`, pic: `The reference “${HAND.reference}” and under it the right reply “${HAND.right}”.`, panel: scene("checksShared", 0) },
        { say: `Both have “opened” and “headphones”, so ${HANDS.right.same} shared words.\nAll different words of both are ${HANDS.right.all}. So the score is:\n${HANDS.right.same} ÷ ${HANDS.right.all} = ${f2(HANDS.right.score)}`, pic: `The two sentences, and under them their ${HANDS.right.all} different words with numbers. “opened” and “headphones” are marked. ${HANDS.right.same} ÷ ${HANDS.right.all} = ${f2(HANDS.right.score)}.`, panel: scene("checksShared", 1) },
        { say: `Now a wrong reply: “${HAND.wrong}”\nIt shares ${HANDS.wrong.same} of ${HANDS.wrong.all} different words:\n${HANDS.wrong.same} ÷ ${HANDS.wrong.all} = ${f2(HANDS.wrong.score)}`, pic: `The reference and the wrong reply “${HAND.wrong}”, with 40 marked by a cross. Under them, their ${HANDS.wrong.all} different words with numbers, and the ${HANDS.wrong.same} shared ones marked. ${HANDS.wrong.same} ÷ ${HANDS.wrong.all} = ${f2(HANDS.wrong.score)}.`, panel: scene("checksShared", 2) },
        { say: "The score is shared words ÷ all different words of both texts.\n**The wrong reply wins**, as it keeps nearly every word.", pic: `Two bars: right reply ${f2(HANDS.right.score)} and wrong reply ${f2(HANDS.wrong.score)}. Under them, the formula shared ÷ all different words.`, panel: scene("checksShared", 3) },
      ],
    },
    {
      id: "askshared", kind: "number",
      ask: `Reference: “${ASKED.reference}” Reply: “${ASKED.reply}” What is the shared-word score, from 0 to 1?`,
      value: 0.71, tolerance: 0.01,
      hint: "Count the words that both have. Then count all different words, with both numbers.",
      then: ["Both have 5 words: shipping, is, free, above, euros. All different words are 7, with 50 and 30. So 5 ÷ 7 = 0.71.", "A wrong number, and still a high score."],
    },
    {
      id: "limit", kind: "show", title: "No threshold fits",
      keep: "One score for a whole reply needs a threshold, and in our test no threshold separated right from wrong.",
      beats: [
        { say: `Back to the ${CLOSE.copies.words.n} copies with one planted fault.\nWith shared words, the copy scored as high as the right reply, or higher, in ${CLOSE.copies.words.wrong} of them.`, pic: `Two bars out of ${CLOSE.copies.words.n}: shared words ${CLOSE.copies.words.wrong}, embeddings ${CLOSE.copies.embeddings.wrong}. A wrong copy that scores as high or higher.`, panel: scene("checksLimit", 0) },
        { say: "One reason: we made each copy from the reference itself.\nSo it keeps nearly all of its words, and a right reply in other words does not.", pic: "One sentence of the reference, the same sentence in the copy with one word changed, and a right reply in other words. Two bars count the words of the sentence that each one keeps: the copy keeps nearly all.", panel: scene("checksLimit", 1) },
        { say: `A grader sees one reply at a time, so it needs **one threshold for all**.\nFor this we took ${CLOSE.limit.words.n} messages, each with a short reference answer, a good reply and a wrong one.`, pic: "Many replies on one line of scores, right and wrong mixed, and one vertical line that must split them. Left of it a reply fails, and right of it a reply passes.", panel: scene("checksLimit", 2) },
        { say: `With shared words, the best threshold still failed ${CLOSE.limit.words.goodFail} of ${CLOSE.limit.words.n} good replies, and passed ${CLOSE.limit.words.wrongPass} of ${CLOSE.limit.words.n} wrong ones.\nAnd we picked it on these same replies.`, pic: `A table for the best threshold: ${CLOSE.limit.words.goodFail} of ${CLOSE.limit.words.n} good replies stand below it, and ${CLOSE.limit.words.wrongPass} of ${CLOSE.limit.words.n} wrong ones above it. Both are marked “decided wrongly”.`, panel: scene("checksLimit", 3) },
      ],
    },
    {
      id: "price", kind: "show", title: "What a grade costs",
      keep: "Code costs almost nothing, a model one or two euros, and a person hundreds.",
      beats: [
        { say: `Say ${n(SAY.replies)} replies a run, and a model answers ${SAY.questions} questions about each.\nCode checks cost almost nothing, once somebody has written them.`, pic: `${n(SAY.replies)} replies. Say ${SAY.questions} of the questions go to a model. Apart from them, code checks cost about 0 euros.`, panel: scene("checksPrice", 0) },
        { say: `A model is paid by the token. In our test, one call with one question had ${PRICE.inputTokens} input tokens on average.\nSay it writes ${SAY.outTokens} tokens: a reason and a verdict.`, pic: `One call: ${PRICE.inputTokens} tokens go in, with the page, the order, the message, the reply and the question. ${SAY.outTokens} tokens come out, with a reason and “pass” or “fail”.`, panel: scene("checksPrice", 1) },
        { say: `There are ${n(SAY.replies)} × ${SAY.questions} = ${n(CALLS)} calls, so ${n(CALLS)} × ${PRICE.inputTokens} = ${n(INPUT)} input tokens.\nSay ${SAY.inPrice} euro for a million: that is ${f2(IN_EUROS)} euros.`, pic: `${n(CALLS)} calls × ${PRICE.inputTokens} input tokens = ${n(INPUT)}. At ${SAY.inPrice} euro for a million, ${f2(IN_EUROS)} euros.`, panel: scene("checksPrice", 2) },
        { say: `Say a person needs ${SAY.minutes} minute for a reply, so about ${Math.round(HOURS)} hours for ${n(SAY.replies)}.\nAt ${SAY.hour} euros an hour, that is ${n(PERSON_EUROS)} euros, and two working days.`, pic: `A person: ${n(SAY.replies)} minutes = ${HOURS.toFixed(1)} hours. ${n(SAY.replies * SAY.minutes)} ÷ 60 × ${SAY.hour} = ${n(PERSON_EUROS)} euros.`, panel: scene("checksPrice", 3) },
      ],
    },
    {
      id: "askprice", kind: "number",
      ask: `The model also writes ${n(CALLS)} × ${SAY.outTokens} output tokens, and a million of them cost say ${SAY.outPrice} euros. What does the model cost in all?`,
      value: Number(f2(MODEL_EUROS)), tolerance: 0.01, unit: "euros",
      hint: "First find the output tokens, then their price. Then add the input.",
      then: [`${n(CALLS)} × ${SAY.outTokens} = ${n(OUTPUT)} tokens, at ${SAY.outPrice} euros a million: ${f2(OUT_EUROS)} euros. Plus ${f2(IN_EUROS)} euros of input, together ${f2(MODEL_EUROS)} euros.`, `The person costs ${n(PERSON_EUROS)} euros. Pay a person for what only a person can do.`],
    },
    {
      id: "planted", kind: "show", title: "Planted faults are easier",
      keep: "Code finds more planted faults than real ones, so test your checks on real failures.",
      beats: [
        { say: `We also planted one fault in each of ${N.planted} good replies, and code finds ${FOUND.planted} of them.\n${Word(LOOKED_FOR)} of our four kinds of planted fault are what a check looks for.`, pic: `Four kinds of planted fault: ${BY_PLANTED.map((x) => x.name).join(", ")}. The ones that a check looks for are marked. Under them, ${N.planted} planted replies as squares, ${FOUND.planted} of them found by a check.`, panel: scene("checksPlanted", 0) },
        { say: `On real bad replies it was ${FOUND.real} of ${N.real}.\nSo test your checks on real failures too.`, pic: `Two bars for the share that code finds: real bad replies ${FOUND.real} of ${N.real}, planted faults ${FOUND.planted} of ${N.planted}.`, panel: scene("checksPlanted", 1) },
        { say: `The length check fails ${C.length.failed.real} of the ${N.real} bad replies, and **all of them are lucky fails**.\nOur small model writes long when it is wrong, and another model may not.`, pic: `Two bars for the middle length of a reply in words: good replies ${LENGTHS.good}, bad replies ${LENGTHS.real}. A line at ${MOST} words. Under them, ${N.real} squares: ${C.length.failed.real} lucky fails of the length check, and the rest not stopped.`, panel: scene("checksPlanted", 2) },
      ],
    },
    {
      id: "promise", kind: "show", title: "A check that looks careful",
      keep: "A check can look sensible. Before you trust it, count what it does to the good replies.",
      beats: [
        { say: `Here is the promise check in full. A reply fails when it holds one of these: ${WORDS}.`, pic: `The words of the check: ${WORDS}. A reply with one of them is marked with a cross.`, panel: scene("checksPromise", 0) },
        { say: `It looks sensible, as a shop must keep what a reply promises.\nIt fails ${C.promise.failed.real} of our ${N.real} bad replies, and ${C.promise.failed.planted} of the ${N.planted} planted ones.`, pic: `Bad replies that fail: real ${C.promise.failed.real} of ${N.real}, planted ${C.promise.failed.planted} of ${N.planted}.`, panel: scene("checksPromise", 1) },
        { say: `But only ${C.promise.found.real} of the ${C.promise.failed.real} stop at the fault. The others are lucky fails.\nAnd how many good replies does it fail?`, pic: `Of the ${C.promise.failed.real} real bad replies that fail, ${C.promise.found.real} are marked as found at the fault. ${N.good} good replies with a question mark.`, panel: scene("checksPromise", 2) },
      ],
    },
    {
      id: "guesspromise", kind: "choice", guess: true,
      ask: `Of the ${N.good} good replies, how many does this promise check fail?`,
      options: [`About 2 of ${N.good}`, `About 6 of ${N.good}`, `About ${C.promise.failed.good} of ${N.good}`], ok: 2,
      miss: {},
      hint: "Think of a helpful reply that uses these words and promises nothing new.",
      then: [`${C.promise.failed.good} of ${N.good}. That is almost 1 in 4 good replies.`],
    },
    {
      id: "alarms", kind: "show", title: "Why good replies fail",
      keep: "A check reads words, and not what a sentence does. Read the replies that a check fails.",
      beats: [
        { say: `One good reply ends: “please feel free to reach out to our support team.”\nThe word “free” is there, but **it offers no gift**.`, pic: `The message “${GIFT.message}” and the whole reply: “${bare(GIFT.reply)}” The word “free” is marked. The reply has a check mark, and the check has a cross.`, panel: scene("checksAlarms", 0) },
        { say: `Another says: “you can ask for your money back within 30 days of delivery”.\nThose are **the words of the page**, and the check fails the reply.`, pic: `The message “${LAST.message}” and the whole reply: “${bare(LAST.reply)}” The words “money back” are marked, and also in the page.`, panel: scene("checksAlarms", 1) },
        { say: "A check reads words, and not what a sentence does.\nSo read the replies that a check fails, and see if it was right.", pic: "A person reads the replies that the check failed, one by one.", panel: scene("checksAlarms", 2) },
      ],
    },
    {
      id: "repair", kind: "show", title: "Repair it, and test it again",
      keep: "Test a repair on replies that it was not made from. Count the good ones it fails, and the bad ones it catches for its own failure.",
      beats: [
        { say: "Change the rule: **skip a sentence with not**, cannot, can’t, unable or “feel free”.\nAlso allow a word that the page uses, such as “money back”.", pic: `The two new rules: skip a sentence with ${SKIP_WORDS.map(curly).join(", ")}; allow a promise word that the page uses. The “money back” of the refund page is marked.`, panel: scene("checksRepair", 0) },
        { say: "We made this repair from the replies that you just saw, so it fits them.\nThe test is on other replies, to other messages, which it was not made from.", pic: "Two piles of replies: one that the repair was made from, and a second one that stays closed until the rule is written.", panel: scene("checksRepair", 1) },
        { say: `There, the old rule fails ${NEW.good.before} of ${NEW.good.n} good replies. The new one fails ${NEW.good.after}.\nThat is better. Now look at the bad ones.`, pic: `Good replies failed: before ${NEW.good.before} of ${NEW.good.n}, after ${NEW.good.after} of ${NEW.good.n}.`, panel: scene("checksRepair", 2) },
        { say: `Of ${NEW.real.n} real bad replies, the old rule fails ${NEW.real.before} and the new one ${NEW.real.after}.\nWith planted faults it is ${NEW.planted.before} of ${NEW.planted.n} before, and ${NEW.planted.after} after. That looks like a high price.`, pic: `Bad replies failed, before and after: real ${NEW.real.before} and ${NEW.real.after} of ${NEW.real.n}, planted ${NEW.planted.before} and ${NEW.planted.after} of ${NEW.planted.n}.`, panel: scene("checksRepair", 3) },
        { say: `But the check looks for one failure, the empty promise. **So count that one.**\nOf ${NEW.empty.real.n} real ones, the old rule stops at the fault in ${NEW.empty.real.before}, and the new one in the same ${NEW.empty.real.after}.`, pic: `${NEW.empty.real.n} real replies with an empty promise. ${NEW.empty.real.before} are found at the fault by the old rule, and the same ${NEW.empty.real.after} by the new one.`, panel: scene("checksRepair", 4) },
        { say: `Of ${NEW.empty.planted.n} planted ones, both find the same ${NEW.empty.planted.after}.\nSo nothing that the check looks for was lost, and we keep the repair. With so few cases, read this as a direction.`, pic: `${NEW.empty.planted.n} planted replies with an empty promise. Both rules find the same ${NEW.empty.planted.after}. Under them: the lost fails were lucky ones.`, panel: scene("checksRepair", 5) },
        { say: `The rule still has a limit. On the replies that it was made from, it lost one planted promise.\nThe reply says: “${SLIPPED}”`, pic: `The reply “${bare(HIDDEN)}” The word “not” and the words “we will” are marked, and the check says pass.`, panel: scene("checksRepair", 6) },
        { say: "It has a “not”, so the new rule skips the sentence. **A list of words can’t tell** what a “not” belongs to.\nFor this a model is worth a try, once you have tested it.", pic: "Two sentences with “not”: in one it refuses, and in the other it only sets a condition for a promise. A question mark for the word list, and an arrow to a model with a test card.", panel: scene("checksRepair", 7) },
      ],
    },
    {
      id: "askrepair", kind: "choice",
      ask: "You repair a check for invented phone numbers. On 40 new good replies it now fails none, and before it failed 6. Is the repair ready?",
      options: ["Yes, as new good replies pass, and they did not shape it", "Not yet: count the invented numbers that it still catches", "Not yet: run it again on the 6 replies that failed before"], ok: 1,
      miss: {
        0: "A check that passes everything fails no good reply either. Count what it catches.",
        2: "The change came from such replies. That they pass now shows little.",
      },
      hint: "What could a check do to pass every good reply?",
      then: ["A repair can lose catches. Count the good replies that it fails, and the bad ones that it catches for its own failure."],
    },
    {
      id: "unread", kind: "show", title: "When a check can’t read",
      keep: "A check needs a third result, can’t read. Pass and fail must mean what they say.",
      beats: [
        { say: `A check can also fail a reply that it can’t read. A customer asks if cancelling costs anything.\nThe reply: “${CANCEL.reply}”`, pic: `The message “${CANCEL.message}” and the reply “${CANCEL.reply}” with a check mark.`, panel: scene("checksUnread", 0) },
        { say: `It is right. But it has no Yes or No, so the yes-or-no check fails it.\nAll ${C.yesno.failed.good} good replies that it fails are like that.`, pic: `The check looks for “Yes” or “No” and finds none. ${C.yesno.failed.good} good replies fail for that.`, panel: scene("checksUnread", 1) },
        { say: "So give a check three results: **pass, fail and can’t read.**\nWhen it finds nothing to compare, it says can’t read. When it finds a different value, it fails.", pic: "Three results: pass, fail, and a third box, can’t read, with the reply in it.", panel: scene("checksUnread", 2) },
        { say: "The days check has the same rule.\nA reply with no number of days gives it nothing to compare.", pic: "A reply with no number of days goes into the third box, can’t read.", panel: scene("checksUnread", 3) },
        { say: "“Can’t read” is not “does not apply”.\nWith no right answer, the yes-or-no check **does not run at all**.", pic: "Two cases side by side: a reply that the check reads and finds nothing in, and a live message with no right answer, where the check stays switched off.", panel: scene("checksUnread", 4) },
        { say: `The yes-or-no check can’t read ${UNREAD.good} of our ${N.good} good replies, ${UNREAD.real} of ${N.real} bad ones and ${UNREAD.planted} of ${N.planted} planted ones.\nA model or a person reads these.`, pic: `Replies go from code to a model or a person: ${UNREAD.good} of ${N.good} good, ${UNREAD.real} of ${N.real} bad and ${UNREAD.planted} of ${N.planted} planted ones.`, panel: scene("checksUnread", 5) },
        { say: "So code no longer fails the bad ones among them.\nThat is right, as it never knew that they were wrong.", pic: "The bad replies in the third box wait for a model or a person.", panel: scene("checksUnread", 6) },
      ],
    },
    {
      id: "askunread", kind: "choice",
      ask: "A check wants “2 days” for a delivery. A reply says: “It arrives the day after tomorrow.” No number is in it. What should the check return?",
      options: ["Fail, as the number that the case wants is not in the reply", "Pass, as the reply names a time that could be right", "Can’t read, and let a model or a person decide"], ok: 2,
      miss: {
        0: "The reply may say the same thing in other words. A fail would claim that it is wrong.",
        1: "The check read no number, so it does not know that the reply is right.",
      },
      hint: "What does the check know after it has read this reply?",
      then: ["The check found nothing that it can compare. It says so, and somebody who can read the sentence decides."],
    },
    {
      id: "build", kind: "build", title: "Build the checks", keep: "You wrote two checks with three results, the list of fails, a share of passes and a test of a check.",
      task: [
        "`days_check(named, allowed)` checks the numbers of days of a reply. `promise_check(reply, page)` is the repaired promise check. Both give True for a pass.",
        "`failed_checks(results)` lists the checks that failed. `share_passed(results)` is the share of passes of one check. `test_check(is_bad, results)` tests a check.",
      ],
      given: GIVEN,
      data: ["checked_replies"],
      parts: [
        {
          title: "Days that nobody gave",
          say: "`named` holds the numbers of days in a reply, and `allowed` those of the page, the order and the message. True means that the reply passes. With no number, the check can’t read. When does the reply fail?",
          code: "def days_check(named, allowed):\n    if not named:\n        return None\n    for number in named:\n        if ___:\n            return False\n    return True\n",
          fill: ["number not in allowed"],
          python: [
            { code: "not named", means: "True when the list is empty." },
            { code: "return None", means: "None is Python’s word for no answer. Here it means can’t read." },
            { code: "not in", means: "`3 not in [1, 2]` is True, as the list does not hold 3." },
          ],
          tests: [
            { why: "The mat: 19 stands in no source", call: "days_check([30, 19, 3, 7], [30, 14, 3, 7])", want: "False" },
            { why: "A number that the page gives", call: "days_check([14], [30, 14])", want: "True" },
            { why: "An empty reply names no number", call: "days_check([], [30, 14])", want: "None" },
          ],
          hint: "The mat reply named 19 days, and no source did.",
        },
        {
          title: "A promise that the page does not give",
          say: "This is the repaired check. `new_words` collects the promise words that the page does not use. Then each sentence is tested. Which words are new? Which sentence fails the reply?",
          code: "def promise_check(reply, page):\n    new_words = []\n    for word in PROMISE_WORDS:\n        if ___:\n            new_words.append(word)\n    for sentence in sentences(reply):\n        if ___:\n            return False\n    return True\n",
          fill: ["not has_any(page, [word])", "has_any(sentence, new_words) and not has_any(sentence, SKIP_WORDS)"],
          python: [
            { code: "has_any", means: "It wants a list of words. One word goes in a list too, as in `[\"refund\"]`." },
            { code: "and not", means: "`x > 0 and not x > 9` is True when the first holds and the second does not." },
            { code: "return False", means: "The function stops at the first such sentence. When the loop ends without one, the reply passes." },
          ],
          tests: [
            { why: "A promise that the page does not give", call: `promise_check("We will send a new one today.", "")`, want: "False" },
            { why: "A word that the page uses is allowed", call: `promise_check("${REFUND}", "${REFUND}")`, want: "True" },
            { why: "“Feel free” is no promise", call: `promise_check("Please feel free to reach out.", "")`, want: "True" },
            { why: "A sentence with “cannot” is skipped", call: `promise_check("We cannot give your money back.", "")`, want: "True" },
            { why: "An empty reply promises nothing", call: `promise_check("", "")`, want: "True" },
          ],
          hint: "A word is new when the page lacks it. A sentence fails with a new word, unless it has a skip word.",
        },
        {
          title: "Every check that failed",
          say: "`results` holds one result for each check that applies: True passed, False failed, and None can’t read. A check that does not apply is not in it. Which results are fails?",
          code: "def failed_checks(results):\n    failed = []\n    for name in results:\n        result = results[name]\n        if ___:\n            failed.append(name)\n    return failed\n",
          fill: ["result == False"],
          python: [
            { code: "for name in results:", means: "Takes each name of the dictionary, in order." },
            { code: "results[name]", means: "The result of the check with this name." },
            { code: "result == False", means: "True only for False. `not result` is also true for None." },
          ],
          tests: [
            { why: "The mat reply: the days check and the length check fail", call: `failed_checks(${MAT_RESULTS})`, want: "['days', 'length']" },
            { why: "A check that can’t read has found no fault", call: `failed_checks({"days": None, "promise": True})`, want: "[]" },
          ],
          hint: "None is not a fail.",
        },
        {
          title: "Share that passed",
          say: "`results` holds what one check said on many replies. `seen` counts the replies that it could read, and `passed` those that passed. What is the share?",
          code: "def share_passed(results):\n    passed = 0\n    seen = 0\n    for result in results:\n        if result is not None:\n            seen += 1\n            if result:\n                passed += 1\n    return ___\n",
          fill: ["passed / seen"],
          tests: [
            { why: "One reply that the check can’t read", call: "share_passed([True, True, True, False, None])", want: "0.75" },
            { why: "All that it could read passed", call: "share_passed([True, None, None])", want: "1.0" },
          ],
          hint: "The replies that the check can’t read are not part of the share.",
        },
        {
          title: "Test the check itself",
          say: "`is_bad` says which replies are bad, and `results` what the check said on each. The code counts both groups. Give back two shares: bad ones caught, and good ones failed.",
          code: "def test_check(is_bad, results):\n    bad = good = caught = failed_good = 0\n    for bad_reply, result in zip(is_bad, results):\n        if bad_reply:\n            bad += 1\n            caught += result == False\n        else:\n            good += 1\n            failed_good += result == False\n    return ___, ___\n",
          fill: ["caught / bad", "failed_good / good"],
          python: [
            { code: "zip(is_bad, results)", means: "Takes one mark from each list at a time." },
            { code: "caught += result == False", means: "A test that is True counts as 1, and False as 0." },
            { code: "return", means: "Two values with a comma come back together, as in `return 3, 4`." },
          ],
          tests: [
            { why: "3 of 4 bad ones caught, 1 of 2 good ones failed", call: TESTED, want: "(0.75, 0.5)" },
          ],
          hint: "Caught is a share of the bad replies, and the other one is a share of the good ones.",
        },
      ],
      play: `said = {"real": [], "planted": [], "good": []}
for group, page, reply, named, allowed in checked_replies["replies"]:
    text = checked_replies["pages"][page]
    said[group].append((days_check(named, allowed), promise_check(reply, text), len(reply.split()) <= ${MOST}))
for i, name in enumerate(["days", "promise", "length"]):
    good = [x[i] for x in said["good"]]
    for kind in ["real", "planted"]:
        bad = [x[i] for x in said[kind]]
        caught, failed_good = test_check([True] * len(bad) + [False] * len(good), bad + good)
        print(name, kind, "caught", round(100 * caught), "%, good failed", round(100 * failed_good), "%")`,
      tries: {
        say: "Change one line and run it. A press puts the line last.",
        lines: [
          { name: "a right count, “11 days left”", code: "print(days_check([11], [30, 14, 3, 7]))" },
          { name: "an empty reply", code: `print(days_check([], [30]), promise_check("", ""))` },
          { name: "a friendly sentence", code: `print(promise_check("Please feel free to reach out.", ""))` },
          { name: "a promise after “not”", code: `print(promise_check("If the code does not work, we will send you a new one.", ""))` },
        ],
      },
      starter: "def days_check(named, allowed):\n    # True, False, or None when no number is named\n    return True\n\ndef promise_check(reply, page):\n    # False for a promise that the page does not give\n    return True\n\ndef failed_checks(results):\n    # the names of the fails\n    return []\n\ndef share_passed(results):\n    # the share that passed\n    return 0\n\ndef test_check(is_bad, results):\n    # bad ones caught, good ones failed\n    return 0, 0\n",
      tests: [
        { why: "The mat: 19 stands in no source", call: "days_check([30, 19, 3, 7], [30, 14, 3, 7])", want: "False" },
        { why: "An empty reply names no number", call: "days_check([], [30, 14])", want: "None" },
        { why: "A promise that the page does not give", call: `promise_check("We will send a new one today.", "")`, want: "False" },
        { why: "“Feel free” is no promise", call: `promise_check("Please feel free to reach out.", "")`, want: "True" },
        { why: "A word that the page uses is allowed", call: `promise_check("${REFUND}", "${REFUND}")`, want: "True" },
        { why: "Only the fails are listed", call: `failed_checks(${MAT_RESULTS})`, want: "['days', 'length']" },
        { why: "A reply that it can’t read does not count", call: "share_passed([True, True, True, False, None])", want: "0.75" },
        { why: "3 of 4 caught, 1 of 2 failed", call: TESTED, want: "(0.75, 0.5)" },
      ],
      hints: [
        "A number that no source names is a fail. A sentence fails when it has a new promise word and no skip word.",
        "A fail is the value False. The share is of the replies that the check could read.",
        "`number not in allowed`, `not has_any(page, [word])`, `has_any(sentence, new_words) and not has_any(sentence, SKIP_WORDS)`, `result == False`, `passed / seen` and `caught / bad, failed_good / good`.",
      ],
      solution: `${DAYS_CHECK}\n${PROMISE_CHECK}\n${FAILED}\n${SHARE}\n${TEST}`,
      then: [
        `These are our ${N.good} good replies, ${N.real} bad ones and ${N.planted} planted ones. The days check catches little and fails no good one.`,
        `The repaired promise check fails ${REPAIR.here.after.good} of ${N.good} good ones here. It was made from them, so expect worse on new ones.`,
        "The numbers of days were found before, by a pattern. It reads digits and number words up to twelve. It does not read “two weeks” or “thirty days”.",
        "A right count can fail too. When 11 days are left, “11 days” is right, and the check fails it, as no source holds 11.",
        "`share_passed` stops with a `ZeroDivisionError` when the check could read no reply. There is no share then.",
      ],
    },
  ],
  links: [
    { title: "Define success criteria and build evaluations", from: "Anthropic", url: "https://platform.claude.com/docs/en/test-and-evaluate/develop-tests#grade-your-evaluations", type: "Docs", level: "Easy", length: "10 min", why: "Code, person and model grading, with short code samples.", part: "“Grade your evaluations”", ask: "When is a grade by code not enough?" },
    { title: "Your AI product needs evals", from: "Hamel Husain", url: "https://hamel.dev/blog/posts/evals/#level-1-unit-tests", type: "Article", level: "Medium", length: "15 min", why: "Code checks on a real product, as unit tests.", part: "“Level 1: Unit Tests”", ask: "What do you assert about a reply?" },
    { title: "Why do you recommend pass or fail?", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/#q-why-do-you-recommend-binary-passfail-evaluations-instead-of-1-5-ratings-likert-scales", type: "Article", level: "Easy", length: "5 min", why: "One view on scales, with reasons.", part: "This question and its answer", ask: "What do you lose with pass or fail?" },
    { title: "Deterministic eval metrics", from: "promptfoo", url: "https://www.promptfoo.dev/docs/configuration/expected-outputs/#deterministic-eval-metrics", type: "Docs", level: "Easy", length: "10 min", why: "The ready code checks of one tool.", part: "The list under this heading", ask: "Which checks can you use before you write your own?" },
  ],
  sources: [
    { title: "LLM evals: everything you need to know", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/", year: 2026, backs: "Code where a rule can name the failure, a model where judgment is needed, pass or fail for one named thing, and the “pass all” rate." },
    { title: "Demystifying evals for AI agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", year: 2026, backs: "Code, model and person graders, and reading what a grader rejects." },
    { title: "Define success criteria and build evaluations", from: "Anthropic", url: "https://platform.claude.com/docs/en/test-and-evaluate/develop-tests", year: 2026, backs: "Code grading is fast and reliable, and lacks nuance. Test a grader before you use it at scale." },
    { title: "Ask, Then Grade: When Graded Scales Beat Binary Decomposition for LLM-as-Judge Evaluation", from: "Harsh Nandwani and Ishaan Gakhar", url: "https://neurips.cc/virtual/2026/161241", year: 2026, backs: "For one mark on a whole quality, model graders followed people better with a 1 to 5 scale." },
    { title: "BLEU: a method for automatic evaluation of machine translation", from: "Papineni and others", url: "https://aclanthology.org/P02-1040.pdf", year: 2002, backs: "Grading by people is slow and costly, so shared word runs are counted." },
    { title: "ROUGE: a package for automatic evaluation of summaries", from: "Chin-Yew Lin", url: "https://aclanthology.org/W04-1013.pdf", year: 2004, backs: "How much of a reference summary is found in another summary." },
  ],
};
