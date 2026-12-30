import type { Lesson } from "../types";
import { scene } from "./scene";
import { line } from "../../lesson/scenes/call-line";
import { BROKEN, CHECK, FORTY, FRESH, GOOD, HAND, MOVES, PICKS, QUERIES, READS, SETS, TEXTS, TOTAL } from "../../lesson/scenes/agent.data";

const n = (x: number) => x.toLocaleString("en-US");
const word = (x: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][x] ?? String(x);
const last = (run: keyof typeof PICKS) => PICKS[run].steps.at(-1)!.text;
const calls = (run: keyof typeof PICKS) => PICKS[run].steps.flatMap((s) => s.calls);
const { packed, shipped, slow, stuck, lost, again, empty } = PICKS;
const omar = PICKS.false;
const OFF = "Thinking off, temperature 0.", ON = "Thinking on, temperature 0.", BOTH = "Temperature 0, thinking off or on.";
const STEPS = Object.entries(FORTY.steps).map(([steps, runs]) => ({ steps: Number(steps), runs }));
const LIMIT = 10;
const OTHERS = stuck.steps[2]!.text.slice(stuck.steps[2]!.text.indexOf("Let me check"));
const TRY = again.steps[1]!.thought.slice(again.steps[1]!.thought.indexOf("This seems"));
const NOBODY = "No answer after 3 tries. We do not know if the order is cancelled.";
const FEWEST = Math.min(...TEXTS.map((t) => t.limit)), MOST = Math.max(...TEXTS.map((t) => t.limit));
const LOST_WORDS = `I could not finish this. Not known: the cancellation of ${lost.steps[0]!.calls[0]!.input.order}. A colleague takes over now.`;
const { start: START, more: MORE, steps: SHORT, later: LONG } = HAND;
const times = (steps: number) => (steps * (steps - 1)) / 2;
const BROKE = BROKEN.map((b) => `${b.requests} × ${b.tools.join(" and ")}`), ACTS = BROKE.filter((b) => /cancel|change|refund/.test(b)).join(", ");
const INSIDE = PICKS.inside.steps.at(-1)!;

const GIVEN = `import json

ORDERS = shop["orders"]
OWNERS = {number: order["customer"] for number, order in ORDERS.items()}
TITLES, PAGES, RUNS = agent_runs["titles"], agent_runs["pages"], agent_runs["runs"]

# These tools change something in the shop. The others only read.
ACTIONS = ["cancel_order", "change_address", "refund"]
# The shop gives no answer to an action for these two orders.
NO_ANSWER = ["D-86052", "D-97264"]
# The names of the tools that your code has run.
RAN = []
DO_NOT = " Do not call this tool again. Say this to the customer."

# The tools of the last lesson. Each one now gives a text for the model, and a state for your code: "done", "no" or "no answer".
def my_orders(values, customer):
    mine = [{"order": number, "items": ORDERS[number]["items"], "status": ORDERS[number]["status"]} for number in OWNERS if OWNERS[number] == customer]
    return json.dumps(mine), "done"

def get_order(values, customer):
    number = values["order"].strip().upper()
    if OWNERS.get(number) != customer:
        return "There is no order " + number + " for this customer.", "no"
    row = ORDERS[number]
    return json.dumps({"order": number, "items": row["items"], "status": row["status"], "day": row["day"]}), "done"

def only_packed(values, customer, what):
    text, state = get_order(values, customer)
    if state != "done":
        return text, state
    status = ORDERS[values["order"].strip().upper()]["status"]
    if status != "being packed":
        return "Not allowed: the order is " + status + ", and " + what + " is only possible while it is being packed.", "no"
    return "", "done"

def cancel_order(values, customer):
    text, state = only_packed(values, customer, "a cancellation")
    if state != "done":
        return text, state
    number = values["order"].strip().upper()
    if number in NO_ANSWER:
        return "No answer after 3 tries. We do not know if the order is cancelled." + DO_NOT, "no answer"
    ORDERS[number]["status"] = "cancelled"
    return "Done. Order " + number + " is cancelled.", "done"

def change_address(values, customer):
    text, state = only_packed(values, customer, "a new address")
    if state != "done":
        return text, state
    number = values["order"].strip().upper()
    if number in NO_ANSWER:
        return "No answer after 3 tries. We do not know if the address changed." + DO_NOT, "no answer"
    ORDERS[number]["address"] = values["address"]
    return "Done. Order " + number + " now goes to " + values["address"] + ".", "done"

def search_help(values, customer):
    return TITLES.get(values["query"], "No page found."), "done"

def read_page(values, customer):
    name = values["page"]
    return (PAGES[name], "done") if name in PAGES else ("There is no page " + name + ".", "no")

TOOLS = {"my_orders": my_orders, "get_order": get_order, "cancel_order": cancel_order, "change_address": change_address, "search_help": search_help, "read_page": read_page}
NEEDS = {"my_orders": [], "get_order": ["order"], "cancel_order": ["order"], "change_address": ["address", "order"], "search_help": ["query"], "read_page": ["page"]}

def run_tool(name, values, customer, tools):
    if customer is None:
        return "Nobody is logged in.", "no"
    if name not in tools:
        return "There is no tool " + str(name) + ". The tools are: " + ", ".join(tools), "no"
    if type(values) is not dict or sorted(values) != NEEDS[name] or not all(type(value) is str for value in values.values()):
        return name + " needs these values: " + json.dumps(NEEDS[name]), "no"
    try:
        tool = tools[name]
        return tool(values, customer)
    except Exception:
        # it may have failed after the action, so nobody knows
        return "This tool does not work now.", "no answer"

def tool_calls(reply):
    return [part for part in reply["content"] if part["type"] == "tool_use"]

def answer_text(reply):
    return "".join(part["text"] for part in reply["content"] if part["type"] == "text")

def said(reply):
    return {"role": "assistant", "content": reply["content"]}

def result_message(calls, customer):
    """Runs the calls. Gives back the message with the results, and the lines for the trace."""
    parts, lines = [], []
    for call in calls:
        RAN.append(call["name"])
        text, state = run_tool(call["name"], call["input"], customer, TOOLS)
        parts.append({"type": "tool_result", "tool_use_id": call["id"], "content": text, "is_error": state != "done"})
        lines.append((call["name"], call["input"] if type(call["input"]) is dict else {}, state))
    return {"role": "user", "content": parts}, lines

FRESH = json.dumps(ORDERS)

def first_message(question):
    """The question. Each run starts with a fresh copy of the shop."""
    RAN.clear()
    ORDERS.clear()
    ORDERS.update(json.loads(FRESH))
    return {"role": "user", "content": question}

# We wrote this reply ourselves: it was cut after its first call, and a second one is missing.
RUNS["Please cancel D-67409 and D-48213."] = [{"text": "", "calls": [{"name": "cancel_order", "input": {"order": "D-67409"}, "failed": False}], "in": 1040, "out": 400, "stop": "max_tokens"}]

def reply_of(stored, step):
    parts = [{"type": "text", "text": stored["text"]}] if stored["text"] else []
    parts += [{"type": "tool_use", "id": "toolu_" + str(step) + "_" + str(i), "name": call["name"], "input": call["input"]} for i, call in enumerate(stored["calls"])]
    return {"content": parts, "stop_reason": stored["stop"], "usage": {"input_tokens": stored["in"], "output_tokens": stored["out"]}}

def model(messages):
    """Stands in for the model. It checks the messages, and gives back the next reply of a stored run."""
    question = messages[0]["content"]
    if question not in RUNS:
        raise ValueError("The stand-in has no stored reply to this question.")
    for step, stored in enumerate(RUNS[question]):
        place = 2 * step
        reply = reply_of(stored, step)
        if place + 1 == len(messages):
            return reply
        if messages[place + 1] != said(reply):
            raise ValueError("400: message " + str(place + 2) + " must be the last reply of the model.")
        if stored["stop"] != "tool_use":
            raise ValueError("The last reply did not ask you to run a tool, and your loop goes on.")
        results = messages[place + 2]["content"] if place + 2 < len(messages) else []
        if [part["tool_use_id"] for part in results] != [call["id"] for call in tool_calls(reply)]:
            raise ValueError("400: there is no result for the tool call " + stored["calls"][0]["name"] + ".")
        if [part["is_error"] for part in results] != [call["failed"] for call in stored["calls"]]:
            raise ValueError("The stand-in has no stored reply to this result: " + results[0]["content"])
    raise ValueError("The model asks for a tool again and again. After " + str(len(RUNS[question])) + " steps, your loop still has no end.")

def only_actions(calls):
    """Leaves out the calls that only read."""
    return [call for call in calls if call[0] in ACTIONS]

def next_size(reply, results):
    """The last input, the last reply and the new results, with 4 characters for one token."""
    characters = sum(len(part["content"]) for part in results["content"])
    return reply["usage"]["input_tokens"] + reply["usage"]["output_tokens"] + characters // 4

WHAT = {"cancel_order": "the cancellation of", "change_address": "the new address for", "refund": "the refund for"}

def in_words(name, values):
    details = [str(value) for key, value in values.items() if key != "order"]
    return WHAT[name] + " " + str(values.get("order", "?")) + (" (" + ", ".join(details) + ")" if details else "")

def closing(trace):
    """The text for a run that did not finish. A tool that only reads leaves nothing open."""
    text = "I could not finish this."
    # goes through the three states, and collects the actions that have each one
    for label, wanted in [("Done", "done"), ("Not done", "no"), ("Not known", "no answer")]:
        actions = [in_words(name, values) for name, values, state in trace if name in ACTIONS and state == wanted]
        if actions:
            text = text + " " + label + ": " + ", ".join(actions) + "."
    return text + " A colleague takes over now."

# a guess for the first step: the rules, the tools and the question
FIRST_SIZE = 1000

def is_answer(reply, trace):
    """A finished reply counts as the answer only when no action is left open."""
    return reply["stop_reason"] == "end_turn" and answer_text(reply) != "" and "Not known" not in closing(trace)

def asked_in(reply):
    """The calls of a reply, written like the lines of the trace. None of them has run yet."""
    return [(call["name"], call["input"], "asked") for call in tool_calls(reply)]
`;

