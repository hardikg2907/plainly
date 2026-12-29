import { APPS, CASES, CLICKERS, CLICKS, COMPLAINTS as C, DAILY, DAY, FEW, FELL, GROUP, HAND, JUDGE, JUDGED, LESS, MIXED, NAIVE, NORMAL, PER, PUBLISHED, RANGE, SERIES, SIZES, SPAN, TRIES, TWO_PILES, WEEK, WINDOW, ERRORS } from "../../lesson/scenes/live.data";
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
/** Out of 10 quiet spans with 2 standard errors, how many have a false alarm. */
const TWICE = Math.round(WEEK.quietTwo.reduce((a, b) => a + b, 0) / WEEK.quietTwo.length / 10);

const GIVEN = `import math, random

def standard_error(share, graded):
    """How far a share of \`graded\` replies moves by luck."""
    return math.sqrt(share * (1 - share) / graded)

def simulate(graded_a_day, before, after, seed=1, quiet=30, more=30):
    """Simulated days: the passes of each day. \`quiet\` days at the share \`before\`, then \`more\` days at \`after\`."""
    rng = random.Random(seed)
    days = []
    for day in range(quiet + more):
        quality = before if day < quiet else after
        days.append(sum(rng.random() < quality for _ in range(graded_a_day)))
    return days
`;

const PLAY = `print("20 graded a day, the passes of the last 7 quiet days:", daily_passes[23:30])
print("and of the first 7 days after the fall:             ", daily_passes[30:37])
print("In this try, the alert comes on day", days_until_alarm(daily_passes, 20, ${NORMAL}, ${SERIES.quiet}))

def middle(graded_a_day, tries=100):
    found = [days_until_alarm(simulate(graded_a_day, ${NORMAL}, ${FELL}, seed), graded_a_day, ${NORMAL}, 30) or 31
             for seed in range(tries)]
    return sorted(found)[tries // 2]

for n in (20, 50, 100):
    print(f"{n:3} graded a day: in half of the tries, the alert comes by day {middle(n)}")`;

const SPANS = `def spans_with_alarm(days_looked_at, rule):
    hit = 0
    for seed in range(100):
        days = simulate(50, ${NORMAL}, ${NORMAL}, seed, quiet=0, more=${SPAN} + days_looked_at - 1)
        hit += any(rule(days[t - days_looked_at : t]) for t in range(days_looked_at, len(days) + 1))
    return hit

print("of 100 quiet spans of ${SPAN} days, with a false alarm:")
print("under 85% on one day: ", spans_with_alarm(1, lambda week: week[0] / 50 < ${NAIVE.line}))
print("7 days under the line:", spans_with_alarm(7, lambda week: rings(week, 50, ${NORMAL})))`;

const WITH_JUDGE = `# This judge passes 95 of 100 good replies and catches 70 of 100 bad ones.
seen = lambda good: ${JUDGE.tpr} * good + (1 - ${JUDGE.tnr}) * (1 - good)
print("the judge reports", round(100 * seen(${NORMAL}), 1), "% on quiet days, and", round(100 * seen(${FELL}), 1), "% after the fall")
for n in (20, 50, 100):
    days = sorted(days_until_alarm(simulate(n, seen(${NORMAL}), seen(${FELL}), s), n, seen(${NORMAL}), 30) or 31 for s in range(100))
    print(f"{n:3} a day: the alert comes by day {days[50]}")`;

const SMALL_GROUP = `# 5 of 100 replies are about a new product. There, the share of passes falls from 90% to 40%.
total = ${1 - GROUP.share} * ${NORMAL} + ${GROUP.share} * ${GROUP.fell}
print("all replies pass", round(100 * total, 1), "%")
for label, n, after in (("all replies, 50 a day", ${GROUP.daily}, total), ("the new product, 10 a day", ${GROUP.own}, ${GROUP.fell})):
    days = sorted(days_until_alarm(simulate(n, ${NORMAL}, after, s, more=60), n, ${NORMAL}, 30) or 61 for s in range(500))
    print(f"{label:26} the alert comes by day {days[250]}")`;

