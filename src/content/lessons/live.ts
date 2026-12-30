import { APPS, BOTH, CASES, CHOOSE, CLICKERS, CLICKS, COMPLAINTS as C, DAILY, DAY, ERRORS, FELL, FEW, GROUP, HAND, JUDGE, JUDGE_TEST, JUDGED, LESS, MIXED, MONTHS, MOVING, NAIVE, NORMAL, PER, PUBLISHED, RANGE, RULE_NAMES, RULES, SERIES, SIZES, SMALL_FALL, SPAN, TRIES, TWO_PILES, WEEK, WINDOW } from "../../lesson/scenes/live.data";
import type { Lesson } from "../types";
import { scene } from "./scene";

const [SMALL, MID, BIG] = SIZES as [number, number, number];
const num = (n: number) => n.toLocaleString("en-US");
const percent = (share: number) => Math.round(share * 1000) / 10;
const P = percent(NORMAL), F = percent(FELL), L = percent(LESS), LINE = percent(HAND.line), WEEKLINE = percent(HAND.weekLine);
const SHARE = Math.round((100 * DAILY.passed) / DAILY.picked);
const { a: A, b: B } = CLICKS;
/** The fails that put a day of 20 replies under 85%. */
const FAILS = SMALL - Math.ceil(NAIVE.line * SMALL) + 1;
const POINTS = percent(HAND.error);
/** Of 3 tries of the small test, about how many miss the fall. */
const MISSED = Math.round(3 * (1 - (CASES.seen[0]! + CASES.seen[1]!) / 200));

const GIVEN = `import math, random

def standard_error(share, graded):
    """How far a share of \`graded\` replies moves by luck."""
    return math.sqrt(share * (1 - share) / graded)

def simulate(graded_a_day, before, after, seed=1, quiet=30, more=30, moves=0.0):
    """Simulated days, each as (passed, graded): \`quiet\` days at the share \`before\`, then \`more\` days at \`after\`.
    With \`moves\`, the true share also wanders, and each day keeps most of the day before."""
    rng = random.Random(seed)
    days, moved = [], rng.gauss(0, moves)
    for day in range(quiet + more):
        if day:
            moved = ${MOVING.keep} * moved + math.sqrt(1 - ${MOVING.keep} ** 2) * rng.gauss(0, moves)
        quality = (before if day < quiet else after) + moved
        days.append((sum(rng.random() < quality for _ in range(graded_a_day)), graded_a_day))
    return days
`;

const PLAY = `print("20 graded a day, the passes of the last 7 quiet days:", [passed for passed, graded in daily_passes[23:30]])
print("and of the first 7 days after the fall:             ", [passed for passed, graded in daily_passes[30:37]])
print("In this try, the alert comes on day", days_until_alert(daily_passes, ${NORMAL}, ${SERIES.quiet}))

def middle(graded_a_day, tries=100):
    found = [days_until_alert(simulate(graded_a_day, ${NORMAL}, ${FELL}, seed), ${NORMAL}, 30) or 31
             for seed in range(tries)]
    return sorted(found)[tries // 2]

for n in (20, 50, 100):
    print(f"{n:3} graded a day: in half of the tries, the alert comes by day {middle(n)}")`;

const SPANS = `def spans_with_alert(rule, moves=0.0):
    hit = 0
    for seed in range(100):
        days = simulate(50, ${NORMAL}, ${NORMAL}, seed, quiet=0, more=${SPAN} + 6, moves=moves)
        hit += any(rule(days[t - 7 : t]) for t in range(7, len(days) + 1))
    return hit

seven = lambda week: alert(week, ${NORMAL})
print("of 100 quiet spans of ${SPAN} days, with 50 replies a day, those with a false alarm:")
print("under 85% on one day:             ", spans_with_alert(lambda week: week[-1][0] / 50 < ${NAIVE.line}))
print("7 days under the line:            ", spans_with_alert(seven))
print("the same, when real quality moves:", spans_with_alert(seven, moves=${MOVING.spread}))`;

const WITH_JUDGE = `# This judge passes 95 of 100 good replies and catches 70 of 100 bad ones.
seen = lambda good: ${JUDGE.tpr} * good + (1 - ${JUDGE.tnr}) * (1 - good)
print("the judge reports", round(100 * seen(${NORMAL}), 1), "% on quiet days, and", round(100 * seen(${FELL}), 1), "% after the fall")
for n in (20, 50, 100):
    days = sorted(days_until_alert(simulate(n, seen(${NORMAL}), seen(${FELL}), s), seen(${NORMAL}), 30) or 31 for s in range(100))
    print(f"{n:3} a day: the alert comes by day {days[50]}")`;

const SMALL_GROUP = `# 5 of 100 replies are about a new product. There, the share of passes falls from 90% to 40%.
total = ${1 - GROUP.share} * ${NORMAL} + ${GROUP.share} * ${GROUP.fell}
print("all replies pass", round(100 * total, 1), "%")
for label, n, after in (("all replies, 50 a day", ${GROUP.daily}, total), ("the new product, 10 a day", ${GROUP.own}, ${GROUP.fell})):
    days = sorted(days_until_alert(simulate(n, ${NORMAL}, after, s, more=60), ${NORMAL}, 30) or 61 for s in range(500))
    print(f"{label:26} the alert comes by day {days[250]}")`;

