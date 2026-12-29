import { BY_HAND, CHATS, COUNTED, FEW, HASH, LUCK, PEEK, PEOPLE, RUN, SALE, SIZE, SOLVED } from "../../lesson/scenes/abtest.data";
import type { Lesson } from "../types";
import { scene } from "./scene";

const num = (n: number) => n.toLocaleString("en-US");
const [ANA, BEN, CARA] = PEOPLE as [(typeof PEOPLE)[number], (typeof PEOPLE)[number], (typeof PEOPLE)[number]];
const [H1, H2] = HASH.users as [(typeof HASH.users)[number], (typeof HASH.users)[number]];
/** A row of the one test: the day, the gap and the limit of luck, in points. */
const day = (n: number) => RUN.rows[n - 1] as [number, number, number];
const root = Math.sqrt(BY_HAND.both);
const days = Math.ceil((2 * SIZE.each) / BY_HAND.daily);
const weeks = Math.ceil(days / 7);

const GIVEN = `import hashlib, math, random

# (user, did this chat need a person?)
CHATS = [("${ANA.name.toLowerCase()}", False)] * ${ANA.chats} + [("${BEN.name.toLowerCase()}", True), ("${CARA.name.toLowerCase()}", True)]

def by_chats(chats):
    solved = [chat for chat in chats if not chat[1]]
    return len(solved) / len(chats)
`;

const PLAY = `print("Three users, ${COUNTED.chats} chats:")
print("  counted by chats:", round(by_chats(CHATS) * 100), "% solved")
print("  counted by users:", round(by_users(CHATS) * 100), "% solved")

winners = []
for day, (users, old, new) in enumerate(one_test, 1):
    if verdict(old, users, new, users) != "can’t tell":
        winners.append(day)
print("One test of two equal versions. Days with a winner:", winners)

print("Now 2,000 tests of two equal versions:")
print("  one look on day ${PEEK.days}: a winner in", round(share_with_winner(False) * 100), "of 100")
print("  a look each day:    a winner in", round(share_with_winner(True) * 100), "of 100")`;

const SIZES = `for users in [${FEW.each}, 1000, 4100, 16500]:
    low, high = gap_range(users * ${SOLVED} // 100, users, users * ${SOLVED + SIZE.gain} // 100, users)
    said = verdict(users * ${SOLVED} // 100, users, users * ${SOLVED + SIZE.gain} // 100, users)
    print(users, "users each: gap from", round(low * 100, 1), "to", round(high * 100, 1), "points:", said)`;

const GROUPS = `for user in ["${H1.user}", "${H2.user}", "ben", "dev"]:
    print(user, group_of("${HASH.test}", user), group_of("new-button", user))`;

