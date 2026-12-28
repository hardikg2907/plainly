import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";
import { BETTER, COUNTS, EACH, EMPTY, EMPTY_AGAIN, LAMP, LAMP_ONLY, LAMP_ONLY_TOKENS, LAMP_SECONDS, LAMP_TOKENS, LIMITS, ONLY, ONLY_RIGHT, ONLY_SUMS, OTHER, OURS, OURS_EMPTY, OURS_LIMIT, OURS_RIGHT, OURS_RUN, RIGHT, STEPS, STEPS_RIGHT, SUM, SUM_A, SUM_B, SUM_C, SUM_STEPS_TOKENS, SUM_TOKENS, SUM_WRONG, SUM3_WRONG, SUM3_WRONG_LAST, SUMS_EACH, THOUGHT_DOUBT, THOUGHT_FIRST, THOUGHT_SUM, TOKENS, WORSE } from "../../lesson/scenes/think.data";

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

const GIVEN = `# think_runs: for each group of questions, one row for each question:
# right and tokens for "only" the answer, for "steps" first, and with "thinking".
# right is 0, 1 or a share such as 0.5: the share of the runs that were right.
# The answers are from ${OTHER}, a small model.
COLUMNS = {"only": 0, "steps": 2, "thinking": 4}


def pairs(group, before, after):
    """For each question of a group: right before, right after, tokens before, tokens after."""
    a, b = COLUMNS[before], COLUMNS[after]
    return [(row[a], row[b], row[a + 1], row[b + 1]) for row in think_runs[group]]
`;

