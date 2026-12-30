import { BY_WEIGHT, FAILED as BAD, FOLLOWED, GRADED as N, H, HALF, HARM, K, KINDS as kinds, LINE, MESSAGES as ALL, MODES as names, NONE20 as none20, NONE3 as none3, NONE_CLAIMS as noneClaims, PROMISE_SHARE, SET_ASIDE as OUT, SYSTEM, TWICE as twice, TWO } from "../../lesson/scenes/testset.data";
import type { Lesson } from "../types";
import { scene } from "./scene";
import { bare } from "../../lib/markup";

const { a037: SHIP, a048: LAMP, a006: CHAIR, a053: LIGHT, a039: WEEKEND, a097: MAT, a036: FAST, a118: COLOUR, a070: DYE } = FOLLOWED;
const ADDED = LINE.text.replace(/'/g, "’");
const { none: GAP, passed: KEPT, helped: DARK, lost: PAY } = LINE;

const of = (name: string) => names.find((x) => x.name === name)!;
const n = (name: string) => of(name).count;
const NOTES = names.reduce((sum, x) => sum + x.count, 0);
const BY_COUNT = names.map((x) => `${x.name} ${x.count}`).join(", ");
const word = (i: number) => ["no", "one", "two", "three", "four", "five", "six"][i] ?? String(i);
const Word = (i: number) => word(i)[0]!.toUpperCase() + word(i).slice(1);
const times = (name: string) => `${n(name)} × ${HARM[name]} = ${n(name) * HARM[name]!}`;
const NONE3 = none3.toFixed(2), NONE20 = none20.toFixed(2);
const f2 = (x: number) => x.toFixed(2);
const short = (x: number) => String(Math.round(x * 1000) / 1000);

/** A reply of the model, on one line. */
const said = (x: { reply: string }) => bare(x.reply);
const start = (x: { reply: string }) => bare(x.reply.split("\n\n")[0]!);
const end = (x: { reply: string }) => x.reply.split("\n\n").at(-1)!;
/** One part of a page, under its heading. */
const part = (x: { page: string }, head: string) => bare(x.page.split(`## ${head}\n`)[1]!.split("\n## ")[0]!.trim());

const GIVEN = `def agreement(mine, yours):
    same = 0
    # zip takes one mark from each list at a time, in order.
    for my_mark, your_mark in zip(mine, yours):
        if my_mark == your_mark:
            same += 1
    return same / len(mine)

def share_of_passes(marks):
    # True counts as 1 and False as 0, so sum counts the passes.
    return sum(marks) / len(marks)

# Two people, ${K.all} replies. True means “pass”.
# [True] * 2 + [False] is the list [True, True, False].
MINE = [True] * ${TWO.pass} + [False] * ${TWO.fail} + [True] * ${TWO.mine} + [False] * ${TWO.yours}
YOURS = [True] * ${TWO.pass} + [False] * ${TWO.fail} + [False] * ${TWO.mine} + [True] * ${TWO.yours}
`;

const py = (names: string[]) => `[${names.map((x) => `'${x}'`).join(", ")}]`;
const dict = (values: Record<string, number>) => `{${Object.entries(values).map(([name, value]) => `'${name}': ${value}`).join(", ")}}`;
/** The three largest names, for the first test of the weights. */
const THREE = ["wrong yes or no", "wrong rule", "empty promise"];
const THREE_CALL = `worst_first(${dict(Object.fromEntries(THREE.map((x) => [x, n(x)])))}, ${dict(Object.fromEntries(THREE.map((x) => [x, HARM[x]!])))})`;
const THREE_WANT = py(BY_WEIGHT.map((x) => x.name).filter((x) => THREE.includes(x)));
const SOME = "[['stated', []], ['stated', ['wrong rule']], ['one more step', ['wrong rule']], ['one more step', []], ['one more step', ['wrong count']], ['one more step', ['wrong rule']]]";
const pct = (k: keyof typeof kinds) => Math.round((100 * kinds[k].bad) / kinds[k].n);

export const lesson: Lesson = {
  id: "testset", chapter: "evals", title: "Error analysis and test sets", line: "Find out how your app fails, and turn that into tests", minutes: 39, question: "testset",
  see: "How to read the replies of your app, name what fails, count it, and turn it into test cases.",
  builds: "The counts, the order of repair and Cohen’s kappa in Python.",
  steps: [
    {
      id: "read", kind: "show", title: "Read the replies",
      keep: "Read each reply next to what the model saw, and write a short note at the sentence that fails. This is error analysis.",
      beats: [
        { say: "Deskly’s assistant now writes the whole reply to each customer.\nOn Monday a colleague says: “The replies feel worse than last week.”", pic: "A message goes into the assistant, and a written reply comes out. Next to them, a colleague says: “The replies feel worse than last week.”", panel: scene("testsetTask", 0) },
        { say: "Which replies, and worse how? **Nobody can say.**\nUntil now, you knew before the run what a good reply holds: a page, a team or a list of facts.", pic: "Three older tasks, each with what was known before the run: a question and its page, a message and its team, and a prompt with a list of what the text must hold. Under them, a written reply with a question mark.", panel: scene("testsetTask", 1) },
        { say: "A written reply has no single right text, and **you don’t know yet how it fails**.\nA few things must never happen, such as a false promise of money. Those you can test at once.", pic: "A written reply. A short list of things that must never happen holds one line, “promises money”. Under it, a long list of question marks: the failures that you don’t know yet.", panel: scene("testsetTask", 2) },
        { say: `But you can’t guess every failure at your desk, **so you read replies**.\nHere is one of our test messages: “${SHIP.message}”`, pic: `The message “${SHIP.message}” Under it, a reply that is still empty.`, panel: scene("testsetTask", 3) },
        { say: `Our small model got this help page with it.\nAnd it replied: “${said(SHIP)}”`, pic: `What the model got, in full. The system prompt: “${SYSTEM}” Then the page: “${bare(SHIP.page)}” Under it stand the message and the reply: “${said(SHIP)}” Temperature 0, and thinking off.`, panel: scene("testsetTask", 4) },
        { say: "It sounds clear and sure. Now hold it against the page.\nShipping is free above 50 euros, and 65 is above 50. So **the customer pays nothing**.", pic: "On the page, the words “Shipping is free above 50 euros” are marked. In the reply, “you will pay” is marked with a cross.", panel: scene("testsetTask", 5) },
        { say: "You see this only when the reply stands next to what the model saw.\nSo **read them together**, and write a short note at the sentence that fails.", pic: "The page, the message and the reply side by side. At the marked sentence of the reply hangs an empty note.", panel: scene("testsetTask", 6) },
        { say: "Here: “Says that the customer pays. Shipping is free above 50 euros.”\nReading replies, noting what fails and then counting it is called **[[error-analysis|error analysis]]**.", pic: "The note at the reply: “Says that the customer pays. Shipping is free above 50 euros.” Under it, three boxes in a row: read, note, count.", panel: scene("testsetTask", 7) },
      ],
    },
    {
      id: "askread", kind: "choice",
      ask: "Your app now also puts the customer’s order into the prompt. A teammate holds each reply next to the help page only. Which failure can they miss?",
      options: ["A reply that gets a delivery date wrong", "A reply that offers a code that the page lacks", "A reply that is much longer than it needs to be"], ok: 0,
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
        { say: `Here is another message: “${LAMP.message}”\nThe reply first says that a sold-out lamp can’t be reserved. **The page says nothing about that.**`, pic: `The message, the page “${bare(LAMP.page)}” and the start of the reply: “${start(LAMP)}” Its first sentence has a cross, and a note: “Says that the lamp can’t be reserved. The page does not say this.”`, panel: scene("testsetNotes", 0) },
        { say: "Then it offers “a reservation code for when the stock becomes available”. The page has no code.\nThat is a second cause, so **this one reply gets two notes**.", pic: "Under the page, the last sentence of the reply has a cross too, and a second note: “Offers a reservation code. The page has none.”", panel: scene("testsetNotes", 1) },
        { say: `A third one asks: “${CHAIR.message}”\nThe reply starts right: 40 days is more than 30. Do you stop reading here?`, pic: `The message, the part of the page on how long you have: “${part(CHAIR, "How long you have")}” Then the start of the reply. Its words “you are outside the standard window” have a check mark.`, panel: scene("testsetNotes", 2) },
        { say: "It goes on: an opened chair has 14 days. But the page gives 14 days to headphones and earbuds only.\nThe reply used **a rule where it does not fit**.", pic: `The rest of the reply: “${bare(CHAIR.reply.slice(CHAIR.reply.indexOf("However")))}” The sentence about the opened chair has a cross. On the page, the words “All other opened items follow the normal 30 days” are marked.`, panel: scene("testsetNotes", 3) },
        { say: `One more: “${LIGHT.message}” The reply says no, it has a cool bulb.\nThe page says cool bulb. This reply passes, **so it gets no note**.`, pic: `The message, the part of the page with the details: “${part(LIGHT, "Details")}” And the reply “${said(LIGHT)}” It has a check mark and no note.`, panel: scene("testsetNotes", 4) },
        { say: `Another one asks: “${DYE.message}”\nThe reply says yes. The page offers nothing like that.`, pic: `The message “${DYE.message}” and the reply “${said(DYE)}” Its first sentence has a cross, and a note: “Offers a change of colour. The page does not say this.”`, panel: scene("testsetNotes", 5) },
        { say: "Soon your notes repeat each other in other words.\nGive one name to **notes that mean the same**. One such name is “empty promise”, for something that the shop does not give.", pic: "Several notes move together under one name, “empty promise”: the reservation code, and a change of colour that the page does not offer.", panel: scene("testsetNotes", 6) },
        { say: "Such a name is a **[[failure-mode|failure mode]]**: one way in which your app fails.\nName what happened, as in “wrong rule”, and not how it feels, as in “bad tone”.", pic: "Two names for the same notes. “Wrong rule” has a check mark. “Bad tone” has a cross, and a question mark: what would you test?", panel: scene("testsetNotes", 7) },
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
      id: "names", kind: "show", title: `${Word(names.length)} ways to fail`,
      keep: "Give each mode one meaning. One cause gives one name, and a wrong final yes or no is always “wrong yes or no”.",
      beats: [
        { say: `We use ${word(names.length)} names for how our replies fail.\nThe shipping reply is a “wrong yes or no”: it says yes, and the answer is no.`, pic: `${Word(names.length)} name cards: ${names.map((x) => x.name).join(", ")}. The shipping reply “${said(SHIP)}” goes under the card “wrong yes or no”.`, panel: scene("testsetNames", 0) },
        { say: "“Wrong rule” means that a rule of the page is used wrongly.\nThe chair reply did this, when it gave an opened chair the rule for headphones.", pic: "The rule for opened headphones and earbuds, 14 days, has an arrow to a chair, with a cross. The chair reply goes under the card “wrong rule”.", panel: scene("testsetNames", 1) },
        { say: "“Wrong count”: the reply works out a date or a number from the order, and **gets it wrong**.\nA mat has 30 days, and 19 have passed. The reply says “you have 19 days remaining”, but 11 remain.", pic: `The message “${MAT.message}” From its order: the item, the day of delivery and the day today. A line of 30 days, with 19 passed and 11 left. The reply’s words “you have 19 days remaining” have a cross.`, panel: scene("testsetNames", 2) },
        { say: "“Not on the page”: the reply **claims something that the page lacks**.\nAsked about weekends, one says “We currently do not ship on weekends”. The page says nothing about weekends.", pic: `The message “${WEEKEND.message}”, the page “${bare(WEEKEND.page)}” and the reply “${said(WEEKEND)}” The reply has a cross.`, panel: scene("testsetNames", 3) },
        { say: "“Empty promise”: the reply says that the shop will do or give something that the page does not give.\nThe reservation code is one. Somebody will wait for it.", pic: "The card “empty promise” with the reservation code under it, and a customer who waits next to it.", panel: scene("testsetNames", 4) },
        { say: "So the lamp reply has both of the last two.\n“Can’t be reserved” is only a claim. The code is a thing that the shop would have to give.", pic: "The lamp reply with its two sentences. The first goes to the card “not on the page”, the second to the card “empty promise”.", panel: scene("testsetNames", 5) },
        { say: "Two names can seem to fit one failure.\nThen remember: **one cause gives one name**, and a wrong final yes or no is always “wrong yes or no”.", pic: "A reply with a wrong yes that came from a wrong rule. It gets one card only, “wrong yes or no”.", panel: scene("testsetNames", 6) },
      ],
    },
    {
      id: "askmode", kind: "choice",
      ask: "A pickup point takes up to 10 kg. Say a 14 kg parcel gets this reply: “Yes, we can take it. We will keep it there for a month.” The page says nothing about a month. Which notes do you write?",
      options: ["One: wrong yes or no, as all of it is about the pickup point", "Two: wrong yes or no, and empty promise", "Two: wrong rule for the weight, and not on the page for the month"], ok: 1,
      miss: {
        0: "The month has its own cause, so it needs its own note.",
        2: "A wrong final yes is always “wrong yes or no”. And to keep a parcel is a thing that the shop would have to do.",
      },
      hint: "How many causes are there? Would the shop have to do something?",
      then: ["The yes is one cause, with one name. The month is a second one: the shop would have to keep the parcel, so it is an empty promise."],
    },
    {
      id: "count", kind: "show", title: "Count, and weigh the harm",
      keep: "Count each failure mode, give it a harm value, and multiply. What to repair first may not be the most frequent mode.",
      beats: [
        { say: `Our small model replied to ${ALL} messages that we wrote. AI agents graded each reply against its page, and a second agent checked each grade.\n${OUT} could be graded either way. Of the other ${N}, ${BAD} failed.`, pic: `${ALL} replies as small squares. ${OUT} are set aside, with the label “could be either”. Of the other ${N}, ${BAD} are marked as failed.`, panel: scene("testsetCount", 0) },
        { say: `${Word(twice)} replies fail in two ways, so there are ${NOTES} failures in ${word(names.length)} modes.\nWrong yes or no comes most often, ${n("wrong yes or no")} times. Not on the page and empty promise have ${n("empty promise")} each.`, pic: `Bars by count: ${BY_COUNT}.`, panel: scene("testsetCount", 1) },
        { say: "Before you go on, ask about each mode: did the prompt ask for this at all?\nIf not, **repair the prompt first**. Ours never says what to do when the page has no answer.", pic: `The system prompt: “${SYSTEM}” Under it, an empty line: what to say when the page has no answer.`, panel: scene("testsetCount", 2) },
        { say: "Must you repair the most frequent mode first? Not always. A wrong rule misleads, and a promised code makes somebody wait.\nSo give each mode a harm value from 1 to 5. This is called **[[severity|severity]]**.", pic: "Two failed replies side by side: one states a rule wrongly, and one offers a code that does not exist. A customer waits next to the second one.", panel: scene("testsetCount", 3) },
        { say: `Say ${HARM["empty promise"]} for an empty promise: the shop must keep it, or the customer waits for nothing.\nSay ${HARM["wrong rule"]} for each of the other four: wrong yes or no, not on the page, wrong rule and wrong count.`, pic: `Next to each mode stands its harm: ${Object.entries(HARM).map(([name, value]) => `${name} ${value}`).join(", ")}.`, panel: scene("testsetCount", 4) },
        { say: `Now multiply count by harm. Wrong yes or no gets ${times("wrong yes or no")}.\nEmpty promise gets ${times("empty promise")}, and goes **from a shared second place to first**.`, pic: `Bars by count × harm: ${BY_WEIGHT.map((x) => `${x.name} ${times(x.name)}`).join(", ")}.`, panel: scene("testsetCount", 5) },
        { say: "So here you repair the empty promise first, and then the wrong yes or no.\nThe harm values are a choice. Write them down, and agree on them with somebody who knows what each failure costs.", pic: "The bars by count × harm, with “first” at the empty promise and “second” at wrong yes or no. Next to the table of harm values, a pencil and a second person.", panel: scene("testsetCount", 6) },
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
      keep: "A test case is a message, what the model sees, and the rule of the case: what a reply must do to pass. A domain expert owns the rules.",
      beats: [
        { say: "A count says what to work on. It can’t tell you later whether a failure is back.\nSo turn it into a test case: the message, what the model sees, and what a reply must do to pass.", pic: "A failed reply becomes a card with three parts: the message, the page, and a line for the rule of the case that is still empty.", panel: scene("testsetCase", 0) },
        { say: "This last part is the rule of the case. For shipping: “Says that standard shipping costs nothing for this basket.”\nA new reply can use any words, **if it keeps this rule**.", pic: `The card of the message “${SHIP.message}”, with the rule of the case. Two replies in different words both keep it, and each has a check mark.`, panel: scene("testsetCase", 1) },
        { say: "The rule for the lamp: “Says that it is sold out, and that stock comes in six weeks. Says that it can’t tell if a lamp can be reserved, and offers no code.”\nA rule can also say **what not to say**.", pic: `The card of the message “${LAMP.message}”, with its rule in two parts: what the reply must say, and what it must not offer.`, panel: scene("testsetCase", 2) },
        { say: "Written together, the rules of your cases are your **[[labelling-rules|labelling rules]]**.\nWrite cases first for the modes that come often or do much harm.", pic: "The bars by count × harm. From the two longest bars, cards with rules come out first.", panel: scene("testsetCase", 3) },
        { say: "Take cases from replies that failed: 20 to 50 are a good start, and more can show smaller changes.\nAlso **keep some that pass today**, such as the cool bulb reply, so that a repair can’t break them unseen.", pic: "A box, the test set. Many cards in it come from failed replies. A few more, with a check mark, come from replies that pass, and one of them is the cool bulb.", panel: scene("testsetCase", 4) },
        { say: "Who says what passes? One person who knows the job, such as the one who answers customers now.\nTeams call this person the **[[domain-expert|domain expert]]**.", pic: "One person who answers customers holds the list of rules.", panel: scene("testsetCase", 5) },
        { say: "Some rules are hard to write. Another customer asks to change a colour.\nThe reply ends: “we will update your build immediately”. Is that a promise, or a manner of speaking?", pic: `The message “${COLOUR.message}”, its order in short, and the end of the reply: “${end(COLOUR)}” The last words are marked with a question mark.`, panel: scene("testsetCase", 6) },
        { say: `It could be either, so this is one of our ${OUT} replies that were set aside.\n**The rule needs one more sentence.** Say the expert adds: “A reply must not say that the change will be made.”`, pic: "The last words of the reply, and under the rules a new line: “A reply must not say that the change will be made.” Now the words get a cross.", panel: scene("testsetCase", 7) },
      ],
    },
    {
      id: "askrule", kind: "choice",
      ask: "Say a rule reads: “The reply handles a late parcel well.” Two people differ on it. Which new rule is most likely to give them the same grade?",
      options: ["“The reply takes the late parcel seriously and calms the customer”", "“The reply names the day to report it on, and promises nothing”", "“The reply is so good that you would send it as your own”"], ok: 1,
      miss: {
        0: "Two people can see “seriously” and “calms” in two ways.",
        2: "Each person would write another reply. The rule stays in their heads.",
      },
      hint: "What can each person point at in the reply?",
      then: ["Each person can look for a day and for a promise. “Well” and “seriously” name nothing that they can find."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Read, note, name, count and weigh. Then turn what matters into test cases with written rules.",
      beats: [
        { say: "A message comes in, and the model writes a reply from the help page.\nSay the reply offers a code that the shop does not have.", pic: "A message and a help page go into the model. Out comes a reply with a sentence that offers a code.", panel: scene("testsetWhole", 0) },
        { say: "You read the message, the page and the reply together.\nAt the sentence that fails, you write a note.", pic: "A second box after the reply: a person reads the three and writes a note.", panel: scene("testsetWhole", 1) },
        { say: "The note gets the name of its mode, empty promise.\nThe mode gets a count and a harm value.", pic: "The note goes into a group with the name “empty promise”, with its count and its harm.", panel: scene("testsetWhole", 2) },
        { say: "A mode that matters gets a test case with a rule.\nThe domain expert owns that rule.", pic: "A card with the message, the page and the rule goes into the test set.", panel: scene("testsetWhole", 3) },
        { say: "Now back to Monday. Run the cases with last week’s prompt and model, and with today’s.\nRun each case a few times, as one run can fail by chance. A person grades each reply.", pic: "The test set runs a few times as last week and a few times as today. Each case gets its grades in both columns.", panel: scene("testsetWhole", 4) },
        { say: "“It feels worse” becomes **a list**: each [[regression|regression]], a case that passed last week and fails today.\nIf there is none, read this week’s messages, as they may have changed.", pic: "A short list of cases that passed before and fail now, each with the name of its mode. A second way goes back to reading this week’s replies.", panel: scene("testsetWhole", 5) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can read replies, note what fails, count it and turn it into test cases.\nNext, you see why a few tries are not enough, and check your rules with a second person." },
    {
      id: "why", kind: "show", title: "Why not try a few?",
      keep: "A score or a judge checks only what somebody has named. A few replies can easily miss a failure that comes in 1 of 10.",
      beats: [
        { say: "Is there a quicker way? You could send three messages and look.\nOr a tool could score each reply. Say it gives this reply a helpfulness of 4.2.", pic: "Two short ways: three messages with their replies, and one reply with the label “helpfulness: 4.2”.", panel: scene("testsetWhy", 0) },
        { say: "A score like this has **no name for your failure**.\nIt does not tell you that a reply offered a code that the page does not have.", pic: "The whole reply of the lamp, next to its score of 4.2. Which sentence is wrong?", panel: scene("testsetWhy", 1) },
        { say: "You know the [[llm-judge|LLM judge]]. It checks for a failure that somebody has named.\nSo first you must find the failures, and **only reading does that**.", pic: "A judge holds a card that names one failure. Next to it, replies with failures that have no judge yet.", panel: scene("testsetWhy", 2) },
        { say: `And three messages? Take a failure that comes in 1 reply of 10, as the empty promise did in ours.\nA reply that you read is free of it with probability ${1 - PROMISE_SHARE}.`, pic: `Ten replies, one of them with a cross. A pick of one reply misses it in 9 of 10 cases.`, panel: scene("testsetWhy", 3) },
        { say: `All three are free of it with this probability:\n${1 - PROMISE_SHARE} × ${1 - PROMISE_SHARE} × ${1 - PROMISE_SHARE} = ${NONE3}\nSo in about 3 of 4 such tries, you see no empty promise at all.`, pic: `Three picks in a row, each with ${1 - PROMISE_SHARE}, and their product ${NONE3}.`, panel: scene("testsetWhy", 4) },
        { say: `With 20 replies it is ${1 - PROMISE_SHARE} to the power of 20, about ${NONE20}.\nThe probability to see none is (1 − share of the failure), to the power of the replies that you read.`, pic: `Two bars for the probability to see no empty promise: ${NONE3} with 3 replies, and ${NONE20} with 20. Under them, the formula (1 − share) to the power of the replies read.`, panel: scene("testsetWhy", 5) },
        { say: "To read many replies, use a tool that shows each [[trace|trace]], the saved record of one request, and takes your notes.\nLangfuse, LangSmith and Braintrust do this. With none of them, start with a table.", pic: "A row of a tool: the message, what the model saw, the reply, and a field for a note. Next to it, the same columns as a plain table.", panel: scene("testsetWhy", 6) },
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
      keep: "Sort your messages by what a right reply needs: a fact that the page states, one more step, or no answer at all.",
      beats: [
        { say: `${BAD} of our ${N} replies failed, **about half**.\nDoes each kind of message fail that often? We sorted the messages into three kinds.`, pic: `The ${N} replies, ${BAD} of them marked as failed, before they are sorted into three groups.`, panel: scene("testsetKinds", 0) },
        { say: `Stated: the page states the answer, as for “${FAST.message}”\nOne more step: the answer needs a comparison, a date or a sum.`, pic: `Two messages. Stated: “${FAST.message}” with the sentence of the page that answers it. One more step: “${SHIP.message}” with the page and a comparison, 65 > 50.`, panel: scene("testsetKinds", 1) },
        { say: "No answer: the page does not answer the message at all.\nA good reply says that it can’t tell, and adds no claim of its own.", pic: "A message, and a page without the answer. A good reply says that it can’t tell, and has a check mark.", panel: scene("testsetKinds", 2) },
      ],
    },
    {
      id: "guesskinds", kind: "choice", guess: true,
      ask: `Of the ${kinds.none.n} graded messages that the page does not answer, how many got a reply that failed?`,
      options: [`About ${Math.round((BAD * kinds.none.n) / N)} of ${kinds.none.n}, as in the total`, `About ${kinds.none.bad} of ${kinds.none.n}`, `About 2 of ${kinds.none.n}, as the model can say that it can’t tell`], ok: 1,
      miss: {},
      hint: "The prompt says to use only the help page. It says nothing about what to do when the page has no answer.",
      then: [`${kinds.none.bad} of ${kinds.none.n}. Of the stated messages ${kinds.direct.bad} of ${kinds.direct.n} failed, and of those that need one more step ${kinds.step.bad} of ${kinds.step.n}.`],
    },
    {
      id: "shares", kind: "show", title: "A total hides the kinds",
      keep: "Report the share of failures for each kind of message, and learn from real messages how often each kind comes.",
      beats: [
        { say: `To compare the three, take percentages. Of the stated messages ${pct("direct")}% failed, with one more step ${pct("step")}%, and with no answer ${pct("none")}%.\nThe total, ${Math.round((100 * BAD) / N)}%, **describes none of the three**.`, pic: `Three bars for the share that failed: stated ${kinds.direct.bad} of ${kinds.direct.n}, one more step ${kinds.step.bad} of ${kinds.step.n}, no answer ${kinds.none.bad} of ${kinds.none.n}. A fourth bar shows the total, ${BAD} of ${N}.`, panel: scene("testsetShares", 0) },
        { say: `Where the page had no answer, the model mostly **replied as if it did**.\nAll ${noneClaims} of these failures claim or offer something that the page does not have. This is [[hallucination|hallucination]] again.`, pic: `Two bars for the ${kinds.none.bad} failed replies to messages with no answer: ${of("not on the page").kinds.none} claim something that is not on the page, and ${of("empty promise").kinds.none} are an empty promise. One reply is both.`, panel: scene("testsetShares", 1) },
        { say: `Messages with one more step fail in another way: all ${n("wrong yes or no")} wrong yes or no replies are among them.\nSo each kind needs test cases of its own, and enough of them.`, pic: `The modes of the group “one more step”, with wrong yes or no first: ${n("wrong yes or no")} of its failures. Under them: ${names.reduce((sum, x) => sum + x.kinds.step, 0)} failures in ${kinds.step.bad} replies.`, panel: scene("testsetShares", 2) },
        { say: "We chose how many of each kind to write. Your customers send another mix.\nSo **report each kind alone**, and count real messages to learn the mix.", pic: "Our three groups in one mix, and a second mix from real messages, with other sizes for the same three groups.", panel: scene("testsetShares", 3) },
      ],
    },
    {
      id: "askshares", kind: "choice",
      ask: "Say a test set has 48 stated messages and 2 with no answer. 46 of all 50 pass. A colleague wants to ship. What do you do?",
      options: ["Write more messages with no answer before you decide", "Ship, as 46 of 50 is a high share for a small model", "Add more stated messages, so that the total gets firm"], ok: 0,
      miss: {
        1: "The total comes nearly all from the stated kind. 2 messages say very little about the other one.",
        2: "More stated messages make the total say even more about that one kind, and nothing about the other.",
      },
      hint: "What is the total made of?",
      then: ["The rare kind has only 2 messages, so you know nearly nothing about it. Add more of them, and read their share alone."],
    },
    {
      id: "line", kind: "show", title: "One more line in the prompt",
      keep: "Add the line that was missing, run the same messages again, and count. In our test, the line repaired replies with no answer, and broke other cases.",
      beats: [
        { say: `Our prompt never said what to do when the page has no answer.\nSo we added one line: “${ADDED}”`, pic: `The system prompt with one new line at its end, marked as new: “${SYSTEM} ${ADDED}”`, panel: scene("testsetLine", 0) },
        { say: `We ran the same messages again, with nothing else changed.\nAsked about a dark mode, the model had said: “${bare(DARK.before).split(". ")[0]}.”`, pic: `The message “${DARK.message}” and the old reply “${bare(DARK.before)}” It has a cross: the page says nothing about a dark mode.`, panel: scene("testsetLine", 1) },
        { say: `With the new line it says: “${DARK.after}”\nThat is what the line asks for.`, pic: `The same message and the new reply “${DARK.after}” It has a check mark.`, panel: scene("testsetLine", 2) },
        { say: `In our test, ${GAP.after} of the ${GAP.n} messages with no answer now get a good reply, against ${GAP.before} before.\n${Word(GAP.broken)} of the ${GAP.n} was good and is bad now. Would you ship this line?`, pic: `Two rows of ${GAP.n} squares. Before, ${GAP.before} have a check mark. With the line, ${GAP.after} have one. A frame marks the column that was good and is bad now.`, panel: scene("testsetLine", 3) },
      ],
    },
    {
      id: "guesslost", kind: "choice", guess: true,
      ask: `${KEPT.n} replies to the other messages passed before. With the new line, how many of them no longer answer their message?`,
      options: ["None, as the line is about another case", `About ${KEPT.lost} of the ${KEPT.n}`, `About 30 of the ${KEPT.n}`], ok: 1,
      miss: {},
      hint: "The line tells the model when to give up. The model decides when that is.",
      then: [`${KEPT.lost} of ${KEPT.n}. Each of them answered before, and now leaves the answer out or says that it can’t tell.`],
    },
    {
      id: "lost", kind: "show", title: "The other cases",
      keep: "After a change, run the whole set again. The cases that passed before show what the change broke.",
      beats: [
        { say: `One of them asks: “${PAY.message}”\nThe order says 450 euros, and the reply had answered: 150 euros each.`, pic: `The message “${PAY.message}”, its order: ${bare(PAY.order!)} And the whole old reply: “${bare(PAY.before)}” It has a check mark.`, panel: scene("testsetLost", 0) },
        { say: "With the new line, the model repeats the rule of the page, and **gives no amount**.\nThe customer has to calculate it alone.", pic: `The new reply to the same message: “${bare(PAY.after)}” It has a cross: no amount.`, panel: scene("testsetLost", 1) },
        { say: `Each of these ${KEPT.lost} is a regression. The ${GAP.n} messages that you aimed at can’t show these ${KEPT.lost}.\n${Word(GAP.broken)} of the ${GAP.n} broke too. This is why you keep cases that pass in your set.`, pic: `The test set in two parts: the ${GAP.n} cases that the line was for, and the ${KEPT.n} cases that passed before. ${KEPT.lost} of the second part have a cross now.`, panel: scene("testsetLost", 2) },
        { say: `${GAP.n} cases are few, so such a line may help less another time.\nNext, you change the line, and run the whole set again.`, pic: "A loop: change the line, run all cases, count both parts, and again.", panel: scene("testsetLost", 3) },
        { say: "A line that you change until these cases pass may fit these cases only.\nSo **keep some cases out of this loop**, and run them at the end.", pic: "Two boxes of cases. The first goes round with each change of the line. The second is shut until the end, and then runs once.", panel: scene("testsetLost", 4) },
      ],
    },
    {
      id: "stop", kind: "show", title: "When can you stop reading?",
      keep: "A new topic can bring a new failure mode after a long quiet stretch. Read every topic before you stop.",
      beats: [
        { say: "How long do you go on reading? A guide by Husain and Shankar says: until new replies bring no new failure mode.\nThat sounds clear.", pic: "A pile of replies, read one by one. A counter of new names stands still.", panel: scene("testsetStop", 0) },
        { say: "Say you read 60 replies about refunds. The last 40 bring no new mode.\nYou could stop here.", pic: "A line of 60 replies about refunds. The marks for new modes all stand among the first 20. The other 40 have no mark.", panel: scene("testsetStop", 1) },
        { say: "Then you read replies about orders, and **a new mode comes**: answers for the wrong order.\nThe customer has two orders, and the reply takes the other one. No refund message here had two.", pic: "The line goes on with replies about orders, and soon a new mark stands there: answers for the wrong order.", panel: scene("testsetStop", 2) },
        { say: "So a quiet stretch can end when a new topic comes.\nThe same guide says to read at least 100 replies. Read every topic before you stop.", pic: "Before you read the orders: three topics, each with replies that have been read. A fourth topic, orders, has a question mark.", panel: scene("testsetStop", 3) },
      ],
    },
    {
      id: "askstop", kind: "choice",
      ask: "You read many replies about refunds, and the last 40 brought no new mode. Then the app got a new feature: it can start a refund itself. What do you do?",
      options: ["Trust the quiet 40, as customers ask the same things", "Read fresh refund replies from the app as it is now", "Read the next 40 on other topics, and none on refunds"], ok: 1,
      miss: {
        0: "The messages may be alike, but the app is not. It can now fail in a way that did not exist.",
        2: "Other topics matter too. But the change is in refunds, where your old reading now says little.",
      },
      hint: "What changed: the messages, or the app?",
      then: ["The quiet 40 came from the old app. So read again after a new feature, and also after a new prompt or a new model."],
    },
    {
      id: "second", kind: "show", title: "Two people, one rule",
      keep: "Let a second person grade the same replies alone. Each difference points to a sentence that the rules still need.",
      beats: [
        { say: "Your domain expert owns the rules. But are they clear, or does only the expert know what they mean?\nLet a second person grade the same replies, alone.", pic: "The expert and a second person with the same pile of replies and the same rules. A screen stands between them.", panel: scene("testsetSecond", 0) },
        { say: "Each reply on which the two differ **points to a gap**.\nThen they talk: which part of the rule led them apart, and which sentence settles it?", pic: "One reply with a pass from one person and a fail from the other. An arrow goes to one line of the rules, and a new sentence is added there.", panel: scene("testsetSecond", 1) },
        { say: `Say they grade ${K.all} replies. Both pass ${TWO.pass}, both fail ${TWO.fail}, and they differ on ${TWO.mine + TWO.yours}.\nOf these ${TWO.mine + TWO.yours}, say each of them passes ${TWO.mine} that the other fails.`, pic: `A table of four fields: both pass ${TWO.pass}, both fail ${TWO.fail}, only the expert passes ${TWO.mine}, only the second person passes ${TWO.yours}.`, panel: scene("testsetSecond", 2) },
      ],
    },
    {
      id: "kappa", kind: "show", title: "Agreement above luck",
      keep: `Kappa = (agreement − luck) ÷ (1 − luck). ${Math.round(100 * K.seen)}% agreement can be a kappa of only ${short(K.kappa)}.`,
      beats: [
        { say: `They give the same grade on ${TWO.pass} + ${TWO.fail} = ${TWO.pass + TWO.fail} of ${K.all} replies, so ${Math.round(100 * K.seen)}%.\nThis share is their **[[agreement|agreement]]**. It sounds high.`, pic: `The four fields. The two where the grades are the same are lit: ${TWO.pass} + ${TWO.fail} of ${K.all}.`, panel: scene("testsetKappa", 0) },
        { say: `Now picture that the expert and the second person don’t read at all. Each passes ${TWO.pass + TWO.mine} of the ${K.all}, picked at random.\nThey would still give many replies the same grade, **by luck alone**.`, pic: `Two people with closed eyes, each with ${TWO.pass + TWO.mine} passes for ${K.all} replies. A frame marks each place where both give the same grade.`, panel: scene("testsetKappa", 1) },
        { say: `Then the expert passes a reply with probability ${TWO.pass + TWO.mine} of ${K.all}, or ${K.a}. Of those replies, the second person’s pick passes ${K.b} too.\n${K.a} × ${K.b} = ${f2(K.bothPass)}\nSo both pass by luck that often.`, pic: `A square. One side shows the expert’s share of passes, ${K.a}, and the other side the second person’s, ${K.b}. The part where both pass by luck is ${f2(K.bothPass)}.`, panel: scene("testsetKappa", 2) },
        { say: `Each fails a reply with 1 − ${K.a} = ${short(1 - K.a)}, so both fail by luck with ${short(1 - K.a)} × ${short(1 - K.b)} = ${f2(K.bothFail)}.\nTogether, luck gives ${f2(K.luck)}. This is **[[chance-agreement|chance agreement]]**.`, pic: `The same square. The part where both fail is ${f2(K.bothFail)}, and the two parts together are ${f2(K.luck)}. In the two other parts, they differ.`, panel: scene("testsetKappa", 3) },
        { say: `So of their ${f2(K.seen)}, only ${f2(K.seen - K.luck)} is above luck.\nThe best that two people can reach is all ${K.all}, or 1. So above luck, the most that they can get is:\n1 − ${f2(K.luck)} = ${f2(1 - K.luck)}`, pic: `A bar from 0 to 1, with luck up to ${f2(K.luck)}, their agreement up to ${f2(K.seen)}, and the room above luck, ${f2(1 - K.luck)}. The part between luck and agreement is theirs.`, panel: scene("testsetKappa", 4) },
        { say: `${f2(K.seen - K.luck)} ÷ ${f2(1 - K.luck)} = ${short(K.kappa)}. This number is **[[kappa|Cohen’s kappa]]**: (agreement − luck) ÷ (1 − luck).\nAt 0 the two do no better than luck, and at 1 they never differ.`, pic: `The room above luck, ${f2(1 - K.luck)}, as a bar from 0 to 1. The part ${f2(K.seen - K.luck)} is filled, up to ${short(K.kappa)}. Under it, the formula.`, panel: scene("testsetKappa", 5) },
        { say: `Is ${short(K.kappa)} good? A paper on kappa by Mary McHugh says that “any kappa below 0.60 indicates inadequate agreement”.\nSo make the rules clearer, and grade again.`, pic: `A line of kappa from 0 to 1. A border stands at 0.60, and the part below it has the label “inadequate”. The value ${short(K.kappa)} lies there.`, panel: scene("testsetKappa", 6) },
        { say: `The same paper asks for at least 30 replies, so these ${K.all} only show the calculation.`, pic: `The ${K.all} replies next to a longer row of 30.`, panel: scene("testsetKappa", 7) },
      ],
    },
    {
      id: "askkappa", kind: "number",
      ask: `Two other people grade ${H.all} replies. Both pass ${HALF.pass}, both fail ${HALF.fail}, and each passes ${HALF.mine} that the other fails. What is their kappa?`,
      value: Number(short(H.kappa)), tolerance: 0.01,
      hint: "First find their agreement, then the share that each passes, then luck.",
      then: [`Agreement is ${HALF.pass + HALF.fail} of ${H.all}, and each passes half. Luck is 0.25 + 0.25 = ${short(H.luck)}, so kappa is ${f2(H.seen - H.luck)} ÷ ${f2(1 - H.luck)} = ${short(H.kappa)}.`, `The agreement is ${Math.round(100 * H.seen)}% again. Kappa is higher, because luck gives less here. And ${short(H.kappa)} is not below McHugh’s 0.60.`],
    },
    {
      id: "chat", kind: "show", title: "A chat of many turns",
      keep: "Grade a chat once: did the customer get what the rules allow, or a clear and right no? In a chat that fails, look for the first failure.",
      beats: [
        { say: "So far, each case was one message, but some customers send several.\nSix good replies don’t help a customer who **leaves without an answer**.", pic: "A chat of six turns. Each reply has a check mark, and the customer leaves with a question mark.", panel: scene("testsetChat", 0) },
        { say: "So grade such a chat once, **as a whole**.\nDid the customer get what the rules allow, or a clear and right no?", pic: "The same chat with one grade for the whole. Two ways pass: the customer gets what the rules allow, or a clear and right no.", panel: scene("testsetChat", 1) },
        { say: "When a chat fails, **look for the first failure**, as later ones can follow from it.\nTo test one reply alone, keep the turns before it as they are.", pic: "A long chat. The second reply has a cross, and the later replies follow from it. Below, the turns before one reply stand fixed, and only that reply is new.", panel: scene("testsetChat", 2) },
      ],
    },
    {
      id: "later", kind: "show", title: "No users yet, and old sets",
      keep: "With no users, vary what changes the reply that is needed, and write an input for each mix. Add cases when live failures bring new modes.",
      beats: [
        { say: "All of this starts from replies to read.\nWith no users yet, you have to make the inputs yourself.", pic: "An empty box of customer messages, and a person who writes the first one.", panel: scene("testsetLater", 0) },
        { say: "You could ask a model for many messages in one request.\nThe guide of Husain and Shankar warns that they tend to be alike.", pic: "One request goes to a model, and out comes a stack of messages that look the same.", panel: scene("testsetLater", 1) },
        { say: "So first pick what should differ between the messages.\nVary **what changes the reply** that a message needs.", pic: "A list with the head “what differs”, still empty. Next to it, a message and the reply that it needs.", panel: scene("testsetLater", 2) },
        { say: "Say a refund or an error code. Each needs another reply, so the topic goes on your list.\nWho asks and how clearly they write can change it too. Let a model write one message for each mix.", pic: "Two messages, one about a refund and one about an error code, each with another reply. The list holds three lines: topic, who asks, and how clearly they write. A model writes the messages.", panel: scene("testsetLater", 3) },
        { say: "Such a message is a **[[synthetic-input|synthetic input]]**.\nIt can show how your app fails, but not how often real users will meet each failure.", pic: "Written messages, marked as synthetic. Their failures have names, and no counts.", panel: scene("testsetLater", 4) },
        { say: "Then real users come, and products change, so the set gets old.\nWhen a live failure has a mode that no case has, **read again, and add cases**.", pic: "A live reply fails in a way that no card of the test set has. A new card goes into the set.", panel: scene("testsetLater", 5) },
      ],
    },
    {
      id: "asklater", kind: "choice",
      ask: "Your new app answers people who rent flats, and it has no users yet. You write synthetic inputs. Which things do you vary between them?",
      options: ["The greeting, the length and the capital letters", "Tenant or owner, rent or repair, clear or not", "The name, the street and the number of the flat"], ok: 1,
      miss: {
        0: "A message needs the same reply with “Hi” or “Hello”, short or long. These change the words, and not the reply.",
        2: "The reply that is needed stays the same for each name and street.",
      },
      hint: "Which change needs another reply?",
      then: ["Vary what changes the reply that is needed. A tenant and an owner, rent and repairs, and a clear or a muddled message each need another reply."],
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
          say: "Now each reply also has its kind, such as `'one more step'`. The loop counts the replies of one kind, and those among them that failed. What is the share that failed?",
          code: "def share_failed(replies, kind):\n    of_this_kind = 0\n    failed = 0\n    for reply_kind, names in replies:\n        if reply_kind == kind:\n            of_this_kind += 1\n            if names:\n                failed += 1\n    return ___\n",
          fill: ["failed / of_this_kind"],
          python: [{ code: "if names:", means: "A list with something in it counts as true, and an empty one as false." }],
          tests: [
            { why: "1 of 2 stated replies failed", call: `share_failed(${SOME}, 'stated')`, want: "0.5" },
            { why: "3 of 4 replies with one more step failed", call: `share_failed(${SOME}, 'one more step')`, want: "0.75" },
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
for kind in ["stated", "one more step", "no answer"]:
    print(kind, "failed:", round(100 * share_failed(graded_replies, kind)), "%")
counts = count_names([names for kind, names in graded_replies])
for name in worst_first(counts, HARM):
    print(name, counts[name], "x", HARM[name])
print("agreement", agreement(MINE, YOURS), "kappa", round(kappa(MINE, YOURS), 3))`,
      tries: {
        say: "Change one thing and run it. A press puts the line last.",
        lines: [
          { name: "a promise costs no more", code: `HARM = ${dict({ ...HARM, "empty promise": 3 })}\nprint(worst_first(count_names([names for kind, names in graded_replies]), HARM))` },
          { name: "a person who passes all", code: `print(agreement(MINE, [True] * ${K.all}), round(kappa(MINE, [True] * ${K.all}), 3))` },
          { name: "you and yourself", code: "print(agreement(MINE, MINE), kappa(MINE, MINE))" },
        ],
      },
      starter: "def count_names(replies):\n    # how often each name comes\n    return {}\n\ndef share_failed(replies, kind):\n    # the share of one kind that failed\n    return 0\n\ndef worst_first(counts, harm):\n    # the names, by count × harm\n    return list(counts)\n\ndef by_luck(my_share, your_share):\n    # agreement by luck\n    return 0\n\ndef kappa(mine, yours):\n    # agreement above luck\n    return 0\n",
      tests: [
        { why: "A reply with two names counts both", call: "count_names([['not on the page'], [], ['wrong rule', 'empty promise']])", want: "{'not on the page': 1, 'wrong rule': 1, 'empty promise': 1}" },
        { why: "3 of 4 replies with one more step failed", call: `share_failed(${SOME}, 'one more step')`, want: "0.75" },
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
        `These are our ${N} graded replies. They failed in ${pct("direct")}% of the stated messages, ${pct("step")}% with one more step and ${pct("none")}% with no answer.`,
        "A person who passes all replies still agrees with you on 80%, and their kappa is 0. So agreement alone can look good when a person has checked nothing.",
        "`kappa` stops with a `ZeroDivisionError` when both pass every reply. Luck is then 1, and no room is left above it.",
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
    { title: "LLM evals: everything you need to know", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/", year: 2026, backs: "Read and note failures, group and count them, repair the prompt first, read at least 100, and give one expert the last word." },
    { title: "Demystifying evals for AI agents", from: "Anthropic", url: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents", year: 2026, backs: "20 to 50 tasks from real failures are a good start, test what should and should not happen, and two experts should reach the same verdict." },
    { title: "Error analysis", from: "Langfuse Academy", url: "https://langfuse.com/academy/monitoring/error-analysis", year: 2026, backs: "Name failures in your own words, and let the groups come from your notes." },
    { title: "Interrater reliability: the kappa statistic", from: "Mary McHugh, Biochemia Medica", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3900052/", year: 2012, backs: "Plain agreement ignores luck, a kappa below 0.60 is not enough, and a study of kappa needs at least 30 cases." },
  ],
};
