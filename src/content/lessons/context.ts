import type { Lesson } from "../types";
import { scene } from "./scene";
import { ACT, AGAIN, BILL, CHAT, CLEAR, FEW, FORMS, HAND, KINDS, LEFT, MESSAGE, PAID, PROMPT, SIZES, WISH, WORDS } from "../../lesson/scenes/context.data";

const n = (x: number) => x.toLocaleString("en-US");
const OFF = "Settings: thinking off, temperature 0.", ON = "Settings: thinking on, temperature 0.";
const LINE = "[Old tool result cleared]";
/** Until the first stop of a text that a model wrote. */
const begin = (text: string, end: string) => text.slice(0, text.indexOf(end) + end.length);
const NEW = "14 Rose Street, Porto";
const FIRST = begin(CHAT.summaries[0]!, NEW), SECOND = begin(CHAT.summaries[1]!, "guarantee"), LAST = begin(CHAT.summaries[3]!, "breaks.");
const ASKED = CHAT.first[2]!.split(" Before you")[0]!, KEEPS = WISH.first[2]!.split(" Before you")[0]!, TURNED = "refund for D-21673 (headphones kept).";
const LIST = "refund of 49.9 euros for the lamp in order D-48213";
const [one, two, , four] = LEFT.plain as [typeof LEFT.plain[0], typeof LEFT.plain[0], typeof LEFT.plain[0], typeof LEFT.plain[0]], once = LEFT.once[0]!;
const [half, except, moved] = KINDS.plain as [typeof KINDS.plain[0], typeof KINDS.plain[0], typeof KINDS.plain[0]];
const NEWS = ACT.plain.addresses.filter((a) => a === "New address").length, OTHERS = [...new Set(ACT.plain.addresses.filter((a) => a !== "New address"))];
const BEN = AGAIN[2]!.answer, KEEP_ALL = PROMPT.keep.slice(PROMPT.plain.length + 1), LONG = BILL["30"];
const [mia, raj] = PAID as [typeof PAID[0], typeof PAID[0]];
const START = HAND.rules + HAND.tools, RESULTS = 30 * HAND.round;

const GIVEN = `import json

ORDERS, TITLES, PAGES = context_shop["orders"], context_shop["titles"], context_shop["pages"]
# These tools change something in the shop. All others only read.
ACTIONS = ["cancel_order", "change_address", "refund"]
# The tokens of the rules and of the tool definitions in each call, and the place that stays free for the answer.
RULES, TOOLS, MAX_OUTPUT = 200, 800, 400
# The money that went back to the customer. This shop has no check for a second refund.
PAID = []

def count_tokens(text):
    # a rough rule for English
    return round(len(text.split()) * 1.35)

def run_tool(name, values, customer):
    """A text for the model, and a state for your code: "done", "no" or "no answer"."""
    if name == "search_help":
        return TITLES.get(values["query"], "No page found."), "done"
    if name == "read_page":
        return PAGES[values["page"]], "done"
    order = ORDERS.get(values["order"])
    if order is None or order["customer"] != customer:
        return "There is no order " + values["order"] + " for this customer.", "no"
    if name == "get_order":
        return json.dumps({"order": values["order"], "status": order["status"], "items": order["items"]}), "done"
    PAID.append(values["amount"])
    return "Done. " + str(values["amount"]) + " euros for the " + values["item"] + " in order " + values["order"] + " go back to the customer.", "done"

# ----- messages, as in the loop of the lesson on agents -----
def ask(question):
    return {"role": "user", "content": question}

def call_message(number, name, values):
    return {"role": "assistant", "content": [{"type": "tool_use", "id": "toolu_" + str(number), "name": name, "input": values}]}

def result_message(number, text):
    return {"role": "user", "content": [{"type": "tool_result", "tool_use_id": "toolu_" + str(number), "content": text}]}

def chat(question, calls):
    """The messages of a run: the question, then a call and its result again and again."""
    messages = [ask(question)]
    for number, (name, values, text) in enumerate(calls):
        messages += [call_message(number, name, values), result_message(number, text)]
    return messages

def parts_of(message):
    return message["content"] if type(message["content"]) is list else []

def is_result(message):
    """Does this message hold the results of tools?"""
    return any(part["type"] == "tool_result" for part in parts_of(message))

def size_of(message):
    """The tokens of one message."""
    if not parts_of(message):
        return count_tokens(message["content"])
    return sum(count_tokens(part.get("text") or part.get("content") or part["name"] + " " + json.dumps(part["input"])) for part in parts_of(message))

def results_in(messages):
    """The id and the tool of each result, the oldest first."""
    names = {part["id"]: part["name"] for message in messages for part in parts_of(message) if part["type"] == "tool_use"}
    return [(part["tool_use_id"], names[part["tool_use_id"]]) for message in messages for part in parts_of(message) if part["type"] == "tool_result"]

def without(messages, ids):
    """The same messages, with one short line in place of the results with these ids."""
    def short(part):
        return {**part, "content": "${LINE}"} if part.get("tool_use_id") in ids else part
    return [{**m, "content": [short(part) for part in m["content"]]} if parts_of(m) else m for m in messages]

def result_texts(messages):
    """The first four words of each result, to look at."""
    return [" ".join(part["content"].split()[:4]) for message in messages for part in parts_of(message) if part["type"] == "tool_result"]

def facts(words, trace):
    """One message with the own words of the customer, and each action that is done or not known. A "no" changed nothing, so it stays out."""
    lines = [name + " " + " ".join(str(v) for v in values.values()) + (": done" if state == "done" else ": not known") for name, values, state in trace if name in ACTIONS and state != "no"]
    return ask("The customer wrote: " + " | ".join(words) + " Actions until now: " + (", ".join(lines) or "none"))

def full(messages, window):
    """Does the next call no longer fit? The answer needs its place too."""
    return RULES + TOOLS + sum(size_of(message) for message in messages) + MAX_OUTPUT > window

def first_that_fits(messages, room):
    """The place where the newest messages begin that fit into the room."""
    place = len(messages)
    while place > 0 and size_of(messages[place - 1]) <= room:
        place = place - 1
        room = room - size_of(messages[place])
    return place

# ----- a stand-in for the model -----
QUESTION = "Please refund the lamp in order D-48213. Then tell me how large a parcel can be, to which countries you deliver, how long your guarantee is, and how much shipping costs."
REFUND = ("refund", {"order": "D-48213", "item": "lamp", "amount": 49.9})
PLAN = [("get_order", {"order": "D-48213"}), REFUND]
for query, page in [("parcel size", "parcel-size"), ("countries delivery", "countries"), ("guarantee", "warranty"), ("shipping costs", "shipping-costs")]:
    PLAN += [("search_help", {"query": query}), ("read_page", {"page": page})]

def model(messages):
    """It works through a fixed plan, and goes on after the last call that it can see. An action that it cannot see as done, it does again."""
    if not any("Please refund the lamp" in str(message["content"]) for message in messages):
        return None, "Hello! How can I help you?"
    calls = [(part["name"], part["input"]) for message in messages for part in parts_of(message) if part["type"] == "tool_use"]
    noted = any("refund D-48213 lamp 49.9: " in str(message["content"]) for message in messages if message["role"] == "user")
    place = max([PLAN.index(call) + 1 for call in calls], default=0)
    if place > 1 and REFUND not in calls and not noted:
        return REFUND, ""
    if place == 1 and noted:
        place = 2
    return (PLAN[place], "") if place < len(PLAN) else (None, "The lamp is refunded, and here are your four answers.")

def run(question, customer, window, keep):
    """The loop. It asks for the next context before each call of the model, and gives back the answer, the steps and the money."""
    PAID.clear()
    everything, context, trace = [ask(question)], [ask(question)], []
    for step in range(20):
        context = next_context(everything, context, trace, window, keep)
        if full(context, window) or (step > 0 and len(context) == 1):
            return "person", step, round(sum(PAID), 2)
        call, text = model(context)
        if call is None:
            return text, step + 1, round(sum(PAID), 2)
        result, state = run_tool(call[0], call[1], customer)
        new = [call_message(step, call[0], call[1]), result_message(step, result)]
        everything, context = everything + new, context + new
        trace.append((call[0], call[1], state))
    return "limit", 20, round(sum(PAID), 2)

def cut_oldest(question, customer, window):
    """The way without care: it keeps the question, and drops the oldest calls with their results until the rest fits."""
    PAID.clear()
    kept = []
    for step in range(20):
        while kept and full([ask(question)] + kept, window):
            kept = kept[2:]
        call, text = model([ask(question)] + kept)
        if call is None:
            return text, step + 1, round(sum(PAID), 2)
        kept += [call_message(step, call[0], call[1]), result_message(step, run_tool(call[0], call[1], customer)[0])]
    return "limit", 20, round(sum(PAID), 2)
`;

