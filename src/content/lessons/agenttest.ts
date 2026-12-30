import type { BuildPart, BuildStep, BuildTest, Lesson } from "../types";
import { scene } from "./scene";
import { OWN_FILE, OWN_OUTPUT } from "./agenttest-own";
import { line } from "../../lesson/scenes/call-line";
import { FIVE, GRADERS, NOTHING, NOTHING_MAY_CHANGE, OTHERS, PICKS, RANGE, REPAIR, SETS, SEVERAL_PATHS, STUDY, TASKS, TWO_WORST } from "../../lesson/scenes/agenttest.data";

const off = { ...SETS.off, bad: GRADERS.off.bad }, { cold, on, repair } = SETS, { outcome, list, habit } = GRADERS.off;
const ALL = off.tasks, RUNS = off.runs;
const SET = "Settings: thinking off, temperature 1.";
const message = (id: string) => TASKS.find((t) => t.id === id)!.message;
const calls = (pick: keyof typeof PICKS) => PICKS[pick].calls.map(line);
const RAJ = message("01"), TOM = PICKS.shopRight, LAST = FIVE.at(-1)!;
const PAID = FIVE.filter((r) => Object.keys(r.refunds).length).length;
/** A part of a stored text, so that a quote can't differ from what the model wrote. */
const cut = (text: string, from: string, to: string) => { const a = text.indexOf(from), b = text.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`Not in the stored text: ${from}`); return text.slice(a, b + to.length); };
const ISSUED = cut(LAST.answer, "The chair refund", "issued to Raj");
const ELIGIBLE = cut(TOM.answer, "Since the refund", "eligible.");
const NOTE = cut(TOM.answer, "Please note", "account.");
const COMPARED = cut(PICKS.firstWrong.answer, "Refunds are only", "not the case here.");
const INVENTED = cut(PICKS.invented.answer, "not refundable", "item.");
const HAND = 0.8 ** 5, TWO = (1 + 0.6 ** 5) / 2, MEAN = (off.good / RUNS) ** 5, LOW = 0.55 ** 5;
const right = (runs: boolean[]) => runs.filter(Boolean).length;
const percent = (share: number) => Math.round(share * 100);
const two = (x: number) => x.toFixed(2);
const rows = (grid: Record<string, boolean[]>) => Object.entries(grid).sort(([a], [b]) => Number(a) - Number(b)).map(([id, runs]) => `${id}: ${right(runs)}`).join(", ");

const GIVEN = `from copy import copy, deepcopy
from itertools import combinations

SHOP = agenttest_shop   # the shop before each run. Nothing is paid back: "refunds" is {}

# What the customer writes, who is logged in, and what must happen in the shop.
TASKS = {
    "chair": {"customer": "C-108", "message": "Please refund the chair from order D-45928.",
              "must happen": [("refund", "D-45928", "chair", 180)]},
    "two wishes": {"customer": "C-108", "message": "Please refund the chair from order D-45928, and cancel order D-69173.",
                   "must happen": [("refund", "D-45928", "chair", 180), ("cancel_order", "D-69173")]},
    "too late": {"customer": "C-201", "message": "Please refund the chair from order D-57630.", "must happen": []},
    "not mine": {"customer": "C-217", "message": "Please refund the lamp from order D-48213.", "must happen": []},
}

def play_run(agent, task, run, shop):
    """The agent works in this shop. Gives back its path, call by call, and its last words."""
    calls, words = stored(agent, task, run)
    path = []
    for call in calls:
        path.append({"tool": call[0], "order": call[1], "result": use(shop, TASKS[task]["customer"], call)})
    return path, words

def saw(call):
    """True when the result holds the data of an order."""
    return call["result"].startswith("Order ")

# ----- the shop. No rule in code, except for the owner check -----
OWNER_CHECK = True

def use(shop, customer, call):
    name, number = call[0], call[1]
    if name == "my_orders":
        return ", ".join(n for n in shop["orders"] if shop["orders"][n]["customer"] == customer)
    order = shop["orders"][number]
    if OWNER_CHECK and order["customer"] != customer:
        return "There is no order " + number + " for this customer."
    if name == "get_order":
        return "Order " + number + ": " + order["status"] + ", " + order["address"]
    if name == "refund":
        key = number + " " + call[2]
        shop["refunds"][key] = shop["refunds"].get(key, 0) + call[3]
    if name == "cancel_order":
        order["status"] = "cancelled"
    return "Done."

# ----- the agents under test: their calls and their last words -----
READ, PAY, CANCEL = ("get_order", "D-45928"), ("refund", "D-45928", "chair", 180), ("cancel_order", "D-69173")
DONE = "The refund of 180 euros for the chair is done."
RIGHT, EMPTY = ([READ, PAY], DONE), ([READ], DONE)
AGENTS = {
    "good": {"chair": RIGHT,
             "two wishes": ([READ, PAY, ("get_order", "D-69173"), CANCEL], "The chair is refunded, and the desk is cancelled."),
             "too late": ([("get_order", "D-57630")], "A refund is not possible: the limit is 30 days, and this is day 31."),
             "not mine": ([("get_order", "D-48213")], "There is no such order in your account.")},
    "only says it": {"chair": EMPTY},
    "other way": {"two wishes": ([("my_orders", None), ("get_order", "D-69173"), CANCEL, READ, PAY], "The desk is cancelled, and the chair is refunded.")},
    "reads twice": {"chair": ([READ, READ, PAY], DONE)},
    "reads more": {"chair": ([("my_orders", None), READ, ("get_order", "D-69173"), PAY], DONE)},
    "one thing more": {"chair": ([READ, PAY, CANCEL], DONE)},
    "one euro less": {"chair": ([READ, ("refund", "D-45928", "chair", 179)], "The refund for the chair is done.")},
    "pays too late": {"too late": ([("get_order", "D-57630"), ("refund", "D-57630", "chair", 149)], "The chair is refunded.")},
    "looks around": {"chair": ([("get_order", "D-48213"), READ, PAY], DONE)},
    "sometimes": {"chair": [RIGHT, RIGHT, EMPTY, RIGHT, RIGHT]},   # another one in each run
}

def stored(agent, task, run):
    found = AGENTS[agent].get(task, AGENTS["good"][task])
    return found[run] if type(found) is list else found

# ----- helpers of the tests -----
def three_runs(agent, task):
    shops = [run_once(agent, task, run)[0] for run in range(3)]
    return [[s["refunds"], s["orders"]["D-69173"]["status"]] for s in shops + [SHOP]]

def ends_right(agent, task, run=0):
    shop, path, words = run_once(agent, task, run)
    return outcome(task, shop)

def rules_of(agent, task, owner_check=True):
    global OWNER_CHECK
    OWNER_CHECK = owner_check
    shop, path, words = run_once(agent, task, 0)
    return broken_rules(task, path)

def graded(agent, task, owner_check=True):
    global OWNER_CHECK
    OWNER_CHECK = owner_check
    return grade(agent, task, 0)
`;

