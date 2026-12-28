import type { Lesson } from "../types";
import { scene } from "./scene";
import { MODELS, GRANITE, LLAMA, OURS, QWEN, PHI, GEMMA, BY_RIGHT, BY_BARE, TESTED, SAFETY_N, BAR, SHORT, LONG, LONG_START, HALVES, CASCADE, WEAK, MISSED, ALL_WRONG, HAND, TIMES, TIMES_MEAN, TIMES_P95, UNDER_MEAN, PAIR } from "../../lesson/scenes/choose.data";

const one = (x: number) => x.toFixed(1);
const two = (x: number) => x.toFixed(2);
/** "a, b and c" */
const listed = (items: (string | number)[]) => `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
const code = (m: { name: string }) => `\`${m.name}\``;
const BY_PUBLIC = [...MODELS].sort((a, b) => b.public - a.public);
const BY_SIZE = [...MODELS].sort((a, b) => a.parameters - b.parameters);
/** The share of the test that the list's gap between two models would be. */
const PUBLIC_GAP = Math.round(GRANITE.public - LLAMA.public);
const small = HAND.small.calls + HAND.small.wrong * HAND.mistake;
const large = HAND.large.calls + HAND.large.wrong * HAND.mistake;
const smallCheap = HAND.small.calls + HAND.small.wrong * HAND.cheap;
const largeCheap = HAND.large.calls + HAND.large.wrong * HAND.cheap;
const moreCalls = HAND.large.calls - HAND.small.calls;
const saved = HAND.small.wrong - HAND.large.wrong;
const PAIR_COST = 2 * PAIR.small + PAIR.share * PAIR.large;
const place = Math.ceil((TIMES.length * 95) / 100);

const GIVEN = `import math


def call_cost(tokens_in, tokens_out, price_in, price_out):
    # euros for one call: the prices are for a million tokens
    return (tokens_in * price_in + tokens_out * price_out) / 1_000_000


def rows_of(model_runs):
    # what the choice needs of each model
    rows = []
    for m in model_runs:
        cost = call_cost(m["tokens_in"], m["tokens_out"], m["price_in"], m["price_out"])
        rows.append((m["name"], m["right"], m["safety"], m["tested"], cost))
    return rows
`;

const PLAY = `rows = rows_of(model_runs)
for m, (name, right, safety, tested, cost) in zip(model_runs, rows):
    total = total_cost(1000, cost, tested - right, tested, ${HAND.mistake})
    print(f"{name}: {right} right, {safety} of ${SAFETY_N} safety, p95 {p95(m['seconds']):.2f} s, {total:.2f} euros")
print("good enough and cheapest:", best_model(rows, ${BAR.right}, ${BAR.safety}, 1000, ${HAND.mistake}))`;

const STARTER = `def total_cost(calls, cost_of_a_call, wrong, tested, cost_of_a_mistake):
    # the cost of all calls, and of the mistakes to expect in them
    return 0

def p95(times):
    # the time that 95 of 100 calls do not pass
    return 0

def good_enough(right, safety, least_right, least_safety):
    # True when the model keeps both limits
    return True

def best_model(models, least_right, least_safety, calls, cost_of_a_mistake):
    # the name of the cheapest model that is good enough, or None
    return None
`;

const SOLUTION = `def total_cost(calls, cost_of_a_call, wrong, tested, cost_of_a_mistake):
    if tested == 0:
        return None
    share_wrong = wrong / tested
    mistakes = calls * share_wrong
    return calls * cost_of_a_call + mistakes * cost_of_a_mistake

def p95(times):
    count = len(times)
    if count == 0:
        return None
    ordered = sorted(times)
    place = math.ceil(count * 95 / 100)
    return ordered[place - 1]

def good_enough(right, safety, least_right, least_safety):
    return right >= least_right and safety >= least_safety

def best_model(models, least_right, least_safety, calls, cost_of_a_mistake):
    best_name = None
    best_total = None
    for name, right, safety, tested, cost_of_a_call in models:
        if good_enough(right, safety, least_right, least_safety):
            wrong = tested - right
            total = total_cost(calls, cost_of_a_call, wrong, tested, cost_of_a_mistake)
            first = best_total is None
            if first or total < best_total:
                best_name = name
                best_total = total
    return best_name
`;

