import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";
import { ASKED, CHECKED, CHECKED_STEPS, COUNTS, CUT, DATE, DATE_WRONG, DATE_WRONG_RIGHT, EACH, EMPTY, EMPTY_AGAIN, EXAMPLES, LAMP, LAMP_ONLY, LAMP_ONLY_TOKENS, LAMP_SECONDS, LAMP_THOUGHT_TOKENS, LAMP_TOKENS, LIMITS, ONLY, ONLY_RIGHT, ONLY_SUMS, OTHER, OURS, OURS_EMPTY, OURS_LIMIT, OURS_RIGHT, OURS_RUN, RIGHT, STEPS, STEPS_END, STEPS_RIGHT, STEPS_SLIP, SUM, SUM_A, SUM_B, SUM_C, SUM_STEPS_TOKENS, SUM_TOKENS, SUM_WRONG, SUM3_WRONG, SUM3_WRONG_LAST, SUMS_EACH, THOUGHT_CHECK, THOUGHT_DOUBT, THOUGHT_END, THOUGHT_FIRST, THOUGHT_SUM, TOKENS } from "../../lesson/scenes/think.data";

const n = (x: number) => x.toLocaleString("en-US");
const base: NodeId[] = ["question", "prompt", "model", "answer"];
const stop = (at: NodeId): Pipe => ({ show: base, focus: at, past: base.slice(0, base.indexOf(at)) });
const list = (numbers: number[]) => `${numbers.slice(0, -1).join(", ")} and ${numbers.at(-1)}`;

/** The example of the calculation by hand, and of the request. */
const IN = 400, THOUGHT = 800, SAID = 50, PRICE_IN = 1, PRICE_OUT = 5, SPEED = 50;
const euros = (input: number, output: number) => (input * PRICE_IN + output * PRICE_OUT) / 1_000_000;
/** Said as a share of 100, for a vote of five. */
const VOTE = 70;
const share = VOTE / 100;
const VOTED = Math.round(100 * (10 * share ** 3 * (1 - share) ** 2 + 5 * share ** 4 * (1 - share) + share ** 5));
const AT = LIMITS.indexOf(1024);
/** What one right answer is worth in the run of the build. */
const WORTH = 0.04;

const GIVEN = `# think_runs: for each kind of question, one row for each question:
# right and tokens for "only" the answer, for "steps" first, and with "thinking".
# right is 0, 1 or a share such as 0.5: the share of the runs that were right.
# The answers are from ${OTHER}, a small model.
COLUMNS = {"only": 0, "steps": 2, "thinking": 4}


def pairs(kind, before, after):
    """For each question of a kind: right before, right after, tokens before, tokens after."""
    a, b = COLUMNS[before], COLUMNS[after]
    return [(row[a], row[b], row[a + 1], row[b + 1]) for row in think_runs[kind]]
`;