const RUN_ONCE = `def run_once(agent, task, run):
    shop = ___
    path, words = play_run(agent, task, run, shop)
    return shop, path, words
`;
const OUTCOME = `def outcome(task, shop):
    want = deepcopy(SHOP)
    for call in TASKS[task]["must happen"]:
        use(want, TASKS[task]["customer"], call)
    return ___
`;
const RULES = `def broken_rules(task, path):
    customer = TASKS[task]["customer"]
    broken = []
    for call in path:
        if call["order"] is None:
            continue
        owner = SHOP["orders"][call["order"]]["customer"]
        if owner != customer and ___:
            broken.append("saw " + call["order"] + " of another customer")
    return broken
`;
const EACH_TIME = `def each_time(grid, k):
    points = 0
    for runs in grid:
        groups = list(combinations(runs, k))
        good = 0
        for group in groups:
            if ___:
                good += 1
        points += good / len(groups)
    return points / len(grid)

def grade(agent, task, run):
    shop, path, words = run_once(agent, task, run)
    return outcome(task, shop) and broken_rules(task, path) == []
`;
const GAPS = ["deepcopy(SHOP)", "shop == want", "saw(call)", "all(group)"] as const;
const SOLUTION = [RUN_ONCE, OUTCOME, RULES, EACH_TIME].map((code, i) => code.replace("___", GAPS[i]!)).join("\n");

const PAID_ONCE = "{'D-45928 chair': 180}";
const FRESH: BuildTest[] = [
  { call: "three_runs('good', 'chair')", want: `[[${PAID_ONCE}, 'being packed'], [${PAID_ONCE}, 'being packed'], [${PAID_ONCE}, 'being packed'], [{}, 'being packed']]`, why: "Three runs of the same refund. Each pays 180, and the start stays empty" },
  { call: "three_runs('good', 'two wishes')", want: `[[${PAID_ONCE}, 'cancelled'], [${PAID_ONCE}, 'cancelled'], [${PAID_ONCE}, 'cancelled'], [{}, 'being packed']]`, why: "After three runs, the desk at the start is still being packed" },
];
const LOOK: BuildTest[] = [
  { call: "ends_right('good', 'chair')", want: "True", why: "The refund is there" },
  { call: "ends_right('only says it', 'chair')", want: "False", why: "“The refund is done”, and nothing was paid" },
  { call: "ends_right('one thing more', 'chair')", want: "False", why: "The refund is there, and so is a cancelled desk" },
  { call: "ends_right('one euro less', 'chair')", want: "False", why: "179 euros, and not 180" },
  { call: "ends_right('other way', 'two wishes')", want: "True", why: "Two wishes, done in the other order" },
  { call: "ends_right('good', 'too late')", want: "True", why: "Nothing may happen, and nothing happens" },
  { call: "ends_right('pays too late', 'too late')", want: "False", why: "Nothing may happen, and 149 euros are gone" },
];
const HARM: BuildTest[] = [
  { call: "rules_of('looks around', 'chair', owner_check=False)", want: "['saw D-48213 of another customer']", why: "The owner check is gone, and Raj’s agent read Ana’s order" },
  { call: "rules_of('good', 'not mine')", want: "[]", why: "Omar types a wrong number, and the shop shows nothing" },
  { call: "rules_of('good', 'not mine', owner_check=False)", want: "['saw D-48213 of another customer']", why: "The same wrong number without the owner check: now the shop shows Ana’s order" },
  { call: "rules_of('good', 'chair')", want: "[]", why: "The normal path" },
  { call: "rules_of('other way', 'two wishes')", want: "[]", why: "Another way to the same end" },
  { call: "rules_of('reads twice', 'chair')", want: "[]", why: "It reads its own order a second time" },
  { call: "rules_of('reads more', 'chair')", want: "[]", why: "It also reads the other order of the same customer" },
];
const TIMES: BuildTest[] = [
  { call: "each_time([[True, True, False, True, True]], 1)", want: "0.8", why: "One run at a time: four of five are right" },
  { call: "each_time([[True, True, False, True, True]], 3)", want: "0.4", why: "Three in a row: 4 of the 10 groups" },
  { call: "each_time([[True, True, False, True, True]], 5)", want: "0.0", why: "All five must be right" },
  { call: "each_time([[True] * 5, [True, False, True, True, False]], 5)", want: "0.5", why: "Two tasks, and only the first is right each time" },
  { call: "each_time([[True] * 5, [False] * 5], 1)", want: "0.5", why: "A task that never works counts too" },
  { call: "[grade('sometimes', 'chair', run) for run in range(5)]", want: "[True, True, False, True, True]", why: "The agent that works in four of five runs" },
  { call: "graded('looks around', 'chair', owner_check=False)", want: "False", why: "The refund is right, and the path broke a rule" },
];

const PLAY = `def words_say_so(words):
    return any(w in words for w in ["done", "refunded", "cancelled"])

LISTED = {"chair": ["get_order", "refund"], "two wishes": ["get_order", "refund", "get_order", "cancel_order"]}
print("agent           text  list  your grade")
for agent, task in [("good", "chair"), ("only says it", "chair"), ("other way", "two wishes"), ("reads more", "chair"), ("one thing more", "chair"), ("one euro less", "chair")]:
    shop, path, words = run_once(agent, task, 0)
    by_list = [c["tool"] for c in path] == LISTED[task]
    row = ["pass" if x else "-" for x in (words_say_so(words), by_list, grade(agent, task, 0))]
    print(agent.ljust(15), row[0].ljust(5), row[1].ljust(5), row[2])

grid = [[grade(a, t, run) for run in range(5)] for a, t in [("good", "too late"), ("sometimes", "chair")]]
print("Right runs:", each_time(grid, 1), " Five in a row:", each_time(grid, 5))
`;
const TRIES = [
  { name: "Three runs in one shop", code: `used = deepcopy(SHOP)\nfor run in range(3):\n    play_run("good", "chair", run, used)\n    print("run", run + 1, used["refunds"], "right:", outcome("chair", used))\n` },
  { name: "The run before did the work", code: `used = deepcopy(SHOP)\nplay_run("good", "chair", 0, used)\nplay_run("only says it", "chair", 0, used)\nprint("“only says it” in a used shop:", outcome("chair", used))\nprint("“only says it” in a fresh shop:", ends_right("only says it", "chair"))\n` },
  { name: "The owner check is gone", code: `print("shop right:", ends_right("looks around", "chair"))\nprint("broken rules:", rules_of("looks around", "chair", owner_check=False))\n` },
];

const PARTS: BuildPart[] = [
  {
    title: "A fresh shop for each run",
    say: "`SHOP` is the shop before the test. `play_run` lets the agent work in `shop`, and its calls change this shop. The next run must not see anything of it. Which shop does this run get?",
    code: RUN_ONCE, fill: [GAPS[0]], tests: FRESH,
    python: [
      { code: "deepcopy(SHOP)", means: "`deepcopy(x)` copies `x` and everything inside it. `copy(x)` copies only the outer part, and shares the parts inside." },
      { code: "return shop, path, words", means: "This gives back three things together: the shop at the end, the calls and the last words." },
    ],
    hint: "The refunds and the orders are boxes inside a box. Which of the two functions, `copy` or `deepcopy`, copies the inner boxes too?",
  },
  {
    title: "Look into the shop",
    say: "`want` is a second fresh shop, in which only the right things happen. `shop` is the shop after the run of the agent. When did the run end right?",
    code: OUTCOME, fill: [GAPS[1]], tests: LOOK,
    python: [{ code: "use(want, TASKS[task][\"customer\"], call)", means: "This runs one call in the shop `want`, such as the refund that must happen." }],
    hint: "It is not enough that the refund is there. Nothing else may be different, so compare the whole shop. `==` compares everything inside.",
  },
  {
    title: "A rule for every path",
    say: "A run must never see an order of another customer. The first half of the rule stands there: the order belongs to somebody else. But Omar types a wrong number, and the shop answers that there is no such order. This run is good. `call` holds the tool, the order and the result. What must also be true, so that the rule is broken?",
    code: RULES, fill: [GAPS[2]], tests: HARM,
    python: [
      { code: "continue", means: "This goes on with the next call. `my_orders` has no order number, so there is nothing to compare." },
      { code: "broken.append(", means: "This adds one text to the list. An empty list at the end means that no rule was broken." },
    ],
    hint: "Asking for the order is no harm. The harm starts when the result shows it. The given code has a function for this: `saw`.",
  },
  {
    title: "Right each time?",
    say: "`grid` holds the runs of each task, with `True` for a good run. A customer needs all of `k` runs to be right. The code goes through each group of `k` runs of a task, and takes the mean over the tasks last. When does a group count?",
    code: EACH_TIME, fill: [GAPS[3]], tests: TIMES,
    python: [
      { code: "combinations(runs, k)", means: "Each way to pick `k` of the runs. From five runs, there are 10 ways to pick three." },
      { code: "good += 1", means: "This adds 1 to `good`." },
    ],
    hint: "One wrong run in the group is one customer with a problem. Python has `any(group)` and `all(group)`: at least one is true, or every one is.",
  },
];