export const lesson: Lesson = {
  id: "think", chapter: "basics", title: "Reasoning models", line: "When it helps to let a model think first", minutes: 27, question: "think",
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
        { say: "In a real app, your code adds prices.\nWe use a sum here because it shows the limit so clearly.", pic: "The order goes to your code, and the code gives the total.", panel: scene("thinkSum", 3) },
        { say: `We tried ${SUMS_EACH} sums of three prices, at temperature 0: ${SUM3_WRONG} were wrong.\nAnd ${SUM3_WRONG_LAST === SUM3_WRONG ? "all of those" : SUM3_WRONG_LAST} still ended in the right digit.`, pic: `${SUMS_EACH} sums of three prices: ${ONLY_RIGHT[1]} right and ${SUM3_WRONG} wrong. Every wrong one ends in the right digit.`, panel: scene("thinkSum", 4) },
        { say: `With two prices, the model was right in ${ONLY_RIGHT[0]} of ${SUMS_EACH} sums.`, pic: `Sums of two prices: ${ONLY_RIGHT[0]} of ${SUMS_EACH} right.`, panel: scene("thinkSum", 5) },
      ],
    },
    {
      id: "guessfive", kind: "choice", guess: true,
      ask: `Now the order has five prices. How many of ${SUMS_EACH} sums do you think the model gets right?`,
      options: ["About 30, as adding follows one rule", "About 20, about half as often", `Only ${ONLY_RIGHT[3]}`], ok: 2,
      miss: {},
      hint: `With two prices it was ${ONLY_RIGHT[0]}. What changes with each price more?`,
      then: [`The right answers fell with each price: ${list(ONLY_RIGHT)} of ${SUMS_EACH}, for ${list(COUNTS)} prices.`],
    },
    {
      id: "onepass", kind: "show", title: "Why longer sums fail",
      keep: "Each written token gets one forward pass, so steps written first give the answer more calculation behind it.",
      beats: [
        { say: "Why does each further price hurt?\nFor each token that it writes, a model runs all its layers once: one [[forward-pass|forward pass]].", pic: "The question goes up through the layers, and one token comes out at the top.", panel: scene("thinkPass", 0) },
        { say: "A pass does the same amount of work for an easy token and for a hard one.", pic: "Two passes of the same size: one for the word “the”, one for the first digit of a total.", panel: scene("thinkPass", 1) },
        { say: "The first digit of a total depends on all the prices.\nWith only the answer, the model picks it first.", pic: `The answer ${SUM_WRONG}. Its first digit is marked, with arrows from all three prices.`, panel: scene("thinkPass", 2) },
        { say: `So we changed the last line of the prompt to: “${STEPS}”`, pic: `The prompt with its new last line: “${STEPS}”`, panel: scene("thinkPass", 3) },
        { say: `Now it wrote ${SUM_A} + ${SUM_B} = ${SUM_A + SUM_B}, and then ${SUM_A + SUM_B} + ${SUM_C} = ${SUM.answer}.`, pic: `The answer of the model, line by line: ${SUM_A} + ${SUM_B} = ${SUM_A + SUM_B}, then ${SUM_A + SUM_B} + ${SUM_C} = ${SUM.answer}.`, panel: scene("thinkPass", 4) },
        { say: `${SUM_A + SUM_B} is now text, and each later pass reads it.\nSuch written steps are a [[chain-of-thought|chain of thought]].`, pic: `The written ${SUM_A + SUM_B} goes back into the model, with the question.`, panel: scene("thinkPass", 5) },
        { say: `With five prices, steps first got ${STEPS_RIGHT[3]} of ${SUMS_EACH} right, not ${ONLY_RIGHT[3]}.\nWith two prices it gained nothing: ${STEPS_RIGHT[0]} against ${ONLY_RIGHT[0]}.`, pic: `Right of ${SUMS_EACH}, for 2 to 5 prices. Only the answer: ${ONLY_RIGHT.join(", ")}. Steps first: ${STEPS_RIGHT.join(", ")}.`, panel: scene("thinkPass", 6) },
        { say: `You pay for it: in the middle, about ${SUM_STEPS_TOKENS} output tokens for a sum, not ${SUM_TOKENS}.`, pic: `Two bars of output tokens: ${SUM_TOKENS} for only the answer, ${SUM_STEPS_TOKENS} for steps first.`, panel: scene("thinkPass", 7) },
      ],
    },
    {
      id: "askwindow", kind: "choice",
      ask: "Deskly asks a model: “Can this customer still return the desk?” It must answer with one word, and is often wrong. Which change do you try?",
      options: ["Add “Think very carefully” and keep one word", "Let it write the dates first, then the word", "Raise the output limit from 5 to 500 tokens"], ok: 1,
      miss: {
        0: "The model still picks the word first. A request to be careful gives it no more passes.",
        2: "A limit only allows more. The prompt still asks for one word, so the model stops after it.",
      },
      hint: "What gives a model more passes before it decides?",
      then: ["Only written tokens add passes. Here the model writes the day of arrival and the last day, and then decides."],
    },
    {
      id: "reasoning", kind: "show", title: "A model that writes its steps itself",
      keep: "A reasoning model writes its steps before the answer by itself, and you pay for them as output tokens.",
      beats: [
        { say: "So far you asked for the steps.\nA [[reasoning-model|reasoning model]] writes them by itself: it learned that in post-training.", pic: "A model that writes a block of steps, and then the answer, with no line in the prompt that asks for it.", panel: scene("thinkModel", 0) },
        { say: `Our small model can do this too, but its steps often did not end.\nSo from here on we use a second small model, ${OTHER}.`, pic: `Two models: ${OURS}, and next to it ${OTHER}.`, panel: scene("thinkModel", 1) },
        { say: `A lamp costs 40 euros and was sold 10% below that.\nA customer bought 3, keeps 1 and sends the rest back. What does Deskly pay back?`, pic: `The question as we sent it: “${LAMP.question}”`, panel: scene("thinkModel", 2) },
        { say: `Asked for only the answer, without thinking, it wrote “${LAMP_ONLY}”.\nThe right answer is ${LAMP.answer}: two lamps at 36.`, pic: `The answer “${LAMP_ONLY}” with a cross, next to ${LAMP.answer} = 2 × 36.`, panel: scene("thinkModel", 3) },
        { say: `We switched thinking on and sent the same message.\nIt answered ${LAMP.answer}, after lines such as “${THOUGHT_FIRST}”`, pic: `A long block of thoughts above the answer ${LAMP.answer}. One line is marked: “${THOUGHT_FIRST}”`, panel: scene("thinkModel", 4) },
        { say: `Later it wrote “${THOUGHT_SUM}” and then checked again.`, pic: `Two more marked lines: “${THOUGHT_SUM}” and “${THOUGHT_DOUBT}”`, panel: scene("thinkModel", 5) },
        { say: `These are [[thinking-tokens|thinking tokens]], and they are output.\nThis reply had ${n(LAMP_TOKENS)} output tokens, not ${LAMP_ONLY_TOKENS}, and took ${LAMP_SECONDS} seconds.`, pic: `Two replies: ${LAMP_ONLY_TOKENS} output tokens, and ${n(LAMP_TOKENS)} with thinking.`, panel: scene("thinkModel", 6) },
        { say: "Many APIs show you only a summary of the thinking, or nothing.\nSome, such as DeepSeek’s, return all of it.", pic: "Three replies: one with a summary of the thoughts, one with an empty thinking part, one with all the thoughts.", panel: scene("thinkModel", 7) },
      ],
    },
    {
      id: "askdouble", kind: "choice",
      ask: "You switch Deskly to another model. Its answers look the same as before, but the bill for output doubles. What do you check first?",
      options: ["The thinking tokens in the usage", "The length of the answers in characters", "The input tokens that each call sends"], ok: 0,
      miss: {
        1: "The answers look the same. The new cost can be in text that you do not see.",
        2: "Input tokens have their own price. The part of the bill that doubled is the output.",
      },
      hint: "Which output can a reply hold that your customer never sees?",
      then: ["Thinking counts as output, even when you see none of it. The usage of a reply says how much there was."],
    },
    {
      id: "kinds", kind: "show", title: "Three kinds of question",
      keep: "To find where thinking pays, ask the same questions of each kind in each way, and count.",
      beats: [
        { say: "Thinking costs time and money.\nSo for which work does it pay?", pic: "A clock and a price next to the thoughts of the model.", panel: scene("thinkKinds", 0) },
        { say: `We wrote ${3 * EACH} questions about Deskly, ${EACH} of each kind: read a help page, one step, several steps.`, pic: `Three piles of ${EACH} questions: read a page, one step, several steps.`, panel: scene("thinkKinds", 1) },
        { say: `First, ${OTHER} was asked for only the answer.\nWith its maker’s settings, it got ${RIGHT.only.read} of ${EACH} right for the help page, ${RIGHT.only.one} for one step and ${RIGHT.only.several} for several.`, pic: `Right of ${EACH}, only the answer: read ${RIGHT.only.read}, one step ${RIGHT.only.one}, several steps ${RIGHT.only.several}.`, panel: scene("thinkKinds", 2) },
        { say: `The ${EACH} with several steps ran twice, so ${RIGHT.only.several} is the mean of two runs.`, pic: `The pile of several steps with its two runs, and their mean: ${RIGHT.only.several}.`, panel: scene("thinkKinds", 3) },
        { say: `For several steps, it still often wrote a short calculation: in ${ONLY_SUMS} of ${EACH} answers.\nSo it did not always answer in one go.`, pic: `An answer with a short calculation in it, although the prompt says “${ONLY}”`, panel: scene("thinkKinds", 4) },
        { say: "Next we asked it to write its steps first, and after that we switched thinking on.", pic: "The same questions, two more times: with steps first, and with thinking.", panel: scene("thinkKinds", 5) },
      ],
    },
    {
      id: "guessread", kind: "choice", guess: true,
      ask: "Take the questions that only need a help page. What do you think thinking adds there, compared with steps first?",
      options: ["A lot, as it can check the page again", "Nothing over a short line of steps", "It loses, as it talks itself out of answers"], ok: 1,
      miss: {},
      hint: "What is there to work out, when the answer stands on the page?",
      then: [`Steps first and thinking both got ${RIGHT.thinking.read} of ${EACH} right, up from ${RIGHT.only.read}. In the middle, steps first took ${TOKENS.steps.read} output tokens, and thinking ${TOKENS.thinking.read}. So thinking bought nothing there that a short line of steps did not.`],
    },
    {
      id: "effort", kind: "show", title: "Where thinking paid",
      keep: "Thinking added right answers where there were many steps. Test your own kinds of question, and set the effort for each.",
      beats: [
        { say: `With one step, only the answer got ${RIGHT.only.one} of ${EACH} right.\nSteps first got ${RIGHT.steps.one}, and thinking ${RIGHT.thinking.one}.`, pic: `One step, right of ${EACH}: only the answer ${RIGHT.only.one}, steps first ${RIGHT.steps.one}, thinking ${RIGHT.thinking.one}.`, panel: scene("thinkEffort", 0) },
        { say: `The step from ${RIGHT.steps.one} to ${RIGHT.thinking.one} is noise: thinking got ${BETTER.one} questions better and ${WORSE.one} worse.`, pic: `The ${EACH} questions with one step: ${BETTER.one} marked better, ${WORSE.one} marked worse.`, panel: scene("thinkEffort", 1) },
        { say: `With several steps, thinking got ${RIGHT.thinking.several} of ${EACH} right and steps first ${RIGHT.steps.several}.\nThinking did better on ${BETTER.several} questions, and worse on ${WORSE.several === 0 ? "none" : WORSE.several}.`, pic: `Several steps, right of ${EACH}: steps first ${RIGHT.steps.several}, thinking ${RIGHT.thinking.several}.`, panel: scene("thinkEffort", 2) },
        { say: `Thinking also cost far more there: about ${TOKENS.thinking.several} output tokens in the middle, not ${TOKENS.steps.several}.`, pic: `Output tokens for a question with several steps: ${TOKENS.steps.several} with steps first, ${TOKENS.thinking.several} with thinking.`, panel: scene("thinkEffort", 3) },
        { say: "So here thinking paid where there are many steps.\nYour questions may differ, so test each kind of your own.", pic: "A table of your own kinds of question, with a result still to fill in for each.", panel: scene("thinkEffort", 4) },
        { say: "Many APIs let you set how much a model thinks: its [[reasoning-effort|reasoning effort]].", pic: "A setting with the steps low, medium and high.", panel: scene("thinkEffort", 5) },
        { say: "In December 2026, some newer models can’t switch thinking off at all.\nThere, a low effort is the closest you get.", pic: "The same setting, with no place for “off”.", panel: scene("thinkEffort", 6) },
        { say: "Older settings gave a number of tokens instead, a [[thinking-budget|thinking budget]].\nOn Anthropic’s newer models, you set the effort instead.", pic: "A setting with a count of tokens, crossed out, next to the setting with low, medium and high.", panel: scene("thinkEffort", 7) },
      ],
    },
    {
      id: "askeffort", kind: "choice",
      ask: "Deskly answers two kinds of message: opening hours from a help page, and refunds for several lamps with a fee. What do you try first?",
      options: ["More effort for refunds only, then test both", "High effort for both, as a wrong answer costs", "Low effort for both, as each answer is short"], ok: 0,
      miss: {
        1: "The opening hours stand on the page. More thinking there costs time and money, and may add nothing.",
        2: "A short answer can still need several steps before it. The refund does.",
      },
      hint: "Which of the two needs several steps?",
      then: ["Set the effort for each kind of work, and keep it only where a test shows more right answers."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Give thinking to work with steps, leave room in the limit, read the stop reason and check the answer.",
      beats: [
        { say: "A customer asks what they get back for two lamps, after a fee.", pic: "The diagram. The box “Question” is marked, with the message of the customer.", pipe: stop("question"), panel: { p: "stop", lines: ["What do I get back for two lamps, after the fee?"] } },
        { say: "Your code knows that a refund needs several steps.\nSo it sets a higher effort.", pic: "The box “Prompt” is marked: the request with a higher effort.", pipe: stop("prompt"), panel: { p: "stop", title: "The request", lines: ["The refund page", "The question", "More effort"] } },
        { say: "It also sets an output limit with room, as thinking counts toward it.", pic: "The box “Prompt” stays marked. The request now holds a high limit too.", pipe: stop("prompt"), panel: { p: "stop", title: "The request", lines: ["More effort", "A high output limit"] } },
        { say: "The model thinks and then answers.\nYou pay for both, and the customer waits.", pic: "The box “Model” is marked. Its reply holds thinking and then the answer.", pipe: stop("model"), panel: { p: "stop", title: "The reply", lines: ["Thinking", "The answer", "The usage"] } },
        { say: "Your code reads the stop reason first, as before.", pic: "The box “Answer” is marked, and next to it the stop reason.", pipe: stop("answer"), panel: { p: "stop", title: "Your code reads the stop reason", lines: ["The model ended its turn"] } },
        { say: "Last, it checks the amount against your own data, as thinking can still be wrong.", pic: "The box “Answer” stays marked. The amount is compared with the order in your data.", pipe: stop("answer"), panel: { p: "stop", title: "A check by your code", lines: ["The amount against the order"] } },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know why written steps help, what they cost, and where thinking paid.\nNext: the price by hand, where it breaks, and code that decides." },
    {
      id: "why", kind: "show", title: "Why not only ask for steps?",
      keep: "Steps help because later tokens read them, and reasoning models learned to write them without being asked.",
      beats: [
        { say: "Before reasoning models, people asked for steps in the prompt, with lines such as “Let’s think step by step”.", pic: "A prompt that ends with the line “Let’s think step by step”.", panel: scene("thinkWhy", 0) },
        { say: "In 2022, that line took a large model from about 10% to 41% on a set of school math problems.", pic: "Two bars for one model on school math: about 10% without the line, 41% with it.", panel: scene("thinkWhy", 1) },
        { say: "Is it the steps, or only the extra text?\nA test had a model write a row of dots as long as the steps.", pic: "Two answers of the same length: one with steps, one with a row of dots.", panel: scene("thinkWhy", 2) },
        { say: "The dots did about as well as no extra text at all.", pic: "The bar for the dots is about as high as the bar for no extra text.", panel: scene("thinkWhy", 3) },
        { say: "Steps written after the answer did not help either.\nThe results must be written before the answer.", pic: "The answer first and the steps after it, with a cross.", panel: scene("thinkWhy", 4) },
        { say: "In 2022, asking for steps worked only with very large models.\nSince then, small models are trained to write steps too.", pic: "A very large model from 2022 and a small model of today, both writing steps.", panel: scene("thinkWhy", 5) },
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
        { say: `${OTHER} thought about our ${EACH} questions with several steps, with a large limit.\nSo we can count what a smaller one would leave.`, pic: `The ${EACH} long runs, each with its count of thinking tokens, and a line for a smaller limit.`, panel: scene("thinkLimit", 3) },
      ],
    },
    {
      id: "guesslimit", kind: "choice", guess: true,
      ask: `Set the limit to 1,024 tokens. How many of the ${EACH} replies do you think hold no answer at all?`,
      options: ["About 2, as most need only a few steps", `About ${EMPTY[AT]}`, "None, as the model answers shorter instead"], ok: 1,
      miss: {},
      hint: `In the middle, a reply with thinking used about ${n(TOKENS.thinking.several)} tokens here.`,
      then: [`By our count, ${EMPTY[AT]} of ${EACH} would have no answer in the first run, and ${EMPTY_AGAIN[AT]} in the second. The model does not know the limit, so it does not think less to fit it.`],
    },
    {
      id: "empty", kind: "show", title: "An empty reply",
      keep: "A reply that the limit ends while thinking is paid in full and holds no answer. Give room, and read the stop reason.",
      beats: [
        { say: `Here is the same count for other limits, in the first run.\nAt ${n(LIMITS[0]!)} all would be empty, and at ${n(LIMITS.at(-1)!)} none.`, pic: `Replies that would be empty, of ${EACH}, for the limits ${list(LIMITS)}: ${list(EMPTY)}.`, panel: scene("thinkEmpty", 0) },
        { say: "You pay for every token of an empty reply.\nIts stop reason says that the limit was reached.", pic: "A reply with no answer: its usage is full, and its stop reason is length.", panel: scene("thinkEmpty", 1) },
        { say: `Our usual model, ${OURS}, left ${OURS_EMPTY} of ${OURS_RUN} replies empty, even at ${n(OURS_LIMIT)}.\nThe ${OURS_RIGHT} that finished were right.`, pic: `${OURS_RUN} questions with several steps: ${OURS_EMPTY} empty replies and ${OURS_RIGHT} right ones.`, panel: scene("thinkEmpty", 2) },
        { say: "Its maker warns that it can fail to stop thinking.\nSo a higher limit alone may not save you.", pic: "Thoughts that go round in circles, with a longer limit under them that they still reach.", panel: scene("thinkEmpty", 3) },
        { say: "So leave a lot of room.\nOpenAI suggests at least 25,000 tokens to start, for thinking and answer.", pic: "A very long limit bar, with a short answer at its start.", panel: scene("thinkEmpty", 4) },
        { say: "If replies still run long, lower the effort.\nAnd never read an empty text as “nothing found”.", pic: "An empty reply goes to your code, which reads the stop reason and does not show it to the customer.", panel: scene("thinkEmpty", 5) },
      ],
    },
    {
      id: "askempty", kind: "choice",
      ask: "Say a model would think for 3,500 tokens and then answer in 200. Your limit is 3,000. What do you get, and what do you pay?",
      options: ["No answer, and a bill for 3,000", "The answer of 200 tokens, and a bill for 200", "An error with no text, and a bill of nothing"], ok: 0,
      miss: {
        1: "The thinking comes first and takes the limit. The answer never begins.",
        2: "A reply that reaches the limit is not an error. Its stop reason says so, and you pay.",
      },
      hint: "Which comes first in the reply, and what counts toward the limit?",
      then: ["All 3,000 tokens went into thinking. You pay for them, and your code has nothing to show."],
    },
    {
      id: "shown", kind: "show", title: "Are the thoughts true?",
      keep: "The shown thoughts can leave out what changed the answer, so check the answer itself.",
      beats: [
        { say: "The thoughts read like an explanation.\nIs the answer really built on them?", pic: "A block of thoughts and an answer, with a question mark between them.", panel: scene("thinkShown", 0) },
        { say: "Researchers at Anthropic put hints to the answer into questions, and then read the thoughts.", pic: "A question with a hint in it, the thoughts, and the answer.", panel: scene("thinkShown", 1) },
        { say: "When the model used the hint, its thoughts named it in 25% of cases for Claude 3.7 Sonnet.\nFor DeepSeek R1, 39%.", pic: "Two bars: 25% and 39% of cases where the thoughts name the hint.", panel: scene("thinkShown", 2) },
        { say: "The authors say their tests were somewhat artificial, with multiple-choice questions.", pic: "A note next to the bars: somewhat artificial tests with multiple-choice questions.", panel: scene("thinkShown", 3) },
        { say: "So thoughts can leave out what changed the answer.\nCheck the answer against your data, and don’t show thoughts as proof.", pic: "The answer is compared with your data. The thoughts are not shown to the customer.", panel: scene("thinkShown", 4) },
      ],
    },
    {
      id: "askshown", kind: "choice",
      ask: "Deskly’s system prompt says “the manager prefers yes”. The thoughts never mention it. How do you find out if it changes answers?",
      options: ["Run the same cases with and without it", "Trust the thoughts, as they would name it", "Assume it was skipped, as no thought uses it"], ok: 0,
      miss: {
        1: "In the hint tests, the thoughts often did not name what the model used.",
        2: "The model reads all of its input. Missing words in the thoughts prove nothing.",
      },
      hint: "What can you compare, without reading any thought?",
      then: ["Compare answers, not thoughts. If they differ with the line gone, the line changed them."],
    },
    {
      id: "vote", kind: "show", title: "Ask several times",
      keep: "Asking several times and taking the most common answer can help when tries differ by chance, and costs each try.",
      beats: [
        { say: "Another way to spend more passes on a question is to ask the same question several times, and take the most common answer.", pic: "One question goes to the model five times. Five answers come back.", panel: scene("thinkVote", 0) },
        { say: "It has the name [[self-consistency|self-consistency]].\nIt needs tries that can differ, so sampling must be on.", pic: "Five answers: some the same, some different. The most common one is marked.", panel: scene("thinkVote", 1) },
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
      keep: "Set the effort and a limit with room, log the thinking tokens, and give the model a goal and limits.",
      beats: [
        { say: "Here is a request to a reasoning model, in Anthropic’s form of December 2026.", pic: "A request as JSON: model “claude-sonnet-5-6”, max_tokens 25000, thinking of the type adaptive, output_config with effort medium, and the messages.", panel: scene("thinkRequest", 0) },
        { say: "`effort` sets how much it thinks.\n`max_tokens` leaves room for the thinking and the answer.", pic: "The fields output_config and max_tokens are marked.", panel: scene("thinkRequest", 1) },
        { say: `Say the reply counts ${n(THOUGHT + SAID)} output tokens, of which ${THOUGHT} are thinking tokens.`, pic: `The usage of the reply: input_tokens ${IN}, output_tokens ${THOUGHT + SAID}, thinking_tokens ${THOUGHT}. The stop reason is end_turn.`, panel: scene("thinkRequest", 2) },
        { say: "Log the thinking tokens for each kind of question.\nThen you see where the money goes.", pic: "A list of kinds of question, each with its thinking tokens.", panel: scene("thinkRequest", 3) },
        { say: "Give such a model the goal and the limits, not each step.\nAnthropic says its own plan is often better than your list.", pic: "A prompt with a goal and two limits, next to a long list of steps that is struck out.", panel: scene("thinkRequest", 4) },
        { say: "It also says that with Claude Sonnet 5.6, asking for a direct answer can cause mistakes in calculations with several steps.", pic: "A request that asks for a direct answer, and a wrong number as the answer.", panel: scene("thinkRequest", 5) },
      ],
    },
    {
      id: "build", kind: "build", title: "Decide where thinking pays",
      keep: "Count what thinking gained on each kind of question, and switch it on only where the gain is worth the tokens.",
      task: [
        "Write four functions. `answer_room` says how many tokens a limit leaves for the answer. `cost_and_time` gives the euros and seconds of one call.",
        "`compare` gives the gain in right answers and the extra tokens for one question of a group. `use_thinking` says if the gain is worth the tokens.",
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
          say: "Take one group of questions. For each question you have `right_off` and `right_on`: 1 for right and 0 for wrong, without thinking and with it. A question can get better, stay or get worse, and you add up these changes. What is the change of one question?",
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
          say: "`gained` is the gain in right answers for one question, and `extra` the extra tokens that it costs. A right answer is worth `worth` euros to you. So `benefit` is what one question brings, and `extra_cost` is what it costs. When do you switch thinking on?",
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
      play: `PRICE_OUT, WORTH = 5, 0.05  # euros for a million tokens, and for one right answer
for group in think_runs:
    gained, extra = compare(pairs(group, "steps", "thinking"))
    print(f"{group}: {100 * gained:+.0f} right in 100, {extra:.0f} more tokens a question,",
          "thinking on" if use_thinking(gained, extra, PRICE_OUT, WORTH) else "steps first is enough")
`,
      tries: { say: "Try another line. A press puts it last and runs it.", lines: [
        { name: "A right answer is worth 1 euro", code: `for group in think_runs:
    gained, extra = compare(pairs(group, "steps", "thinking"))
    print(group, "thinking on" if use_thinking(gained, extra, 5, 1.0) else "steps first is enough")
` },
        { name: "Against only the answer", code: `for group in think_runs:
    gained, extra = compare(pairs(group, "only", "thinking"))
    print(f"{group}: {100 * gained:+.0f} right in 100, {extra:.0f} more tokens a question,",
          "thinking on" if use_thinking(gained, extra, 5, 0.05) else "only the answer")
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
        "The gain of one question is its right with thinking minus its right without. Switch on when the gain times the worth is more than the extra cost.",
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
        "These are the answers of one small model to our own questions. What a right answer is worth is your choice.",
        `For the questions with one step, the gain is one question of ${EACH}. That is noise, so do not decide on it.`,
      ],
    },
  ],
  links: [
    { title: "Reasoning models don’t always say what they think", from: "Anthropic", url: "https://www.anthropic.com/research/reasoning-models-dont-say-think", type: "Article", level: "Easy", length: "8 minutes", why: "It shows the hint tests, and their limits.", part: "The whole post", ask: "Can you trust the shown thoughts?" },
    { title: "Reasoning models", from: "OpenAI", url: "https://developers.openai.com/api/docs/guides/reasoning", type: "Docs", level: "Medium", length: "10 minutes", why: "It gives the settings, what you pay for, and how much room to keep.", part: "“Reasoning effort” and “How reasoning works”", ask: "What do you set, and what do you pay?" },
    { title: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models", from: "Wei et al.", url: "https://arxiv.org/abs/2201.11903", type: "Paper", level: "Medium", length: "20 minutes", why: "The paper that tested the dots and the steps after the answer.", part: "Pages 1 to 6, with section 3.3", ask: "Is it the steps, or only more text?" },
    { title: "To CoT or not to CoT?", from: "Sprague et al.", url: "https://arxiv.org/abs/2409.12183", type: "Paper", level: "Medium", length: "15 minutes", why: "It tests for which tasks written steps pay.", part: "The introduction and figures 1 and 2", ask: "For which tasks do steps help?" },
  ],
  sources: [
    { title: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models", from: "Wei et al.", url: "https://arxiv.org/abs/2201.11903", year: 2022, backs: "Dots and steps after the answer did not help, and prompted steps helped only very large models then." },
    { title: "Large Language Models are Zero-Shot Reasoners", from: "Kojima et al.", url: "https://arxiv.org/abs/2205.11916", year: 2022, backs: "One line in the prompt raised a large model from about 10% to 41% on school math." },
    { title: "Reasoning models don’t always say what they think", from: "Anthropic", url: "https://www.anthropic.com/research/reasoning-models-dont-say-think", year: 2025, backs: "Shown thoughts often leave out a hint that changed the answer." },
    { title: "Reasoning models", from: "OpenAI", url: "https://developers.openai.com/api/docs/guides/reasoning", year: 2026, backs: "Raw thinking is not shown, the effort setting, and room of at least 25,000 tokens to start." },
    { title: "Thinking", from: "Anthropic", url: "https://platform.claude.com/docs/en/build-with-claude/thinking", year: 2026, backs: "Thinking is billed as output, shares max_tokens, and can use all of it before the answer." },
    { title: "Qwen3.5-2B model card", from: "Qwen", url: "https://huggingface.co/Qwen/Qwen3.5-2B", year: 2026, backs: "The model can enter thinking loops and fail to stop." },
  ],
};
