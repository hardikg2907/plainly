import { BY_HAND, CHATS, COUNTED, DAY4, FEW, GUARD, HASH, LOST, LUCK, LUCK_PLAN, MONTHS, PEEK, PEOPLE, PLAN, REAL, RUN, SALE, SIZE, SOLVED, THUMBS } from "../../lesson/scenes/abtest.data";
import type { Lesson } from "../types";
import { scene } from "./scene";

const num = (n: number) => n.toLocaleString("en-US");
const [ANA, BEN, CARA] = PEOPLE as [(typeof PEOPLE)[number], (typeof PEOPLE)[number], (typeof PEOPLE)[number]];
const [H1, H2] = HASH.users as [(typeof HASH.users)[number], (typeof HASH.users)[number]];
/** A row of the one test: the day, the gap and the limit of luck, in points. */
const day = (n: number) => RUN.rows[n - 1] as [number, number, number];

const GIVEN = `import hashlib, math, random

# (user, did this chat need a person?) Only chats of the first 24 hours.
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

const SIZES = `for users in [${FEW.each}, 1000, ${PLAN}, 16500]:
    low, high = gap_range(users * ${SOLVED} // 100, users, users * ${SOLVED + SIZE.gain} // 100, users)
    said = verdict(users * ${SOLVED} // 100, users, users * ${SOLVED + SIZE.gain} // 100, users)
    print(users, "users each: gap from", round(low * 100, 1), "to", round(high * 100, 1), "points:", said)`;

const GROUPS = `for user in ["${H1.user}", "${H2.user}", "ben", "dev"]:
    print(user, group_of("${HASH.test}", user), group_of("new-button", user))`;

export const lesson: Lesson = {
  id: "abtest", chapter: "evals", title: "A/B tests", line: "Find out if a new version really helps your users", minutes: 32, question: "abtest",
  see: "How to run an old and a new version side by side with real users, and when to believe the result.",
  builds: "A split by hash, one result for each user, a verdict and the trap of daily looks, in Python.",
  steps: [
    {
      id: "weeks", kind: "show", title: "Before and after",
      keep: "Before and after compare two different weeks, so run both versions at once, and let chance pick who gets which.",
      beats: [
        { say: "Your new prompt wins on the [[test-set|test set]], so on Monday all users get it.\nThat week, fewer of them ask for a person.", pic: "A new prompt goes to all users on Monday. In that week, the line of users who ask for a person drops.", panel: scene("abWeeks", 0) },
        { say: "Did your prompt do that? Say the week before had a sale, and many users asked about a parcel.\nParcel questions are hard, so **that week was hard**.", pic: "Two weeks side by side. In the sale week, many of the questions are about a parcel. In the week after, few are.", panel: scene("abWeeks", 1) },
        { say: `Say the old prompt solved ${SALE.sale.old} of 100 users without a person in the sale week.\nThis week, the new one solved ${SALE.after.new} of 100.`, pic: `Two bars: the old prompt in the sale week, ${SALE.sale.old}%, and the new prompt in this week, ${SALE.after.new}%.`, panel: scene("abWeeks", 2) },
        { say: `That looks like ${SALE.after.new - SALE.sale.old} points better. But say we knew that in this week, the old prompt would have solved ${SALE.after.old}.\nThen the new one is **${SALE.after.old - SALE.after.new} points worse**.`, pic: `A third bar, the old prompt in this week: ${SALE.after.old}%, next to the new one, ${SALE.after.new}%. The first pair says “${SALE.after.new - SALE.sale.old} better”, the second “${SALE.after.old - SALE.after.new} worse”.`, panel: scene("abWeeks", 3) },
        { say: "So compare both versions in the same weeks, on the same kinds of user.\nThis is an **[[ab-test|A/B test]]**.", pic: "In one week, the users split into two groups. One group gets the old prompt, and the other the new one.", panel: scene("abWeeks", 4) },
        { say: "The old version is the **[[control|control]]**, and the new one is the variant.\nChance decides which one a user gets, and not you.", pic: "The two groups have the labels “control” and “variant”. A coin puts each user into one of them.", panel: scene("abWeeks", 5) },
        { say: "This is **[[random-assignment|random assignment]]**. Both groups then meet the same sale and the same kinds of user, apart from luck.\nOnly the version differs.", pic: "Two groups with the same mix of users and the same week. Only the prompt is different.", panel: scene("abWeeks", 6) },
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
        { say: `Chance could also pick a version for each chat. Then ${ANA.name} gets the old prompt in the morning, and the new one at night.\nIf ${ANA.name} then asks for a person, which prompt is at fault?`, pic: `${ANA.name} has two chats on one day. The first gets the old prompt, and the second the new one.`, panel: scene("abSplit", 0) },
        { say: `So **she keeps one version** for the whole test.\nNow count. Say ${ANA.name} had ${ANA.chats} chats, and none needed a person.`, pic: `All ${ANA.chats} chats of ${ANA.name} are in one group, each with a tick.`, panel: scene("abSplit", 1) },
        { say: `${BEN.name} and ${CARA.name} had ${BEN.chats} chat each, and both needed one.\nBy chats, ${COUNTED.solved} of ${COUNTED.chats} are solved: ${COUNTED.share}%. By users, only ${COUNTED.userSolved} of ${COUNTED.users} is.`, pic: `${BEN.name} and ${CARA.name} with a cross each. Two counts: by chats ${COUNTED.solved} of ${COUNTED.chats}, and by users ${COUNTED.userSolved} of ${COUNTED.users}.`, panel: scene("abSplit", 2) },
        { say: `Chats of one user go well or badly together, as they come from one person.\nCount ${ANA.name}’s ${ANA.chats} chats as ${ANA.chats} users, and **her luck counts ${ANA.chats} times**.`, pic: `The ${ANA.chats} chats of ${ANA.name}, drawn as ${ANA.chats} people who all have the same mark.`, panel: scene("abSplit", 3) },
        { say: "So count **one result for each user**.\nA user is solved when none of their chats in the first 24 hours needed a person.", pic: `Three users with one mark each: ${ANA.name} with a tick, ${BEN.name} and ${CARA.name} with a cross.`, panel: scene("abSplit", 4) },
      ],
    },
    {
      id: "askunit", kind: "choice",
      ask: "A food app gives each user one version. It reports: “The new help bot had a complaint in 4% of 5,000 orders, the old one in 6%.” What do you ask for first?",
      options: ["The same share counted for each user", "More orders from these users, so that the gap gets firm", "A new split, where chance picks each order"], ok: 0,
      miss: {
        1: "More orders are not more users.",
        2: "Then one user meets both bots, and nobody can say which one led to the complaint.",
      },
      hint: "What did chance pick here, users or orders?",
      then: [`Count users, as chance picked them. In our test of equal versions with a few busy users, chats showed a false gap in ${CHATS.alike.chats} of 100 runs, users in ${CHATS.alike.users}. A tool that counts chats as users shows too narrow a range.`],
    },
    {
      id: "number", kind: "show", title: "One number, and its guards",
      keep: "Pick one main number before the start, and add guards that must not get worse, each with a limit.",
      beats: [
        { say: "Which number do you compare? Pick one before the test starts, the **[[primary-metric|primary metric]]**.\nWith many numbers to choose from, one often looks better by luck.", pic: "Many numbers in a list, such as time, clicks and thumbs. One of them is circled before the test starts, and a die marks one that looks better by luck.", panel: scene("abNumber", 0) },
        { say: "Say Deskly takes the share of solved users.\nTeams call this the **[[deflection-rate|deflection rate]]**, or containment rate.", pic: "A row of users, each marked “solved” or “needed a person”, and under it the share of solved users.", panel: scene("abNumber", 1) },
        { say: "But a user who gives up also asks for no person, so **they count as solved**.\nThe number even rises when the bot makes a person hard to reach.", pic: "A user closes the chat without an answer, and gets the mark “solved”.", panel: scene("abNumber", 2) },
        { say: "So add numbers that must not get worse: **[[guard-metric|guard metrics]]**.\nSay Deskly counts who comes back with the same problem within 7 days.", pic: "The main number in front, and behind it a guard: users who come back within 7 days.", panel: scene("abNumber", 3) },
        { say: "A second guard grades a sample of replies for empty promises.\nA person, or a judge that passed its test, grades **without seeing which version wrote them**.", pic: "Replies from both versions in one pile, with no version on them. A grader marks the ones with an empty promise.", panel: scene("abNumber", 4) },
        { say: "A new model can also be slower or cost more, so guard those too.\nWrite each limit before the start: say the share who come back may rise by at most 2 points.", pic: "A list of guards, each with its limit: come back, empty promises, waiting time, cost of a chat.", panel: scene("abNumber", 5) },
      ],
    },
    {
      id: "asknumber", kind: "choice",
      ask: `With a new bot, thumbs up rise from ${THUMBS.up[0]}% to ${THUMBS.up[1]}% of the users who click a thumb. But only ${THUMBS.click[1]}% click now, down from ${THUMBS.click[0]}%. What do you say?`,
      options: ["Unhappy users may have stopped clicking", `The bot is better, as ${THUMBS.up[1] / 10} of 10 clicks are now up`, "Run the test longer, to collect more clicks"], ok: 0,
      miss: {
        1: "Only users who click are in this number, and they changed.",
        2: "More clicks make the share exact, not fair.",
      },
      hint: "Who is not in this number?",
      then: [
        `Over all users, both fell: up from ${THUMBS.all[0]} to ${THUMBS.all[1]} in 100, down from ${THUMBS.down[0]} to ${THUMBS.down[1]}. A number can also rise when a product gets worse: at Bing, poor results raised searches per user by over 10%.`,
      ],
    },
    {
      id: "luck", kind: "show", title: "How many users, and when to stop",
      keep: "Luck alone makes a gap between equal versions, so choose the size before the start and run to it.",
      beats: [
        { say: "Chance puts users into the groups, so the two groups are never quite alike.\nSo **even two equal versions show a gap**.", pic: "Two groups with the same prompt, and two bars of nearly the same height with a small gap between them.", panel: scene("abLuck", 0) },
        { say: `Give both groups the same version, and this is an **[[aa-test|A/A test]]**. It also shows if the split works.\nWe simulated many, with ${SOLVED} of 100 users solved.`, pic: "Many A/A tests, each with two bars and a small gap, some up and some down.", panel: scene("abLuck", 1) },
        { say: `With 100 users in each group, 95 of 100 gaps were ${LUCK["100"]} points or less.\nWith ${num(PLAN)} in each group, about ${LUCK_PLAN} points or less. You calculate such a size later.`, pic: `Two lines of gaps on one scale. With 100 users each, they reach ${LUCK["100"]} points each way. With ${num(PLAN)} users each, about ${LUCK_PLAN} points.`, panel: scene("abLuck", 2) },
        { say: "So choose the number of users before you start: the **[[sample-size|sample size]]**.\nThe smaller the gain that you want to see, the more users you need.", pic: "Before the start, a small gain needs a long row of users, and a large gain a short one.", panel: scene("abLuck", 3) },
        { say: "Give each group half of the users, as that needs the fewest users in all.\nBefore that, a few users may try it, to find bugs. Count from the half and half start.", pic: "First a thin slice of users gets the new version. Then the users split into two equal halves, and the count starts.", panel: scene("abLuck", 4) },
        { say: "Run whole weeks until both groups are that large, so that each weekday counts equally.\n**Read the result once**: each look is one more chance for luck.", pic: "A calendar of whole weeks. The groups fill day by day, and one mark says “read here” at the end.", panel: scene("abLuck", 5) },
        { say: "**Stop early only for harm**, such as a bug that hurts users.\nA good first day is no reason to stop.", pic: "A calendar with a stop sign for a bug, and a good first day with no stop sign.", panel: scene("abLuck", 6) },
      ],
    },
    {
      id: "askluck", kind: "choice",
      ask: `A colleague tests a new greeting with ${FEW.each} users in each group. The new one is 9 points ahead. They say: “That is far above the ${LUCK_PLAN} points of luck.” What is wrong?`,
      options: [`Luck is far wider with ${FEW.each} users than with ${num(PLAN)}`, `Nothing, as 9 points is far above ${LUCK_PLAN} points`, "An A/A test must run on the same users first"], ok: 0,
      miss: {
        1: `The ${LUCK_PLAN} points hold for ${num(PLAN)} users in each group. With ${FEW.each}, two equal versions can easily differ by 9 points.`,
        2: "An A/A test can check the split, but not on these users. What matters is how many users each group has.",
      },
      hint: `For how many users did luck give about ${LUCK_PLAN} points?`,
      then: [`With 100 users each, gaps up to ${LUCK["100"]} points were normal. With ${FEW.each} each, 9 points is still inside what luck gives.`],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Let chance split the users, check the split, count one number and its guards, and read once.",
      beats: [
        { say: "Before the start, you write down the main number, the guards with their limits, and the size.\nThen chance puts each user who writes into one group, and keeps them there.", pic: "A note with the main number, the guards with limits and the size. A user writes and goes into one of two groups.", panel: scene("abWhole", 0) },
        { say: "After 24 hours, **a user counts once**. At the end, the last users still need their 24 hours.\nThe guard of 7 days needs one week more.", pic: "Three steps down: the last users join, then one day passes for the main number, and one week for the guard.", panel: scene("abWhole", 1) },
        { say: `Then **first count the users** in each group. Say ${num(LOST.a)} in one, and ${num(LOST.b)} in the other.\nWith half and half, luck moves them apart by about √${num(LOST.all)}, or ${LOST.root}, as with the spread in the release gate.`, pic: `Two groups with ${num(LOST.a)} and ${num(LOST.b)} users. Under them, √${num(LOST.all)} = ${LOST.root}.`, panel: scene("abWhole", 2) },
        { say: `They are ${LOST.apart} apart, over 3 × ${LOST.root}, the limit that we choose for luck.\nSomething loses users: **[[ratio-mismatch|sample ratio mismatch]]**. Then trust no result, and find the fault.`, pic: `${LOST.apart} is far longer than 3 × ${LOST.root}. A warning mark stands on the smaller group, and the results are crossed out.`, panel: scene("abWhole", 3) },
        { say: "If the counts are fine, read on. The main number says if fewer users need a person.\nThe guards say if they were really helped.", pic: "Two groups of equal size. The main number and the guards of both stand side by side.", panel: scene("abWhole", 4) },
        { say: "Luck moves a guard too.\nA guard holds when **its whole range**, from good luck to bad, stays under its limit: the [[non-inferiority-margin|non-inferiority margin]].", pic: "Two ranges of the guard “users who come back”, each against a limit of +2 points. One lies whole under the limit: it holds. The other reaches past it: it does not hold.", panel: scene("abWhole", 5) },
        { say: "Better, and the guards hold: ship. Worse, or a guard does not hold: don’t.\nCan’t tell: **keep the old version**, unless the new one is cheaper or simpler. Don’t run on until it wins.", pic: "Three ways out: ship, don’t ship, and can’t tell. Can’t tell leads back to the old version.", panel: scene("abWhole", 6) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can set up a fair test with real users, and say what to count.\nNext, you do the math by hand, see how a daily look misleads, and build it." },
    {
      id: "why", kind: "show", title: "Why not the test set alone?",
      keep: "The test set asks if a reply is good, and the A/B test asks if it helps users. Either can miss, so keep both.",
      beats: [
        { say: "A test set is cheap and needs no users: an offline eval.\nBut it only asks if a reply is good. It can’t ask **if people come back, or give up**.", pic: "A test set with a row of passed cases, and no users next to it. A user with a question mark stands apart.", panel: scene("abWhy", 0) },
        { say: "An A/B test is an [[online-evaluation|online eval]] too: it counts what real users do. Booking.com compared 23 pairs of its models that way.\nAt this one company, a bigger gain on stored data did not go with more business.", pic: "23 pairs of models at Booking.com. Under that: a bigger gain on stored data did not go with a bigger gain for the business.", panel: scene("abWhy", 1) },
        { say: "**The A/B test can miss too.** OpenAI’s test set and a small A/B test both looked fine for one update.\nThen OpenAI took the update back.", pic: "An update passes the test set and the small A/B test. Later, an arrow goes back to the version before.", panel: scene("abWhy", 2) },
        { say: "The model had become too ready to agree with its user: [[sycophancy|sycophancy]].\nThe A/B test had no good number for it.", pic: "A user says something wrong, and the reply agrees. The A/B test has no row for it.", panel: scene("abWhy", 3) },
        { say: "Say the A/B test says ship, but one [[must-pass-case|must-pass case]] fails.\nWhich one wins?", pic: "An A/B result that says “ship” next to a failed must-pass case with a cross, and a question mark between them.", panel: scene("abWhy", 4) },
        { say: "**The case wins.** A rare harm barely moves a number over all users, so the A/B test can let it pass.\nRead some replies of both versions too.", pic: "The failed case stops the change. A number over many users hardly moves for one bad reply.", panel: scene("abWhy", 5) },
        { say: "Tools such as GrowthBook and PostHog split users and compare the groups.\nYou still choose the numbers and the size.", pic: "A tool splits users into two groups and shows two shares. A person holds the numbers and the size.", panel: scene("abWhy", 6) },
      ],
    },
    {
      id: "hash", kind: "show", title: "Which group is this user?",
      keep: "Hash the test name with the user id, and keep the remainder after dividing by 100. Then a user always gets the same group.",
      beats: [
        { say: `How does the app know, at each chat, which group ${ANA.name} is in?\nIt could save a list, or work it out again each time.`, pic: `A chat of ${ANA.name} with a question mark for its group. Under it stand two ways side by side: a saved list, and working the group out each time.`, panel: scene("abHash", 0) },
        { say: "A [[hash|hash]] is a code that a program computes from a text. Read as a number, it looks random.\nThe same text **always gives the same number**.", pic: "A text goes into a box, “hash”, and a long number comes out. The same text goes in again, and the same number comes out.", panel: scene("abHash", 1) },
        { say: `Join the test name and an id that stays, such as the account: “${HASH.test}” and “${H1.user}”.\nHash this text, and keep what is left after dividing the number by 100.`, pic: `The texts “${HASH.test}” and “${H1.user}” join into one, go into the hash, and out comes a number. Of it, the remainder after dividing by 100 is kept.`, panel: scene("abHash", 2) },
        { say: `That remainder lies from 0 to 99: for ${H1.user} ${H1.number}, for ${H2.user} ${H2.number}. From ${HASH.split} up gets the new version.\nSo ${H2.user} gets the variant, and ${H1.user} the control.`, pic: `A line from 0 to 99 with a border at ${HASH.split}. ${H1.user} at ${H1.number} lies below it, in the control, and ${H2.user} at ${H2.number} above it, in the variant.`, panel: scene("abHash", 3) },
        { say: "Tomorrow the same text gives the same group, so **you need no list** to find it.\nStill log the version with each [[trace|trace]], as you count from it later.", pic: "The same text gives the same group a day later. Next to it, a saved record of one chat with a field for the version.", panel: scene("abHash", 4) },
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
        { say: `The variant is ahead. Is that more than luck?\nSay ${FEW.each} users in each group, with ${SOLVED}% solved in the old one and ${REAL.share}% in the new one.`, pic: `Two bars, ${SOLVED}% and ${REAL.share}%, with a question mark on the gap.`, panel: scene("abRange", 0) },
        { say: `New minus old is ${REAL.gap} points. For the old group, then the new one:\n${BY_HAND.p} × ${BY_HAND.q} ÷ ${FEW.each} = ${REAL.old}\n${REAL.p} × ${REAL.q} ÷ ${FEW.each} = ${REAL.new}`, pic: `Two lines of arithmetic, one for each group: ${REAL.old} and ${REAL.new}.`, panel: scene("abRange", 1) },
        { say: `Luck moves both groups, so add the two: ${REAL.both}.\nIts square root is about ${REAL.root}, or ${REAL.error} points.`, pic: `${REAL.old} + ${REAL.new} = ${REAL.both}, and its square root, ${REAL.root}.`, panel: scene("abRange", 2) },
        { say: `This is the [[standard-error|standard error]] of the gap: **how far luck moves it.**\nGo 2 of them down and up from ${REAL.gap} points: about ${REAL.low} to ${REAL.high}.`, pic: `A line with 0 and the gap of ${REAL.gap} points. A range reaches from ${REAL.low} to ${REAL.high} points.`, panel: scene("abRange", 3) },
        { say: "As a formula: √(old × (1 − old) ÷ users + new × (1 − new) ÷ users).\nThe range is the gap ± 2 times this.", pic: "The formula, with the old share and the new share, and under it the gap ± 2 times its value.", panel: scene("abRange", 4) },
        { say: "This range is a [[confidence-interval|confidence interval]]. All of it above 0: the variant is better, and the gap is [[significant|statistically significant]].\nAll below 0: it is worse.", pic: "Two ranges on a line with 0: one above it, “better”, and one below it, “worse”.", panel: scene("abRange", 5) },
        { say: "This one crosses 0: **can’t tell**, which is not the same as equal.\nThe formula needs about 10 solved and 10 unsolved users in each group.", pic: "The range across 0, with the label “can’t tell”. Under it, a group with about 10 ticks and 10 crosses.", panel: scene("abRange", 6) },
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
      keep: "Each group needs about 16 × p × (1 − p) ÷ gain². The gain is in it twice, so half of it takes four times the users.",
      beats: [
        { say: `For the size, you need the share now, and the smallest gain that you care about: the **[[mde|minimum detectable effect]]**.\nSay ${SOLVED}% are solved, and that gain is ${SIZE.gain} points.`, pic: `Two notes before the start: the share now, ${SOLVED}%, and the smallest gain, ${SIZE.gain} points.`, panel: scene("abSize", 0) },
        { say: `Multiply, and then multiply the gain by itself:\n16 × ${BY_HAND.p} × ${BY_HAND.q} = ${BY_HAND.top.toFixed(2)}\n${BY_HAND.gain} × ${BY_HAND.gain} = ${BY_HAND.bottom.toFixed(4)}`, pic: `16 × ${BY_HAND.p} × ${BY_HAND.q} = ${BY_HAND.top.toFixed(2)}, and ${BY_HAND.gain} × ${BY_HAND.gain} = ${BY_HAND.bottom.toFixed(4)}.`, panel: scene("abSize", 1) },
        { say: `Divide: ${BY_HAND.top.toFixed(2)} ÷ ${BY_HAND.bottom.toFixed(4)} is about ${num(SIZE.each)}.\nThat many users are needed in each group.`, pic: `${BY_HAND.top.toFixed(2)} ÷ ${BY_HAND.bottom.toFixed(4)} = ${num(SIZE.each)} users in each group.`, panel: scene("abSize", 2) },
        { say: `As a formula: 16 × p × (1 − p) ÷ gain².\nThe 16 stands for 2 standard errors against luck, and for finding the gain in ${SIZE.found / 10} of 10 tests: the [[power|statistical power]].`, pic: `The formula. Under the 16: 2 standard errors, and ten tests of which ${SIZE.found / 10} find the gain.`, panel: scene("abSize", 3) },
        { say: `A user counts once. With ${PEEK.a_day} new users a day in each group, ${num(SIZE.each)} users take ${PEEK.days} days.\nThat is ${PEEK.days / 7} whole weeks, and ${num(PLAN)} users.`, pic: `A calendar of ${PEEK.days / 7} weeks. Each group fills to ${num(PLAN)} users.`, panel: scene("abSize", 4) },
        { say: `Count **only users who reach the changed part**. Say 1 user in 10 does.\nA gain of ${SIZE.gain} points there is then ${SIZE.gain / 10} points over all users.`, pic: `Ten users, of which one reaches the changed part. A gain of ${SIZE.gain} points for that one shrinks to ${SIZE.gain / 10} over all ten.`, panel: scene("abSize", 5) },
        { say: "This rule is for a yes or no for each user.\nAn average, such as minutes per user, needs another formula.", pic: "A tick or a cross for each user, next to a list of minutes that has another, empty formula.", panel: scene("abSize", 6) },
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
      keep: "With a few hundred users, only a large gap gets past luck, so a test can’t judge a small change.",
      beats: [
        { say: `Say only 300 users come in ${PEEK.days / 7} weeks, so each group has ${FEW.each}.\nLuck then moves the gap by about ${FEW.range.toFixed(0)} points each way.`, pic: `Two groups of ${FEW.each} users, and the range of ${FEW.range.toFixed(0)} points down and up.`, panel: scene("abFew", 0) },
        { say: `A true gain of ${SIZE.gain} points shows in **fewer than 1 test in 10**.\nA true gain of ${FEW.big - SOLVED} points shows in about ${Math.round(FEW.seen / 10)} in 10.`, pic: `Two grids of 100 tests. A gain of ${SIZE.gain} points shows in ${Math.round(FEW.small)} of them, and a gain of ${FEW.big - SOLVED} points in ${FEW.seen}.`, panel: scene("abFew", 1) },
        { say: "With so few users, only a large gap gets past luck. So if a small change still wins, **it was lucky**.\nThe gain that you see is much larger than the true gain.", pic: "A winner from a test with few users, with a gain that is drawn far larger than the true one.", panel: scene("abFew", 2) },
        { say: "So for a small change, **run no A/B test**: keep the test set and read replies, or ask a few users who agreed to try it.\nThey can show that something breaks, but not that nothing does.", pic: "A test set, a person who reads replies, and a few users who try the new version.", panel: scene("abFew", 3) },
      ],
    },
    {
      id: "askfew", kind: "choice",
      ask: `Your app gets ${MONTHS.users} new users a month, and you have rewritten the whole answer flow. The test set likes it, and you can wait two months. A teammate says: “We have so few users, so just ship it.” What do you advise?`,
      options: ["Test it, as a change this big can move users a lot", "Ship it, as a test with so few users shows nothing", "Test it for one week, and ship what is ahead"], ok: 0,
      miss: {
        1: "400 users can show a large gap, good or bad.",
        2: "A week gives 50 users a group: mostly luck.",
      },
      hint: "How large is this change, and how large a gap can a few hundred users show?",
      then: [`In two months, luck moves the gap by about ${MONTHS.range} points, so a large fall or a large gain shows. A rewrite can move that much.`],
    },
    {
      id: "peek", kind: "show", title: "A look each day",
      keep: "A winner is a range that lies all on one side of 0.",
      beats: [
        { say: `Say the plan is ${num(PLAN)} users in each group: ${PEEK.a_day} new users a day in each, for ${PEEK.days} days.\nCan you look each day, and stop at a winner?`, pic: `A calendar of ${PEEK.days} days, with ${PEEK.a_day} new users a day in each group. A question mark stands on each day.`, panel: scene("abPeek", 0) },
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
        { say: "The gap moves by luck each day, and each look is one more chance to find a winner.\nStopping at the first one is called **[[peeking|peeking]]**.", pic: `For each of ${PEEK.days} days of one test, a dot for the gap and an upright line for its range. From day 3 to day ${RUN.until} the lines lie above 0: winner. On day ${PEEK.days} the line crosses 0: can’t tell.`, panel: scene("abDaily", 0) },
        { say: `We picked one of these tests, to show it. Its variant is ${day(3)[1]} points ahead on day 3, and the range says winner.\nOn day ${PEEK.days}, the result is “can’t tell”.`, pic: `The same days. Under them stand the gap and the range of day 3, all above 0, and of day ${PEEK.days}, across 0.`, panel: scene("abDaily", 1) },
        { say: `In the simulation, about ${Math.round(PEEK.gone / 10)} in 10 of the false winners were no winner any more on day ${PEEK.days}.`, pic: `Ten false winners. ${Math.round(PEEK.gone / 10)} of them are no winner on day ${PEEK.days}.`, panel: scene("abDaily", 2) },
        { say: `Peeking also **makes a real gain look larger**.\nWith a true gain of ${PEEK.gain.truth} points, the first winner showed ${PEEK.gain.early} points on average.`, pic: `Two bars: the true gain, ${PEEK.gain.truth}, and the gain of the first winner, ${PEEK.gain.early}.`, panel: scene("abDaily", 3) },
        { say: "So choose the size first, and decide once.\nTeams that must decide early use a **[[sequential-test|sequential test]]**, with a stricter limit for each look.", pic: "A calendar with one decision at the end. Next to it, a second test with a stricter, wider limit on each day.", panel: scene("abDaily", 4) },
      ],
    },
    {
      id: "guards", kind: "show", title: "A daily look at a guard",
      keep: "Each day, stop only for serious harm or a gap of 3 standard errors. Read the guards once at the end, with the main number.",
      beats: [
        { say: `But a bug can’t wait ${PEEK.days} days, so you look at the guards each day.\nA guard moves by luck too, so **this is peeking as well**.`, pic: "A calendar with a look on each day at one guard, which moves up and down.", panel: scene("abGuards", 0) },
        { say: `Say ${GUARD.bad}% of replies hold an empty promise in both versions, with ${GUARD.graded} graded a day in each.\nStop when the new one is over ${GUARD.line}%, and luck alone stops ${GUARD.fixed} of 100 simulated tests.`, pic: `A guard line at ${GUARD.line}% that a share of ${GUARD.bad}% crosses by luck. ${GUARD.fixed} of 100 squares are filled: tests that stop.`, panel: scene("abGuards", 1) },
        { say: `So stop only when the new version is worse by **more than ${GUARD.errors} standard errors** of the gap: our choice.\nThen about ${GUARD.wide} of 100 such tests stops.`, pic: `A wider limit, ${GUARD.errors} standard errors of the gap above the old version, that narrows each day. ${GUARD.wide} of 100 squares is filled: a test that stops.`, panel: scene("abGuards", 2) },
        { say: `A real rise from ${GUARD.bad}% to ${GUARD.worse}% is still found by day ${GUARD.by_day} in ${GUARD.found} of 100 tests.\nOne reply with serious harm is enough too: read it, and stop.`, pic: `The share of the new version leaves the limit before day ${GUARD.by_day}, and ${GUARD.found} of 100 squares are filled. Under them, one reply with a warning mark and a stop sign.`, panel: scene("abGuards", 3) },
      ],
    },
    {
      id: "askpeek", kind: "choice",
      ask: `On day ${DAY4.day} of ${PEEK.days}, the main number is ahead. A guard counts replies with no clear answer. Of ${DAY4.graded} graded replies each, ${DAY4.old} of the old and ${DAY4.new} of the new are such. None does serious harm. What do you do?`,
      options: [`Let the test run to day ${PEEK.days}`, "Stop it, as the new version does worse on a guard", "Ship it now, as the main number is ahead"], ok: 0,
      miss: {
        1: `${DAY4.old} and ${DAY4.new} of ${DAY4.graded} are too close to tell apart. Stopping for this is peeking.`,
        2: "An early lead is mostly luck. Read the main number once, at the planned end.",
      },
      hint: `How far can luck move a count of ${DAY4.old} out of ${DAY4.graded}?`,
      then: [`The two shares are ${DAY4.gap} points apart, and ${GUARD.errors} standard errors of the gap are about ${DAY4.limit} points here. So the test runs on.`],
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
          code: 'def group_of(test, user):\n    name = ___\n    number = int(hashlib.sha256(name.encode()).hexdigest(), 16)\n    if number % 100 < 50:\n        return "old"\n    return "new"\n\ndef share_new(test):\n    groups = [group_of(test, "user" + str(i)) for i in range(2000)]\n    return groups.count("new") / 2000\n\ndef share_same(first, second):\n    users = ["user" + str(i) for i in range(2000)]\n    same = [u for u in users if group_of(first, u) == group_of(second, u)]\n    return len(same) / 2000\n',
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
          say: "`gap_range` gives the gap with 2 standard errors down and up. `verdict` says “can’t tell” when a group has under 10 solved or unsolved users. Then it reads the range. When is the new version better?",
          code: 'def gap_range(old_solved, old_users, new_solved, new_users):\n    old = old_solved / old_users\n    new = new_solved / new_users\n    gap = new - old\n    error = math.sqrt(old * (1 - old) / old_users + new * (1 - new) / new_users)\n    return gap - 2 * error, gap + 2 * error\n\ndef verdict(old_solved, old_users, new_solved, new_users):\n    if min(old_solved, old_users - old_solved, new_solved, new_users - new_solved) < 10:\n        return "can’t tell"\n    low, high = gap_range(old_solved, old_users, new_solved, new_users)\n    if ___:\n        return "new is better"\n    if high < 0:\n        return "old is better"\n    return "can’t tell"\n',
          fill: ["low > 0"],
          python: [{ code: "min(…)", means: "The smallest of the numbers inside." }],
          tests: [
            { why: "A gain of 3 points with 4,305 users each", call: "verdict(2583, 4305, 2712, 4305)", want: "'new is better'" },
            { why: `A gain of 3 points with ${FEW.each} users each`, call: "verdict(90, 150, 95, 150)", want: "'can’t tell'" },
            { why: "The new version is far behind", call: "verdict(2583, 4305, 2400, 4305)", want: "'old is better'" },
            { why: "No gap at all", call: "verdict(2583, 4305, 2583, 4305)", want: "'can’t tell'" },
            { why: "One user in each group is too few", call: "verdict(0, 1, 1, 1)", want: "'can’t tell'" },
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
            { why: "Equal versions, one look at the end", call: "share_with_winner(False)", want: "0.041", near: 0.02 },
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
        { why: "A gain of 3 points with 4,305 users each", call: "verdict(2583, 4305, 2712, 4305)", want: "'new is better'" },
        { why: `A gain of 3 points with ${FEW.each} users each`, call: "verdict(90, 150, 95, 150)", want: "'can’t tell'" },
        { why: "One user in each group is too few", call: "verdict(0, 1, 1, 1)", want: "'can’t tell'" },
        { why: "Equal versions, one look at the end", call: "share_with_winner(False)", want: "0.041", near: 0.02 },
        { why: "Equal versions, a look each day", call: "share_with_winner(True)", want: "0.23", near: 0.04 },
      ],
      hints: [
        "Hash the test name together with the user. A user stays solved only while no chat needed a person.",
        `The variant is better when the low end of the range is above 0. You may stop on any day, or only on day ${PEEK.days}.`,
        `\`test + user\`, \`before and not needed_person\`, \`low > 0\` and \`look_daily or day == ${PEEK.days}\`.`,
      ],
      solution: `def group_of(test, user):\n    name = test + user\n    number = int(hashlib.sha256(name.encode()).hexdigest(), 16)\n    if number % 100 < 50:\n        return "old"\n    return "new"\n\ndef share_new(test):\n    groups = [group_of(test, "user" + str(i)) for i in range(2000)]\n    return groups.count("new") / 2000\n\ndef share_same(first, second):\n    users = ["user" + str(i) for i in range(2000)]\n    same = [u for u in users if group_of(first, u) == group_of(second, u)]\n    return len(same) / 2000\n\ndef by_users(chats):\n    solved = {}\n    for user, needed_person in chats:\n        before = solved.get(user, True)\n        solved[user] = before and not needed_person\n    return sum(solved.values()) / len(solved)\n\ndef gap_range(old_solved, old_users, new_solved, new_users):\n    old = old_solved / old_users\n    new = new_solved / new_users\n    gap = new - old\n    error = math.sqrt(old * (1 - old) / old_users + new * (1 - new) / new_users)\n    return gap - 2 * error, gap + 2 * error\n\ndef verdict(old_solved, old_users, new_solved, new_users):\n    if min(old_solved, old_users - old_solved, new_solved, new_users - new_solved) < 10:\n        return "can’t tell"\n    low, high = gap_range(old_solved, old_users, new_solved, new_users)\n    if low > 0:\n        return "new is better"\n    if high < 0:\n        return "old is better"\n    return "can’t tell"\n\ndef finds_winner(look_daily, new_rate):\n    old = new = users = 0\n    for day in range(1, ${PEEK.days + 1}):\n        users += ${PEEK.a_day}\n        old += random.binomialvariate(${PEEK.a_day}, ${BY_HAND.p})\n        new += random.binomialvariate(${PEEK.a_day}, new_rate)\n        may_stop = look_daily or day == ${PEEK.days}\n        if may_stop and verdict(old, users, new, users) != "can’t tell":\n            return True\n    return False\n\ndef share_with_winner(look_daily, new_rate=${BY_HAND.p}):\n    random.seed(1)\n    wins = [finds_winner(look_daily, new_rate) for test in range(2000)]\n    return sum(wins) / len(wins)\n`,
      then: [
        `In that one test, which we picked, days 3 to ${RUN.until} call a winner, although both versions are the same.`,
        "Your runs use 2,000 tests, so they differ a little from the numbers above. A daily look still finds far more false winners. A plan made before the start keeps them rare.",
      ],
    },
    {
      id: "circle", kind: "show", title: "The whole chapter", wide: true,
      keep: "Find, grade, judge, gate, compare and watch. What you watch is where you find the next failure.",
      beats: [
        { say: "Follow one failure around: the empty promise.\nFirst, [[error-analysis|error analysis]] and test sets: you find it in replies, and put a case into the test set.", pic: "A circle of six places. A card “empty promise” stands on the first, “error analysis and test sets”.", panel: scene("abCircle", 0) },
        { say: "Second, choosing a grader: its wording changes from reply to reply, so it takes a judge.\nThird, the [[llm-judge|LLM judge]]: you check it against your own grades.", pic: "The card moves to the second place, “choosing a grader”, and the third, “LLM judge”.", panel: scene("abCircle", 1) },
        { say: "Fourth, the [[release-gate|release gate]] runs that case with that judge on each change.\nIt says ship, stop or can’t tell, before users see the change.", pic: "The card stands on the fourth place, “release gate”.", panel: scene("abCircle", 2) },
        { say: "Fifth, a change that passed the gate gets an A/B test, before all users have it: **does it help them?**\nIn time it comes before monitoring, although you learned it later. It needs enough users.", pic: "The fifth place, “A/B test”, stands between the gate and all users.", panel: scene("abCircle", 3) },
        { say: "Sixth, monitoring: a person, or a judge that passed a test without the right answer, grades a random sample of live replies.\nYou look when the share of passes falls under its line. A new empty promise goes back to error analysis.", pic: "The sixth place, “monitoring”, and an arrow from it back to the first place with a new card.", panel: scene("abCircle", 4) },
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
    { title: "Controlled experiments on the web: survey and practical guide", from: "Ron Kohavi and others", url: "https://exp-platform.com/Documents/controlledExperimentDMKD.pdf", year: 2009, backs: "Chance decides the group, a user keeps one version, A/A tests, a half and half split, a few users first, the size formula and whole weeks." },
    { title: "A/B Testing Intuition Busters", from: "Ron Kohavi, Alex Deng and Lukas Vermeer", url: "https://exp-platform.com/abtestingintuitionbusters/", year: 2022, backs: "The rule of 16, the thousands of users that a test needs, and that a winner from a small test overstates the gain. The numbers are in the PDF on this page." },
    { title: "Diagnosing Sample Ratio Mismatch in Online Controlled Experiments", from: "Aleksander Fabijan and others", url: "https://exp-platform.com/Documents/2019_KDDFabijanGupchupFuptaOmhoverVermeerDmitriev.pdf", year: 2019, backs: "Groups that differ in size by more than luck make the results of a test unsafe to use." },
    { title: "150 Successful Machine Learning Models: 6 Lessons Learned at Booking.com", from: "Lucas Bernardi and others", url: "https://blog.kevinhu.me/2021/04/25/25-Paper-Reading-Booking.com-Experiences/bernardi2019.pdf", year: 2019, backs: "In 23 comparisons at one company, a bigger gain on stored data did not go with a bigger gain for the business." },
    { title: "How Not To Run an A/B Test", from: "Evan Miller", url: "https://www.evanmiller.org/how-not-to-run-an-ab-test.html", year: 2010, backs: "Looking again and again and stopping at a winner finds winners that are not there." },
    { title: "Expanding on what we missed with sycophancy", from: "OpenAI", url: "https://openai.com/index/expanding-on-sycophancy/", year: 2025, backs: "Offline tests and a small A/B test looked fine for an update that was then rolled back." },
  ],
};