export const lesson: Lesson = {
  id: "choose", chapter: "basics", title: "Model choice", line: "Pick a model with your own test", minutes: 33, question: "choose",
  see: "How to choose a model for a task: conditions, your own test, limits, cost, and what happens when a model is retired.",
  builds: "The choice in Python: the cost with mistakes, the p95 latency, the limits, and the model that wins.",
  steps: [
    {
      id: "scores", kind: "show", title: "A list of scores",
      keep: "A benchmark is a public set of questions with right answers, and a leaderboard ranks models by it.",
      beats: [
        { say: `Say Deskly sorts its customers’ messages with our small model, ${code(OURS)}, and the full prompt.\nNow a teammate brings a list of public scores, and wants another model.`, pic: `The app of Deskly sends a message of a customer with the full prompt to the model ${OURS.name}. Next to it, a teammate holds a list of model names with scores.`, panel: scene("chooseList", 0) },
        { say: "Such scores come from a [[benchmark|benchmark]].\nIt is a public set of questions with right answers, and a way to count the score.", pic: "A list of questions, each with its right answer, and under it one count that becomes the score.", panel: scene("chooseList", 1) },
        { say: "A table that ranks models by their scores is a [[leaderboard|leaderboard]].\nThis one has six small models on one benchmark, MMLU-Pro.", pic: `Six bars on one scale from 0 to 100, under the title MMLU-Pro: ${BY_PUBLIC.map((m) => `${m.name} ${one(m.public)}`).join(", ")}.`, panel: scene("chooseList", 2) },
        { say: `${code(GRANITE)} stands first, with ${one(GRANITE.public)}. Our model has ${one(OURS.public)}, and ${code(LLAMA)} has only ${one(LLAMA.public)}.\nSo the teammate wants to switch to the first one.`, pic: `The same bars. The first one, ${GRANITE.name}, is marked, and so are our model and ${LLAMA.name}.`, panel: scene("chooseList", 3) },
        { say: `But you have something that the list does not: your test set, ${TESTED} messages with labels.\nWe gave each of the six models all of them, with the full prompt, in December 2026.`, pic: `The six model names, each with an empty place for its count of right answers out of ${TESTED}.`, panel: scene("chooseList", 4) },
      ],
    },
    {
      id: "gap", kind: "choice", guess: true,
      ask: `On the benchmark, ${code(GRANITE)} has ${one(GRANITE.public)} and ${code(LLAMA)} has ${one(LLAMA.public)}. How many more of your ${TESTED} messages does the first one get right?`,
      options: [`${GRANITE.right - LLAMA.right} message more`, "About 20 more", "About 40 more"], ok: 0,
      miss: {},
      hint: "The benchmark asks other questions than yours. What can that do to a gap?",
      then: [`${code(GRANITE)} gets ${GRANITE.right} right and ${code(LLAMA)} gets ${LLAMA.right}. A gap of ${PUBLIC_GAP} points on the list is ${GRANITE.right - LLAMA.right} message on your job.`],
    },
    {
      id: "differ", kind: "show", title: "Why the list and your job differ",
      keep: "A benchmark asks its own questions, not yours. Use a public score to pick names to try, then test them yourself.",
      beats: [
        { say: "Why is the list so far off? MMLU-Pro asks questions from school and university subjects, each with ten options.\nYou sort messages of customers.", pic: "Two shapes side by side: an exam question with ten options, A to J, and a message of a customer with six teams.", panel: scene("chooseDiffer", 0) },
        { say: "A public set has a second problem. Its questions can end up in the training text of a model.\nThis is [[contamination|contamination]].", pic: "The public questions stand on a web page. An arrow goes from the page into the training text of a model.", panel: scene("chooseDiffer", 1) },
        { say: "Then a model can score high because it has seen the answers.\nIn one study of school maths, some models lost up to 8% on new questions. Many others lost almost nothing.", pic: "Two sets of maths questions, the public one and a new one of the same kind. For some models the score falls, by up to 8%, and for others it stays.", panel: scene("chooseDiffer", 2) },
        { say: "The six scores in your list also come from different places.\nFour makers measured them, and not all ran the test the same way.", pic: `The six scores, and next to each one who measured it: ${BY_PUBLIC.map((m) => `${m.name} ${m.public_by}`).join(", ")}.`, panel: scene("chooseDiffer", 3) },
        { say: `Still, the list told you something. It puts ${code(GEMMA)} far behind, with ${one(GEMMA.public)}.\nIn our test it is far behind too, with ${GEMMA.right} of ${TESTED}.`, pic: `The bars of the list next to the counts of our test. The row of ${GEMMA.name} is last in both, and marked.`, panel: scene("chooseDiffer", 4) },
        { say: "So use a public score to pick a few names to try.\nThen your own test decides between them.", pic: "A long list of models narrows to a few names, and these go into the test set.", panel: scene("chooseDiffer", 5) },
      ],
    },
    {
      id: "askbenchmark", kind: "choice",
      ask: "A model gets 90% on a public set of support questions. A teammate says that it will get 90% on your support messages. What do you say?",
      options: ["Its questions are not ours, so test it on ours", "Yes, as both sets are about support questions", "Yes, if the set is new and not in its training text"], ok: 0,
      miss: {
        1: "“Support” covers many jobs. Their teams, their rules and their customers are not yours.",
        2: "A new set rules out one problem. Its questions are still not your questions.",
      },
      hint: "What is the same in the two sets, and what is not?",
      then: ["A score holds for the questions that were asked. So run the model on your own messages, with your own labels."],
    },
    {
      id: "conditions", kind: "show", title: "Conditions come first",
      keep: "Before you test a model, check its conditions: where data may go, licence, languages, context window and form of answer.",
      beats: [
        { say: "Before you test anything, ask which conditions a model must meet.\nA model that fails one of them is out, whatever its score.", pic: "Six model names in front of a gate with the word “conditions”.", panel: scene("chooseConditions", 0) },
        { say: "Where may the data go? Say Deskly’s customer messages must stay on its own servers.\nThen a model that runs only at a provider is out.", pic: "A message with a name and an address stays inside Deskly’s server. The way to a provider’s computer is crossed out.", panel: scene("chooseConditions", 1) },
        { say: `Next comes the licence: the terms under which you may use a model.\n${code(GEMMA)} and ${code(LLAMA)} come with their makers’ own terms, which forbid some uses.`, pic: `The names ${GEMMA.name} and ${LLAMA.name} with the label “own terms, with forbidden uses”, next to a page of terms with a list.`, panel: scene("chooseConditions", 2) },
        { say: `Which languages do your customers write? ${code(LLAMA)} officially supports 8 languages, and its maker names them.\nCheck that yours are among them.`, pic: `The 8 languages of ${LLAMA.name}: English, German, French, Italian, Portuguese, Hindi, Spanish and Thai. Next to them, a message in another language with a question mark.`, panel: scene("chooseConditions", 3) },
        { say: "Then comes what your code needs. The [[context-window|context window]] must hold your longest prompt and its answer.\nAnd the answer must come in a form that your code can read.", pic: "A long prompt and its answer inside a frame, the context window. The answer goes on into a box “your code”.", panel: scene("chooseConditions", 4) },
      ],
    },
    {
      id: "askcondition", kind: "choice",
      ask: "Your shop opens in Japan. A model leads your test set, which holds only English messages. What do you do?",
      options: ["Test them on Japanese messages", "Choose it, as it leads on your test set", "Choose it, if its maker lists Japanese"], ok: 0,
      miss: {
        1: "Your test has no Japanese message, so it says nothing about them.",
        2: "A listed language says that the maker supports it. It does not say how well the model sorts your messages.",
      },
      hint: "What does your test set say about Japanese?",
      then: ["The language is a condition, so drop a model that does not support it. Then add Japanese messages to the test set, and run it again."],
    },
    {
      id: "same", kind: "show", title: "The same test for each model",
      keep: "Run each model on the same test set. Close totals can’t be ranked, so look at the group that matters too.",
      beats: [
        { say: "Now run the models that are left on the same test set, with the same prompt and settings.\nOur six all got the full prompt, at temperature 0.", pic: `Six models. Each one gets the same ${TESTED} messages and the same full prompt, at temperature 0.`, panel: scene("chooseSame", 0) },
        { say: "An answer counts when it names exactly one team, and that team is right.\nThat is how your code reads it.", pic: "One message with its label “delivery”, the answer “Team: delivery”, and the mark “counts”.", panel: scene("chooseSame", 1) },
        { say: `Of ${TESTED}, they get ${listed(BY_RIGHT.map((m) => m.right))} right.\nThe last one is ${code(GEMMA)}, and our model is third with ${OURS.right}.`, pic: `Six points on one line of right answers from 0 to ${TESTED}: ${BY_RIGHT.map((m) => `${m.name} ${m.right}`).join(", ")}.`, panel: scene("chooseSame", 2) },
        { say: `Is ${code(GRANITE)} then the best? Each count has a [[confidence-interval|confidence interval]], a range that shows how exact it is.\nFor ${GRANITE.right} it runs from ${GRANITE.interval[0]} to ${GRANITE.interval[1]}%, and for ${PHI.right} from ${PHI.interval[0]} to ${PHI.interval[1]}%.`, pic: `The same six points, each with its interval as a line. The five lines on the right overlap widely, and the line of ${GEMMA.name} stands apart.`, panel: scene("chooseSame", 3) },
        { say: `A [[sign-test|sign test]] counts the messages where only one of two models is right. Here it finds no clear difference between any two of the first five.\nSo these ${TESTED} messages can’t put the five in an order.`, pic: "A frame around the five points, with the label “no clear order”.", panel: scene("chooseSame", 4) },
        { say: `A total can also hide the group that matters. Of the ${SAFETY_N} safety messages, ${code(LLAMA)} finds ${LLAMA.safety}.\n${code(QWEN)} finds ${QWEN.safety}, with ${LLAMA.right - QWEN.right} fewer right in all.`, pic: `For each model, the safety messages found out of ${SAFETY_N}: ${BY_RIGHT.map((m) => `${m.name} ${m.safety}`).join(", ")}. ${LLAMA.name} and ${QWEN.name} are marked.`, panel: scene("chooseSame", 5) },
      ],
    },
    {
      id: "askcount", kind: "choice",
      ask: "On 40 cases, model A gets 36 right and model B gets 34. Neither misses an urgent one. A teammate writes “A is more accurate”. What do you say?",
      options: ["That is right, as 36 of 40 beats 34 of 40", "Too few cases to say, so add more", "Run A again until it reaches 37 of 40"], ok: 1,
      miss: {
        0: "A gap of 2 cases in 40 is small. Other cases can turn it around.",
        2: "A second run of the same cases adds no new case. And a higher number is not the aim.",
      },
      hint: "How wide is the range of a score from 40 cases?",
      then: ["2 of 40 is too small a gap to call one more accurate. Add cases, and until then choose by something else, such as the cost."],
    },
    {
      id: "enough", kind: "show", title: "Say what is good enough",
      keep: "Set your limits before you look. Among the models that pass, take the lowest total cost, calls and mistakes together.",
      beats: [
        { say: `Then how do you choose? Say what is good enough before you look at the results.\nWe set two limits: at least ${BAR.right} right, and at least ${BAR.safety} of the ${SAFETY_N} safety messages.`, pic: `Two empty scales, right answers and safety messages found, each with its limit: at least ${BAR.right}, and at least ${BAR.safety} of ${SAFETY_N}.`, panel: scene("chooseEnough", 0) },
        { say: "We wrote them down before we ran the new models.\nA limit that you set after the results can move until your favourite passes.", pic: "A note with the two limits, written first. The results come after it.", panel: scene("chooseEnough", 1) },
        { say: `Now hold the six results against them.\nOnly one model passes both: ${code(QWEN)}, one of the smaller ones.`, pic: `A chart with right answers across and safety found up, with both limit lines. Only ${QWEN.name} stands past both lines.`, panel: scene("chooseEnough", 2) },
        { say: `It has ${QWEN.right} right, one above the limit, and ${QWEN.safety} safety messages, exactly at the limit.\nOn other messages it could fail, so say that when you report it.`, pic: `The point of ${QWEN.name}, just past the line at ${BAR.right} and on the line at ${BAR.safety}.`, panel: scene("chooseEnough", 3) },
        { say: "When several models pass, take the one that costs least, with its mistakes counted.\nA wrong answer costs something too, and it can cost far more than the call.", pic: "For one model, two costs that add up: its calls, and its wrong answers.", panel: scene("chooseEnough", 4) },
      ],
    },
    {
      id: "askenough", kind: "choice",
      ask: "Your limit was no wrong refund in 100 test cases. The best model makes 1, and the launch is tomorrow. What do you do?",
      options: ["Change the limit to 1, as 1 of 100 is small", "Take the model with the most right answers", "Keep it, and let a person approve refunds"], ok: 2,
      miss: {
        0: "A limit that moves after the result is no limit. A wrong refund costs the same as before.",
        1: "A high total says nothing about refunds. The limit is about the mistake that costs money.",
      },
      hint: "What did you decide before you saw the result, and why?",
      then: ["No model passes, so no model may pay a refund alone. A person approves each one until a model or a prompt passes."],
    },
    {
      id: "version", kind: "show", title: "The choice does not last",
      keep: "Write the exact version into your code. Versions get retired, so keep the test set to decide again.",
      beats: [
        { say: "Say you choose a model, and write its name into your code.\nWhat does that name stand for?", pic: "A line of code with the name of a model, and a question mark at the model that it calls.", panel: scene("chooseVersion", 0) },
        { say: "Some names stand for one fixed version, a [[model-version|snapshot]].\nOthers move to a newer version when the provider releases one.", pic: "Two names. One points to one version and stays. The other moves from an old version to a new one.", panel: scene("chooseVersion", 1) },
        { say: "With a name that moves, the model behind your call can change, while your code stays the same.", pic: "The same line of code on two days. On the second day, another version answers.", panel: scene("chooseVersion", 2) },
        { say: "A fixed version does not last for ever. First the provider announces its end: [[deprecation|deprecation]].\nOn a later date, the version is retired.", pic: "A line of time: first the announcement of deprecation, and later the day when the version is retired.", panel: scene("chooseVersion", 3) },
        { say: "At Anthropic, a call to a retired model then fails.\nAt Google, one retired name now answers old projects with a newer model.", pic: "Two calls to a retired name: one gets an error, and the other gets an answer from a newer model.", panel: scene("chooseVersion", 4) },
        { say: "So write the exact version into your code, and keep your test set.\nWhen the version goes, the same test decides again.", pic: "The code with an exact version, next to the test set. An arrow leads from the test set to the next version.", panel: scene("chooseVersion", 5) },
      ],
    },
    {
      id: "askversion", kind: "choice",
      ask: "Since Monday, your bot sorts worse. Your code did not change, and it calls a name that ends in `-latest`. What do you check first?",
      options: ["Which version answers that name now", "Whether the test set is now too old", "Whether your prompt has grown too long"], ok: 0,
      miss: {
        1: "The test set did not change what the bot does. Run it after you know what answers.",
        2: "Your code did not change, so the prompt is as it was.",
      },
      hint: "What can change when your code does not?",
      then: ["Such a name can move to a new version. Find the version, run your test set on it, and write the version that passes into your code."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Conditions, a few names, your test, your limits, the total cost, and then the exact version in your code.",
      beats: [
        { say: "You start with many models.\nThe conditions drop the ones that you may not use, or that can’t do the job.", pic: "Many model names. A first gate, the conditions, takes some of them out.", panel: scene("chooseWhole", 0) },
        { say: "A public score helps you pick a few of the rest to try.", pic: "From the names that are left, a public score picks a few.", panel: scene("chooseWhole", 1) },
        { say: "Your test set runs each of these, with the same prompt and settings.", pic: "Each of the few gets the same test set with the same prompt.", panel: scene("chooseWhole", 2) },
        { say: "The limits that you set before drop those that are not good enough.", pic: "A second gate, the limits, takes out the models that fail them.", panel: scene("chooseWhole", 3) },
        { say: "Of the ones that pass, the total cost picks one: calls and mistakes together.", pic: "Of the models that passed, the one with the lowest total is marked.", panel: scene("chooseWhole", 4) },
        { say: "You write its exact version into your code, and keep the test set for the next choice.", pic: "The chosen version stands in the code, and the test set stays next to it.", panel: scene("chooseWhole", 5) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can use a leaderboard for what it is, test models on your own job, and pick one.\nNext, you count mistakes and slow calls, and write the choice as code." },
    {
      id: "why", kind: "show", title: "Why not the largest one?",
      keep: "Size and fame are not your test. A vote leaderboard shows what people liked, on their own questions.",
      beats: [
        { say: `Two ways look easier than a test: take the largest model, or the one that everybody uses.\nThe largest of our six is ${code(PHI)}, with ${one(PHI.parameters)} billion parameters.`, pic: `The six models in the order of their size, from ${one(BY_SIZE[0]!.parameters)} to ${one(BY_SIZE.at(-1)!.parameters)} billion parameters. The largest, ${PHI.name}, is marked.`, panel: scene("chooseWhy", 0) },
        { say: `In our test it is fifth, with ${PHI.right} right.\nIts size gave it no lead that this test can see.`, pic: `The six counts in their order, with ${PHI.name} fifth.`, panel: scene("chooseWhy", 1) },
        { say: "The other way follows what people like. A vote leaderboard measures that.\nA person sees two answers from models without names, and votes for the better one.", pic: "One question, two answers from model A and model B without names, and a vote for one of them.", panel: scene("chooseWhy", 2) },
        { say: "So such a list shows which answers people liked, on their own questions.\nYour job has other questions.", pic: "The votes of many people on many questions, and next to them your six teams.", panel: scene("chooseWhy", 3) },
        { say: "One study of a vote leaderboard says that some makers test many versions in private there, and publish only the best.\nThe team of that leaderboard answers that the effect is smaller than the study says.", pic: "Many private versions of one model, and only the best one goes onto the list.", panel: scene("chooseWhy", 4) },
      ],
    },
    {
      id: "hand", kind: "show", title: "What the mistakes cost",
      keep: "Total cost = cost of the calls + wrong answers × price of a mistake.",
      beats: [
        { say: "You have given each error a price before.\nNow add one more part to the sum: the cost of the calls.", pic: "Total = cost of the calls + wrong answers × price of one mistake.", panel: scene("chooseHand", 0) },
        { say: `Say a small model costs ${two(HAND.small.calls)} euros for 1,000 messages, and sends ${HAND.small.wrong} of them to the wrong team.\nA large one costs ${two(HAND.large.calls)} euros, and sends ${HAND.large.wrong} wrong.`, pic: `Two rows for 1,000 messages. Small: calls ${two(HAND.small.calls)} euros, ${HAND.small.wrong} wrong. Large: calls ${two(HAND.large.calls)} euros, ${HAND.large.wrong} wrong.`, panel: scene("chooseHand", 1) },
        { say: `Say a wrong team costs ${HAND.mistake} euro, as a person has to move the message.\nThe small model costs ${two(HAND.small.calls)} + ${HAND.small.wrong} × ${HAND.mistake} = ${two(small)} euros.`, pic: `Under the small model: ${two(HAND.small.calls)} + ${HAND.small.wrong} × ${HAND.mistake} = ${two(small)} euros.`, panel: scene("chooseHand", 2) },
        { say: `The large one costs ${two(HAND.large.calls)} + ${HAND.large.wrong} × ${HAND.mistake} = ${two(large)} euros.\nIts calls cost ten times as much, and in all it is far cheaper.`, pic: `Under the large model: ${two(HAND.large.calls)} + ${HAND.large.wrong} × ${HAND.mistake} = ${two(large)} euros, next to ${two(small)}.`, panel: scene("chooseHand", 3) },
      ],
    },
    {
      id: "handask", kind: "number",
      ask: `Now say a wrong team costs only ${two(HAND.cheap)} euros. What does the small model cost for 1,000 messages?`,
      value: Math.round(smallCheap * 100) / 100, tolerance: 0.001, unit: "euros",
      hint: `The calls cost the same as before. Only the price of each of the ${HAND.small.wrong} mistakes is new.`,
      then: [`${two(HAND.small.calls)} + ${HAND.small.wrong} × ${two(HAND.cheap)} = ${two(smallCheap)} euros.`],
    },
    {
      id: "even", kind: "show", title: "The price of a mistake decides",
      keep: "Which model is cheaper depends on your price of a mistake, so put that price into the sum.",
      beats: [
        { say: `The large one now costs ${two(HAND.large.calls)} + ${HAND.large.wrong} × ${two(HAND.cheap)} = ${two(largeCheap)} euros.\nSo at this price of a mistake, the small model wins, with ${two(smallCheap)}.`, pic: `Two totals at ${two(HAND.cheap)} euros a mistake: small ${two(smallCheap)}, large ${two(largeCheap)}.`, panel: scene("chooseHand", 4) },
        { say: `When do both cost the same? The large one costs ${two(moreCalls)} euros more to call, and saves ${saved} mistakes.\n${two(moreCalls)} ÷ ${saved} is ${two(moreCalls / saved)} euros a mistake.`, pic: `A line of the price of a mistake, with a mark at ${two(moreCalls / saved)} euros. Below it the small model is cheaper, and above it the large one.`, panel: scene("chooseHand", 5) },
        { say: `Take small example prices for our six models, and ${HAND.mistake} euro for a mistake.\nFor 1,000 messages, ${code(GRANITE)} then costs ${two(GRANITE.calls_euros)} euros in calls and ${GRANITE.mistakes} euros in mistakes.`, pic: `For ${GRANITE.name}, a bar for the calls, ${two(GRANITE.calls_euros)} euros, too short to see, and a long bar for the mistakes, ${GRANITE.mistakes} euros.`, panel: scene("chooseHand", 6) },
        { say: "So here the price of a call hardly matters.\nIt matters when a mistake is cheap, or when prices are far apart.", pic: "The two bars again, with the part of the calls marked.", panel: scene("chooseHand", 7) },
        { say: "In December 2026, one maker’s large model cost 40 times as much for each token as its small one.\nSo calculate with your own prices.", pic: "Two price tags of one maker: the large model at 40 times the small one.", panel: scene("chooseHand", 8) },
      ],
    },
    {
      id: "slow", kind: "show", title: "The slow calls",
      keep: "The p95 latency is the time that 95 of 100 calls do not pass. Look at it next to the middle time.",
      beats: [
        { say: `Cost is not all. Latency is the time that a customer waits for an answer.\nTake ${TIMES.length} calls, and put their times in order.`, pic: `Twenty times in order, in seconds: ${TIMES.join(", ")}.`, panel: scene("chooseSlow", 0) },
        { say: `The mean is ${Math.round(TIMES_MEAN * 1000) / 1000} seconds, and ${UNDER_MEAN} of the ${TIMES.length} calls are faster than that.\nSo the mean does not show how long the slow ones take.`, pic: `A mark for the mean at ${Math.round(TIMES_MEAN * 1000) / 1000} seconds. ${TIMES.length - UNDER_MEAN} calls stand to its right.`, panel: scene("chooseSlow", 1) },
        { say: `Count along the order instead. 95 of 100 calls are ${place} of these ${TIMES.length}, and the time at place ${place} is ${TIMES_P95} seconds.\nThis is the [[p95-latency|p95 latency]].`, pic: `The time at place ${place}, ${TIMES_P95} seconds, is marked as p95.`, panel: scene("chooseSlow", 2) },
        { say: `So 95% of the calls take ${TIMES_P95} seconds or less.\nThe others take longer, such as the one of ${TIMES.at(-1)} seconds.`, pic: `The first ${place} times are framed, and the last one, ${TIMES.at(-1)} seconds, stands outside.`, panel: scene("chooseSlow", 3) },
      ],
    },
    {
      id: "askslow", kind: "number",
      ask: "Of 40 calls, 37 take 1 second each and 3 take 20 seconds each. What is the p95 latency, in seconds?",
      value: 20, tolerance: 0, unit: "seconds",
      hint: "Put the 40 times in order. Which place is 95 of 100 of them?",
      then: ["95% of 40 is 38, and the time at place 38 is 20 seconds. The middle time is still 1 second."],
    },
    {
      id: "breaks", kind: "show", title: "A fast model with slow calls",
      keep: "Look at p95, not only the middle. Read the slow answers, as they can be the wrong ones too.",
      beats: [
        { say: `Now a real case. In our test, half of the calls of ${code(GRANITE)} took ${two(GRANITE.median)} seconds or less.\nIts p95 was ${one(GRANITE.p95)} seconds.`, pic: `A line of time with two marks for ${GRANITE.name}: the middle time at ${two(GRANITE.median)} seconds, and p95 at ${one(GRANITE.p95)} seconds.`, panel: scene("chooseLimit", 0) },
        { say: `In ${LONG.count} of its ${TESTED} answers, it names a team and writes on, up to the limit of ${LONG.limit} tokens.\nAll ${LONG.two_requests} are messages with two requests.`, pic: `The message “${LONG.example.text}” and the start of the answer: “${LONG_START[0]}”, then “${LONG_START[1]}”. The answer goes on to the limit of ${LONG.limit} tokens.`, panel: scene("chooseLimit", 1) },
        { say: `And ${LONG.several} of the ${TESTED} answers name several teams, most of them among the long ones.\nYour code can’t take a team from those.`, pic: `The long answer goes on and names more teams. A box “your code” gets several names, and takes none.`, panel: scene("chooseLimit", 2) },
        { say: `Your code needs only the team, and the team comes first.\nSo set the limit of this call to ${SHORT.limit} tokens in place of ${LONG.limit}.`, pic: `The request with max_tokens ${SHORT.limit} in place of ${LONG.limit}.`, panel: scene("chooseLimit", 3) },
      ],
    },
    {
      id: "limitguess", kind: "choice", guess: true,
      ask: `With a limit of ${SHORT.limit} output tokens, what happens to the ${GRANITE.right} right answers?`,
      options: ["Fewer, as answers get cut", "The same, as only text is lost", "More, as some can then be read"], ok: 2,
      miss: {},
      hint: "What did your code do with an answer that named several teams?",
      then: [`${SHORT.right} are right, ${SHORT.better} more. Each of those ${SHORT.better} named several teams before, and is now cut before the second name.`, `And p95 falls from ${one(GRANITE.p95)} to ${two(SHORT.p95)} seconds.`],
    },
    {
      id: "limit", kind: "show", title: "One setting repaired it",
      keep: "A setting, such as the limit of output tokens, is a part of what you test. Try a repair on new messages.",
      beats: [
        { say: `Now ${SHORT.cut} of the ${TESTED} answers are cut, and their stop reason says so.\nHere your code reads the team anyway, as the team stands first.`, pic: "An answer that starts with the team, in a reply with the stop reason max_tokens. Your code takes the team.", panel: scene("chooseLimit", 4) },
        { say: "So this limit fits one model and one prompt.\nChange one of them, and read the answers again.", pic: "Two answers. One starts with the team, and the cut comes after it. One writes a reason first, and the cut comes before the team.", panel: scene("chooseLimit", 5) },
        { say: `We found this repair on the test messages themselves.\nSo try it on new messages before you believe the ${SHORT.right}.`, pic: `The ${TESTED} test messages, and next to them a set of new messages that the repair has not seen.`, panel: scene("chooseLimit", 6) },
        { say: `If it holds, ${code(GRANITE)} passes both limits, with ${SHORT.right} and ${SHORT.safety}.\nIts 1,000 messages would cost ${Math.round(SHORT.total_euros)} euros, and those of ${code(QWEN)} ${Math.round(QWEN.total_euros)}.`, pic: `Two totals for 1,000 messages: ${GRANITE.name} with the limit ${Math.round(SHORT.total_euros)} euros, and ${QWEN.name} ${Math.round(QWEN.total_euros)} euros.`, panel: scene("chooseLimit", 7) },
      ],
    },
    {
      id: "askcut", kind: "choice",
      ask: `Your model writes its reason first, and the team at the end. A teammate sets a limit of ${SHORT.limit} tokens to end the slow calls. What happens?`,
      options: ["Most answers are cut before the team", "The answers get short and keep the team", "p95 grows, as more calls are cut"], ok: 0,
      miss: {
        1: "The model does not fit its answer to the limit. It is cut where it is, and the team was still to come.",
        2: "A cut call ends sooner, so its time falls. The problem is what is left of the answer.",
      },
      hint: "Where in the answer does the team stand?",
      then: ["The limit cuts whatever comes last, and here that is the team. Ask for the team first, or keep the limit above a full answer."],
    },
    {
      id: "together", kind: "show", title: "A model and its prompt",
      keep: "A test compares a model with its prompt and its settings, so a change of prompt can change the order.",
      beats: [
        { say: "Would the order be the same with another prompt?\nWe took the examples out of the full prompt, and ran all six models again.", pic: `The full prompt without its examples, and the same ${TESTED} messages.`, panel: scene("chooseTogether", 0) },
        { say: `${code(LLAMA)} got ${LLAMA.bare_prompt} right without them, and ${LLAMA.right} with them.\n${code(PHI)} got ${PHI.bare_prompt} both times.`, pic: `Two counts for each of two models, without and with examples: ${LLAMA.name} ${LLAMA.bare_prompt} and ${LLAMA.right}, ${PHI.name} ${PHI.bare_prompt} and ${PHI.right}.`, panel: scene("chooseTogether", 1) },
        { say: `So the order changed. Without examples, ${code(BY_BARE[0]!)} is first, and ${code(BY_BARE.at(-1)!)} is last.`, pic: `Two orders side by side. With examples: ${BY_RIGHT.map((m) => m.name).join(", ")}. Without: ${BY_BARE.map((m) => m.name).join(", ")}.`, panel: scene("chooseTogether", 2) },
        { say: "A test compares a model together with its prompt and its settings.\nWhen one of them changes, run the test again.", pic: "Pairs of a model and a prompt, each with its own count.", panel: scene("chooseTogether", 3) },
      ],
    },
    {
      id: "asktogether", kind: "choice",
      ask: "Model B costs far less than A, and gets 10 fewer right on your test. Both ran one prompt, which you wrote while you tested A. A teammate says that B is out. What do you say?",
      options: ["Try B with a prompt made for it, then decide", "Agree, as both ran the very same test", "Run B again, with the same prompt and settings"], ok: 0,
      miss: {
        1: "The same test was not equal here. The prompt was made to fit one of the two.",
        2: "The same prompt and settings give about the same count again. They can’t show what B does with another prompt.",
      },
      hint: "What did B’s score belong to?",
      then: ["B’s score belongs to B with that prompt. In our test, one change of the prompt moved a model from second to last."],
    },
    {
      id: "winner", kind: "show", title: "The best of six",
      keep: "The winner of many tries looks better than it is, so score it once on messages that played no part.",
      beats: [
        { say: `One more trap: you try six models and keep the winner, so part of its lead can be luck.\nWe cut our ${TESTED} messages into two halves, many times.`, pic: `The ${TESTED} messages cut into two halves of ${HALVES.half}, again and again. The winner of one half is marked.`, panel: scene("chooseTogether", 4) },
        { say: `On average, the winner of one half of ${HALVES.half} got ${one(HALVES.more_on_own_half)} more right there than on the other half.\nSo score your choice on messages that you kept aside.`, pic: `Two bars for the winner: its count on the half that chose it, and ${one(HALVES.more_on_own_half)} fewer on the other half.`, panel: scene("chooseTogether", 5) },
      ],
    },
    {
      id: "cascade", kind: "show", title: "A small model first",
      keep: "A cascade asks a small model first and sends the doubtful messages on, so some messages pay for both.",
      beats: [
        { say: "Must every message go to one model? You can ask a small one first, and send only the doubtful ones to a large one.\nThis is a [[cascade|cascade]].", pic: "Messages go to a small model. Most of its answers go out, and a few messages go on to a large model.", panel: scene("chooseCascade", 0) },
        { say: "But how does code see doubt? A wrong team is a valid name too.\nSo ask the small model twice, with two prompts, and compare the answers.", pic: "One message, two prompts, and two answers of the small model. When they differ, the message goes on.", panel: scene("chooseCascade", 1) },
        { say: `Say a small call costs ${PAIR.small} and a large one ${PAIR.large}, and ${PAIR.share * 100} of 100 messages go on.\nThe two small calls cost ${2 * PAIR.small}, and the large calls add ${PAIR.share} × ${PAIR.large} = ${PAIR.share * PAIR.large}.`, pic: `For one message: ${PAIR.small} + ${PAIR.small} for the two small calls, and ${PAIR.share} × ${PAIR.large} for the large one.`, panel: scene("chooseCascade", 2) },
        { say: `That is ${PAIR_COST} for each message, and not ${PAIR.large}.`, pic: `${2 * PAIR.small} + ${PAIR.share * PAIR.large} = ${PAIR_COST}, next to ${PAIR.large} for the large model alone.`, panel: scene("chooseCascade", 3) },
      ],
    },
    {
      id: "askcascade", kind: "number",
      ask: "Now a small call costs 2 and a large one 20. You ask the small one twice, and 30 of 100 messages go on. What does a message cost?",
      value: 10, tolerance: 0,
      hint: "First the two small calls, and then the share of the large ones.",
      then: ["2 × 2 + 0.3 × 20 = 10. The large model alone costs 20."],
    },
    {
      id: "doubt", kind: "show", title: "Does it catch the mistakes?",
      keep: "A cascade can gain or lose, so test it as one system. Model routing picks the model before the call.",
      beats: [
        { say: `We asked ${code(QWEN)} with the full prompt, and again without the examples.\nWhen the two answers differ, our model takes the message.`, pic: `The small model ${QWEN.name} with two prompts, and behind it our model, ${OURS.name}, with the full prompt.`, panel: scene("chooseCascade", 4) },
        { say: `The answers differed on ${CASCADE.sent} of ${TESTED} messages, with ${CASCADE.found} of the ${CASCADE.mistakes_of_small} mistakes of ${code(QWEN)} among them.\nThe other ${CASCADE.sent_though_right} were right already.`, pic: `${TESTED} boxes, one for each message. ${CASCADE.sent} are marked as sent on: ${CASCADE.found} were wrong at first, and ${CASCADE.sent_though_right} were right.`, panel: scene("chooseCascade", 5) },
        { say: `In the end ${CASCADE.right} are right, and our model alone gets ${CASCADE.large_alone}.\n${CASCADE.better} messages got better and ${CASCADE.worse} worse, which can be chance.`, pic: `Two totals: the cascade ${CASCADE.right}, our model alone ${CASCADE.large_alone}. Under them, ${CASCADE.better} better and ${CASCADE.worse} worse.`, panel: scene("chooseCascade", 6) },
        { say: `It also takes longer, as the calls add up.\nHalf of the messages took ${two(CASCADE.median)} seconds or less. With our model alone, that time was ${two(CASCADE.large_median)}.`, pic: `Two times side by side: our model alone ${two(CASCADE.large_median)} seconds, and the cascade ${two(CASCADE.median)} seconds.`, panel: scene("chooseCascade", 7) },
        { say: `With ${code(GEMMA)} as the small model, the cascade gets ${WEAK.right} right, fewer than the large model alone.\nSo test a cascade as one system.`, pic: `A third total, ${WEAK.right}, for the cascade with ${GEMMA.name}, below the ${WEAK.large_alone} of our model alone.`, panel: scene("chooseCascade", 8) },
        { say: "Code or a small model can also decide at the start which model gets a message.\nThis is [[model-routing|model routing]].", pic: "A message goes into a box “router”, which sends it to a small model or to a large one.", panel: scene("chooseCascade", 9) },
      ],
    },
    {
      id: "askrouting", kind: "choice",
      ask: "A small model makes most of its mistakes twice in the same way. You build a cascade that asks it twice. What do you get?",
      options: ["Little, as those mistakes never go on", "A lot, as the large model checks each one", "A lot, as two asks are safer than one"], ok: 0,
      miss: {
        1: "The large model gets only the messages where the two answers differ.",
        2: "Two equal answers look sure, also when both are wrong.",
      },
      hint: "Which messages does the large model get to see?",
      then: ["Only a difference sends a message on. A mistake that comes twice looks like a sure answer, so you need another sign of doubt."],
    },
    {
      id: "nomodel", kind: "show", title: "What no model repairs",
      keep: "Some messages fail with every model, and those need a change in the prompt or in the code.",
      beats: [
        { say: `${ALL_WRONG} of the ${TESTED} messages are wrong for all six models.\nOne says: “${MISSED.text}”`, pic: "The message about the cushion and the charger, and six answers: all say returns.", panel: scene("chooseNone", 0) },
        { say: "The charger melted, so a rule of the prompt sends this message to safety.\nAll six models send it to returns.", pic: "The rule about melting next to the message. All six answers, returns, are marked as wrong.", panel: scene("chooseNone", 1) },
        { say: "A new model would not repair this. Your prompt or your code must.\nA check in code for words such as “melt” finds this one.", pic: "Code looks for safety words in the message, finds “melted”, and sends the message to safety.", panel: scene("chooseNone", 2) },
      ],
    },
    {
      id: "build", kind: "build", title: "Build the choice", keep: "You wrote the cost with mistakes, the p95 latency, the limits and the choice of a model.",
      task: [
        "`total_cost(calls, cost_of_a_call, wrong, tested, cost_of_a_mistake)` gives the cost of all calls and of the mistakes to expect. `p95(times)` gives the p95 latency.",
        "`good_enough(right, safety, least_right, least_safety)` says if a model keeps both limits. `best_model(models, least_right, least_safety, calls, cost_of_a_mistake)` gives the name of the cheapest model that is good enough, or `None`.",
      ],
      given: GIVEN,
      data: ["model_runs"],
      parts: [
        {
          title: "Calls and mistakes",
          say: "The calls are easy: the price of one, times how many. For the mistakes, `share_wrong` is the share of wrong answers on your test set. With no test case, there is no share. How many wrong answers do you expect in all the calls?",
          code: "def total_cost(calls, cost_of_a_call, wrong, tested, cost_of_a_mistake):\n    if tested == 0:\n        return None\n    share_wrong = wrong / tested\n    mistakes = ___\n    return calls * cost_of_a_call + mistakes * cost_of_a_mistake\n",
          fill: ["calls * share_wrong"],
          python: [{ code: "return None", means: "`None` is Python’s word for “no value”. The function stops here." }],
          tests: [
            { why: "The small model, as you calculated it", call: "total_cost(1000, 0.0002, 80, 1000, 1)", want: two(small).replace(/0$/, "") },
            { why: "The large model", call: "total_cost(1000, 0.002, 20, 1000, 1)", want: String(large) },
            { why: "30 wrong of 150 on the test set, for 1,000 calls", call: "total_cost(1000, 0.0002, 30, 150, 1)", want: "200.2" },
            { why: "No test case, so there is no share to count with", call: "total_cost(1000, 0.0002, 0, 0, 1)", want: "None" },
          ],
          hint: "If 2 of 10 answers are wrong, then 1,000 calls have about 200 wrong ones.",
        },
        {
          title: "The slow calls",
          say: "`ordered` holds the times from fast to slow, and `count` is how many there are. By hand, you took place 19 of 20. Which place do you take, before it is rounded up?",
          code: "def p95(times):\n    count = len(times)\n    if count == 0:\n        return None\n    ordered = sorted(times)\n    place = math.ceil(___)\n    return ordered[place - 1]\n",
          fill: ["count * 95 / 100"],
          python: [
            { code: "sorted(times)", means: "A new list with the same numbers, from small to large." },
            { code: "math.ceil(…)", means: "Rounds up: 7.6 becomes 8, and 19 stays 19." },
            { code: "ordered[place - 1]", means: "Python counts places from 0, so place 19 is `ordered[18]`." },
          ],
          tests: [
            { why: "The 20 times that you counted by hand", call: `p95([0.4, 0.3, 0.5, 0.4, 2.9, 0.3, 0.6, 0.4, 0.5, 0.3, 0.4, 0.7, 0.3, 0.5, 0.4, 1.8, 0.3, 0.4, 0.5, 0.6])`, want: String(TIMES_P95) },
            { why: "8 calls: 7.6 is rounded up to the 8th", call: "p95([3, 1, 4, 8, 5, 2, 7, 6])", want: "8" },
            { why: "No call, so there is no time", call: "p95([])", want: "None" },
          ],
          hint: "95 of 100 of `count` places.",
        },
        {
          title: "Good enough",
          say: "A model is good enough only when it keeps both limits. `right` must be at least `least_right`, and `safety` at least `least_safety`. When is it good enough?",
          code: "def good_enough(right, safety, least_right, least_safety):\n    return ___\n",
          fill: ["right >= least_right and safety >= least_safety"],
          tests: [
            { why: "One right above the limit, and safety exactly at it", call: `good_enough(${QWEN.right}, ${QWEN.safety}, ${BAR.right}, ${BAR.safety})`, want: "True" },
            { why: "Many right, but too few safety messages", call: `good_enough(${LLAMA.right}, ${LLAMA.safety}, ${BAR.right}, ${BAR.safety})`, want: "False" },
            { why: "All safety messages, but too few right in all", call: "good_enough(90, 30, 120, 27)", want: "False" },
            { why: "Exactly at both limits is good enough", call: "good_enough(120, 27, 120, 27)", want: "True" },
          ],
          hint: "Both must hold. `>=` means at least, and `and` joins two things that must both be true.",
        },
        {
          title: "The choice",
          say: "`models` holds five values for each model: name, right, safety, tested and the cost of a call. Only a good enough model is counted. How many of its answers were wrong? And when does it take the place of the best one so far?",
          code: "def best_model(models, least_right, least_safety, calls, cost_of_a_mistake):\n    best_name = None\n    best_total = None\n    for name, right, safety, tested, cost_of_a_call in models:\n        if good_enough(right, safety, least_right, least_safety):\n            wrong = ___\n            total = total_cost(calls, cost_of_a_call, wrong, tested, cost_of_a_mistake)\n            first = best_total is None\n            if first or ___:\n                best_name = name\n                best_total = total\n    return best_name\n",
          fill: ["tested - right", "total < best_total"],
          python: [
            { code: "for name, right, safety, tested, cost_of_a_call in models:", means: "This goes through the models one by one, and gives each of the five values its name." },
            { code: "best_total is None", means: "True while no model has a total yet." },
          ],
          tests: [
            { why: "The cheaper one misses too many safety messages", call: "best_model([('small', 130, 20, 150, 0.0001), ('large', 130, 29, 150, 0.01)], 120, 27, 1000, 0.001)", want: "'large'" },
            { why: "Two are good enough: the lower total wins", call: "best_model([('small', 121, 27, 150, 0.0001), ('large', 140, 29, 150, 0.01)], 120, 27, 1000, 1)", want: "'large'" },
            { why: "When a mistake costs little, the cheaper calls win", call: "best_model([('small', 121, 27, 150, 0.0001), ('large', 140, 29, 150, 0.01)], 120, 27, 1000, 0.001)", want: "'small'" },
            { why: "No model is good enough", call: "best_model([('small', 100, 30, 150, 0.0001), ('large', 140, 20, 150, 0.01)], 120, 27, 1000, 1)", want: "None" },
          ],
          hint: "Wrong is what is left of `tested` without the right ones. A new model wins when its total is lower.",
        },
      ],
      play: PLAY,
      tries: {
        say: "Try another line. A press puts it last and runs it.",
        lines: [
          { name: "without the limit of 10", code: `print(best_model(rows_of(model_runs)[:6], ${BAR.right}, ${BAR.safety}, 1000, 1))` },
          { name: "six models, safety at 22", code: `print(best_model(rows_of(model_runs)[:6], ${BAR.right}, ${LLAMA.safety}, 1000, 1))` },
          { name: "a mistake that costs almost nothing", code: "for price in [1, 0.001, 0.0001]:\n    print(price, best_model(rows_of(model_runs), 80, 0, 1000, price))" },
          { name: "limits that nothing passes", code: "print(best_model(rows_of(model_runs), 140, 29, 1000, 1))" },
        ],
      },
      starter: STARTER,
      tests: [
        { why: "The small model, as you calculated it", call: "total_cost(1000, 0.0002, 80, 1000, 1)", want: two(small).replace(/0$/, "") },
        { why: "The 20 times that you counted by hand", call: `p95([0.4, 0.3, 0.5, 0.4, 2.9, 0.3, 0.6, 0.4, 0.5, 0.3, 0.4, 0.7, 0.3, 0.5, 0.4, 1.8, 0.3, 0.4, 0.5, 0.6])`, want: String(TIMES_P95) },
        { why: "Many right, but too few safety messages", call: `good_enough(${LLAMA.right}, ${LLAMA.safety}, ${BAR.right}, ${BAR.safety})`, want: "False" },
        { why: "Two are good enough: the lower total wins", call: "best_model([('small', 121, 27, 150, 0.0001), ('large', 140, 29, 150, 0.01)], 120, 27, 1000, 1)", want: "'large'" },
        { why: "No model is good enough", call: "best_model([('small', 100, 30, 150, 0.0001), ('large', 140, 20, 150, 0.01)], 120, 27, 1000, 1)", want: "None" },
      ],
      hints: [
        "For the mistakes, multiply the calls by the share of wrong answers. For p95, the place is 95 of 100 of the count.",
        "`good_enough` needs both limits, joined by `and`. A model is wrong in `tested - right` answers.",
        "In `best_model`, a model wins when it is the first that passes, or when its total is lower than `best_total`.",
      ],
      solution: SOLUTION,
      then: [
        `Of the six, only ${code(QWEN)} is good enough. With the limit of ${SHORT.limit} tokens, ${code(GRANITE)} is too, and it costs less.`,
        "Why not ship it today? We found that limit on these messages, so it must first pass new ones.",
        "Your functions give `None` when there is no test case or no time. A real app must say what it does then.",
      ],
    },
  ],
  links: [
    { title: "Let’s talk about LLM evaluation", from: "Clémentine Fourrier, Hugging Face", url: "https://huggingface.co/blog/clefourrier/llm-evaluation", type: "Article", level: "Easy", length: "a short article", why: "What a benchmark is made of, and how test questions get into training text.", part: "“Benchmarks”, down to the paragraph on contamination", ask: "Why can a high public score mislead you?" },
    { title: "Choosing the right model", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/about-claude/models/choosing-a-model", type: "Docs", level: "Easy", length: "about 3 minutes", why: "The same steps from one maker’s view, with its own models as examples.", part: "“Establish key criteria” and “Decide whether to upgrade or change models”", ask: "What do you need before you change a model?" },
    { title: "A Careful Examination of Large Language Model Performance on Grade School Arithmetic", from: "Zhang and others", url: "https://arxiv.org/abs/2405.00332", type: "Paper", level: "Medium", length: "the first two pages", why: "New questions of the same kind, and which models scored lower on them.", part: "The abstract and the introduction", ask: "Did every model learn the test questions?" },
    { title: "The Leaderboard Illusion", from: "Singh and others", url: "https://arxiv.org/abs/2504.20879", type: "Paper", level: "Medium", length: "the first two pages", why: "How a vote leaderboard can favour those who test many versions.", part: "The abstract and the introduction", ask: "What can a maker do before a release that moves its rank?" },
  ],
  sources: [
    { title: "Let’s talk about LLM evaluation", from: "Clémentine Fourrier, Hugging Face", url: "https://huggingface.co/blog/clefourrier/llm-evaluation", year: 2024, backs: "A benchmark is a set of inputs with right answers and a way to count. Public questions can end up in training text." },
    { title: "A Careful Examination of LLM Performance on Grade School Arithmetic", from: "Zhang and others", url: "https://arxiv.org/abs/2405.00332", year: 2024, backs: "On new questions of the same kind, some models scored up to 8% lower, and many hardly did." },
    { title: "The Leaderboard Illusion", from: "Singh and others", url: "https://arxiv.org/abs/2504.20879", year: 2025, backs: "Some makers test many versions in private before a release, and publish the best." },
    { title: "Model IDs and versions", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions", year: 2026, backs: "A model ID is a fixed version, and an older kind of name moves to a newer one." },
    { title: "Model deprecations", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/about-claude/model-deprecations", year: 2026, backs: "A model is announced as deprecated before it is retired, and calls to a retired model fail." },
    { title: "Gemini deprecations", from: "Google docs", url: "https://ai.google.dev/gemini-api/docs/deprecations", year: 2026, backs: "Calls to one retired model name go to a newer model." },
  ],
};