export const lesson: Lesson = {
  id: "abtest", chapter: "evals", title: "A/B tests", line: "Find out if a new version really helps your users", minutes: 30, question: "abtest",
  see: "How to run an old and a new version side by side with real users, and when to believe the result.",
  builds: "A split by hash, one result for each user, a verdict and the trap of daily looks, in Python.",
  steps: [
    {
      id: "weeks", kind: "show", title: "Before and after",
      keep: "Before and after compare two different weeks, so run both versions at once, and let chance pick who gets which.",
      beats: [
        { say: "Your new prompt wins on the [[test-set|test set]], so on Monday all users get it.\nThat week, fewer of them ask for a person.", pic: "A new prompt goes to all users on Monday. In that week, the line of users who ask for a person drops.", panel: scene("abWeeks", 0) },
        { say: "Did your prompt do that? Say the week before had a sale, and many users asked about a parcel.\nParcel questions are hard, so that week was hard.", pic: "Two weeks side by side. In the sale week, many of the questions are about a parcel. In the week after, few are.", panel: scene("abWeeks", 1) },
        { say: `Say the old prompt solved ${SALE.sale.old} of 100 users without a person in the sale week.\nThis week, the new one solved ${SALE.after.new} of 100.`, pic: `Two bars: the old prompt in the sale week, ${SALE.sale.old}%, and the new prompt in this week, ${SALE.after.new}%.`, panel: scene("abWeeks", 2) },
        { say: `That looks like ${SALE.after.new - SALE.sale.old} points better. But in this week, the old prompt would have solved ${SALE.after.old} of 100.\nThe new one is ${SALE.after.old - SALE.after.new} points worse.`, pic: `A third bar, the old prompt in this week: ${SALE.after.old}%, next to the new one, ${SALE.after.new}%. The first pair says “${SALE.after.new - SALE.sale.old} better”, the second “${SALE.after.old - SALE.after.new} worse”.`, panel: scene("abWeeks", 3) },
        { say: "So compare both versions in the same weeks, on the same kinds of user.\nThis is an [[ab-test|A/B test]].", pic: "In one week, the users split into two groups. One group gets the old prompt, and the other the new one.", panel: scene("abWeeks", 4) },
        { say: "The old version is the [[control|control]], and the new one is the variant.\nChance decides which one a user gets, and not you.", pic: "The two groups have the labels “control” and “variant”. A coin puts each user into one of them.", panel: scene("abWeeks", 5) },
        { say: "This is [[random-assignment|random assignment]]. Both groups then meet the same sale and the same kinds of user, apart from luck.\nOnly the version differs.", pic: "Two groups with the same mix of users and the same week. Only the prompt is different.", panel: scene("abWeeks", 6) },
      ],
    },
    {
      id: "askweeks", kind: "choice",
      ask: "A gym app gets a new reply prompt. A teammate gives it to members who join from today, and keeps the old one for older members. What is wrong with this test?",
      options: ["New members may ask other things than older ones", "Nothing, because both prompts run in the same weeks", "The group of new members is too small at first"], ok: 0,
      miss: {
        1: "The same weeks are not enough. Who is in a group must not come from when they joined, or from what they ask.",
        2: "A small group does make luck larger. But a large group of new members would still be other people.",
      },
      hint: "Who decided which member is in which group?",
      then: ["Say new members ask about signing up, and old ones about renewing. Chance would put both kinds into both groups."],
    },
    {
      id: "split", kind: "show", title: "One user, one version",
      keep: "Keep each user in one group, and count one result for each user, because chance picked users and not chats.",
      beats: [
        { say: `Chance could also pick a version for each chat.\nThen ${ANA.name} gets the old prompt in the morning, and the new one at night.`, pic: `${ANA.name} has two chats on one day. The first gets the old prompt, and the second the new one.`, panel: scene("abSplit", 0) },
        { say: `If ${ANA.name} then asks for a person, which of the two is at fault?\nSo she keeps one version for the whole test.`, pic: `Both of ${ANA.name}’s chats are in one group, the new one.`, panel: scene("abSplit", 1) },
        { say: `Now count. Say ${ANA.name} had ${ANA.chats} chats, and none needed a person.\n${BEN.name} and ${CARA.name} had ${BEN.chats} chat each, and both needed one.`, pic: `${ANA.name}: ${ANA.chats} chats with a tick. ${BEN.name}: ${BEN.chats} chat with a cross. ${CARA.name}: ${CARA.chats} chat with a cross.`, panel: scene("abSplit", 2) },
        { say: `By chats, ${COUNTED.solved} of ${COUNTED.chats} are solved: ${COUNTED.share}%.\nBy users, only ${COUNTED.userSolved} of ${COUNTED.users} is.`, pic: `Two counts: by chats ${COUNTED.solved} of ${COUNTED.chats}, and by users ${COUNTED.userSolved} of ${COUNTED.users}.`, panel: scene("abSplit", 3) },
        { say: `Chance picked users, so ${ANA.name}’s ${ANA.chats} chats are not ${ANA.chats} picks.\nThey tell about one person, again and again.`, pic: `The ${ANA.chats} chats of ${ANA.name} shrink into one person.`, panel: scene("abSplit", 4) },
        { say: "So count one result for each user.\nA user is solved when none of their chats needed a person.", pic: `Three users with one mark each: ${ANA.name} with a tick, ${BEN.name} and ${CARA.name} with a cross.`, panel: scene("abSplit", 5) },
      ],
    },
    {
      id: "askunit", kind: "choice",
      ask: "A food app gives each user one version. It reports: “The new help bot had a complaint in 4% of 5,000 orders, the old one in 6%.” What do you ask for first?",
      options: ["The same share counted for each user", "More orders, so that the gap gets firm", "A new split, where chance picks each order"], ok: 0,
      miss: {
        1: "More orders of the same users are not more users. The gap can look firm and still be luck.",
        2: "Then one user meets both bots, and nobody can say which one led to the complaint.",
      },
      hint: "What did chance pick here, users or orders?",
      then: [
        `Chance picked users, so count users. We simulated two equal versions with ${num(CHATS.users)} users each, where the chats of one user were a little alike.`,
        `Counting chats showed a winner in ${CHATS.alike.chats} of 100 tests, although there was none. Counting users did in ${CHATS.alike.users}.`,
        `With chats that were not alike at all, both gave ${CHATS.none.chats}. The more alike they are, the more often chats mislead.`,
      ],
    },
    {
      id: "number", kind: "show", title: "One number, and its guards",
      keep: "Pick one main number before the start, and add guards that must not get worse, each with a limit.",
      beats: [
        { say: "Which number do you compare? Pick one main number before the test starts.\nWith many numbers to choose from, one often looks better by luck.", pic: "Many numbers in a list, such as time, clicks and thumbs. One of them is circled before the test starts.", panel: scene("abNumber", 0) },
        { say: "Say Deskly takes this one: in the 24 hours after their first chat in the test, did the user need a person?\nA user who did not is “solved”. The main number is the share of solved users.", pic: "A line of 24 hours that starts at the first chat of a user. At its end stands “solved” or “needed a person”.", panel: scene("abNumber", 1) },
        { say: "You know it after one day. But a user who gives up also asks for no person.\nSo the number counts them as solved.", pic: "A user closes the chat without an answer, and gets the mark “solved”.", panel: scene("abNumber", 2) },
        { say: "A number can also rise for a bad reason.\nAt Bing, a bug gave poor results, so people searched again and clicked more ads. Searches per user rose over 10%, and money per user over 30%.", pic: "A page of poor search results. Two bars rise: searches per user by over 10%, and money per user by over 30%.", panel: scene("abNumber", 3) },
        { say: "So add numbers that must not get worse: [[guard-metric|guard metrics]].\nSay Deskly counts who comes back with the same problem within 7 days.", pic: "The main number in front, and behind it a guard: users who come back within 7 days.", panel: scene("abNumber", 4) },
        { say: "A second guard grades a sample of replies: does any hold an empty promise?\nSet the limit of each guard before the start.", pic: "Two guards with their limits: users who come back, and replies with an empty promise.", panel: scene("abNumber", 5) },
        { say: "A guard metric is a number over many users.\nIt is not a guardrail, which stops one reply before the user sees it.", pic: "On one side, a number with its limit. On the other, a check between the model and the user that stops one reply.", panel: scene("abNumber", 6) },
      ],
    },
    {
      id: "asknumber", kind: "choice",
      ask: "A bank app counts users who never ask for a person. With a new bot, that share rises from 70% to 78%. More of them also call the bank the next day. What do you conclude?",
      options: ["The rise may hide users who gave up", "The bot works, since the main number rose", "Drop the main number, and count calls now"], ok: 0,
      miss: {
        1: "A user who gives up on the chat asks for no person, and counts as a success. The calls can show it.",
        2: "A number that you choose after the result can suit any result. Keep the plan, and add the calls as a guard.",
      },
      hint: "Which users count as a success, but still need help?",
      then: ["A user who gives up on the chat and then calls counts as a success. Calls the next day make a good guard."],
    },
    {
      id: "luck", kind: "show", title: "How many users, and when to stop",
      keep: "Luck alone makes a gap between equal versions, so choose the size before the start and run to it.",
      beats: [
        { say: "Chance puts users into the groups, so the two groups are never quite alike.\nSo even two equal versions show a gap.", pic: "Two groups with the same prompt, and two bars of nearly the same height with a small gap between them.", panel: scene("abLuck", 0) },
        { say: `Give both groups the same version, and this is an [[aa-test|A/A test]].\nWe simulated many of them, with ${SOLVED} of 100 users solved.`, pic: "Many A/A tests, each with two bars and a small gap, some up and some down.", panel: scene("abLuck", 1) },
        { say: `With 100 users in each group, 95 of 100 gaps were ${LUCK["100"]} points or less.\nWith 4,100 in each group, about ${LUCK["4100"].toFixed(0)} points or less.`, pic: `Two lines of gaps on one scale. With 100 users each, they reach ${LUCK["100"]} points each way. With 4,100 users each, about ${LUCK["4100"].toFixed(0)} points.`, panel: scene("abLuck", 2) },
        { say: "So one gap can be pure luck with 100 users, and far beyond luck with 4,100.", pic: "The same gap on both lines. It lies inside the wide line and outside the short one.", panel: scene("abLuck", 3) },
        { say: "So choose the number of users before you start: the [[sample-size|sample size]].\nThe smaller the gain that you want to see, the more users you need.", pic: "Before the start, a small gain needs a long row of users, and a large gain a short one.", panel: scene("abLuck", 4) },
        { say: "Then run until both groups have that many, in whole weeks, so that each weekday counts equally.\nRead the result once, at the end.", pic: "A calendar of whole weeks. The groups fill day by day, and one mark says “read here” at the end.", panel: scene("abLuck", 5) },
        { say: "Stop early only for harm, such as a bug that hurts users.\nA good first day is no reason to stop.", pic: "A calendar with a stop sign for a bug, and a good first day with no stop sign.", panel: scene("abLuck", 6) },
      ],
    },
    {
      id: "askluck", kind: "choice",
      ask: `A colleague tests a new greeting with ${FEW.each} users in each group. The new one is 9 points ahead. They say: “That is far above the 2 points of luck.” What is wrong?`,
      options: [`Luck is far wider with ${FEW.each} users than with 4,100`, "Nothing, as 9 points is far above 2 points", "An A/A test must run on the same users first"], ok: 0,
      miss: {
        1: `The 2 points hold for 4,100 users in each group. With ${FEW.each}, two equal versions can easily differ by 9 points.`,
        2: "An A/A test can check the split, but not on these users. What matters is how many users each group has.",
      },
      hint: "For how many users did luck give about 2 points?",
      then: [`With 100 users each, gaps up to ${LUCK["100"]} points were normal. With ${FEW.each} each, 9 points is still inside what luck gives.`],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Let chance split the users, count one number and its guards, run to the planned size and read once.",
      beats: [
        { say: "Before the start, you write down the main number, the guards and the size.\nThen a user writes for the first time in the test.", pic: "A note with the main number, the guards and the size. A message of a user comes in.", panel: scene("abWhole", 0) },
        { say: "Chance puts this user into the control or the variant, and they stay there.\nAfter 24 hours, they count once: solved or not.", pic: "The user goes into one of two groups, stays there for all chats, and gets one mark after 24 hours.", panel: scene("abWhole", 1) },
        { say: "The groups fill over whole weeks. At the planned size, you compare the two shares.\nThe main number says if the version helps, and the guards say what it broke.", pic: "Two groups that fill over weeks. At the end, the main number and the guards of both stand side by side.", panel: scene("abWhole", 2) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can set up a fair test with real users, and say what to count.\nNext, you do the math by hand, see how a daily look misleads, and build it." },
    {
      id: "why", kind: "show", title: "Why not the test set alone?",
      keep: "The test set asks if a reply is good, and the A/B test asks if it helps users. Either can miss, so keep both.",
      beats: [
        { say: "A test set is cheap and quick, and needs no users.\nSo why not stop there?", pic: "A test set with a row of passed cases, and no users next to it.", panel: scene("abWhy", 0) },
        { say: "It asks if a reply is good. It can’t ask what people do next.\nDo they come back, or give up?", pic: "A reply with a mark “good”, and after it a user who comes back the next day, with a question mark.", panel: scene("abWhy", 1) },
        { say: "Booking.com compared 23 pairs of its models with real users.\nA bigger gain on stored data did not go with a bigger gain for the business.", pic: "23 points: the gain on stored data along one side, the gain for the business along the other. They make no line.", panel: scene("abWhy", 2) },
        { say: "The A/B test can miss too. OpenAI’s test set and a small A/B test both looked fine for one update.\nThen OpenAI took the update back.", pic: "An update passes the test set and the small A/B test. Later, an arrow goes back to the version before.", panel: scene("abWhy", 3) },
        { say: "The model had become too ready to agree with its user: [[sycophancy|sycophancy]].\nThe A/B test had no good number for it.", pic: "A user says something wrong, and the reply agrees. The A/B test has no row for it.", panel: scene("abWhy", 4) },
        { say: "So a win in the A/B test does not undo a failed must-pass case.\nRead some replies of both versions too.", pic: "An A/B win next to a failed must-pass case with a cross. The case still stops the change.", panel: scene("abWhy", 5) },
        { say: "Tools such as GrowthBook and PostHog split users and compare the groups.\nYou still choose the numbers and the size.", pic: "A tool splits users into two groups and shows two shares. A person holds the numbers and the size.", panel: scene("abWhy", 6) },
      ],
    },
    {
      id: "hash", kind: "show", title: "Which group is this user?",
      keep: "Hash the test name with the user id, and keep the remainder after dividing by 100. Then a user always gets the same group.",
      beats: [
        { say: `How does the app know, at each chat, which group ${ANA.name} is in?\nIt could save a list, or work it out again each time.`, pic: `A chat of ${ANA.name} with a question mark for its group. A list of users with their groups is crossed out.`, panel: scene("abHash", 0) },
        { say: "A [[hash|hash]] is a code that a program computes from a text. Read as a number, it looks random.\nThe same text always gives the same number.", pic: "A text goes into a box, “hash”, and a long number comes out. The same text goes in again, and the same number comes out.", panel: scene("abHash", 1) },
        { say: `Join the test name and the user, such as “${HASH.test}” and “${H1.user}”.\nHash this text, and keep what is left after dividing the number by 100.`, pic: `The texts “${HASH.test}” and “${H1.user}” join into one, go into the hash, and out comes a number. Of it, the remainder after dividing by 100 is kept.`, panel: scene("abHash", 2) },
        { say: `That remainder lies from 0 to 99. For ${H1.user} it is ${H1.number}, and for ${H2.user} it is ${H2.number}.\nBelow ${HASH.split} gets the new version.`, pic: `A line from 0 to 99 with a border at ${HASH.split}. ${H1.user} at ${H1.number} lies below it, and ${H2.user} at ${H2.number} above it.`, panel: scene("abHash", 3) },
        { say: `So ${H1.user} gets the variant, and ${H2.user} the control.\nTomorrow the same text gives the same group, and nobody saves anything.`, pic: `The two users in their groups: ${H1.user} in the variant, ${H2.user} in the control. The next day, they stand in the same places.`, panel: scene("abHash", 4) },
      ],
    },
    {
      id: "askhash", kind: "choice",
      ask: "A team runs a prompt test and a button test in the same weeks. Both hash the user id alone. What goes wrong?",
      options: ["The same users get both new things", "A user can change group between chats", "Each test gets far fewer than half the users"], ok: 0,
      miss: {
        1: "The same id gives the same number each time, so a user stays in their group.",
        2: "The hash still splits the ids in half. What goes wrong is between the two tests.",
      },
      hint: "What text goes into the hash in each test?",
      then: ["Both tests compute the same number for a user, so you can’t tell which change did what. With the test name in the text, each test gets its own split."],
    },
    {
      id: "range", kind: "show", title: "Is the gap real?",
      keep: "Go 2 standard errors down and up from the gap. All above 0 is better, all below 0 worse, else you can’t tell.",
      beats: [
        { say: "The test has its users, and the variant is ahead.\nIs that more than luck? The standard error says how far a share moves by luck.", pic: "Two bars for the two groups, the variant a little higher, with a question mark on the gap.", panel: scene("abRange", 0) },
        { say: `To find how far luck goes, take ${FEW.each} users in each group, ${SOLVED}% solved in both.\nFor one group: ${BY_HAND.p} × ${(1 - BY_HAND.p).toFixed(1)} ÷ ${FEW.each} = ${BY_HAND.one.toFixed(4)}.`, pic: `For one group: ${BY_HAND.p} × ${(1 - BY_HAND.p).toFixed(1)} ÷ ${FEW.each} = ${BY_HAND.one.toFixed(4)}.`, panel: scene("abRange", 1) },
        { say: `The other group gives the same, and together they give ${BY_HAND.both.toFixed(4)}.\nIts square root is about ${root.toFixed(3)}, or ${(100 * root).toFixed(1)} points.`, pic: `${BY_HAND.one.toFixed(4)} + ${BY_HAND.one.toFixed(4)} = ${BY_HAND.both.toFixed(4)}, and its square root, ${root.toFixed(3)}.`, panel: scene("abRange", 2) },
        { say: `This is the standard error of the gap. Go 2 of them down and up from the gap.\nHere that is about ${FEW.range.toFixed(0)} points each way.`, pic: `A line with the gap in the middle, and ${FEW.range.toFixed(0)} points marked down and up from it.`, panel: scene("abRange", 3) },
        { say: "As a formula: √(old × (1 − old) ÷ users + new × (1 − new) ÷ users).\nThe range is the gap ± 2 times this.", pic: "The formula, with the old share and the new share, and under it the gap ± 2 times its value.", panel: scene("abRange", 4) },
        { say: "This range is a [[confidence-interval|confidence interval]]. All of it above 0: the variant is better.\nAll of it below 0: it is worse.", pic: "Three ranges on a line with 0: one above it, “better”, one below it, “worse”, and one across it.", panel: scene("abRange", 5) },
        { say: "A range across 0 means can’t tell, not that the two are equal.\nThe formula needs about 10 solved and 10 unsolved users in each group.", pic: "The range across 0, with the label “can’t tell”. Under it, a group with at least 10 ticks and 10 crosses.", panel: scene("abRange", 6) },
      ],
    },
    {
      id: "askrange", kind: "number",
      ask: "Each group has 200 users, and both are near 50% solved. How many points does the range reach on each side of the gap?",
      value: 10, tolerance: 0, unit: "points",
      hint: "For each group, 0.5 × 0.5 ÷ 200. Add both, take the square root, and double it.",
      then: ["0.00125 + 0.00125 = 0.0025, and its square root is 0.05. Twice 5 points is 10 points. So a gap of 6 points here can’t be told from luck."],
    },
    {
      id: "size", kind: "show", title: "How many users?",
      keep: "Each group needs about 16 × p × (1 − p) ÷ gap². So half the gain takes four times as many users.",
      beats: [
        { say: `For the size, you need the share now, and the smallest gain that you care about.\nSay ${SOLVED}% are solved, and you care about ${SIZE.gain} points.`, pic: `Two notes before the start: the share now, ${SOLVED}%, and the smallest gain, ${SIZE.gain} points.`, panel: scene("abSize", 0) },
        { say: `Multiply 16 × ${BY_HAND.p} × ${(1 - BY_HAND.p).toFixed(1)} = ${BY_HAND.top.toFixed(2)}.\nThen multiply the gain by itself: ${BY_HAND.gain} × ${BY_HAND.gain} = ${BY_HAND.bottom.toFixed(4)}.`, pic: `16 × ${BY_HAND.p} × ${(1 - BY_HAND.p).toFixed(1)} = ${BY_HAND.top.toFixed(2)}, and ${BY_HAND.gain} × ${BY_HAND.gain} = ${BY_HAND.bottom.toFixed(4)}.`, panel: scene("abSize", 1) },
        { say: `Divide: ${BY_HAND.top.toFixed(2)} ÷ ${BY_HAND.bottom.toFixed(4)} is about ${num(SIZE.each)}.\nThat many users are needed in each group.`, pic: `${BY_HAND.top.toFixed(2)} ÷ ${BY_HAND.bottom.toFixed(4)} = ${num(SIZE.each)} users in each group.`, panel: scene("abSize", 2) },
        { say: `With this size, a true gain of ${SIZE.gain} points shows as better in ${SIZE.found / 10} of 10 tests.\nSo even then, some tests miss it.`, pic: `Ten tests with a true gain of ${SIZE.gain} points: ${SIZE.found / 10} say “better”, and ${10 - SIZE.found / 10} say “can’t tell”.`, panel: scene("abSize", 3) },
        { say: "As a formula: 16 × p × (1 − p) ÷ gap², with p the share now.\nThe gain is in it twice, so half the gain needs four times the users.", pic: "The formula. Next to it, one block of users for the gain, and four blocks for half of it.", panel: scene("abSize", 4) },
        { say: `A user counts once, so the groups need users who are new to the test.\nAt ${num(BY_HAND.daily)} of them a day, both groups fill in ${days} days, so run ${weeks} whole weeks.`, pic: `A calendar. Both groups fill in ${days} days, and the test runs ${weeks} whole weeks.`, panel: scene("abSize", 5) },
        { say: "This [[sample-size|rule]] is rough.\nNear 0% or 100% with a large gain, it can be far off.", pic: "The formula with a warning mark near 0% and near 100%.", panel: scene("abSize", 6) },
      ],
    },
    {
      id: "asksize", kind: "number",
      ask: "Half of users are solved today, and you care about a gain of 2 points. About how many users does each group need?",
      value: 10000, tolerance: 500, unit: "users",
      hint: "16 × 0.5 × 0.5 is 4. Divide by the gain times itself.",
      then: ["16 × 0.5 × 0.5 = 4, and 0.02 × 0.02 = 0.0004. So 4 ÷ 0.0004 = 10,000 users in each group."],
    },
    {
      id: "few", kind: "show", title: "Only 300 users",
      keep: "With a few hundred users, luck is so wide that only a very large gain shows, so keep the test set.",
      beats: [
        { say: `Say only 300 users come in two weeks, so each group has ${FEW.each}.\nLuck then moves the gap by about ${FEW.range.toFixed(0)} points each way.`, pic: `Two groups of ${FEW.each} users, and the range of ${FEW.range.toFixed(0)} points down and up.`, panel: scene("abFew", 0) },
        { say: `A true gain of ${SIZE.gain} points shows in fewer than 1 test in 10.\nA true gain of ${FEW.big - SOLVED} points shows in about ${Math.round(FEW.seen / 10)} in 10.`, pic: `Two rows of 10 tests. A gain of ${SIZE.gain} points shows in fewer than 1, and a gain of ${FEW.big - SOLVED} points in about ${Math.round(FEW.seen / 10)}.`, panel: scene("abFew", 1) },
        { say: "If one still wins with so few users, its gain is likely much too large.\nSo for a small change, run no A/B test.", pic: "A winner from a test with few users, with a gain that is drawn far larger than the true one.", panel: scene("abFew", 2) },
        { say: "Keep the test set, and read replies.\nOr test only a big change, or ask a few users who agreed to try it.", pic: "A test set, a person who reads replies, and a few users who try the new version.", panel: scene("abFew", 3) },
        { say: "Few users can still show that something breaks.\nThey can’t show that nothing does.", pic: "A few users, and one of them finds a failure. A row with no failure has a question mark.", panel: scene("abFew", 4) },
      ],
    },
    {
      id: "askfew", kind: "choice",
      ask: "Your app has 400 new users a month. A teammate wants an A/B test of a new greeting line. What do you advise?",
      options: ["Skip it: this test can’t see so small a gain", "Run it for one week, and ship what is ahead", "Count chats and not users, to get more results"], ok: 0,
      miss: {
        1: "After a week, each group has about 50 users. The one that is ahead is then mostly luck.",
        2: "Chats of one user are not new users. Counting them finds winners that are not there.",
      },
      hint: "How large a gain can a few hundred users show?",
      then: ["A greeting line likely changes little, and 200 users in each group can’t see a small change. Read some replies with the line instead."],
    },
    {
      id: "peek", kind: "show", title: "A look each day",
      keep: "A winner is a range that lies all on one side of 0.",
      beats: [
        { say: `Say the plan is 4,100 users in each group: ${PEEK.a_day} new users a day in each, for ${PEEK.days} days.\nCan you look each day, and stop at a winner?`, pic: `A calendar of ${PEEK.days} days, with ${PEEK.a_day} new users a day in each group. A question mark stands on each day.`, panel: scene("abPeek", 0) },
        { say: `A “winner” means that the whole range is on one side of 0.\nIn a simulation, two equal versions solve ${SOLVED} of 100 users, and someone looks after each day.`, pic: `Two equal versions, ${SOLVED} of 100 solved, and a range that lies all above 0, with the label “winner”.`, panel: scene("abPeek", 1) },
      ],
    },
    {
      id: "guess", kind: "choice", guess: true,
      ask: `Two versions are the same, and you look every day for ${PEEK.days} days. In how many of 100 such tests does some day show a winner?`,
      options: [`About ${PEEK.daily}`, "About 5", "About 10"], ok: 0, miss: {},
      hint: "Each day is one more chance for luck.",
      then: [`${PEEK.daily} of 100. With one look on day ${PEEK.days}, about ${PEEK.once} of 100. Each of these winners is false, as the two versions are equal.`],
    },
    {
      id: "daily", kind: "show", title: "Why a daily look misleads",
      keep: "Each look is one more chance for luck to make a winner, so decide once, at the planned end.",
      beats: [
        { say: "The gap moves by luck each day, and each look is one more chance to find a winner.\nStopping at the first one is called [[peeking|peeking]].", pic: "A line of the gap that moves up and down over 20 days, with a band of luck that gets narrower.", panel: scene("abDaily", 0) },
        { say: `In one of these tests, the variant is ${day(3)[1]} points ahead on day 3, and the range says winner.\nLater days take it back: on day ${PEEK.days}, the result is “can’t tell”.`, pic: `The line of one test. It leaves the band of luck on day 3, with ${day(3)[1]} points, comes back after day ${RUN.until}, and ends at ${day(PEEK.days)[1]} points.`, panel: scene("abDaily", 1) },
        { say: `In the simulation, about ${Math.round(PEEK.gone / 10)} in 10 of the false winners were no winner any more on day ${PEEK.days}.`, pic: `Ten false winners. ${Math.round(PEEK.gone / 10)} of them are no winner on day ${PEEK.days}.`, panel: scene("abDaily", 2) },
        { say: `Peeking also makes a real gain look larger.\nWith a true gain of ${PEEK.gain.truth} points, the first winner showed ${PEEK.gain.early} points on average.`, pic: `Two bars: the true gain, ${PEEK.gain.truth}, and the gain of the first winner, ${PEEK.gain.early}.`, panel: scene("abDaily", 3) },
        { say: "So choose the size first, and decide once.\nTeams that must decide early use a [[sequential-test|sequential test]], with a stricter limit for each look.", pic: "A calendar with one decision at the end. Next to it, a second test with a stricter, wider limit on each day.", panel: scene("abDaily", 4) },
      ],
    },
    {
      id: "askpeek", kind: "choice",
      ask: "On day 4 of 20, the variant is ahead on the main number. Its replies also break the limit of the guard for empty promises. What do you do?",
      options: ["Stop the test: harm is a reason to stop early", "Wait for day 20, as no early look counts", "Ship it now, since the main number is ahead"], ok: 0,
      miss: {
        1: "The plan holds for the main number. A guard past its limit is harm to users, and you stop it at once.",
        2: "An early lead on the main number is mostly luck. And a broken guard stops a change, not ships it.",
      },
      hint: "Which of the two early signals calls for action?",
      then: ["Watch the guards each day, as harm is a reason to stop. Read the main number for a decision once, at the planned end."],
    },
    {
      id: "build", kind: "build", title: "Build the test",
      keep: "You wrote the split by hash, one result for each user, the verdict and the daily look.",
      task: ["`group_of(test, user)` puts a user into “new” or “old”. `by_users(chats)` counts one result for each user.", "`verdict(...)` says which version is better, or “can’t tell”. `finds_winner(look_daily, new_rate)` runs one simulated test."],
      given: GIVEN,
      data: ["one_test"],
      parts: [
        {
          title: "Put a user in a group",
          say: "`group_of` hashes a text, takes what is left after dividing by 100, and picks a group. Two tests that run together must not share their groups. Which text do you hash?",
          code: 'def group_of(test, user):\n    name = ___\n    number = int(hashlib.sha256(name.encode()).hexdigest(), 16)\n    if number % 100 < 50:\n        return "new"\n    return "old"\n\ndef share_new(test):\n    groups = [group_of(test, "user" + str(i)) for i in range(2000)]\n    return groups.count("new") / 2000\n\ndef share_same(first, second):\n    users = ["user" + str(i) for i in range(2000)]\n    same = [u for u in users if group_of(first, u) == group_of(second, u)]\n    return len(same) / 2000\n',
          fill: ["test + user"],
          python: [
            { code: "hashlib.sha256(name.encode()).hexdigest()", means: "The hash of the text, written with digits and the letters a to f." },
            { code: "int(…, 16)", means: "Reads these digits and letters as one large number." },
            { code: "number % 100", means: "What is left after dividing by 100, so 0 to 99." },
          ],
          tests: [
            { why: "The same user gets the same group each time", call: "group_of('reply-prompt', 'ana') == group_of('reply-prompt', 'ana')", want: "True" },
            { why: "About half of the users get the new version", call: "share_new('reply-prompt')", want: "0.5", near: 0.05 },
            { why: "Two tests share only about half of their groups", call: "share_same('reply-prompt', 'new-button')", want: "0.5", near: 0.05 },
          ],
          hint: "The hash of the same text is the same. Two tests need two different texts.",
        },
        {
          title: "One result for each user",
          say: "`chats` holds a user and whether that chat needed a person. `solved` keeps one result for each user, and each one starts as solved. When does a user stay solved?",
          code: "def by_users(chats):\n    solved = {}\n    for user, needed_person in chats:\n        before = solved.get(user, True)\n        solved[user] = ___\n    return sum(solved.values()) / len(solved)\n",
          fill: ["before and not needed_person"],
          python: [
            { code: "solved.get(user, True)", means: "The value saved for this user, or True for a new user." },
            { code: "sum(solved.values()) / len(solved)", means: "Each True counts as 1, so this is the share of solved users." },
          ],
          tests: [
            { why: `${ANA.name} solved, ${BEN.name} and ${CARA.name} not: 1 of 3`, call: "by_users(CHATS)", want: "1 / 3", near: 0.001 },
            { why: "One chat with a person is enough to lose the user", call: "by_users([('ana', True), ('ana', False)])", want: "0" },
            { why: "Also when that chat comes last", call: "by_users([('ana', False), ('ana', True)])", want: "0" },
            { why: "No person needed at all", call: "by_users([('ana', False), ('ana', False), ('ben', False)])", want: "1" },
          ],
          hint: "A user counts as solved when none of their chats needed a person.",
        },
        {
          title: "Winner, or can’t tell",
          say: "`gap_range` gives the gap with 2 standard errors down and up. `verdict` turns this range into an answer. When is the new version better?",
          code: 'def gap_range(old_solved, old_users, new_solved, new_users):\n    old = old_solved / old_users\n    new = new_solved / new_users\n    gap = new - old\n    error = math.sqrt(old * (1 - old) / old_users + new * (1 - new) / new_users)\n    return gap - 2 * error, gap + 2 * error\n\ndef verdict(old_solved, old_users, new_solved, new_users):\n    low, high = gap_range(old_solved, old_users, new_solved, new_users)\n    if ___:\n        return "new is better"\n    if high < 0:\n        return "old is better"\n    return "can’t tell"\n',
          fill: ["low > 0"],
          tests: [
            { why: "A gain of 3 points with 4,100 users each", call: "verdict(2460, 4100, 2583, 4100)", want: "'new is better'" },
            { why: `A gain of 3 points with ${FEW.each} users each`, call: "verdict(90, 150, 95, 150)", want: "'can’t tell'" },
            { why: "The new version is far behind", call: "verdict(2460, 4100, 2300, 4100)", want: "'old is better'" },
            { why: "No gap at all", call: "verdict(2460, 4100, 2460, 4100)", want: "'can’t tell'" },
          ],
          hint: "The whole range must lie above 0.",
        },
        {
          title: "Look each day, or once",
          say: `The code plays ${PEEK.days} days, with ${PEEK.a_day} new users in each group each day, and adds them up. \`may_stop\` says whether it may stop on this day. When may it?`,
          code: `def finds_winner(look_daily, new_rate):\n    old = new = users = 0\n    for day in range(1, ${PEEK.days + 1}):\n        users += ${PEEK.a_day}\n        old += random.binomialvariate(${PEEK.a_day}, ${BY_HAND.p})\n        new += random.binomialvariate(${PEEK.a_day}, new_rate)\n        may_stop = ___\n        if may_stop and verdict(old, users, new, users) != "can’t tell":\n            return True\n    return False\n\ndef share_with_winner(look_daily, new_rate=${BY_HAND.p}):\n    random.seed(1)\n    wins = [finds_winner(look_daily, new_rate) for test in range(2000)]\n    return sum(wins) / len(wins)\n`,
          fill: [`look_daily or day == ${PEEK.days}`],
          python: [
            { code: `random.binomialvariate(${PEEK.a_day}, ${BY_HAND.p})`, means: `Of ${PEEK.a_day} users, how many are solved, when each is solved with probability ${BY_HAND.p}.` },
            { code: "random.seed(1)", means: "Fixes the chance, so each run gives the same result." },
          ],
          tests: [
            { why: "Equal versions, one look at the end", call: "share_with_winner(False)", want: "0.047", near: 0.02 },
            { why: "Equal versions, a look each day", call: "share_with_winner(True)", want: "0.23", near: 0.04 },
            { why: "A real gain of 3 points is found with one look", call: "share_with_winner(False, 0.63)", want: "0.8", near: 0.04 },
          ],
          hint: "With one look, only the last day counts. With daily looks, each day counts.",
        },
      ],
      play: PLAY,
      tries: {
        say: "See what the number of users does to the answer, or where a few users land in two tests.",
        lines: [
          { name: "sizes", code: SIZES },
          { name: "groups", code: GROUPS },
        ],
      },
      starter: 'def group_of(test, user):\n    return "old"\n\ndef share_new(test):\n    return 0\n\ndef share_same(first, second):\n    return 0\n\ndef by_users(chats):\n    return 0\n\ndef gap_range(old_solved, old_users, new_solved, new_users):\n    return 0, 0\n\ndef verdict(old_solved, old_users, new_solved, new_users):\n    return "can’t tell"\n\ndef finds_winner(look_daily, new_rate):\n    return False\n\ndef share_with_winner(look_daily, new_rate=0.6):\n    return 0\n',
      tests: [
        { why: "Two tests share only about half of their groups", call: "share_same('reply-prompt', 'new-button')", want: "0.5", near: 0.05 },
        { why: "About half of the users get the new version", call: "share_new('reply-prompt')", want: "0.5", near: 0.05 },
        { why: "One result for each user: 1 of 3", call: "by_users(CHATS)", want: "1 / 3", near: 0.001 },
        { why: "One chat with a person loses the user", call: "by_users([('ana', False), ('ana', True)])", want: "0" },
        { why: "A gain of 3 points with 4,100 users each", call: "verdict(2460, 4100, 2583, 4100)", want: "'new is better'" },
        { why: `A gain of 3 points with ${FEW.each} users each`, call: "verdict(90, 150, 95, 150)", want: "'can’t tell'" },
        { why: "Equal versions, one look at the end", call: "share_with_winner(False)", want: "0.047", near: 0.02 },
        { why: "Equal versions, a look each day", call: "share_with_winner(True)", want: "0.23", near: 0.04 },
      ],
      hints: [
        "Hash the test name together with the user. A user stays solved only while no chat needed a person.",
        `The variant is better when the low end of the range is above 0. You may stop on any day, or only on day ${PEEK.days}.`,
        `\`test + user\`, \`before and not needed_person\`, \`low > 0\` and \`look_daily or day == ${PEEK.days}\`.`,
      ],
      solution: `def group_of(test, user):\n    name = test + user\n    number = int(hashlib.sha256(name.encode()).hexdigest(), 16)\n    if number % 100 < 50:\n        return "new"\n    return "old"\n\ndef share_new(test):\n    groups = [group_of(test, "user" + str(i)) for i in range(2000)]\n    return groups.count("new") / 2000\n\ndef share_same(first, second):\n    users = ["user" + str(i) for i in range(2000)]\n    same = [u for u in users if group_of(first, u) == group_of(second, u)]\n    return len(same) / 2000\n\ndef by_users(chats):\n    solved = {}\n    for user, needed_person in chats:\n        before = solved.get(user, True)\n        solved[user] = before and not needed_person\n    return sum(solved.values()) / len(solved)\n\ndef gap_range(old_solved, old_users, new_solved, new_users):\n    old = old_solved / old_users\n    new = new_solved / new_users\n    gap = new - old\n    error = math.sqrt(old * (1 - old) / old_users + new * (1 - new) / new_users)\n    return gap - 2 * error, gap + 2 * error\n\ndef verdict(old_solved, old_users, new_solved, new_users):\n    low, high = gap_range(old_solved, old_users, new_solved, new_users)\n    if low > 0:\n        return "new is better"\n    if high < 0:\n        return "old is better"\n    return "can’t tell"\n\ndef finds_winner(look_daily, new_rate):\n    old = new = users = 0\n    for day in range(1, ${PEEK.days + 1}):\n        users += ${PEEK.a_day}\n        old += random.binomialvariate(${PEEK.a_day}, ${BY_HAND.p})\n        new += random.binomialvariate(${PEEK.a_day}, new_rate)\n        may_stop = look_daily or day == ${PEEK.days}\n        if may_stop and verdict(old, users, new, users) != "can’t tell":\n            return True\n    return False\n\ndef share_with_winner(look_daily, new_rate=${BY_HAND.p}):\n    random.seed(1)\n    wins = [finds_winner(look_daily, new_rate) for test in range(2000)]\n    return sum(wins) / len(wins)\n`,
      then: [
        `In that one test, days 3 to ${RUN.until} call a winner, although both versions are the same.`,
        "Your runs use 2,000 tests, so they differ a little from the numbers above. A daily look still finds far more false winners. A plan made before the start keeps them rare.",
      ],
    },
    {
      id: "circle", kind: "show", title: "The whole chapter", wide: true,
      keep: "Read, grade, judge, gate, watch and compare, and then read again.",
      beats: [
        { say: "Six steps keep a feature good, and they form a circle.\nFirst, [[error-analysis|error analysis]]: read replies, note what fails, and make test cases.", pic: "A circle of six empty places. The first one is marked “error analysis”.", panel: scene("abCircle", 0) },
        { say: "Second, graders: give each failure the cheapest grader that sees it.\nThird, an [[llm-judge|LLM judge]], checked against your own grades.", pic: "The circle with the second place, “graders”, and the third, “LLM judge”.", panel: scene("abCircle", 1) },
        { say: "Fourth, a release gate runs your cases on each change.\nIt says ship, stop or can’t tell before users see the change.", pic: "The circle with the fourth place, “release gate”.", panel: scene("abCircle", 2) },
        { say: "Fifth, monitoring: grade a random sample of live replies each day.\nLook closer when the share of passes drops.", pic: "The circle with the fifth place, “monitoring”.", panel: scene("abCircle", 3) },
        { say: "Sixth, an A/B test: does the new version help real users?\nWhat real users show you goes back into error analysis.", pic: "The circle with the sixth place, “A/B test”, and an arrow from it back to “error analysis”.", panel: scene("abCircle", 4) },
      ],
    },
  ],
  links: [
    { title: "How Not To Run an A/B Test", from: "Evan Miller", url: "https://www.evanmiller.org/how-not-to-run-an-ab-test.html", type: "Article", level: "Easy", length: "5 min", why: "Why stopping at a good day misleads, with one hard formula at the end.", part: "The whole page.", ask: "Why can a “significant” result on day 3 not be trusted?" },
    { title: "Expanding on what we missed with sycophancy", from: "OpenAI", url: "https://openai.com/index/expanding-on-sycophancy/", type: "Article", level: "Easy", length: "10 min", why: "A real update that passed tests and an A/B test, and was taken back.", part: "“How we currently review models before deployment” and “Why did we not catch this in our review process?”.", ask: "Which signals said yes, and which said no?" },
    { title: "Trustworthy Online Controlled Experiments: Five Puzzling Outcomes Explained", from: "Ron Kohavi and others", url: "https://exp-platform.com/Documents/puzzlingOutcomesInControlledExperiments.pdf", type: "Paper", level: "Medium", length: "10 min", why: "The Bing case, and what a number can hide.", part: "Section 3.1 only.", ask: "Why can more searches mean a worse search engine?" },
    { title: "Controlled experiments on the web: survey and practical guide", from: "Ron Kohavi and others", url: "https://exp-platform.com/Documents/controlledExperimentDMKD.pdf", type: "Paper", level: "Medium", length: "25 min", why: "Size, hashing and weekday effects, in full.", part: "Sections 3.2, 5.1 and 6.2.5.", ask: "Why must a test run whole weeks?" },
  ],
  sources: [
    { title: "Controlled experiments on the web: survey and practical guide", from: "Ron Kohavi and others", url: "https://exp-platform.com/Documents/controlledExperimentDMKD.pdf", year: 2009, backs: "Chance alone decides the group, a user keeps one version, an A/A test, the size formula, and runs of whole weeks." },
    { title: "Trustworthy Online Controlled Experiments: Five Puzzling Outcomes Explained", from: "Ron Kohavi and others", url: "https://exp-platform.com/Documents/puzzlingOutcomesInControlledExperiments.pdf", year: 2012, backs: "A bug at Bing raised searches and money per user while the results got worse." },
    { title: "A/B Testing Intuition Busters", from: "Ron Kohavi, Alex Deng and Lukas Vermeer", url: "https://exp-platform.com/abtestingintuitionbusters/", year: 2022, backs: "The rule of 16, the thousands of users that a test needs, and that a winner from a small test overstates the gain." },
    { title: "How Not To Run an A/B Test", from: "Evan Miller", url: "https://www.evanmiller.org/how-not-to-run-an-ab-test.html", year: 2010, backs: "Looking again and again and stopping at a winner finds winners that are not there." },
    { title: "Expanding on what we missed with sycophancy", from: "OpenAI", url: "https://openai.com/index/expanding-on-sycophancy/", year: 2025, backs: "Offline tests and a small A/B test looked fine for an update that was then rolled back." },
    { title: "Build your own SDK", from: "GrowthBook docs", url: "https://docs.growthbook.io/lib/build-your-own", year: 2026, backs: "A tool hashes the user id to a number to choose the version." },
  ],
};
