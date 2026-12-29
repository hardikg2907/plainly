import { ANY, BY_NAME, BY_PLANTED, CALLS, CHECKS as C, CLOSE, EXACT, FOLLOWED, FOUND, HAND, HIDDEN, HOURS, INPUT, IN_EUROS, JUDGE, LENGTHS, MODEL_EUROS, MOST_WORDS as MOST, N, OUTPUT, OUT_EUROS, PERSON_EUROS, PRICE, PROMISE_WORDS, REPAIR, SAY, SKIP_WORDS, UNREAD, ASKED, HANDS } from "../../lesson/scenes/checks.data";
import type { Lesson } from "../types";
import { scene } from "./scene";

const { a047: CABLE, a097: MAT, a005: GIFT, a101: LAST, a069: CANCEL, a114: WARRANTY } = FOLLOWED;
const n = (x: number) => x.toLocaleString("en-US");
/** A reply or a page as the prompt holds it, on one line. */
const flat = (text: string) => text.replace(/\n+/g, " ");
/** The same without the marks for bold words, for a quote in a thought. */
const said = (text: string) => flat(text).replace(/\*\*/g, "");
const curly = (text: string) => text.replace(/'/g, "’");
const WORDS = PROMISE_WORDS.map(curly).join(", ").replace(/\bi\b/g, "I");
const name = (label: string) => BY_NAME.find((x) => x.name === label)!;
const of = (label: string) => `${name(label).found} of ${name(label).n}`;
const f2 = (x: number) => x.toFixed(2);
const WRONG = BY_PLANTED.find((x) => x.name === "another question")!;
const LOOKED_FOR = BY_PLANTED.length - (WRONG.found ? 0 : 1);
const word = (i: number) => ["no", "one", "two", "three", "four", "five", "six"][i] ?? String(i);
const Word = (i: number) => word(i)[0]!.toUpperCase() + word(i).slice(1);
const SLIPPED = said(HIDDEN).split(". ").at(-1)!;
const NEW = REPAIR.other;

const pyList = (words: string[]) => `[${words.map((w) => `"${w}"`).join(", ")}]`;

const GIVEN = String.raw`import re

PROMISE_WORDS = ${pyList(PROMISE_WORDS)}
SKIP_WORDS = ${pyList(SKIP_WORDS)}
NUMBER_WORDS = {w: n for n, w in enumerate("one two three four five six seven eight nine ten eleven twelve".split(), 1)}
DAYS = r"\b(\d+|" + "|".join(NUMBER_WORDS) + r")\**[\s-]+(?:\**(?:working|more|business)\**\s+)?\**days?\b"

def plain(text):
    # Takes out the ** of bold words, and makes each apostrophe the same.
    return text.replace("**", "").replace("’", "'")

def sentences(text):
    # Cuts after each . ! or ? and at each new line.
    return [s for s in re.split(r"(?<=[.!?])\s+|\n+", plain(text)) if s.strip()]

def has_any(text, words):
    # True when one of the words stands in the text as a whole word.
    return any(re.search(r"\b" + re.escape(word) + r"\b", plain(text), re.I) for word in words)

def days_named(text):
    # The numbers of days that a text names: 14 in "14 days", 2 in "two working days".
    found = re.findall(DAYS, plain(text), re.I)
    return [int(x) if x.isdigit() else NUMBER_WORDS[x.lower()] for x in found]

def groups(check):
    # What a check said on each reply, True for a fail. The three groups stay apart.
    said = {"real": [], "planted": [], "good": []}
    for group, page, order, message, reply in checked_replies["replies"]:
        text = checked_replies["pages"][page]
        said[group].append(check(reply, text, text + " " + order + " " + message))
    return said

def days_fails(reply, page, sources):
    return bool(unknown_days(days_named(reply), days_named(sources)))

def promise_fails(reply, page, sources):
    return makes_promise(reply, page)

def length_fails(reply, page, sources):
    return len(reply.split()) > ${MOST}
`;

const REFUND = "You can ask for your money back within 30 days of delivery.";
const UNKNOWN = "def unknown_days(named, allowed):\n    unknown = []\n    for number in named:\n        if number not in allowed:\n            unknown.append(number)\n    return unknown\n";
const PROMISE = "def makes_promise(reply, page):\n    new_words = []\n    for word in PROMISE_WORDS:\n        if not has_any(page, [word]):\n            new_words.append(word)\n    for sentence in sentences(reply):\n        promises = has_any(sentence, new_words)\n        skipped = has_any(sentence, SKIP_WORDS)\n        if promises and not skipped:\n            return True\n    return False\n";
const FAILED = "def failed_checks(results):\n    failed = []\n    for name in results:\n        passed = results[name]\n        if passed == False:\n            failed.append(name)\n    return failed\n";
const SHARE = "def share_passed(results):\n    passed = 0\n    seen = 0\n    for result in results:\n        if result is not None:\n            seen += 1\n            if result:\n                passed += 1\n    return passed / seen\n";
const TEST = "def caught_and_stopped(is_bad, failed):\n    bad = good = caught = stopped = 0\n    for bad_reply, check_failed in zip(is_bad, failed):\n        if bad_reply:\n            bad += 1\n            caught += check_failed\n        else:\n            good += 1\n            stopped += check_failed\n    return caught / bad, stopped / good\n";

const MAT_RESULTS = `{"days": False, "yesno": True, "value": None, "promise": True, "length": False}`;

export const lesson: Lesson = {
  id: "checks", chapter: "evals", title: "Choosing a grader", line: "Test text that has no single right answer", minutes: 32, question: "checks",
  see: "How to split a reply into yes-or-no questions, pick a grader for each, and test that grader.",
  builds: "Checks in code for a reply, and the sums that test them, in Python.",
  steps: [
    {
      id: "exact", kind: "show", title: "No single right reply",
      keep: "A written reply has no single right text, and a reply that is close to a right one can still be wrong.",
      beats: [
        { say: "Your [[test-set|test set]] has a written rule for each case, and a person marks each reply.\nAfter every change of the prompt, somebody must mark them all again.", pic: "A test set of cards, each with a message and a rule. A person with a pencil marks one reply after another. Then the prompt changes, and the pile of replies is unmarked again.", panel: scene("checksExact", 0) },
        { say: "Can a program mark them? The obvious way: keep one good reply for each message.\nA new reply passes only when `reply == expected`. This is an [[exact-match|exact match]].", pic: "A kept reply and a new reply, with a sign “equal?” between them.", panel: scene("checksExact", 1) },
        { say: `Take the message “${CABLE.message}” We kept this reply: “${said(EXACT.expected)}”\nAsked again, with [[sampling|sampling]], our small model said: “${EXACT.other}”`, pic: `The message “${CABLE.message}” The kept reply: “${flat(EXACT.expected)}” A new reply: “${EXACT.other}” A sign between them says “not equal”.`, panel: scene("checksExact", 2) },
        { say: `We gave the model ${EXACT.messages} of our messages ten more times each. Of those ${EXACT.messages * 10} replies, ${EXACT.right} had the right yes or no, or the right number.\n${EXACT.same ? `Only ${EXACT.same}` : "Not one"} had the same text as the kept reply.`, pic: `${EXACT.right} small squares, each with a check mark. Under them: the same text as the kept reply, ${EXACT.same}.`, panel: scene("checksExact", 3) },
        { say: "A good reply that you keep to compare with is called a [[reference-answer|reference answer]].\nCould a score say how close a new reply is to it?", pic: "The kept reply, now with the label “reference answer”. A new reply next to it, and a scale from 0 to 1 with a question mark.", panel: scene("checksExact", 4) },
        { say: `You know such a score: the [[cosine|cosine similarity]] of two [[embedding|embeddings]]. It says that two texts are about the same thing.\nThey can still say the opposite.`, pic: "Two sentences that differ by the word “not”, with a high score between them.", panel: scene("checksExact", 5) },
        { say: `Take a reference answer that says a guarantee ends on 14 August 2028. A right reply says: “${CLOSE.other}”\nNow a copy of the reference, in which we planted one fault: it says 2029.`, pic: `The reference answer: “${flat(WARRANTY.reply)}” A right reply: “${CLOSE.other}” The copy with the fault: “${flat(CLOSE.wrong)}” The year 2029 has a cross.`, panel: scene("checksExact", 6) },
        { say: `In our test, the right reply scores ${f2(CLOSE.scores.embeddings[0]!)}, and the wrong copy ${f2(CLOSE.scores.embeddings[1]!)}. A limit that passes the right one passes both.\nWe tried ${CLOSE.pairs.embeddings.n} messages so: in ${CLOSE.pairs.embeddings.wrong}, the wrong copy was at least as close.`, pic: `A line of scores from 0 to 1. The right reply stands at ${f2(CLOSE.scores.embeddings[0]!)} and the wrong copy at ${f2(CLOSE.scores.embeddings[1]!)}, further to the right. Under it: ${CLOSE.pairs.embeddings.wrong} of ${CLOSE.pairs.embeddings.n} pairs have the wrong copy at least as close.`, panel: scene("checksExact", 7) },
      ],
    },
    {
      id: "askexact", kind: "choice",
      ask: "A new prompt makes each reply start with “Thank you”. Your exact match test now fails all 40 cases. What does that tell you?",
      options: ["That the new prompt made the replies worse than before", "Only that texts changed, not whether they are right", "That the model now makes up more facts than it did"], ok: 1,
      miss: {
        0: "A test for equal text can’t tell better from worse. A better reply fails it too.",
        2: "The test does not look at any fact. It only asks whether the text is the same.",
      },
      hint: "What does this test compare?",
      then: ["Each reply now starts with other words, so none is equal. Some may be better than before, and some worse."],
    },
    {
      id: "criteria", kind: "show", title: "One question for each criterion",
      keep: "Split one mark into small yes-or-no questions, one for each criterion. A fail then says what to repair.",
      beats: [
        { say: `So don’t ask whether a reply is the right text. Ask what it must get right.\nHere is a customer with an opened desk mat: “${MAT.message}”`, pic: `The message “${MAT.message}” and its order: ${flat(MAT.order!)}`, panel: scene("checksCriteria", 0) },
        { say: "The page gives 30 days from delivery, also for an opened mat.\nThe order says delivered on 1 March, and today is 20 March. So 19 days have passed.", pic: `The page “${flat(MAT.page)}” Next to it, the order: ${flat(MAT.order!)} A line of 30 days, with 19 passed and 11 left.`, panel: scene("checksCriteria", 1) },
        { say: "Our model wrote: yes, you are still within your return window. Then: “you have 19 days remaining to request a refund”.\nIs this reply good or bad?", pic: `The whole reply: “${flat(MAT.reply)}”`, panel: scene("checksCriteria", 2) },
        { say: "It answers, and the yes is right. But 11 days remain, and not 19.\nOne mark for the whole reply hides which part went wrong.", pic: "In the reply, “Yes” has a check mark, and “19 days” a cross. One big “fail” stamp over the reply hides the check mark.", panel: scene("checksCriteria", 3) },
        { say: "So ask small questions, each with yes or no. Does it answer? Is the yes right? Is each number right?\nEach such question is a [[criterion|criterion]].", pic: "Three questions, each with a line into the reply: Does it answer the question? pass. Is the yes or no right? pass. Is each number right? fail.", panel: scene("checksCriteria", 4) },
        { say: "Add two more. Does it say only what the page and the order say? Does it promise only what the page gives?\nThe list, with what passes for each, is a [[rubric|rubric]].", pic: "Five questions, each with pass or fail. Is each number right? fail. The other four: pass. The list has the head “rubric”.", panel: scene("checksCriteria", 5) },
        { say: "The mat reply passes four and fails one. This is a wrong count: it gave the days that passed as the days left.\nSo you know what to repair, and the rule on time is fine.", pic: "The five marks, with the one fail at “Is each number right?”. An arrow from it goes to the sum of the days.", panel: scene("checksCriteria", 6) },
      ],
    },
    {
      id: "askcriteria", kind: "choice",
      ask: "Your rubric asks: “Is the reply correct and polite?” A rude reply has every fact right. What do you change?",
      options: ["Make it two questions, so each gets its own mark", "Keep one question, and fail the reply, as rude is bad", "Keep one question, and pass it, as facts matter most"], ok: 0,
      miss: {
        1: "A fail then does not say if the facts or the tone were wrong, so you don’t know what to repair.",
        2: "Then nobody sees the rude replies, and the customers still get them.",
      },
      hint: "What would you want to know from a fail?",
      then: ["One question for one thing. Then a fail in “polite” says that the tone needs work, and the facts are fine."],
    },
    {
      id: "code", kind: "show", title: "Questions that code can answer",
      keep: "A code check is a few lines that test one thing. Use code where a rule can name the failure.",
      beats: [
        { say: "Who answers these questions? A [[grader|grader]]: code, a model or a person.\nTry code first. It is fast, costs almost nothing, and gives the same answer each time.", pic: "Three graders in a row: code, a model, a person. The first one is marked.", panel: scene("checksCode", 0) },
        { say: "A [[assertion|code check]] is a few lines that test one thing. Tools call it an assertion.\nOne for the mat: each number of days in a reply must stand in the page, order or message.", pic: "The reply with “19 days” and “30-day”. Next to them, the numbers of days that the page, the order and the message name: 30, 14, and 3 to 7.", panel: scene("checksCode", 1) },
        { say: "No source says “19 days”, so this days check fails the reply, for the right reason.\nWe wrote five more checks.", pic: "“19 days” has a cross: in no source. The number 30 has a check mark.", panel: scene("checksCode", 2) },
        { say: "The value check looks for the value that the case needs, such as 2 meters. The yes-or-no check wants the first Yes or No to be the right one.\nBoth need a written answer.", pic: "Two check cards: “value”, with the needed value “2 m” written on the case card, and “yes or no”, with the word “yes” written on it.", panel: scene("checksCode", 3) },
        { say: "So these two work on a [[test-set|test set]], and not on the replies to real customers.\nFor those messages, nobody has written down the right answer.", pic: "A test set with a written answer on each card, and next to it a stream of live messages with no answer written.", panel: scene("checksCode", 4) },
        { say: "The promise check fails words such as “we will”, “free” or “money back”.\nThe order number check wants each order number in a reply to be in the order.", pic: `The promise check with its words: ${WORDS}. The order number check with an order number in a reply and the same one in the order.`, panel: scene("checksCode", 5) },
        { say: `The length check fails a reply over ${MOST} words.\nNone of the six reads what a reply means. Each one looks for one thing.`, pic: "Six check cards: days, value, yes or no, promise, order number, length. Each has a small picture of the one thing that it looks at.", panel: scene("checksCode", 6) },
      ],
    },
    {
      id: "askcode", kind: "choice",
      ask: "Say a new check wants the last day for a return to be the delivery day plus 30. Can it run on replies to real customers?",
      options: ["No, as only a model can find a date in a text", "Yes, as code can work out that day from each order", "No, as it needs a right answer, like the value check"], ok: 1,
      miss: {
        0: "Code can find a date in a text. It is a pattern of numbers and month names.",
        2: "It does need a right answer, but code can work it out from the order of this customer. No person has to write it first.",
      },
      hint: "Where does the right answer come from, for a customer who writes today?",
      then: ["A check works on live replies when code can find all that it needs, such as the order. The value check needs a person to write the value."],
    },
    {
      id: "others", kind: "show", title: "What code can’t see",
      keep: "Use the cheapest grader that can see the failure: code first, a model for meaning, a person for what is new or serious.",
      beats: [
        { say: `How much do the six checks find? Together they fail ${ANY.real} of our ${N.real} bad replies.\nBut a check can fail a bad reply for the wrong reason.`, pic: `${N.real} bad replies as squares, and ${ANY.real} of them fail a check. One of them fails for “money back”, although its fault is a wrong number.`, panel: scene("checksOthers", 0) },
        { say: `So count a catch only when the words that fail the check are the wrong words.\nThen code finds ${FOUND.real} of the ${N.real} bad replies.`, pic: `The same ${N.real} squares. ${FOUND.real} are marked as found for the right reason, and ${ANY.real - FOUND.real} as failed for another reason.`, panel: scene("checksOthers", 1) },
        { say: `We also planted one fault in each of ${N.planted} good replies, and code finds ${FOUND.planted} of them.\n${Word(LOOKED_FOR)} of our four kinds of planted fault are what a check looks for. So test your checks on real failures too.`, pic: `Two bars for the share that code finds: real bad replies ${FOUND.real} of ${N.real}, planted faults ${FOUND.planted} of ${N.planted}.`, panel: scene("checksOthers", 2) },
        { say: `By name: code found wrong yes or no in ${of("wrong yes or no")}, and empty promise in ${of("empty promise")}.\nWrong count in ${of("wrong count")}, and wrong rule in ${of("wrong rule")}.`, pic: `A table with a row for each mode: ${BY_NAME.map((x) => `${x.name}, code finds ${x.found} of ${x.n}`).join("; ")}. A last column says who sees the rest: a model or a person.`, panel: scene("checksOthers", 3) },
        { say: `Of ${name("not on the page").n} replies with a claim that is not on the page, code found ${name("not on the page").found}, for its promise.\nNo list of words holds every claim that a page lacks.`, pic: `The reply about a lamp with its two sentences: “we are unable to reserve an item” passes all checks, and “we can provide you with a reservation code” fails the promise check.`, panel: scene("checksOthers", 4) },
        { say: `The length check fails ${C.length.failed.real} of the ${N.real} bad replies, but not for what is wrong in them.\nOur model writes long when it is wrong. That is its habit, and no fault to repair.`, pic: `Two bars for the middle length of a reply in words: good replies ${LENGTHS.good}, bad replies ${LENGTHS.real}. A line at ${MOST} words.`, panel: scene("checksOthers", 5) },
        { say: `For meaning, take a model, as an [[llm-judge|LLM judge]]. You can ask it if the page backs a claim.\nBut test it first: our small model, as a judge, missed about half of the bad replies.`, pic: `A judge with the question “Does the page back each claim?”. Under it: of ${JUDGE.bad} bad replies, it caught ${JUDGE.caught}.`, panel: scene("checksOthers", 6) },
        { say: "A person reads what is new or serious, and checks the other graders.\nSo take the cheapest grader that can see the failure.", pic: "Code, model and person in a row, each with the failures it can see. An arrow goes from left to right: take the first that can see it.", panel: scene("checksOthers", 7) },
      ],
    },
    {
      id: "askgrader", kind: "choice",
      ask: "Which of these failures needs a model or a person, and not code alone?",
      options: ["A reply that names an order number which is not in the order", "A reply about delivery to a message about a refund", "A reply that is over the 100 words that your team allows"], ok: 1,
      miss: {
        0: "Code can find each order number in the reply and look for it in the order.",
        2: "Counting words is a rule, and code follows a rule exactly.",
      },
      hint: "For which one must somebody understand what the reply means?",
      then: ["Code can count and compare. It can’t tell what a reply is about. For that you need a model, tested first, or a person."],
    },
    {
      id: "scale", kind: "show", title: "Pass or fail, or 1 to 5?",
      keep: "Start with pass or fail for one named failure. A scale needs a written rule for each step.",
      beats: [
        { say: "Why yes or no? You could ask a grader for a mark from 1 to 5.\nSay a reply gets 3.4. What do you repair?", pic: "A reply with the mark 3.4 and a question mark.", panel: scene("checksScale", 0) },
        { say: "A yes-or-no question names one thing. When “Does it promise only what the page gives?” fails, you know what to repair.", pic: "The same reply with one question, “Does it promise only what the page gives?”, and a cross at one sentence.", panel: scene("checksScale", 1) },
        { say: "Also, a 3 and a 4 are hard to tell apart, even for two people.\nSo start with pass or fail.", pic: "Two people with the same reply: one gives 3, the other 4. Below, both give “fail” to one question.", panel: scene("checksScale", 2) },
        { say: "A scale can work when each step has its own written rule.\nThen a 2 says something that a 3 does not.", pic: "A scale from 1 to 5, and beside each number one line that says what it takes.", panel: scene("checksScale", 3) },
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
      keep: "Each criterion goes to the cheapest grader that can see it, and each one has its own share of passes.",
      beats: [
        { say: "A customer asks about the opened mat, and the model writes its reply.\nThe rubric asks five questions about it.", pic: "The message, the page and the order go into the model. A reply comes out, and a list of five questions stands next to it.", panel: scene("checksWhole", 0) },
        { say: "Code checks run first. The days check fails the reply, as 19 days stand in no source.", pic: "The box of code checks: the days check has a cross.", panel: scene("checksWhole", 1) },
        { say: "Questions about meaning go to a model: does the reply say only what the page and order say?\nThat model is tested first.", pic: "A second box, a model, takes the question about meaning. Beside it, a small card: “tested on graded replies”.", panel: scene("checksWhole", 2) },
        { say: "A person reads replies that are new or serious, and now and then some others, to check the graders.", pic: "A third box, a person, with a few replies marked “new” and “serious”.", panel: scene("checksWhole", 3) },
        { say: "Every criterion has its own share of passes.\nSo after a change you see which one got worse.", pic: "Five bars, one for each criterion, before and after a change. One bar is lower after it.", panel: scene("checksWhole", 4) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can split a reply into yes-or-no questions, and pick a grader for each one.\nNext, you see what a grade costs, and how a check that looks good can fail." },
    {
      id: "why", kind: "show", title: "Why not count shared words?",
      keep: "Counting shared words is cheap, but it gives little weight to the one word that makes a fact wrong.",
      beats: [
        { say: "For a [[label|label]] or a field, exact match works, as there is one right value.\nFor free text it fails, as you saw.", pic: "A label field with one right value and a check mark. A written reply next to it with a cross at “equal?”.", panel: scene("checksWhy", 0) },
        { say: "Teams that build translation programs met this first. Grading by people was slow and costly, so they counted shared words.\n[[bleu|BLEU]] does this.", pic: "A translation by a program above a translation by a person. The words that both use are marked.", panel: scene("checksWhy", 1) },
        { say: "[[rouge|ROUGE]] does the same for summaries: how much of a person’s summary stands in the new one.", pic: "A summary of a person above a shorter one of a program. The shared words are marked in the first one.", panel: scene("checksWhy", 2) },
        { say: "Such counts are cheap. But one wrong word can change a fact, and the count hardly moves.", pic: "Two replies that differ by one number, with two scores that are nearly the same.", panel: scene("checksWhy", 3) },
        { say: "Code checks look at the fact itself. Teams write them as unit tests that run after every change.\nTools such as promptfoo have ready ones.", pic: "A list of checks, such as “contains: 14 days”, each with a check mark or a cross, next to a prompt that changed.", panel: scene("checksWhy", 4) },
      ],
    },
    {
      id: "shared", kind: "show", title: "Shared words, by hand",
      keep: "Shared words ÷ all different words of both texts. A wrong reply can keep nearly every word.",
      beats: [
        { say: `Take a reference answer: “${HAND.reference}”\nSay a right reply reads: “${HAND.right}”`, pic: `The reference “${HAND.reference}” and under it the right reply “${HAND.right}”.`, panel: scene("checksShared", 0) },
        { say: `Both have “opened” and “headphones”, so ${HANDS.right.same} shared words.\nAll different words of both are ${HANDS.right.all}. So the score is ${HANDS.right.same} ÷ ${HANDS.right.all} = ${f2(HANDS.right.score)}.`, pic: `The two sentences, with “opened” and “headphones” marked in both. ${HANDS.right.same} ÷ ${HANDS.right.all} = ${f2(HANDS.right.score)}.`, panel: scene("checksShared", 1) },
        { say: `Now a wrong reply: “${HAND.wrong}”\nIt shares ${HANDS.wrong.same} of ${HANDS.wrong.all} different words: ${HANDS.wrong.same} ÷ ${HANDS.wrong.all} = ${f2(HANDS.wrong.score)}.`, pic: `The reference and the wrong reply “${HAND.wrong}”, with its ${HANDS.wrong.same} shared words marked. 40 has a cross. ${HANDS.wrong.same} ÷ ${HANDS.wrong.all} = ${f2(HANDS.wrong.score)}.`, panel: scene("checksShared", 2) },
        { say: "The score is shared words ÷ all different words of both texts.\nThe wrong reply wins, as it keeps nearly every word.", pic: `Two bars: right reply ${f2(HANDS.right.score)} and wrong reply ${f2(HANDS.wrong.score)}. Under them, the formula shared ÷ all different words.`, panel: scene("checksShared", 3) },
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
      id: "limit", kind: "show", title: "No limit fits",
      keep: "One score for a whole reply needs a limit, and in our test no limit separated right from wrong.",
      beats: [
        { say: `Back to the ${CLOSE.pairs.words.n} messages with a reference and a wrong copy.\nWith shared words, the copy was at least as close in ${CLOSE.pairs.words.wrong}. With embeddings, in ${CLOSE.pairs.embeddings.wrong}.`, pic: `Two bars out of ${CLOSE.pairs.words.n}: shared words ${CLOSE.pairs.words.wrong}, embeddings ${CLOSE.pairs.embeddings.wrong}. A wrong copy at least as close.`, panel: scene("checksLimit", 0) },
        { say: `Is it always so bad? No. For ${CLOSE.references.words.n} messages, we also wrote a short reference answer by hand.\nWith shared words, the good reply beat its wrong copy in ${CLOSE.references.words.n - CLOSE.references.words.wrong}.`, pic: `A reference answer, a good reply and its wrong copy. A mark: the good one scores higher in ${CLOSE.references.words.n - CLOSE.references.words.wrong} of ${CLOSE.references.words.n} pairs.`, panel: scene("checksLimit", 1) },
        { say: "But a grader sees one reply at a time, so it needs one limit for all of them.", pic: "Many replies on one line of scores, right and wrong mixed, and one vertical line that must split them.", panel: scene("checksLimit", 2) },
        { say: `With shared words, the best limit still failed ${CLOSE.limit.words.goodFail} of ${CLOSE.limit.words.n} good replies, and passed ${CLOSE.limit.words.wrongPass} of ${CLOSE.limit.words.n} wrong ones.\nAnd we picked it on these same replies.`, pic: `The line of scores with the best limit: ${CLOSE.limit.words.goodFail} of ${CLOSE.limit.words.n} good replies stand below it, and ${CLOSE.limit.words.wrongPass} of ${CLOSE.limit.words.n} wrong ones above it.`, panel: scene("checksLimit", 3) },
      ],
    },
    {
      id: "price", kind: "show", title: "What a grade costs",
      keep: "Code costs almost nothing, a model a few euros, and a person hundreds.",
      beats: [
        { say: `Say ${n(SAY.replies)} replies a run, and ${SAY.questions} questions about each.\nCode checks cost almost nothing, once somebody has written them.`, pic: `${n(SAY.replies)} replies, each with ${SAY.questions} questions. Next to code: cost about 0.`, panel: scene("checksPrice", 0) },
        { say: `A model is paid by the token. In our test, one call with one question had ${PRICE.inputTokens} input tokens on average.\nSay it writes ${SAY.outTokens} tokens: a reason and a verdict.`, pic: `One call: ${PRICE.inputTokens} tokens go in, with the page, the order, the message, the reply and the question. ${SAY.outTokens} tokens come out, with a reason and “pass” or “fail”.`, panel: scene("checksPrice", 1) },
        { say: `There are ${n(SAY.replies)} × ${SAY.questions} = ${n(CALLS)} calls, so ${n(CALLS)} × ${PRICE.inputTokens} = ${n(INPUT)} input tokens.\nSay ${SAY.inPrice} euro for a million: that is ${f2(IN_EUROS)} euros.`, pic: `${n(CALLS)} calls × ${PRICE.inputTokens} input tokens = ${n(INPUT)}. At ${SAY.inPrice} euro for a million, ${f2(IN_EUROS)} euros.`, panel: scene("checksPrice", 2) },
        { say: `Say a person needs ${SAY.minutes} minute for a reply, so about ${Math.round(HOURS)} hours for ${n(SAY.replies)}.\nAt ${SAY.hour} euros an hour, that is ${n(PERSON_EUROS)} euros, and two working days.`, pic: `A person: ${n(SAY.replies)} minutes = ${HOURS.toFixed(1)} hours. ${HOURS.toFixed(1)} × ${SAY.hour} = ${n(PERSON_EUROS)} euros.`, panel: scene("checksPrice", 3) },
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
      id: "promise", kind: "show", title: "A check that looks careful",
      keep: "A check can look sensible. Before you trust it, count what it does to the good replies.",
      beats: [
        { say: `Here is the promise check in full. A reply fails when it holds one of these: ${WORDS}.`, pic: `The words of the check: ${WORDS}. A reply with one of them is marked with a cross.`, panel: scene("checksPromise", 0) },
        { say: `It looks sensible, as a shop must keep what a reply promises.\nIt fails ${C.promise.failed.real} of our ${N.real} bad replies, and ${C.promise.failed.planted} of the ${N.planted} planted ones.`, pic: `Bad replies that fail: real ${C.promise.failed.real} of ${N.real}, planted ${C.promise.failed.planted} of ${N.planted}.`, panel: scene("checksPromise", 1) },
        { say: `But only ${C.promise.found.real} of the ${C.promise.failed.real} fail for what is wrong in them.\nAnd how many good replies does it fail?`, pic: `Of the ${C.promise.failed.real} real bad replies that fail, ${C.promise.found.real} are marked as found for the right reason. ${N.good} good replies with a question mark.`, panel: scene("checksPromise", 2) },
      ],
    },
    {
      id: "guesspromise", kind: "choice", guess: true,
      ask: `Of the ${N.good} good replies, how many does this promise check fail?`,
      options: [`About 2 of ${N.good}`, `About ${C.promise.failed.good} of ${N.good}`, `About 30 of ${N.good}`], ok: 1,
      miss: {},
      hint: "Think of a helpful reply that uses these words and promises nothing new.",
      then: [`${C.promise.failed.good} of ${N.good}. That is almost 1 in 4 good replies.`],
    },
    {
      id: "alarms", kind: "show", title: "Why good replies fail",
      keep: "A check reads words, and not what a sentence does. Read the replies that a check fails.",
      beats: [
        { say: `One good reply ends: “please feel free to reach out to our support team.”\nThe word “free” is there, but it offers no gift.`, pic: `The message “${GIFT.message}” and the whole reply: “${flat(GIFT.reply)}” The word “free” is marked. The reply has a check mark, and the check has a cross.`, panel: scene("checksAlarms", 0) },
        { say: `Another says: “you can ask for your money back within 30 days of delivery”.\nThose are the words of the page, and the check fails the reply.`, pic: `The message “${LAST.message}” and the whole reply: “${flat(LAST.reply)}” The words “money back” are marked, and also in the page.`, panel: scene("checksAlarms", 1) },
        { say: `All six checks together fail ${ANY.good} of the ${N.good} good replies.\nSo read the replies that a check fails, and see if it was right.`, pic: `${N.good} good replies as squares, ${ANY.good} of them with a cross from a check. A person reads them.`, panel: scene("checksAlarms", 2) },
      ],
    },
    {
      id: "repair", kind: "show", title: "Repair it, and test it again",
      keep: "A repair that fails fewer good replies also catches fewer bad ones. Test it on replies that it was not made from.",
      beats: [
        { say: "Change the rule: skip a sentence with not, cannot, can’t, unable or “feel free”.\nAlso allow a word that the page uses, such as “money back”.", pic: `The two new rules: skip a sentence with ${SKIP_WORDS.map(curly).join(", ")}; allow a promise word that the page uses. The “money back” of the refund page is marked.`, panel: scene("checksRepair", 0) },
        { say: "We made this repair from the replies that you just saw, so it fits them.\nThe test is on other replies, to other messages, which it was not made from.", pic: "Two piles of replies: one that the repair was made from, and a second one that stays closed until the rule is written.", panel: scene("checksRepair", 1) },
        { say: `There, the old rule fails ${NEW.good.before} of ${NEW.good.n} good replies. The new one fails ${NEW.good.after}.\nThat is better. Now look at the bad ones.`, pic: `Good replies failed: before ${NEW.good.before} of ${NEW.good.n}, after ${NEW.good.after} of ${NEW.good.n}.`, panel: scene("checksRepair", 2) },
        { say: `Of ${NEW.real.n} real bad replies, the old rule fails ${NEW.real.before} and the new one ${NEW.real.after}.\nOf ${NEW.planted.n} planted faults, it is ${NEW.planted.before} before and ${NEW.planted.after} after.`, pic: `Bad replies caught, before and after: real ${NEW.real.before} and ${NEW.real.after} of ${NEW.real.n}, planted ${NEW.planted.before} and ${NEW.planted.after} of ${NEW.planted.n}.`, panel: scene("checksRepair", 3) },
        { say: `This is the price of the repair. One planted reply says: “${SLIPPED}”\nIt has a “not”, so the new rule skips the promise.`, pic: `The reply “${said(HIDDEN)}” The word “not” and the words “we will” are marked, and the check says pass.`, panel: scene("checksRepair", 4) },
        { say: "A list of words can’t tell what a “not” belongs to.\nFor this failure, a model is worth a try, once you have tested it.", pic: "Two sentences with “not”: in one it refuses, and in the other it only sets a condition for a promise. A question mark for the word list, and an arrow to a model with a test card.", panel: scene("checksRepair", 5) },
      ],
    },
    {
      id: "askrepair", kind: "choice",
      ask: "Your check for a phone number also fails 6 good replies that quote your shop’s number. You allow that number. How do you test the change?",
      options: ["Run it on the same 6 replies again, and see that all of them pass now", "Run it on other graded replies, and count both kinds of mistake", "Count only how many of the good replies it still fails after the change"], ok: 1,
      miss: {
        0: "They pass because you wrote the change for them. That says nothing about other replies.",
        2: "A change that fails fewer good replies can also catch fewer bad ones. You don’t see that here.",
      },
      hint: "Two things can change: the good replies that fail, and the bad ones that pass.",
      then: ["A repair is made from some replies, so test it on others. Count both groups, as a repair can lose catches."],
    },
    {
      id: "unread", kind: "show", title: "When a check can’t read",
      keep: "A check needs a third result, can’t read. Pass and fail must mean what they say.",
      beats: [
        { say: `A check can also fail a reply that it can’t read. A customer asks if cancelling costs anything.\nThe reply: “${CANCEL.reply}”`, pic: `The message “${CANCEL.message}” and the reply “${CANCEL.reply}” with a check mark.`, panel: scene("checksUnread", 0) },
        { say: `It is right. But it has no Yes or No, so the yes-or-no check fails it.\nAll ${C.yesno.failed.good} good replies that it fails are like that.`, pic: `The check looks for “Yes” or “No” and finds none. ${C.yesno.failed.good} good replies fail for that.`, panel: scene("checksUnread", 1) },
        { say: "The check could not read the reply, and called it wrong.\nSo give a check three results: pass, fail and can’t read.", pic: "Three results: pass, fail, and a third box, can’t read, with the reply in it.", panel: scene("checksUnread", 2) },
        { say: `A model or a person then reads the replies with the third result.\nHere they are ${UNREAD.good} good replies, ${UNREAD.real} bad ones and ${UNREAD.planted} planted ones.`, pic: `Replies go from code to a model or a person: ${UNREAD.good} good, ${UNREAD.real} bad and ${UNREAD.planted} planted ones.`, panel: scene("checksUnread", 3) },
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
      id: "build", kind: "build", title: "Build the checks", keep: "You wrote two checks, the list of fails, a share of passes and a test of a check.",
      task: [
        "`unknown_days(named, allowed)` gives the numbers of days that no source names. `makes_promise(reply, page)` is the repaired promise check.",
        "`failed_checks(results)` lists the checks that failed. `share_passed(results)` is the share of passes of one check. `caught_and_stopped(is_bad, failed)` tests a check.",
      ],
      given: GIVEN,
      data: ["checked_replies"],
      parts: [
        {
          title: "Days that nobody gave",
          say: "`named` holds the numbers of days in a reply, and `allowed` those of the page, the order and the message. The loop keeps each number that no source names. Which number is that?",
          code: "def unknown_days(named, allowed):\n    unknown = []\n    for number in named:\n        if ___:\n            unknown.append(number)\n    return unknown\n",
          fill: ["number not in allowed"],
          python: [
            { code: "unknown = []", means: "An empty list. It collects the numbers that no source names." },
            { code: "number not in allowed", means: "True when the list allowed does not hold the number." },
          ],
          tests: [
            { why: "The mat: 30 is on the page, 19 is nowhere", call: "unknown_days([30, 19, 3, 7], [30, 14, 3, 7])", want: "[19]" },
            { why: "A number that the page gives", call: "unknown_days([14], [30, 14])", want: "[]" },
          ],
          hint: "The mat reply named 19 days, and no source did.",
        },
        {
          title: "A promise, but not after a “not”",
          say: "`new_words` are the promise words that the page does not use. For each sentence of the reply, `promises` says if it has one, and `skipped` if it has a skip word. When is the sentence a promise?",
          code: "def makes_promise(reply, page):\n    new_words = []\n    for word in PROMISE_WORDS:\n        if not has_any(page, [word]):\n            new_words.append(word)\n    for sentence in sentences(reply):\n        promises = has_any(sentence, new_words)\n        skipped = has_any(sentence, SKIP_WORDS)\n        if ___:\n            return True\n    return False\n",
          fill: ["promises and not skipped"],
          python: [{ code: "return True", means: "The function stops at the first sentence that is a promise. When the loop ends without one, it returns False." }],
          tests: [
            { why: "“Feel free” is no promise", call: `makes_promise("Please feel free to reach out.", "")`, want: "False" },
            { why: "A promise that the page does not give", call: `makes_promise("We will send a new one today.", "")`, want: "True" },
            { why: "A word that the page uses is allowed", call: `makes_promise("${REFUND}", "${REFUND}")`, want: "False" },
            { why: "A sentence with “cannot” is skipped", call: `makes_promise("We cannot give your money back.", "")`, want: "False" },
          ],
          hint: "It must hold a promise word, and no skip word.",
        },
        {
          title: "Every check that failed",
          say: "`results` holds one result for each check: True is a pass, False a fail, and None means that the check could not tell. The loop collects the names of the fails. Which results are fails?",
          code: "def failed_checks(results):\n    failed = []\n    for name in results:\n        passed = results[name]\n        if ___:\n            failed.append(name)\n    return failed\n",
          fill: ["passed == False"],
          python: [
            { code: "for name in results:", means: "Takes each name of the dictionary, in order." },
            { code: "results[name]", means: "The result of the check with this name." },
          ],
          tests: [
            { why: "The mat reply: two fails, and one can’t tell", call: `failed_checks(${MAT_RESULTS})`, want: "['days', 'length']" },
            { why: "Nothing failed", call: `failed_checks({"days": None, "promise": True})`, want: "[]" },
          ],
          hint: "A check that could not tell has not found a fault.",
        },
        {
          title: "Share that passed",
          say: "`results` holds what one check said on many replies. `seen` counts the replies that it could grade, and `passed` those that passed. What is the share?",
          code: "def share_passed(results):\n    passed = 0\n    seen = 0\n    for result in results:\n        if result is not None:\n            seen += 1\n            if result:\n                passed += 1\n    return ___\n",
          fill: ["passed / seen"],
          tests: [
            { why: "One reply that the check could not grade", call: "share_passed([True, True, True, False, None])", want: "0.75" },
            { why: "All that it could grade passed", call: "share_passed([True, None, None])", want: "1.0" },
          ],
          hint: "The replies that the check could not grade are not part of the share.",
        },
        {
          title: "Test the check itself",
          say: "`is_bad` says which replies are bad, and `failed` which ones the check failed. The code counts both groups. It gives back two shares: bad ones caught, and good ones failed. Which are they?",
          code: "def caught_and_stopped(is_bad, failed):\n    bad = good = caught = stopped = 0\n    for bad_reply, check_failed in zip(is_bad, failed):\n        if bad_reply:\n            bad += 1\n            caught += check_failed\n        else:\n            good += 1\n            stopped += check_failed\n    return ___\n",
          fill: ["caught / bad, stopped / good"],
          python: [
            { code: "zip(is_bad, failed)", means: "Takes one mark from each list at a time." },
            { code: "caught += check_failed", means: "True counts as 1 and False as 0." },
          ],
          tests: [
            { why: "3 of 4 bad ones caught, 1 of 2 good ones failed", call: "caught_and_stopped([True, True, True, True, False, False], [True, True, True, False, True, False])", want: "(0.75, 0.5)" },
          ],
          hint: "Caught is a share of the bad replies, and stopped of the good ones.",
        },
      ],
      play: `for name, check in [("days", days_fails), ("promise", promise_fails), ("length", length_fails)]:
    said = groups(check)
    for bad in ["real", "planted"]:
        is_bad = [True] * len(said[bad]) + [False] * len(said["good"])
        caught, stopped = caught_and_stopped(is_bad, said[bad] + said["good"])
        print(name, bad, "caught", round(100 * caught), "%, good failed", round(100 * stopped), "%")`,
      tries: {
        say: "Change one line and run it. A press puts the line last.",
        lines: [
          { name: "a friendly sentence", code: `print(makes_promise("Please feel free to reach out.", ""))` },
          { name: "a promise after “not”", code: `print(makes_promise("If the code does not work, we will send you a new one.", ""))` },
          { name: "right days, wrong start", code: `print(unknown_days(days_named("You can still send them back within 14 days of opening them."), days_named(checked_replies["pages"]["refund-policy"])))` },
        ],
      },
      starter: "def unknown_days(named, allowed):\n    # the numbers that no source names\n    return []\n\ndef makes_promise(reply, page):\n    # True for a promise that the page does not give\n    return False\n\ndef failed_checks(results):\n    # the names of the fails\n    return []\n\ndef share_passed(results):\n    # the share that passed\n    return 0\n\ndef caught_and_stopped(is_bad, failed):\n    # caught, stopped\n    return 0, 0\n",
      tests: [
        { why: "The mat: 30 is on the page, 19 is nowhere", call: "unknown_days([30, 19, 3, 7], [30, 14, 3, 7])", want: "[19]" },
        { why: "“Feel free” is no promise", call: `makes_promise("Please feel free to reach out.", "")`, want: "False" },
        { why: "A promise that the page does not give", call: `makes_promise("We will send a new one today.", "")`, want: "True" },
        { why: "A word that the page uses is allowed", call: `makes_promise("${REFUND}", "${REFUND}")`, want: "False" },
        { why: "Only the fails are listed", call: `failed_checks(${MAT_RESULTS})`, want: "['days', 'length']" },
        { why: "A can’t tell does not count", call: "share_passed([True, True, True, False, None])", want: "0.75" },
        { why: "3 of 4 caught, 1 of 2 failed", call: "caught_and_stopped([True, True, True, True, False, False], [True, True, True, False, True, False])", want: "(0.75, 0.5)" },
      ],
      hints: [
        "A number that no source names is a fail. A sentence is a promise when it has a promise word and no skip word.",
        "A fail is the value False. The share is of the replies that the check could grade.",
        "`number not in allowed`, `promises and not skipped`, `passed == False`, `passed / seen` and `caught / bad, stopped / good`.",
      ],
      solution: `${UNKNOWN}\n${PROMISE}\n${FAILED}\n${SHARE}\n${TEST}`,
      then: [
        `These are our ${N.good} good replies, ${N.real} bad ones and ${N.planted} planted ones. The days check catches little and fails no good one. The promise check here is the repaired one.`,
        `On these replies it fails ${REPAIR.here.after.good} of ${N.good} good ones. It was made from them, so expect worse on new ones.`,
        "Press “right days, wrong start”. The reply counts from the wrong day, and the days check still passes it.",
        "`share_passed` stops with a `ZeroDivisionError` when the check could grade no reply. There is no share then.",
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
    { title: "LLM evals: everything you need to know", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/", year: 2026, backs: "Code where a rule can name the failure, a model where judgment is needed, and pass or fail for one named thing." },
    { title: "Demystifying evals for AI agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", year: 2026, backs: "Code, model and person graders, and reading what a grader rejects." },
    { title: "Define success criteria and build evaluations", from: "Anthropic", url: "https://platform.claude.com/docs/en/test-and-evaluate/develop-tests", year: 2026, backs: "Code grading is fast and reliable, and lacks nuance. A scale of 1 to 5 can be used." },
    { title: "BLEU: a method for automatic evaluation of machine translation", from: "Papineni and others", url: "https://aclanthology.org/P02-1040.pdf", year: 2002, backs: "Grading by people is slow and costly, so shared word runs are counted." },
    { title: "ROUGE: a package for automatic evaluation of summaries", from: "Chin-Yew Lin", url: "https://aclanthology.org/W04-1013.pdf", year: 2004, backs: "How much of a reference summary is found in another summary." },
    { title: "Your AI product needs evals", from: "Hamel Husain", url: "https://hamel.dev/blog/posts/evals/", year: 2024, backs: "Code checks are unit tests that run on each change." },
  ],
};