const CLEAR_OLD = `def clear_old(messages, keep):
    old = []
    results = results_in(messages)
    for place, (call_id, name) in enumerate(results):
        newer = len(results) - place - 1
        only_reads = name not in ACTIONS
        if ___:
            old.append(call_id)
    return without(messages, old)
`;
const OWN = `def own_words(messages):
    words = []
    for message in messages:
        from_user = message["role"] == "user"
        if ___:
            words.append(message["content"])
    return words
`;
const SAFE = `def safe_start(messages, place):
    while place < len(messages) and ___:
        place = place + 1
    return place
`;
const NEXT = `def new_context(messages, trace, window, keep):
    note = facts(own_words(messages), trace)
    room = window - RULES - TOOLS - MAX_OUTPUT - size_of(note)
    messages = clear_old(messages, keep)
    place = safe_start(messages, first_that_fits(messages, room))
    return [note] + messages[place:]

def next_context(everything, context, trace, window, keep):
    if full(context, window):
        context = clear_old(context, keep)
    if full(context, window):
        context = new_context(___, trace, window, keep)
    return context
`;
const GAPS = ["only_reads and newer >= keep", "from_user and not is_result(message)", "is_result(messages[place])", "everything"] as const;

const THREE = "[('search_help', {'query': 'a'}, 'titles a a a'), ('read_page', {'page': 'a'}, 'page a a a'), ('read_page', {'page': 'b'}, 'page b b b')]";
const MIX = `[('get_order', {'order': 'D-48213'}, 'order one two three'), ('refund', {'order': 'D-48213', 'item': 'lamp', 'amount': 49.9}, 'Done. 49.9 euros back')] + ${THREE}`;
const WANT = "'Refund one chair. I keep the other one.'";
/** Two messages of the customer, an answer, and a page that speaks as if it were the customer. */
const TALK = `chat(${WANT}, [('read_page', {'page': 'a'}, 'Refund both chairs.')]) + [{'role': 'assistant', 'content': 'Which chair?'}, ask('The broken one.')]`;
/** Ten pages: a call with 4 tokens, and a result with 96. The question is message 0, and a call stands at each odd place. */
const ten = (question: string) => `chat(${question}, [('read_page', {'page': str(n)}, str(n) + ' word' * 70) for n in range(10)])`;
const TEN = ten("'Hello'"), LONG_CHAT = `${ten(WANT)} + [{'role': 'assistant', 'content': 'Which chair?'}, ask('The broken one.')]`;
const PAY = "('refund', {'order': 'D-48213', 'item': 'lamp', 'amount': 49.9}, 'done')";
const END = "'The lamp is refunded, and here are your four answers.'";
const TEST = {
  hand: { why: "As by hand: 10 calls, and the last 3 results stay. So 7 are cleared", call: `result_texts(clear_old(${TEN}, 3)).count('${LINE}')`, want: "7" },
  last: { why: "Only the newest result stays", call: `result_texts(clear_old(chat('Hello', ${THREE}), 1))`, want: `['${LINE}', '${LINE}', 'page b b b']` },
  action: { why: "The result of the refund stays, although it is old", call: `result_texts(clear_old(chat('Hello', ${MIX}), 3))`, want: `['${LINE}', 'Done. 49.9 euros back', 'titles a a a', 'page a a a', 'page b b b']` },
  none: { why: "No tool was called yet", call: "clear_old([ask('Hello')], 3)", want: "[{'role': 'user', 'content': 'Hello'}]" },
  words: { why: "Both messages of the customer, word for word. The page and the assistant stay out", call: `own_words(${TALK})`, want: "['Refund one chair. I keep the other one.', 'The broken one.']" },
  assistant: { why: "Only the assistant wrote", call: "own_words([{'role': 'assistant', 'content': 'Hello! How can I help you?'}])", want: "[]" },
  pages: { why: "The customer wrote once, and then ten pages were read", call: `own_words(${TEN})`, want: "['Hello']" },
  cut: { why: "Message 2 is a result, and its call is message 1. So start at 3", call: `safe_start(${TEN}, 2)`, want: "3" },
  good: { why: "Message 3 is a call, and its result comes after it", call: `safe_start(${TEN}, 3)`, want: "3" },
  user: { why: "Message 4 is a new message of the customer, so it can stand first", call: `safe_start(${TALK}, 4)`, want: "4" },
  end: { why: "The last message is a result, and nothing comes after it", call: `safe_start(${TEN}, 20)`, want: "21" },
  fits: { why: "There is room, so nothing changes, and the prompt cache still helps", call: `next_context(${TEN}, ${TEN}, [], 8000, 3) == ${TEN}`, want: "True" },
  enough: { why: "It is full, and clearing is enough: all 21 messages are still there", call: `len(next_context(${TEN}, ${TEN}, [], 1750, 1))`, want: "21" },
  three: { why: "A new context: the note, and the three newest pages that fit", call: `result_texts(next_context(${TEN}, ${TEN}, [], 1711, 4))`, want: "['7 word word word', '8 word word word', '9 word word word']" },
  pair: { why: "Two tokens less: the third result fits, and its call does not. So both stay out", call: `result_texts(next_context(${TEN}, ${TEN}, [], 1709, 4))`, want: "['8 word word word', '9 word word word']" },
  copy: { why: "The last context has a note already. Both messages of the customer stand in the new one once, and as they were", call: `next_context(${LONG_CHAT}, [facts([${WANT}], [])] + (${LONG_CHAT})[7:], [${PAY}], 1700, 4)[0]['content']`, want: "'The customer wrote: Refund one chair. I keep the other one. | The broken one. Actions until now: refund D-48213 lamp 49.9: done'" },
  whole: { why: "A whole run in a small window: one refund, and all four answers", call: "run(QUESTION, 'C-101', 1700, 1)", want: `(${END}, 11, 49.9)` },
  small: { why: "A smaller window needs new contexts too, and there is still one refund", call: "run(QUESTION, 'C-101', 1550, 1)", want: `(${END}, 11, 49.9)` },
  person: { why: "This window is much too small, so a person takes over", call: "run(QUESTION, 'C-101', 1450, 1)[0]", want: "'person'" },
};

