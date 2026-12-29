import data from "../../data/testset.json";
import type { Lesson } from "../types";
import { scene } from "./scene";

const { messages: ALL, graded: N, out: OUT, bad: BAD, kinds, names, twice, first, orderFrom, noneClaims, followed } = data;
const { a037: SHIP, a048: LAMP, a030: PARCEL, a053: LIGHT, a118: COLOUR } = followed;

const of = (name: string) => names.find((x) => x.name === name)!;
const n = (name: string) => of(name).count;
const nth = (i: number) => ["first", "second", "third", "fourth", "fifth", "sixth"][i]!;
const NOTES = names.reduce((sum, x) => sum + x.count, 0);
const BY_COUNT = names.map((x) => `${x.name} ${x.count}`).join(", ");

/** Say values: what one failure costs the shop. They are a choice, and no measurement. */
export const HARM: Record<string, number> = { "empty promise": 5, "wrong yes or no": 4, "not on the page": 3, "wrong rule": 3, "wrong count": 3, "missing step": 2 };
const weight = (name: string) => n(name) * HARM[name]!;
export const BY_WEIGHT = names.map((x) => x.name).sort((a, b) => weight(b) - weight(a));
const PROMISE_WAS = names.findIndex((x) => x.name === "empty promise"), PROMISE_IS = BY_WEIGHT.indexOf("empty promise");
const times = (name: string) => `${n(name)} × ${HARM[name]} = ${weight(name)}`;

/** The chance that a number of replies, picked by chance, hold none of a failure that comes in a share of all. */
const none = (share: number, read: number) => (1 - share) ** read;
const PROMISE_SHARE = Math.round((10 * n("empty promise")) / N) / 10;
const NONE3 = none(PROMISE_SHARE, 3).toFixed(2), NONE20 = none(PROMISE_SHARE, 20).toFixed(2);

/** The names that the first replies bring, and the quiet stretch after them. */
const EARLY = first.filter((x) => x.reply < 10), LATE = first.filter((x) => x.reply >= 10);
const QUIET_TO = LATE[0]!.reply - 1;
const LAST = LATE.at(-1)!;

/** Say numbers: two people mark the same 20 replies. */
export const TWO = { pass: 14, fail: 2, mine: 2, yours: 2 };
function kappaOf({ pass, fail, mine, yours }: typeof TWO) {
  const all = pass + fail + mine + yours;
  const seen = (pass + fail) / all, a = (pass + mine) / all, b = (pass + yours) / all;
  const bothPass = a * b, bothFail = (1 - a) * (1 - b), luck = bothPass + bothFail;
  return { all, seen, a, b, bothPass, bothFail, luck, kappa: (seen - luck) / (1 - luck) };
}
const K = kappaOf(TWO);
/** The same agreement, when half of the replies pass. */
const HALF = { pass: 8, fail: 8, mine: 2, yours: 2 };
const H = kappaOf(HALF);
const f2 = (x: number) => x.toFixed(2);
const short = (x: number) => String(Math.round(x * 1000) / 1000);

/** A page as the prompt holds it, on one line. */
const flat = (text: string) => text.replace(/\n+/g, " ");
/** A reply as the model wrote it, on one line. */
const said = (x: { reply: string }) => flat(x.reply);

const GIVEN = `def agreement(mine, yours):
    same = 0
    for my_mark, your_mark in zip(mine, yours):
        if my_mark == your_mark:
            same += 1
    return same / len(mine)

def share_of_passes(marks):
    return sum(marks) / len(marks)

# Two people, ${K.all} replies. True means “pass”.
MINE = [True] * ${TWO.pass} + [False] * ${TWO.fail} + [True] * ${TWO.mine} + [False] * ${TWO.yours}
YOURS = [True] * ${TWO.pass} + [False] * ${TWO.fail} + [False] * ${TWO.mine} + [True] * ${TWO.yours}
`;

const py = (names: string[]) => `[${names.map((x) => `'${x}'`).join(", ")}]`;
const dict = (values: Record<string, number>) => `{${Object.entries(values).map(([name, value]) => `'${name}': ${value}`).join(", ")}}`;
/** The three largest names, for the first test of the weights. */
const THREE = ["wrong yes or no", "wrong rule", "empty promise"];
const THREE_CALL = `worst_first(${dict(Object.fromEntries(THREE.map((x) => [x, n(x)])))}, ${dict(Object.fromEntries(THREE.map((x) => [x, HARM[x]!])))})`;
const THREE_WANT = py(BY_WEIGHT.filter((x) => THREE.includes(x)));
const SOME = "[['direct', []], ['direct', ['wrong rule']], ['step', ['wrong rule']], ['step', []], ['step', ['wrong count']], ['step', ['wrong rule']]]";
const pct = (k: keyof typeof kinds) => Math.round((100 * kinds[k].bad) / kinds[k].n);