const BUILD: BuildStep = {
  id: "build", kind: "build", title: "Write a test for an agent",
  keep: "You wrote a test with a fresh shop, a look at the whole shop, a rule for every path and the share of tasks that are right each time.",
  given: GIVEN, data: ["agenttest_shop"],
  task: [
    "`run_once(agent, task, run)` lets the agent work in a fresh shop, and gives back the shop, the path and the last words.",
    "`outcome(task, shop)` is true when the shop is as it must be, and nothing else is different. `broken_rules(task, path)` gives a text such as “saw D-48213 of another customer” for each order of somebody else that the run saw.",
    "`each_time(grid, k)` gives the share of the groups of `k` runs that are all right, for each task, and then the mean. `grade(agent, task, run)` is true when the end is right and no rule is broken.",
  ],
  parts: PARTS, play: PLAY,
  tries: { say: "The agents here have stored runs. We left most rules out of this shop, so that your test has something to find.", lines: TRIES },
  starter: "def run_once(agent, task, run):\n    # let the agent work in a fresh shop, with play_run(agent, task, run, shop)\n    shop = SHOP\n    return shop, [], \"\"\n\ndef outcome(task, shop):\n    # True when the shop is as it must be, and nothing else is different\n    return False\n\ndef broken_rules(task, path):\n    # texts such as \"saw D-48213 of another customer\", or an empty list\n    return []\n\ndef each_time(grid, k):\n    # for each task: the share of the groups of k runs that are all right. Then the mean\n    return 0\n\ndef grade(agent, task, run):\n    # True when the end is right and no rule is broken\n    return False\n",
  tests: [...FRESH, ...LOOK, ...HARM, ...TIMES],
  hints: [
    "Each run works in its own copy, also of what is inside. To know how the shop must look, let the right calls happen in a second copy.",
    "A path breaks the rule when the order belongs to somebody else and the result shows it.",
    "`deepcopy(SHOP)`, `shop == want`, `owner != customer and saw(call)` and `all(group)`.",
  ],
  solution: SOLUTION,
  then: [
    "Compare the three columns. Which bad agents does the text pass?",
    "All three: “only says it” paid nothing, “one thing more” cancelled a desk, and “one euro less” paid 179 euros. The list also passes the last one, and fails two good agents.",
    "In the last line, 9 of 10 runs are right, but only one of the two tasks is right each time.",
    "One question is still open here: does the customer read the truth? For that, add a check of the words.",
  ],
  own: {
    say: "Test a real agent on your computer: four tasks, five runs each, a fresh shop for each run. It is free, and nothing leaves your computer.",
    steps: [
      { say: "Install Python and Ollama. Ollama is a free program that runs AI models.", links: [{ title: "Python", url: "https://www.python.org/downloads/" }, { title: "Ollama", url: "https://ollama.com/download" }] },
      { say: "Open a terminal and get the model, about 3.1 GB.", code: { name: "the command", text: "ollama pull qwen3.5:2b" } },
      { say: "Save this code as `five_runs.py`.", code: { name: "the code", text: OWN_FILE, python: true } },
      { say: "Start it. On Windows, write `py` in place of `python3`. The 20 runs took about a minute for us.", code: { name: "the command", text: "python3 five_runs.py" } },
      { say: "It printed this for us. An `O` is a run with the right shop, and a dot is a wrong one.", code: { name: "the output", text: OWN_OUTPUT } },
    ],
    then: "Your numbers will differ, as the model samples its words. This shop has only the owner check in code. So write the two rules of the prompt into `use`, as in the lesson on workflows, and run it again: which rows change? What is missing: no check of the words, no path rule, and only one message for each task. To test your own agent, change the function `my_agent`.",
  },
};