export const lesson: Lesson = {
  id: "live", chapter: "evals", title: "Monitoring quality in production", line: "Notice when real answers get worse", minutes: 32, question: "live",
  see: "How to watch the replies of a live app, find what moved, and get an alert that you can trust.",
  builds: "A fair sample, an alert rule and the count of days until its alert, in Python.",
  steps: [
    {
      id: "watch", kind: "show", title: "A wrong reply raises no error",
      keep: "Your servers see no error in a wrong reply, and a fixed test set stays still while messages, pages and models move: drift.",
      beats: [
        { say: "Say your new prompt passed its tests. A few users got it first, and now all of them have it.\nYou want to watch it. But what do you watch?", pic: "A new prompt goes from a few users to all of them. Beside it, a watching eye with a question mark.", panel: scene("liveWatch", 0) },
        { say: "Your servers already report errors and slow calls.\nA wrong reply is neither of the two. It comes back quickly, with “200 OK”.", pic: "A server chart of errors and time, both flat. Under it, a reply with a wrong sentence, marked with a cross, and the label 200 OK.", panel: scene("liveWatch", 1) },
        { say: "Your test set still passes. Then, in March, complaints go up.\nYou released nothing. What changed?", pic: "A test set with a pass mark on each case. A line of complaints that rises in March. A list of releases with nothing new.", panel: scene("liveWatch", 2) },
        { say: "The test set stands still. It asks the same messages every time, and the world around your app does not.\nSay you start to sell gift cards. No case asks about them.", pic: "A fixed box of test cases. Outside it, new messages about gift cards arrive, and no case covers them.", panel: scene("liveWatch", 3) },
        { say: "Or a page changes. Say the returns page now gives 14 days, and not 30.\nYour code is as before, but the search hands the model another text.", pic: "The way of a message: message, search, page, prompt, model, reply. On the returns page, 30 days becomes 14 days, and the page is marked.", panel: scene("liveWatch", 4) },
        { say: `The model behind one name can change too. Researchers asked GPT-4 if numbers are prime, in March and in June 2023.\nIt was right ${PUBLISHED.march}% of the time, and later ${PUBLISHED.june}%.`, pic: `One model name, GPT-4, at two dates, March 2023 and June 2023. Two bars for the share of right answers: ${PUBLISHED.march}% and ${PUBLISHED.june}%.`, panel: scene("liveWatch", 5) },
        { say: `The servers that run a model can have faults. Anthropic wrote that one such fault hit ${PUBLISHED.affected}% of the requests to a model in its worst hour.\nTheir own tests did not show what users saw.`, pic: `100 requests as small squares. ${PUBLISHED.affected} are marked: the fault hit them in the worst hour. Next to them, a test run that does not show it.`, panel: scene("liveWatch", 6) },
        { say: "Messages, pages, models and servers can all move, while your test set does not. This is [[drift|drift]].\nSo a passed test alone does not tell you that all is well.", pic: "The way of a message, with a mark on each thing that can move: the messages, the page, the model and the server.", panel: scene("liveWatch", 7) },
      ],
    },
    {
      id: "askdrift", kind: "choice",
      ask: "A team writes the exact model version into its code, and changes nothing for three months. Can the replies of their app still get worse?",
      options: ["No: with the same version and code, the app stays the same", "Yes: much of what a reply depends on is not in their code", "Only if the provider trains that exact version once more"], ok: 1,
      miss: {
        0: "The version and the code stand still. The messages, the pages and the servers that run the model do not.",
        2: "The version can stay the same, and still get other messages, another page or a fault where it runs.",
      },
      hint: "What stands on the way of a message, besides your code and your model?",
      then: ["A fixed version and fixed code keep two things still. What customers ask, what your pages say and how the model is served can still move."],
    },
    {
      id: "moved", kind: "show", title: "Find out what moved",
      keep: "Count complaints per 1,000 chats, then run the test set: if it fell, look in your app, and if it did not, grade some of today’s replies.",
      beats: [
        { say: "Back to March. Complaints went up. But are there more complaints for each chat, or only more chats?\nSo count complaints per 1,000 chats.", pic: "Complaints in February and March as two bars, with a question: more for each chat, or only more chats?", panel: scene("liveMoved", 0) },
        { say: `Say February had ${C.february[0]} complaints in ${num(C.february[1])} chats, and March had ${C.march[0]} in ${num(C.march[1])}.\nBoth are ${PER.february} per 1,000. Nothing moved, and you only have more chats.`, pic: `February: ${C.february[0]} complaints in ${num(C.february[1])} chats. March: ${C.march[0]} in ${num(C.march[1])}. Both are ${PER.february} per 1,000.`, panel: scene("liveMoved", 1) },
        { say: `Now say March had ${C.rose[0]} complaints in ${num(C.rose[1])} chats: ${PER.rose} per 1,000. More chats can’t explain that.\nThe first tool is at hand: your test set.`, pic: `March with ${C.rose[0]} complaints in ${num(C.rose[1])} chats, ${PER.rose} per 1,000, next to February’s ${PER.february}. Under them, the test set.`, panel: scene("liveMoved", 2) },
        { say: "Run it today the way a customer reaches your app, with the real search, and grade it as before.\nNow two things can happen.", pic: "The test set goes into the live app, and its replies go to the same grader as before. Two paths leave it: it fell, and it did not fall.", panel: scene("liveMoved", 3) },
        { say: "First, it fell: cases that passed before now fail. Then look in your app.\nRead those cases with their pages and settings to find what moved.", pic: "The path “it fell”: cases that passed before fail now. It leads to a look at their pages and settings.", panel: scene("liveMoved", 4) },
        { say: "Second, it did not fall. Is the app fine? You can’t tell yet.\nYour test holds old messages, say 50 of them. A real fall can slip past so few.", pic: "The path “it did not fall” ends in a question mark: 50 old cases, and outside them new messages that no case has.", panel: scene("liveMoved", 5) },
        { say: "So grade some of today’s replies, picked by chance.\nThere you see what customers ask now, and what they get back.", pic: "The path “it did not fall” goes on: a few of today’s messages and replies are picked by chance, and go to be graded.", panel: scene("liveMoved", 6) },
      ],
    },
    {
      id: "askmoved", kind: "choice",
      ask: "Complaints were 40 in 8,000 chats in May, and 80 in 20,000 in June. In June your test set also passes 43 of 50, against 49 before. What do you do?",
      options: ["Do nothing, as complaints per 1,000 chats went down", "Leave the test, and grade some of June’s replies instead", "Read the failed cases with their pages and settings"], ok: 2,
      miss: {
        0: "The test set fell by 6 cases. Fewer complaints don’t undo that.",
        1: "Random replies are for what the test can’t see. Here the test has already found a fall.",
      },
      hint: "Which of the two checks found a change here?",
      then: ["Complaints went from 5 to 4 per 1,000 chats, and the test still fell. So something in your app moved, and the failed cases show where to look."],
    },
    {
      id: "sample", kind: "show", title: "A sample each day",
      keep: "Let chance pick some of today’s replies and grade them: the share that passes is one point a day, and the points show the trend.",
      beats: [
        { say: `Nobody can read every reply. Say your app writes ${num(DAILY.all)} a day.\nSo let chance pick some, say ${DAILY.picked}, and give each reply the same chance.`, pic: `A stack of ${num(DAILY.all)} replies of one day. ${DAILY.picked} of them are lifted out, picked by chance.`, panel: scene("liveSample", 0) },
        { say: "Such a pick is a random sample: it is like the whole day in small.\nGrade each reply in it: pass or fail.", pic: `The ${DAILY.picked} replies, each with a mark: pass or fail.`, panel: scene("liveSample", 1) },
        { say: "To grade a reply you need what the model saw. Its [[trace|trace]] has that: the saved record of one question.\nIt holds the message, the pages, the settings, the model version and the reply.", pic: "A trace as a card with five parts: message, pages, settings, model version and reply.", panel: scene("liveSample", 2) },
        { say: `The share that passes is one number for today. Say ${DAILY.passed} of ${DAILY.picked} pass: ${SHARE}%.\nTomorrow brings the next point, and the points make a line.`, pic: `A line chart with one point for each day. Today’s point is ${SHARE}%, ${DAILY.passed} of ${DAILY.picked}.`, panel: scene("liveSample", 3) },
        { say: "Your test set has a right answer for each case. Real messages have none.\nGrading them anyway is called [[online-evaluation|online evaluation]].", pic: "On one side, a test case with its right answer. On the other, a real message with an empty place for it. Under the real side: online evaluation.", panel: scene("liveSample", 4) },
        { say: "A person can grade, or an [[llm-judge|LLM judge]]. Live there is no right answer, so test the judge without one, and until it passes, a person grades.\nWith only the page, our small judge missed most replies that AI agents graded as bad.", pic: "A person and a judge next to the real replies. The judge gets only the page, the message and the reply.", panel: scene("liveSample", 5) },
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
        { say: "Grading costs time. Don’t users judge each reply already?\nThey can click thumbs up or down. This is [[explicit-feedback|explicit feedback]].", pic: "A reply with a thumbs-up button and a thumbs-down button under it.", panel: scene("liveUsers", 0) },
        { say: `Few click. Say ${num(CLICKERS.users)} users read a reply, and ${CLICKERS.clicks} click.\nChance did not pick those ${CLICKERS.clicks}: unhappy users can be likelier to answer.`, pic: `${num(CLICKERS.users)} users as small dots, and ${CLICKERS.clicks} of them with a click.`, panel: scene("liveUsers", 1) },
        { say: "Users also say something by what they do: they ask the same again, copy the reply or ask for a person.\nThis is [[implicit-feedback|implicit feedback]].", pic: "Three actions after a reply: the user asks again, copies the reply, or asks for a person.", panel: scene("liveUsers", 2) },
        { say: "Such signals come from almost every chat, but they can mislead.\nA customer can copy a wrong date, and find out weeks later.", pic: "A customer copies a date from a reply. The date is wrong and has a cross.", panel: scene("liveUsers", 3) },
        { say: "So use clicks and actions to find chats that went wrong, and read them.\nFor the number that you follow, keep the random sample.", pic: "Clicks and actions point to a few chats to read. Apart from them, the random sample gives the number.", panel: scene("liveUsers", 4) },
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
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Watch a random sample of the live app: when it or the complaints move, run the test set, read what it can’t see, and add new failures to it.",
      beats: [
        { say: "A customer writes, and your app answers. Chance picks some of today’s replies, and they are graded.\nThe share that passes is today’s point. Clicks and actions point to chats that you read too.", pic: "A message goes into the app and a reply comes out. Some replies are picked from the day’s stack, graded, and become one point on a line. Clicks and actions point to a second pile, which does not go into the point.", panel: scene("liveWhole", 0) },
        { say: "When complaints go up or the points drop, count complaints per 1,000 chats, and run the test set.\nIf it fell, look in your app. If not, read the replies that failed in the sample.", pic: "The line of points drops. Two checks start: complaints per 1,000 chats, and the test set. Two paths follow: the app, or the graded replies.", panel: scene("liveWhole", 1) },
        { say: "A new failure that matters becomes a test case.\nSo the test set grows as your users and pages change.", pic: "A new card goes into the test set.", panel: scene("liveWhole", 2) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can grade a random sample of a live app, read what users do, and find what moved.\nNext, you draw by hand the line that tells you to look, see where it fails, and build it." },
    {
      id: "why", kind: "show", title: "Why not wait for complaints?",
      keep: "Complaints and fixed tests can be late or silent, so grade what users get, for as long as the app runs.",
      beats: [
        { say: "The cheapest way is to wait for complaints. Anthropic wrote that the first reports of its fault\nwere hard to tell from the normal ups and downs of user feedback.", pic: "A line of complaints with small ups and downs. The first reports of a fault hide inside them.", panel: scene("liveWhy", 0) },
        { say: "Tests from before can stay quiet too. OpenAI said its offline tests generally looked good\nfor an update that it later rolled back.", pic: "A test run with passes before a release. After the release, an arrow that goes back to the version before.", panel: scene("liveWhy", 1) },
        { say: `A test of ${CASES.n} cases is small. In a calculation, it told a true fall of ${percent(CASES.fall)} points from luck\nin only ${CASES.seen[0]} to ${CASES.seen[1]} of 100 tries.`, pic: `A test of ${CASES.n} cases, and a fall of ${percent(CASES.fall)} points. Of 100 tries, only ${CASES.seen[0]} to ${CASES.seen[1]} tell it from luck.`, panel: scene("liveWhy", 2) },
      ],
    },
    {
      id: "traps", kind: "show", title: "Check the test first",
      keep: "Before you call a failed case a fall of the app, rule out luck, a grader that moved, a case that grew old and pages that the test keeps.",
      beats: [
        { say: "Say a case fails today. A model picks its words with some chance, so it can fail once and pass the next time.\nSo run it a few more times, and count a fall only when it mostly fails.", pic: "One case runs ten times. Most runs have a cross.", panel: scene("liveTraps", 0) },
        { say: "The grader can move too. Grade some old saved replies again.\nIf their grades differ now, the grader changed, and not your app.", pic: "Old saved replies with their old grades, graded again. One grade differs.", panel: scene("liveTraps", 1) },
        { say: "A case can grow old. Say the returns page now gives 14 days, and the case still wants 30.\nThe new reply is right, and the case is wrong.", pic: "The page says 14 days, and the case rule says 30 days. A reply with 14 days has a cross, and the cross is the mistake.", panel: scene("liveTraps", 2) },
        { say: "A test can also hide a fall. One that keeps its own copy of each page can’t see that a page changed.\nSo let it search as the app does.", pic: "A test with its own old copy of a page, next to the app with the new page.", panel: scene("liveTraps", 3) },
        { say: "Only then compare the trace of a failed case with an old one.\nSame page and another reply point to the model, its servers or your settings.", pic: "Two traces of one case side by side, with the same page and another reply. The model version and the settings are marked.", panel: scene("liveTraps", 4) },
      ],
    },
    {
      id: "asktraps", kind: "choice",
      ask: "Your set falls from 47 to 40 of 50. The 7 cases fail again on each run, old replies keep their grades, and each finds the same pages. Where do you look now?",
      options: ["At the grader, as the new replies now get a fail", "At your help pages, as each failed case reads one", "At the model, how it is served and your settings"], ok: 2,
      miss: {
        0: "Old replies keep their grades, so the grader reads as it did before.",
        1: "Each case finds the same pages as before. A page that did not change can’t explain a new fail.",
      },
      hint: "Cross out what the three checks have ruled out.",
      then: ["Luck, the grader and the pages are ruled out. What is left is the model, how it is served, or a setting of the call. The trace shows the version and the settings."],
    },
    {
      id: "line", kind: "show", title: "Where to draw the line",
      keep: `Send an alert when the passes of the last ${WINDOW} days are ${ERRORS} standard errors under the normal share of the same grader.`,
      beats: [
        { say: `Now, when should you look? Say that in quiet weeks, when nothing changes, ${P}% of replies pass.\nYou grade ${HAND.graded} a day. One day has ${HAND.busy[0]} passes, and the next ${HAND.busy[1]}.`, pic: `Points of many days around ${P}%, between ${HAND.busy[0]}% and ${HAND.busy[1]}%, with no change in the app.`, panel: scene("liveLine", 0) },
        { say: `So a share moves by luck. How far? Multiply the share that passes by the share that fails: ${NORMAL} × ${(1 - NORMAL).toFixed(1)}.\nDivide by ${HAND.graded} and take the square root: ${HAND.error.toFixed(2)}, or 3 points. This is the [[standard-error|standard error]].`, pic: `The calculation: ${NORMAL} × ${(1 - NORMAL).toFixed(1)} = ${(NORMAL * (1 - NORMAL)).toFixed(2)}, then ÷ ${HAND.graded} = 0.0009, and its square root is ${HAND.error.toFixed(2)}. A band of 3 points around ${P}%.`, panel: scene("liveLine", 1) },
        { say: `Draw the line ${ERRORS} standard errors under normal: ${P}% − 3 × 3 points = ${LINE}%.\nAs a formula: normal − 3 × √(normal × (1 − normal) ÷ graded).`, pic: `A chart with normal at ${P}% and a line at ${LINE}%. The formula stands under it.`, panel: scene("liveLine", 2) },
        { say: "When a point falls under the line, the rule sends a message to a person.\nThis message is an [[alert|alert]].", pic: `A point under ${LINE}% sends a message to a person.`, panel: scene("liveLine", 3) },
        { say: "An alert when nothing changed is a [[false-alarm|false alarm]].\nWhy 3 here, when a release decision used 2 spreads? You made that decision once. This rule looks every day, so luck has many tries.", pic: "A long row of days. Each one is another chance for luck to cross the line.", panel: scene("liveLine", 4) },
        { say: `With few replies, one day is mostly luck. So add up the last ${WINDOW} days.\nWith ${HAND.graded} a day that is ${HAND.week} replies, and the line moves up to ${WEEKLINE}%.`, pic: `Two lines: one for a single day at ${LINE}%, and one for ${WINDOW} days together at ${WEEKLINE}%.`, panel: scene("liveLine", 5) },
        { say: "The normal share comes from several quiet weeks, graded the same way.\nFactories watch faulty parts with such a line, in a [[control-chart|control chart]].", pic: `A few quiet weeks add up to the normal share of ${P}%.`, panel: scene("liveLine", 6) },
        { say: `The same standard error gives today’s number a range: 2 of them down and 2 up. ${RANGE.passed} of ${RANGE.graded} is about ${percent(RANGE.low).toFixed(0)}% to ${percent(RANGE.high).toFixed(0)}%.\nThis is a [[confidence-interval|confidence interval]].`, pic: `A point at ${RANGE.passed}% with a bar from ${percent(RANGE.low).toFixed(0)}% to ${percent(RANGE.high).toFixed(0)}%. Apart from it, the line: the bar says how sure the number is, and the line says when to send an alert.`, panel: scene("liveLine", 7) },
      ],
    },
    {
      id: "askline", kind: "number",
      ask: "Quiet weeks pass 80%, and the last 7 days hold 400 graded replies. Under which share does the rule send an alert, in percent?",
      value: 74, tolerance: 0, unit: "%",
      hint: "0.8 × 0.2 = 0.16. Divide by 400, take the square root, and take 3 of them off 80%.",
      then: ["0.16 ÷ 400 = 0.0004, and its square root is 0.02: 2 points. So 80% − 3 × 2% = 74%."],
    },
    {
      id: "naive", kind: "show", title: "A rule that sounds careful",
      keep: "Try an alert rule on simulated quiet days before you trust it.",
      beats: [
        { say: `A colleague has an easier rule: “Send an alert when a day is under ${percent(NAIVE.line)}%.”\nNormal is ${P}%, so ${percent(NAIVE.line)}% sounds far below.`, pic: `A chart with normal at ${P}% and a line at ${percent(NAIVE.line)}%.`, panel: scene("liveNaive", 0) },
        { say: `You can try a rule before you trust it. Simulate days on which each reply passes with probability ${NORMAL}.\nNothing ever changes on them.`, pic: `An empty chart of days with the line at ${percent(NAIVE.line)}%, and a question mark for how often it sends an alert.`, panel: scene("liveNaive", 1) },
      ],
    },
    {
      id: "guess", kind: "choice", guess: true,
      ask: `With ${SMALL} replies a day and nothing changed, how often does “under ${percent(NAIVE.line)}%” send an alert?`,
      options: [`About once in ${NAIVE.every[0]} days`, "About once in 80 days", "About once a year"], ok: 0,
      miss: {},
      hint: `With ${SMALL} replies, one reply is 5 points. How many fails put a day under ${percent(NAIVE.line)}%?`,
      then: [`About once in ${NAIVE.every[0]} days. ${FAILS} fails of ${SMALL} give 80%, and luck gives ${FAILS} or more on ${Math.round(100 * NAIVE.chance[0]!)} days of 100. Each of these alerts is a false alarm.`],
    },
    {
      id: "fall", kind: "show", title: "How fast, and how often for nothing",
      keep: `The ${WINDOW}-day rule sends few false alarms and finds a small fall sooner than single days do; more graded replies make it faster.`,
      beats: [
        { say: `Now the ${WINDOW}-day rule, in simulated quiet spans of ${SPAN} days.\nWith ${SMALL} to ${BIG} replies a day, ${Math.min(...WEEK.quiet)} to ${Math.max(...WEEK.quiet)} spans in 100 have a false alarm.`, pic: `100 quiet spans of ${SPAN} days as small bars, and about ${Math.max(...WEEK.quiet)} of them with an alert.`, panel: scene("liveFall", 0) },
        { say: `Then quality falls from ${P}% to ${F}% on one day.\nWith ${SMALL} replies a day, half of the ${num(TRIES)} simulated tries send an alert by day ${WEEK.days[0]}. With ${MID} a day it is day ${WEEK.days[1]}, and with ${BIG} day ${WEEK.days[2]}.`, pic: `The ${SERIES.quiet * 2} simulated days of one try, with ${SMALL} replies a day. The fall starts after day ${SERIES.quiet}, and the share of the last ${WINDOW} days crosses its line on day ${WEEK.days[0]} of the fall. With ${MID} replies it is day ${WEEK.days[1]}, and with ${BIG} day ${WEEK.days[2]}.`, panel: scene("liveFall", 1) },
        { say: `The ${percent(NAIVE.line)}% line alerts on day ${NAIVE.days[0]} in half of the simulated tries.\nBut with ${SMALL} a day it also alerts every ${NAIVE.every[0]} days with no change, so its alert says little.`, pic: `Next to the mark at day ${NAIVE.days[0]}, the many false alarms of the quiet days.`, panel: scene("liveFall", 2) },
        { say: `Why add ${WINDOW} days? Take a smaller fall, to ${L}%, with ${SMALL} a day.\nIn half of the tries, single days alert by day ${DAY.less[0]}, and the ${WINDOW} days together by day ${WEEK.less[0]}.`, pic: `A smaller fall, from ${P}% to ${L}%. Two marks: day ${DAY.less[0]} for single days, and day ${WEEK.less[0]} for the ${WINDOW} days together.`, panel: scene("liveFall", 3) },
        { say: `A big, sudden fall is another case. With ${BIG} a day, half of the tries alert on day ${DAY.days[2]} from single days.\nSo the ${WINDOW} days cost some speed there, and win on a small fall.`, pic: `A sharp fall of 10 points. Single days alert on day ${DAY.days[2]}, and the ${WINDOW} days on day ${WEEK.days[2]}.`, panel: scene("liveFall", 4) },
        { say: `And why not 2 standard errors? They would alert sooner.\nBut in the simulation, about ${TWICE} quiet spans in 10 then had a false alarm.`, pic: `Two rows of 10 quiet spans. With ${ERRORS} standard errors about 1 has a false alarm, and with 2 about ${TWICE}.`, panel: scene("liveFall", 5) },
      ],
    },
    {
      id: "askfall", kind: "choice",
      ask: `Your app also answers in French, and you can grade only ${FEW.graded} French replies a day. With the same rule, what do you expect after a fall from ${P}% to ${F}%?`,
      options: ["The alert comes sooner, as each reply counts for more", "The alert comes later than with 20 a day", "The alert never comes, as 10 replies are too few"], ok: 1,
      miss: {
        0: "With 10 a day, luck moves the share more, so the line sits further under normal. A fall takes longer to cross it.",
        2: "70 replies in 7 days still make a share. The rule can send an alert, but it takes longer.",
      },
      hint: "What happens to the standard error when you grade fewer replies?",
      then: [`Fewer replies mean a larger standard error and a lower line. In the simulation, half of the tries with ${FEW.graded} a day send an alert by day ${FEW.days}, and with ${SMALL} a day by day ${WEEK.days[0]}.`],
    },
    {
      id: "judge", kind: "show", title: "A judge as the grader",
      keep: "Draw the line from what the same grader reports in quiet weeks; a judge that makes mistakes hides part of a fall, so the alert comes later.",
      beats: [
        { say: `Say a judge passed that test, and now grades the sample. It passes ${100 * JUDGE.tpr} of 100 good replies, and catches ${100 * JUDGE.tnr} of 100 bad ones.\nThese are its TPR and TNR.`, pic: `The sample goes to a judge with two rates: TPR ${100 * JUDGE.tpr}% and TNR ${100 * JUDGE.tnr}%.`, panel: scene("liveJudge", 0) },
        { say: `In a normal week, ${P} of 100 replies are good. The judge passes ${JUDGED.good} of those,\nand also ${JUDGED.bad.toFixed(0)} of the 10 bad ones: ${percent(JUDGE.seen)}%.`, pic: `Of 100 replies, ${P} are good and 10 bad. The judge passes ${JUDGED.good} good ones and ${JUDGED.bad.toFixed(0)} bad ones: ${percent(JUDGE.seen)}%.`, panel: scene("liveJudge", 1) },
        { say: `So its normal is ${percent(JUDGE.seen)}%, and not ${P}%.\nDraw the line from the judge’s own quiet weeks, and not from your goal of ${P}%.`, pic: `Two lines: one drawn from ${percent(JUDGE.seen)}%, and one from the goal of ${P}%, which stands higher.`, panel: scene("liveJudge", 2) },
        { say: `With the goal, the line stands too high. In the simulation, ${Math.round(JUDGE.goalQuiet[1]! / 10)} of 10 quiet spans then had a false alarm.\nWith its own line, about 1 in 10 did.`, pic: `Rows of 10 quiet spans with ${MID} replies a day. With the line from ${P}%, ${Math.round(JUDGE.goalQuiet[1]! / 10)} have a false alarm, and with the judge’s own line, about 1.`, panel: scene("liveJudge", 3) },
        { say: `The judge also makes a fall look smaller: a true ${F}% reads as ${percent(JUDGE.after)}%.\nSo with ${SMALL} a day, half of the simulated tries alert by day ${JUDGE.days[0]}, and not day ${WEEK.days[0]}.`, pic: `The true share falls from ${P}% to ${F}%, and the judge’s share from ${percent(JUDGE.seen)}% to ${percent(JUDGE.after)}%. The alert comes on day ${JUDGE.days[0]} in place of day ${WEEK.days[0]}.`, panel: scene("liveJudge", 4) },
        { say: "You could correct its pass rate with TPR and TNR. For an alert you don’t need to.\nHold the judge against its own past.", pic: "The judge’s share today, next to its own share in quiet weeks.", panel: scene("liveJudge", 5) },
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
      keep: "A small group can fall far while the total barely moves, so give each group that matters its own sample and line.",
      beats: [
        { say: `A total can hide a group. Say ${100 * GROUP.share} of 100 replies are about a new product, and there ${P}% falls to ${percent(GROUP.fell)}%.\nThe total goes from ${P}% to ${percent(GROUP.total)}%.`, pic: `All replies as one bar, with a thin part of ${100 * GROUP.share} in 100 about the new product. That part falls to ${percent(GROUP.fell)}%, and the total goes from ${P}% to ${percent(GROUP.total)}%.`, panel: scene("liveGroup", 0) },
        { say: `With ${GROUP.daily} random replies a day, half of the simulated tries send an alert only by day ${GROUP.days}.\nOnly 2.5 of the ${GROUP.daily} are about the product, on average.`, pic: `${GROUP.daily} replies, of which 2 or 3 are about the product. The alert comes on day ${GROUP.days}.`, panel: scene("liveGroup", 1) },
        { say: `So also grade ${GROUP.own} replies of that product a day, with a line of their own.\nThen half of the tries send an alert by day ${GROUP.ownDays}.`, pic: `A second sample of ${GROUP.own} replies about the product, with its own line. The alert comes on day ${GROUP.ownDays}.`, panel: scene("liveGroup", 2) },
        { say: `Keep the two samples apart, or the product would count far above its ${100 * GROUP.share}%.\nFor the total, weigh each group by its share of all chats.`, pic: `Two samples apart. The total weighs each by its share of chats: ${1 - GROUP.share} × ${P}% + ${GROUP.share} × ${percent(GROUP.fell)}% = ${percent(GROUP.total)}%.`, panel: scene("liveGroup", 3) },
      ],
    },
    {
      id: "two", kind: "show", title: "Two samples, never mixed",
      keep: "The random sample gives the number, and a chosen sample finds new failures; never add one to the other.",
      beats: [
        { say: "Complaints and thumbs down are worth reading, as they find failures fast.\nSo keep a second pile next to the random sample: chats that you chose.", pic: "Two piles: the random sample, and chosen chats with complaints, thumbs down, long chats and repeated questions.", panel: scene("liveTwo", 0) },
        { say: `Say ${TWO_PILES.passed} of ${TWO_PILES.random} random replies pass. Then you add ${TWO_PILES.complaints} complaints to the same pile, and all ${TWO_PILES.complaints} fail.`, pic: `${TWO_PILES.passed} of ${TWO_PILES.random} pass. Then ${TWO_PILES.complaints} complaints, each with a cross, join the pile.`, panel: scene("liveTwo", 1) },
        { say: `Now ${TWO_PILES.passed} of ${TWO_PILES.random + TWO_PILES.complaints} pass: ${MIXED}%. Did the app get worse?\nNo. Only your way of picking changed.`, pic: `${TWO_PILES.passed} of ${TWO_PILES.random + TWO_PILES.complaints} pass, ${MIXED}%, with the complaints marked as added.`, panel: scene("liveTwo", 2) },
      ],
    },
    {
      id: "askgroup", kind: "number",
      ask: "Say 20 of 100 chats are in Dutch. Their own sample passes 50%, and the sample of the other chats passes 90%. Which share of all chats passes, in percent?",
      value: 82, tolerance: 0, unit: "%",
      hint: "Weigh each share by its part of all chats: 80 and 20 of 100.",
      then: ["0.8 × 90 + 0.2 × 50 = 72 + 10 = 82%. The two samples can have any size, so weigh them by their part of all chats."],
    },
    {
      id: "clicks", kind: "show", title: "What a click count says",
      keep: "A share of clicks moves with the button and with who clicks, so follow one app over time with the same button, and read what is behind it.",
      beats: [
        { say: `Clicks have the same trap, as the way you ask changes who clicks. Say two apps write the same replies, ${APPS.good} good and ${APPS.bad} bad of 1,000.\nIn app A, ${APPS.a.up} of 100 happy users clicks up, and ${APPS.a.down} of 100 unhappy users click down.`, pic: `Two apps, A and B, each with ${APPS.good} good and ${APPS.bad} bad replies. App A: ${A.ups} up and ${A.downs} down.`, panel: scene("liveClicks", 0) },
        { say: `App B also asks for a thumb after each solved chat.\nThere, ${APPS.b.up} of 100 happy users click up, and ${APPS.b.down} of 100 unhappy users click down.`, pic: `App B: ${B.ups} up and ${B.downs} down.`, panel: scene("liveClicks", 1) },
        { say: `So ${A.share}% of A’s clicks are up, and ${B.share}% of B’s. Both apps have ${P}% good replies.\nOpenAI also wrote that user feedback can favour replies that agree with the user.`, pic: `Two bars for the share of clicks that are up, ${A.share}% and ${B.share}%, next to ${P}% good replies for both.`, panel: scene("liveClicks", 2) },
      ],
    },
    {
      id: "keep", kind: "show", title: "Which failures become a test?",
      keep: "A failure that can come back and does harm becomes a test case, and one that must never reach a user also gets a guardrail.",
      beats: [
        { say: "Your chosen chats show a new failure. Must each one go into the test set?\nEvery test costs work to write and to keep right.", pic: "A new failure from a chat, next to the test set with a question mark.", panel: scene("liveKeep", 0) },
        { say: "Add it when it can come back and does harm: its message, what the model saw and a rule.\nA typo that you fixed in a page needs no case.", pic: "A harmful failure becomes a card with a message, a page and a rule. A fixed typo gets no card.", panel: scene("liveKeep", 1) },
        { say: "Some failures can’t wait for tomorrow’s grades. A [[guardrail|guardrail]] checks each reply before the user sees it, so it must be fast.\nGrading comes later.", pic: "A fast check between the model and the user stops a reply that holds another customer’s email address. Grading stands after the user.", panel: scene("liveKeep", 2) },
      ],
    },
    {
      id: "askkeep", kind: "choice",
      ask: "Three things came up in your chats. Which one do you add to the test set?",
      options: ["A reply had a wrong link, which you then fixed in the page", "The bot gave a deadline that was too late, in two chats", "A customer typed only “hmm”, and the bot asked what they meant"], ok: 1,
      miss: {
        0: "The link came from the page, and the page is fixed. The reply can’t bring it back.",
        2: "To ask what they meant is a fine reply. It is no failure to test.",
      },
      hint: "Which one can come back, and does harm?",
      then: ["A deadline that is too late can cost the customer money, and the model can give it again. A test case keeps watching for it."],
    },
    {
      id: "build", kind: "build", title: "Build the watch",
      keep: "You wrote a fair random sample, the share with its range, the alert rule and the days until its alert.",
      task: ["`fair_sample(replies, n, seed)` picks `n` replies by chance. `share_range(passed, graded)` gives a share with its range.", "`rings(week, graded_a_day, normal)` is true when the rule sends an alert. `days_until_alarm(...)` counts the days until it does."],
      given: GIVEN,
      data: ["daily_passes"],
      parts: [
        {
          title: "A fair sample",
          say: "`replies` holds all replies of today, and you can grade only `n` of them. Chance picks one at a time from those still left. Each one left must have the same chance. From how many places must chance pick?",
          code: "def fair_sample(replies, n, seed):\n    rng = random.Random(seed)\n    left = list(replies)\n    picked = []\n    while left and len(picked) < n:\n        still_left = len(left)\n        place = rng.randrange(___)\n        picked.append(left.pop(place))\n    return picked\n",
          fill: ["still_left"],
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
          hint: "Chance picks among the replies that are still left, not among `n` of them.",
        },
        {
          title: "The share and its range",
          say: "`passed` of `graded` replies pass. A share moves by luck, and `standard_error` says by how much. The range goes 2 standard errors down and 2 up, and never below 0 or above 1. What is its low end?",
          code: "def share_range(passed, graded):\n    share = passed / graded\n    error = standard_error(share, graded)\n    low = ___\n    high = share + 2 * error\n    return (max(0, low), share, min(1, high))\n",
          fill: ["share - 2 * error"],
          python: [{ code: "max(0, low)", means: "The larger of the two, so the low end is never below 0." }],
          tests: [
            { why: "86 of 100 pass: about 79% to 93%", call: `share_range(${RANGE.passed}, ${RANGE.graded})`, want: "(0.7906, 0.86, 0.9294)", near: 0.001 },
            { why: "The same share of 700 replies has a narrower range", call: "share_range(602, 700)", want: "(0.8338, 0.86, 0.8862)", near: 0.001 },
            { why: "18 of 20: the high end stops at 1", call: "share_range(18, 20)", want: "(0.7658, 0.9, 1)", near: 0.001 },
          ],
          hint: "86 of 100 went 2 standard errors down and 2 up.",
        },
        {
          title: "The alert",
          say: "`week` holds how many replies passed on each of the last days, and `graded_a_day` is the size of each sample. `normal` is the share of quiet weeks. `line` stands 3 standard errors under it. When is there an alert?",
          code: "def rings(week, graded_a_day, normal):\n    passed = sum(week)\n    graded = graded_a_day * len(week)\n    line = normal - 3 * standard_error(normal, graded)\n    return ___\n",
          fill: ["passed / graded < line"],
          tests: [
            { why: "Your case with 400 graded: 288 pass, so 72%, under the line of 74%", call: "rings([72, 72, 72, 72], 100, 0.8)", want: "True" },
            { why: "300 of 400 pass, 75%: under 80%, but that can be luck", call: "rings([75, 75, 75, 75], 100, 0.8)", want: "False" },
            { why: "A normal week", call: "rings([18, 18, 18, 18, 18, 18, 18], 20, 0.9)", want: "False" },
            { why: "One bad day in a good week", call: "rings([18, 19, 18, 18, 19, 18, 13], 20, 0.9)", want: "False" },
          ],
          hint: "Hold the share of the week against the line, and not against normal.",
        },
        {
          title: "Days until the alert",
          say: "`days` holds the passes of each day, and quality fell on the day at place `fell_on`. Each day, the rule looks at the last `window` days, today included. Where does that part of `days` start?",
          code: "def days_until_alarm(days, graded_a_day, normal, fell_on, window=7):\n    for today in range(fell_on, len(days)):\n        week = days[___ : today + 1]\n        if rings(week, graded_a_day, normal):\n            return today - fell_on + 1\n    return None\n",
          fill: ["today - window + 1"],
          python: [
            { code: "range(fell_on, len(days))", means: "Each place from `fell_on` to the last one." },
            { code: "days[… : today + 1]", means: "A part of the list. `days[2 : 5]` holds the places 2, 3 and 4, and stops before 5." },
          ],
          tests: [
            { why: "After the fall, 82 of 100 pass each day: the alert comes on day 3", call: "days_until_alarm([90] * 30 + [82] * 20, 100, 0.9, 30)", want: "3" },
            { why: "After the fall, 80 of 100: still day 3", call: "days_until_alarm([90] * 30 + [80] * 20, 100, 0.9, 30)", want: "3" },
            { why: "After the fall, 85 of 100: day 5", call: "days_until_alarm([90] * 30 + [85] * 20, 100, 0.9, 30)", want: "5" },
            { why: "Nothing fell: no alert", call: "days_until_alarm([90] * 50, 100, 0.9, 30)", want: "None" },
          ],
          hint: "7 days with today are today and the 6 days before it.",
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
      starter: "def fair_sample(replies, n, seed):\n    return list(replies)[:n]\n\ndef share_range(passed, graded):\n    return (passed / graded, passed / graded, passed / graded)\n\ndef rings(week, graded_a_day, normal):\n    return False\n\ndef days_until_alarm(days, graded_a_day, normal, fell_on, window=7):\n    return None\n",
      tests: [
        { why: "10 of 100 replies, and none twice", call: "len(set(fair_sample(range(100), 10, 1)))", want: "10" },
        { why: "The newest reply can be picked", call: "150 < sum(9 in fair_sample(range(10), 2, seed) for seed in range(1000)) < 250", want: "True" },
        { why: "86 of 100 pass: about 79% to 93%", call: `share_range(${RANGE.passed}, ${RANGE.graded})`, want: "(0.7906, 0.86, 0.9294)", near: 0.001 },
        { why: "The high end stops at 1", call: "share_range(18, 20)", want: "(0.7658, 0.9, 1)", near: 0.001 },
        { why: "Your case with 400 graded: 72% is under the line of 74%", call: "rings([72, 72, 72, 72], 100, 0.8)", want: "True" },
        { why: "75% of 400 can be luck", call: "rings([75, 75, 75, 75], 100, 0.8)", want: "False" },
        { why: "After the fall, 82 of 100 pass each day: day 3", call: "days_until_alarm([90] * 30 + [82] * 20, 100, 0.9, 30)", want: "3" },
        { why: "Nothing fell: no alert", call: "days_until_alarm([90] * 50, 100, 0.9, 30)", want: "None" },
      ],
      hints: [
        "Pick by chance from what is left. Go 2 errors down, hold the share against the line, and count 7 days with today.",
        "`still_left`, `share - 2 * error`, `passed / graded < line` and `today - window + 1`.",
      ],
      solution: "def fair_sample(replies, n, seed):\n    rng = random.Random(seed)\n    left = list(replies)\n    picked = []\n    while left and len(picked) < n:\n        place = rng.randrange(len(left))\n        picked.append(left.pop(place))\n    return picked\n\ndef share_range(passed, graded):\n    share = passed / graded\n    error = standard_error(share, graded)\n    return (max(0, share - 2 * error), share, min(1, share + 2 * error))\n\ndef rings(week, graded_a_day, normal):\n    graded = graded_a_day * len(week)\n    line = normal - 3 * standard_error(normal, graded)\n    return sum(week) / graded < line\n\ndef days_until_alarm(days, graded_a_day, normal, fell_on, window=7):\n    for today in range(fell_on, len(days)):\n        if rings(days[today - window + 1 : today + 1], graded_a_day, normal):\n            return today - fell_on + 1\n    return None\n",
      then: [
        `The try in the data sends its alert on day ${WEEK.days[0]}, With ${SMALL}, ${MID} and ${BIG} graded a day, half of the tries alert by day ${WEEK.days[0]}, ${WEEK.days[1]} and ${WEEK.days[2]}.`,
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