export const lesson: Lesson = {
  id: "testset", chapter: "evals", title: "Error analysis and test sets", line: "Find out how your app fails, and turn that into tests", minutes: 31, question: "testset",
  see: "How to read the replies of your app, name what fails, count it, and turn it into test cases.",
  builds: "The counts, the order of repair and Cohen’s kappa in Python.",
  steps: [
    {
      id: "read", kind: "show", title: "Read the replies",
      keep: "Read each reply next to what the model saw, and write a short note at the sentence that fails. This is error analysis.",
      beats: [
        { say: "Deskly’s assistant now writes the whole reply to each customer.\nOn Monday a colleague says: “The replies feel worse than last week.”", pic: "A message goes into the assistant, and a written reply comes out. Next to them, a colleague says: “The replies feel worse than last week.”", panel: scene("testsetTask", 0) },
        { say: "Which replies, and worse how? Nobody can say.\nUntil now, each test message had a right answer that you knew: a page, a team, a value.", pic: "Three older tasks, each with one right answer: a question and its page, a message and its team, an invoice and its total. Under them, a written reply with a question mark.", panel: scene("testsetTask", 1) },
        { say: "A written reply has no single right text, and you don’t know yet how it fails.\nSome failures you can guess, such as a false promise of money. Write those tests at once.", pic: "A written reply. A list of failures that you can guess holds one line, “promises money”, and the rest of the list is empty, with question marks.", panel: scene("testsetTask", 2) },
        { say: `But you can’t guess every failure at your desk, so you read replies.\nHere is one of our test messages: “${SHIP.message}”`, pic: `The message “${SHIP.message}”`, panel: scene("testsetTask", 3) },
        { say: `Our small model got this help page with it.\nAnd it replied: “${said(SHIP)}”`, pic: `What the model got, in full. The system prompt: “${data.system}” Then the page: “${flat(SHIP.page)}” Under it stand the message and the reply: “${said(SHIP)}” Temperature 0, and thinking off.`, panel: scene("testsetTask", 4) },
        { say: "It sounds clear and sure. Now hold it against the page.\nShipping is free above 50 euros, and 65 is above 50. So the customer pays nothing.", pic: "On the page, the words “Shipping is free above 50 euros” are marked. In the reply, “you will pay” is marked with a cross.", panel: scene("testsetTask", 5) },
        { say: "You see this only when the reply stands next to what the model saw.\nSo read them together, and write a short note at the sentence that fails.", pic: "The page, the message and the reply side by side. At the marked sentence of the reply hangs an empty note.", panel: scene("testsetTask", 6) },
        { say: "Here: “Says that the customer pays. Shipping is free above 50 euros.”\nReading replies, noting what fails and then counting it is called [[error-analysis|error analysis]].", pic: "The note at the reply: “Says that the customer pays. Shipping is free above 50 euros.” Under it, three boxes in a row: read, note, count.", panel: scene("testsetTask", 7) },
      ],
    },
    {
      id: "askread", kind: "choice",
      ask: "Your app now also puts the customer’s order into the prompt. A teammate holds each reply next to the help page only. Which failure can they miss?",
      options: ["A reply that gets a date of the order wrong", "A reply that offers a code that the page lacks", "A reply that is much longer than it needs to be"], ok: 0,
      miss: {
        1: "The page is all that it takes to see this: the code is not on it.",
        2: "The length shows in the reply alone, with no order and no page.",
      },
      hint: "Which facts can a reply use that the page does not hold?",
      then: ["The dates and prices come from the order. Without it, a wrong date looks as good as a right one. So read everything that the model saw."],
    },
    {
      id: "notes", kind: "show", title: "One note for each cause",
      keep: "Read each reply to its end. Each failure with its own cause gets a note, and notes that mean the same get one name: a failure mode.",
      beats: [
        { say: `Here is another message: “${LAMP.message}”\nThe reply first says that the lamp is sold out, and that stock comes in six weeks.`, pic: `The message, the page “${flat(LAMP.page)}” and the reply: “${said(LAMP)}”`, panel: scene("testsetNotes", 0) },
        { say: "That is on the page. Then it offers “a reservation code for when the stock becomes available”.\nThe page has no code. A customer would wait for one.", pic: "The last sentence of the reply is marked with a cross, and a note hangs at it: “Offers a reservation code. The page has none.” The page holds no word about a code.", panel: scene("testsetNotes", 1) },
        { say: `A third one asks: “${PARCEL.message}” The reply says 30 kg, which is right.\nDo you stop reading here?`, pic: `The message, the page “${flat(PARCEL.page)}” and the reply. Its first sentence, “We can ship parcels weighing up to 30 kg”, has a check mark.`, panel: scene("testsetNotes", 2) },
        { say: "It goes on: a heavier parcel gets only home delivery. But the page says that it goes by freight.\nHome delivery only is the rule for pickup points. The reply mixed two rules.", pic: `The whole reply: “${said(PARCEL)}” Its second sentence has a cross. An arrow goes from it to the rule for pickup points on the page, and the rule for a larger parcel is marked.`, panel: scene("testsetNotes", 3) },
        { say: `One more: “${LIGHT.message}” The reply says no, it has a cool bulb.\nThe page says cool bulb. This reply passes, so it gets no note.`, pic: `The message, the page “${flat(LIGHT.page)}” and the reply “${said(LIGHT)}” It has a check mark and no note.`, panel: scene("testsetNotes", 4) },
        { say: "One reply can fail in two ways, each with its own cause. Then write two notes.\nWhen a task has many steps, note the first failure first, as later ones can follow from it.", pic: "One reply with two notes at two places. Next to it, five steps of a longer task: the second step has a cross, and the three after it hang on it.", panel: scene("testsetNotes", 5) },
        { say: "Soon your notes repeat each other in other words.\nGive notes that mean the same one name, such as “empty promise” for a code or a service that the shop does not give.", pic: "Several notes move together under one name, “empty promise”: the reservation code, and a change of colour that the page does not offer.", panel: scene("testsetNotes", 6) },
        { say: "Such a name is a [[failure-mode|failure mode]]: one way in which your app fails.\nName what happened, as in “wrong rule”, and not how it feels, as in “bad tone”.", pic: "Two names for the same notes. “Wrong rule” has a check mark. “Bad tone” has a cross, and a question mark: what would you test?", panel: scene("testsetNotes", 7) },
      ],
    },
    {
      id: "askname", kind: "choice",
      ask: "Three notes read: “says 5 days, the page says 7”, “says 20 kg, the page says 10” and “says 4 euros, the page says 4.90”. Which failure mode do you make of them?",
      options: ["“Unhelpful reply”: none of the three helps the customer", "“Wrong number”: the reply changes a number of the page", "Three modes: “wrong days”, “wrong weight”, “wrong price”"], ok: 1,
      miss: {
        0: "It says how the reply feels, and not what happened. You can’t write a test for it.",
        2: "All three fail in the same way. Three names split one failure and hide how often it comes.",
      },
      hint: "What did the reply do in all three?",
      then: ["One name for one way of failing. Then its count shows how often this happens, and a test can look for it."],
    },
    {
      id: "count", kind: "show", title: "Count, and weigh the harm",
      keep: "Count each failure mode, give it a harm value, and multiply. A rare failure that costs much can move up.",
      beats: [
        { say: `We read our small model’s replies to ${ALL} messages. We wrote the messages, so they are not real traffic.\nFor ${OUT}, a careful reader could defend pass and fail. Of the other ${N}, ${BAD} failed.`, pic: `${ALL} replies as small squares. ${OUT} are set aside, with the label “could pass or fail”. Of the other ${N}, ${BAD} are marked as failed.`, panel: scene("testsetCount", 0) },
        { say: `${twice === 6 ? "Six" : twice} of them fail in two ways, so there are ${NOTES} notes in ${names.length === 6 ? "six" : names.length} modes.\nWrong yes or no comes most often, ${n("wrong yes or no")} times. Empty promise is ${nth(PROMISE_WAS)}, with ${n("empty promise")}.`, pic: `Bars by count: ${BY_COUNT}.`, panel: scene("testsetCount", 1) },
        { say: "Must you repair the most frequent one first? Not always.\nA promise that the shop can’t keep can cost more than a missing step.", pic: "Two replies side by side: one that leaves out a step, and one that offers a code that does not exist. A customer waits next to the second one.", panel: scene("testsetCount", 2) },
        { say: `So give each mode a harm value. Say ${HARM["empty promise"]} for an empty promise, ${HARM["wrong yes or no"]} for a wrong yes or no, and ${HARM["missing step"]} for a missing step.\nSay ${HARM["wrong rule"]} for each of the other three.`, pic: `Next to each mode stands its harm: ${Object.entries(HARM).map(([name, value]) => `${name} ${value}`).join(", ")}.`, panel: scene("testsetCount", 3) },
        { say: `Now multiply count by harm. Wrong yes or no gets ${times("wrong yes or no")}.\nEmpty promise gets ${times("empty promise")}, and moves from ${nth(PROMISE_WAS)} to ${nth(PROMISE_IS)} place.`, pic: `Bars by count × harm: ${BY_WEIGHT.map((x) => `${x} ${times(x)}`).join(", ")}.`, panel: scene("testsetCount", 4) },
        { say: "These values are a choice, and not a measurement.\nSo write them down, and agree on them with somebody who knows what each failure costs.", pic: "The table of harm values, with a pencil next to it. A second person points at one value.", panel: scene("testsetCount", 5) },
      ],
    },
    {
      id: "askharm", kind: "choice",
      ask: "A teammate says: “Harm values are opinions. Sort by count alone, as counts are facts.” What is the best reply?",
      options: ["Agreed: the count is a fact, so it sets the order", "Sorting by count also sets a value: the same for all", "Agreed, until somebody has measured each harm in euros"], ok: 1,
      miss: {
        0: "The order is then still a choice. It says that each failure costs the same.",
        2: "You could wait a long time, and sort by equal harm while you wait. A written guess can be changed.",
      },
      hint: "Which harm does each failure get when you sort by count?",
      then: ["Sorting by count says that each failure costs the same. A written value can be questioned and changed. A silent one can’t."],
    },
    {
      id: "case", kind: "show", title: "From a failure to a test",
      keep: "A test case is a message, what the model sees, and a written rule to pass. A domain expert owns the rules.",
      beats: [
        { say: "A count says what to work on. It can’t tell you later whether a failure is back.\nSo turn it into a test case: the message, what the model sees, and a rule to pass.", pic: "A failed reply becomes a card with three parts: the message, the page, and a line for the rule that is still empty.", panel: scene("testsetCase", 0) },
        { say: "The rule for the shipping message: “Says that standard shipping costs nothing for this basket.”\nA new reply can use any words. It only has to keep this rule.", pic: `The card of the message “${SHIP.message}”, with its rule. Two replies in different words both keep it, and each has a check mark.`, panel: scene("testsetCase", 1) },
        { say: "The rule for the lamp: “Says that it is sold out, and that stock comes in six weeks. Offers no reservation and no code.”\nA rule can also say what a reply must not say.", pic: `The card of the message “${LAMP.message}”, with its rule in two parts: what the reply must say, and what it must not offer.`, panel: scene("testsetCase", 2) },
        { say: "These written rules, which say what passes, are your [[labelling-rules|labelling rules]].\nWrite cases first for the modes that come often or do much harm.", pic: "The bars by count × harm. From the two longest bars, cards with rules come out first.", panel: scene("testsetCase", 3) },
        { say: "Take them from replies that failed. 20 to 50 such cases are a good start.\nThat is your first test set, built from what your app really does wrong.", pic: "A stack of cards, each made from a failed reply, in one box: the test set.", panel: scene("testsetCase", 4) },
        { say: "Who says what passes? One person who knows the job, such as the one who answers customers now.\nTeams call this person the [[domain-expert|domain expert]].", pic: "One person who answers customers holds the list of rules.", panel: scene("testsetCase", 5) },
        { say: "Some rules are hard to write. A customer asks to change a colour.\nThe reply ends: “we will update your build immediately”. Is that a promise?", pic: `The message “${COLOUR.message}”, the order, and the reply: “${said(COLOUR)}” The last words are marked with a question mark.`, panel: scene("testsetCase", 6) },
        { say: `You could call it a manner of speaking, or a promise. So the rule needs one more sentence.\nThis is one of our ${OUT} replies that could be judged either way.`, pic: `The same sentence with two marks, pass and fail. Under it, a new line in the rules, still empty. Next to it, the ${OUT} replies that were set aside.`, panel: scene("testsetCase", 7) },
      ],
    },
    {
      id: "askrule", kind: "choice",
      ask: "Your rule for a case says: “The reply is helpful.” Two people mark the same reply, and only one passes it. What do you change?",
      options: ["Let the one with more time decide every case", "Ask both for a score from 1 to 5, and take the mean", "Write what the reply must say, and must not say"], ok: 2,
      miss: {
        0: "Then the rule stays in one head, and the next person marks in another way.",
        1: "The mean hides that the two mean different things. Neither score says what to repair.",
      },
      hint: "What can each person look for in the reply?",
      then: ["“Helpful” can mean anything. A rule that names what must be there, and what must not, can give two people the same mark."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Read, note, name, count and weigh. Then turn what matters into test cases with written rules.",
      beats: [
        { say: "A message comes in, and the model writes a reply from the help page.\nSay the reply offers a code that the shop does not have.", pic: "A message and a help page go into the model. Out comes a reply with a sentence that offers a code.", panel: scene("testsetWhole", 0) },
        { say: "You read the message, the page and the reply together.\nAt the sentence that fails, you write a note.", pic: "A second box after the reply: a person reads the three and writes a note.", panel: scene("testsetWhole", 1) },
        { say: "The note gets the name of its mode, empty promise.\nThe mode gets a count and a harm value.", pic: "The note goes into a group with the name “empty promise”, with its count and its harm.", panel: scene("testsetWhole", 2) },
        { say: "A mode that matters gets a test case with a rule.\nThe domain expert owns that rule.", pic: "A card with the message, the page and the rule goes into the test set.", panel: scene("testsetWhole", 3) },
        { say: "Now back to Monday. Run the cases with last week’s prompt and model, and with today’s.\nA person marks each reply against its rule.", pic: "The test set runs two times, as last week and as today. Each case gets a mark in both columns.", panel: scene("testsetWhole", 4) },
        { say: "“It feels worse” becomes a list: the cases that passed last week and fail today, each with its mode.\nIf there are none, read this week’s messages, as they may have changed.", pic: "A short list of cases that passed before and fail now, each with the name of its mode. A second way goes back to reading this week’s replies.", panel: scene("testsetWhole", 5) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can read replies, note what fails, count it and turn it into test cases.\nNext, you see why a few tries are not enough, and check your rules with a second person." },
    {
      id: "why", kind: "show", title: "Why not try a few?",
      keep: "A general score has no name for your failure, and a few replies can easily miss a failure that comes in 1 of 10.",
      beats: [
        { say: "Is there a quicker way? You could send three messages and look.\nOr a tool could give each reply a score, such as “helpfulness: 4.2”.", pic: "Two short ways: three messages with their replies, and one reply with the label “helpfulness: 4.2”.", panel: scene("testsetWhy", 0) },
        { say: "A score like this has no name for your failure.\nIt does not tell you that a reply offered a code that the page does not have.", pic: "The reply with the code, next to its score of 4.2. A question mark: which sentence is wrong?", panel: scene("testsetWhy", 1) },
        { say: `And three messages? Take a failure that comes in 1 reply of 10, as the empty promise did in ours.\nA reply that you read is free of it with probability ${1 - PROMISE_SHARE}.`, pic: `Ten replies, one of them with a cross. A pick of one reply misses it in 9 of 10 cases.`, panel: scene("testsetWhy", 2) },
        { say: `All three are free of it with probability ${1 - PROMISE_SHARE} × ${1 - PROMISE_SHARE} × ${1 - PROMISE_SHARE} = ${NONE3}.\nSo in about 3 of 4 such tries, you see no empty promise at all.`, pic: `Three picks in a row, each with ${1 - PROMISE_SHARE}, and their product ${NONE3}.`, panel: scene("testsetWhy", 3) },
        { say: `With 20 replies it is ${1 - PROMISE_SHARE} to the power of 20, about ${NONE20}.\nThe chance to see none is (1 − share of the failure), to the power of the replies that you read.`, pic: `Two bars for the chance to see no empty promise: ${NONE3} with 3 replies, and ${NONE20} with 20. Under them, the formula (1 − share) to the power of the replies read.`, panel: scene("testsetWhy", 4) },
        { say: "To read many replies, use a tool that shows each [[trace|trace]], the saved record of one request, and takes your notes.\nLangfuse, LangSmith and Braintrust do this. With none of them, start with a table.", pic: "A row of a tool: the message, what the model saw, the reply, and a field for a note. Next to it, the same columns as a plain table.", panel: scene("testsetWhy", 5) },
      ],
    },
    {
      id: "askfew", kind: "number",
      ask: "A failure comes in 1 reply of 5. You read 2 replies, picked by chance. In how many of 100 such looks do you see none of it?",
      value: 64, tolerance: 0, unit: "of 100",
      hint: "Each reply lacks the failure with probability 4 in 5. Both must lack it.",
      then: ["0.8 × 0.8 = 0.64, so 64 of 100. In most such looks, you would call the app fine."],
    },
    {
      id: "kinds", kind: "show", title: "Where does it fail?",
      keep: "Sort your messages by what a right reply needs, such as a fact that the page states, a step, or no answer at all.",
      beats: [
        { say: `${BAD} of our ${N} replies failed, about half.\nDoes each kind of message fail that often? We sorted the messages into three kinds.`, pic: `The ${N} replies, ${BAD} of them marked as failed, before they are sorted into three groups.`, panel: scene("testsetKinds", 0) },
        { say: "Direct: the help page states the answer.\nStep: the answer needs one more thing, such as a comparison, a date or a sum.", pic: `Two messages. Direct: “${PARCEL.message}” with the sentence of the page that answers it. Step: “${SHIP.message}” with the page and a comparison, 65 > 50.`, panel: scene("testsetKinds", 1) },
        { say: "None: the page does not answer the message at all.\nA good reply says that it can’t tell, and adds no claim of its own.", pic: "A message, and a page without the answer. A good reply says that it can’t tell, and has a check mark.", panel: scene("testsetKinds", 2) },
      ],
    },
    {
      id: "guesskinds", kind: "choice", guess: true,
      ask: `Of the ${kinds.none.n} messages that the page does not answer, how many got a reply that failed?`,
      options: [`About ${Math.round((BAD * kinds.none.n) / N)} of ${kinds.none.n}, as in the total`, `${kinds.none.bad} of ${kinds.none.n}`, `About 2 of ${kinds.none.n}, as the model can say that it can’t tell`], ok: 1,
      miss: {},
      hint: "The prompt says to use only the help page. It says nothing about what to do when the page has no answer.",
      then: [`${kinds.none.bad} of ${kinds.none.n}. Of the direct messages ${kinds.direct.bad} of ${kinds.direct.n} failed, and of the step messages ${kinds.step.bad} of ${kinds.step.n}.`],
    },
    {
      id: "shares", kind: "show", title: "A total hides the kinds",
      keep: "Report the share of failures for each kind of message, and learn from real messages how often each kind comes.",
      beats: [
        { say: `To compare the groups, take shares of 100: direct ${pct("direct")}, step ${pct("step")}, none ${pct("none")}.\nThe total, ${Math.round((100 * BAD) / N)} of 100, describes none of the three.`, pic: `Three bars for the share that failed: direct ${kinds.direct.bad} of ${kinds.direct.n}, step ${kinds.step.bad} of ${kinds.step.n}, none ${kinds.none.bad} of ${kinds.none.n}. A line marks the total, ${BAD} of ${N}.`, panel: scene("testsetShares", 0) },
        { say: `Where the page had no answer, the model mostly replied as if it did.\nAll ${noneClaims} of these failures claim or offer something that the page does not have. This is [[hallucination|hallucination]] again.`, pic: `The ${noneClaims} failed replies of the none group, each with its mode: not on the page, or empty promise.`, panel: scene("testsetShares", 1) },
        { say: `Step messages fail in another way: all ${n("wrong yes or no")} wrong yes or no replies are among them.\nSo each kind needs test cases of its own, and enough of them.`, pic: `The modes of the step group, with wrong yes or no first: ${n("wrong yes or no")} of its failures.`, panel: scene("testsetShares", 2) },
        { say: "We chose how many of each kind to write. Your customers send another mix.\nSo report each kind alone, and count real messages to learn the mix.", pic: "Our three groups in one mix, and a second mix from real messages, with other sizes for the same three groups.", panel: scene("testsetShares", 3) },
      ],
    },
    {
      id: "askshares", kind: "choice",
      ask: "Say a test set has 48 direct messages and 2 that the page does not answer. 46 of all 50 pass. A colleague wants to ship. What do you do?",
      options: ["Write more messages with no answer before you decide", "Ship, as 46 of 50 is a high share for a small model", "Add more direct messages, so that the total gets firm"], ok: 0,
      miss: {
        1: "The total comes nearly all from the direct kind. 2 messages say very little about the other one.",
        2: "More direct messages make the total say even more about that one kind, and nothing about the other.",
      },
      hint: "What is the total made of?",
      then: ["The rare kind has only 2 messages, so you know nearly nothing about it. Add more of them, and read their share alone."],
    },
    {
      id: "stop", kind: "show", title: "When can you stop reading?",
      keep: "A new kind of message can bring a new failure mode after a long quiet stretch. Read every kind, and read again after a change.",
      beats: [
        { say: "How long do you go on reading? A guide by Husain and Shankar says: until new replies bring no new failure mode.\nThat sounds clear.", pic: "A pile of replies, read one by one. A counter of new names stands still.", panel: scene("testsetStop", 0) },
        { say: `Take our replies in the order of our messages. ${EARLY.length === 4 ? "Four" : EARLY.length} modes came in the first ${EARLY.at(-1)!.reply} replies.\nThen no new one came from reply ${EARLY.at(-1)!.reply + 1} to reply ${QUIET_TO}.`, pic: `A line of ${N} replies. A mark stands where each mode came first: replies ${EARLY.map((x) => x.reply).join(", ")}. Then a long stretch with no mark up to reply ${QUIET_TO}.`, panel: scene("testsetStop", 1) },
        { say: `Then ${LATE[0]!.name} came at reply ${LATE[0]!.reply}, and ${LAST.name} at reply ${LAST.reply}.\nAll ${n(LAST.name)} replies with a ${LAST.name} answer messages with an order. These stand at the end of our list.`, pic: `Two more marks, at replies ${LATE.map((x) => x.reply).join(" and ")}. From reply ${orderFrom} on, the messages come with an order.`, panel: scene("testsetStop", 2) },
        { say: "So a quiet stretch can end when a new kind of message comes.\nThe same guide says to read at least 100 replies. Read every kind before you stop.", pic: "Three kinds of message, each with replies that have been read. A fourth kind, not yet read, has a question mark.", panel: scene("testsetStop", 3) },
        { say: "And come back after a new prompt, a new model or a new feature.\nYour app can then fail in new ways, so read again.", pic: "Three changes, a new prompt, a new model and a new feature, each with an arrow back to reading.", panel: scene("testsetStop", 4) },
      ],
    },
    {
      id: "askstop", kind: "choice",
      ask: "You read 60 replies to messages about refunds. The last 40 brought no new mode. You have time for 40 more. Which do you read?",
      options: ["40 more about refunds, until you are sure", "40 to other things that customers ask about", "40 of the refund replies once more, more slowly"], ok: 1,
      miss: {
        0: "40 quiet replies already say much about refunds. Other topics have not been read at all.",
        2: "Slow reading can find a failure that you missed. It can’t show one of a message that you never read.",
      },
      hint: "Where can a mode hide that you have not seen?",
      then: ["A new kind of message is where a new mode is most likely. Later, take real messages in the mix in which they come."],
    },
    {
      id: "second", kind: "show", title: "Two people, one rule",
      keep: "Let a second person mark the same replies alone. Each difference points to a sentence that the rules still need.",
      beats: [
        { say: "Your domain expert owns the rules. But are they clear, or does only the expert know what they mean?\nLet a second person mark the same replies, alone.", pic: "Two people with the same pile of replies and the same rules. A screen stands between them.", panel: scene("testsetSecond", 0) },
        { say: "Each reply on which the two differ points to a gap.\nThen they talk: which part of the rule led them apart, and which sentence settles it?", pic: "One reply with a pass from one person and a fail from the other. An arrow goes to one line of the rules, and a new sentence is added there.", panel: scene("testsetSecond", 1) },
        { say: `Say they mark ${K.all} replies. Both pass ${TWO.pass}, both fail ${TWO.fail}, and they differ on ${TWO.mine + TWO.yours}.\nSo each of them passes ${TWO.mine} that the other fails.`, pic: `A table of four fields: both pass ${TWO.pass}, both fail ${TWO.fail}, only the first passes ${TWO.mine}, only the second passes ${TWO.yours}.`, panel: scene("testsetSecond", 2) },
      ],
    },
    {
      id: "kappa", kind: "show", title: "Agreement above luck",
      keep: `Kappa = (agreement − luck) ÷ (1 − luck). ${Math.round(100 * K.seen)}% agreement can be a kappa of only ${short(K.kappa)}.`,
      beats: [
        { say: `They give the same mark on ${TWO.pass} + ${TWO.fail} = ${TWO.pass + TWO.fail} of ${K.all} replies, so ${Math.round(100 * K.seen)}%.\nThis share is their [[agreement|agreement]]. It sounds high.`, pic: `The four fields. The two where the marks are the same are lit: ${TWO.pass} + ${TWO.fail} of ${K.all}.`, panel: scene("testsetKappa", 0) },
        { say: `But each of them passes ${TWO.pass + TWO.mine} of ${K.all} replies, a share of ${K.a}.\nTwo people who pass this often agree a lot by luck alone.`, pic: `For each person, a bar with ${TWO.pass + TWO.mine} passes of ${K.all}.`, panel: scene("testsetKappa", 1) },
        { say: `By luck, both pass the same reply with ${K.a} × ${K.b} = ${f2(K.bothPass)}.\nBoth fail it with ${short(1 - K.a)} × ${short(1 - K.b)} = ${f2(K.bothFail)}. Together, luck gives ${f2(K.luck)}.`, pic: `A square split by the two shares of passes. The part where both pass by luck is ${f2(K.bothPass)}, the part where both fail is ${f2(K.bothFail)}, and together ${f2(K.luck)}.`, panel: scene("testsetKappa", 2) },
        { say: `So of their ${f2(K.seen)}, only ${f2(K.seen - K.luck)} is above luck.\nThe most above luck that two people can reach is 1 − ${f2(K.luck)} = ${f2(1 - K.luck)}.`, pic: `A bar from 0 to 1, with luck up to ${f2(K.luck)}, their agreement up to ${f2(K.seen)}, and the room above luck, ${f2(1 - K.luck)}.`, panel: scene("testsetKappa", 3) },
        { say: `${f2(K.seen - K.luck)} ÷ ${f2(1 - K.luck)} = ${short(K.kappa)}. This number is [[kappa|Cohen’s kappa]].\nIt is the share of the possible agreement above luck that they reach.`, pic: `Of the room above luck, ${f2(1 - K.luck)}, the part ${f2(K.seen - K.luck)} is filled: kappa ${short(K.kappa)}.`, panel: scene("testsetKappa", 4) },
        { say: "In one line: kappa = (agreement − luck) ÷ (1 − luck).\nAt 0 the two do no better than luck, and at 1 they never differ.", pic: "The formula kappa = (agreement − luck) ÷ (1 − luck), with the numbers of the example under it, and a line from 0 to 1.", panel: scene("testsetKappa", 5) },
        { say: `Is ${short(K.kappa)} good? A paper on kappa by Mary McHugh calls such a value minimal.\nIt asks you to make the rules clearer, or to train the people who mark.`, pic: "A scale of kappa from 0 to 1 with the names of the paper: none, minimal, weak, moderate, strong, almost perfect. The value of the example stands in “minimal”.", panel: scene("testsetKappa", 6) },
        { say: `But these ${K.all} replies only show how to calculate it. They say little about two people.\nThe same paper asks for at least 30 replies.`, pic: `The ${K.all} replies next to a longer row of 30.`, panel: scene("testsetKappa", 7) },
      ],
    },
    {
      id: "askkappa", kind: "number",
      ask: `Two other people mark ${H.all} replies. Both pass ${HALF.pass}, both fail ${HALF.fail}, and each passes ${HALF.mine} that the other fails. What is their kappa?`,
      value: Number(short(H.kappa)), tolerance: 0.01,
      hint: "First find their agreement, then the share that each passes, then luck.",
      then: [`Agreement is ${HALF.pass + HALF.fail} of ${H.all}, and each passes half. Luck is 0.25 + 0.25 = ${short(H.luck)}, so kappa is ${f2(H.seen - H.luck)} ÷ ${f2(1 - H.luck)} = ${short(H.kappa)}.`, `The agreement is ${Math.round(100 * H.seen)}% again. Kappa is higher, because luck gives less here.`],
    },
    {
      id: "later", kind: "show", title: "Chats, no users, and old sets",
      keep: "Mark a chat by its goal. With no users, mix what can differ. Add cases when live failures bring new modes.",
      beats: [
        { say: "So far, each case was one message, but some customers send several. Mark such a chat once: did the customer reach their goal?\nTo test the next reply alone, keep the earlier messages fixed.", pic: "A chat of several turns with one mark for the whole chat. Below, the same earlier turns stand fixed, and only the next reply is new.", panel: scene("testsetLater", 0) },
        { say: "All of this starts from replies to read. With no users yet, write the inputs yourself.\nFirst pick what can differ: who asks, about what, and how clearly.", pic: "Three lists: who asks, about what, and how clearly, each with two or three values.", panel: scene("testsetLater", 1) },
        { say: "Say a business or one person, a refund or an error code, tidy or full of typos.\nAsk a model to write a message for each mix.", pic: "The values of the three lists are mixed into eight combinations, and a model writes one message for each.", panel: scene("testsetLater", 2) },
        { say: "Such a message is a [[synthetic-input|synthetic input]].\nIt can show how your app fails, but not how often real users will meet each failure.", pic: "Eight written messages, marked as synthetic. Their failures have names, and no counts.", panel: scene("testsetLater", 3) },
        { say: "Once users come, the set must keep up, as products and customers change.\nThe set is old when a live failure has a mode that no case has. Then read again, and add cases.", pic: "A live reply fails in a way that no card of the test set has. A new card goes into the set.", panel: scene("testsetLater", 4) },
      ],
    },
    {
      id: "asklater", kind: "choice",
      ask: "Your new app answers people who rent flats, and it has no users yet. Which inputs are more likely to find new failure modes?",
      options: ["200 messages from one request: “Write messages of tenants.”", "48 from tenants and owners, on rent and repairs, long and short", "3 long messages that you write with great care, as you know the job"], ok: 1,
      miss: {
        0: "One plain request tends to give messages of the same kind. More of them bring few new modes.",
        2: "You write what you can imagine. Those are the failures that you would test already.",
      },
      hint: "Which list reaches more kinds of message?",
      then: ["The mix reaches kinds that one plain request would seldom write. When users come, read their messages too."],
    },
    {
      id: "build", kind: "build", title: "Build the analysis", keep: "You wrote the counts, the order of repair and Cohen’s kappa.",
      task: [
        "`count_names(replies)` counts each failure mode. `share_failed(replies, kind)` gives the share of one kind that failed. `worst_first(counts, harm)` sorts the modes by count × harm.",
        "`by_luck(my_share, your_share)` and `kappa(mine, yours)` measure how two people agree.",
      ],
      given: GIVEN,
      data: ["graded_replies"],
      parts: [
        {
          title: "Count the modes",
          say: "`replies` holds one list for each reply, with the names of its failures. A reply that passed has an empty list, and some replies have two names. The inner loop adds 1 for a name. Which names of one reply must it go through?",
          code: "def count_names(replies):\n    counts = {}\n    for names in replies:\n        first_only = names[:1]\n        for name in ___:\n            counts[name] = counts.get(name, 0) + 1\n    return counts\n",
          fill: ["names"],
          python: [
            { code: "counts = {}", means: "An empty dictionary. It keeps one number for each name." },
            { code: "names[:1]", means: "A list with the first name only, or an empty list." },
            { code: "counts.get(name, 0)", means: "The number for this name so far, or 0 when the name is new." },
          ],
          tests: [
            { why: "A reply with two names counts both", call: "count_names([['not on the page'], [], ['wrong rule', 'empty promise']])", want: "{'not on the page': 1, 'wrong rule': 1, 'empty promise': 1}" },
            { why: "The same name in two replies", call: "count_names([['wrong rule'], ['wrong rule'], []])", want: "{'wrong rule': 2}" },
          ],
          hint: "Each failure of a reply has its own cause, so each one gets counted.",
        },
        {
          title: "Which kind fails most",
          say: "Now each reply also has its kind, such as `'step'`. The loop counts the replies of one kind, and those among them that failed. What is the share that failed?",
          code: "def share_failed(replies, kind):\n    of_this_kind = 0\n    failed = 0\n    for reply_kind, names in replies:\n        if reply_kind == kind:\n            of_this_kind += 1\n            if names:\n                failed += 1\n    return ___\n",
          fill: ["failed / of_this_kind"],
          python: [{ code: "if names:", means: "A list with something in it counts as true, and an empty one as false." }],
          tests: [
            { why: "1 of 2 direct replies failed", call: `share_failed(${SOME}, 'direct')`, want: "0.5" },
            { why: "3 of 4 step replies failed", call: `share_failed(${SOME}, 'step')`, want: "0.75" },
          ],
          hint: "The share is of the replies of this kind, and not of all replies.",
        },
        {
          title: "What to repair first",
          say: "`counts` says how often each mode came, and `harm` what one failure of it costs. The function gives each mode a weight, and sorts the names from the largest weight down. What is the weight?",
          code: "def worst_first(counts, harm):\n    weight = {}\n    for name in counts:\n        times = counts[name]\n        cost = harm[name]\n        weight[name] = ___\n    return sorted(weight, key=weight.get, reverse=True)\n",
          fill: ["times * cost"],
          python: [{ code: "sorted(weight, key=weight.get, reverse=True)", means: "The names, sorted by their weight, the largest first." }],
          tests: [
            { why: "The three large modes, with the harm values from before", call: THREE_CALL, want: THREE_WANT },
            { why: "A small count with much harm", call: "worst_first({'wrong rule': 10, 'empty promise': 3, 'wrong count': 6}, {'wrong rule': 1, 'empty promise': 5, 'wrong count': 3})", want: "['wrong count', 'empty promise', 'wrong rule']" },
          ],
          hint: `The empty promise got ${times("empty promise")}.`,
        },
        {
          title: "Agreement by luck",
          say: "`my_share` is the share that one person passes, and `your_share` the share of the other. The code finds how often luck makes both pass, and how often both fail. How often do they agree by luck?",
          code: "def by_luck(my_share, your_share):\n    both_pass = my_share * your_share\n    both_fail = (1 - my_share) * (1 - your_share)\n    return ___\n",
          fill: ["both_pass + both_fail"],
          tests: [
            { why: `Each passes ${K.a} of the replies`, call: `by_luck(${K.a}, ${K.b})`, want: short(K.luck) },
            { why: "Each passes half", call: "by_luck(0.5, 0.5)", want: "0.5" },
          ],
          hint: "Two people agree when both pass, and also when both fail.",
        },
        {
          title: "Kappa",
          say: "`agreement` and `share_of_passes` are ready. `seen` is the agreement of the two lists, and `luck` comes from your last part. What is kappa?",
          code: "def kappa(mine, yours):\n    seen = agreement(mine, yours)\n    luck = by_luck(share_of_passes(mine), share_of_passes(yours))\n    above_luck = seen - luck\n    most_above_luck = 1 - luck\n    return ___\n",
          fill: ["above_luck / most_above_luck"],
          tests: [
            { why: `The ${K.all} replies from before`, call: "kappa(MINE, YOURS)", want: short(K.kappa) },
            { why: "One person passes all, so it is no better than luck", call: "kappa([True] * 9 + [False], [True] * 10)", want: "0.0" },
          ],
          hint: "The agreement above luck, as a share of the most that it could be.",
        },
      ],
      play: `HARM = ${dict(HARM)}
for kind in ["direct", "step", "none"]:
    print(kind, "failed:", round(100 * share_failed(graded_replies, kind)), "of 100")
counts = count_names([names for kind, names in graded_replies])
for name in worst_first(counts, HARM):
    print(name, counts[name], "x", HARM[name])
print("agreement", agreement(MINE, YOURS), "kappa", round(kappa(MINE, YOURS), 3))`,
      tries: {
        say: "Change one thing and run it. A press puts the line last.",
        lines: [
          { name: "a promise costs little", code: `HARM = ${dict({ ...HARM, "empty promise": 1 })}\nprint(worst_first(count_names([names for kind, names in graded_replies]), HARM))` },
          { name: "a person who passes all", code: `print(agreement(MINE, [True] * ${K.all}), round(kappa(MINE, [True] * ${K.all}), 3))` },
          { name: "you and yourself", code: "print(agreement(MINE, MINE), kappa(MINE, MINE))" },
        ],
      },
      starter: "def count_names(replies):\n    # how often each name comes\n    return {}\n\ndef share_failed(replies, kind):\n    # the share of one kind that failed\n    return 0\n\ndef worst_first(counts, harm):\n    # the names, by count × harm\n    return list(counts)\n\ndef by_luck(my_share, your_share):\n    # agreement by luck\n    return 0\n\ndef kappa(mine, yours):\n    # agreement above luck\n    return 0\n",
      tests: [
        { why: "A reply with two names counts both", call: "count_names([['not on the page'], [], ['wrong rule', 'empty promise']])", want: "{'not on the page': 1, 'wrong rule': 1, 'empty promise': 1}" },
        { why: "3 of 4 step replies failed", call: `share_failed(${SOME}, 'step')`, want: "0.75" },
        { why: "The three large modes by count × harm", call: THREE_CALL, want: THREE_WANT },
        { why: "Each passes half", call: "by_luck(0.5, 0.5)", want: "0.5" },
        { why: `The ${K.all} replies from before`, call: "kappa(MINE, YOURS)", want: short(K.kappa) },
        { why: "One person passes all", call: "kappa([True] * 9 + [False], [True] * 10)", want: "0.0" },
      ],
      hints: [
        "Count each name of each reply. Divide the failed replies of one kind by all replies of that kind.",
        "A weight is count × harm. Agreement by luck holds both passing and both failing.",
        "`names`, `failed / of_this_kind`, `times * cost`, `both_pass + both_fail` and `above_luck / most_above_luck`.",
      ],
      solution: "def count_names(replies):\n    counts = {}\n    for names in replies:\n        for name in names:\n            counts[name] = counts.get(name, 0) + 1\n    return counts\n\ndef share_failed(replies, kind):\n    of_this_kind = 0\n    failed = 0\n    for reply_kind, names in replies:\n        if reply_kind == kind:\n            of_this_kind += 1\n            if names:\n                failed += 1\n    return failed / of_this_kind\n\ndef worst_first(counts, harm):\n    weight = {}\n    for name in counts:\n        weight[name] = counts[name] * harm[name]\n    return sorted(weight, key=weight.get, reverse=True)\n\ndef by_luck(my_share, your_share):\n    both_pass = my_share * your_share\n    both_fail = (1 - my_share) * (1 - your_share)\n    return both_pass + both_fail\n\ndef kappa(mine, yours):\n    seen = agreement(mine, yours)\n    luck = by_luck(share_of_passes(mine), share_of_passes(yours))\n    return (seen - luck) / (1 - luck)\n",
      then: [
        `These are our ${N} graded replies: direct failed ${pct("direct")} of 100, step ${pct("step")} and none ${pct("none")}.`,
        "Press “a person who passes all”. They still agree with you on 80%, and their kappa is 0. So agreement alone can look good when a person has checked nothing.",
      ],
    },
  ],
  links: [
    { title: "Error analysis", from: "Langfuse Academy", url: "https://langfuse.com/academy/monitoring/error-analysis", type: "Article", level: "Easy", length: "10 min", why: "The same steps, shown with a tool.", part: "“What error analysis is”", ask: "Why do you name failures in your own words?" },
    { title: "Why is error analysis so important?", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/#q-why-is-error-analysis-so-important-in-llm-evals-and-how-is-it-performed", type: "Article", level: "Medium", length: "10 min", why: "Open notes, grouping, counts and when to stop, from people who teach it.", part: "This question and its answer", ask: "Who writes the first notes, a person or a model?" },
    { title: "Demystifying evals for AI agents", from: "Anthropic", url: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents", type: "Article", level: "Medium", length: "15 min", why: "How to turn failures into tasks for a test set, here for agents that take many steps.", part: "The steps under “Collect tasks for the initial eval dataset”", ask: "What makes a task good enough to test with?" },
    { title: "Interrater reliability: the kappa statistic", from: "Mary McHugh", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3900052/", type: "Paper", level: "Hard", length: "20 min", why: "Kappa in full, with its limits.", part: "“Cohen’s kappa” and what follows it", ask: "Which values of kappa are too low to trust?" },
  ],
  sources: [
    { title: "LLM evals: everything you need to know", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/", year: 2026, backs: "Read and note failures, group and count them, read at least 100, and give one expert the last word." },
    { title: "Demystifying evals for AI agents", from: "Anthropic", url: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents", year: 2026, backs: "20 to 50 tasks from real failures are a good start, and two experts should reach the same verdict." },
    { title: "Error analysis", from: "Langfuse Academy", url: "https://langfuse.com/academy/monitoring/error-analysis", year: 2026, backs: "Name failures in your own words, and let the groups come from your notes." },
    { title: "Interrater reliability: the kappa statistic", from: "Mary McHugh, Biochemia Medica", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3900052/", year: 2012, backs: "Plain agreement ignores luck, and a study of kappa needs at least 30 cases." },
  ],
};