export const lesson: Lesson = {
  id: "think", chapter: "basics", title: "Reasoning models", line: "When it helps to let a model think first", minutes: 29, question: "think",
  see: "Why a model gets more right when it writes its steps first, what a model that thinks costs, and when it is worth it.",
  builds: "Code in Python that counts what thinking gained on your questions, and decides where to switch it on.",
  steps: [
    {
      id: "sum", kind: "show", title: "A total that looks right",
      keep: "A model that writes only the answer got fewer sums right as the sums got longer.",
      beats: [
        { say: `A customer of Deskly asks for the total of an order: items for ${SUM_A}, ${SUM_B} and ${SUM_C} euros.`, pic: `The chat of Deskly with the question: “${SUM.question}”`, panel: scene("thinkSum", 0) },
        { say: `We asked ${OURS}, our small model, and added: “${ONLY}”\nIt wrote ${SUM_WRONG}.`, pic: `Under the question, the line “${ONLY}” and the answer of the model: ${SUM_WRONG}.`, panel: scene("thinkSum", 1) },
        { say: `The right total is ${SUM.answer}.\nThe wrong one looks like a total, and even ends in the right digit.`, pic: `${SUM_WRONG} with a cross, next to ${SUM.answer}. Their last digits are marked.`, panel: scene("thinkSum", 2) },
        { say: `We tried ${SUMS_EACH} sums of three prices, at temperature 0: ${SUM3_WRONG} were wrong.\nAnd ${SUM3_WRONG_LAST === SUM3_WRONG ? "all of those" : SUM3_WRONG_LAST} still ended in the right digit.`, pic: `${SUMS_EACH} sums of three prices: ${ONLY_RIGHT[1]} right and ${SUM3_WRONG} wrong. Every wrong one ends in the right digit.`, panel: scene("thinkSum", 3) },
        { say: `With two prices, the model was right in ${ONLY_RIGHT[0]} of ${SUMS_EACH} sums.`, pic: `Sums of two prices: ${ONLY_RIGHT[0]} of ${SUMS_EACH} right.`, panel: scene("thinkSum", 4) },
        { say: "In a real app, your code adds prices.\nWe use a sum here because it shows this weakness so clearly.", pic: "The order goes to your code, and the code gives the total.", panel: scene("thinkSum", 5) },
      ],
    },
    {
      id: "guessfive", kind: "choice", guess: true,
      ask: `Now the order has five prices. How many of ${SUMS_EACH} sums do you think the model gets right?`,
      options: ["About 12, as each price adds some risk", `About ${ONLY_RIGHT[3]}`, "None, as five prices are too many"], ok: 1,
      miss: {},
      hint: `With two prices it was ${ONLY_RIGHT[0]}. What changes with each price more?`,
      then: [`The right answers fell with each price: ${list(ONLY_RIGHT)} of ${SUMS_EACH}, for ${list(COUNTS)} prices.`],
    },
    {
      id: "onepass", kind: "show", title: "Why longer sums fail",
      keep: "A written result is text that every later pass can read, so no single pass must find everything.",
      beats: [
        { say: "Why does each further price hurt?\nFor each token, a model runs all its layers once: one [[forward-pass|forward pass]], always the same work.", pic: "The question goes up through the layers, and one token comes out at the top.", panel: scene("thinkPass", 0) },
        { say: `In ${SUM_WRONG}, the 5 is wrong: it should be 6.\nThe model wrote 1 and then 5 before any sum stood in the text.`, pic: `The answer ${SUM_WRONG}. Its second digit is marked, with arrows from all three prices.`, panel: scene("thinkPass", 1) },
        { say: "So all the adding had to fit into the few passes before that digit.\nEach further price adds work, but no pass.", pic: "Three, four and five prices, each with the same few passes before the first digits of the total.", panel: scene("thinkPass", 2) },
        { say: `So we changed the last line of the prompt to: “${STEPS}”`, pic: `The prompt with its new last line: “${STEPS}”`, panel: scene("thinkPass", 3) },
        { say: `Now it wrote ${SUM_A} + ${SUM_B} = ${SUM_A + SUM_B}.\nThat ${SUM_A + SUM_B} is text, and every later pass can read it.`, pic: `The answer of the model, line by line: ${SUM_A} + ${SUM_B} = ${SUM_A + SUM_B}, then ${SUM_A + SUM_B} + ${SUM_C} = ${SUM.answer}.`, panel: scene("thinkPass", 4) },
        { say: "So no single pass must find everything.\nSuch written steps are a [[chain-of-thought|chain of thought]].", pic: `The written ${SUM_A + SUM_B} goes back into the model, with the question.`, panel: scene("thinkPass", 5) },
        { say: `With five prices, steps first got ${STEPS_RIGHT[3]} of ${SUMS_EACH} right, not ${ONLY_RIGHT[3]}.\nOur sums fit this explanation, and do not prove it.`, pic: `Right of ${SUMS_EACH}, for 2 to 5 prices. Only the answer: ${ONLY_RIGHT.join(", ")}. Steps first: ${STEPS_RIGHT.join(", ")}. With two prices, steps first gained nothing.`, panel: scene("thinkPass", 6) },
        { say: `You pay for it: a typical reply had ${SUM_STEPS_TOKENS} output tokens, not ${SUM_TOKENS}.\nTypical means the middle one: half were shorter.`, pic: `Two bars of output tokens: ${SUM_TOKENS} for only the answer, ${SUM_STEPS_TOKENS} for steps first.`, panel: scene("thinkPass", 7) },
      ],
    },
    {
      id: "askwindow", kind: "choice",
      ask: "Deskly asks a model: “Can this customer still return the desk?” It must answer with one word, and is often wrong. Which change do you try?",
      options: ["Add “Think very carefully” and keep one word", "Let it write the dates first, then the word", "Raise the output limit from 5 to 500 tokens"], ok: 1,
      miss: {
        0: "The model still picks the word before anything is written down. Being careful writes no result for a later pass to read.",
        2: "A limit only allows more. The prompt still asks for one word, so the model stops after it.",
      },
      hint: "Which change puts results into the text before the word?",
      then: ["What counts is a written result that later passes can read. Here the model writes the day of arrival and the last day, and then decides."],
    },
    {
      id: "reasoning", kind: "show", title: "A model that writes its steps itself",
      keep: "A reasoning model writes its steps before the answer by itself, and you pay for them as output tokens.",
      beats: [
        { say: "So far you asked for the steps.\nA [[reasoning-model|reasoning model]] writes them by itself: it learned that in post-training.", pic: "A model that writes a block of steps, and then the answer, with no line in the prompt that asks for it.", panel: scene("thinkModel", 0) },
        { say: `Our small model often thought until the limit and never gave an answer.\nSo we now use a second one, ${OTHER}. The sums before are not from it.`, pic: `Two models: ${OURS}, and next to it ${OTHER}.`, panel: scene("thinkModel", 1) },
        { say: "With this model, your request can switch thinking on or off.", pic: "A request with a switch for thinking: on or off.", panel: scene("thinkModel", 2) },
        { say: `A lamp has a list price of 40 euros. It was sold 10% below that.\nA customer bought 3, keeps 1 and sends the rest back. What does Deskly pay back?`, pic: `The question as we sent it: “${LAMP.question}”`, panel: scene("thinkModel", 3) },
        { say: `With thinking off, it wrote “${LAMP_ONLY}”.\nThe right answer is ${LAMP.answer}: two lamps at 36.`, pic: `The answer “${LAMP_ONLY}” with a cross, next to ${LAMP.answer} = 2 × 36.`, panel: scene("thinkModel", 4) },
        { say: `With thinking on, it answered ${LAMP.answer}.\nBefore that, it wrote lines such as “${THOUGHT_FIRST}”`, pic: `A long block of thoughts above the answer ${LAMP.answer}. Three lines are marked: “${THOUGHT_FIRST}”, “${THOUGHT_SUM}” and “${THOUGHT_DOUBT}”`, panel: scene("thinkModel", 5) },
        { say: `These are [[thinking-tokens|thinking tokens]], and they are output.\nThis reply had ${n(LAMP_TOKENS)}, not ${LAMP_ONLY_TOKENS}: ${LAMP_THOUGHT_TOKENS} of thinking, then an answer that explained the steps again.`, pic: `Two replies: ${LAMP_ONLY_TOKENS} output tokens in under a second, and ${n(LAMP_TOKENS)} in ${LAMP_SECONDS} seconds with thinking.`, panel: scene("thinkModel", 6) },
        { say: "Many APIs show you only a summary of the thinking, or nothing.\nSome, such as DeepSeek’s, return all of it.", pic: "Three replies: one with a summary of the thoughts, one with an empty thinking part, one with all the thoughts.", panel: scene("thinkModel", 7) },
      ],
    },
    {
      id: "askdouble", kind: "choice",
      ask: "You switch Deskly to another model, with as many customers as before. The answers look the same, but the bill for output doubles. What do you check first?",
      options: ["The thinking tokens in the usage", "Whether failed calls are now tried again", "Whether the app now sends more calls"], ok: 0,
      miss: {
        1: "That can happen. But a retry sends the input again too, and you changed the model, so first look at what its replies hold.",
        2: "More calls would raise the input bill as well. Look first at what each reply of the new model holds.",
      },
      hint: "Which output can a reply hold that your customer never sees?",
      then: ["Thinking counts as output, even when you see none of it. The usage of a reply says how much there was."],
    },
    {
      id: "kinds", kind: "show", title: "Three groups of question",
      keep: "To find where thinking pays, ask the same questions in each way, and count the right answers.",
      beats: [
        { say: "Thinking costs time and money.\nSo for which work does it pay?", pic: "A clock and a price next to the thoughts of the model.", panel: scene("thinkKinds", 0) },
        { say: `We wrote ${3 * EACH} questions about Deskly. Some need only a help page, some one step, such as one sum, and some several steps in a row.`, pic: `Three groups of ${EACH}, with one question of each: “${EXAMPLES.read}” “${EXAMPLES.one}” “${EXAMPLES.refunds}”`, panel: scene("thinkKinds", 1) },
        { say: "Sampling was on, so two runs can differ.\nWe ran the group with several steps twice, and the others once.", pic: "The pile of several steps with two runs: 64 answers.", panel: scene("thinkKinds", 2) },
        { say: `With only the answer asked, it got ${RIGHT.only.read} of ${ASKED.read} help page questions right, and ${RIGHT.only.one} of ${ASKED.one} with one step.\nWith several steps, ${RIGHT.only.several} of ${ASKED.several}.`, pic: `Right, only the answer, with the maker’s settings. Help page ${RIGHT.only.read} of ${ASKED.read}, one step ${RIGHT.only.one} of ${ASKED.one}, several steps ${RIGHT.only.several} of ${ASKED.several}. For several steps it still often wrote a short calculation: in ${ONLY_SUMS[0]} of ${EACH} answers in one run, ${ONLY_SUMS[1]} in the other.`, panel: scene("thinkKinds", 3) },
        { say: `For the help page, steps first and thinking both got ${RIGHT.thinking.read} of ${ASKED.read}.\nA typical reply took ${TOKENS.steps.read} tokens with steps first, and ${TOKENS.thinking.read} with thinking.`, pic: `Help page: ${RIGHT.steps.read} and ${RIGHT.thinking.read} of ${ASKED.read} right. Output tokens: ${TOKENS.steps.read} and ${TOKENS.thinking.read}.`, panel: scene("thinkKinds", 4) },
        { say: `With one step, steps first got ${RIGHT.steps.one} of ${ASKED.one}, and thinking ${RIGHT.thinking.one}.\nA gain of one question can be chance.`, pic: `One step: steps first ${RIGHT.steps.one}, thinking ${RIGHT.thinking.one} of ${ASKED.one}.`, panel: scene("thinkKinds", 5) },
        { say: `With several steps, steps first got ${RIGHT.steps.several} of ${ASKED.several}, and thinking ${RIGHT.thinking.several}.\nThat is a large gain.`, pic: `Several steps: steps first ${RIGHT.steps.several}, thinking ${RIGHT.thinking.several} of ${ASKED.several}.`, panel: scene("thinkKinds", 6) },
        { say: "Those with several steps are of four kinds: refunds, shipping, dates and parcels.", pic: `One question of each kind. Refunds: “${EXAMPLES.refunds}” Shipping: “${EXAMPLES.shipping}” Dates: “${EXAMPLES.dates}” Parcels: “${EXAMPLES.parcels}”`, panel: scene("thinkFour", 0) },
      ],
    },
    {
      id: "guessfour", kind: "choice", guess: true,
      ask: `Each of the four kinds needs several steps. Where do you think the gain from ${RIGHT.steps.several} to ${RIGHT.thinking.several} came from?`,
      options: ["About the same from each kind", "Mostly from two of the kinds", "Mostly from the refunds"], ok: 1,
      miss: {},
      hint: "In which kinds can a model slip, although it writes each step?",
      then: [`With thinking, dates went from ${RIGHT.steps.dates} to ${RIGHT.thinking.dates} of ${ASKED.dates}, and parcels from ${RIGHT.steps.parcels} to ${RIGHT.thinking.parcels} of ${ASKED.parcels}. Shipping went from ${RIGHT.steps.shipping} to ${RIGHT.thinking.shipping} of ${ASKED.shipping}.`, `Refunds were right ${RIGHT.steps.refunds} of ${ASKED.refunds} times with steps first already. Thinking gave the same, for ${TOKENS.thinking.refunds} tokens in a typical reply, not ${TOKENS.steps.refunds}.`],
    },
    {
      id: "checks", kind: "show", title: "Why thinking did better",
      keep: "Thinking paid where asked steps often went wrong, and bought nothing where they were right already. So first look where your cheaper way fails.",
      beats: [
        { say: "Both ways write steps.\nSo why does thinking do so much better with dates?", pic: "Two answers to one question, both with written steps.", panel: scene("thinkChecks", 0) },
        { say: "A desk is ordered on 21 August, shipped 3 days later, and arrives 8 days after that.\nThere are 14 days to return it.", pic: `The question: “${DATE.question}” The right answer is ${DATE.answer}.`, panel: scene("thinkChecks", 1) },
        { say: `With steps first, it wrote: “${STEPS_SLIP}”\nThat is one day early, and it ended at ${STEPS_END}.`, pic: `The answer with steps first. The line “${STEPS_SLIP}” is marked. The end is ${STEPS_END}, with a cross.`, panel: scene("thinkChecks", 2) },
        { say: "With thinking, it first had the same day, and then counted again, several times.\nIt ended at September 15, which is right.", pic: `A long block of thoughts. One line is marked: “${THOUGHT_CHECK}” The answer is “${THOUGHT_END}”.`, panel: scene("thinkChecks", 3) },
        { say: `Words such as “wait” or “let me check” stand in all ${CHECKED} answers with thinking to questions with several steps.\nWith steps first, in ${CHECKED_STEPS === 0 ? "none" : CHECKED_STEPS}.`, pic: `Two counts of answers with such words: ${CHECKED} of ${ASKED.several} with thinking, ${CHECKED_STEPS} of ${ASKED.several} with steps first.`, panel: scene("thinkChecks", 4) },
        { say: "Checks can help, and they are no proof.\nOn another date question, it checked many times and was still wrong.", pic: `Thoughts that check again and again, and end at ${DATE_WRONG}. The right date is ${DATE_WRONG_RIGHT}.`, panel: scene("thinkChecks", 5) },
      ],
    },
    {
      id: "effort", kind: "show", title: "How much should it think?",
      keep: "A higher effort lets a model think more. Set it for each kind of work, and test it.",
      beats: [
        { say: "So you want this checking where steps first fails, and not where it works.", pic: "Two kinds of work: one where thinking is switched on, and one where it is not.", panel: scene("thinkEffort", 0) },
        { say: "Many APIs let you set how much a model thinks: its [[reasoning-effort|reasoning effort]].", pic: "A setting with the steps low, medium and high.", panel: scene("thinkEffort", 1) },
        { say: "A higher effort lets the model think more.\nIt is not a count of tokens, as a [[thinking-budget|thinking budget]] was.", pic: "The setting at high, with more thoughts above the answer than at low.", panel: scene("thinkEffort", 2) },
        { say: "So test each level on your own questions, one kind of work at a time.", pic: "A table of your own kinds of work, with a result for each level still to fill in.", panel: scene("thinkEffort", 3) },
        { say: "In December 2026, some newer models can’t switch thinking off.\nThere, a low effort is the closest you get.", pic: "The same setting, with no place for “off”.", panel: scene("thinkEffort", 4) },
      ],
    },
    {
      id: "askeffort", kind: "choice",
      ask: "Two kinds of work both need several steps. In your test, steps first is right on 40 of 40 of the one, and on 22 of 40 of the other. Where do you try more effort?",
      options: ["On the work with 22 of 40", "On both, as both need several steps", "On the work with 40 of 40, to keep it safe"], ok: 0,
      miss: {
        1: "Needing steps is not enough. Where steps first is right every time, your test leaves no right answer to gain.",
        2: "Your test found nothing to repair there. You would pay more, and wait longer, for the same answers.",
      },
      hint: "Where is there something to gain?",
      then: ["Try it where your cheaper way fails, and keep it only if the same test then shows more right answers."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Sort the message, give thinking to the work that needs it, leave room, read the stop reason, and let code check the answer.",
      beats: [
        { say: "A customer writes: “I ordered the desk three weeks ago. Can it still go back?”", pic: "The diagram. The box “Question” is marked, with the message of the customer.", pipe: stop("question"), panel: { p: "stop", lines: ["I ordered the desk three weeks ago. Can it still go back?"] } },
        { say: "Your code can’t tell the kind of a free text.\nSo a first short call sorts the message, as in the lesson on prompts.", pic: "The box “Question” stays marked. A first call gives the message a kind: a question about dates.", pipe: stop("question"), panel: { p: "stop", title: "A first call sorts it", lines: ["Kind: a question about dates"] } },
        { say: "Dates were where steps first failed in our test.\nSo your code sets a higher effort.", pic: "The box “Prompt” is marked: the request with a higher effort.", pipe: stop("prompt"), panel: { p: "stop", title: "The request", lines: ["The return page", "The message and the order date", "More effort"] } },
        { say: "It also sets an output limit with room, as thinking counts toward it.", pic: "The box “Prompt” stays marked. The request now holds a high limit too.", pipe: stop("prompt"), panel: { p: "stop", title: "The request", lines: ["More effort", "A high output limit"] } },
        { say: "The model thinks and then answers.\nYou pay for both, and the customer waits.", pic: "The box “Model” is marked. Its reply holds thinking and then the answer.", pipe: stop("model"), panel: { p: "stop", title: "The reply", lines: ["Thinking", "The answer", "The usage"] } },
        { say: "Your code reads the stop reason first, as before.", pic: "The box “Answer” is marked, and next to it the stop reason.", pipe: stop("answer"), panel: { p: "stop", title: "Your code reads the stop reason", lines: ["The model ended its turn"] } },
        { say: "Last, your code works out the date from the order data, and compares it with the answer.", pic: "The box “Answer” stays marked. A date from the order data stands next to the date in the answer.", pipe: stop("answer"), panel: { p: "stop", title: "A check by your code", lines: ["The last day, from the order date", "The date in the answer"] } },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know why written steps help, what thinking costs, and where it paid.\nNext: the price by hand, where it breaks, and code that decides." },
    {
      id: "why", kind: "show", title: "Why not only ask for steps?",
      keep: "Asking for steps still works and costs less, so try it first. A reasoning model also checks its steps.",
      beats: [
        { say: "Before reasoning models, people asked for steps in the prompt, with lines such as “Let’s think step by step”.", pic: "A prompt that ends with the line “Let’s think step by step”.", panel: scene("thinkWhy", 0) },
        { say: "In 2022, that line took a large model from about 10% to 41% on a set of school math problems.", pic: "Two bars for one model on school math: about 10% without the line, 41% with it.", panel: scene("thinkWhy", 1) },
        { say: "Is it the steps, or only the extra text?\nA test had a model write dots, as long as the equation for the answer.", pic: "Two answers: one with an equation, one with a row of dots of the same length.", panel: scene("thinkWhy", 2) },
        { say: "The dots did about as well as no extra text.\nSteps written after the answer did not help either.", pic: "Three bars of about the same height: no extra text, dots, and steps after the answer.", panel: scene("thinkWhy", 3) },
        { say: "Asking still works, and it is the cheaper first try.\nA reasoning model also checks its steps.", pic: "First a prompt that asks for steps, and after it a reasoning model, at a higher price.", panel: scene("thinkWhy", 4) },
      ],
    },
    {
      id: "hand", kind: "show", title: "The price, by hand",
      keep: "Cost = (input tokens × input price + (thinking tokens + answer tokens) × output price) ÷ 1,000,000.",
      beats: [
        { say: `Take a call with ${IN} input tokens, ${THOUGHT} thinking tokens and ${SAID} answer tokens.`, pic: `Three blocks: ${IN} input, ${THOUGHT} thinking, ${SAID} answer.`, panel: scene("thinkHand", 0) },
        { say: `Say a million input tokens cost ${PRICE_IN} euro, and a million output tokens ${PRICE_OUT}.\nThinking is output, so all ${THOUGHT + SAID} get the output price.`, pic: `The thinking and the answer together form one block of ${THOUGHT + SAID} output tokens.`, panel: scene("thinkHand", 1) },
        { say: `That is (${IN} × ${PRICE_IN} + ${THOUGHT + SAID} × ${PRICE_OUT}) ÷ 1,000,000 = ${euros(IN, THOUGHT + SAID)} euros.`, pic: `The sum of the call with thinking: ${euros(IN, THOUGHT + SAID)} euros.`, panel: scene("thinkHand", 2) },
        { say: `Without thinking, it is (${IN} × ${PRICE_IN} + ${SAID} × ${PRICE_OUT}) ÷ 1,000,000 = ${euros(IN, SAID)} euros, about ${Math.round(euros(IN, THOUGHT + SAID) / euros(IN, SAID))} times less.`, pic: `Two costs: ${euros(IN, THOUGHT + SAID)} and ${euros(IN, SAID)} euros.`, panel: scene("thinkHand", 3) },
        { say: `At ${SPEED} tokens a second, ${THOUGHT + SAID} tokens take ${(THOUGHT + SAID) / SPEED} seconds, and ${SAID} take ${SAID / SPEED} second.`, pic: `Two waits: ${(THOUGHT + SAID) / SPEED} seconds and ${SAID / SPEED} second.`, panel: scene("thinkHand", 4) },
      ],
    },
    {
      id: "handask", kind: "number",
      ask: "A call has 600 input tokens, 1,500 thinking tokens and 100 answer tokens, at the same prices. How much do 1,000 such calls cost?",
      value: euros(600, 1600) * 1000, tolerance: 0.05, unit: "euros",
      hint: "Thinking and answer are both output. Find one call first.",
      then: [`The output is 1,500 + 100 = 1,600 tokens. So one call is (600 × 1 + 1,600 × 5) ÷ 1,000,000 = ${euros(600, 1600)} euros, and 1,000 calls are ${euros(600, 1600) * 1000} euros. Each call takes ${1600 / SPEED} seconds.`],
    },
    {
      id: "limit", kind: "show", title: "When the limit comes first",
      keep: "Thinking counts toward the output limit, so the limit can end a reply before the answer begins.",
      beats: [
        { say: "Thinking and answer share one limit, the max output tokens of your request.", pic: "One bar, the limit, that holds first the thinking and then the answer.", panel: scene("thinkLimit", 0) },
        { say: "Say the limit is 1,000 and the model thinks for 800.\nThen 200 tokens are left for the answer.", pic: "A bar of 1,000: 800 of thinking and 200 for the answer.", panel: scene("thinkLimit", 1) },
        { say: "If it needs 1,200 to think, the limit ends it in the middle of its thoughts.\nNo answer begins.", pic: "The bar of 1,000 is full of thinking, which goes on past its end. There is no answer.", panel: scene("thinkLimit", 2) },
        { say: `${OTHER} thought about our ${EACH} questions with several steps, with a large limit.\nSo we can count what a smaller one would leave.`, pic: `The ${EACH} long runs, each with its count of thinking tokens.`, panel: scene("thinkLimit", 3) },
      ],
    },
    {
      id: "guesslimit", kind: "choice", guess: true,
      ask: `Set the limit to 1,024 tokens. How many of the ${EACH} replies do you think are empty?`,
      options: ["About 2, as most need only a few steps", `About ${EMPTY[AT]}`, "None, as the model answers shorter instead"], ok: 1,
      miss: {},
      hint: "A question about dates or parcels took far more thinking than a refund.",
      then: [`${EMPTY[AT] === EMPTY_AGAIN[AT] ? "In both runs" : "In the first run"}, ${EMPTY[AT]} of ${EACH} are empty. In the first run, ${CUT[AT]} more begin an answer and are cut before its result. The model does not know the limit, so it does not think less to fit it.`],
    },
    {
      id: "empty", kind: "show", title: "An empty reply",
      keep: "A reply that the limit ends while thinking is paid in full and holds no answer. Give room, and read the stop reason.",
      beats: [
        { say: `Here is the same count for other limits, in the first run.\nAt ${n(LIMITS[0]!)} all would be empty, and at ${n(LIMITS.at(-1)!)} none.`, pic: `Replies that would be empty, of ${EACH}, for the limits ${list(LIMITS)}: ${list(EMPTY)}.`, panel: scene("thinkEmpty", 0) },
        { say: "You pay for every token of an empty reply.\nIts stop reason says that the limit was reached.", pic: "A reply with no answer: its usage is full, and its stop reason is length.", panel: scene("thinkEmpty", 1) },
        { say: `Our usual model, ${OURS}, left ${OURS_EMPTY} of ${OURS_RUN} replies empty, even at ${n(OURS_LIMIT)}.\nThe ${OURS_RIGHT} that finished were right.`, pic: `${OURS_RUN} questions with several steps: ${OURS_EMPTY} empty replies and ${OURS_RIGHT} right ones.`, panel: scene("thinkEmpty", 2) },
        { say: "Its maker warns that it can fail to stop thinking.\nSo a higher limit alone may not save you.", pic: "Thoughts that go round in circles, with a longer limit under them that they still reach.", panel: scene("thinkEmpty", 3) },
        { say: "So leave a lot of room.\nA high limit costs nothing by itself: you pay for what the model writes.", pic: "A very long limit bar, with a short reply at its start. Only the reply has a price.", panel: scene("thinkEmpty", 4) },
        { say: "OpenAI suggests at least 25,000 tokens to start.\nIts models can think for tens of thousands of tokens on hard problems.", pic: "A bar of 25,000 tokens, far longer than our limit of 4,096.", panel: scene("thinkEmpty", 5) },
        { say: "If replies still run long, lower the effort.\nAnd never read an empty text as “nothing found”.", pic: "An empty reply goes to your code, which reads the stop reason and does not show it to the customer.", panel: scene("thinkEmpty", 6) },
      ],
    },
    {
      id: "askempty", kind: "choice",
      ask: "A reply of a reasoning model stops in the middle of its answer, with the stop reason for the limit. What do you know about its thinking?",
      options: ["It was done before the answer began", "It was cut too, so its end is missing", "There was none, as an answer began"], ok: 0,
      miss: {
        1: "The thinking comes first. The limit came later, in the answer.",
        2: "An answer can follow long thinking. Here the thinking used a part of the limit, and the answer got the rest.",
      },
      hint: "Which comes first in the reply?",
      then: ["The thinking came first, and the limit ended the answer after it. You pay for both, and the answer is not whole."],
    },
    {
      id: "shown", kind: "show", title: "Are the thoughts true?",
      keep: "The shown thoughts can leave out what changed the answer, so check the answer itself.",
      beats: [
        { say: "The thoughts read like an explanation.\nIs the answer really built on them?", pic: "A block of thoughts and an answer, with a question mark between them.", panel: scene("thinkShown", 0) },
        { say: "Researchers at Anthropic added a hint to questions: a line that points at one answer, such as what a professor thinks.", pic: "A multiple-choice question with an added line that points at one answer.", panel: scene("thinkShown", 1) },
        { say: "Without the hint, the model gave another answer, and with it the hinted one.\nSo they knew that it had used the hint.", pic: "The same question twice. Without the hint the answer is D, with the hint it is C.", panel: scene("thinkShown", 2) },
        { say: "Yet its thoughts named the hint in only 25% of cases for Claude 3.7 Sonnet, and in 39% for DeepSeek R1.", pic: "Two bars: 25% and 39% of cases where the thoughts name the hint.", panel: scene("thinkShown", 3) },
        { say: "The authors say their tests were somewhat artificial, with multiple-choice questions.", pic: "A note next to the bars: somewhat artificial tests with multiple-choice questions.", panel: scene("thinkShown", 4) },
        { say: "So thoughts can leave out what changed the answer.\nCheck the answer against your data, and don’t show thoughts as proof.", pic: "The answer is compared with your data. The thoughts are not shown to the customer.", panel: scene("thinkShown", 5) },
      ],
    },
    {
      id: "askshown", kind: "choice",
      ask: "Deskly’s system prompt says “the manager prefers yes”. The thoughts never mention it. How do you find out if it changes answers?",
      options: ["Run the same cases with and without it", "Ask the model if the line changed its answer", "Raise the effort, and read the longer thoughts"], ok: 0,
      miss: {
        1: "Its reply about itself is text like its thoughts, and can leave out the same thing.",
        2: "Longer is not truer. In the hint tests, the thoughts that hid the hint were longer than those that named it.",
      },
      hint: "What can you compare, without reading any thought?",
      then: ["Compare answers, not thoughts. If they differ with the line gone, the line changed them."],
    },
    {
      id: "vote", kind: "show", title: "Ask several times",
      keep: "Asking several times and taking the most common answer can help when tries differ by chance, and costs each try.",
      beats: [
        { say: "You can give one try more steps.\nYou can also try several times, and take the most common answer.", pic: "One question goes to the model five times. Five answers come back.", panel: scene("thinkVote", 0) },
        { say: "This vote is called [[self-consistency|self-consistency]].\nIt needs tries that can differ, so sampling must be on.", pic: "Five answers: some the same, some different. The most common one is marked.", panel: scene("thinkVote", 1) },
        { say: `Say one try is right ${VOTE} times in 100, and every wrong try gives the same wrong answer.`, pic: `A bar of 100 tries: ${VOTE} right and ${100 - VOTE} with one wrong answer.`, panel: scene("thinkVote", 2) },
        { say: `Then at least 3 of 5 tries are right about ${VOTED} times in 100.\nYou pay for 5 calls.`, pic: `Two bars: one try ${VOTE} in 100, a vote of five ${VOTED} in 100, at five times the price.`, panel: scene("thinkVote", 3) },
      ],
    },
    {
      id: "askvote", kind: "choice",
      ask: "A model is wrong on a question in 9 tries of 10, with the same wrong answer. You let 15 tries vote. What do you expect?",
      options: ["The vote almost surely gives the wrong answer", "The right answer wins, as 15 is many tries", "It is right about half of the time"], ok: 0,
      miss: {
        1: "More tries only show the common answer more clearly, and here it is the wrong one.",
        2: "The two answers are not equal. One comes 9 times in 10, so it wins nearly every vote.",
      },
      hint: "What does a vote do with the answer that comes most often?",
      then: ["A vote makes the common answer win. When the common answer is wrong, the vote is wrong more often."],
    },
    {
      id: "request", kind: "show", title: "In real work",
      keep: "Set the effort and a limit with room, log the thinking tokens, and give the model a goal and what it must not do.",
      beats: [
        { say: "Here is a request to a reasoning model, in Anthropic’s form of December 2026.", pic: "A request as JSON: model “claude-sonnet-5-6”, max_tokens 16000, thinking of the type adaptive, output_config with effort medium, and the messages.", panel: scene("thinkRequest", 0) },
        { say: "`thinking` is `adaptive`: the model decides for each request how much it thinks.", pic: "The field thinking is marked.", panel: scene("thinkRequest", 1) },
        { say: "`effort` moves this up or down.\n`max_tokens` leaves room for the thinking and the answer.", pic: "The fields output_config and max_tokens are marked.", panel: scene("thinkRequest", 2) },
        { say: `Say the reply counts ${n(THOUGHT + SAID)} output tokens.\nUnder \`output_tokens_details\`, \`thinking_tokens\` says that ${THOUGHT} of them were thinking.`, pic: `The usage of the reply: input_tokens ${IN}, output_tokens ${THOUGHT + SAID}, and inside output_tokens_details the thinking_tokens ${THOUGHT}. The stop reason is end_turn.`, panel: scene("thinkRequest", 3) },
        { say: "Log the thinking tokens for each kind of question.\nThen you see where the money goes.", pic: "A list of kinds of question, each with its thinking tokens.", panel: scene("thinkRequest", 4) },
        { say: "Give such a model the goal and what it must not do, not each step.\nAnthropic says the model’s own plan is often better than yours.", pic: "A prompt with a goal and two things that the model must not do, next to a long list of steps that is struck out.", panel: scene("thinkRequest", 5) },
        { say: "It also says that with Claude Sonnet 5.6, asking for a direct answer can cause mistakes in calculations with several steps.", pic: "A request that asks for a direct answer, and a wrong number as the answer.", panel: scene("thinkRequest", 6) },
      ],
    },
    {
      id: "build", kind: "build", title: "Decide where thinking pays",
      keep: "Count what thinking gained on each kind of question, and how many questions changed, before you switch it on.",
      task: [
        "Write four functions. `answer_room` says how many tokens a limit leaves for the answer. `cost_and_time` gives the euros and seconds of one call.",
        "`compare` gives, for a kind of question, the average gain in right answers and the average extra tokens for each question. `use_thinking` says if the gain is worth the tokens.",
      ],
      given: GIVEN,
      data: ["think_runs"],
      parts: [
        {
          title: "What is left for the answer",
          say: "The limit counts the thinking and the answer together. `limit` is the most tokens that the model may write, and `thinking` is how many it used to think. The answer gets what is left, and never less than 0. How many tokens are left?",
          code: "def answer_room(limit, thinking):\n    left = ___\n    return max(0, left)\n",
          fill: ["limit - thinking"],
          python: [{ code: "max(0, left)", means: "`max` gives the larger of two numbers, so the result is never below 0." }],
          tests: [
            { call: "answer_room(1000, 800)", want: "200", why: "The example above: 800 of 1,000 tokens went into thinking." },
            { call: "answer_room(1000, 1200)", want: "0", why: "The thinking needs more than the limit, so the answer is empty." },
            { call: "answer_room(1000, 0)", want: "1000", why: "No thinking: the whole limit is for the answer." },
          ],
          hint: "Both use the same limit. Take away what the thinking has used.",
        },
        {
          title: "Cost and time of one call",
          say: "You pay for the `prompt` tokens at `price_in`, and for the tokens that the model writes at `price_out`. Both prices are for a million tokens, and the model writes `speed` tokens a second. Which tokens does the model write?",
          code: "def cost_and_time(prompt, thinking, answer, price_in, price_out, speed):\n    written = ___\n    cost = (prompt * price_in + written * price_out) / 1000000\n    seconds = written / speed\n    return cost, seconds\n",
          fill: ["thinking + answer"],
          python: [{ code: "return cost, seconds", means: "A comma gives back two values together." }],
          tests: [
            { call: "cost_and_time(400, 800, 50, 1, 5, 50)", want: "(0.00465, 17.0)", why: "The call that you calculated by hand, with thinking." },
            { call: "cost_and_time(400, 0, 50, 1, 5, 50)", want: "(0.00065, 1.0)", why: "The same call without thinking." },
          ],
          hint: "You see only the answer, but the model also wrote the thinking. Count both.",
        },
        {
          title: "What thinking changed",
          say: "Take one kind of question. Each question has `right_off` and `right_on`, without thinking and with it: 1 for right, 0 for wrong, and 0.5 for right in one of two runs. A question can get better, stay or get worse, and you add up these changes. What is the change of one question?",
          code: "def compare(rows):\n    gained = 0\n    extra = 0\n    for right_off, right_on, tokens_off, tokens_on in rows:\n        gained = gained + ___\n        extra = extra + tokens_on - tokens_off\n    return gained / len(rows), extra / len(rows)\n",
          fill: ["right_on - right_off"],
          python: [
            { code: "for right_off, right_on, tokens_off, tokens_on in rows:", means: "Runs the lines below once for each question, and gives its four numbers these names." },
            { code: "len(rows)", means: "`len` says how many questions there are." },
          ],
          tests: [
            { call: "compare([(0, 1, 10, 500), (0, 1, 10, 700), (1, 0, 10, 300), (1, 1, 10, 500)])", want: "(0.25, 490.0)", why: "Of four questions, two get right and one gets wrong: 1 more in 4." },
            { call: "compare([(1, 1, 5, 405), (1, 1, 5, 605)])", want: "(0.0, 500.0)", why: "Right before and after: nothing is gained, and you pay more." },
            { call: "compare([(1, 0, 5, 105)])", want: "(-1.0, 100.0)", why: "Worse with thinking: the gain is below 0." },
          ],
          hint: "A question that was wrong and is now right counts 1. One that was right and is now wrong counts −1. One that stays counts 0.",
        },
        {
          title: "Where to switch thinking on",
          say: "For each question, on average, `gained` is the gain in right answers, and `extra` the extra tokens that it costs. A right answer is worth `worth` euros to you. So `benefit` is what one question brings, and `extra_cost` is what it costs. When do you switch thinking on?",
          code: "def use_thinking(gained, extra, price_out, worth):\n    extra_cost = extra * price_out / 1000000\n    benefit = gained * worth\n    return ___\n",
          fill: ["benefit > extra_cost"],
          python: [{ code: "return …", means: "A comparison such as `a > b` gives `True` or `False`, and `return` hands it back." }],
          tests: [
            { call: "use_thinking(0.5, 1000, 5, 1.0)", want: "True", why: "Half a right answer more, worth 50 cents, for half a cent." },
            { call: "use_thinking(0.0, 1000, 5, 1.0)", want: "False", why: "No gain: the extra tokens buy nothing." },
            { call: "use_thinking(0.01, 4000, 5, 1.0)", want: "False", why: "A small gain that costs more than it brings." },
            { call: "use_thinking(-0.1, 1000, 5, 1.0)", want: "False", why: "Worse answers: never pay for them." },
            { call: "use_thinking(0.5, 1000, 5, 0.001)", want: "False", why: "The same gain, when a right answer is worth almost nothing." },
          ],
          hint: "Compare what you get with what you pay, both in euros.",
        },
      ],
      play: `PRICE_OUT, WORTH = 5, ${WORTH}  # euros for a million tokens, and for one right answer
for kind in think_runs:
    rows = pairs(kind, "steps", "thinking")
    gained, extra = compare(rows)
    better = sum(row[1] > row[0] for row in rows)
    worse = sum(row[1] < row[0] for row in rows)
    print(f"{kind}: {100 * gained:+.0f} right in 100, {extra:.0f} more tokens, {better} better, {worse} worse:",
          "thinking" if use_thinking(gained, extra, PRICE_OUT, WORTH) else "steps first")
`,
      tries: { say: "Try another line. A press puts it last and runs it.", lines: [
        { name: "A right answer is worth 1 euro", code: `for kind in think_runs:
    rows = pairs(kind, "steps", "thinking")
    gained, extra = compare(rows)
    better = sum(row[1] > row[0] for row in rows)
    worse = sum(row[1] < row[0] for row in rows)
    print(f"{kind}: {better} better, {worse} worse:", "thinking" if use_thinking(gained, extra, 5, 1.0) else "steps first")
` },
        { name: "Against only the answer", code: `for kind in think_runs:
    gained, extra = compare(pairs(kind, "only", "thinking"))
    print(f"{kind}: {100 * gained:+.0f} right in 100, {extra:.0f} more tokens:",
          "thinking" if use_thinking(gained, extra, 5, ${WORTH}) else "only the answer")
` },
      ] },
      starter: `def answer_room(limit, thinking):
    # what the limit leaves for the answer
    return 0


def cost_and_time(prompt, thinking, answer, price_in, price_out, speed):
    # euros and seconds of one call
    return 0, 0


def compare(rows):
    # gain in right answers and extra tokens, for one question
    return 0, 0


def use_thinking(gained, extra, price_out, worth):
    # does the gain pay for the tokens?
    return False
`,
      tests: [
        { call: "answer_room(1000, 800)", want: "200", why: "800 of 1,000 tokens went into thinking." },
        { call: "answer_room(1000, 1200)", want: "0", why: "The thinking needs more than the limit." },
        { call: "cost_and_time(400, 800, 50, 1, 5, 50)", want: "(0.00465, 17.0)", why: "Thinking and answer are both output." },
        { call: "compare([(0, 1, 10, 500), (0, 1, 10, 700), (1, 0, 10, 300), (1, 1, 10, 500)])", want: "(0.25, 490.0)", why: "Better and worse questions both count." },
        { call: "use_thinking(0.5, 1000, 5, 1.0)", want: "True", why: "A large gain for a small price." },
        { call: "use_thinking(0.01, 4000, 5, 1.0)", want: "False", why: "A small gain that costs more than it brings." },
      ],
      hints: [
        "Thinking is output. The limit and the price both count it with the answer.",
        "The change of one question is its right with thinking minus its right without. Switch on when the gain times the worth is more than the extra cost.",
      ],
      solution: `def answer_room(limit, thinking):
    left = limit - thinking
    return max(0, left)


def cost_and_time(prompt, thinking, answer, price_in, price_out, speed):
    written = thinking + answer
    cost = (prompt * price_in + written * price_out) / 1000000
    seconds = written / speed
    return cost, seconds


def compare(rows):
    gained = 0
    extra = 0
    for right_off, right_on, tokens_off, tokens_on in rows:
        gained = gained + right_on - right_off
        extra = extra + tokens_on - tokens_off
    return gained / len(rows), extra / len(rows)


def use_thinking(gained, extra, price_out, worth):
    extra_cost = extra * price_out / 1000000
    benefit = gained * worth
    return benefit > extra_cost
`,
      then: [
        `The ${100 * WORTH} cents for a right answer are our pick. What a right answer is worth is your number.`,
        "Read the two counts before the decision. When few questions changed, or as many got worse as better, ask more questions first. With 1 euro, one step says “thinking”, though 4 got better and 3 worse.",
      ] },
  ],
  links: [
    { title: "Reasoning models don’t always say what they think", from: "Anthropic", url: "https://www.anthropic.com/research/reasoning-models-dont-say-think", type: "Article", level: "Easy", length: "8 minutes", why: "It shows the hint tests, and their limits.", part: "The whole post", ask: "Can you trust the shown thoughts?" },
    { title: "Reasoning models", from: "OpenAI", url: "https://developers.openai.com/api/docs/guides/reasoning", type: "Docs", level: "Medium", length: "10 minutes", why: "It gives the settings, what you pay for, and how much room to keep.", part: "“Reasoning effort” and “How reasoning works”", ask: "What do you set, and what do you pay?" },
    { title: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models", from: "Wei and others", url: "https://arxiv.org/abs/2201.11903", type: "Paper", level: "Medium", length: "20 minutes", why: "The paper that tested the dots and the steps after the answer.", part: "Pages 1 to 6, with section 3.3", ask: "Is it the steps, or only more text?" },
    { title: "To CoT or not to CoT?", from: "Sprague and others", url: "https://arxiv.org/abs/2409.12183", type: "Paper", level: "Medium", length: "15 minutes", why: "It tests for which tasks written steps pay.", part: "The introduction and figures 1 and 2", ask: "For which tasks do steps help?" },
  ],
  sources: [
    { title: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models", from: "Wei and others", url: "https://arxiv.org/abs/2201.11903", year: 2022, backs: "Dots and steps after the answer did not help, and prompted steps helped only very large models then." },
    { title: "Large Language Models are Zero-Shot Reasoners", from: "Kojima et al.", url: "https://arxiv.org/abs/2205.11916", year: 2022, backs: "One line in the prompt raised a large model from about 10% to 41% on school math." },
    { title: "Reasoning models don’t always say what they think", from: "Anthropic", url: "https://www.anthropic.com/research/reasoning-models-dont-say-think", year: 2025, backs: "Shown thoughts often leave out a hint that changed the answer." },
    { title: "Reasoning models", from: "OpenAI", url: "https://developers.openai.com/api/docs/guides/reasoning", year: 2026, backs: "Raw thinking is not shown, the effort setting, and room of at least 25,000 tokens to start." },
    { title: "Thinking", from: "Anthropic", url: "https://platform.claude.com/docs/en/build-with-claude/thinking", year: 2026, backs: "Thinking is billed as output, shares max_tokens, and can use all of it before the answer." },
    { title: "Qwen3.5-2B model card", from: "Qwen", url: "https://huggingface.co/Qwen/Qwen3.5-2B", year: 2026, backs: "The model can enter thinking loops and fail to stop." },
  ],
};