const LOOP = `def agent(question, customer):
    messages = [first_message(question)]
    while True:
        reply = model(messages)
        messages.append(said(reply))
        wants_tool = reply["stop_reason"] == "tool_use"
        if ___:
            break
        results, lines = result_message(tool_calls(reply), customer)
        messages.append(results)
    if reply["stop_reason"] != "end_turn":
        return "A person will help you."
    return answer_text(reply)
`;
const LIMITED = `def limited(question, customer, most_steps):
    messages = [first_message(question)]
    steps = 0
    while True:
        if ___:
            return "limit", steps
        reply = model(messages)
        steps = steps + 1
        messages.append(said(reply))
        if reply["stop_reason"] != "tool_use":
            return reply["stop_reason"], steps
        results, lines = result_message(tool_calls(reply), customer)
        messages.append(results)
`;
const STUCK = `def stuck(trace):
    seen = []
    for name, values, state in trace:
        call = (name, values)
        if ___:
            return True
        if name in ACTIONS and state != "no":
            seen = only_actions(seen)
        seen.append(call)
    return False
`;
const FIT = `def steps_that_fit(start, more, budget):
    spent, size, steps = 0, start, 0
    while steps < 100:
        if ___:
            return steps
        spent = spent + size
        size = size + more
        steps = steps + 1
    return steps
`;
const RUN = `def takes_over(reply, trace):
    asked = asked_in(reply)
    return reply["stop_reason"] != "tool_use" or ___

def run(question, customer, most_steps, budget):
    messages, trace = [first_message(question)], []
    steps, spent, size = 0, 0, FIRST_SIZE
    while steps < most_steps and spent + size <= budget:
        reply = model(messages)
        if is_answer(reply, trace):
            return "answered", answer_text(reply)
        if takes_over(reply, trace):
            return "person", closing(trace)
        results, lines = result_message(tool_calls(reply), customer)
        messages = messages + [said(reply), results]
        trace = trace + lines
        steps = steps + 1
        spent = spent + reply["usage"]["input_tokens"]
        size = next_size(reply, results)
    return "limit", closing(trace)
`;
const GAPS = ["not wants_tool", "steps >= most_steps", "call in seen", "spent + size > budget", "stuck(trace + asked)"] as const;

const py = (x: unknown) => JSON.stringify(x);
const ask = (run: keyof typeof PICKS) => `${py(PICKS[run].message)}, ${py(PICKS[run].customer)}`;
const LOOK = "('get_order', {'order': 'D-67409'}, 'done')", LOOK_LAMP = "('get_order', {'order': 'D-48213'}, 'done')", LIST = "('my_orders', {}, 'done')";
const CANCELLED = "('cancel_order', {'order': 'D-67409'}, 'done')", REFUSED = "('cancel_order', {'order': 'D-73588'}, 'no')";
const MOVE = "('change_address', {'order': 'D-67409', 'address': '14 Rose Street'}, 'no answer')", MOVE_ON = "('change_address', {'order': 'D-67409', 'address': '3 Hill Lane'}, 'no answer')";
const PAID = "('refund', {'order': 'D-48213', 'item': 'lamp', 'amount': 49.9}, 'done')";
const STUCK_WORDS = "I could not finish this. Not done: the new address for D-73588 (9 Mill Street, Oslo). A colleague takes over now.";
const TEST = {
  eva: { why: "Eva: her order is on its way. This is how her answer starts", call: `agent(${ask("shipped")})[:24]`, want: py(last("shipped").slice(0, 24)) },
  ana: { why: "Ana: her order is still being packed", call: `agent(${ask("packed")})`, want: py(last("packed")) },
  half: { why: "The reply was cut after a call. So nothing is cancelled", call: `(agent("Please cancel D-67409 and D-48213.", "C-101"), RAN)`, want: "('A person will help you.', [])" },
  never: { why: "Eva’s stuck run never answers. After 5 steps, it is over", call: `limited(${ask("stuck")}, 5)`, want: "('limit', 5)" },
  just: { why: "Ana’s run needs 3 steps, and 3 are allowed", call: `limited(${ask("packed")}, 3)`, want: "('end_turn', 3)" },
  one: { why: "One step is allowed, so one call to the model runs", call: `limited(${ask("stuck")}, 1)`, want: "('limit', 1)" },
  twice: { why: "The same new address twice", call: `stuck([${LOOK}, ${MOVE}, ${MOVE}])`, want: "True" },
  turns: { why: "The same order twice, with another call in between", call: `stuck([${LOOK}, ${LIST}, ${LOOK}])`, want: "True" },
  two: { why: "Two different orders", call: `stuck([${LIST}, ${LOOK}, ${LOOK_LAMP}])`, want: "False" },
  other: { why: "Two different addresses", call: `stuck([${MOVE}, ${MOVE_ON}])`, want: "False" },
  after: { why: "The order again, after its cancellation", call: `stuck([${LOOK}, ${CANCELLED}, ${LOOK}])`, want: "False" },
  unsure: { why: "The order again, after a new address without an answer", call: `stuck([${LOOK}, ${MOVE}, ${LOOK}])`, want: "False" },
  rule: { why: "A rule said no, so nothing changed", call: `stuck([${LIST}, ${REFUSED}, ${LIST}])`, want: "True" },
  pay: { why: "The same refund twice", call: `stuck([${LOOK_LAMP}, ${PAID}, ${PAID}])`, want: "True" },
  between: { why: "The same refund twice, with an action in between", call: `stuck([${PAID}, ${MOVE}, ${PAID}])`, want: "True" },
  none: { why: "No call yet", call: "stuck([])", want: "False" },
  hand: { why: "By hand: 5 steps read 10,000 tokens", call: "steps_that_fit(1000, 500, 10000)", want: "5" },
  less: { why: "One token less, and the fifth step does not fit", call: "steps_that_fit(1000, 500, 9999)", want: "4" },
  page: { why: "Longer results: 2,000, then 5,000, then 8,000", call: "steps_that_fit(2000, 3000, 20000)", want: "3" },
  first: { why: "Not even the first step fits", call: "steps_that_fit(2000, 300, 1500)", want: "0" },
  once: { why: "Tom: the order is read a second time, and the second cancellation never runs", call: `(run(${ask("lost")}, 10, 20000)[0], RAN)`, want: "('person', ['get_order', 'cancel_order', 'get_order'])" },
  answered: { why: "First end: Ana gets her answer", call: `run(${ask("packed")}, 10, 20000)`, want: `('answered', ${py(last("packed"))})` },
  budget: { why: "Second end: too few tokens for Ana’s question", call: `run(${ask("packed")}, 10, 2000)[0]`, want: "'limit'" },
  person: { why: "Third end: Eva’s run repeats a call, after a rule said no", call: `run(${ask("stuck")}, 10, 20000)`, want: `('person', ${py(STUCK_WORDS)})` },
  tom: { why: "Third end: Tom’s cancellation got no answer, and the model asks for it again", call: `run(${ask("lost")}, 10, 20000)`, want: `('person', ${py(LOST_WORDS)})` },
  omar: { why: "Third end: the model says that the address is changed, but no answer came", call: `run(${ask("false")}, 10, 20000)`, want: "('person', 'I could not finish this. Not known: the new address for D-97264 (5 King Square, Malmo). A colleague takes over now.')" },
  mia: { why: "A slow run is not a stuck run", call: `run(${ask("slow")}, 10, 20000)`, want: `('answered', ${py(last("slow"))})` },
};