export const lesson: Lesson = {
  id: "live", chapter: "evals", title: "Monitoring quality in production", line: "Notice when real answers get worse", minutes: 36, question: "live",
  see: "How to watch the replies of a live app, find what moved, and get an alert that you can trust.",
  builds: "A fair sample, an alert rule and the count of days until its alert, in Python.",
  steps: [
    {
      id: "watch", kind: "show", title: "A wrong reply raises no error",
      keep: "Your servers see no error in a wrong reply, and a fixed test set stays still while messages, pages and models move: drift.",
      beats: [
        { say: "Say your new prompt passed its tests. A few users got it first, and now all of them have it.\nYou want to watch it. But what do you watch?", pic: "A new prompt goes from a few users to all of them. Under them, a watching eye with a question mark.", panel: scene("liveWatch", 0) },
        { say: "Your servers already report errors and slow calls.\n**A wrong reply is neither** of the two. It comes back quickly, with “200 OK”.", pic: "A server chart of errors and time, both flat. Under it, a reply with a wrong sentence, marked with a cross, and the label 200 OK.", panel: scene("liveWatch", 1) },
        { say: "Your test set still passes. Then, in March, complaints go up.\n**You released nothing.** What changed?", pic: "A test set with a pass mark on each case. A line of complaints that rises in March. A list of releases with nothing new.", panel: scene("liveWatch", 2) },
        { say: "**The test set stands still.** It asks the same messages every time, and the world around your app does not.\nSay you start to sell gift cards. No case asks about them.", pic: "A fixed box of test cases. Outside it, new messages about gift cards arrive, and no case covers them.", panel: scene("liveWatch", 3) },
        { say: "Or a page changes. Say the returns page now gives 14 days, and not 30.\nYour code is as before, but **the search hands the model another text**.", pic: "The way of a message: message, search, page, prompt, model, reply. On the returns page, 30 days becomes 14 days, and the page is marked.", panel: scene("liveWatch", 4) },
        { say: `The model behind one name can change. Researchers asked GPT-4 if numbers are prime. By June 2023 it called almost every number not prime.\nRight answers went from ${PUBLISHED.march}% in March to ${PUBLISHED.june}%. An older model got better in those months.`, pic: `One model name, GPT-4, at two dates, March and June 2023. Two bars for the share of right answers: ${PUBLISHED.march}% and ${PUBLISHED.june}%. Under them, an older model whose bar rose, from ${PUBLISHED.older.march}% to ${PUBLISHED.older.june}%.`, panel: scene("liveWatch", 5) },
        { say: `The servers that run a model can have faults. Anthropic wrote that one such fault hit ${PUBLISHED.affected}% of the requests to a model in its worst hour.\nTheir own tests **did not show what users saw**.`, pic: `100 requests as small squares. ${PUBLISHED.affected} are marked: the fault hit them in the worst hour. Under them, their own tests, which did not show it.`, panel: scene("liveWatch", 6) },
        { say: "Messages, pages, models and servers can all move, while your test set does not. This is **[[drift|drift]]**.\nSo a passed test alone does not tell you that all is well.", pic: "The way of a message, with a mark on each thing that can move: the messages, the page, the model and the server.", panel: scene("liveWatch", 7) },
      ],
    },
    {
      id: "askdrift", kind: "choice",
      ask: "A team changes nothing in its app. Its test set still passes, and messages of the old kinds still pass. All the new fails are about a product that started last week. What moved?",
      options: ["The model, or the servers that run it", "What customers send", "The test set, which has fallen behind"], ok: 1,
      miss: {
        0: "A change at the model would reach the old kinds of messages and the test set too.",
        2: "Every case of the test still passes. A test is also no part of a reply.",
      },
      hint: "Which messages fail, and which still pass?",
      then: ["The app works as before on what it saw before. Customers now ask about a new thing, and your test set has no case for it yet."],
    },
    {
      id: "moved", kind: "show", title: "Find out what moved",
      keep: "Read the complaints, look at what changed and run the test set: if it fell, something on the way of a message moved, and if not, read today’s replies.",
      beats: [
        { say: "A search starts in one of two ways: complaints go up, or a check on your replies sends an **[[alert|alert]]**, a message that says “look”.\nBack to March, and its complaints.", pic: "Two starts of a search: a line of complaints that rises, and an alert from a check on the replies.", panel: scene("liveMoved", 0) },
        { say: `More complaints can just mean more chats, so **count them per 1,000 chats**.\nSay February had ${C.february[0]} complaints in ${num(C.february[1])} chats: ${PER.february} per 1,000.`, pic: `February: ${C.february[0]} complaints in ${num(C.february[1])} chats, ${PER.february} per 1,000.`, panel: scene("liveMoved", 1) },
        { say: `Now say March had ${C.march[0]} in ${num(C.march[1])} chats: ${PER.march} per 1,000.\nMore chats can’t explain that, and luck hardly can.`, pic: `February and March, one under the other: ${PER.february} and ${PER.march} complaints per 1,000 chats.`, panel: scene("liveMoved", 2) },
        { say: "Read some of these complaints with their [[trace|traces]], the saved record of each question: they are **failures that you already hold**.\nLook at what changed too: releases, settings, pages and your provider’s status page.", pic: "A complaint and its trace. Under them, March on a line: complaint dots that rise, with marks for a release, a settings change, a page change and the status page.", panel: scene("liveMoved", 3) },
        { say: "Then, with either start, run your test set, as a customer reaches your app.\nGive each case a few runs, as one run can fail by luck.", pic: "The test set goes into the live app, a few runs for each case. Two paths leave it: it fell, and it did not fall.", panel: scene("liveMoved", 4) },
        { say: "It fell: cases that passed before now fail. Something on the way of a message moved.\nIf the page text in the traces differs, look at the pages or the search. If it is the same, look at the model, its servers or your settings.", pic: "The path “it fell”: an old trace with a page that says 30 days, and a new one that says 14 days. With a different page text, look at the pages and the search. With the same page text, look at the model, its servers and your settings.", panel: scene("liveMoved", 5) },
        { say: "It did not fall: **that proves little**, as the set holds old messages.\nSo pick some of today’s replies by chance, grade them, and group the fails, as in [[error-analysis|error analysis]].", pic: "The path “it did not fall”: a few of today’s replies are picked by chance, graded, and the fails fall into groups.", panel: scene("liveMoved", 6) },
        { say: "A new kind of message, or more hard questions than before, is what moved.", pic: "Among the groups of fails, a new group about gift cards, and a group of hard questions that grew.", panel: scene("liveMoved", 7) },
      ],
    },
    {
      id: "askmoved", kind: "choice",
      ask: "Complaints were 40 in 8,000 chats in May, and 80 in 20,000 in June. Your test has 6 cases that passed in each of 3 runs in May and now fail in each of 3. What do you do?",
      options: ["Do nothing, as complaints per 1,000 chats went down", "Leave the test, and grade some of June’s replies instead", "Compare the traces of those 6 cases with the May ones"], ok: 2,
      miss: {
        0: "The test fell by 6 cases. Fewer complaints don’t undo that.",
        1: "Random replies are for what the test can’t see. Here the test has already found a fall.",
      },
      hint: "Which of your checks found a change here?",
      then: ["Complaints went from 5 to 4 per 1,000 chats, and the test still fell. So something on the way of a message moved, and the traces show where."],
    },
    {
      id: "sample", kind: "show", title: "A sample each day",
      keep: "Let chance pick some of today’s replies and grade them, one dot a day, and let code count on every reply to catch a bad hour.",
      beats: [
        { say: `Nobody can read every reply. Say your app writes ${num(DAILY.all)} a day.\nSo let chance pick some, say ${DAILY.picked}, and **give each reply the same chance**.`, pic: `A stack of ${num(DAILY.all)} replies of one day, one square each. ${DAILY.picked} of them are marked: picked by chance.`, panel: scene("liveSample", 0) },
        { say: "Such a pick is a random sample: it is like the whole day in small.\nIf chance picks two replies of one chat, keep one, as replies of one chat often fail together.", pic: "Chats as short stacks of replies. In each chosen chat, one reply is marked. In one chat chance picked two: one is kept, and one is left out.", panel: scene("liveSample", 1) },
        { say: "Grade each one: pass or fail. To grade it you need what the model saw.\nIts [[trace|trace]] has that: the message, the pages, the settings, the model version and the reply.", pic: "A trace as a card with five parts: message, pages, settings, model version and reply.", panel: scene("liveSample", 2) },
        { say: "A trace holds what a customer wrote, so **it can hold personal data**.\nRemove what you can, let only a few people read it, and delete it after a fixed time.", pic: "The trace card with a name and an address covered, a lock, and a date on which it is deleted.", panel: scene("liveSample", 3) },
        { say: `The share that passes is one number for today. Say ${DAILY.passed} of ${DAILY.picked} pass: ${SHARE}%.\nTomorrow brings the next dot, and the dots make a line.`, pic: `A line chart with one dot for each day. Today’s dot is ${SHARE}%, ${DAILY.passed} of ${DAILY.picked}.`, panel: scene("liveSample", 4) },
        { say: "For each case of your test set, you wrote the rule of the case. Real messages have none.\nGrading them anyway is called **[[online-evaluation|online evaluation]]**.", pic: "A test case with its rule. Under it, a real message with an empty place for one. Under that: online evaluation.", panel: scene("liveSample", 5) },
        { say: "A person can grade, or an [[llm-judge|LLM judge]]. Live there is no right answer, so test the judge without one, and **until it passes, a person grades**.\nWith only the page, our small judge missed most replies that AI agents graded as bad.", pic: `A person and a judge next to the real replies. The judge gets only the page, the message and the reply. Under them, in our test: ${JUDGE_TEST.bad} replies that AI agents graded as bad, each with a cross. The ${JUDGE_TEST.caught} that the judge caught are framed.`, panel: scene("liveSample", 6) },
        { say: "A sample finds a fall that lasts, and **not one bad hour**. So also let code count on every reply, each hour:\nempty or cut replies, “I don’t know”, refusals, searches that found no page, and slow replies.", pic: "A row of hours. In one hour, a count of replies that say “I don’t know” jumps up, while the day’s dot barely moves.", panel: scene("liveSample", 7) },
        { say: "Also run on every reply your code checks that need no right answer, such as the promise check.\nCount their fails each hour.", pic: "Four code checks on every reply: the days check, the promise check, the order number check and the length check. Their fails are counted each hour.", panel: scene("liveSample", 8) },
      ],
    },
    {
      id: "asksample", kind: "choice",
      ask: "A team grades every chat where a customer wrote back angry, and reports the share that passes. What is wrong with that number?",
      options: ["Chance did not pick these chats", "Nothing, if one set of rules grades them all", "It needs more angry chats to be firm"], ok: 0,
      miss: {
        1: "Clear rules help, but these chats are not like the rest. Their share says nothing about all chats.",
        2: "More angry chats give a firmer number about angry chats, and still none about the others.",
      },
      hint: "Which chats can get into this pick, and which can’t?",
      then: ["A sample stands for all chats only when each one had the same chance. Angry chats are worth reading, but their share is not the number to follow."],
    },
    {
      id: "users", kind: "show", title: "What users click and do",
      keep: "Users say little with buttons and more with what they do: use both to find bad chats, and keep the random sample for the number.",
      beats: [
        { say: "Grading costs time. Don’t users judge each reply already?\nThey can click thumbs up or down. This is **[[explicit-feedback|explicit feedback]]**.", pic: "A reply with a thumbs-up button and a thumbs-down button under it.", panel: scene("liveUsers", 0) },
        { say: `Few click. Say ${num(CLICKERS.users)} users read a reply, and ${CLICKERS.clicks} click.\n**Chance did not pick those ${CLICKERS.clicks}**: unhappy users can be likelier to answer.`, pic: `${num(CLICKERS.users)} users as small squares, and ${CLICKERS.clicks} of them are marked: they click.`, panel: scene("liveUsers", 1) },
        { say: "Users also say something by what they do: they ask the same again, copy the reply or ask for a person.\nThis is **[[implicit-feedback|implicit feedback]]**.", pic: "Three actions after a reply: the user asks again, copies the reply, or asks for a person.", panel: scene("liveUsers", 2) },
        { say: "Such signals come from almost every chat, but **they can mislead**.\nA customer can copy a wrong date, and find out weeks later.", pic: "A customer copies a date from a reply. The date is wrong and has a cross.", panel: scene("liveUsers", 3) },
        { say: "So use clicks and actions to find chats that went wrong, and read them.\nFor the number that you follow, **keep the random sample**.", pic: "Clicks and actions point to a few chats to read. Apart from them, the random sample gives the number.", panel: scene("liveUsers", 4) },
      ],
    },
    {
      id: "askusers", kind: "choice",
      ask: "Your team makes the thumbs-down button under each reply much bigger. Thumbs down go from 10 a day to 60. What do you do first?",
      options: ["Undo last week’s change, as users now dislike it", "Check the share of passes in your random sample", "Remove the button, as clicks are of no use"], ok: 1,
      miss: {
        0: "The button changed, so more people can click. The count alone does not show that the replies got worse.",
        2: "Clicks can still point to bad chats. Read those chats, and keep the sample for the number.",
      },
      hint: "What changed besides the replies?",
      then: ["A new button can multiply clicks with no change in the replies. Your random sample is graded as before, so it can tell you."],
    },
    {
      id: "clicks", kind: "show", title: "What a click count says",
      keep: "A share of clicks moves with who is asked and with the tone of a reply, so follow one app over time with the same button.",
      beats: [
        { say: `Clicks have one more trap: **who you ask changes the share.**\nSay two apps write the same replies, and ${APPS.good / 10} of 100 are good.`, pic: `Two apps, A and B, each with ${APPS.good} good and ${APPS.bad} bad replies of 1,000.`, panel: scene("liveClicks", 0) },
        { say: `In app A, a button stands under each reply. Unhappy users click more often than happy ones.\nSo only ${A.share}% of its clicks are up.`, pic: `App A: happy users click in ${APPS.a.up} of 100 cases and unhappy ones in ${APPS.a.down}. ${A.ups} clicks up and ${A.downs} down, so ${A.share}% are up.`, panel: scene("liveClicks", 1) },
        { say: `App B has no button on each reply. It asks only when a chat is marked as solved, so few unhappy users see it.\nThere ${B.share}% of clicks are up.`, pic: `App B: happy users click in ${APPS.b.up} of 100 cases and unhappy ones in ${APPS.b.down}. ${B.ups} clicks up and ${B.downs} down, so ${B.share}% are up.`, panel: scene("liveClicks", 2) },
        { say: "A reply that agrees with the user can get **more thumbs up and be wrong**. OpenAI wrote that user feedback can favour such replies.\nSo more thumbs up after a new prompt may not mean more right replies.", pic: "A friendly reply that agrees with a customer has a thumb up and a cross.", panel: scene("liveClicks", 3) },
      ],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Watch a random sample and count by code; on complaints or an alert, see what changed and run the test set, and add new failures to it.",
      beats: [
        { say: "A customer writes, and your app answers. Chance picks some of today’s replies, and they are graded.\nThe share that passes is today’s dot.", pic: "A message goes into the app and a reply comes out. Some replies are picked from the day’s stack, graded, and become one dot on a line.", panel: scene("liveWhole", 0) },
        { say: "Code counts on every reply, each hour.\nClicks and actions point to chats that you read too.", pic: "Under the days, two boxes: hourly counts from all replies, and the chats that clicks and actions point to.", panel: scene("liveWhole", 1) },
        { say: "When complaints go up or an alert comes, read the complaints, look at what changed, and run the test set.\nIf it fell, compare traces. If not, read the fails of today’s sample.", pic: "The line of dots drops. It crosses the alert line, and a bell rings. Then: read the complaints, look at what changed, run the test set. Two paths follow: traces, or the graded replies.", panel: scene("liveWhole", 2) },
        { say: "A new failure that matters becomes a test case.\nSo the test set grows as your users and pages change.", pic: "A new card goes into the test set.", panel: scene("liveWhole", 3) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can grade a random sample of a live app, read what users do, and find what moved.\nNext, you draw by hand the line that tells you to look, see where it fails, and build it." },
    {
      id: "why", kind: "show", title: "Why not wait for complaints?",
      keep: "Complaints and fixed tests can be late or silent, so grade what users get, for as long as the app runs.",
      beats: [
        { say: "The cheapest way is to wait for complaints.\nAnthropic wrote that the first reports of its fault were hard to tell from the normal ups and downs of user feedback.", pic: "Complaints day by day, with small ups and downs. The first reports of a fault, framed, do not stand out.", panel: scene("liveWhy", 0) },
        { say: "Tests from before **can stay quiet too**.\nOpenAI said its offline tests generally looked good for an update that it later rolled back.", pic: "A test run with passes before a release. After the release, an arrow that goes back to the version before.", panel: scene("liveWhy", 1) },
        { say: `A test of ${CASES.n} cases is small: it misses a fall from ${P}% to ${F}% in about ${MISSED} of 3 tries.\nThat fall is ${P - F} percentage points.`, pic: `A test of ${CASES.n} cases, and a fall from ${P}% to ${F}%. Of 3 tries, ${MISSED} miss it.`, panel: scene("liveWhy", 2) },
      ],
    },
    {
      id: "traps", kind: "show", title: "Check the test first",
      keep: "Before you call a failed case a fall, compare the runs, and rule out a grader that moved, a case that grew old and pages that the test keeps.",
      beats: [
        { say: "One run of a case can fail by luck. So run every case as often as last time, and compare, as before a release.\nFrom 10 of 10 to 4 of 10 is a change. A must-pass case keeps its own rule.", pic: "One case with two rows of ten runs: last month all pass, today six have a cross.", panel: scene("liveTraps", 0) },
        { say: "**The grader can move too.** Grade some old saved replies again.\nIf their grades differ now, the grader changed, and not your app.", pic: "Old saved replies with their old grades, graded again. One grade differs.", panel: scene("liveTraps", 1) },
        { say: "A case can grow old. Say the returns page now gives 14 days, and the case still wants 30.\nThe new reply is right, and **the case is wrong**.", pic: "The page says 14 days, and the case rule says 30 days. A reply with 14 days has a cross, and the cross is the mistake.", panel: scene("liveTraps", 2) },
        { say: "**A test can also hide a fall.** One that keeps its own copy of each page can’t see that a page changed.\nSo let it search as the app does.", pic: "A test with its own old copy of a page passes, next to the app with the new page. This pass is the mistake.", panel: scene("liveTraps", 3) },
      ],
    },
    {
      id: "asktraps", kind: "choice",
      teach: ["One failed case. Last week: page “30 days”, model A, reply limit 200 tokens, reply “You have 30 days.”", "Now: page “30 days”, model A, reply limit 8 tokens, reply “You have”."],
      ask: "Your set falls from 47 to 40 of 50, and old replies keep their grades. Where do you look?",
      options: ["At your help pages and your search", "At the model version", "At a setting of the call"], ok: 2,
      miss: {
        0: "Both traces hold the same page text, so the pages and the search gave the same.",
        1: "Both traces name the same model version.",
      },
      hint: "Read the two traces line by line. Which line differs, apart from the reply?",
      then: ["Only the limit on the reply differs: 200 tokens, and now 8. So the reply stops before its end. Look at the other six fails in the same way."],
    },
    {
      id: "line", kind: "show", title: "Where to draw the line",
      keep: `Send an alert when the passes of the last ${WINDOW} days are ${ERRORS} standard errors under the normal share of the same grader.`,
      beats: [
        { say: `Now, when should you look? Say that in quiet weeks, when nothing changes, ${P}% of replies pass: that is normal.\nYou grade ${HAND.graded} a day. One day has ${HAND.busy[0]} passes, and the next ${HAND.busy[1]}.`, pic: `Dots of many quiet days around ${P}%, with a band from ${HAND.busy[0]}% to ${HAND.busy[1]}%, and two days with ${HAND.busy[0]} and ${HAND.busy[1]}. About 1 day in 4 falls outside the band, with no change in the app.`, panel: scene("liveLine", 0) },
        { say: `So **a share moves by luck**. How far? Multiply ${NORMAL}, the share that passes, by ${(1 - NORMAL).toFixed(1)}, the share that fails.\nDivide by ${HAND.graded} and take the square root: ${HAND.error.toFixed(2)}, or ${POINTS} percentage points.`, pic: `The calculation: ${NORMAL} × ${(1 - NORMAL).toFixed(1)} = ${(NORMAL * (1 - NORMAL)).toFixed(2)}, then ÷ ${HAND.graded} = 0.0009, and its square root is ${HAND.error.toFixed(2)}. A band of ${POINTS} points around ${P}%.`, panel: scene("liveLine", 1) },
        { say: `This is the **[[standard-error|standard error]]**: it is for a share what the spread was for a count.\nDraw the line ${ERRORS} standard errors under normal: ${ERRORS} × ${POINTS} = ${ERRORS * POINTS} points under ${P}%, so at ${LINE}%.`, pic: `A chart with normal at ${P}% and a line at ${LINE}%.`, panel: scene("liveLine", 2) },
        { say: "As a formula: normal − 3 × √(normal × (1 − normal) ÷ graded).\nFactories watch faulty parts with such a line, in a **[[control-chart|control chart]]**.", pic: "The formula under the chart and its line.", panel: scene("liveLine", 3) },
        { say: "When a dot falls under the line, the rule sends the alert. An alert when nothing changed is a **[[false-alarm|false alarm]]**.\nWhy 3, not 2? A release is checked once, so 2 spreads were enough. This rule looks every day, so luck has many tries.", pic: "A long row of quiet days with one dot under the line, and a bell: a false alarm. Each day is another chance for luck to cross the line.", panel: scene("liveLine", 4) },
        { say: `With few replies, one day is mostly luck. So **add up the last ${WINDOW} days**: each weekday is in them once, so a quiet Sunday does not move the line.\nWith ${HAND.graded} a day that is ${HAND.week} replies, and the line moves up to ${WEEKLINE}%.`, pic: `Two lines: one for a single day at ${LINE}%, and one for ${WINDOW} days together at ${WEEKLINE}%. Each dot is the last ${WINDOW} days.`, panel: scene("liveLine", 5) },
        { say: "In the first weeks there is no normal share: read the fails by hand, and **send no alert**. Once quiet weeks give one, keep it fixed.\nTake a new one only after a release that changed quality on purpose, or with a new grader.", pic: "A time line: first weeks read by hand, then quiet weeks that give the normal share, then a fixed line. A new line starts after a planned change.", panel: scene("liveLine", 6) },
      ],
    },
    {
      id: "askline", kind: "number",
      ask: "Quiet weeks pass 80%, and the last 7 days hold 400 graded replies. Under which share does the rule send an alert, in percent?",
      value: 74, tolerance: 0, unit: "%",
      hint: "0.8 × 0.2 = 0.16. Divide by 400, take the square root, and take 3 of them off 80%.",
      then: ["0.16 ÷ 400 = 0.0004, and its square root is 0.02: 2 points. 3 of them are 6 points, so the line stands at 74%."],
    },
    {
      id: "many", kind: "show", title: "How many replies a day?",
      keep: "Choose the smallest fall that you must see, and grade enough replies that the line stands at about the share after it.",
      beats: [
        { say: "Now you can choose how many replies to grade. A fall is found soon when the new share lies under the line.\nSo pick the smallest fall that you must see, and grade enough that the line stands at about that new share.", pic: "Normal, the share after the smallest fall that matters, and the line, which moves up toward normal as more replies are graded.", panel: scene("liveMany", 0) },
        { say: `A fall from ${P}% to ${F}% takes about ${CHOOSE[0]!.graded} replies a day, and a fall to ${L}% about ${CHOOSE[1]!.graded}.\nThen half of the simulated tries alert by day ${CHOOSE[0]!.half}, and 9 of 10 by day ${CHOOSE[0]!.nine} or ${CHOOSE[1]!.nine}.`, pic: `Two cases: ${CHOOSE[0]!.graded} replies a day for a fall to ${F}%, and ${CHOOSE[1]!.graded} a day for a fall to ${L}%. In both, half of the tries alert by day ${CHOOSE[0]!.half}.`, panel: scene("liveMany", 1) },
        { say: "A smaller fall than that **ends above the line**.\nIt is found late, and only by luck, when a dot happens to drop far enough.", pic: `Dots after a small fall to ${L + 1}% stay above the line for one day of ${HAND.graded} replies, until one unlucky day takes a dot under it.`, panel: scene("liveMany", 2) },
      ],
    },
    {
      id: "askmany", kind: "choice",
      ask: `You can grade only ${FEW.graded} French replies a day, and quiet weeks pass ${P}%. What can your line of ${WINDOW} days find soon?`,
      options: [`Any fall under ${P}%, as ${FEW.graded * WINDOW} replies still make a share`, `A large fall, such as to ${percent(FEW.fall)}%, and not one to ${L}%`, `No fall at all, as ${FEW.graded} replies a day are too few`], ok: 1,
      miss: {
        0: `A fall to ${L}% stays above the line, so only luck can take a dot under it.`,
        2: `${FEW.graded * WINDOW} replies still give a line. It stands low, so only a large fall crosses it soon.`,
      },
      hint: `With ${FEW.graded * WINDOW} replies in ${WINDOW} days, where does the line stand?`,
      then: [`With ${FEW.graded * WINDOW} replies the line stands at ${percent(FEW.line)}%. A fall to ${percent(FEW.fall)}% goes under it fast. A fall to ${L}% stays above it, and only luck takes a dot under.`],
    },
    {
      id: "naive", kind: "show", title: "A rule that sounds careful",
      keep: "Try an alert rule on quiet days before you trust it: on simulated ones first, and then on your own.",
      beats: [
        { say: `A colleague has an easier rule: “Send an alert when a day is under ${percent(NAIVE.line)}%.”\nNormal is ${P}%, so ${percent(NAIVE.line)}% sounds far below.`, pic: `A chart with normal at ${P}% and a line at ${percent(NAIVE.line)}%.`, panel: scene("liveNaive", 0) },
        { say: `You can try a rule before you trust it. Simulate days on which each reply passes with probability ${NORMAL}.\nNothing ever changes on them.`, pic: `An empty chart of days with the line at ${percent(NAIVE.line)}%, and a question mark for how often it sends an alert.`, panel: scene("liveNaive", 1) },
      ],
    },
    {
      id: "guess", kind: "choice", guess: true,
      ask: `With ${SMALL} replies a day and nothing changed, how often does “under ${percent(NAIVE.line)}%” send an alert?`,
      options: [`About once in ${NAIVE.every} days`, "About once in 80 days", "About once a year"], ok: 0,
      miss: {},
      hint: `With ${SMALL} replies, one reply is 5 points. How many fails put a day under ${percent(NAIVE.line)}%?`,
      then: [`About once in ${NAIVE.every} days. ${FAILS} fails of ${SMALL} give 80%, and luck gives ${FAILS} or more on ${Math.round(100 * NAIVE.chance)} days of 100. Each of these alerts is a false alarm.`],
    },
    {
      id: "fall", kind: "show", title: "How fast, and how often for nothing",
      keep: `${WINDOW} days win on a small fall and single days on a large, sudden one, and each extra line adds false alarms.`,
      beats: [
        { say: `Now try four rules side by side, with ${SMALL} replies a day: on quiet spans of ${SPAN} days, and then on a fall from ${P}% to ${F}%.\n“False alarms” counts, of 100 quiet spans, those with at least one.`, pic: `A table of four rules, simulated with ${num(TRIES)} tries each. ${RULE_NAMES.map((name, i) => `${name}: false alarms in ${RULES[i]!.quiet} of 100 spans, half of the tries by day ${RULES[i]!.half}, 9 of 10 by day ${RULES[i]!.nine}`).join(". ")}.`, panel: { p: "table", title: "", head: ["Rule", "False alarms", "Half by day", "9 of 10 by day"], rows: RULES.map((r, i) => [RULE_NAMES[i]!, String(r.quiet), String(r.half), String(r.nine)]), strong: 2 } },
        { say: `The other three all give **more false alarms than the ${WINDOW}-day line**, though two of them alert sooner.\nWith ${MID} a day the ${WINDOW}-day rule alerts by day ${WEEK.days[1]} in half of the tries, and with ${BIG} by day ${WEEK.days[2]}.`, pic: `The table of the four rules, with the row of the ${WINDOW}-day rule marked. Under it, the day of the alert for ${MID} and ${BIG} replies a day.`, panel: scene("liveFall", 0) },
        { say: `And a small fall, to ${L}%? Half of the tries alert by day ${SMALL_FALL.week} with ${WINDOW} days, and by day ${SMALL_FALL.day} with single days.\nOn a large, sudden fall with ${BIG} a day, single days alert on day ${DAY.big}, and ${WINDOW} days on day ${WEEK.days[2]}.`, pic: `For a small fall, day ${SMALL_FALL.week} against day ${SMALL_FALL.day}. For a sudden fall of ${P - F} points, day ${WEEK.days[2]} against day ${DAY.big}.`, panel: scene("liveFall", 1) },
        { say: `You can watch both lines, and catch both kinds of fall.\nThe price is more false alarms: ${BOTH.quiet} quiet spans in 100, with ${SMALL} replies a day.`, pic: `Two lines that watch together, and more false alarms than each alone: ${BOTH.quiet} of 100 quiet spans.`, panel: scene("liveFall", 2) },
      ],
    },
    {
      id: "breaks", kind: "show", title: "When real days differ",
      keep: "Real quality moves between days, so try the rule on your own past weeks, and move the line down if it alerts there.",
      beats: [
        { say: "The rule takes each reply as a try of its own, and quality as the same on each quiet day.\nReal days differ more than that.", pic: "Days as the rule takes them, with dots that scatter evenly. Next to them, say real days that stay high for some days and low for others.", panel: scene("liveBreaks", 0) },
        { say: `Say the true quality moves by about ${percent(MOVING.spread)} points, and stays high or low for some days.\nThen ${MOVING.quiet[0]} quiet spans in 100 have a false alarm with ${SMALL} a day, and ${MOVING.quiet[2]} with ${BIG}. **More grading makes it worse.**`, pic: `A true quality that moves. A line for ${BIG} replies a day stands near it and is crossed. A line for ${SMALL} a day stands far under it. Then false alarms: in ${MOVING.quiet[0]} of 100 quiet spans with ${SMALL} a day, ${MOVING.quiet[1]} with ${MID} and ${MOVING.quiet[2]} with ${BIG}.`, panel: scene("liveBreaks", 1) },
        { say: `So also run the rule over your own past quiet weeks. If it alerts there, move the line down until it fits them.\nWith ${BIG} a day, a line ${MOVING.lowerErrors} standard errors down took our ${MOVING.quiet[2]} spans to ${MOVING.lower[2]}. Then alerts come later.`, pic: `The share of the last ${WINDOW} days, one dot a day, over a line ${ERRORS} standard errors down. The line moves to ${MOVING.lowerErrors} standard errors down. With ${BIG} replies a day, the quiet spans with a false alarm go from ${MOVING.quiet[2]} of 100 to ${MOVING.lower[2]}.`, panel: scene("liveBreaks", 2) },
        { say: `Near 0% or 100% the rule is a poor guide. With ${SMALL} of ${SMALL} passing, the standard error is 0.\nAt a normal share of 100%, **one single fail sends an alert**.`, pic: `A share at 100% with no range around it, and a line that one fail already crosses.`, panel: scene("liveBreaks", 3) },
      ],
    },
    {
      id: "askbreaks", kind: "choice",
      ask: "Your team now grades 500 replies a day in place of 50. Since then, weeks with no release send more alerts. Why?",
      options: ["Grading more replies adds more luck to each day’s share", "The line is now close, and real quality moves past it", "The judge of the sample got worse at grading replies"], ok: 1,
      miss: {
        0: "More replies make the luck in a day’s share smaller, and not larger.",
        2: "Nothing says that the judge changed. Grade some old saved replies to check that.",
      },
      hint: "What did more grading do to the line?",
      then: ["More replies move the line up, near to normal. Small real moves of quality now cross it, so fit the line to your own quiet weeks."],
    },
    {
      id: "judge", kind: "show", title: "A judge as the grader",
      keep: "Draw the line from what the same grader reports in quiet weeks; a judge that makes mistakes hides part of a fall, so the alert comes later.",
      beats: [
        { say: `Say you test a judge without the right answer, as on live replies. It passes ${100 * JUDGE.tpr} of 100 good ones, and catches ${100 * JUDGE.tnr} of 100 bad ones.\nThese are its [[tpr|TPR]] and [[tnr|TNR]].`, pic: `The sample goes to a judge with two rates: TPR ${100 * JUDGE.tpr}% and TNR ${100 * JUDGE.tnr}%.`, panel: scene("liveJudge", 0) },
        { say: "To decide on one reply alone, that is too weak.\nTo follow a trend, you need less, as you know both rates. Say you set 85% and 55% for this job before the test. Then it passes.", pic: "Two uses of this judge. To decide on one reply alone: no. To follow a trend, with limits of 85% and 55%: yes.", panel: scene("liveJudge", 1) },
        { say: `In a normal week, ${P} of 100 replies are good.\nThe judge passes ${JUDGED.good} of those, and also ${JUDGED.bad.toFixed(0)} of the 10 bad ones: ${percent(JUDGE.seen)}%.`, pic: `Of 100 replies, ${P} are good and 10 bad. The judge passes ${JUDGED.good} good ones and ${JUDGED.bad.toFixed(0)} bad ones: ${percent(JUDGE.seen)}%. It fails ${percent(NORMAL - JUDGED.good / 100)} good ones and ${percent(1 - NORMAL - JUDGED.bad / 100)} bad ones.`, panel: scene("liveJudge", 2) },
        { say: `So its normal is ${percent(JUDGE.seen)}%.\nDraw the line from **the judge’s own quiet weeks**, and not from the ${P}% that your own grades gave.`, pic: `Two lines: one drawn from ${percent(JUDGE.seen)}%, and one from ${P}%, which stands higher. With ${MID} replies a day they are at ${percent(JUDGE.seen - 3 * Math.sqrt((JUDGE.seen * (1 - JUDGE.seen)) / (MID * WINDOW)))}% and ${percent(NORMAL - 3 * Math.sqrt((NORMAL * (1 - NORMAL)) / (MID * WINDOW)))}%.`, panel: scene("liveJudge", 3) },
        { say: `With ${MID} a day, a line drawn from ${P}% gives a false alarm in ${Math.round(JUDGE.goalQuiet / 10)} of 10 quiet spans.\nThe judge’s own line does so in about ${Math.round(JUDGE.quiet / 10)} of 10.`, pic: `Rows of 10 quiet spans with ${MID} replies a day. With the line from ${P}%, ${Math.round(JUDGE.goalQuiet / 10)} have a false alarm, and with the judge’s own line, about ${Math.round(JUDGE.quiet / 10)}.`, panel: scene("liveJudge", 4) },
        { say: `The judge makes a fall look smaller: a true ${F}% reads as ${percent(JUDGE.after)}%. With ${SMALL} a day its line stands at ${percent(JUDGE.line)}%, and ${percent(JUDGE.after)}% stays above it.\nSo only luck brings the alert: day ${JUDGE.days} in half of the tries, not day ${WEEK.days[0]}.`, pic: `The judge’s share falls from ${percent(JUDGE.seen)}% to ${percent(JUDGE.after)}%, and stays over its line at ${percent(JUDGE.line)}%. The days count from the fall. The alert comes on day ${JUDGE.days} in place of day ${WEEK.days[0]}.`, panel: scene("liveJudge", 5) },
        { say: "You could correct its pass rate with TPR and TNR. For an alert you don’t need to.\nHold the judge **against its own past**.", pic: "The judge’s share today, next to its own share in quiet weeks.", panel: scene("liveJudge", 6) },
      ],
    },
    {
      id: "askjudge", kind: "choice",
      ask: "You move to a new judge. The next day, the share of passes drops from 88% to 84%, and your app did not change. What do you do?",
      options: ["Test the new judge, then take a new normal from it", "Undo your last release, as quality dropped by 4 points", "Keep the old line, as the app is the same as before"], ok: 0,
      miss: {
        1: "The app did not change. The share moved because another judge reads the replies.",
        2: "The old line came from the old judge. The new one reads lower, so it may send alerts for nothing.",
      },
      hint: "Where did the line come from?",
      then: ["A line belongs to its grader. Check the new judge against your grades, then find its normal share before you trust an alert."],
    },
    {
      id: "group", kind: "show", title: "A bad group inside a good total",
      keep: "A small group can fall far while the total barely moves, so give the few groups that matter their own sample and line.",
      beats: [
        { say: `**A total can hide a group.** Say ${100 * GROUP.share} of 100 replies are about a new product, and there ${P}% falls to ${percent(GROUP.fell)}%.\nThe total goes from ${P}% to ${percent(GROUP.total)}%.`, pic: `All replies as one bar, with a thin part of ${100 * GROUP.share} in 100 about the new product. That part falls to ${percent(GROUP.fell)}%, and the total goes from ${P}% to ${percent(GROUP.total)}%.`, panel: scene("liveGroup", 0) },
        { say: `With ${GROUP.daily} a day, the line stands at ${percent(GROUP.line)}%, under that total. So only luck brings an alert, by day ${GROUP.days} in half of the tries.\nOne try in ten waits more than ${Math.floor(GROUP.nine / 30)} months.`, pic: `The total of ${percent(GROUP.total)}% stays over its line at ${percent(GROUP.line)}%. Half of the tries alert by day ${GROUP.days}, and 9 of 10 by day ${GROUP.nine}.`, panel: scene("liveGroup", 1) },
        { say: `So grade a sample of that product alone too: ${GROUP.own} replies a day, with a line of its own.\nHalf of the tries then alert by day ${GROUP.ownDays}.`, pic: `A second sample of ${GROUP.own} replies about the product, with its own line. The axis of this chart starts at 35%. The alert comes on day ${GROUP.ownDays}.`, panel: scene("liveGroup", 2) },
        { say: `Each extra line brings **its own false alarms**: with ${GROUP.groups} such groups, about ${Math.round(GROUP.groupsQuiet / 10)} of 10 quiet spans have one.\nSo choose the few groups that matter.`, pic: `${GROUP.groups} small charts with their own lines. In ${Math.round(GROUP.groupsQuiet / 10)} of 10 quiet spans, at least one of them sends an alert.`, panel: scene("liveGroup", 3) },
        { say: "The total can also fall when hard questions become more, and no kind got worse.\nSo compare each kind with its own share before.", pic: `Two months. Easy questions pass in ${MONTHS.easy} of 100 cases and hard ones in ${MONTHS.hard}, in both months. Hard questions grow from ${MONTHS.hardShare[0]} to ${MONTHS.hardShare[1]} in 100, and the total falls.`, panel: scene("liveGroup", 4) },
        { say: `Your ${DAILY.picked} random replies already give the total.\nAdd two shares only when no reply is in both samples, and weigh each by its part of all replies.`, pic: `A sample without the product and a sample of the product alone. The total weighs each by its part of all replies: ${1 - GROUP.share} × ${P}% + ${GROUP.share} × ${percent(GROUP.fell)}% = ${percent(GROUP.total)}%.`, panel: scene("liveGroup", 5) },
      ],
    },
    {
      id: "two", kind: "show", title: "Chosen chats stay out of the number",
      keep: "The random sample gives the number, and the chosen pile finds new failures; never add the pile to the number.",
      beats: [
        { say: "Complaints and thumbs down are worth reading, as they find failures fast.\nSo keep them in a chosen pile, next to the random sample.", pic: "Two piles: the random sample, and chosen chats with complaints, thumbs down, long chats and repeated questions.", panel: scene("liveTwo", 0) },
        { say: `Say ${TWO_PILES.passed} of ${TWO_PILES.random} random replies pass. Then you add ${TWO_PILES.complaints} complaints to them, and all ${TWO_PILES.complaints} fail.`, pic: `${TWO_PILES.passed} of ${TWO_PILES.random} pass. Then ${TWO_PILES.complaints} complaints, each with a cross, join them.`, panel: scene("liveTwo", 1) },
        { say: `Now ${TWO_PILES.passed} of ${TWO_PILES.random + TWO_PILES.complaints} pass: ${MIXED}%. Did the app get worse?\nNo. **Only your way of picking changed.**`, pic: `${TWO_PILES.passed} of ${TWO_PILES.random + TWO_PILES.complaints} pass, ${MIXED}%, with the complaints marked as added.`, panel: scene("liveTwo", 2) },
      ],
    },
    {
      id: "askgroup", kind: "number",
      ask: "Say 20 of 100 replies are in Dutch, and a sample of Dutch replies passes 50%. Your other sample holds no Dutch reply, and passes 90%. Which share of all replies passes, in percent?",
      value: 82, tolerance: 0, unit: "%",
      hint: "Weigh each share by its part of all replies: 80 and 20 of 100.",
      then: ["0.8 × 90 + 0.2 × 50 = 72 + 10 = 82%. Each sample covers its own part of the replies, so weigh it by that part."],
    },
    {
      id: "keep", kind: "show", title: "Which failures become a test?",
      keep: "A failure that can come back and does harm becomes a test case, and one that must never reach a user also gets a guardrail.",
      beats: [
        { say: "Your chosen chats show a new failure. Must each one go into the test set?\nEvery test costs work to write and to keep right.", pic: "A new failure from a chat, next to the test set with a question mark.", panel: scene("liveKeep", 0) },
        { say: "Add it when **it can come back and does harm**: its message, what the model saw and a rule.\nA typo that you fixed in a page needs no case.", pic: "A harmful failure becomes a card with a message, a page and a rule. A typo, struck out and fixed on the page, gets no card.", panel: scene("liveKeep", 1) },
        { say: "Some failures can’t wait for tomorrow’s grades. A [[guardrail|guardrail]] checks each reply before the user sees it, so it must be fast.\nGrading comes later.", pic: "A fast check between the model and the user stops a reply that holds another customer’s email address. Grading stands after the user.", panel: scene("liveKeep", 2) },
      ],
    },
    {
      id: "askkeep", kind: "choice",
      ask: "Three things came up in your chats. Which one do you add to the test set?",
      options: ["A greeting in one reply had a spelling mistake in it", "The bot gave a deadline that was too late, in two chats", "A customer typed only “hmm”, and the bot asked what they meant"], ok: 1,
      miss: {
        0: "It does no harm, so it does not pay for a test case.",
        2: "To ask what they meant is a fine reply. It is no failure to test.",
      },
      hint: "Which one can come back, and does harm?",
      then: ["A deadline that is too late can cost the customer money, and the model can give it again. A test case keeps watching for it."],
    },
    {
      id: "build", kind: "build", title: "Build the watch",
      keep: "You wrote a fair random sample, the share with its range, the alert rule and the days until its alert.",
      task: ["`fair_sample(replies, n, seed)` picks `n` replies by chance. `share_range(passed, graded)` gives a share with its range.", "`alert(week, normal)` is true when the rule sends an alert. `days_until_alert(...)` counts the days until it does."],
      given: GIVEN,
      data: ["daily_passes"],
      parts: [
        {
          title: "A fair sample",
          say: "`replies` holds all replies of today, and you can grade only `n` of them. Chance picks one at a time. Each reply that is still left must have the same chance. From how many places must chance pick?",
          code: "def fair_sample(replies, n, seed):\n    rng = random.Random(seed)\n    left = list(replies)\n    picked = []\n    while left and len(picked) < n:\n        place = rng.randrange(___)\n        picked.append(left.pop(place))\n    return picked\n",
          fill: ["len(left)"],
          python: [
            { code: "random.Random(seed)", means: "A source of chance. The same seed gives the same picks again." },
            { code: "rng.randrange(…)", means: "`randrange(6)` gives one of 0 to 5, each with the same chance." },
            { code: "left.pop(place)", means: "Takes the reply at that place out of the list, and gives it back." },
          ],
          tests: [
            { why: "10 of 100 replies, and none twice", call: "len(set(fair_sample(range(100), 10, 1)))", want: "10" },
            { why: "The newest of 10 replies is in about 200 of 1,000 samples of 2", call: "150 < sum(9 in fair_sample(range(10), 2, seed) for seed in range(1000)) < 250", want: "True" },
            { why: "So is the oldest", call: "150 < sum(0 in fair_sample(range(10), 2, seed) for seed in range(1000)) < 250", want: "True" },
            { why: "Fewer replies than you want: you get them all", call: "sorted(fair_sample(['a', 'b'], 5, 1))", want: "['a', 'b']" },
          ],
          hint: "Count what is still left, not `n` and not all replies.",
        },
        {
          title: "The share and its range",
          say: "`passed` of `graded` replies pass. A share moves by luck, and the range goes 2 standard errors down and 2 up: a confidence interval. How far does this share move by luck?",
          code: "def share_range(passed, graded):\n    if graded == 0:\n        return None\n    share = passed / graded\n    error = ___\n    low = share - 2 * error\n    high = share + 2 * error\n    return (max(0, low), share, min(1, high))\n",
          fill: ["standard_error(share, graded)"],
          python: [{ code: "max(0, low)", means: "The larger of the two, so the low end is never below 0." }],
          tests: [
            { why: "86 of 100 pass: about 79% to 93%", call: `share_range(${RANGE.passed}, ${RANGE.graded})`, want: "(0.7906, 0.86, 0.9294)", near: 0.001 },
            { why: "The same share of 700 replies has a narrower range", call: "share_range(602, 700)", want: "(0.8338, 0.86, 0.8862)", near: 0.001 },
            { why: "18 of 20: the high end stops at 1", call: "share_range(18, 20)", want: "(0.7658, 0.9, 1)", near: 0.001 },
            { why: "20 of 20: the range has no width, so it promises too much", call: "share_range(20, 20)", want: "(1, 1, 1)", near: 0.001 },
            { why: "No grades: no range, and no crash", call: "share_range(0, 0)", want: "None" },
          ],
          hint: "It is the luck of this share, from this many graded replies.",
        },
        {
          title: "The alert",
          say: "`week` holds the last days, each as `(passed, graded)`. A day without grades is `(0, 0)`. With fewer than 7 days there is no alert. Where does the line stand, and when is there an alert?",
          code: "def alert(week, normal):\n    passed = sum(day[0] for day in week)\n    graded = sum(day[1] for day in week)\n    if len(week) < 7 or graded == 0:\n        return False\n    line = ___\n    return ___\n",
          fill: ["normal - 3 * standard_error(normal, graded)", "passed / graded < line"],
          python: [{ code: "day[0] for day in week", means: "The first number of each day, one after the other." }],
          tests: [
            { why: "Quiet weeks pass 80%: 75 of 100 each day is under the line of 75.5%", call: "alert([(75, 100)] * 7, 0.8)", want: "True" },
            { why: "76 of 100: under 80%, but that can be luck", call: "alert([(76, 100)] * 7, 0.8)", want: "False" },
            { why: "A normal week", call: "alert([(18, 20)] * 7, 0.9)", want: "False" },
            { why: "6 days are not a week yet", call: "alert([(50, 100)] * 6, 0.8)", want: "False" },
            { why: "The line comes from normal, not from this week: 16 of 20 each day, where 90% is normal", call: "alert([(16, 20)] * 7, 0.9)", want: "True" },
            { why: "3 days without grades: the line is for the 400 that were graded", call: "alert([(75, 100)] * 4 + [(0, 0)] * 3, 0.8)", want: "False" },
            { why: "A week without grades: no alert, and no crash", call: "alert([(0, 0)] * 7, 0.9)", want: "False" },
          ],
          hint: "Go 3 standard errors down from normal, with the number that was graded. Then hold the share of the week against that line.",
        },
        {
          title: "Days until the alert",
          say: "`days` holds every day, and quality fell on the day at place `fell_on`. At which place do you start to look? When the alert comes, how many days did it take? The day of the fall counts as 1.",
          code: "def days_until_alert(days, normal, fell_on):\n    for today in range(___, len(days)):\n        week = days[max(0, today - 6) : today + 1]\n        if alert(week, normal):\n            return ___\n    return None\n",
          fill: ["fell_on", "today - fell_on + 1"],
          python: [
            { code: "range(fell_on, len(days))", means: "Each place from `fell_on` to the last one." },
            { code: "max(0, today - 6)", means: "6 days back, and never before the first day." },
          ],
          tests: [
            { why: "After the fall, 82 of 100 pass each day: the alert comes on day 3", call: "days_until_alert([(90, 100)] * 30 + [(82, 100)] * 20, 0.9, 30)", want: "3" },
            { why: "After the fall, 85 of 100: day 5", call: "days_until_alert([(90, 100)] * 30 + [(85, 100)] * 20, 0.9, 30)", want: "5" },
            { why: "Nothing fell: no alert", call: "days_until_alert([(90, 100)] * 50, 0.9, 30)", want: "None" },
            { why: "A bad week long before the fall does not count", call: "days_until_alert([(50, 100)] * 7 + [(90, 100)] * 23 + [(50, 100)] * 10, 0.9, 30)", want: "1" },
            { why: "Only 3 days before the fall: the alert waits for a full week, day 4", call: "days_until_alert([(90, 100)] * 3 + [(50, 100)] * 10, 0.9, 3)", want: "4" },
          ],
          hint: "Start at the day of the fall. That day is day 1.",
        },
      ],
      play: PLAY,
      tries: {
        say: "Try the rules on quiet days, let the judge grade, or watch one small group. These run fewer tries, so a number can differ a little from the text.",
        lines: [
          { name: "quiet spans", code: SPANS },
          { name: "a judge grades", code: WITH_JUDGE },
          { name: "a small group", code: SMALL_GROUP },
        ],
      },
      starter: "def fair_sample(replies, n, seed):\n    return list(replies)[:n]\n\ndef share_range(passed, graded):\n    return (passed / graded, passed / graded, passed / graded)\n\ndef alert(week, normal):\n    return False\n\ndef days_until_alert(days, normal, fell_on):\n    return None\n",
      tests: [
        { why: "10 of 100 replies, and none twice", call: "len(set(fair_sample(range(100), 10, 1)))", want: "10" },
        { why: "The newest reply can be picked", call: "150 < sum(9 in fair_sample(range(10), 2, seed) for seed in range(1000)) < 250", want: "True" },
        { why: "86 of 100 pass: about 79% to 93%", call: `share_range(${RANGE.passed}, ${RANGE.graded})`, want: "(0.7906, 0.86, 0.9294)", near: 0.001 },
        { why: "The high end stops at 1", call: "share_range(18, 20)", want: "(0.7658, 0.9, 1)", near: 0.001 },
        { why: "75 of 100 each day, where 80% is normal: an alert", call: "alert([(75, 100)] * 7, 0.8)", want: "True" },
        { why: "6 days are not a week yet", call: "alert([(50, 100)] * 6, 0.8)", want: "False" },
        { why: "The line comes from normal: 16 of 20 each day, where 90% is normal", call: "alert([(16, 20)] * 7, 0.9)", want: "True" },
        { why: "Days without grades are no fails", call: "alert([(75, 100)] * 4 + [(0, 0)] * 3, 0.8)", want: "False" },
        { why: "After the fall, 82 of 100 pass each day: day 3", call: "days_until_alert([(90, 100)] * 30 + [(82, 100)] * 20, 0.9, 30)", want: "3" },
        { why: "Nothing fell: no alert", call: "days_until_alert([(90, 100)] * 50, 0.9, 30)", want: "None" },
      ],
      hints: [
        "Pick by chance from what is left. Hold the share against the line, and count the day of the fall as 1.",
        "`len(left)`, `standard_error(share, graded)`, `normal - 3 * standard_error(normal, graded)`, `passed / graded < line`, `fell_on` and `today - fell_on + 1`.",
      ],
      solution: "def fair_sample(replies, n, seed):\n    rng = random.Random(seed)\n    left = list(replies)\n    picked = []\n    while left and len(picked) < n:\n        place = rng.randrange(len(left))\n        picked.append(left.pop(place))\n    return picked\n\ndef share_range(passed, graded):\n    if graded == 0:\n        return None\n    share = passed / graded\n    error = standard_error(share, graded)\n    return (max(0, share - 2 * error), share, min(1, share + 2 * error))\n\ndef alert(week, normal):\n    passed = sum(day[0] for day in week)\n    graded = sum(day[1] for day in week)\n    if len(week) < 7 or graded == 0:\n        return False\n    line = normal - 3 * standard_error(normal, graded)\n    return passed / graded < line\n\ndef days_until_alert(days, normal, fell_on):\n    for today in range(fell_on, len(days)):\n        if alert(days[max(0, today - 6) : today + 1], normal):\n            return today - fell_on + 1\n    return None\n",
      then: [
        `The try in the data is a usual one that we picked: its alert comes on day ${WEEK.days[0]}. With ${SMALL}, ${MID} and ${BIG} graded a day, half of the tries alert by day ${WEEK.days[0]}, ${WEEK.days[1]} and ${WEEK.days[2]}.`,
        "Your rule tells you that quality moved. It can’t tell you if a new version helps users more than the old one did.",
      ],
    },
  ],
  links: [
    { title: "How are evaluations used differently in CI/CD and in production?", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/#q-how-are-evaluations-used-differently-in-cicd-vs-monitoring-production", type: "Article", level: "Easy", length: "5 min", why: "Tests before a release and checks on live traffic, side by side.", part: "This question, then the one on sampling traces.", ask: "How do tests before a release and checks in production differ?" },
    { title: "A postmortem of three recent issues", from: "Anthropic", url: "https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues#why-detection-was-difficult", type: "Article", level: "Easy", length: "5 min", why: "A real fault that lowered quality, and why it was found late.", part: "“Why detection was difficult”.", ask: "How can quality fall while the tests stay quiet?" },
    { title: "How is ChatGPT’s behavior changing over time?", from: "Lingjiao Chen, Matei Zaharia and James Zou", url: "https://arxiv.org/abs/2307.09009", type: "Paper", level: "Medium", length: "10 min", why: "The same questions to the same model name, months apart.", part: "The abstract, then section 3.1.", ask: "Can the same service answer differently some months later?" },
    { title: "Proportions control charts", from: "NIST/SEMATECH e-Handbook", url: "https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc332.htm", type: "Docs", level: "Hard", length: "5 min", why: "The line of 3 standard errors, with its formula.", part: "The whole page.", ask: "Where does the line of 3 standard errors come from?" },
  ],
  sources: [
    { title: "Monitoring Distributed Systems", from: "Google, Site Reliability Engineering", url: "https://sre.google/sre-book/monitoring-distributed-systems/", year: 2016, backs: "A reply can be a success code with the wrong content, and only a check of the content shows that." },
    { title: "How is ChatGPT’s behavior changing over time?", from: "Lingjiao Chen, Matei Zaharia and James Zou", url: "https://arxiv.org/abs/2307.09009", year: 2023, backs: "The behaviour behind one model name can change within months." },
    { title: "A postmortem of three recent issues", from: "Anthropic", url: "https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues", year: 2025, backs: "A fault in serving lowered quality for some requests, and their evaluations did not show it." },
    { title: "Expanding on what we missed with sycophancy", from: "OpenAI", url: "https://openai.com/index/expanding-on-sycophancy/", year: 2025, backs: "Offline tests looked good for an update that was later rolled back, and user feedback can favour agreeable replies." },
    { title: "User feedback", from: "Langfuse docs", url: "https://langfuse.com/docs/observability/features/user-feedback", year: 2026, backs: "Explicit and implicit feedback, and unhappy users who answer more often." },
    { title: "Proportions control charts", from: "NIST/SEMATECH e-Handbook", url: "https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc332.htm", year: 2026, backs: "A share is watched with a line 3 standard errors under its normal value." },
  ],
};