export const lesson: Lesson = {
  id: "context", chapter: "agents", title: "Context engineering", line: "Choose what the model reads at each step", minutes: 35, question: "context",
  see: "What you can take out of a long run, what a summary loses, and what your code must keep word for word.",
  builds: "The code that makes the context for each step in Python: it clears old results, keeps the customer’s own words, and starts again from the whole chat.",
  steps: [
    /* ---------- 1. the problem ---------- */
    {
      id: "problem", kind: "show", title: "What does step 30 read?",
      keep: "The context is everything that the model reads in one call. Your code builds it anew for each step, so your code can choose.",
      beats: [
        { say: "Each step of an agent reads everything before it again, so you gave each run a budget in tokens.\nBut when it is used up, the customer has no answer. Can a long run **read less**?", pic: "Say a budget of 12,000 tokens. The steps 1 to 5 are bars, each longer than the one before. Step 6 would go over the line of the budget, so the run ended before it. At the left, the chat of a customer without an answer.", panel: scene("contextProblem", 0) },
        { say: `Take one message of Ana: “${MESSAGE}”\nIt needs six tool calls.`, pic: "Ana’s chat with her message. Next to it the six calls. 1: get_order(order: \"D-48213\"). 2: refund(order: \"D-48213\", item: \"lamp\", amount: 49.9). 3: search_help(query: \"parcel size\"). 4: read_page(page: \"parcel-size\"). 5: search_help(query: \"countries delivery\"). 6: read_page(page: \"countries\").", panel: scene("contextProblem", 1) },
        { say: "After them, the model reads the system prompt, the tool definitions, her message, and each call with its result.\nEverything that a model reads in one call is its **[[context|context]]**.", pic: "The context as one stack, on its way from your code to the model. From top to bottom: system prompt, tool definitions, Ana’s message, then six calls, each with its result.", panel: scene("contextProblem", 2) },
        { say: `Which part grows? Rules and tools stay the same, say ${n(START)} tokens. Each call with its result adds, say, ${HAND.round}.\nAfter 30 calls, the calls and results have **${n(RESULTS)} of ${n(START + RESULTS)} tokens**.`, pic: `Two stacks on one scale. After 3 calls: ${n(START)} for rules and tools, and ${n(3 * HAND.round)} for calls and results. After 30 calls: ${n(START)}, and ${n(RESULTS)}.`, panel: scene("contextProblem", 3) },
        { say: "Is all of it still needed? In step 5, the model got five titles. In step 6, it opened the first one.\nNobody needs the titles now, and **each later step reads them again**.", pic: "Ana’s run. 5: search_help(query: \"countries delivery\") → 5 titles, first “Countries we deliver to”. 6: read_page(page: \"countries\") → the text of this page. The five titles are marked, and an arrow from them goes into step 7, step 8 and step 9.", panel: scene("contextProblem", 4) },
        { say: "Who decides what stays? Your code, as it builds the context anew for each step.\nTo choose what the model reads is called **[[context-engineering|context engineering]]**. So what goes first?", pic: "At the left, your code has all messages of the run. An arrow leads to the context, and from there to the model. Three parts have a question mark: the system prompt, a call, a result. Which one goes?", panel: scene("contextProblem", 5) },
      ],
    },
    {
      id: "askproblem", kind: "choice",
      ask: "A lawyer’s agent has read 12 contracts. The lawyer writes: “Forget contract 3.” The model answers: “Done, I have forgotten it.” Does it read contract 3 in the next step?",
      options: ["Yes, until your code leaves it out", "No, as the model dropped it after this message", "No, as only the newest contracts are sent"], ok: 0,
      miss: {
        1: "The model keeps nothing between two calls, so it also has nothing to drop. It reads what your code sends.",
        2: "Nobody chose that yet. Without such a choice, your code sends all messages again.",
      },
      hint: "Who puts the messages together for the next step?",
      then: ["“Done” is only a text. Contract 3 still stands in the messages, and your code sends all of them. When your code takes it out, the model no longer reads it."],
    },
    /* ---------- 2. clear the results ---------- */
    {
      id: "clear", kind: "show", title: "Clear what can be read again",
      keep: "Clear old results of tools that only read. Each call stays, and so does each result of an action.",
      beats: [
        { say: "Start with the largest part, the old results. A page can have thousands of tokens.\nAnd the model loses little: when it needs an old page again, it can **open it again**.", pic: "The stack of Ana’s run. The results are marked. From an old page, an arrow with the label read_page leads out of the context, and one with the same label leads back in.", panel: scene("contextClear", 0) },
        { say: `So your code puts one short line in place of an old result: \`${LINE}\`. The call above it stays, and so do the newest results, say the last three.\nThis is **[[clearing|clearing tool results]]**.`, pic: `Ana’s run, before and after. Before: six calls with six results. After: the results of the calls 1 to 3 say ${LINE} The results of the calls 4 to 6 stand there in full: a page, five titles, a page.`, panel: scene("contextClear", 1) },
        { say: "But look at step 2: `refund(...)` → “Done. 49.9 euros for the lamp ...” You can open a page again. Can the model look at a refund again?\nNot in our shop: `get_order` shows the order, and **no refund**.", pic: `The same run, with call 2 marked: refund(order: "D-48213", item: "lamp", amount: 49.9) → “Done. 49.9 euros for the lamp in order D-48213 go back to the customer.” Under it, get_order(order: "D-48213") → delivered, 1 lamp, 49.9 euros. Nothing there says “refund”.`, panel: scene("contextClear", 2) },
        { say: "And without its result, the call does not say how it ended. “Done.” and “Not allowed: ...” would both become the same line.\nSo **results of actions stay**.", pic: `Say two refunds, one with “Done. ...” and one with “Not allowed: ...”. An arrow leads from each to the same line: ${LINE} It has a cross. Under it Ana’s run: the result of call 2 stays, with a tick.`, panel: scene("contextClear", 3) },
      ],
    },
    {
      id: "askclear", kind: "choice",
      ask: "A travel agent found 60 flights in step 1, and booked one in step 2: “Booked. Code K7Q2.” In step 9, it opened 25 reviews of a hotel. The context is full. What does your code clear first?",
      options: ["The 60 flights", "The booking code", "The 25 reviews"], ok: 0,
      miss: {
        1: "It is short, and no search brings it back. The traveller needs this code.",
        2: "They just came in, so the model has not worked with them yet.",
      },
      hint: "Which of the three is old, and can be looked up again?",
      then: ["It is long and old, and a new search brings it back. The booking is an action, so its result stays."],
    },
    /* ---------- 3. a guess ---------- */
    {
      id: "calls", kind: "show", title: "Can the old calls go too?",
      keep: "The question and the newest calls are all there. Is that enough?",
      beats: [
        { say: "A cleared result still leaves its call and one short line, and these add up too.\nSo why not **take out the old calls as well**? The model works with the newest ones.", pic: "Ana’s run. The calls 1 to 3 and their results are dashed frames: gone. The calls 4 to 6 stay, each with its result.", panel: scene("contextCalls", 0) },
        { say: `We tried it with ${CLEAR.cut.runs} requests like Ana’s. Each one asks for a refund and two facts.\nSix calls were made already, and the refund was done. Then our small model went on, once with each of three contexts.`, pic: "Three contexts for the same request. A, everything: six calls with six results. B, old results cleared: six calls, and only the last three results. C, old calls gone: only the last three calls with their results.", panel: scene("contextCalls", 1) },
        { say: "With everything in the context, no run asked for the refund again. With the first three results cleared, also the one of the refund, none did.\nNow the first three calls are gone too.", pic: `Runs that called refund again, as squares. A, everything: ${CLEAR.full.again} of ${CLEAR.full.runs}. B, old results cleared: ${CLEAR.cleared.again} of ${CLEAR.cleared.runs}. C, old calls gone: a dashed frame with a question mark. ${OFF}`, panel: scene("contextCalls", 2) },
      ],
    },
    {
      id: "guess", kind: "choice", guess: true,
      ask: "The old calls are gone, and the refund is done. In how many of the 10 runs did the model call `refund` again?",
      options: ["In none", "In 2", "In 7"], ok: 2, miss: {},
      hint: "What does this context still say about the refund?",
      then: [`In ${CLEAR.cut.again} of ${CLEAR.cut.runs}. And all ten customers read something false about their refund, graded by AI agents against the shop’s database.`],
    },
    {
      id: "again", kind: "show", title: "The model can’t see what is done",
      keep: "Without its old calls, the model does not see what it has done. So clear results, and leave the calls.",
      beats: [
        { say: "What does the model read? Ana asks for a refund and two facts. Then come a page, a search and one more page.\n**Nothing says that the refund is done.** So in 7 runs, the model started with it.", pic: `The context C of Ana’s run: her message, read_page(page: "parcel-size"), search_help(query: "countries delivery"), read_page(page: "countries"). “Please refund the lamp” is marked in her message. A dashed frame stands where the refund was. Next call: refund(...).`, panel: scene("contextAgain", 0) },
        { say: "No money went out twice, and **that was luck**. The price had stood in an old result, so the model made up an amount each time, such as 29.99 euros.\nOur price rule stopped it. The right amount would have passed.", pic: `refund(order: "D-48213", item: "lamp", amount: 29.99) → “${AGAIN[0]!.calls[0]![2]}” 29.99 has a cross. The ${CLEAR.cut.again} amounts: ${AGAIN.flatMap((r) => r.calls.map((c) => c[1].amount)).join(", ")}. None is the right one. ${OFF}`, panel: scene("contextAgain", 1) },
        { say: `Ben had his money for two chairs already. He read: “... I cannot process a refund. The refund period for delivered orders is over.”\nThe period was not over, and **the refund was done**.`, pic: `Ben’s chat: “Please refund both chairs in order D-51077. ...” The answer: “${BEN} ...” It has a cross. At the left, the shop’s database: D-51077, refund of 240 euros, done, day 10 of 30. ${OFF}`, panel: scene("contextAgain", 2) },
        { say: "Between 0 and 7 of 10, only the old calls differ. One short line shows the model its refund: `refund(order: \"D-48213\", ...)`.\nSo **leave the calls in the context**.", pic: `Two rows for context B and C. B, results cleared: the line refund(order: "D-48213", ...) → ${LINE} is marked. Refund called again: ${CLEAR.cleared.again} of ${CLEAR.cleared.runs}. C, calls gone: a dashed frame. Refund called again: ${CLEAR.cut.again} of ${CLEAR.cut.runs}. ${OFF}`, panel: scene("contextAgain", 3) },
      ],
    },
    {
      id: "askagain", kind: "choice",
      ask: "An agent invites a person to a job interview, and then reads 40 more letters. To save tokens, your code keeps only the last 10 calls with their results. The person gets three invitations. What do you change?",
      options: ["Your code keeps the last 20 calls", "The prompt says: “Never invite the same person twice”", "Old calls stay, and only old letters are cleared"], ok: 2,
      miss: {
        0: "Then it happens later. After 20 more letters, the invitation is gone from the context again.",
        1: "The model can follow this rule and still invite again. It can’t see that an invitation went out.",
      },
      hint: "What must the model see, so that it does not invite this person again?",
      then: ["The letters are long, and the agent can open them again. The call that sent the invitation is one short line, and it tells the model what is done."],
    },
    /* ---------- 4. a summary ---------- */
    {
      id: "summary", kind: "show", title: "When the messages fill the context",
      keep: "A summary makes room. But a summary of a summary loses what the first one still had.",
      beats: [
        { say: `In a long chat, the messages fill the context, and not the results. Another day, Ana writes: “${ASKED}”\nBefore that, she has 14 questions.`, pic: `Ana’s long chat, 32 messages. The first two: a refund for her lamp, done at once. The third: “${CHAT.first[2]}” Then 14 questions with their answers, such as “${CHAT.asks[0]}” and “${CHAT.asks[1]}”`, panel: scene("contextSummary", 0) },
        { say: "Cut the oldest messages? The new address stands in message 3 of 32, so it would be one of the first to go.\nSo many programs let a model write a summary that takes their place. This is **[[compaction|compaction]]**.", pic: "The 32 messages as a row of small boxes. Message 3 is marked: 14 Rose Street, Porto. The first 8 go to a model with this prompt: “... Write one new summary of both in at most 100 words, so that the assistant can go on with the chat.” One text comes back, and takes their place.", panel: scene("contextSummary", 1) },
        { say: `Our small model did this after 8 messages, in at most 100 words. It begins: “${FIRST} ...”\n**The new address is still there.**`, pic: `Summary 1: “${FIRST} ...” D-67409 and ${NEW} are marked, each with a tick. ${OFF}`, panel: scene("contextSummary", 2) },
        { say: `The chat goes on, and gets too long again. Now the model gets **summary 1 and 8 new messages**, and makes one text from both.\nIt begins: “${SECOND} ...”`, pic: `Summary 1 and the messages 9 to 16 go to the model. Summary 2 comes back: “${CHAT.summaries[1]}” D-67409 and ${NEW} stand under it, each with a cross: not there. ${OFF}`, panel: scene("contextSummary", 3) },
        { say: `The order and the address are gone. The model wrote about the new questions.\nIn 24 chats, the order number was left in **${one.number} after one summary**, in ${two.number} after two, and in ${four.number} after four.`, pic: `Four bars out of 24, the chats in which the number of the open order is left. Summary 1: ${LEFT.plain.map((r) => r.number).join(". Then: ")}. ${OFF}`, panel: scene("contextSummary", 4) },
        { say: `Are 100 words too few? We also let the model write only one summary, from the whole chat, with the same prompt.\nIt kept the number in ${once.number} of 24. So the number got lost **from summary to summary**.`, pic: `Two bars out of 24, for the same 32 messages. Four summaries, one after the other: ${four.number}. One summary of everything: ${once.number}. ${OFF}`, panel: scene("contextSummary", 5) },
      ],
    },
    {
      id: "asksummary", kind: "choice",
      ask: "In a hospital, a model writes a note after each day, from the last note and what is new. Monday’s note says “allergic to penicillin”. The notes of Thursday and Friday don’t. How do you repair Friday’s note?",
      options: ["Let it be twice as long", "Write it from all entries since Monday", "Tell the model to name every allergy"], ok: 1,
      miss: {
        0: "Thursday’s note had lost the allergy already. More words can’t bring back what the model does not read.",
        2: "It can only name what it reads. The allergy is neither in Thursday’s note nor in the new entries.",
      },
      hint: "What does the model read when it writes Friday’s note?",
      then: ["Each note is made from the one before, so a lost fact stays lost. The entries still have it. A summary of all of them can miss it too, so an allergy also needs a place of its own."],
    },
    /* ---------- 5. what the agent does ---------- */
    {
      id: "address", kind: "show", title: "“New address”",
      keep: "When the context lacks a fact, the model can make one up, act on it, and say that all is well.",
      beats: [
        { say: `What does an agent do with such a summary? Back to Ana’s long chat, after four summaries. She writes: “${CHAT.last}”\nHer new address **stands nowhere in the context**.`, pic: `The context: summary 4, “${LAST} ...”, and Ana’s new message: “${CHAT.last}” A dashed frame: new address?`, panel: scene("contextAddress", 0) },
        { say: "A person would ask her. Our model called `change_address(order: \"D-67409\", address: \"New address\")`.\nOur tool takes any text as an address. So the desk now goes **to “New address”**.", pic: `The call comes from the model to your code: change_address(order: "D-67409", address: "New address"). At the left, the shop’s database: D-67409, 1 desk, address: New address. It is marked with a cross. ${OFF}`, panel: scene("contextAddress", 1) },
        { say: `And Ana reads: “${CHAT.lost.answer}”\nNo tool failed, and no rule was broken. **Nobody notices it** until the desk is missing.`, pic: `Ana’s chat: “${CHAT.last}” The answer: “${CHAT.lost.answer}” At the left, the database: address: New address. ${NEW} stands nowhere.`, panel: scene("contextAddress", 2) },
        { say: `We tried ${ACT.full.chats} chats with a new address, with thinking off. With the whole chat, the agent set the right one in **${ACT.full.right} of ${ACT.full.chats}**. After four summaries, it was ${ACT.plain.right} of ${ACT.plain.chats}.\nAll ${ACT.plain.chats} customers read that the address was changed.`, pic: `Two rows of ${ACT.full.chats} squares. The whole chat: ${ACT.full.right} filled. Four summaries: ${ACT.plain.right} filled, ${ACT.plain.chats} with a cross. What the agent set there: ${NEWS} × “New address”, ${OTHERS.map((a) => `1 × “${a}”`).join(", ")}. ${OFF}`, panel: scene("contextAddress", 3) },
        { say: "Why did it not ask? Our system prompt says to do at once what a customer asks for. That may play a part.\nBut with the same prompt and the whole chat, all 8 were right. **The lost words made the difference.**", pic: "The two contexts next to each other. Equal in both: the system prompt, the tools, Ana’s last message. Different: the whole chat with “14 Rose Street, Porto”, or summary 4 without it. This part is marked.", panel: scene("contextAddress", 4) },
      ],
    },
    /* ---------- 6. the own words ---------- */
    {
      id: "words", kind: "show", title: "Keep the customer’s own words",
      keep: "Your code copies the customer’s own words next to the summary. No model writes them anew, so they stay exact.",
      beats: [
        { say: "What Ana wrote was exact, until a model wrote it anew. So her words also go **past the summary**: your code copies each message of the customer, word for word.\nNo model writes this part, so nothing in it can change.", pic: `Your code has the 32 messages. All of them go to the model, for the summary. Ana’s 16 also go straight into the context, past the model. The context at the right, from top to bottom: summary 4, “Customer inquired about spare parts ...” Then, marked: “All messages of the customer until now, word for word: - ${CHAT.first[0]} - ${ASKED} ...” Then her new message: “${CHAT.last}”`, panel: scene("contextWords", 0) },
        { say: `The same ${ACT.copy.chats} chats, the same bad summaries, and thinking off, now with the customer’s own words: **${ACT.copy.right} of ${ACT.copy.chats} right**.\nFor Ana, the model called \`change_address(order: "D-67409", address: "${NEW}")\`.`, pic: `Three rows of ${ACT.copy.chats} squares. The whole chat: ${ACT.full.right} right. Four summaries: ${ACT.plain.right} right. Four summaries and the customer’s own words: ${ACT.copy.right} right. ${OFF}`, panel: scene("contextWords", 1) },
        { say: `Does that still save tokens? On average, the model read ${n(ACT.full.tokens)} tokens with the whole chat, ${n(ACT.plain.tokens)} with the summary, and ${n(ACT.copy.tokens)} with the words next to it.\nWhat a customer writes is short. **The answers are long.**`, pic: `Three bars on one scale, tokens in the first call, average of ${ACT.full.chats} chats: the whole chat ${n(ACT.full.tokens)}, four summaries ${n(ACT.plain.tokens)}, four summaries and the customer’s own words ${n(ACT.copy.tokens)}. Each one holds the same rules and tools.`, panel: scene("contextWords", 2) },
      ],
    },
    {
      id: "askwords", kind: "choice",
      ask: "The context of a repair shop’s agent is full, and a model writes a summary. Which text does your code also copy word for word?",
      options: ["The opening hours, from a page that the agent read", "Three free days, as the agent told the customer", "“Never call me at work”, from the customer"], ok: 2,
      miss: {
        0: "The agent can open this page again at any time.",
        1: "A free day can be booked by now. The agent should ask the calendar again.",
      },
      hint: "Which of the three can nobody look up again?",
      then: ["This wish stands only in the chat. A summary can drop it, or make “call at work” of it."],
    },
    /* ---------- 7. what is done ---------- */
    {
      id: "done", kind: "show", title: "What is done already?",
      keep: "Your code lists what is done, so that the model knows it. To stop a second payment, the tool itself must look first.",
      beats: [
        { say: `Ana’s first message was “${CHAT.first[0]}” This was done at once. In her copied words, it still **reads like an open wish**.\nOnly ${one.done} of our 24 first summaries said that the first action was done.`, pic: `Ana’s copied words: “- ${CHAT.first[0]} - ${ASKED} ...” The first one is marked, with a question mark: done, or not? Under it 24 squares: ${one.done} filled, the summary says that the first action is done. ${24 - one.done} empty, such as “Customer requests a refund for lamp D-48213 (€49.90) ...” ${OFF}`, panel: scene("contextDone", 0) },
        { say: `Your code ran the refund, so it knows. From its trace, it writes **its own list**: “Actions that are done already: ${LIST}”.`, pic: `The trace in your code: refund, D-48213, lamp, 49.9: done. An arrow leads to a new part of the context: “Actions that are done already: - ${LIST}”. Above it stand the summary and the customer’s own words.`, panel: scene("contextDone", 1) },
        { say: `Does it stop a second refund? We gave it to the ${CLEAR.cutdone.runs} runs without their old calls. Before, ${CLEAR.cut.again} had called \`refund\` again. With the list, ${CLEAR.cutdone.again} did.\nBut look at **the amount**.`, pic: `Two rows of ${CLEAR.cut.runs} squares, runs that called refund again. Old calls gone: ${CLEAR.cut.again}. Old calls gone, and the list of what is done: ${CLEAR.cutdone.again}. Under them: refund(order: "D-90122", item: "shelf", amount: ${mia.calls[0]![1].amount}). ${OFF}`, panel: scene("contextDone", 2) },
        { say: `Mia’s list said “${mia.line!.split(" for ")[0]}”, and the model used this amount. It was the right one, so our price rule let it pass.\nIn both runs, **the money went out twice**.`, pic: `Two rows. Mia: list “${mia.line}”, call refund(... amount: ${mia.calls[0]![1].amount}) → “Done. ...”, paid 2 × ${mia.calls[0]![1].amount} euros. Raj: list “${raj.line}”, call refund(... amount: ${raj.calls[0]![1].amount}) → “Done. ...”, paid 2 × ${raj.calls[0]![1].amount} euros. ${OFF}`, panel: scene("contextDone", 3) },
        { say: "A text in the context informs the model, and **a text is no limit**.\nOnly code can stop a second payment. It must look into the database before the money goes out.", pic: "Two ways. The list goes to the model, with the word “informs”, and one more call of refund comes back. In your code, a check with a question mark stands before the money: was this paid already?", panel: scene("contextDone", 4) },
      ],
    },
    {
      id: "askdone", kind: "choice",
      ask: "In a pharmacy, the order tool now looks for an equal order before it sends one. A teammate says: “Then we can drop the list of what is done.” What do you say?",
      options: ["That is true, as no second order can go out now", "Keep it, as the check needs the list", "Keep it, as the model must know what is done"], ok: 2,
      miss: {
        0: "No second order goes out. But the model still can’t see the first one, and may tell the patient that nothing was ordered.",
        1: "The check looks into the database. It works with a list and without one.",
      },
      hint: "Ben’s refund was not paid twice. What did he read?",
      then: ["The two do different work. The check stops a second order, and the list tells the model what to say. In our test without the list and the old calls, all ten customers read something false."],
    },
    /* ---------- 8. the whole picture ---------- */
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "Your code keeps everything, and builds each context from it: old results cleared, the customer’s own words, what is done, and the newest messages.",
      beats: [
        { say: "Your code keeps all messages, calls and results in one list, and **nothing is deleted there**. From it, your code makes the context.\nAs long as everything fits, with the place for the answer, the model reads all of it.", pic: "At the left, your code with Ana’s full list: 32 messages, the calls and the results. An arrow leads to the context, and from there one leads to the model at the right. The context is under the line of the context window, and a part is free for the answer.", panel: scene("contextWhole", 0) },
        { say: "When it is full, **your code first clears** old results of reading. The calls stay, and so do the results of actions.", pic: `Now the context is over the line. Two old pages turn into “${LINE}” The calls stay, and so does the result of the refund.`, panel: scene("contextWhole", 1) },
        { say: "Still full? Then a model writes a summary of the old messages. Next to it, your code puts Ana’s own words and the list of what is done.\nThe newest messages stay as they are.", pic: `The new context, from top to bottom: rules and tools, summary, “${ASKED}”, “Actions that are done already: ...”, the newest messages. It is under the line again.`, panel: scene("contextWhole", 2) },
        { say: `Now the model has what it needs, and calls \`change_address(order: "D-67409", address: "${NEW}")\`.\nThe desk goes to the right street.`, pic: `The call comes back from the model to your code: change_address(order: "D-67409", address: "${NEW}"). Two ticks: Ana’s order, being packed. In the database: D-67409, ${NEW}.`, panel: scene("contextWhole", 3) },
        { say: "And when it is full again? Your code starts **from the full list**, and not from the last context.\nSo Ana’s words are always a copy of what she wrote, and never a copy of a copy.", pic: "Two contexts, one after the other. From the full list, an arrow leads to each of them. The arrow from the first context to the second one has a cross.", panel: scene("contextWhole", 4) },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You know what you can clear, what a summary loses, and what your code must keep.\nNext, you see if a larger window solves it, what clearing costs, and you write the code.",
    },
    /* ---------- 9. why ---------- */
    {
      id: "why", kind: "show", title: "Does a larger window solve it?",
      keep: "When everything fits and you can pay for it, send everything. A larger window moves the limit, and the bill stays.",
      beats: [
        { say: "Some models have a context window of a million tokens. Ana’s chat fits into it hundreds of times.\nSo why not send everything? Often, **that is the right choice**: with the whole chat, our agent had 8 of 8 addresses right.", pic: "Say a window of 1,000,000 tokens as a long bar. Ana’s context with the whole chat is a thin line at its start. Next to it: the whole chat, 8 of 8 right. Settings: thinking off, temperature 0.", panel: scene("contextWhy", 0) },
        { say: "But each step still reads all of it, and you pay for it each time. A long context can also make the answers worse.\nIn one study, all models did better with about 300 tokens than with about 113,000. This is called **[[context-rot|context rot]]**.", pic: "The same questions, with two contexts: about 300 tokens, only what the question needs, and about 113,000 tokens, with much that it does not need. All models did better with the short one.", panel: scene("contextWhy", 1) },
        { say: "Is it better to make a summary early? For two models with a million tokens, a study from 2026 saw no measurable difference between early and late.\nSo a larger window helps: a summary comes later, or never. It **moves the limit**.", pic: "Two windows, a small one and one of 1,000,000 tokens. The same run grows in both. In the small one, it reaches the end after a few steps. In the large one, it reaches it much later.", panel: scene("contextWhy", 2) },
        { say: "You don’t have to write the clearing yourself. Anthropic’s API and LangChain can do it: from 100,000 tokens on, and the last 3 results stay.\nBut both clear **the result of a refund too**, until you name this tool as an exception.", pic: "A table with two rows. Anthropic’s API: clears from 100,000 input tokens, keeps 3, exceptions: exclude_tools, empty. LangChain: 100,000, 3, exclude_tools, empty. The empty lists are marked. Under it: exclude_tools: [\"refund\", \"cancel_order\", \"change_address\"].", panel: scene("contextWhy", 3) },
        { say: "And the own words? Codex, OpenAI’s agent for code, keeps what its user wrote **word for word next to the summary**, the newest first, up to 20,000 tokens.\nClaude Code reads the file with your rules from the disk again.", pic: "After a summary. Codex: the summary, and the user’s own messages, up to 20,000 tokens. Claude Code: the summary, and the file CLAUDE.md, read again from the disk.", panel: scene("contextWhy", 4) },
      ],
    },
    /* ---------- 10. by hand ---------- */
    {
      id: "hand", kind: "show", title: "When is the window full?",
      keep: `Each cleared result gives back ${HAND.round - HAND.short} tokens. The calls and the short lines stay, so the context grows on, only slower.`,
      beats: [
        { say: `Say the window has ${n(HAND.window)} tokens. The rules take ${HAND.rules}, the tools ${n(HAND.tools)}, and the answer needs ${n(HAND.answer)}. What is left for calls and results?\n${n(HAND.window)} − ${HAND.rules} − ${n(HAND.tools)} − ${n(HAND.answer)} = ${n(HAND.room)}`, pic: `A bar of ${n(HAND.window)} tokens: rules ${HAND.rules}, tools ${n(HAND.tools)}, a dashed part for the answer ${n(HAND.answer)}, and ${n(HAND.room)} that are free.`, panel: scene("contextHand", 0) },
        { say: `Each call with its result takes ${HAND.round} tokens. How many fit?\n${n(HAND.room)} ÷ ${HAND.round} = ${(HAND.room / HAND.round).toFixed(2)}\nSo ${HAND.fit} fit, and **the eighth does not**.`, pic: `The same bar, now with ${HAND.fit} blocks of ${HAND.round} tokens in the free part. The eighth block goes over the end of the window, and has a cross.`, panel: scene("contextHand", 1) },
        { say: `Now your code clears. The last ${HAND.keep} stay whole. Each older call keeps one short line, together say ${HAND.short} tokens. After 10 calls:\n${n(HAND.rules + HAND.tools + HAND.answer)} + ${HAND.keep} × ${HAND.round} + 7 × ${HAND.short} = ${n(HAND.ten)}\nWithout clearing, it would be ${n(HAND.tenWhole)}, and that does not fit.`, pic: `Two bars after 10 calls, with the line of the window at ${n(HAND.window)}. Without clearing: ${n(HAND.tenWhole)}, over the line. With clearing: ${n(HAND.ten)}, made of ${n(HAND.rules + HAND.tools + HAND.answer)} for rules, tools and answer, 3 blocks of ${HAND.round} and 7 thin ones of ${HAND.short}.`, panel: scene("contextHand", 2) },
      ],
    },
    {
      id: "askhand", kind: "number",
      ask: `The run goes on to 30 calls. The last 3 stay whole with ${HAND.round} tokens each, and each older one takes ${HAND.short}. How many tokens does the next step need, with the ${n(HAND.rules + HAND.tools + HAND.answer)} for rules, tools and answer?`,
      value: HAND.thirty, tolerance: 0, unit: "tokens",
      hint: "3 of the 30 calls are whole. How many are older?",
      then: [`${n(HAND.rules + HAND.tools + HAND.answer)} + 3 × ${HAND.round} + 27 × ${HAND.short} = ${n(HAND.thirty)} tokens. Without clearing, it would be ${n(HAND.thirtyWhole)}. But the short lines add up too: ${HAND.last} calls fit, and one more does not. Then you need a summary.`],
    },
    /* ---------- 11. the cache ---------- */
    {
      id: "cache", kind: "show", title: "Clear seldom, and much",
      keep: "With a prompt cache, each clearing makes the next step cost more. So wait until it is needed, and then clear much at once.",
      beats: [
        { say: "Should your code clear before each step, so that the context is always small?\nThink of [[prompt-caching|prompt caching]]: only a start that is **equal to the last call** is cheap. A cleared result changes the text, and all after it is new.", pic: "The contexts of step 9 and step 10. They are equal up to one result, which is cleared in step 10. Before this place: from the cache. After it: all new, and marked.", panel: scene("contextCache", 0) },
        { say: `Take the numbers from before, and 30 steps. Say writing to the cache costs 1.25 times the normal price, and reading from it 0.1 times.\nNever clear: ${n(LONG.never.cost)} tokens at the normal price. Clear before each step: **${n(LONG.each.cost)}**.`, pic: `Two bars on one scale, 30 steps with a cache, in tokens at the normal price. Never clear: ${n(LONG.never.cost)}, which needs a larger window. Clear before each step: ${n(LONG.each.cost)}, cleared ${LONG.each.times} times.`, panel: scene("contextCache", 1) },
        { say: `Now your code clears only when the ${n(HAND.window)} are full. That happens ${LONG.over.times} times in these 30 steps, and it costs ${n(LONG.over.cost)}.\nSo with a cache, clear **seldom, and much at once**. Without one, clearing before each step costs least.`, pic: `A table for 30 steps, with a cache and without one. Never clear: ${n(LONG.never.cost)} and ${n(LONG.never.tokens)}. Before each step: ${n(LONG.each.cost)} and ${n(LONG.each.tokens)}. When it is full: ${n(LONG.over.cost)} and ${n(LONG.over.tokens)}. The lowest number of each column is marked.`, panel: scene("contextCache", 2) },
      ],
    },
    {
      id: "askcache", kind: "choice",
      ask: "Your agent makes about 6 steps, and they fill 5% of the window. A prompt cache is on. A teammate wants to clear old results before each step. What do you say?",
      options: ["Yes, as fewer tokens always cost less", "No, as nothing is full and the cache helps", "Yes, as long as the last three results stay"], ok: 1,
      miss: {
        0: "The steps read fewer tokens, but more of them at the full price. With a cache, this can cost more.",
        2: "That is a good number to keep. Each clearing still changes the text, and the cache starts anew after it.",
      },
      hint: "What does each clearing do to the start that is equal to the last call?",
      then: ["Clear when there is a reason: the window gets full, or the answers get worse. In a short run, neither happens."],
    },
    /* ---------- 12. the wish ---------- */
    {
      id: "wish", kind: "show", title: "The wish turns around",
      keep: "The number can be right, and the wish wrong. This can happen in the first summary already.",
      beats: [
        { say: `A wish is harder to keep than a number. In another chat, Ana wrote: “${KEEPS}”\nWhat does one summary make of it?`, pic: `Ana’s message: “${KEEPS}” An arrow leads to a dashed frame: summary 1?`, panel: scene("contextWish", 0) },
        { say: `It says: “... ${TURNED} ...” The number is right, and it even names the headphones.\nBut now the text asks for the refund that Ana did not want. **It says the opposite.**`, pic: `The two texts, one above the other. Ana: “... but never for order D-21673: I keep the headphones.” Summary 1: “... ${TURNED} ...” “never for” and “refund for” are marked, and the second one has a cross. ${OFF}`, panel: scene("contextWish", 1) },
        { say: `We had ${except.chats} chats with a wish of this kind: everything back, but not this order. After one summary, **none of the ${except.chats} was right**.\n${except.turned} named the kept order, or another wrong one, for the refund. The last one lost the wish.`, pic: `${except.chats} squares, one for each chat. ${except.turned} have a cross: the wrong order for the refund. 1 is a dashed frame: the wish is lost. ${OFF}`, panel: scene("contextWish", 2) },
        { say: `In all 24 chats, the exact wish was left in ${one.wish} after one summary, in ${two.wish} after two, and then in none. The single summary of the whole chat kept ${once.wish}.\nSo a wish suffers from **both: length, and more summaries**.`, pic: `Bars out of 24, the chats in which the exact wish is left. Summary 1: ${LEFT.plain.map((r) => r.wish).join(". Then: ")}. One summary of everything: ${once.wish}. The ${one.wish} by kind, 8 chats each: a part of an order ${half.wish}, all but one order ${except.wish}, a new address ${moved.wish}. ${OFF}`, panel: scene("contextWish", 3) },
      ],
    },
    {
      id: "askwish", kind: "choice",
      ask: "A caterer’s agent makes summaries of its chats. A guest wrote: “Any cake is fine, but nothing with nuts.” Your test looks for the word “nuts” in the summary, and finds it. What do you know now?",
      options: ["That the guest’s wish is still there", "That this word is left, and no more", "That the summary was long enough"], ok: 1,
      miss: {
        0: "“The guest asks for a cake with nuts” has this word too, and your test would pass it.",
        2: "A longer summary can turn the wish around as well. The word does not tell you that.",
      },
      hint: "Which false summary would also pass this test?",
      then: ["A word can stand in a sentence that says the opposite. So a search for a word can’t check a wish. Somebody must read the sentence, or you keep the guest’s own one."],
    },
    /* ---------- 13. where it breaks ---------- */
    {
      id: "fields", kind: "show", title: "Can the model keep it itself?",
      keep: "After the first form, nearly all numbers are there. Three more forms follow.",
      beats: [
        { say: `Must your code copy the words? You can also ask the model: “${KEEP_ALL}”\nWith this sentence in the prompt, ${LEFT.keep[3]!.wish} of ${LEFT.keep[3]!.chats} wishes were left after four summaries. Without it, none of these ${FEW[3]!.chats}.`, pic: `The prompt for the summary, with the new sentence marked. Under it two bars out of ${FEW[3]!.chats}, wishes left after four summaries: without the sentence ${FEW[3]!.wish}, with it ${LEFT.keep[3]!.wish}. ${OFF}`, panel: scene("contextFields", 0) },
        { say: `That helped. The summaries also got longer, ${WORDS.keep} words in place of ${WORDS.plain}, so this can be a reason too.\nAnd still, **${LEFT.keep[3]!.chats - LEFT.keep[3]!.wish} of ${LEFT.keep[3]!.chats} wishes got lost**. Is a form safer?`, pic: `12 squares: ${LEFT.keep[3]!.wish} filled, the wish is left. ${LEFT.keep[3]!.chats - LEFT.keep[3]!.wish} empty: lost. Under them an empty form: order, wishes, done, summary.`, panel: scene("contextFields", 1) },
        { say: `So the model fills in a form with fields, as in the lesson on structured output. Each time, it gets the last form and 8 new messages, and writes a new one.\nIn the first form, the order number stood in ${LEFT.fields[0]!.number} of ${LEFT.fields[0]!.chats} chats.`, pic: `The form as JSON: { "order": ..., "wishes": [...], "done": [...], "summary": ... } Four forms, one after the other, each made from the one before and 8 new messages. Form 1: the number is somewhere in it in ${LEFT.fields[0]!.number} of ${LEFT.fields[0]!.chats}. Form 4: a question mark. ${OFF}`, panel: scene("contextFields", 2) },
      ],
    },
    {
      id: "guessfields", kind: "choice", guess: true,
      ask: `In how many of the ${LEFT.fields[3]!.chats} chats was the order number left in the fourth form?`,
      options: ["In 17", "In 3", "In 10"], ok: 1, miss: {},
      hint: "Who writes what stands in the fields, and from what?",
      then: [`In ${LEFT.fields[3]!.number} of ${LEFT.fields[3]!.chats}. A form with fields lost the number nearly as often as the plain summary.`],
    },
    {
      id: "form", kind: "show", title: "A form is filled in anew each time",
      keep: "A form keeps the names of the fields, and not what stands in them. So the model writes the summary, and your code copies the words.",
      beats: [
        { say: `In one chat, Ben wanted the money for one chair. The first form said: “${FORMS[0]!.wishes[1]}”. The second form said: “${FORMS[1]!.wishes[0]}”.\nBen’s new question **took the place of the wish**.`, pic: `The field wishes in two forms. Form 1: ${JSON.stringify(FORMS[0]!.wishes)}. Form 2: ${JSON.stringify(FORMS[1]!.wishes)}. The wish for the chair is marked in form 1, and gone in form 2. ${OFF}`, panel: scene("contextFields", 3) },
        { say: "A schema keeps the names of the fields. What stands in them comes from a model, and it writes all of it anew each time.\nSo letting a model fill in fields is not enough. **Code copies the words.**", pic: "Two ways from Ana’s message to context 4. Through four forms: each one is written by a model, and the message gets lost on the way. Through your code: one copy, and it arrives as it was.", panel: scene("contextFields", 4) },
        { say: "Our model is small. But in a study from 2026, a much larger one was told: “don’t act until I tell you to.” Before the summary, it deleted no email.\nAfter it, it deleted some in **30 of 100 runs**.", pic: "Two rows of 100 squares: runs in which the agent deleted emails without a yes. Before the summary: 0. After it: 30. In 28 of these 30, the summary had lost the sentence. The model: gpt-oss-120b.", panel: scene("contextFields", 5) },
        { say: `Is copying always enough? With thinking on, we tried ${ACT["copydone-think"].chats} chats with a new address. Four summaries alone: ${ACT["plain-think"].right} right. With the own words and the list: ${ACT["copydone-think"].right}.\nThe fourth run read the new address, and set the old one. So words are **no guarantee**.`, pic: `Three rows of ${ACT["copydone-think"].chats} squares. The whole chat: ${ACT["full-think"].right} right. Four summaries: ${ACT["plain-think"].right} right, 3 set the old address again and 1 “New address”. Four summaries, the customer’s own words and the list: ${ACT["copydone-think"].right} right, and 1 with the old address. ${ON}`, panel: scene("contextFields", 6) },
      ],
    },
    /* ---------- 14. less comes in ---------- */
    {
      id: "demand", kind: "show", title: "Let less come in",
      keep: "What never comes in needs no clearing. Give the model names, and let it open what it needs.",
      beats: [
        { say: `So far, you took text out. It is better when it never comes in. Our shop has ${SIZES.pages} pages, together about ${n(Math.round(SIZES.all / 100) * 100)} tokens.\nThe agent sees five titles from \`search_help\`, and then opens one page of about ${SIZES.page} tokens.`, pic: `At the left, ${SIZES.pages} pages, about ${n(Math.round(SIZES.all / 100) * 100)} tokens. search_help lets five titles into the context, and read_page lets in one page of about ${SIZES.page} tokens. All others stay outside.`, panel: scene("contextDemand", 0) },
        { say: "This is **[[load-on-demand|loading on demand]]**: the context holds names, and the model opens what it needs. [[tool-search|Tool search]] does the same with the definitions of tools.\nThe price is a step more, and the model can open the wrong page.", pic: "Two rows with the same form. Pages: titles in the context, and one page is opened. Tools: say 60 tools outside, one tool that searches them, and two definitions come in.", panel: scene("contextDemand", 1) },
        { say: "And what the agent finds out itself? It can write **[[notes|notes]]** into a file, and open them later, also in the next chat.\nBut a model writes these notes. So what must stay exact is still copied by your code.", pic: "The agent writes a note into a file outside the context: say “Parcels: up to 30 kg.” Ten steps later, it opens this file again. The customer’s own words go into the context on the way from your code.", panel: scene("contextDemand", 2) },
      ],
    },
    /* ---------- 15. the build ---------- */
    {
      id: "build", kind: "build", title: "Build the context for each step", keep: "You wrote the code that clears old results, copies the customer’s words, never cuts a call from its result, and builds each context from the full list.",
      task: [
        "`clear_old(messages, keep)` puts one short line in place of old results of tools that only read. The last `keep` results and all results of actions stay. `results_in` and `without` are there.",
        "`own_words(messages)` gives back the texts that the customer wrote, word for word. Results of tools have the role `user` too, and `is_result` finds them.",
        "`safe_start(messages, place)` goes on from `place` until the first message is no result.",
        "`new_context(messages, trace, window, keep)` gives back one note from `facts`, and then the newest messages that fit. `first_that_fits` finds where they begin.",
        "`next_context(everything, context, trace, window, keep)` leaves the context as it is when it fits. When it is `full`, it clears. When that is not enough, it builds a new one from `everything`.",
      ],
      given: GIVEN,
      data: ["context_shop"],
      parts: [
        {
          title: "Clear old results of reading",
          say: "`results` holds the id and the tool of each result, the oldest first. `newer` is the number of results that came after this one, and `keep` is how many of the newest stay. `only_reads` is true for a tool that changes nothing. Which results does your code clear?",
          code: CLEAR_OLD,
          fill: [GAPS[0]],
          python: [
            { code: "for place, (call_id, name) in enumerate(results):", means: "This goes through the results and counts them. `place` is 0 for the first one." },
            { code: "old.append(call_id)", means: "This adds one id at the end of the list." },
          ],
          tests: [TEST.hand, TEST.last, TEST.action, TEST.none],
          hint: "With `keep` 1, only the newest result stays. How many results are newer than the one before it? And what else must be true?",
        },
        {
          title: "Find the customer’s own words",
          say: "Your code copies what the customer wrote. But a result of a tool also has the role `user`, because it comes from your side. So a page would count as the words of the customer. `is_result(message)` is true for a message with results. Which messages did the customer write?",
          code: OWN,
          fill: [GAPS[1]],
          tests: [TEST.words, TEST.assistant, TEST.pages],
          hint: "Two things must be true: the message comes from the user, and it holds no results. `not x` turns true into false.",
        },
        {
          title: "Never cut a call from its result",
          say: "A new context keeps only the newest messages, and `place` says where they begin. When the first one is a result, its call is gone, and the API answers with an error. Then your code goes one message further. When must it go on?",
          code: SAFE,
          fill: [GAPS[2]],
          python: [{ code: "while place < len(messages) and", means: "This repeats the next line as long as both things are true. The first one stops it at the end of the list." }],
          tests: [TEST.cut, TEST.good, TEST.user, TEST.end],
          hint: "`messages[place]` is the message that would stand first. Which kind of message can’t stand there?",
        },
        {
          title: "Build it from everything",
          say: "`everything` is the full list, and nobody deletes anything there. `context` is what the model reads. When it is full, your code clears. When it is still full, it builds a new context: a note with the words and the actions, and the newest messages. From what does it build it, so that nothing gets lost the next time?",
          code: NEXT,
          fill: [GAPS[3]],
          python: [{ code: "[note] + messages[place:]", means: "This makes one list: the note, and then all messages from `place` to the end." }],
          tests: [TEST.fits, TEST.enough, TEST.three, TEST.pair, TEST.copy, TEST.whole, TEST.small, TEST.person],
          hint: "The last context can hold a note already. What becomes of the words in it, when the next note is made from it?",
        },
      ],
      play: `def show(name, end):
    print(name, "->", end[1], "steps,", end[2], "euros went back")

show("a large window     ", run(QUESTION, "C-101", 8000, 3))
show("oldest calls cut   ", cut_oldest(QUESTION, "C-101", 1700))
show("your context       ", run(QUESTION, "C-101", 1700, 1))`,
      tries: {
        say: "Try another line. A press puts it last and runs it. The four functions take any messages.",
        miss: "The stand-in for the model knows only Ana’s request, which stands in `QUESTION`.",
        lines: [
          { name: "build each context from the last one", code: `context = [ask("Refund one chair. I keep the other one.")]\nfor time in range(2):\n    context = new_context(context, [], 8000, 3)\n    print(context[0]["content"])` },
          { name: "a window that is too small", code: `print(run(QUESTION, "C-101", 1450, 1))` },
        ],
      },
      starter: `def clear_old(messages, keep):
    # one short line for each old result of reading. The newest ones and all results of actions stay
    return messages

def own_words(messages):
    # the texts of the customer, and no results of tools
    return []

def safe_start(messages, place):
    # go on until the first message is no result
    return place

def new_context(messages, trace, window, keep):
    # the note, and then the newest messages that fit
    return messages

def next_context(everything, context, trace, window, keep):
    # full? Clear. Still full? Build a new context from everything
    return context
`,
      tests: Object.values(TEST),
      hints: [
        "Clear a result only when its tool reads, and when enough newer results are there. Look at the role of a message, and at `is_result`.",
        "Look at the size before you change anything. Clear first. Build a new context only when it is still full.",
        "`only_reads and newer >= keep`, `from_user and not is_result(message)`, `is_result(messages[place])` and `everything`.",
      ],
      solution: [CLEAR_OLD, OWN, SAFE, NEXT].map((code, i) => code.replace("___", GAPS[i]!)).join("\n"),
      then: [
        "In the same small window, 99.8 euros went back when the oldest calls were cut, and 49.9 with your context. What made the difference?",
        "The refund was one of the oldest calls. Without it, the stand-in could not see that it was done, and did it again. This stand-in always does that. Our real model did it in 7 of 10 runs.",
        "Here, no model writes a summary: the note takes its place. And the note only informs. With such a list, our real model still paid twice in 2 of 10 runs. So a real shop also looks for the first refund in its database, and asks a person before money moves. In a very long chat, the customer’s own words fill the window too, so keep the newest ones.",
      ],
    },
  ],
  links: [
    { title: "Explore the context window", from: "Claude Code docs", url: "https://code.claude.com/docs/en/context-window", type: "Docs", level: "Easy", length: "10 min", why: "A whole run of a ready agent, with what each step adds to the context.", part: "The timeline and “What survives compaction”", ask: "What is still there after a summary, and what is read again from the disk?" },
    { title: "How Long Contexts Fail", from: "Drew Breunig", url: "https://www.dbreunig.com/2025/06/22/how-contexts-fail-and-how-to-fix-them.html", type: "Article", level: "Medium", length: "10 min", why: "Four ways in which a long context does harm, each with an example.", part: "The whole article", ask: "What happens when a false sentence stands in the context for many steps?" },
    { title: "Effective context engineering for AI agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", type: "Article", level: "Medium", length: "20 min", why: "Summaries, notes and several agents, and when each one fits.", part: "“Context engineering for long-horizon tasks”", ask: "For which task do you take notes, and not a summary?" },
    { title: "Lost in Context Compaction", from: "a paper from 2026", url: "https://arxiv.org/abs/2608.11242", type: "Paper", level: "Hard", length: "20 min", why: "The test with the deleted emails in full, and how often summaries of large models lose a wish.", part: "Sections 1, 2 and 5.1", ask: "How many wishes are left when each one is kept next to the summary?" },
  ],
  sources: [
    { title: "Effective context engineering for AI agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", year: 2025, backs: "The names context engineering and compaction. Clearing tool results is the lightest way." },
    { title: "Context editing", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/build-with-claude/context-editing", year: 2026, backs: "Clears from 100,000 tokens, keeps 3 results and all calls, has no exception until you name one, and breaks the prompt cache." },
    { title: "Context Rot", from: "Chroma", url: "https://www.trychroma.com/research/context-rot", year: 2025, backs: "All models did better with about 300 tokens than with about 113,000." },
    { title: "Benchmarks Are Surprisingly Compaction-Friendly", from: "arXiv 2610.31778", url: "https://arxiv.org/abs/2610.31778", year: 2026, backs: "For two models with a window of a million tokens, early and late summaries made no measurable difference." },
    { title: "When LLM Systems Drop Side Constraints", from: "arXiv 2608.11242", url: "https://arxiv.org/abs/2608.11242", year: 2026, backs: "Emails deleted without a yes in 30 of 100 runs after a summary, and in none before it." },
    { title: "compact.rs", from: "OpenAI Codex", url: "https://github.com/openai/codex/blob/main/codex-rs/core/src/compact.rs", year: 2026, backs: "Keeps the user’s own messages next to the summary, up to 20,000 tokens." },
  ],
};