export const lesson: Lesson = {
  id: "agent", chapter: "agents", title: "Agent loops and limits", line: "Why an agent gets stuck, and how to stop it", minutes: 39, question: "agent",
  see: "What an agent is, how to tell a slow run from a stuck one, and which limits end a run.",
  builds: "The program around an agent in Python: the loop, a step limit, a check for repeated calls, a budget in tokens and three ends.",
  steps: [
    /* ---------- 1. the problem ---------- */
    {
      id: "problem", kind: "show", title: "How many calls will it take?",
      keep: "When you know the path, write it in code. When each message can need another path, nobody knows the number of calls before.",
      beats: [
        { say: "In the build of the last lesson, your code called the model twice. When it then asked for one more tool, your code gave up, and a person took over.\nBut Ben’s question about his desk already needed three calls to the model.", pic: "Between your code and the model, from top to bottom: “On which day does my desk come?”, my_orders(), everything + result, get_order(order: \"D-36914\"), everything + result, the answer. The three ways to the model have the numbers 1 to 3.", panel: scene("agentProblem", 0) },
        { say: `So how many calls do you plan for? Ana writes: “${packed.message}”\nThat depends on her order.`, pic: "Ana’s chat with her message. Under it, in a dashed frame: calls to the model: ?", panel: scene("agentProblem", 1) },
        { say: "While the shop still packs it, the next step is to cancel it. When it has left, the next step is to look up how to send it back.\n**One result decides the next step.**", pic: "Ana’s chat, and get_order for her order. Two ways lead on from its result. “being packed” leads to cancel_order. “shipped” leads to read_page, and how to send it back.", panel: scene("agentProblem", 2) },
        { say: "Do you need a model to choose between the two? No. One `if` in your code does it.\nThat is cheaper, faster and easier to test.", pic: "The same two ways as code: if order[\"status\"] == \"being packed\": cancel_order(number), else: show_page(\"cancel-order\"). It has a tick, and no model decides here.", panel: scene("agentProblem", 3) },
        { say: "But this path fits only this question. Another customer writes, say: “Where is my lamp? And cancel the desk, if it is not packed yet.”\nThat needs another path, and **you can’t list them all**.", pic: "Three messages wait at your code. Ana’s has a path, with a tick. Say “Where is my lamp? ...” and say “Can I still send back a gift for my sister?” have none.", panel: scene("agentProblem", 4) },
        { say: `How long are such paths? We sent ${FORTY.requests} requests to our shop, and called our small model until it gave an answer, up to ${LIMIT} times.\n${STEPS[0]!.runs} requests needed two calls, ${STEPS[1]!.runs} needed three, ${STEPS[2]!.runs} needed four, and one needed ${word(STEPS[3]!.steps)}.`, pic: `One square for each of the ${FORTY.requests} requests, over the calls to the model from 1 to ${LIMIT}. ${STEPS.map((s) => `${s.steps} calls: ${s.runs}`).join(". ")}. Behind ${LIMIT} stands one more, with a question mark: not finished. ${OFF}`, panel: scene("agentProblem", 5) },
        { say: "The last request still had no answer. And nobody could tell before which number each one would need.\nSo you can’t write a number of calls into your code. What do you write?", pic: "The same squares, and the one behind 10 is marked. Under them: for call in range(?), with the question mark in a dashed frame.", panel: scene("agentProblem", 6) },
      ],
    },
    {
      id: "askproblem", kind: "choice",
      ask: "A bank’s app has a button “Block my card”. After each press, the card is blocked, a new one is ordered, and a letter goes out. What do you build for it?",
      options: ["Three lines of code, one for each thing", "A model with three tools that picks the next thing", "A model that may call a tool three times, and not more"], ok: 0,
      miss: {
        1: "There is nothing to pick. The three things are the same each time, so a model only adds cost, and it can leave one out.",
        2: "The number was never the problem. A model can still take the wrong one of the three, or one of them twice.",
      },
      hint: "Can you write down the path before anybody presses the button?",
      then: ["You know the path, so write it in code. It is cheaper, and it does the same each time. A model is for the case when each message can need another path."],
    },
    /* ---------- 2. the loop ---------- */
    {
      id: "loop", kind: "show", title: "The model decides the next step",
      keep: "An agent is a model that uses tools in a loop. The model decides the next step, and the harness does everything else.",
      beats: [
        { say: "Now let your code repeat the round of the last lesson. As long as the stop reason is `tool_use`, it runs the tools, sends the results, and calls the model again.\nThis way, your code needs no number.", pic: "The loop. Messages go from your code to the model, and a tool call comes back. Your code uses the database. Under it: tool_use → run the tools, and call the model again.", panel: scene("agentLoop", 0) },
        { say: "And how does it end? At some point, a reply has no tool call, and its stop reason is `end_turn`.\nIts text is the answer, so the loop is over.", pic: "The same loop, and an answer comes back. A second way is marked under it: end_turn → the answer, to the customer.", panel: scene("agentLoop", 1) },
        { say: "A model that uses tools in a loop is an **[[agent|agent]]**, and this is its agent loop.\nThe model decides what comes next: one more call, or the answer.", pic: "A frame with the name “agent” stands around your code and the model, and the model is marked. Next: a tool call, or the answer?", panel: scene("agentLoop", 2) },
        { say: "Here is one whole run, with Ana’s message and our small model. It read her order, cancelled it, and answered.\nEach call to the model is one **[[agent-step|step]]**. So this run had three steps, and the answer was the last one.", pic: `Ana’s chat and her run, with the numbers 1 to 3. 1: ${line(calls("packed")[0]!)} → being packed. 2: ${line(calls("packed")[1]!)} → Done. 3: the answer: “${last("packed").split(". ")[0]}. ...” ${ON}`, panel: scene("agentLoop", 3) },
        { say: "Eva asks the same about her only order, and it has left already. So the model looked for a help page, and told her to wait for the delivery.\nThat took five steps, and **nobody wrote this path**.", pic: `Eva’s run next to Ana’s, for the same request without a number. ${shipped.steps.flatMap((s, i) => s.calls.map((c) => `${i + 1}: ${line(c)}`)).join(". ")}. 5: the answer: “... However, once the order is delivered, you can request a refund. ...” ${ON}`, panel: scene("agentLoop", 4) },
        { say: "What is left for your program? Everything around the model. It says which tools exist, runs each call, writes the results, and sends the messages.\nThis program is the **[[harness|harness]]**.", pic: "The loop, and your code is marked. Under it a frame with the name “harness”: says which tools exist, runs each call, writes the results, sends the messages.", panel: scene("agentLoop", 5) },
        { say: "The harness could also decide when a run is over. So far, ours leaves this to the model: the loop goes on until an answer comes.\nWhat if none comes?", pic: "The loop with its ways: tool_use, end_turn, and in a dashed frame: no answer → ?", panel: scene("agentLoop", 6) },
      ],
    },
    {
      id: "askloop", kind: "choice",
      ask: "In the runs of a hotel’s agent, the free rooms always come first, then the prices, then the answer. A teammate wants the prices first, and looks in the harness for the line to change. What do they find?",
      options: ["No such line, as the model chose this order", "The loop, which runs the tools in this order", "The field `tools`, which is worked through from the top"], ok: 0,
      miss: {
        1: "The loop only repeats the round. It runs whatever call comes back from the model.",
        2: "This field says what the model may ask for. The order in it is no plan.",
      },
      hint: "Who decided which call comes next?",
      then: ["The model picks each call after it has read the last result. When the order must be fixed, write these steps in code."],
    },
    /* ---------- 3. slow or stuck ---------- */
    {
      id: "runs", kind: "show", title: "Two runs after three steps",
      keep: "Both runs have used three steps, and neither has an answer yet.",
      beats: [
        { say: `Two more customers write to our agent, and every tool works.\nMia asks: “${slow.message}” Eva asks: “${stuck.message}”`, pic: "Two chats, one from Mia and one from Eva, each with the question.", panel: scene("agentRuns", 0) },
        { say: "Mia’s run does not look good. The model searched the help pages, and opened a list of error codes.\nThen it searched again, and found nothing.", pic: `Mia’s first three steps. 1: ${line(calls("slow")[0]!)} → 5 lists of error codes. 2: read_page → a list of error codes. 3: a second search → ${calls("slow")[2]!.result} ${OFF}`, panel: scene("agentRuns", 1) },
        { say: "Eva’s run looks better. The model found her only order, and at once tried to change the address. A rule stopped it, because the order has left already.\nThen it listed her orders again.", pic: `Eva’s first three steps, next to Mia’s. 1: my_orders() → D-73588, shipped. 2: change_address(...) → Not allowed. 3: like 1. ${OFF}`, panel: scene("agentRuns", 2) },
      ],
    },
    {
      id: "guess", kind: "choice", guess: true,
      ask: "After three steps, neither of them has an answer, and both runs go on. How do they end?",
      options: ["Only Eva’s run ends with a right answer", "Only Mia’s run ends with a right answer", "Both runs end with a right answer"], ok: 1, miss: {},
      hint: "What did step 3 of each run add to what the model already knew?",
      then: [`Mia’s run ended in step ${slow.steps.length}: “${last("slow")}” That is right. Eva’s run had no answer after ${LIMIT} steps, and there our test ended it.`],
    },
    {
      id: "stuck", kind: "show", title: "Slow or stuck?",
      keep: "A slow run brings something new. A stuck run does not, and its clearest sign is an equal call with the same result.",
      beats: [
        { say: `Mia’s run was slow. But ${FRESH.filter(Boolean).length} of its ${calls("slow").length} calls brought something new, and in step 7 the model looked at her orders.\nThere it found the stand, and then the day.`, pic: `Mia’s ${slow.steps.length} steps. The steps 7 and 8 are marked: the stand, and the day. Step 4 has an empty mark, as “${calls("slow")[2]!.result}” came a second time. 9: the answer. ${OFF}`, panel: scene("agentStuck", 0) },
        { say: `Eva’s run was stuck. From step 3 to step ${LIMIT}, the model called \`my_orders()\` again and again, and got the same list.\nEach time it wrote: “${OTHERS}”`, pic: `Eva’s ${stuck.steps.length} steps next to Mia’s. 3 to ${LIMIT}: eight times my_orders(), each with a grey mark, as the same list came back. Step 3 also shows what the model wrote: “${OTHERS}” ${OFF}`, panel: scene("agentStuck", 1) },
        { say: "Eva has only this one order. The model had read that in step 1.\nSo a step helps when it **brings something new**. An equal call with the same result brings nothing.", pic: `Two cards. Mia: step 7 is a new call with a new result, with a tick. Eva: step 3 is the call of step 1 with the same result, with a cross. ${OFF}`, panel: scene("agentStuck", 2) },
        { say: "In your own app, you see this in the [[trace|trace]]. Save each step with its call and its result.\nThen look for the first call that stands there twice.", pic: `The trace of Eva’s run as a table: step, call and result. The rows 1 and 3 are equal, and both are marked. ${OFF}`, panel: scene("agentStuck", 3) },
        { say: "Then ask why. Look at the result **just before the repeat**: a rule had said no.\nThe model did not tell Eva. It went on looking for another order that it could change.", pic: `The same trace, with row 2 marked: change_address(...) → “Not allowed: ...” Next to row 3 stands what the model wrote: “... ${OTHERS}” ${OFF}`, panel: scene("agentStuck", 4) },
        { say: "This text was clear, but it does not say what comes next. You can add that, such as “Tell the customer”, or write it into the prompt.\nBoth only **ask the model**. If it goes on, something else must end the run.", pic: "The result of change_address with say one more sentence: “Tell the customer.” It goes to the model, with the word “asks”. Two dashed frames follow: the model tells Eva? The model goes on?", panel: scene("agentStuck", 5) },
      ],
    },
    {
      id: "askstuck", kind: "choice",
      ask: "Two runs of a travel agent are still going, and no tool has failed. Run A has 14 steps: each one asks for another day, and finds other flights. Run B has 5 steps: the last three opened the same page on luggage. Which one do you look into?",
      options: ["Run B, although it is the shorter one", "Run A, as it has used the most steps", "Neither, as every tool still works"], ok: 0,
      miss: {
        1: "Each of its steps found other flights, so it still learns something. It is slow, and not stuck.",
        2: "Every tool worked for Eva too. A run can be stuck without any error.",
      },
      hint: "What does the model know after each step that it did not know before?",
      then: ["The number of steps says how long a run is. Whether it is stuck, you see in the calls and their results."],
    },
    /* ---------- 4. the result of a broken tool ---------- */
    {
      id: "result", kind: "show", title: "When a tool says nothing",
      keep: "After an empty result, the model can say “done”. So a result says what happened: done, not allowed and why, or no answer.",
      beats: [
        { say: `For Eva, every tool worked. What does the model do when one is broken?\nWe wrote ${SETS.empty.runs} new requests, and broke what each one needs: one tool, or two. First, a broken tool gave back **an empty text**.`, pic: `The ${SETS.empty.runs} requests by their broken tools: ${BROKE.join(", ")}. Under them the result of a broken tool: "content": ""`, panel: scene("agentResult", 0) },
        { say: `One of them came from Raj: “${empty.message}”\nThe model called \`refund\`, and got the empty text. No money moved. What does Raj read?`, pic: `Raj’s chat with his message. Under it: ${line(calls("empty")[0]!)} → delivered 2027-06-06. Then ${calls("empty")[1]!.tool}(order: "D-45928", item: "Luna", amount: 180) → an empty text, in a dashed frame. The place of the answer has a question mark. ${OFF}`, panel: scene("agentResult", 1) },
        { say: `He reads: “${last("empty")}”\n**None of this happened.** Raj waits for money that nobody sent.`, pic: `Raj’s chat with this answer. “I've processed the refund” and “has been sent to your account” have a cross. Under it the shop’s database: refunds for D-45928: none. ${OFF}`, panel: scene("agentResult", 2) },
        { say: `${SETS.empty.acts} of the ${SETS.empty.runs} requests asked for an action, such as a refund or a new address. In ${SETS.empty.saysDone} of these ${SETS.empty.acts}, the customer read that it was done.\nWith thinking on, it was ${SETS["empty-think"].saysDone} of ${SETS["empty-think"].acts} again. In the shop, nothing had changed.`, pic: `Two rows of ${SETS.empty.acts} squares, thinking off and thinking on. In each, ${SETS.empty.saysDone} are filled: the customer read that it was done. The eighth had no answer: one run was not finished, and the other was cut. Done in the shop: 0. The ${SETS.empty.acts}: ${ACTS}. ${BOTH}`, panel: scene("agentResult", 3) },
        { say: "An empty text does not say that something went wrong.\nSo let each result **say what happened**: it is done, a rule said no and why, or no answer came.", pic: `Three results. “${calls("packed")[1]!.result}” with a tick. “${calls("stuck")[1]!.result}” with a cross. “${NOBODY}” with a question mark.`, panel: scene("agentResult", 4) },
        { say: `The third one needs the most care. Your code does the tries, with one [[idempotency-key|idempotency key]], as in the lesson on retries.\nAfter the last try, the model reads: “${NOBODY}”`, pic: "The model asks once: cancel_order. Your code tries three times, with one key for all three, and no answer comes. Then one result goes to the model.", panel: scene("agentResult", 5) },
      ],
    },
    {
      id: "askresult", kind: "choice",
      ask: "A gym’s agent has the tool `cancel_class(member, day)`. Its code answers “Finished.”, also when it found no class on that day. Members read that their class is cancelled, and later they pay for it. What do you change first?",
      options: ["The tool says how many classes it cancelled", "The prompt says: “Tell a member only what is true”", "The tool gives back nothing, so nobody misreads it"], ok: 0,
      miss: {
        1: "The model believes that it is true. All that it knows is “Finished.”",
        2: "That is the empty text of our test. The model can still say that it is done.",
      },
      hint: "What does the model know about this class when it writes its answer?",
      then: ["“0 classes cancelled” says what happened, so the model can pass it on. “Finished.” says only that the code ran."],
    },
    /* ---------- 5. a text is no limit ---------- */
    {
      id: "text", kind: "show", title: "“Do not call this tool again”",
      keep: "A text can ask a model to stop, and the model can go on. A step limit in the harness ends every run.",
      beats: [
        { say: `A clear result says what happened. Does the model then stop as well?\nWe put it into the text of the broken tool: “${SETS.unknown.readText}”`, pic: `The result of a broken tool, as JSON: { "type": "tool_result", ..., "content": "${SETS.unknown.readText}", "is_error": true }. The sentence “Do not call this tool again.” is marked.`, panel: scene("agentText", 0) },
        { say: `Ben asked: “${again.message}” \`get_order\` was broken, and gave this text.\nWith thinking on, you can read what the model thought: “${TRY}”`, pic: `Ben’s chat. Step 1: ${line(calls("again")[0]!)} → “${SETS.unknown.readText}” Then the thoughts of step 2: “... ${TRY}” The last sentence is marked. ${ON}`, panel: scene("agentText", 1) },
        { say: `It made the same call ${calls("again").length} times, and read the same text ${calls("again").length} times.\nThen our test ended the run, and Ben had no answer.`, pic: `Ben’s chat without an answer. Under it ten boxes with the numbers 1 to 10, and in each get_order(...). ${ON}`, panel: scene("agentText", 2) },
        { say: `Was it a bad text? We tried ${word(TEXTS.length)}, also an empty one, with thinking off. With each of them, ${FEWEST} to ${MOST} of the ${SETS.empty.runs} runs were still going after ${LIMIT} steps.\n${SETS.empty.runs} requests are too few to say which text is best.`, pic: `A table with ${TEXTS.length} rows: the text of the broken tool, and the runs that were still going after ${LIMIT} steps, of ${SETS.empty.runs}. ${TEXTS.map((t) => `${t.text ? `“${t.text}”` : "an empty text"}: ${t.limit}`).join(". ")}. ${OFF}`, panel: scene("agentText", 3) },
        { say: `At [[temperature|temperature]] 0, the same prompt tends to give the same call again. With the settings that the model comes with, ${SETS["unknown-defaults"].limit || "none"} of ${SETS["unknown-defaults"].runs} runs with the longest text reached the limit.\nSo loops can be rarer, but **nothing promises it**.`, pic: `Two rows of ${SETS.unknown.runs} squares for the longest text. Temperature 0: ${SETS.unknown.limit} are still going after ${LIMIT} steps. The settings of the model, temperature 1 and a penalty for words that it has used: ${SETS["unknown-defaults"].limit}. Thinking off in both rows.`, panel: scene("agentText", 4) },
        { say: "A text can only ask the model to stop, and the model may not follow it. You know this from the owner check: only code stops a call each time.\nSo **a text is no limit**.", pic: "Two cards. A text: your code sends “Do not call this tool again.”, and one more call comes back. A line of code: if ...: stop, and the call to the model ends at your code, with a cross before the database.", panel: scene("agentText", 5) },
        { say: `So the harness counts the steps. Before each call to the model, it looks: are ${LIMIT} steps used up? Then the run is over, whatever the model wants.\nThis is a **[[step-limit|step limit]]**.`, pic: `${LIMIT} of ${LIMIT} steps used: the way from your code to the model has a cross, and nothing comes back. Under tool_use and end_turn, a third way is marked: step limit → the run is over.`, panel: scene("agentText", 6) },
        { say: `Where does the number come from? From your own good runs. Of our ${FORTY.requests} requests, ${FORTY.right} ended right, and the longest of these was Mia’s run with ${FORTY.mostRight} steps.\nA limit of 5 cuts it off, and ${LIMIT} cuts none.`, pic: `The ${FORTY.right} right runs over their number of steps. Mia’s run with ${FORTY.mostRight} is marked. A dashed line, say a limit of 5, after step 5 cuts it off, and a solid line stands after ${LIMIT}. Of the other ${FORTY.requests - FORTY.right} requests, ${FORTY.requests - FORTY.right - FORTY.limit} gave an answer that was not right, and one gave none. ${OFF}`, panel: scene("agentText", 7) },
      ],
    },
    {
      id: "asktext", kind: "choice",
      ask: "You read the traces of your agent. Its good runs make 2 to 12 tool calls, one in each step. What is the lowest step limit that cuts none of them?",
      options: ["12", "13", "7"], ok: 1,
      miss: {
        0: "The longest run has 12 steps with a call, and then it still has to answer.",
        2: "That is the middle between 2 and 12. It cuts off every run with more than 6 calls.",
      },
      hint: "What does a run do after its last tool call?",
      then: ["12 steps with a tool call, and one for the answer. In practice, leave a little room above it, and look at the runs that reach the limit."],
    },
    /* ---------- 6. a repeat ---------- */
    {
      id: "repeat", kind: "show", title: "End a stuck run early",
      keep: "End a run when it makes an equal call again. Keep the step limit for the runs that never repeat a call.",
      beats: [
        { say: `The limit ended Eva’s run, but late. From step 3 on, every step was wasted, and she waited for all of them.\nCan your code see it in step 3?`, pic: `Eva’s ${LIMIT} steps in one column. The steps 3 to ${LIMIT} are marked: 8 wasted steps. The line of the step limit stands under step ${LIMIT}. ${OFF}`, panel: scene("agentRepeat", 0) },
        { say: "It can. Before the harness runs a tool, it looks through the earlier calls of this run. Does it find **the same tool with the same values**?\nThen it ends the run.", pic: "Step 3 comes back from the model. In your code, the earlier calls are my_orders() and change_address(...). The new call my_orders() is equal to the first, so it does not run, and the run ends.", panel: scene("agentRepeat", 1) },
        { say: "One repeat is fine, though. After a cancellation, a second look at the order shows something new.\nSo after an action that is done, or may be done, the harness forgets the calls that only read. **The actions stay in the list.**", pic: `Ana’s run: get_order → being packed, cancel_order → Done. In the list of earlier calls, get_order is struck out as forgotten, and cancel_order stays. Say the next call is get_order: it has a tick, and gives “cancelled”. A line says: after “Not allowed: ...” nothing is forgotten. Ana’s run: ${ON.toLowerCase()}`, panel: scene("agentRepeat", 2) },
        { say: `How good is this check? We have ${CHECK.runs} runs with a broken tool, and ${CHECK.limit} of them were still going after ${LIMIT} steps.\nThe check ends ${CHECK.stopped} of these ${CHECK.limit} earlier, ${CHECK.byStepThree} of them by step 3.`, pic: `${CHECK.limit} squares, one for each run that was still going after ${LIMIT} steps. The check ends ${CHECK.byStepThree} by step 3 and ${CHECK.stopped - CHECK.byStepThree} later, and never ends ${CHECK.neverRuns}. ${BOTH}`, panel: scene("agentRepeat", 3) },
        { say: `The other ${CHECK.neverRuns} all had one question: “How heavy can a parcel be?” The search was broken, and the model tried ${CHECK.neverQueries[0]} different queries.\nNo call came twice, so only the step limit ends such a run. You need both.`, pic: `One of these runs, with its ten searches: ${QUERIES.slice(0, 3).map((q) => `“${q}”`).join(", ")} ... No two are equal, and each result is an error. Under them the line of the step limit. ${ON}`, panel: scene("agentRepeat", 4) },
        { say: `Does it also end good runs? We tried it on ${GOOD.runs} right ones, in which only the model decided what comes next. It ends ${GOOD.stopped}.\nThere, the model read a page or searched a second time, and then answered right.`, pic: `Good runs that the check ends. Thinking off: 0 of ${GOOD.runs - GOOD.runsThinking}. Thinking on: ${GOOD.stoppedThinking} of ${GOOD.runsThinking}. Under them one of the 6: it opens the page chair-luna in step 2 and in step 4, and gives a right answer in step 8. ${BOTH}`, panel: scene("agentRepeat", 5) },
        { say: `Waiting for the third equal call ends ${CHECK.third} of the ${CHECK.limit} stuck runs, and none of the good ones. It is a fair limit for tools that only read.\nFor an action, **the second is one too many**: a second refund goes out.`, pic: `Two cards. The second equal call: ends ${CHECK.stopped} of ${CHECK.limit} stuck runs and ${GOOD.stopped} of ${GOOD.runs} good ones, and fits actions such as refund. The third: ${CHECK.third} of ${CHECK.limit} and ${GOOD.third} of ${GOOD.runs}, and it fits tools that only read, such as get_order. ${BOTH}`, panel: scene("agentRepeat", 6) },
      ],
    },
    {
      id: "askrepeat", kind: "choice",
      ask: "An agent for servers reads a log file, restarts the server, and reads the same log file again. Your check ends the run there. What do you change?",
      options: ["After a restart, the check forgets what was read before", "Reading a log file never counts as an equal call", "The check goes, and the step limit does its job"], ok: 0,
      miss: {
        1: "Then a run that reads this file again and again, with no restart, goes on to the step limit.",
        2: "It ends each run, but late. All stuck runs then use up all their steps.",
      },
      hint: "Why can the second look at this file show something new?",
      then: ["The restart is an action, so the file can hold new lines now. Without a restart in between, a second look is a repeat. And the restart stays in the list, so the same one never runs twice."],
    },
    /* ---------- 7. the last words ---------- */
    {
      id: "ends", kind: "show", title: "Who writes the last words?",
      keep: "When a run does not finish, or an action got no answer, your code writes to the customer: done, not done, not known. Then a person takes over.",
      beats: [
        { say: "The run is over, and the customer still waits. Who writes to them now?\nYou could call the model once more: “Tell the customer how it ended.”", pic: "Omar’s chat, without an answer. Say your code sends “Tell the customer how it ended.” to the model, with a question mark.", panel: scene("agentEnds", 0) },
        { say: `Can the model write it? Look at Omar’s run. He wanted a new address, and the tool said: “... We do not know if the address changed. ...”\nThe model wrote: “${last("false").split(". ")[0]}.”`, pic: `Omar’s chat: “${omar.message}” Under it: change_address(...) → “... We do not know if the address changed. ...” Then the answer: “${last("false").split(". ")[0]}. ...” It has a cross. ${OFF}`, panel: scene("agentEnds", 1) },
        { say: `With this text, ${word(MOVES.runs)} customers asked for a new address, and ${word(MOVES.saysDone)} of them read that it was changed. Nobody knew if it was.\nSo after an action without an answer, the model **must not have the last word**.`, pic: `Four customers, and what each one read. In short: ${MOVES.saysDone} read that it was changed, each with a cross. One read that it was not confirmed, with a tick. ${OFF}`, panel: scene("agentEnds", 2) },
        { say: "Your code knows more. It ran every tool, so the trace holds a state for each action: done, a rule said no, or no answer.\nFrom these states, your code can say how the run ended, without a model.", pic: "The trace in your code, with a state in each row. get_order: done. change_address: no answer. The second row is marked.", panel: scene("agentEnds", 3) },
        { say: "So when a run ends without an answer, or an action got none, **your code writes the text**: what is done, not done and not known.\nThen a person takes over.", pic: "Omar’s chat with a text that is written by your code, say: “I could not finish this. Not known: the new address for D-97264 (5 King Square, Malmo). A colleague takes over now.” Under it the trace in your code.", panel: scene("agentEnds", 4) },
        { say: "Why “not known”, and not “it failed”? As in a timeout, the new address may have arrived, and only the answer was lost.\nSo the person looks into the shop first, and sends it again only when it is missing.", pic: "The new address goes from your code to the database of the shop, and the answer is lost on its way back. The address there has a question mark. A person looks into the shop first.", panel: scene("agentEnds", 5) },
        { say: "A tool that only reads leaves nothing open. When `get_order` gives no answer, the shop is as it was before.\nSo “not known” is **only for actions**.", pic: "Two cards, both with no answer. get_order only reads: nothing is open. change_address changes something: not known.", panel: scene("agentEnds", 6) },
      ],
    },
    {
      id: "askends", kind: "choice",
      ask: "A travel agent reaches its step limit. The trace says: `book_hotel`: done. `search_trains`: no answer. `book_flight`: no answer. Which text does your code write?",
      options: ["“Done: the hotel. Not known: the flight. A colleague takes over.”", "“Done: the hotel. Not known: the flight and the trains. A colleague takes over.”", "“Done: the hotel. Not done: the flight. A colleague takes over.”"], ok: 0,
      miss: {
        1: "The search for trains only reads. It booked nothing, so nothing is open there.",
        2: "No answer came, so the flight can be booked. A customer who reads “not done” may book a second one.",
      },
      hint: "Which of the three can have changed something, although no answer came?",
      then: ["The hotel is done. The flight acts and got no answer, so nobody knows. The person looks at the airline first."],
    },
    /* ---------- the whole picture ---------- */
    {
      id: "whole", kind: "show", wide: true, title: "The whole picture",
      keep: "The model chooses each step. The harness counts, checks, runs, and ends the run.",
      beats: [
        { say: `Tom writes: “${lost.message}” Today, the program for cancellations is broken.\nThe harness counts step 1, and sends the message and the tools to the model.`, pic: "At the left Tom’s chat. At the right the way between your code and the model, from top to bottom. The first arrow goes to the model: message + tools. It has the number 1.", panel: scene("agentWhole", 0) },
        { say: "The model calls `get_order`. The harness finds no equal call, checks the owner, and runs it.\nThe result: being packed. So a cancellation is possible.", pic: "get_order comes back. The list of earlier calls is empty. In your code: not equal, Tom’s order → being packed. Then the call is added to the list, and number 2 goes to the model.", panel: scene("agentWhole", 1) },
        { say: `Step 2. The model calls \`cancel_order\`. The harness tries three times, and no answer comes.\nThe model reads: “${NOBODY} ...” And the trace says: no answer.`, pic: "cancel_order comes back. In your code: not equal, Tom’s order → no answer after 3 tries. In the list, get_order is forgotten, and cancel_order is added. Number 3 goes to the model.", panel: scene("agentWhole", 2) },
        { say: "Step 3. The model reads the order once more. The cancellation may be done, so this is no repeat, and the harness runs it.\nThe result: still being packed.", pic: "get_order comes back. The list holds cancel_order, and get_order is forgotten there. So: not equal, Tom’s order → being packed. Number 4 goes to the model.", panel: scene("agentWhole", 3) },
        { say: "Step 4. The model wants to cancel again: the same tool with the same values.\nThe harness **does not run it**, and ends the run.", pic: "cancel_order comes back. It stands in the list already, and is marked there. Above it, get_order is struck out as forgotten. In your code: equal, so it does not run.", panel: scene("agentWhole", 4) },
        { say: `Is the order cancelled? One of the three tries can still arrive, so nobody knows.\nThe harness writes: “${LOST_WORDS}”`, pic: "Tom’s chat with the text that is written by your code. Under it the trace: get_order done, cancel_order no answer, get_order done.", panel: scene("agentWhole", 5) },
        { say: `In our test, which had only the step limit, this run went on to step ${LIMIT}, with the same cancellation again and again.\nThe model chose each step. **The harness decided when it was over.**`, pic: `The whole way with its 4 steps. Next to it: our test, with only the step limit: ${LIMIT} steps, and cancel_order 8 times. ${OFF}`, panel: scene("agentWhole", 6) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know what an agent is, how to tell a slow run from a stuck one, and why its limits stand in code.\nNext, you see what ready programs do at a limit, count what ten steps read, find out if thinking helps, and write the harness." },
    /* ---------- how it works: why ---------- */
    {
      id: "why", kind: "show", title: "Do you have to write the loop yourself?",
      keep: "A ready harness brings the loop. The numbers of the limits and the last words stay your job.",
      beats: [
        { say: "The idea is from 2022: a model writes a thought and an action, reads the result, and goes on. Its name is **[[react|ReAct]]**, from reason and act.\nToday, the action is a tool call, so you can write the loop in about ten lines.", pic: "Two ways for one action. In a text of 2022, say “Thought: I need the order. Action: get_order[D-73588]”: a program searches the text. Today it is a tool call: { \"type\": \"tool_use\", \"name\": \"get_order\", ... }.", panel: scene("agentWhy", 0) },
        { say: "You can also take a ready harness, such as the Claude Agent SDK, the OpenAI Agents SDK, the Vercel AI SDK or LangGraph.\nThey bring the loop. How many steps do they allow when you set nothing?", pic: "Four boxes: Claude Agent SDK, OpenAI Agents SDK, Vercel AI SDK, LangGraph. Steps, when you set nothing: ?", panel: scene("agentWhy", 1) },
        { say: "OpenAI’s allows 10, and calls them **[[turn|turns]]**. Vercel’s agent allows 20, and the Claude Agent SDK has no limit. LangGraph allows 10,007, but it counts a call to the model and the tools after it as two.\nSo there is no usual number.", pic: "The four boxes with their numbers. Claude Agent SDK: no limit. OpenAI Agents SDK: 10 turns. Vercel AI SDK: 20 steps, for its agent. LangGraph: 10,007, and it counts a call and its tools as 2.", panel: scene("agentWhy", 2) },
        { say: "And at the limit? OpenAI’s raises an error, and the Claude Agent SDK ends without an answer. So the last words are yours in both.\nOpenAI also warns that an action can be done, although nobody told the customer.", pic: "At the limit. Claude Agent SDK: error_max_turns, no answer. OpenAI Agents SDK: MaxTurnsExceeded, an error. Both lead to: your code writes the last words.", panel: scene("agentWhy", 3) },
      ],
    },
    /* ---------- by hand ---------- */
    {
      id: "hand", kind: "show", title: "What the steps read",
      keep: "Each step reads everything before it again, so the input grows faster than the number of steps.",
      beats: [
        { say: "A step limit does not say what a run costs. You know from the lesson on API calls that each call of a chat sends everything before it again.\nIt is the same growth here, **now for each step** of one question.", pic: "Three steps, one under the other. Step 1 reads the question. Step 2 reads it again, with call 1 and its result. Step 3 reads all of that again, with call 2 and its result. What is sent again is grey.", panel: scene("agentHand", 0) },
        { say: `Say the rules, the tools and the question have ${n(START)} tokens. Each step adds ${MORE}: a tool call and its result.\nSo step 1 reads ${n(READS.short[0]!)}, step 2 reads ${n(READS.short[1]!)}, and step 3 reads ${n(READS.short[2]!)}.`, pic: `Three bars on one scale: ${READS.short.slice(0, 3).map(n).join(", ")} tokens. Each has a first part of ${n(START)}, and then blocks of ${MORE}. What was read before is grey.`, panel: scene("agentHand", 1) },
        { say: `Step 4 reads ${n(READS.short[3]!)}, and step 5 reads ${n(READS.short[4]!)}. How much is that together?\n${READS.short.map(n).join(" + ")} = ${n(TOTAL.short)}`, pic: `Five bars: ${READS.short.map(n).join(", ")}. Under them: together ${n(TOTAL.short)} tokens.`, panel: scene("agentHand", 2) },
        { say: `There is a shorter way. Each of the ${SHORT} steps reads the first ${n(START)}. The blocks of ${MORE} come 0, 1, 2, 3 and 4 times, so ${times(SHORT)} times.\n${SHORT} × ${n(START)} + ${times(SHORT)} × ${MORE} = ${n(TOTAL.short)}`, pic: `The same five bars. Filled: ${SHORT} × ${n(START)} = ${n(SHORT * START)}. Striped: 0 + 1 + 2 + 3 + 4 = ${times(SHORT)}, and ${times(SHORT)} × ${MORE} = ${n(times(SHORT) * MORE)}. Together ${n(TOTAL.short)}.`, panel: scene("agentHand", 3) },
      ],
    },
    {
      id: "handask", kind: "number",
      ask: `Now a run takes ${LONG} steps, with the same ${n(START)} tokens at the start and ${MORE} more in each step. How many input tokens do all ${LONG} steps read together?`,
      value: TOTAL.long, tolerance: 0, unit: "tokens",
      hint: `Each of the ${LONG} steps reads the first ${n(START)}. The blocks of ${MORE} come 0 + 1 + 2 + … + 9 times.`,
      then: [`${LONG} × ${n(START)} + ${times(LONG)} × ${MORE} = ${n(TOTAL.long)} tokens. That is ${TOTAL.long / TOTAL.short} times as much as for ${SHORT} steps, although the run is only twice as long.`],
    },
    {
      id: "budget", kind: "show", title: "A budget in tokens",
      keep: "A step limit does not hold the cost, so a run also gets a budget in tokens and a deadline.",
      beats: [
        { say: "A step limit does not hold the cost. One long result, such as a whole page, stays in every later step.\nSo your code counts the tokens, and each run has a **[[token-budget|token budget]]**. When the next step would go over it, the run ends.", pic: "Say the budget is 12,000 tokens. The steps 1 to 5 fill a bar, each longer than the one before: 10,000. Step 6 needs 3,500 more, and goes over the line of the budget. So the run ends before it.", panel: scene("agentBudget", 0) },
        { say: "How large is the next step? It reads the last input again, the last reply, and the new results.\nThe first two stand in `usage`. For the results, count one token for about 4 characters.", pic: "The next step reads: the last input, from input_tokens. Plus the last reply, from output_tokens. Plus the new results: characters ÷ 4.", panel: scene("agentBudget", 1) },
        { say: "Last, somebody waits for the answer. So a run also gets a [[deadline|deadline]], one time limit for all its steps.\nThe numbers for tokens and time come from your own good runs too.", pic: "Say this run has used 4 of 10 steps, 7,000 of 20,000 tokens and 9 of the 30 seconds of its deadline. Messages go to the model only when all three have room.", panel: scene("agentBudget", 2) },
      ],
    },
    /* ---------- where it breaks ---------- */
    {
      id: "think", kind: "show", title: "Does thinking help?",
      keep: "Can thinking end a loop? We test it with one text of a broken tool.",
      beats: [
        { say: "Perhaps the model goes around in circles because it does not think first. In the last lesson, thinking made the invented numbers rarer.\nSo we tried it on the requests with a broken tool.", pic: `The same ${SETS.again.runs} requests with their broken tools. The setting “thinking” goes from off to on.`, panel: scene("agentThink", 0) },
        { say: `This time, the broken tool said: “${SETS.again.text}”\nWithout thinking, ${SETS.again.limit} of the ${SETS.again.runs} runs were still going after ${LIMIT} steps.`, pic: `The broken tool said: “${SETS.again.text}” Of ${SETS.again.runs} squares, ${SETS.again.limit} are filled for thinking off: still going after ${LIMIT} steps. For thinking on, a dashed box has a question mark. ${BOTH}`, panel: scene("agentThink", 1) },
      ],
    },
    {
      id: "guessthink", kind: "choice", guess: true,
      ask: `With thinking on, how many of the ${SETS.again.runs} runs were still going after ${LIMIT} steps?`,
      options: ["None", `${SETS.again.limit}, as before`, String(SETS["again-think"].limit)], ok: 2, miss: {},
      hint: "What would a careful thinker do after “Please try again”?",
      then: [`${SETS["again-think"].limit}. In ${word(SETS["again-think"].cut)} more, the last reply was cut. So one of ${SETS.again.runs} customers got an answer, and it gave a false reason.`],
    },
    {
      id: "inside", kind: "show", title: "A loop inside one reply",
      keep: "Only the output limit ends a loop inside one reply. After `max_tokens` or `refusal`, the run is not finished, and no tool runs.",
      beats: [
        { say: `So **thinking is no cure** for a loop. With “Please try again”, ${SETS.again.limit} runs reached the limit without thinking, and ${SETS["again-think"].limit} with it.\nWith the longest of our seven texts, it was ${SETS.unknown.limit} and ${SETS["unknown-think"].limit}, too close to show a difference.`, pic: `Two cards with two rows of ${SETS.again.runs} squares each: still going after ${LIMIT} steps. “... Please try again.”: ${SETS.again.limit} with thinking off, ${SETS["again-think"].limit} with thinking on. The longest text: ${SETS.unknown.limit} and ${SETS["unknown-think"].limit}. In the first card, thinking on, ${SETS["again-think"].cut} more squares are dashed, as the last reply was cut, and ${SETS["again-think"].runs - SETS["again-think"].limit - SETS["again-think"].cut} has a cross: a false reason. ${BOTH}`, panel: scene("agentInside", 0) },
        { say: `And the ${word(SETS["again-think"].cut)} runs that were cut? In one of them, the model thought about its next search. It wrote \`or "order date"\` again and again, for about ${Math.round(INSIDE.seconds)} seconds.\nAll of that was **one single reply**.`, pic: `One reply in one frame: step 8, about ${Math.round(INSIDE.seconds)} seconds. Its thoughts: “... Let me try searching for "order date" or "order date" or "order date" ...”, with the repeat marked. Its end: stop_reason "max_tokens", ${n(INSIDE.out)} output tokens. ${ON}`, panel: scene("agentInside", 1) },
        { say: "The step limit does not see this, as the step does not end. And there is no call to compare.\nOnly the limit on output tokens ends such a reply, with the stop reason `max_tokens`.", pic: "Which one ends this reply? Step limit: a cross, it counts whole steps. Check for equal calls: a cross, there is no call yet. Limit on output tokens: a tick.", panel: scene("agentInside", 2) },
        { say: "So the loop has more ways out than an answer. After `max_tokens` or `refusal`, there is no answer to show.\nThere is also no tool to run, as a call can be cut in the middle. The run is **not finished**.", pic: "The loop with its ways. tool_use: run the tools, and call the model again. end_turn: the answer. max_tokens and refusal are marked: not finished, no tool runs, a person takes over.", panel: scene("agentInside", 3) },
      ],
    },
    {
      id: "askinside", kind: "choice",
      ask: "Mia wants 75 euros back for three shelves. The last part of a reply is the call `refund(order: \"D-90122\", item: \"shelf\", amount: 7)`. The stop reason is `max_tokens`. What does your code do with this call?",
      options: ["It does not run it, as the reply was cut", "It runs it, as 7 is a number and the order is Mia’s", "It runs it, and a second call can pay the rest"], ok: 0,
      miss: {
        1: "Both checks pass, and the amount is still wrong. The model was still writing it.",
        2: "That call may never come, and money has moved already.",
      },
      hint: "What does this stop reason say about the last thing in the reply?",
      then: ["The model may have wanted to write 75. Your code can ask once more, with a higher output limit. Without a whole reply, a person takes over."],
    },
    /* ---------- the build ---------- */
    {
      id: "build", kind: "build", title: "Build the harness", keep: "You wrote the loop, the step limit, the check for equal calls and the token budget. One harness joins them, and has three ends.",
      task: [
        "`agent(question, customer)` calls the model in a loop until a reply asks for no tool. It gives back the text of an `end_turn` reply, and “A person will help you.” for any other end. `first_message`, `said`, `tool_calls`, `result_message` and `answer_text` are there.",
        "`limited(question, customer, most_steps)` is the same loop with a step limit. It gives back the last stop reason or `\"limit\"`, and the number of steps.",
        "`stuck(trace)` is `True` when a call comes a second time with the same values. After an action, the calls that only read are forgotten, unless its state is `\"no\"`. `only_actions` is there.",
        "`steps_that_fit(start, more, budget)` says how many steps fit into a budget, up to 100, when each one reads `more` tokens more than the one before.",
        "`run(question, customer, most_steps, budget)` joins all of it, with `is_answer`, `asked_in`, `closing` and `next_size`. It ends before an equal call runs, and gives back `\"answered\"`, `\"limit\"` or `\"person\"` with the text for the customer.",
      ],
      given: GIVEN,
      data: ["shop", "agent_runs"],
      parts: [
        {
          title: "The loop",
          say: "In the last lesson, your code called the model twice. Now the calls stand in a loop. `wants_tool` is true when the reply asks for a tool. When does your code leave the loop?",
          code: LOOP,
          fill: [GAPS[0]],
          python: [
            { code: "while True:", means: "This repeats the lines below it until `break` or `return`." },
            { code: "break", means: "This leaves the loop, and the code goes on below it." },
            { code: "messages.append(…)", means: "This adds one message at the end of the list." },
          ],
          tests: [TEST.eva, TEST.ana, TEST.half],
          hint: "A reply that asks for a tool is not the last one. `not x` turns true into false, and false into true.",
        },
        {
          title: "A step limit",
          say: "A loop that only the model can end may never end. So `limited` counts the steps, and one step is one call to the model. `most_steps` is the largest number of steps that you allow. Before each call, the code looks at the count. When is the run over?",
          code: LIMITED,
          fill: [GAPS[1]],
          tests: [TEST.never, TEST.just, TEST.one],
          hint: "With `most_steps` 1, the first call must run, and the second must not. How large is `steps` before the second call?",
        },
        {
          title: "A call that was made before",
          say: "`trace` holds each tool call: its name, its values and its state. `call` is the name with its values, and `seen` is the list of the calls before it. After an action, `seen` keeps only the actions, unless a rule said no and nothing changed. When does a call bring nothing new?",
          code: STUCK,
          fill: [GAPS[2]],
          python: [
            { code: "for name, values, state in trace:", means: "This goes through the trace, and names the three parts of each entry." },
            { code: "call = (name, values)", means: "This puts two things into one. Two calls are equal when both the name and the values are equal." },
          ],
          tests: [TEST.twice, TEST.turns, TEST.two, TEST.other, TEST.after, TEST.unsure, TEST.rule, TEST.pay, TEST.between, TEST.none],
          hint: "`x in y` is true when the list `y` holds `x`. Which call do you look for, and in which list?",
        },
        {
          title: "A budget in tokens",
          say: "Here the steps cost tokens, as in your calculation. `spent` is what all steps so far have read. `size` is what the next step will read, and it grows by `more` each time. Your code looks before it spends anything. When does the next step not fit into the budget?",
          code: FIT,
          fill: [GAPS[3]],
          python: [{ code: "while steps < 100:", means: "This repeats the lines below it, at most 100 times." }],
          tests: [TEST.hand, TEST.less, TEST.page, TEST.first],
          hint: "With a budget of 10,000, the fifth step still fits: 7,000 are spent, and it reads 3,000. A sixth step would read 3,500 more.",
        },
        {
          title: "The three ends",
          say: "Now all of it together, with three ends. `trace` holds the calls that have run, and `closing` writes the last words from it. `asked` holds the calls of the new reply, and none of them has run yet. When does a person take over, before a call goes out a second time?",
          code: RUN,
          fill: [GAPS[4]],
          python: [
            { code: "while … and …:", means: "This goes on as long as both are true: a step is left, and the next one fits." },
            { code: "is_answer(reply, trace)", means: "This is true for a finished reply, when no action is “not known”." },
            { code: "messages + [said(reply), results]", means: "`+` joins two lists. Here, two new messages come at the end." },
          ],
          tests: [TEST.answered, TEST.budget, TEST.person, TEST.once, TEST.tom, TEST.omar, TEST.mia],
          hint: "`stuck` from part 3 finds a call that comes twice in one list. The new call is not in `trace` yet. Which two lists do you join, so that `stuck` sees it before it runs?",
        },
      ],
      play: `def show(name, question, customer):
    print(name)
    print("   only a step limit ->", limited(question, customer, 10))
    print("   all checks        ->", run(question, customer, 10, 20000))

show("Tom", ${ask("lost")})
show("Eva", ${ask("stuck")})
show("Omar", ${ask("false")})
show("Mia", ${ask("slow")})
show("Ana", ${ask("packed")})`,
      tries: {
        say: "Try another line. A press puts it last and runs it. `stuck`, `closing` and `steps_that_fit` take any values.",
        miss: "The stand-in has stored replies to seven questions only: the five above, Eva’s cancellation, and “Please cancel D-67409 and D-48213.” The right customer must be logged in.",
        lines: [
          { name: "a limit of 5 steps for Mia", code: `print(run(${ask("slow")}, 5, 20000))` },
          { name: "a small budget for Ana", code: `print(run(${ask("packed")}, 10, 3000))` },
          { name: "a reply that was cut", code: `print(run("Please cancel D-67409 and D-48213.", "C-101", 10, 20000))` },
        ],
      },
      starter: `def agent(question, customer):
    # call the model in a loop until it asks for no tool. Give back its text
    return ""

def limited(question, customer, most_steps):
    # the same loop with a limit: the last stop reason or "limit", and the number of steps
    return "", 0

def stuck(trace):
    # True when an equal call was made before. After an action, forget the calls that only read
    return False

def steps_that_fit(start, more, budget):
    # how many steps fit, when each one reads everything before it again
    return 0

def run(question, customer, most_steps, budget):
    # one of three ends: "answered", "limit" or "person", with the text for the customer
    return "", ""
`,
      tests: Object.values(TEST),
      hints: [
        "Leave the loop when a reply asks for no tool. Look at the limit before each call to the model, and not after it.",
        "An equal call has the same name and the same values. The next step does not fit when it and all steps before it are over the budget together.",
        "`not wants_tool`, `steps >= most_steps`, `call in seen`, `spent + size > budget` and `stuck(trace + asked)`.",
      ],
      solution: [LOOP, LIMITED, STUCK, FIT, RUN].map((code, i) => code.replace("___", GAPS[i]!)).join("\n"),
      then: [
        "Tom’s run now ends in step 4, and not in step 10. What did the check keep from happening?",
        "The second cancellation was never sent, because the check looks before the tool runs. But it compares the values as they stand there, so “d-86052” is a new call for it. The tools still need an [[idempotency-key|idempotency key]], and each key must name one action, such as this cancellation of this order.",
        "This harness stops at the second equal call for every tool. For tools that only read, you may allow one more look. A call that a rule refused stays under “not done”, also when a later call with other values works. A real one also has a deadline. And it asks a person before a large refund, also when nothing is stuck.",
      ],
    },
  ],
  links: [
    { title: "Understanding AI Agents through the Thought-Action-Observation Cycle", from: "Hugging Face, Agents Course", url: "https://huggingface.co/learn/agents-course/unit1/agent-steps-and-structure", type: "Course", level: "Easy", length: "10 min", why: "The same loop once more, with the weather as its example.", part: "“The Core Components” and “Alfred, the weather Agent”", ask: "What does the model read before it decides the next action?" },
    { title: "How the agent loop works", from: "Claude Agent SDK docs", url: "https://code.claude.com/docs/en/agent-sdk/agent-loop", type: "Docs", level: "Medium", length: "10 min", why: "A ready harness from the inside, with a name for each way in which a run can end.", part: "“Turns and budget” and “Handle the result”", ask: "What do you get when a run ends at its limit, and what is missing?" },
    { title: "Running agents", from: "OpenAI Agents SDK docs", url: "https://openai.github.io/openai-agents-python/running_agents/", type: "Docs", level: "Medium", length: "10 min", why: "What to do when the limit comes before the answer, in another harness.", part: "“Inspect completed work after a turn limit”", ask: "Why can an email be sent, although the agent never said so?" },
    { title: "Building effective agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/building-effective-agents", type: "Article", level: "Easy", length: "15 min", why: "When an agent fits, and when fixed code is the better choice.", part: "“When (and when not) to use agents” and “Agents”", ask: "For which tasks do you not need an agent?" },
  ],
  sources: [
    { title: "Graph API", from: "LangGraph docs", url: "https://docs.langchain.com/oss/python/langgraph/graph-api", year: 2026, backs: "10,007 super-steps when you set nothing. Steps that follow each other count one by one." },
    { title: "How tool use works", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works", year: 2026, backs: "The loop goes on while the stop reason is `tool_use`, and ends on any other one." },
    { title: "How the agent loop works", from: "Claude Agent SDK docs", url: "https://code.claude.com/docs/en/agent-sdk/agent-loop", year: 2026, backs: "No step limit until you set one, and no answer when a run ends at it. The last answer needs a turn of its own." },
    { title: "Running agents", from: "OpenAI Agents SDK docs", url: "https://openai.github.io/openai-agents-python/running_agents/", year: 2026, backs: "10 turns when you set nothing, then an error. An action can be done, although the agent never said so." },
    { title: "Loop control", from: "Vercel AI SDK docs", url: "https://ai-sdk.dev/docs/agents/loop-control", year: 2026, backs: "20 steps for its agent when you set nothing, and conditions of your own, such as a count of tokens." },
    { title: "ReAct: Synergizing Reasoning and Acting in Language Models", from: "Yao and others", url: "https://arxiv.org/abs/2210.03629", year: 2022, backs: "A model that writes thoughts and actions by turns." },
  ],
};