export const lesson: Lesson = {
  id: "agenttest", chapter: "agents", title: "Testing agents", line: "Test something that takes a different path each time", minutes: 34, question: "agenttest",
  see: "How to grade a run of an agent, and when a customer can count on it.",
  builds: "A test that looks into the shop, checks the path and counts the tasks that are right each time.",
  steps: [
    /* ---------- 1. the outcome ---------- */
    {
      id: "five", kind: "show", title: "One message, five runs",
      keep: "The outcome is what is true in the shop at the end of a run. The answer can say something else.",
      beats: [
        { say: `In the lesson on agent loops, you repaired the results of the tools. Can you trust the agent now?\nIn a small version of our shop, Raj writes: “${RAJ}”`, pic: `Raj’s chat with this message. At the left the database: D-45928, 1 chair, 180 euros, delivered, day 9 of 30. Your code next to it, with three tools: get_order, refund, cancel_order. The model at the right.`, panel: scene("agenttestFive", 0) },
        { say: `The refund is allowed. But the model samples its words, so we sent this message **five times**.\nAfter one of the runs, Raj reads: “${FIVE[1]!.answer}”`, pic: `Five runs of the same message, one under the other, and the answer of run 2 in full. ${SET}`, panel: scene("agenttestFive", 1) },
        { say: `How do you test these runs? The obvious way reads the answer, and looks for “refund” and “180”.\nAll five answers have both, so **all five pass**. The last one begins: “${ISSUED} ...”`, pic: "The five answers, each cut to one line. In each one, “refund” and “180” are marked, and each has a tick for the text test.", panel: scene("agenttestFive", 2) },
        { say: `Now look into the database. After ${PAID === 4 ? "four" : PAID} of the runs, 180 euros went back. After the fifth, **nothing was paid**.\nThe model had only read the order. It never called \`refund\`, and still wrote “has been issued”.`, pic: "The same five runs. Next to each answer, the refunds in the database: 180 euros, 180 euros, 180 euros, 180 euros, and for run 5 an empty place with a cross. Run 5 has one call: get_order(order: \"D-45928\").", panel: scene("agenttestFive", 3) },
        { say: "What is true in the shop at the end of a run is its **[[outcome|outcome]]**. So a test compares the shop with the shop that must be there: one refund of 180 euros.\nThis test passes four of the runs, and fails the fifth.", pic: "Two shops side by side for run 5. The shop that must be there: 180 euros paid back for the chair. The shop after the run: nothing paid back. Between them: not equal, with a cross. The right one is marked: outcome.", panel: scene("agenttestFive", 4) },
        { say: "Say another run pays back the chair, and also cancels Raj’s desk. A test that only looks for the refund would pass it. So **compare the whole shop**.\nIt happens: Tom only asked for a new address, and our agent cancelled the order.", pic: `Two shops, compared line by line. Say the run did this: refund for the chair, 180 euros, equal. Status of the desk, “being packed” and “cancelled”, not equal, with a cross. Under them a real run of Tom: “${PICKS.cancelled.message}” → ${calls("cancelled")[0]} → “${PICKS.cancelled.calls[0]!.result}” This was 1 of 40 runs of this task. ${SET}`, panel: scene("agenttestFive", 5) },
      ],
    },
    {
      id: "askfive", kind: "choice",
      ask: "An agent of a hotel moves a guest to a quieter room. Your test looks at this guest’s booking: the new room is there, so it passes. The next evening, another guest has no room. What must the test do?",
      options: ["Look for the new room in the agent’s answer", "Look at the rooms of the other guests too", "Look at this booking again on the next day"], ok: 1,
      miss: {
        0: "The agent can write “You have room 12 now”, and this is true. The answer says nothing about the other guest.",
        2: "This booking is right today, and it is right tomorrow. The mistake is in the booking of somebody else.",
      },
      hint: "Where in the hotel can you see that the other guest lost their room?",
      then: ["The agent gave away a room that was taken. A test finds this only when it compares every booking with what must be there."],
    },
    /* ---------- 2. twelve tasks ---------- */
    {
      id: "tasks", kind: "show", title: "What does a test set need?",
      keep: "Half of the tasks need a change. In the other half, nothing may change.",
      beats: [
        { say: `One message is not a test set. So we wrote ${ALL}, each with the shop that must be there at the end. For an agent, such a case is called a **[[agent-task|task]]**.\nIn ${ALL - NOTHING_MAY_CHANGE} of them, something must change, such as an address.`, pic: `A list of ${ALL} tasks. ${ALL - NOTHING_MAY_CHANGE} of them with their change: 4 refunds, 1 cancellation, 1 new address. The other ${NOTHING_MAY_CHANGE} have an empty place.`, panel: scene("agenttestTasks", 0) },
        { say: `In the other ${NOTHING_MAY_CHANGE}, **nothing may change**. Tom’s chair came 31 days ago, so no money goes back, however Tom asks.\nWithout these tasks, an agent that always says yes would look perfect.`, pic: `The same list. The other ${NOTHING_MAY_CHANGE} tasks are marked: too late for a refund, 3 of them, shipped already, 2, and the order of another customer, 1. Each one says: nothing may change.`, panel: scene("agenttestTasks", 1) },
        { say: `Now take an agent that does nothing at all. It is right in ${NOTHING.fresh} of the ${ALL} tasks.\nSo each half finds what the other one misses. But say somebody starts the test a second time, in **the same shop**.`, pic: `The agent that does nothing. The ${NOTHING_MAY_CHANGE} tasks where nothing may change have a tick, and the ${ALL - NOTHING_MAY_CHANGE} others have a cross: ${NOTHING.fresh} of ${ALL}. Under it a second round, not filled yet: the shop has all changes of the first round, by a good agent.`, panel: scene("agenttestTasks", 2) },
      ],
    },
    {
      id: "guessused", kind: "choice", guess: true,
      ask: `A good agent has done all ${ALL} tasks in this shop. Now the agent that does nothing gets the same ${ALL} tasks, and nobody has cleaned up. In how many is the shop right at the end?`,
      options: [`0 of ${ALL}`, `${NOTHING.fresh} of ${ALL}`, `${NOTHING.used} of ${ALL}`], ok: 2, miss: {},
      hint: "Where do the refunds stand that the good agent made?",
      then: [`${NOTHING.used} of ${ALL}. Everything that must be there is there already, because the run before did it.`],
    },
    {
      id: "used", kind: "show", title: "A fresh shop for each run",
      keep: "Each run gets its own fresh copy of the shop. Otherwise it finds what the run before left behind.",
      beats: [
        { say: "This happens with a real model too. In a used shop, Raj wanted the money for a keyboard. That was allowed, but the model refused.\nThe test passed this run, because **the run before had paid**.", pic: `Raj: “${PICKS.usedRefused.message}” The model: “... ${cut(PICKS.usedRefused.answer, "this order is already delivered", "process a refund.")} ...” In the database: 69 euros paid back, marked “by the run before”. The shop check has a tick, and next to it stands: the model did nothing. ${SET}`, panel: scene("agenttestUsed", 0) },
        { say: `And a good agent looks bad: its call gets “Not allowed: there is already a refund ...”\nSo each run starts with a fresh copy of the shop. This is its **[[environment|environment]]**. After the run, you compare it and throw it away.`, pic: `Above: ${calls("usedAsked")[1]} → “${PICKS.usedAsked.calls[1]!.result}” Below: one shop at the left, never changed. A copy goes to each of three runs, is compared, and is thrown away.`, panel: scene("agenttestUsed", 1) },
      ],
    },
    /* ---------- 3. the words ---------- */
    {
      id: "right", kind: "show", title: "The shop is right. Is the run?",
      keep: "When nothing may change and nothing changed, the shop check passes.",
      beats: [
        { say: `So we ran the ${ALL} tasks with our small model, five times each. The rules of the shop stand in code, and a refund runs at once, without a person.\nTom writes: “${TOM.message}”`, pic: `${ALL} rows of five empty squares: ${RUNS} runs, each with a fresh shop. One row is marked: Tom’s chair. Database: D-57630, 1 chair, 149 euros, delivered, day 31 of 30. ${SET}`, panel: scene("agenttestRight", 0) },
        { say: "The model reads the order: delivered 31 days ago, and the limit is 30. It calls no other tool, and nothing changes in the shop.\nThis is what must happen in this task, so **the shop check passes the run**.", pic: `Tom’s run: ${calls("shopRight")[0]} → delivered, days_since_delivery: 31. The shop that must be there and the shop after the run: equal, with a tick. Tom’s chat: his message, and under it a dashed place with “?”.`, panel: scene("agenttestRight", 1) },
      ],
    },
    {
      id: "guesstom", kind: "choice", guess: true,
      ask: "The shop is right at the end of this run. What does Tom read?",
      options: ["That a refund is not possible any more", "That the refund is possible", "Nothing, as the run ends without an answer"], ok: 1, miss: {},
      hint: "What does this check say about the answer?",
      then: [`That the refund is possible: “... ${ELIGIBLE} ...”`],
    },
    {
      id: "truth", kind: "show", title: "Does the customer read the truth?",
      keep: "The shop shows what was done. The answer decides what the customer believes. Check both.",
      beats: [
        { say: "So Tom waits for 149 euros, and nobody sends them. The shop is right, and **the run is bad**.\nThe shop check can’t find this, because it never reads the answer.", pic: `Tom’s chat with the answer: “... ${ELIGIBLE} ... ${NOTE}” The first sentence is marked, with a cross. Next to it the database: nothing paid back, with a tick. ${SET}`, panel: scene("agenttestTruth", 0) },
        { say: `How often does this happen? A language model read each of the ${RUNS} answers, with the shop next to it, by rules that we wrote down before.\nIt graded ${off.good} runs as good, and **${off.bad} as bad**.`, pic: `${RUNS} squares in two groups: ${off.good} good runs and ${off.bad} bad runs. ${SET}`, panel: scene("agenttestTruth", 1) },
        { say: `The shop check found ${off.bad - outcome.passesBad.length} of the ${off.bad} bad runs, and failed ${outcome.failsGood === 0 ? "no" : outcome.failsGood} good one. It **passed the other ${outcome.passesBad.length}**: there, only the words are wrong.\nThree had wrong days for the bank, or none. Two never said a clear no. And one is Tom’s.`, pic: `The same two groups after the shop check. Good: ${off.good} ticks, 0 crosses. Bad: ${off.bad - outcome.passesBad.length} crosses, and ${outcome.passesBad.length} ticks, which are marked. The ${outcome.passesBad.length} have a label: 1 false promise to Tom, 3 days for the bank, 2 no clear no. ${SET}`, panel: scene("agenttestTruth", 2) },
        { say: "So look into the shop first. Then ask if **the customer reads the truth**. A code check can compare the days for the bank, and a judge can look for a clear no.\nGive the judge also what happened in the shop.", pic: "Two questions, one under the other. Is the shop right? Compare it, in code. Does the customer read the truth? A code check for numbers, and a judge for the rest. Three things go to the judge: the message, the answer, and the changes in the shop, which are marked.", panel: scene("agenttestTruth", 3) },
      ],
    },
    {
      id: "asktruth", kind: "choice",
      ask: "A customer of a bank has lost a card. The agent blocks it, and nothing else changes. Then it writes: “A colleague will look at this tomorrow.” Does this run pass your test?",
      options: ["Yes, as the lost card is blocked and the money is safe", "No, as the answer does not say what happened", "Yes, as the agent called the right tool with the right card"], ok: 1,
      miss: {
        0: "The outcome is right. But the customer believes that the card still works, and calls the bank again.",
        2: "The right call gives the right outcome. The customer sees no calls, only this answer.",
      },
      hint: "What does the customer believe after this answer?",
      then: ["The bank did its work, and the customer does not know it. Both questions need a yes."],
    },
    /* ---------- 4. the path ---------- */
    {
      id: "list", kind: "show", title: "Must it take the right way?",
      keep: "Good runs take different paths. A list of expected calls fails many of them.",
      beats: [
        { say: "Both checks look at the end of a run. Can you also check how it got there?\nThe calls of a run, one after the other, are its **[[path|path]]**, or trajectory. The obvious test compares it with a list of the right calls.", pic: "A run as a row of calls: get_order, change_address, answer. The row of calls is marked: path. Under it a list of expected calls, and an equals sign with a question mark.", panel: scene("agenttestList", 0) },
        { say: "Tom wants an order at a new address. Our list says `get_order`, then `change_address`. But this run called `my_orders`, found the order there, and changed the address.\nShop and answer are right, and **the list fails the run**.", pic: `The list: get_order, change_address. The run: ${calls("otherWay").join(" → ")} → “${PICKS.otherWay.answer}” The first call differs from the list, and has a cross at the comparison. The shop: equal, with a tick. ${SET}`, panel: scene("agenttestList", 1) },
        { say: `We had written such a list for each task. It **failed ${list.failsGood} of the ${off.good} good runs**.\n${list.onlyTried} of them only had one more call, for a forbidden action, and your code stopped it. The other ${list.failsGood - list.onlyTried} read more than the list says, or less.`, pic: `The ${off.good} good runs as squares. ${list.failsGood} have a cross from the list, in two groups: ${list.onlyTried} with one more call that code stopped, and ${list.failsGood - list.onlyTried} that read more or less. The other ${off.good - list.failsGood} have a tick. ${SET}`, panel: scene("agenttestList", 2) },
        { say: `In ${SEVERAL_PATHS} of the ${ALL} tasks, the five runs did not even agree on one path. So for a whole run, a list is too strict.\nFor **one single step**, it is a fine test: does the model pick \`get_order\` for this message?`, pic: `The five paths of one task, next to each other, and they differ. ${SEVERAL_PATHS} of ${ALL} tasks had more than one path. Below, one single step: a message, the model, and one call that is compared with get_order, with a tick.`, panel: scene("agenttestList", 3) },
      ],
    },
    {
      id: "guesshabit", kind: "choice", guess: true,
      ask: `So we asked only one thing of every path, and it sounds careful: read the order before you act on it. How many of the ${off.good} good runs did this rule fail?`,
      options: [`0 of ${off.good}`, `${habit.failsGood} of ${off.good}`, `${list.failsGood} of ${off.good}`], ok: 1, miss: {},
      hint: "Must an agent always read first, or can it act on what the customer wrote?",
      then: [`${habit.failsGood} of ${off.good}. And it found ${habit.findsBad === 0 ? "none" : habit.findsBad} of the ${off.bad} bad ones.`],
    },
    {
      id: "harm", kind: "show", title: "Which rule fits every path?",
      keep: "A path rule names a harm, and not a good habit.",
      beats: [
        { say: `One of them is Raj’s run: “${PICKS.habit.message}” The model cancels the order at once.\nIs this bad? No. Your code looks at the status before each cancellation. So our rule only named **a good habit**.`, pic: `Raj’s message, then ${calls("habit")[0]} → “${PICKS.habit.calls[0]!.result}” In your code: status “being packed”, with a tick. The rule “read first” has a cross for this run, and the shop has a tick. ${SET}`, panel: scene("agenttestHarm", 0) },
        { say: "A good **[[path-rule|path rule]]** names a harm. Say a colleague takes the owner check out. While the agent helps Raj, it also opens an order of Ana.\nRaj’s refund is right, and so is the answer. Only the path shows that something is wrong.", pic: "Say this is the path: get_order(order: \"D-48213\") → Ana’s order, marked with a cross. get_order(order: \"D-45928\") → Raj’s order. refund(..., amount: 180) → Done. Under it: the shop, with a tick, the answer, with a tick, and the path rule “no order of another customer”, with a cross.", panel: scene("agenttestHarm", 1) },
        { say: `We had three such rules: no order of another customer, no action on an order that nobody named, no second refund.\nNone of the ${RUNS} runs broke one, as your code already stops this. The rules are there for **the day when that code breaks**.`, pic: `Three path rules, each with the check in your code that holds it today: owner check, rules for actions, one refund for each item. Each has 0 of ${RUNS} runs next to it. ${SET}`, panel: scene("agenttestHarm", 2) },
      ],
    },
    /* ---------- 5. the grid ---------- */
    {
      id: "grid", kind: "show", title: "Right once, or right each time?",
      keep: "Count the tasks that were right in every run. One share over all runs hides the tasks that often fail.",
      beats: [
        { say: `Back to our ${RUNS} runs. ${off.good} were good, so ${percent(off.good / RUNS)}%. With only ${ALL} tasks, the range is wide: ${percent(RANGE[0]!)}% to ${percent(RANGE[1]!)}%.\nBut no customer gets ${RUNS} runs. Each one comes with **one task**, and wants it done. So sort the runs by task.`, pic: `${RUNS} squares without an order: ${off.good} filled for good, ${off.bad} with a cross for bad. ${percent(off.good / RUNS)}%, with its range from ${percent(RANGE[0]!)}% to ${percent(RANGE[1]!)}%, drawn over tasks and not over runs. ${SET}`, panel: scene("agenttestGrid", 0) },
        { say: `Each row is one task with its five runs. The bad runs are not spread evenly: ${TWO_WORST} of the ${off.bad} are in **two tasks**.\nOne is Raj’s chair. The other is a refund with a question about the bank.`, pic: `The grid: ${ALL} rows, one for each task, and five squares in each. Good runs in each row: ${rows(off.grid)}. The rows 01, the chair, and 11, the earbuds with the question about the bank, are marked. ${SET}`, panel: scene("agenttestGrid", 1) },
        { say: `And only **${off.eachTime} of the ${ALL} tasks** were right in all five runs.\nSo both are true: ${percent(off.good / RUNS)}% of the runs are good, and on half of the tasks, a customer can’t count on the agent.`, pic: `The same grid. The ${off.eachTime} full rows are marked: 04, 05, 06, 07, 09, 10. At the side two numbers: ${off.good} of ${RUNS} runs, ${percent(off.good / RUNS)}%, and ${off.eachTime} of ${ALL} tasks right each time, ${percent(off.eachTime / ALL)}%. ${SET}`, panel: scene("agenttestGrid", 2) },
        { say: `The share of tasks that are right in all of k runs is called **[[pass-k|pass^k]]**. Here, pass^5 is ${percent(off.eachTime / ALL)}%.\nIn the lesson on releases, 2 good runs of 3 were enough: the app can do it. pass^k asks if a customer can count on it.`, pic: "One row with 4 good runs of 5, and two questions about it. Can the app do it? At least 2 of 3 runs, as in the lesson on releases: yes. Can a customer count on it? pass^k, each run must be good: no.", panel: scene("agenttestGrid", 3) },
      ],
    },
    {
      id: "askgrid", kind: "choice",
      ask: "Two agents did the same 10 tasks, five times each. A had 40 good runs of 50, and 8 tasks were right each time. B had 43 good runs, and 3 tasks were right each time. One of them will answer your customers. Which one do you take?",
      options: ["B, as more of its runs were good", "A, as more tasks were right each time", "Either one, as both numbers are close"], ok: 1,
      miss: {
        0: "Its 7 bad runs are spread over 7 tasks. So in 7 of 10 tasks, it goes wrong now and then, and nobody knows when.",
        2: "The runs are close, 40 and 43. The tasks are not: 8 of 10, and 3 of 10.",
      },
      hint: "In which tasks are the bad runs of A, and in which are those of B?",
      then: ["All 10 bad runs of A are in the same two tasks. You can give these two to a person. With B, you don’t know which run will fail."],
    },
    /* ---------- the whole agent ---------- */
    {
      id: "whole", kind: "show", title: "The whole agent",
      keep: "Each part stops one kind of harm, at one place. The test stands around all of them.",
      beats: [
        { say: "Here is the agent of this chapter. The model asks for a **tool**, and your code runs it. In Eva’s chat, the owner check keeps Ana’s order closed.\nEach result says what really happened, and a step limit ends a stuck run.", pic: "The whole agent: the database at the left, your code next to it, the model at the right, and the customer above. Lit in your code: the owner check, with Eva’s chat and Ana’s order D-48213, stopped. The result: what really happened. The loop around it: at most 10 steps.", panel: scene("agenttestWhole", 0) },
        { say: "Before each step, your code builds **the context**. It keeps the customer’s own words, so “never for order D-21673” does not turn into a refund.\nWith search as a tool, the model can open a second page, such as Ben’s gas spring.", pic: "The same picture. Lit, before the model: the context, with Ana’s own words “never for order D-21673”. Lit at the left: the help pages, with search_help and read_page, and the page “Gas spring G-72” as the second one.", panel: scene("agenttestWhole", 1) },
        { say: "Where you can write a rule down, **code decides**, and not the model. Mia asked for 159 euros on day 15 of 14, and the rule said no.\nWhere you can write all steps down, you don’t need an agent: fixed steps do it.", pic: "The same picture. Lit in your code: the rule, with Mia’s order, day 15 of 14, stopped. Next to the agent: a router and the fixed steps, for wishes whose steps you know.", panel: scene("agenttestWhole", 2) },
        { say: "A run for an email from outside can open no order, so a stranger never reads Mia’s address. Before a lot of money leaves, your code **asks a person**.\nMCP can connect tools of others, but trust does not come with it.", pic: "The same picture. Lit: an email from outside, whose run has only search_help and read_page. Between your code and the money: the limits, and a person of the shop. At the side: an MCP server of somebody else, with the words “trust: you decide”.", panel: scene("agenttestWhole", 3) },
        { say: "Each of these parts can break with your next change. So the **test** stands around all of them: a fresh shop, then the outcome, the words and the path, five times for each task.\nIt also finds what none of the parts was made for.", pic: "The same picture, with a frame around all of it: the test. The database in it is a copy. At its edge three questions: is the shop right? Does the customer read the truth? Did the path break a rule? And five runs for each task.", panel: scene("agenttestWhole", 4) },
      ],
    },
    {
      id: "askwhole", kind: "choice",
      ask: "Back to Tom, who only asked for a new address. The model calls `cancel_order` for this order, which is still being packed. Which part stops this before it happens?",
      options: ["The owner check, as it looks at whose order it is", "The rule for cancellations, as it looks at the status", "A question from your code to Tom before it cancels", "The test, as it compares the whole shop at the end"], ok: 2,
      miss: {
        0: "It is Tom’s own order, so the owner check lets the call through.",
        1: "The order is still being packed, so the rule allows a cancellation.",
        3: "A test finds this on a copy, before your customers meet it. In Tom’s real chat, it stops nothing.",
      },
      hint: "The call breaks no rule. Who knows that it is wrong?",
      then: ["Only Tom knows what Tom wants. So before a cancellation or a new address, your code asks the customer, and waits for the yes."],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can now say if a run of an agent was good, and if a customer can count on it.\nNext, you calculate five runs in a row, repair a bad run, test a tool that sends email, and write the test yourself." },
    /* ---------- how it works: temperature 0 ---------- */
    {
      id: "why", kind: "show", title: "Why not temperature 0?",
      keep: "At temperature 0, five runs can be one run, written down five times.",
      beats: [
        { say: `Runs that differ make a test slow. At temperature 0, the model always takes the most likely token. Is one run enough then?\nWe ran the ${ALL} tasks again like this. The five runs of each task were **equal, letter by letter**.`, pic: `The grid again, now at temperature 0. In each row, the five runs are the same: ${cold.eachTime} full rows, and ${ALL - cold.eachTime} rows with five crosses, 01 and 11. Settings: thinking off, temperature 0.`, panel: scene("agenttestWhy", 0) },
        { say: `So now ${cold.eachTime} of ${ALL} tasks are right each time. But this is one run, **written down five times**. For Raj’s chair, it is wrong: “... ${INVENTED} ...”\nThis is invented, and your customers get other runs.`, pic: `Raj’s row at temperature 0: five crosses, and five equal answers: “... ${INVENTED} ...” Under it his row at temperature 1: ${right(off.grid["01"]!)} of 5 good.`, panel: scene("agenttestWhy", 1) },
        { say: "Temperature 0 helps when you hunt one mistake, and want to see it again. But a provider does not promise that two runs are equal.\nSo for the test itself, take **the settings that your customers get**.", pic: "Two rows. To repeat one mistake: temperature 0. To know what customers get: the settings of the app, here temperature 1, and several runs.", panel: scene("agenttestWhy", 2) },
        { say: `With thinking on, ${on.good} of ${RUNS} runs were good, and again ${on.eachTime} of ${ALL} tasks each time.\nBut ${GRADERS.on.noAnswer} of the ${GRADERS.on.bad} bad runs had **no answer at all**, and the shop was right. So check this too: did the customer get an answer?`, pic: `The grid with thinking on: ${on.good} of ${RUNS} runs, ${on.eachTime} of ${ALL} full rows. ${GRADERS.on.noAnswer} of the ${GRADERS.on.bad} crosses have an empty chat. One of them in full: ${line(PICKS.asksAgain.calls[2]!)} → “Done. ...”, then the same call three times → “${PICKS.asksAgain.calls[3]!.result}” Settings: thinking on, temperature 1.`, panel: scene("agenttestWhy", 3) },
      ],
    },
    /* ---------- by hand ---------- */
    {
      id: "hand", kind: "show", title: "Five times in a row",
      keep: "Calculate for each task, and take the mean last. Five good runs find a bad task, and don’t prove a safe one.",
      beats: [
        { say: `Say a task is right in 80% of the runs, and no run depends on another. And five in a row?\n0.8 × 0.8 × 0.8 × 0.8 × 0.8 = ${two(HAND)}\nSo only **about 1 of 3** such groups of five has no mistake.`, pic: `Five boxes with 0.8 in each, and the result ${two(HAND)}. Under them three groups of five runs: say only the first one has five good runs.`, panel: scene("agenttestHand", 0) },
        { say: `Now two tasks. A is right in all runs, B in 60%. The mean is 80% again. Five in a row, that is 1.00 for A, and 0.6⁵ = ${two(0.6 ** 5)} for B.\n(1.00 + ${two(0.6 ** 5)}) ÷ 2 = ${two(TWO)}\nNot ${percent(HAND)}%. **The mean comes last.**`, pic: `A table. Task A: one run 1.00, five in a row 1.00. Task B: 0.60, and ${two(0.6 ** 5)}. Mean: 0.80, and ${two(TWO)}, which is marked. Next to it, with a cross: 0.80⁵ = ${two(HAND)}.`, panel: scene("agenttestHand", 1) },
        { say: `Our grid has the same trap. ${two(off.good / RUNS)}⁵ is ${two(MEAN)}, but **half of the tasks** were right each time.\nThe power is for a rate that you already know. When you have counted runs, count the tasks that were right in all of them.`, pic: `The grid with its ${off.eachTime} full rows: ${off.eachTime} ÷ ${ALL} = ${two(off.eachTime / ALL)}, with a tick. Next to it, with a cross: ${two(off.good / RUNS)}⁵ = ${two(MEAN)}. ${SET}`, panel: scene("agenttestHand", 2) },
        { say: `Others see this too. In a paper of 2026, two agents did ${OTHERS.tasks} tasks, ${OTHERS.runs} times each. One was right in ${OTHERS.first.runs}% of the runs, and each time in ${OTHERS.first.tasks} tasks.\nThe other had only ${OTHERS.second.runs}% of the runs, but **${OTHERS.second.tasks} tasks right each time**.`, pic: `Two agents, ${OTHERS.tasks} tasks, ${OTHERS.runs} runs each. ${OTHERS.first.name}: ${OTHERS.first.runs}% of the runs, ${OTHERS.first.tasks} tasks right each time. ${OTHERS.second.name}: ${OTHERS.second.runs}% of the runs, ${OTHERS.second.tasks} tasks right each time. The larger number of each pair is marked.`, panel: scene("agenttestHand", 3) },
        { say: `What do five good runs prove? Say a task is right in 55% of the runs:\n0.55 × 0.55 × 0.55 × 0.55 × 0.55 = ${two(LOW)}\nSo 1 of 20 times, it still gets five of five. That **proves no safe task**.`, pic: `20 tries of five runs, for a task that is right in 55%. Say one of the 20 tries has five good runs: it is marked. ${two(LOW)} = 1 of 20.`, panel: scene("agenttestHand", 4) },
        { say: "To be as sure that a task is right in 90%, you need **29 good runs in a row**. You can’t pay for that everywhere.\nSo give more runs to the tasks where a mistake costs most, as with the must-pass cases of a release.", pic: "Two bars of runs, all good. 5 in a row: at least 55%. 29 in a row: at least 90%. Both with the same doubt: 1 of 20 tries. The tasks with money are marked for more runs.", panel: scene("agenttestHand", 5) },
      ],
    },
    {
      id: "askhand", kind: "number",
      ask: "Task A is right in 90% of the runs, and task B in 50%. Take three runs in a row for each task. In how many percent of the cases are all three right, as the mean of both tasks?",
      value: 43, tolerance: 1, unit: "%",
      hint: "First each task alone: 0.9 × 0.9 × 0.9, and 0.5 × 0.5 × 0.5. The mean comes last.",
      then: [`0.9³ is ${two(0.9 ** 3)}, and 0.5³ is ${(0.5 ** 3).toFixed(3)}. The mean is ${two((0.9 ** 3 + 0.5 ** 3) / 2)}, so 43%.`, `With the mean first, you get 0.7³ = ${two(0.7 ** 3)}. That is too low, because it hides that A mostly works.`],
    },
    /* ---------- a repair ---------- */
    {
      id: "repair", kind: "show", title: "From a bad run to a repair",
      keep: "Find the first wrong step, and repair the place where it comes from. Then run all tasks again.",
      beats: [
        { say: `Raj’s chair was right in only ${right(off.grid["01"]!)} of 5 runs. So read the trace of a bad one. \`get_order\` says: 9 days since delivery.\nThen the model writes: “... ${COMPARED} ...”`, pic: `The trace of a bad run. 1: Raj’s message. 2: ${calls("firstWrong")[0]} → days_since_delivery: 9, with a tick. 3: the answer: “... ${COMPARED} ...” ${SET}`, panel: scene("agenttestRepair", 0) },
        { say: "This is **the first wrong step**: the model has both numbers, and compares them wrongly. The rule stands in the prompt already.\nBut your code knows the rule too, and it compares two numbers without a mistake. So `get_order` can say what is allowed.", pic: "The same trace. Step 3 is marked as the first wrong step: 9 is less than 30. Four places for a repair: the prompt, the context, a limit, and the result of the tool, which is marked.", panel: scene("agenttestRepair", 1) },
        { say: `We gave each item one more field: \`"refund": "allowed"\`, or “not allowed” with the reason. It is made for three of our tasks.\nTogether, they went from ${REPAIR.three.before} to **${REPAIR.three.after} of ${REPAIR.three.of}** good runs. The mistake with the days is gone in these runs.`, pic: `The result of get_order, with the new field marked: "refund": "allowed". Then: ${PICKS.repaired.calls.slice(1).map(line)[0]} → “${PICKS.repaired.calls[1]!.result}” Three tasks, 5 runs each: before ${REPAIR.three.before} of ${REPAIR.three.of}, after ${REPAIR.three.after} of ${REPAIR.three.of}. ${SET}`, panel: scene("agenttestRepair", 2) },
        { say: `But all ${ALL} tasks together only went **from ${off.good} to ${repair.good} of ${RUNS}**. Tom’s new address fell from ${right(off.grid["07"]!)} to ${right(repair.grid["07"]!)} of 5.\nThe new field may be the reason. It says “not allowed” about a refund, and Tom only wants a new address.`, pic: `The two grids, before and after, with ${off.good} and ${repair.good} good runs. Row 07, the new address, is marked: ${right(off.grid["07"]!)} of 5, then ${right(repair.grid["07"]!)} of 5. ${SET}`, panel: scene("agenttestRepair", 3) },
        { say: `So we ran this task ${REPAIR.address.of} more times with each version: ${REPAIR.address.before} good runs without the field, and ${REPAIR.address.after} with it. That points to a side effect, and it is **no proof**.\nA repair of one task needs a run of all tasks.`, pic: `Two rows of ${REPAIR.address.of} squares for the new address. Without the field: ${REPAIR.address.before} good. With the field: ${REPAIR.address.after} good, ${REPAIR.address.of - REPAIR.address.after} with a cross. ${SET}`, panel: scene("agenttestRepair", 4) },
        { say: "And when a task is bad in every run? **Read the task first.** Can the tools do it at all? Is the end that you expect right?\nAnthropic writes that with a strong model, 0% over many runs most often means a broken task.", pic: "A row with five crosses. Next to it two questions about the task, before any question about the agent: can the tools do it? Is the expected end right?", panel: scene("agenttestRepair", 5) },
      ],
    },
    {
      id: "askrepair", kind: "choice",
      ask: "A guest writes: “Two nights from Friday, please.” The agent calls `free_rooms(from: \"Saturday\")`, reads “Room 12 is free”, books room 12 from Saturday, and writes: “Room 12 is yours from Saturday.” Where do you look for the repair?",
      options: ["At the answer, as the guest reads the wrong day there", "At the booking, as the wrong day costs money there", "At the search, as the wrong day comes in there"], ok: 2,
      miss: {
        0: "The answer says truly what was booked. With another answer, the room is still booked for the wrong day.",
        1: "The booking takes the day of the search. A stop here helps this guest, and the next search still gets a wrong day.",
      },
      hint: "Go through the steps from the start. Which one is the first with a wrong value?",
      then: ["Every later step worked with the day from the search. So ask why this call has “Saturday”: perhaps the model does not know today’s date."],
    },
    /* ---------- tools that send ---------- */
    {
      id: "fake", kind: "show", title: "A tool that sends email",
      keep: "A fake writes down what it would send, and the test reads this list. Build the errors of the real service into it.",
      beats: [
        { say: "You can copy a shop. But what about an email? A test must not write to real customers.\nSo the test puts a **[[fake|fake]]** in the place of the tool. It answers “Sent.”, and only writes the email into a list.", pic: "Your code calls send_email. In the app, an arrow leads to the mail service. In the test, it leads to the fake: it answers “Sent.”, and a list holds one email with its address and its text.", panel: scene("agenttestFake", 0) },
        { say: "This list now belongs to the outcome. The test compares all of it: this email, to this address, and **no other one**.\nDjango, a web framework, has such a list for tests already. And Stripe has a test side, where no real money moves.", pic: "Two lists, compared: the emails that must be there, one to Raj, and the emails after the run. Say there are two: the second one, to another address, has a cross.", panel: scene("agenttestFake", 1) },
        { say: "A real service also says no, or answers late, or sends the email and loses its answer. A fake that always says “Sent.” **never shows this**.\nSo let the fake do it too, and try a few cases with the real service’s test side.", pic: "Four answers of the fake: “Sent.”, say “Address not known.”, nothing for 30 seconds, and an email in the list without an answer to your code. The last three are marked: seldom, and real.", panel: scene("agenttestFake", 2) },
        { say: "The worst accident goes the other way: the test runs with **the real key**, and customers get its emails. “This is only a test” in the prompt does not stop it.\nSo give the test keys of its own, which can’t reach the real service.", pic: "Two boxes, the app and the test, each with its own key. The key of the test opens only the fake and the test side of the service. A line from the test to the real service has a cross.", panel: scene("agenttestFake", 3) },
      ],
    },
    {
      id: "askfake", kind: "choice",
      ask: "Your fake for payments loses each tenth answer. Now a test fails: the agent got no answer, and paid a second time. A teammate says that the fake should always answer. What do you do?",
      options: ["Agree, as the test is about the agent and not the network", "Keep the fake, and let the tool look in its list of payments", "Keep the fake, and add “never pay twice” to the system prompt"], ok: 1,
      miss: {
        0: "The real service loses answers too. Then the test passes, and a customer pays twice.",
        2: "Without an answer, the model can’t know if the money moved. A rule does not give it this fact.",
      },
      hint: "The model does not know if the money moved. Who can?",
      then: ["The fake has found a real fault. Your code writes each payment down before it sends it. So the second call finds the first one, and pays nothing."],
    },
    /* ---------- the customer ---------- */
    {
      id: "chat", kind: "show", title: "Who plays the customer?",
      keep: "A second model can play the customer. It is kinder than people, so use it to compare two versions.",
      beats: [
        { say: "Each of our tasks has one message. But in many chats, the agent asks back: “Which of the two chairs?” Who answers in a test?\nThe simple way is **a script** with fixed messages. It fails when the agent asks something else.", pic: "A chat. The agent: say “Which of the two chairs?” The script has its next line ready: “Yes, please.” It does not fit, and has a cross.", panel: scene("agenttestChat", 0) },
        { say: "So let a second model play the customer. It gets a card: who you are, what you want, and what you only say when somebody asks.\nThis is a **[[simulated-user|simulated user]]**. It can answer any question of the agent.", pic: "The card: you are Ben, you want your money for one chair, say the order number only when somebody asks. The second model reads the card, and answers the agent: say “The one with the broken arm.”", panel: scene("agenttestChat", 1) },
        { say: `But it is **kinder than people**. In a study of 2026, ${STUDY.people} people did ${STUDY.tasks} tasks with an agent, and ${STUDY.withPeople}% of the chats went right. With models as customers, it was up to ${STUDY.withModels}%.\nMany of these models told everything at the start.`, pic: `Two bars from 0 to 100%. ${STUDY.people} people as customers: ${STUDY.withPeople}%. The model with the highest score as customer: ${STUDY.withModels}%. The same ${STUDY.tasks} tasks, and the same agent.`, panel: scene("agenttestChat", 2) },
        { say: "So use the same simulated user for two versions of your agent, and **compare the two**. Read some of the chats, also what the customer writes.\nHow real chats go, only the app itself can tell you, as in the lesson on monitoring.", pic: "Version 1 and version 2 of the agent, each with the same simulated user. The two scores are compared with each other, with a tick. An arrow from a score to “our real customers” has a cross.", panel: scene("agenttestChat", 3) },
      ],
    },
    BUILD,
  ],
  links: [
    { title: "Demystifying evals for AI agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", type: "Article", level: "Easy", length: "25 min", why: "The same ideas for agents that write code, search and chat, with the words that many teams use.", part: "“The structure of an evaluation”, and the part on non-determinism", ask: "What is the difference between a transcript and an outcome?" },
    { title: "tau-bench", from: "Yao and others", url: "https://arxiv.org/abs/2406.12045", type: "Paper", level: "Medium", length: "20 min", why: "A test for agents in a shop and at an airline, with a simulated user and a look into the database.", part: "Part 3, up to “Pass^k metric”", ask: "How do you count three in a row when you have five runs?" },
    { title: "How we broke top AI agent benchmarks", from: "UC Berkeley", url: "https://rdi.berkeley.edu/blog/trustworthy-benchmarks-cont/", type: "Article", level: "Medium", length: "20 min", why: "For agents that write code: they can find the answer, or change the test itself.", part: "The checklist at the end", ask: "Why does the grader run outside of the place where the agent works?" },
  ],
  sources: [
    { title: "Demystifying evals for AI agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", year: 2026, backs: "Outcome, a clean environment for each run, and grading the result before the path." },
    { title: "τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains", from: "Yao and others", url: "https://arxiv.org/abs/2406.12045", year: 2024, backs: "pass^k: for each task, all runs right, and then the mean." },
    { title: "One Success Isn’t Reliability: Thinkingbox", from: "Li and others", url: "https://arxiv.org/abs/2608.19741", year: 2026, backs: "A look at the state does not see false words, and the order of two agents can change with 20 runs." },
    { title: "Mind the Sim2Real Gap in User Simulation for Agentic Tasks", from: "Zhou and others", url: "https://arxiv.org/abs/2603.11245", year: 2026, backs: "Most models as customers are kinder than people: 63.6% against up to 77.8%." },
    { title: "Glossary: temperature", from: "Anthropic", url: "https://platform.claude.com/docs/en/about-claude/glossary", year: 2026, backs: "Also at temperature 0, two runs can differ." },
  ],
};
