import type { Lesson } from "../types";
import { scene } from "./scene";
import { MODELS, GRANITE, LLAMA, OURS, QWEN, PHI, GEMMA, BY_RIGHT, TESTED, SAFETY_N, BAR, SHORT, LONG, LONG_START, HALVES, CASCADE, WEAK, MISSED, STILL_MISSED, ALL_WRONG, HAND, TIMES, TIMES_MIDDLE, TIMES_MEAN, TIMES_P95, UNDER_MEAN, PAIR, PAIR_TEST, SAFETY_PAIR, CALLED, COUNTED, CLOSE_PAIR, MISTAKE } from "../../lesson/scenes/choose.data";

const one = (x: number) => x.toFixed(1);
const two = (x: number) => x.toFixed(2);
/** "a, b and c" */
const listed = (items: (string | number)[]) => `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
const code = (m: { name: string }) => `\`${m.name}\``;
const BY_PUBLIC = [...MODELS].sort((a, b) => b.public - a.public);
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
const PASSING = MODELS.filter((m) => m.checked.passes).length;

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
    # the time that 95 of 100 calls take or less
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
  id: "choose", chapter: "basics", title: "Model choice", line: "Pick a model with your own test", minutes: 35, question: "choose",
  see: "How to choose a model for a task: conditions, your own test, limits, cost, and what happens when a model is retired.",
  builds: "The choice in Python: the cost with mistakes, the p95 latency, the limits, and the model that wins.",
  steps: [
    {
      id: "scores", kind: "show", title: "A list of scores",
      keep: "A benchmark is a public set of questions with right answers, and a leaderboard ranks models by it.",
      beats: [
        { say: `Say Deskly sorts its customers’ messages with our small model, ${code(OURS)}, and the full prompt.\nNow a teammate brings a list of public scores, and wants another model.`, pic: `The app of Deskly sends a message of a customer with the full prompt to the model ${CALLED[OURS.name]}. Under it, a teammate’s list of six model names, with a place for each score.`, panel: scene("chooseList", 0) },
        { say: "Such scores come from a **[[benchmark|benchmark]]**.\nIt is a public set of questions with right answers, and a way to count the score.", pic: "Three questions of a benchmark, each with its right answer and a mark, right or wrong. Under them: the score is the share that is right.", panel: scene("chooseList", 1) },
        { say: "A table that ranks models by their scores is a **[[leaderboard|leaderboard]]**.\nThis one has six small models on one benchmark, MMLU-Pro.", pic: `Six bars on one scale from 0 to 100, under the title MMLU-Pro: ${BY_PUBLIC.map((m) => `${CALLED[m.name]} ${one(m.public)}`).join(", ")}.`, panel: scene("chooseList", 2) },
        { say: `${code(GRANITE)} stands first, with ${one(GRANITE.public)}. Our model has ${one(OURS.public)}, and ${code(LLAMA)} has only ${one(LLAMA.public)}.\nSo the teammate wants to switch to the first one.`, pic: `The same bars. The first one, ${CALLED[GRANITE.name]}, is framed, and so are our model and ${CALLED[LLAMA.name]}.`, panel: scene("chooseList", 3) },
        { say: `But you have **your own test set**: ${TESTED} messages with labels.\nWe gave all of them to each of the six models, with the full prompt, in December 2026.`, pic: `The same six rows, under the title “Our test: ${TESTED} messages”. Each has an empty place with a question mark for its count of right answers.`, panel: scene("chooseList", 4) },
      ],
    },
    {
      id: "gap", kind: "choice", guess: true,
      ask: `On the benchmark, ${code(GRANITE)} has ${one(GRANITE.public)} and ${code(LLAMA)} has ${one(LLAMA.public)}. How many more of your ${TESTED} messages does the first one get right?`,
      options: [`Only ${GRANITE.right - LLAMA.right} more`, "About 20 more", "About 40 more"], ok: 0,
      miss: {},
      hint: "The benchmark asks other questions than yours. What can that do to a gap?",
      then: [`${code(GRANITE)} gets ${GRANITE.right} right and ${code(LLAMA)} gets ${LLAMA.right}. A gap of ${PUBLIC_GAP} points on the list is ${GRANITE.right - LLAMA.right} message on your job.`],
    },
    {
      id: "differ", kind: "show", title: "Why the list and your job differ",
      keep: "A benchmark asks its own questions, not yours. Use a public score to pick names to try, then test them yourself.",
      beats: [
        { say: "Why is the list so far off? MMLU-Pro asks **questions from school and university subjects**, most of them with ten options.\nYou sort messages of customers.", pic: "Two shapes side by side: an exam question with ten options, A to J, and a message of a customer with six teams.", panel: scene("chooseDiffer", 0) },
        { say: "A public set has a second problem. Its questions can end up in the training text of a model.\nThis is **[[contamination|contamination]]**.", pic: "The public questions stand on a web page. An arrow goes from the page into the training text of a model.", panel: scene("chooseDiffer", 1) },
        { say: "Then a model can score high because **it has seen the answers**.\nIn one study of school maths, some models lost up to 8% on new questions. Many others lost almost nothing.", pic: "Two sets of maths questions, the public one and a new one of the same kind. For some models the score falls, by up to 8%, and for others it stays.", panel: scene("chooseDiffer", 2) },
        { say: "Also, four makers measured these scores, not all in the same way.\nMicrosoft let two of the models write their steps first. In our test, all six answered at once, from compressed files.", pic: `The six rows, each with its score and with who measured it: ${BY_PUBLIC.map((m) => `${CALLED[m.name]} ${m.public_by}`).join(", ")}. The two rows of Microsoft have the note “wrote steps first”. Under them: our test, all six answered at once, from compressed files.`, panel: scene("chooseDiffer", 3) },
        { say: `Still, the list told you something. It puts ${code(GEMMA)} far behind, with ${one(GEMMA.public)}.\nIn our test it is far behind too, with ${GEMMA.right} of ${TESTED}.`, pic: `The six rows with two bars each: the list, from 0 to 100, and our test, of ${TESTED}. The row of ${CALLED[GEMMA.name]} is last in both, and framed.`, panel: scene("chooseDiffer", 4) },
        { say: "So use a public score to pick a few names to try.\nThen **your own test decides** between them.", pic: "A long list of models narrows to a few names, and these go into the test set.", panel: scene("chooseDiffer", 5) },
      ],
    },
    {
      id: "askbenchmark", kind: "choice",
      ask: "A model gets 95% on a set that has been public for years, and 70% on questions of the same kind that you wrote yesterday. Which score do you expect on tomorrow’s questions?",
      options: ["Near 70%: it has not seen these", "Near 95%: many people checked it", "Near the middle: both sets count"], ok: 0,
      miss: {
        1: "That set can be in its training text. Tomorrow’s questions are not.",
        2: "The model may have seen the answers of the old set, so the old score says less about new questions.",
      },
      hint: "What can the model know about tomorrow’s questions?",
      then: ["This is contamination. The score on new questions says more."],
    },
    {
      id: "conditions", kind: "show", title: "Conditions come first",
      keep: "Before you test a model, check its conditions: where data may go, licence, languages, context window and form of answer.",
      beats: [
        { say: "Before you test anything, ask which conditions a model must meet.\nA model that fails one of them **is out, whatever its score**.", pic: "Six model names in front of a gate with the word “conditions”.", panel: scene("chooseConditions", 0) },
        { say: "Where may the data go? Say Deskly’s customer messages must stay on its own servers.\nThen a model that runs only at a provider is out.", pic: "A message with a name and an address stays inside Deskly’s own server, with a model that runs there. A model at a provider is out.", panel: scene("chooseConditions", 1) },
        { say: `Next comes the licence: the terms under which you may use a model.\n${code(GEMMA)} and ${code(LLAMA)} come with their makers’ own terms, **which forbid some uses**.`, pic: `The names ${CALLED[GEMMA.name]} and ${CALLED[LLAMA.name]} with “their makers’ own terms”, and under them two pages of terms, each with forbidden uses.`, panel: scene("chooseConditions", 2) },
        { say: `Which languages do your customers write? ${code(LLAMA)} officially supports 8 languages, and its maker names them.\nCheck that yours are among them.`, pic: `The 8 languages of ${CALLED[LLAMA.name]}: English, German, French, Italian, Portuguese, Hindi, Spanish and Thai. Under them, a message in another language with a question mark.`, panel: scene("chooseConditions", 3) },
        { say: "Then comes what your code needs. The [[context-window|context window]] must hold your longest prompt and its answer.\nAnd the answer must come in **a form that your code can read**.", pic: "A long prompt and its answer inside a frame, the context window. The answer goes on into a box “your code”.", panel: scene("chooseConditions", 4) },
      ],
    },
    {
      id: "askcondition", kind: "choice",
      ask: "Your shop opens in Japan. A model leads your test set, which holds only English messages. What do you do?",
      options: ["Run the test on Japanese messages", "Choose it, as it leads on your test set", "Choose it, if its maker lists Japanese"], ok: 0,
      miss: {
        1: "Your test has no Japanese message, so it says nothing about them.",
        2: "A listed language says that the maker supports it. It does not say how well the model sorts your messages.",
      },
      hint: "What does your test set say about Japanese?",
      then: ["The language is a condition, so drop a model that does not support it. Then run the test on Japanese messages, which you add to the test set."],
    },
    {
      id: "same", kind: "show", title: "The same test for each model",
      keep: "Run each model on the same test set. Close totals can’t be ranked, so look at the group that matters too.",
      beats: [
        { say: "Now run the models that are left on the same test set, at temperature 0.\nEach got the same full prompt, which we wrote for our model, so others may have more to gain.", pic: `The same ${TESTED} messages with the full prompt, at temperature 0, go to each of the six rows.`, panel: scene("chooseSame", 0) },
        { say: "An answer counts when it names **exactly one team**, and that team is right.\nThat is how your code reads it.", pic: `One message with its label “${COUNTED.team}”, the answer “${COUNTED.answer}”, and the mark “counts”.`, panel: scene("chooseSame", 1) },
        { say: `Of ${TESTED}, they get ${listed(BY_RIGHT.map((m) => m.right))} right.\nThe last one is ${code(GEMMA)}, and our model is third with ${OURS.right}.`, pic: `The six rows, each with a bar for its right answers of ${TESTED}: ${BY_PUBLIC.map((m) => `${CALLED[m.name]} ${m.right}`).join(", ")}.`, panel: scene("chooseSame", 2) },
        { say: `Is ${code(GRANITE)} then the best? Each count has a [[confidence-interval|confidence interval]], a range that shows how exact it is.\nFor ${GRANITE.right}, which is ${GRANITE.percent}%, it runs from ${GRANITE.interval[0]} to ${GRANITE.interval[1]}%, and for ${PHI.right} from ${PHI.interval[0]} to ${PHI.interval[1]}%.`, pic: `The same rows in percent, from 50 to 100: a dot for our result and a line for its interval. The rows of ${CALLED[GRANITE.name]} and ${CALLED[PHI.name]} are framed, ${GRANITE.interval[0]} to ${GRANITE.interval[1]}% and ${PHI.interval[0]} to ${PHI.interval[1]}%.`, panel: scene("chooseSame", 3) },
        { say: `A [[sign-test|sign test]] counts the messages where only one of two models is right. Here it finds **no clear difference** between any two of the first five.\nSo these ${TESTED} messages can’t put the five in an order.`, pic: `A frame around the first five rows, with the words “no clear order among these five”. Under them, one pair: only ${CALLED[GRANITE.name]} is right on ${CLOSE_PAIR.only_a} messages, only ${CALLED[PHI.name]} on ${CLOSE_PAIR.only_b}, p = ${two(CLOSE_PAIR.p)}.`, panel: scene("chooseSame", 4) },
        { say: `**A total can hide the group** that matters. Of the ${SAFETY_N} safety messages, ${code(QWEN)} found ${SAFETY_PAIR.only_a} that ${code(LLAMA)} missed, and ${code(LLAMA)} found ${SAFETY_PAIR.only_b || "none"} the other way.\nThe sign test gives ${two(SAFETY_PAIR.p)}. That is a warning, not yet proof, so this group needs more messages.`, pic: `For each model, the safety messages found of ${SAFETY_N}: ${BY_PUBLIC.map((m) => `${CALLED[m.name]} ${m.safety}`).join(", ")}. Under them: ${SAFETY_PAIR.only_a} found only by ${CALLED[QWEN.name]}, ${SAFETY_PAIR.only_b} only by ${CALLED[LLAMA.name]}, p = ${two(SAFETY_PAIR.p)}.`, panel: scene("chooseSame", 5) },
      ],
    },
    {
      id: "askcount", kind: "choice",
      ask: `Two models both get ${QWEN.right} of ${TESTED} right. A teammate says that it does not matter which one you take. What do you check?`,
      options: ["Which messages each one gets wrong", "Which one has the narrower interval", "Nothing, as equal totals mean equal work"], ok: 0,
      miss: {
        1: "Equal totals on one set give the same interval. It says nothing about which messages they miss.",
        2: "The same total can hide other mistakes, such as missed safety messages.",
      },
      hint: "What does a total leave out?",
      then: ["Read the mistakes by group. One model can miss safety messages that the other one finds."],
    },
    {
      id: "enough", kind: "show", title: "Say what is good enough",
      keep: "Set your limits before you look. Among the models that pass, take the lowest total cost, calls and mistakes together.",
      beats: [
        { say: `Then how do you choose? Say what is good enough **before you look at the results**.\nSay Deskly’s staff can move 1 message in ${TESTED / (TESTED - BAR.right)} by hand. Then at least ${BAR.right} of the ${TESTED} must be right.`, pic: `A scale of right answers from 0 to ${TESTED}, with the part from ${BAR.right} up that passes. Under it, ${TESTED / (TESTED - BAR.right)} messages, one of them wrong, which goes to a person.`, panel: scene("chooseEnough", 0) },
        { say: `A missed safety message can hurt someone, so this group gets **a limit of its own**.\nIt must find at least ${BAR.safety} of the ${SAFETY_N}, which is ${(BAR.safety * 10) / SAFETY_N} of 10.`, pic: `The same scale, and under it a scale of safety messages found, with the part from ${BAR.safety} of ${SAFETY_N} up that passes.`, panel: scene("chooseEnough", 1) },
        { say: `We wrote both down **before the other five models ran**. We already knew that ours had ${OURS.right} and ${OURS.safety}.\nA limit that you set after the results can move until your favourite passes.`, pic: `The six rows under the two limits. Our model’s ${OURS.right} and ${OURS.safety} stand in its row, and the other five rows have question marks.`, panel: scene("chooseEnough", 2) },
        { say: `We test each model alone here, without the word check of the lesson on prompts.\nHeld against the limits, ours fails, with ${OURS.safety}. **Only one model passes both**: ${code(QWEN)}, with ${QWEN.right} right and ${QWEN.safety} safety messages.`, pic: `The six rows, each count with a tick or a cross. Only the row of ${CALLED[QWEN.name]} has two ticks. ${CALLED[GRANITE.name]}, first on the list, has a cross at safety.`, panel: scene("chooseEnough", 3) },
        { say: `${code(GRANITE)} and our model are one short, and ${code(QWEN)} has not one to spare.\nOn other messages, another could pass. More safety messages would show more.`, pic: `A chart with right answers across and safety found up, with both limit lines. Only ${CALLED[QWEN.name]} passes both: it stands on the safety line, and ${CALLED[GRANITE.name]} and ${CALLED[OURS.name]} just under it.`, panel: scene("chooseEnough", 4) },
        { say: "When several models pass, **take the one that costs least**.\nCount its mistakes too, as they can cost far more than the calls.", pic: "For one model, two costs that add up to its total cost: the cost of its calls, and the cost of its wrong answers.", panel: scene("chooseEnough", 5) },
      ],
    },
    {
      id: "askenough", kind: "choice",
      ask: "Your limit was no reply that shows another customer’s address, in 100 test cases. The best model makes 1, and the launch is tomorrow. What do you do?",
      options: ["Change the limit to 1, as 1 of 100 is small", "Take the model with the most right answers", "Keep it, and let a person send the replies"], ok: 2,
      miss: {
        0: "A limit that moves after the result is no limit. A shown address harms the same as before.",
        1: "A high total says nothing about addresses. The limit is about the mistake that harms a person.",
      },
      hint: "What did you decide before you saw the result, and why?",
      then: ["No model passes, so no model may send such a reply alone. A person reads each one until a model or a prompt passes."],
    },
    {
      id: "version", kind: "show", title: "The choice does not last",
      keep: "Write the exact version into your code. Versions get retired, so keep the test set to decide again.",
      beats: [
        { say: "Say you write the name of your model into your code. What does that name stand for?\nSome names stand for one fixed version, a **[[model-version|snapshot]]**.", pic: "A line of code with the name of a model, and an arrow from the name to one fixed version.", panel: scene("chooseVersion", 0) },
        { say: "Others move to a newer version when the provider releases one.\nThen **the model behind your call changes**, while your code stays the same.", pic: "The same line of code on one day and on a later day. On the later day, the name stands for another version.", panel: scene("chooseVersion", 1) },
        { say: "A fixed version does not last for ever. The provider announces its end, a **[[deprecation|deprecation]]**, and later retires it.\nAt Anthropic, a call then fails.", pic: "In order from the top: the deprecation is announced, later the version is retired, and then a call with that version fails.", panel: scene("chooseVersion", 2) },
        { say: "At Google, one retired name now answers old projects with a newer model.\nSo write the exact version into your code, and keep your test set.", pic: "A call to a retired name gets an answer from a newer model. Next to it, the code with an exact version, and the test set.", panel: scene("chooseVersion", 3) },
        { say: "Run the test set from time to time, as the system around a fixed model can change.\nWhen a new version passes, first run it **next to the old one** on a few real messages.", pic: "The test set, run from time to time. Under it, a few real messages go to both the old version and the new one.", panel: scene("chooseVersion", 4) },
      ],
    },
    {
      id: "askversion", kind: "choice",
      ask: "The exact version stands in your code, and each reply still names it. Nobody changed the app. Since Monday, the bot sorts worse. What do you check first?",
      options: ["What the customers write now", "Which version answers that name now", "Whether the test set is out of date"], ok: 0,
      miss: {
        1: "Each reply still names the same version. So look first at what goes into it.",
        2: "The test set does not change what the bot does. It can only measure it.",
      },
      hint: "What reaches the model, besides your code?",
      then: ["The messages can change, for example after a sale. Add such messages to the test set, and run it."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Conditions, a few names, your test, your limits, the total cost, and then the exact version in your code.",
      beats: [
        { say: "You start with many models. The conditions drop those that you may not use, or that can’t do the job.\nA public score helps you pick a few to try.", pic: "Six stages in order, from conditions to your code. The six models come to the first stage and then to the second, and all six are left.", panel: scene("chooseWhole", 0) },
        { say: "Your test set runs each of these, with the same prompt, settings and code.\nThe limits that you set before, on right answers, safety and slow calls, drop those that fail.", pic: `The six models come to your test set, all six, and then to your limits, where only ${CALLED[QWEN.name]} is left.`, panel: scene("chooseWhole", 1) },
        { say: "Of the ones that pass, the total cost picks one.\nYou write its exact version into your code, and keep the test set.", pic: `${CALLED[QWEN.name]} comes to the total cost, and then into your code.`, panel: scene("chooseWhole", 2) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can use a leaderboard for what it is, test models on your own job, and pick one.\nNext, you count mistakes and slow calls, and write the choice as code." },
    {
      id: "why", kind: "show", title: "Two shortcuts",
      keep: "Size and fame are not your test. A vote leaderboard shows what people liked, on their own questions.",
      beats: [
        { say: `Before the sums: why not skip the test, and take the largest model?\nThe largest of our six is ${code(PHI)}, with ${one(PHI.parameters)} billion parameters. **It is only fifth**, with ${PHI.right} right.`, pic: `The six rows, each with its size in billions of parameters and its right answers. The largest, ${CALLED[PHI.name]}, is framed: it is fifth in right answers.`, panel: scene("chooseWhy", 0) },
        { say: "Or why not take the model that people like most? A vote leaderboard measures that.\nPeople see two answers from models without names, and vote for the better one.", pic: "One question, two answers from model A and model B without names, and a vote for one of them.", panel: scene("chooseWhy", 1) },
        { say: "Those votes are on other people’s questions. One study of such a leaderboard says that some makers test many versions there in private, and **publish only the best**.\nThe team of that leaderboard answers that the effect is smaller.", pic: "Eight private versions of one maker, and only the best one goes onto the public list.", panel: scene("chooseWhy", 2) },
      ],
    },
    {
      id: "hand", kind: "show", title: "What the mistakes cost",
      keep: "Total cost = cost of the calls + wrong answers × price of a mistake.",
      beats: [
        { say: "Your limits drop models. Among the rest, the total cost decides.\nYou have priced errors before. Now add the cost of the calls to that sum.", pic: "Total = cost of the calls + wrong answers × price of one mistake.", panel: scene("chooseHand", 0) },
        { say: `Say a small model costs ${two(HAND.small.calls)} euros for 1,000 messages, and sends ${HAND.small.wrong} of them to the wrong team.\nA large one costs ${two(HAND.large.calls)} euros, and sends ${HAND.large.wrong} wrong.`, pic: `Two rows for 1,000 messages. Small: calls ${two(HAND.small.calls)} euros, ${HAND.small.wrong} wrong. Large: calls ${two(HAND.large.calls)} euros, ${HAND.large.wrong} wrong.`, panel: scene("chooseHand", 1) },
        { say: `Say a wrong team costs ${HAND.mistake} euro, as a person has to move the message.\n${two(HAND.small.calls)} + ${HAND.small.wrong} × ${HAND.mistake} = ${two(small)}\nThat is what the small model costs, in euros.`, pic: `Under the small model: ${two(HAND.small.calls)} + ${HAND.small.wrong} × ${HAND.mistake} = ${two(small)} euros.`, panel: scene("chooseHand", 2) },
        { say: `The large one costs, in euros:\n${two(HAND.large.calls)} + ${HAND.large.wrong} × ${HAND.mistake} = ${two(large)}\nIts calls cost ten times as much, and in all it is far cheaper.`, pic: `Under the large model: ${two(HAND.large.calls)} + ${HAND.large.wrong} × ${HAND.mistake} = ${two(large)} euros, next to ${two(small)}.`, panel: scene("chooseHand", 3) },
      ],
    },
    {
      id: "even", kind: "show", title: "The price of a mistake decides",
      keep: "Which model is cheaper depends on your price of a mistake, so put that price into the sum.",
      beats: [
        { say: `Now say a wrong team costs only ${two(HAND.cheap)} euros. The small model costs ${two(HAND.small.calls)} + ${HAND.small.wrong} × ${two(HAND.cheap)} = ${two(smallCheap)} euros.\nThe large one costs ${two(largeCheap)}, so the small one wins.`, pic: `Two totals at ${two(HAND.cheap)} euros a mistake, on a new scale: small ${two(smallCheap)}, large ${two(largeCheap)}.`, panel: scene("chooseHand", 4) },
        { say: `When do both cost the same? The large one costs ${two(moreCalls)} euros more to call, and saves ${saved} mistakes.\n${two(moreCalls)} ÷ ${saved} = ${two(moreCalls / saved)}\nWhen a mistake costs this many euros, both cost the same.`, pic: `A line of the price of a mistake, with a mark at ${two(moreCalls / saved)} euros. Below it the small model is cheaper, and above it the large one.`, panel: scene("chooseHand", 5) },
        { say: `With small example prices, 1,000 calls of ${code(GRANITE)} cost ${two(GRANITE.calls_euros)} euros.\nIt gets ${TESTED - GRANITE.right} of ${TESTED} wrong, which is ${GRANITE.mistakes} of 1,000. At ${HAND.mistake} euro each, that is ${GRANITE.mistakes} euros. The calls hardly count here.`, pic: `For ${CALLED[GRANITE.name]}, with ${two(GRANITE.price_in)} euros in and ${two(GRANITE.price_out)} out for a million tokens, one bar: the calls, ${two(GRANITE.calls_euros)} euros, too small to see, and the mistakes, ${GRANITE.mistakes} euros.`, panel: scene("chooseHand", 6) },
      ],
    },
    {
      id: "handask", kind: "number",
      ask: "A wrong safety message costs 50 euros, any other 1 euro. Of 1,000 messages, model A gets 10 safety messages and 100 others wrong. Model B gets 4 and 200 wrong. The calls cost 1 euro for A and 3 for B. What does the cheaper one cost in all?",
      value: 403, tolerance: 0, unit: "euros",
      hint: "Each kind of mistake has its own price. Make one sum for each model.",
      then: ["A: 1 + 10 × 50 + 100 = 601 euros. B: 3 + 4 × 50 + 200 = 403. B makes more mistakes, and is cheaper."],
    },
    {
      id: "slow", kind: "show", title: "The slow calls",
      keep: "The p95 latency is the time that 95 of 100 calls take or less. When a person waits, set a limit on it.",
      beats: [
        { say: `Cost is not all. Latency is the time that **a customer waits for an answer**.\nTake ${TIMES.length} calls, and put their times in order.`, pic: `Twenty calls as dots on one line of time, and their times in order under it, in seconds: ${TIMES.join(", ")}.`, panel: scene("chooseSlow", 0) },
        { say: `Half of them take ${TIMES_MIDDLE} seconds or less. This is the middle time.\nThe mean is ${Math.round(TIMES_MEAN * 1000) / 1000} seconds. Neither shows the slow calls.`, pic: `Two marks on the times: the middle time at ${TIMES_MIDDLE} seconds, and the mean at ${Math.round(TIMES_MEAN * 1000) / 1000} seconds. ${TIMES.length - UNDER_MEAN} calls stand to the right of the mean.`, panel: scene("chooseSlow", 1) },
        { say: `Count along the order instead. 95 of 100 calls are ${place} of these ${TIMES.length}, and the time at place ${place} is ${TIMES_P95} seconds.\nThis is the **[[p95-latency|p95 latency]]**.`, pic: `The time at place ${place}, ${TIMES_P95} seconds, is framed in the order and marked on the line. It is p95.`, panel: scene("chooseSlow", 2) },
        { say: `So 95 of 100 calls take ${TIMES_P95} seconds or less.\nWhen a person waits for the answer, **set a limit on p95 too**, next to your other limits.`, pic: `The first ${place} times are framed, and the last one, ${TIMES.at(-1)} seconds, stands outside. Under them, three limits: right answers, safety, and a new one for p95.`, panel: scene("chooseSlow", 3) },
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
        { say: `Now p95 for our six models.\nAll but one stay under half a second.`, pic: `Six rows, each with its p95 in seconds: ${BY_PUBLIC.map((m) => `${CALLED[m.name]} ${two(m.p95)}`).join(", ")}. The row of ${CALLED[GRANITE.name]} is framed, as its bar is far longer.`, panel: scene("chooseLimit", 0) },
        { say: `${code(GRANITE)} has a middle time of ${two(GRANITE.median)} seconds.\nIts p95 is ${one(GRANITE.p95)} seconds.`, pic: `A line of time with the ${TESTED} calls of ${CALLED[GRANITE.name]}, with marks at the middle time, ${two(GRANITE.median)} seconds, and at p95, ${one(GRANITE.p95)} seconds. ${LONG.count} slow calls are open circles.`, panel: scene("chooseLimit", 1) },
        { say: `In ${LONG.count} of its ${TESTED} answers, **it names a team and writes on**, up to the limit of ${LONG.limit} tokens.\nAll ${LONG.two_requests} are messages with two requests.`, pic: `The message “${LONG.example.text}” and the start of the answer: “${LONG_START[0]}”, then “${LONG_START[1]}”. The answer goes on to the limit of ${LONG.limit} tokens.`, panel: scene("chooseLimit", 2) },
        { say: `${LONG.count} of ${TESTED} is just over 5 in 100, so p95 falls on one of these calls.\nAnd ${LONG.several} answers name several teams, most of them long ones. Your code can’t take a team from those.`, pic: `The times of ${TESTED} calls in order, with height for seconds. The ${LONG.count} long calls are far higher, and p95 is the first of them. Under them, the team names in one long answer.`, panel: scene("chooseLimit", 3) },
        { say: `Your code needs only the team, and **the team comes first**.\nSo set the limit of this call to ${SHORT.limit} tokens in place of ${LONG.limit}.`, pic: `The request with max_tokens ${SHORT.limit} in place of ${LONG.limit}.`, panel: scene("chooseLimit", 4) },
      ],
    },
    {
      id: "limit", kind: "show", title: "One setting repaired it",
      keep: "A setting, such as the limit of output tokens, is a part of what you test. Try a repair on new messages.",
      beats: [
        { say: `With this limit, ${SHORT.right} answers are right and not ${GRANITE.right}, and ${SHORT.safety} safety messages are found and not ${GRANITE.safety}. p95 falls to ${two(SHORT.p95)} seconds.\nThe ${SHORT.better} new right answers named several teams, and are now cut before the second name.`, pic: `Three pairs of bars, the limit of ${LONG.limit} tokens and the limit of ${SHORT.limit}: right answers ${GRANITE.right} and ${SHORT.right}, safety messages found ${GRANITE.safety} and ${SHORT.safety}, and p95 ${one(GRANITE.p95)} and ${two(SHORT.p95)} seconds.`, panel: scene("chooseLimit", 5) },
        { say: `Now ${SHORT.cut} of the ${TESTED} answers are cut, and their stop reason says so.\nYou learned to hold back a cut answer. **Here it is safe**: the whole team name stands before the cut, and your code takes exactly one team.`, pic: "An answer that names the team before the cut, in a reply with the stop reason max_tokens. Your code takes the team.", panel: scene("chooseLimit", 6) },
        { say: `So this limit fits one model and one prompt. Change one of them, and read the answers again.\nWe found it on the test messages, so try it on new ones before you believe the ${SHORT.right}.`, pic: `The ${TESTED} test messages, and under them new messages that the repair has not seen.`, panel: scene("chooseLimit", 7) },
        { say: "A [[json-schema|schema]] with the six teams is the stronger repair.\nBut the model then always names exactly one team, so a message that wants two never goes to a person.", pic: "A schema that allows the six teams and nothing else. A message with two requests gets one team, and nothing goes to a person.", panel: scene("chooseLimit", 8) },
        { say: "So **add a seventh value**, such as `unclear`, and say in the prompt when to write it.\nOur runs had no schema, so here the limit stays as a guard.", pic: "The same schema with a seventh value, unclear, which goes to a person. Behind it, the limit of output tokens, as a guard.", panel: scene("chooseLimit", 10) },
        { say: `If the repair holds, ${code(GRANITE)} passes both limits, with ${SHORT.right} and ${SHORT.safety}.\nIts 1,000 messages would cost ${Math.round(SHORT.total_euros)} euros, and those of ${code(QWEN)} ${Math.round(QWEN.total_euros)}.`, pic: `Two bars for 1,000 messages, with a wrong team at ${MISTAKE} euro: ${CALLED[GRANITE.name]} with the limit ${Math.round(SHORT.total_euros)} euros, and ${CALLED[QWEN.name]} ${Math.round(QWEN.total_euros)} euros. Under each, its right answers and safety messages with a tick: ${SHORT.right} and ${SHORT.safety}, ${QWEN.right} and ${QWEN.safety}.`, panel: scene("chooseLimit", 9) },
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
      then: ["The limit cuts what comes last, here the team. So keep it above a full answer. With the team first, the model decides before its reason: test the cost."],
    },
    {
      id: "together", kind: "show", title: "A model and its prompt",
      keep: `A score belongs to a model with its prompt and settings. In our test, one change of the prompt cost one model ${LLAMA.right - LLAMA.bare_prompt} right answers.`,
      beats: [
        { say: "The limit was one setting that changed a result. Would another prompt change one too?\nWe took the examples out of the full prompt, and ran all six models again.", pic: `The full prompt without its examples, and the same ${TESTED} messages.`, panel: scene("chooseTogether", 0) },
        { say: `With the examples, ${code(LLAMA)} got ${LLAMA.right} and ${code(PHI)} got ${PHI.right}. On ${PAIR_TEST.full.only_a} messages only the first was right, on ${PAIR_TEST.full.only_b} only the second.\nThe sign test gives ${two(PAIR_TEST.full.p)}, so this gap can be chance.`, pic: `With the examples: ${CALLED[LLAMA.name]} ${LLAMA.right} and ${CALLED[PHI.name]} ${PHI.right}. Under them: only one right on ${PAIR_TEST.full.only_a} and on ${PAIR_TEST.full.only_b} messages, p = ${two(PAIR_TEST.full.p)}.`, panel: scene("chooseTogether", 1) },
        { say: `Without them, ${code(LLAMA)} drops to ${LLAMA.bare_prompt}, and ${code(PHI)} stays at ${PHI.bare_prompt}.\nNow on ${PAIR_TEST.bare.only_a} messages only the first is right, on ${PAIR_TEST.bare.only_b} only the second. The sign test gives less than 0.0001.`, pic: `Two pairs of bars on one scale: ${CALLED[LLAMA.name]} ${LLAMA.right} with the examples and ${LLAMA.bare_prompt} without, ${CALLED[PHI.name]} ${PHI.right} and ${PHI.bare_prompt}. Under them: without the examples, only one right on ${PAIR_TEST.bare.only_a} and on ${PAIR_TEST.bare.only_b} messages, p under 0.0001.`, panel: scene("chooseTogether", 2) },
        { say: `So one change of the prompt cost one model ${LLAMA.right - LLAMA.bare_prompt} right answers.\nA test compares **a model together with its prompt** and its settings. When one of them changes, run it again.`, pic: "Four pairs of a model and a prompt, each with its own count.", panel: scene("chooseTogether", 3) },
      ],
    },
    {
      id: "asktogether", kind: "choice",
      ask: "B costs far less than A, and gets 10 fewer right. Both ran a prompt that you wrote while you tested A. A teammate drops B. What do you say?",
      options: ["Try B with its own prompt, then decide", "Agree, as both ran the very same test", "Run B again, with the same settings"], ok: 0,
      miss: {
        1: "The same test was not equal here. The prompt was made to fit one of the two.",
        2: "The same prompt and settings give about the same count again. They can’t show what B does with another prompt.",
      },
      hint: "What did B’s score belong to?",
      then: [`B’s score belongs to that prompt too. In our test, a new prompt cost one model ${LLAMA.right - LLAMA.bare_prompt} right answers, and another none.`],
    },
    {
      id: "cascade", kind: "show", title: "Two models together",
      keep: "A cascade asks one model first and sends the doubtful messages to a second one, so some messages pay for both.",
      beats: [
        { say: "So far, one model takes every message. You can also ask one first, and send only the doubtful messages to a second model.\nThis is a **[[cascade|cascade]]**.", pic: "Messages go to a first model. Most of its answers go out, and a few messages go on to a second model.", panel: scene("chooseCascade", 0) },
        { say: "But how does code see doubt? A wrong team is a valid name too.\nSo **ask the first model twice**, with two prompts, and compare the answers.", pic: "One message, two prompts, and two answers of the first model. When they differ, the message goes on.", panel: scene("chooseCascade", 1) },
        { say: "Some APIs can also give the probability of each token, called **[[logprobs|logprobs]]**.\nA low one can be a sign of doubt. Not every API has them, and the sign needs a test like any other.", pic: "An answer with the probability of its team token, in an example: returns 55%, and repairs close behind with 41%.", panel: scene("chooseCascade", 11) },
        { say: `Say a call of the first model costs ${PAIR.small}, one of the second ${PAIR.large}, and ${PAIR.share * 100} of 100 messages go on.\nThe two first calls cost ${2 * PAIR.small}, and the second model adds ${PAIR.share} × ${PAIR.large} = ${PAIR.share * PAIR.large}.`, pic: `For one message: ${PAIR.small} + ${PAIR.small} for the two calls of the first model, and ${PAIR.share} × ${PAIR.large} for the second.`, panel: scene("chooseCascade", 2) },
        { say: `That is ${PAIR_COST} for each message, and not ${PAIR.large}.`, pic: `Two bars: the cascade, ${2 * PAIR.small} + ${PAIR.share * PAIR.large} = ${PAIR_COST}, and the second model alone, ${PAIR.large}.`, panel: scene("chooseCascade", 3) },
      ],
    },
    {
      id: "askcascade", kind: "number",
      ask: "Now a call of the first model costs 2, and one of the second 20. You ask the first one twice, and 30 of 100 messages go on. What does a message cost?",
      value: 10, tolerance: 0,
      hint: "First the two calls of the first model, and then the share of the second.",
      then: ["2 × 2 + 0.3 × 20 = 10. The second model alone costs 20."],
    },
    {
      id: "doubt", kind: "show", title: "Does it catch the mistakes?",
      keep: "A cascade can gain or lose, and it can be slow, so test it as one system.",
      beats: [
        { say: `We asked ${code(QWEN)} first, with the full prompt and again without the examples.\nWhen the two answers differ, our model, ${code(OURS)}, is the second model.`, pic: `One message goes to ${CALLED[CASCADE.small]} with two prompts. When the answers differ, it goes on to ${CALLED[CASCADE.large]}.`, panel: scene("chooseCascade", 4) },
        { say: `The answers differed on ${CASCADE.sent} of ${TESTED} messages: ${CASCADE.found} of the ${CASCADE.mistakes_of_small} mistakes of ${code(QWEN)}, and ${CASCADE.sent_though_right} right answers.\nThe other ${CASCADE.mistakes_of_small - CASCADE.found} mistakes **came twice alike**, so they never went on.`, pic: `${TESTED} boxes, one for each message, grey when the first model is right and empty when it is wrong. ${CASCADE.sent} have a thick frame, as they are sent on: ${CASCADE.found} wrong ones and ${CASCADE.sent_though_right} right ones. ${CASCADE.mistakes_of_small - CASCADE.found} wrong ones stay behind.`, panel: scene("chooseCascade", 5) },
        { say: `In the end ${CASCADE.right} are right, and our model alone gets ${CASCADE.large_alone}.\n${CASCADE.better} messages got better and ${CASCADE.worse} worse, which can be chance.`, pic: `Two totals: the cascade ${CASCADE.right}, our model alone ${CASCADE.large_alone}. Under them, ${CASCADE.better} better and ${CASCADE.worse} worse.`, panel: scene("chooseCascade", 6) },
        { say: `Say a million tokens in and out cost ${two(QWEN.price_in)} and ${two(QWEN.price_out)} euros for the first model, and ${two(OURS.price_in)} and ${two(OURS.price_out)} for ours.\nThen 1,000 messages cost ${two(CASCADE.calls_euros)} euros, about twice the ${CASCADE.large_calls_euros} with ours alone.`, pic: `The two example prices, and two costs of the calls for 1,000 messages: the cascade ${two(CASCADE.calls_euros)} euros, our model alone ${CASCADE.large_calls_euros}.`, panel: scene("chooseCascade", 7) },
        { say: `It is slower too: the middle time is ${two(CASCADE.median)} seconds, and with ours alone ${two(CASCADE.large_median)}.\nIts p95 is ${two(CASCADE.p95)} seconds, against ${two(CASCADE.large_p95)}.`, pic: `Two pairs of bars on one scale of time: middle ${two(CASCADE.large_median)} and ${two(CASCADE.median)} seconds, p95 ${two(CASCADE.large_p95)} and ${two(CASCADE.p95)} seconds, for our model alone and the cascade.`, panel: scene("chooseCascade", 8) },
        { say: `With ${code(GEMMA)} as the first model, the cascade gets ${WEAK.right} right, fewer than ours alone.\nSo **test a cascade as one system**.`, pic: `Three bars of right answers: the cascade with ${CALLED[CASCADE.small]} ${CASCADE.right}, our model alone ${WEAK.large_alone}, and the cascade with ${CALLED[WEAK.small]} ${WEAK.right}.`, panel: scene("chooseCascade", 9) },
        { say: "Code or a small model can also decide at the start which model gets a message.\nThis is **[[model-routing|model routing]]**.", pic: "A message goes into a box “router”, which sends it to one model or to another.", panel: scene("chooseCascade", 10) },
      ],
    },
    {
      id: "askrouting", kind: "number",
      ask: "A model makes 40 mistakes. You ask it twice, and 36 of them come twice alike. How many of the 40 can the second model repair at most?",
      value: 4, tolerance: 0, unit: "mistakes",
      hint: "Which messages does the second model get to see?",
      then: ["Only a difference sends a message on, so the 36 never reach the second model. You need another sign of doubt."],
    },
    {
      id: "nomodel", kind: "show", title: "What none of the six gets right",
      keep: "Read the messages that all miss. A check in code can catch some, so test the model, its prompt, its settings and the code together.",
      beats: [
        { say: `Two models together did not save every message. ${ALL_WRONG} of the ${TESTED} are **wrong for all six**.\nOne says: “${MISSED.text}”`, pic: "The message about the cushion and the charger, and in the six rows what each model answered: each says returns, and each is marked as wrong.", panel: scene("chooseNone", 0) },
        { say: "The charger melted, so a rule of the prompt sends this message to safety.\nAll six models send it to returns.", pic: "The rule about melting comes between the message and the six wrong answers.", panel: scene("chooseNone", 1) },
        { say: "The word check from the lesson on prompts catches it, as it finds “melt” in “melted”.", pic: "The word “melted” marked in the message. A check in code sends a message with “melt” to safety.", panel: scene("chooseNone", 2) },
        { say: `With this check, ${["none", "one", "two", "three", "four", "five", "all six"][PASSING]} of the six pass both limits, and not only one.\nOnly ${code(GEMMA)} stays out, with ${GEMMA.checked.right} right.`, pic: `The six rows, each count alone and with the word check. Right answers and safety messages: ${BY_PUBLIC.map((m) => `${CALLED[m.name]} ${m.right} and ${m.safety}, with the check ${m.checked.right} and ${m.checked.safety}`).join("; ")}.`, panel: scene("chooseNone", 3) },
        { say: "So **test the whole of it**: the model, its prompt, its settings and the code around it.\nWe wrote both the words and the messages, so expect less on real ones.", pic: "The model, its prompt, its settings and the code around it, inside one frame.", panel: scene("chooseNone", 4) },
        { say: "For the messages that all still miss, try a larger model, a clearer prompt or thinking.\nThinking was off in all our runs. Try one strong model early, to see if the job can be solved.", pic: `One message that the word check can’t catch: “${STILL_MISSED.text}” All six say returns, and other is right. Three things to try: a larger model, a clearer prompt, and thinking, which was off in our runs.`, panel: scene("chooseNone", 5) },
      ],
    },
    {
      id: "winner", kind: "show", title: "The best of many",
      keep: "The winner of many tries looks better than it is, so score it once on messages that played no part.",
      beats: [
        { say: `You have now tried six models, two prompts, a limit, a cascade and a word check. The best of many tries can owe **part of its lead to luck**.\nWe cut our ${TESTED} messages in two halves, many times.`, pic: `One cut of the ${TESTED} messages into two halves of ${HALVES.half}, a box for each message, grey when right. The best of the six on the first half has more right there than on the second.`, panel: scene("chooseTogether", 4) },
        { say: `The best of six on one half got about ${one(HALVES.more_on_own_half)} more right there than on the other half.\nSo keep new messages aside for the last score, also for the ${SHORT.right}.`, pic: `Two bars for the best of six: ${one(HALVES.own_half)} right of ${HALVES.half} on the half that chose it, and ${one(HALVES.other_half)} on the other half. Under them, new messages kept aside.`, panel: scene("chooseTogether", 5) },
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
          say: "`share_wrong` is the share of wrong answers on your test set. With no test case, there is none. How many wrong answers do you expect in all the calls?",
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
          say: "`ordered` holds the times from fast to slow. By hand, you took place 19 of 20. Which place is that for `count` times, before you round up?",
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
          say: "`models` holds name, right, safety, tested and the cost of a call. How many answers of a model were wrong? When does it take the place of the best so far?",
          code: "def best_model(models, least_right, least_safety, calls, cost_of_a_mistake):\n    best_name = None\n    best_total = None\n    for name, right, safety, tested, cost_of_a_call in models:\n        if good_enough(right, safety, least_right, least_safety):\n            wrong = ___\n            total = total_cost(calls, cost_of_a_call, wrong, tested, cost_of_a_mistake)\n            first = best_total is None\n            if first or ___:\n                best_name = name\n                best_total = total\n    return best_name\n",
          fill: ["tested - right", "total < best_total"],
          python: [
            { code: "for name, right, … in models:", means: "This goes through the models one by one, and gives each of the five values its name." },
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
        `With each model alone, only ${code(QWEN)} is good enough. With the limit of ${SHORT.limit} tokens, ${code(GRANITE)} is too, and it costs less.`,
        "We found that limit on these messages, so it must pass new ones before you ship it.",
        "Your functions give `None` with no test case or no time. A real app must handle that.",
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
