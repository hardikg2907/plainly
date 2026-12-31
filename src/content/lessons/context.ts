import type { Lesson } from "../types";
import { scene } from "./scene";
import { ACT, AGAIN, BILL, CHAT, CLEAR, FIRST_DONE, FORM, GONE, HAND, MESSAGE, NUMBER, ONCE, PAID, PROMPT, SIZES, SUMMARY_READS, TITLE, TURNED, WISH, WORDS } from "../../lesson/scenes/context.data";

const n = (x: number) => x.toLocaleString("en-US");
const OFF = "Thinking off, temperature 0.", ON = "Thinking on, temperature 0.";
const LINE = "[Old tool result cleared]";
/** Until the first stop of a text that a model wrote. */
const begin = (text: string, end: string) => text.slice(0, text.indexOf(end) + end.length);
const NEW = "14 Rose Street, Porto";
const FIRST = begin(CHAT.summaries[0], NEW), SECOND = begin(CHAT.summaries[1], "guarantee"), LAST = begin(CHAT.summaries[2], "breaks.");
const ASKED = CHAT.first[2]!.split(" Before you")[0]!, KEEPS = WISH.first[2]!.split(" Before you")[0]!, TURNEDTEXT = "refund for D-21673 (headphones kept).";
const LIST = "refund of 49.9 euros for the lamp in order D-48213";
const NEWS = ACT.plain.addresses.filter((a) => a === "New address").length, OTHERS = [...new Set(ACT.plain.addresses.filter((a) => a !== "New address"))];
const BEN = AGAIN.answer, KEEP_ALL = PROMPT.keep.slice(PROMPT.plain.length + 1);
const [mia, raj] = PAID as [typeof PAID[0], typeof PAID[0]];
const form = FORM.left[3]!, thinkOwn = ACT["copydone-think"], keepIt = BILL.never.seventh, clearIt = BILL.each.seventh;
const START = HAND.rules + HAND.tools, FIXED = START + HAND.answer, RESULTS = 30 * HAND.round;
const READS = Math.round(SUMMARY_READS / 100) * 100, ALL = n(Math.round(SIZES.all / 100) * 100);

const GIVEN = `import json

ORDERS, TITLES, PAGES = context_shop["orders"], context_shop["titles"], context_shop["pages"]
# These tools change something in the shop. All others only read.
ACTIONS = ["cancel_order", "change_address", "refund"]
# The tokens of the rules and of the tool definitions in each call, and the place that stays free for the answer.
RULES, TOOLS, MAX_OUTPUT = 500, 1000, 1000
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
    if name not in ["get_order", "refund"]:
        return "There is no tool " + name + " in this shop.", "no"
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
    actions = {"done": [], "no answer": [], "no": []}
    for name, values, state in trace:
        if name in ACTIONS:
            actions[state].append(name + " " + " ".join(str(v) for v in values.values()))
    text = "The customer wrote (the newest wish counts): " + " | ".join(words) + " Actions that are done already: " + (", ".join(actions["done"]) or "none")
    return ask(text + (" Not known: " + ", ".join(actions["no answer"]) if actions["no answer"] else ""))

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

def new_context(messages, trace, window, keep):
    """One note, and then the newest messages that fit. It uses three of your functions."""
    note = facts(own_words(messages), trace)
    room = window - RULES - TOOLS - MAX_OUTPUT - size_of(note)
    messages = clear_old(messages, keep)
    # half of the room stays free for the next steps
    place = safe_start(messages, first_that_fits(messages, room // 2))
    return [note] + messages[place:]

# ----- a run -----
def run(question, customer, window, keep):
    """The loop. It asks for the next context before each call to the model, and gives back the answer, the steps and the money."""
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

# ----- a stand-in for the model. You don’t need to read it -----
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
    noted = any("refund D-48213 lamp 49.9" in str(message["content"]) for message in messages if message["role"] == "user")
    place = max([PLAN.index(call) + 1 for call in calls], default=0)
    if place > 1 and REFUND not in calls and not noted:
        return REFUND, ""
    if place == 1 and noted:
        place = 2
    return (PLAN[place], "") if place < len(PLAN) else (None, "The lamp is refunded, and here are your four answers.")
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
const NEXT = `def next_context(everything, context, trace, window, keep):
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
const TALK = `chat(${WANT}, [('read_page', {'page': 'a'}, 'Refund both chairs.')]) + [{'role': 'assistant', 'content': 'Ask me.'}, ask('How long is the guarantee?')]`;
/** Pages: a call with 4 tokens, and a result with 96. The question is message 0, and a call stands at each odd place. */
const reads = (question: string, pages: number) => `chat(${question}, [('read_page', {'page': str(n)}, str(n) + ' word' * 70) for n in range(${pages})])`;
const TEN = reads("'Hello'", 10), TWELVE = reads(WANT, 12), SECONDASK = "[ask('How long is the guarantee?')]";
/** After two of the twelve pages, the customer writes again. */
const LONG_CHAT = `(${TWELVE}[:5] + ${SECONDASK} + ${TWELVE}[5:])`;
const PAY = "('refund', {'order': 'D-48213', 'item': 'lamp', 'amount': 49.9}, 'done')";
const END = "'The lamp is refunded, and here are your four answers.'";
const TEST = {
  hand: { why: "As by hand: 10 calls, and the last 3 results stay. So 7 are cleared", call: `result_texts(clear_old(${TEN}, 3)).count('${LINE}')`, want: "7" },
  last: { why: "Only the newest result stays", call: `result_texts(clear_old(chat('Hello', ${THREE}), 1))`, want: `['${LINE}', '${LINE}', 'page b b b']` },
  action: { why: "The result of the refund stays, although it is old", call: `result_texts(clear_old(chat('Hello', ${MIX}), 3))`, want: `['${LINE}', 'Done. 49.9 euros back', 'titles a a a', 'page a a a', 'page b b b']` },
  none: { why: "No tool was called yet", call: "clear_old([ask('Hello')], 3)", want: "[{'role': 'user', 'content': 'Hello'}]" },
  words: { why: "Both messages of the customer, word for word. The page and the assistant stay out", call: `own_words(${TALK})`, want: "['Refund one chair. I keep the other one.', 'How long is the guarantee?']" },
  assistant: { why: "Only the assistant wrote", call: "own_words([{'role': 'assistant', 'content': 'Hello! How can I help you?'}])", want: "[]" },
  pages: { why: "The customer wrote once, and then ten pages were read", call: `own_words(${TEN})`, want: "['Hello']" },
  cut: { why: "Message 2 is a result, and its call is message 1. So start at 3", call: `safe_start(${TEN}, 2)`, want: "3" },
  good: { why: "Message 3 is a call, and its result comes after it", call: `safe_start(${TEN}, 3)`, want: "3" },
  user: { why: "Message 4 is a new message of the customer, so it can stand first", call: `safe_start(${TALK}, 4)`, want: "4" },
  end: { why: "The last message is a result, and nothing comes after it", call: `safe_start(${TEN}, 20)`, want: "21" },
  fits: { why: "There is room, so nothing changes, and the prompt cache still helps", call: `next_context(${TEN}, ${TEN}, [], 8000, 3) == ${TEN}`, want: "True" },
  enough: { why: "It is full, and clearing is enough: all 21 messages are still there", call: `len(next_context(${TEN}, ${TEN}, [], 2950, 1))`, want: "21" },
  half: { why: "A new context: the note, and the newest pages that fit into half of the room", call: `result_texts(next_context(${TEN}, ${TEN}, [], 2919, 4))`, want: "['8 word word word', '9 word word word']" },
  pair: { why: "One token less: the result of page 8 fits, and its call does not. So both stay out", call: `result_texts(next_context(${TEN}, ${TEN}, [], 2917, 4))`, want: "['9 word word word']" },
  copy: { why: "The last context begins with a note, and the second message of the customer is no longer in it. Both messages stand in the new note, once and as they were", call: `next_context(${LONG_CHAT}, [facts([${WANT}], [])] + ${LONG_CHAT}[14:], [${PAY}], 2900, 4)[0]['content']`, want: "'The customer wrote (the newest wish counts): Refund one chair. I keep the other one. | How long is the guarantee? Actions that are done already: refund D-48213 lamp 49.9'" },
  whole: { why: "A whole run in a small window: one refund, and all four answers", call: "run(QUESTION, 'C-101', 2800, 1)", want: `(${END}, 11, 49.9)` },
  small: { why: "A smaller window needs new contexts too, and there is still one refund", call: "run(QUESTION, 'C-101', 2720, 3)", want: `(${END}, 11, 49.9)` },
  person: { why: "This window is much too small, so a person takes over", call: "run(QUESTION, 'C-101', 2550, 1)[0]", want: "'person'" },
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
        { say: "Each step of an agent reads everything before it again, so you gave each run a budget in tokens.\nBut when it is used up, the customer has no answer. Can a long run **read less**?", pic: "Say a budget of 12,000 tokens for one run, as a bar. The steps 1 to 5 are its parts, each longer than the one before. Step 6 would go over the end of the budget, so it has a cross. The answer to the customer is a dashed frame with a question mark.", panel: scene("contextProblem", 0) },
        { say: `Take one message of Ana: “${MESSAGE}”\nIt needs six tool calls.`, pic: "Ana’s chat with her message. Next to it the six calls. 1: get_order(order: \"D-48213\"). 2: refund(order: \"D-48213\", item: \"lamp\", amount: 49.9). 3: search_help(query: \"parcel size\"). 4: read_page(page: \"parcel-size\"). 5: search_help(query: \"countries delivery\"). 6: read_page(page: \"countries\").", panel: scene("contextProblem", 1) },
        { say: "After them, the model reads the system prompt, the tool definitions, her message, and each call with its result.\nEverything that a model reads in one call is its **[[context|context]]**.", pic: "The context as one stack, on its way from your code to the model. From top to bottom: system prompt, tool definitions, Ana’s message, then six calls, each with its result.", panel: scene("contextProblem", 2) },
        { say: `Which part grows? Rules and tools stay the same, say ${n(START)} tokens. Each call with its result adds, say, ${HAND.round}.\nSay a longer run makes 30 calls. Then calls and results have **${n(RESULTS)} of ${n(START + RESULTS)} tokens**.`, pic: `Two stacks on one scale. After 3 calls: ${n(START)} tokens for rules and tools, and ${n(3 * HAND.round)} for calls and results. After 30 calls: ${n(START)}, and ${n(RESULTS)}.`, panel: scene("contextProblem", 3) },
        { say: "Who decides what stays? Your code, as it builds the context anew for each step.\nTo choose what the model reads is called **[[context-engineering|context engineering]]**. So what goes first?", pic: "At the left, your code. It sends the context to the model. Three parts have a question mark: the system prompt, a call, a result. Which one goes?", panel: scene("contextProblem", 4) },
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
        { say: "Start with the largest part, the old results. In step 3, Ana’s agent got the title of a page. In step 4, it opened this page.\nNobody needs the title now, and **each later step reads it again**.", pic: "The stack of Ana’s run. The result of call 3 is marked: the title “Parcel size limits”. Under it call 4, read_page(page: \"parcel-size\"). An arrow leads from the result to step 7, step 8 and step 9: each one reads the title.", panel: scene("contextClear", 0) },
        { say: `So your code puts one short line in place of such a result: \`${LINE}\`. The call stays, and the model can search again.\nThis is **[[clearing|clearing tool results]]**.`, pic: `The same call, before and after. Before: search_help(query: "parcel size") → ${TITLE} After: search_help(query: "parcel size") → ${LINE}`, panel: scene("contextClear", 1) },
        { say: "Your check for equal calls must know this. When your code clears a result, it also forgets this call in the check.\nElse the second look ends the run.", pic: `The call search_help(query: "parcel size") stays in the context, with ${LINE} Under it the list of your check for equal calls: this call is struck through, and forgotten.`, panel: scene("contextClear", 4) },
        { say: "The newest results stay, as the model works with them now, say the last three.\nOf the older ones, those of `get_order` and `search_help` are cleared. The one of **the refund stays**. Why?", pic: `The stack of Ana’s run with its six calls. The results of the calls 1 and 3 say ${LINE} The result of call 2 stays: “Done. 49.9 euros ...” The results of the calls 4 to 6 stay too: the last three.`, panel: scene("contextClear", 2) },
        { say: "You can open a page again, but `get_order` shows no refund. And after clearing, “Done.” and “Not allowed: ...” would be the same short line.\nSo **results of actions stay**.", pic: `Say two refunds, one with “Done. ...” and one with “Not allowed: ...”. An arrow leads from each to the same line: ${LINE} Did it work? A question mark. Under it get_order(order: "D-48213") → delivered, 1 lamp, 49.9 euros: get_order does not give back refunds.`, panel: scene("contextClear", 3) },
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
      keep: "What does the model still know when its old calls are gone?",
      beats: [
        { say: "A cleared result still leaves its call and one short line, and these add up too.\nSo why not **take out the old calls as well**? The model works with the newest ones.", pic: "Ana’s run. The calls 1 to 3 and their results are dashed frames: gone. The calls 4 to 6 stay, each with its result.", panel: scene("contextCalls", 0) },
        { say: `We tried it with ${CLEAR.cut.runs} requests like Ana’s. Each one asks for a refund and two facts.\nSix calls were made already, and the refund was done. Then our small model went on, once with each of three contexts.`, pic: "Three contexts for the same request. A, everything: six calls with six results. B, old results cleared: six calls, and only the last three results. C, old calls gone: only the last three calls with their results.", panel: scene("contextCalls", 1) },
        { say: "With A, everything, no run asked for the refund again. With B, the old results cleared, none did either. There, we cleared the one of the refund too, to see what the call alone tells.\nIn C, **the old calls are gone** as well.", pic: `Runs that called refund again, as squares. A, everything: ${CLEAR.full.again} of ${CLEAR.full.runs}. B, old results cleared, also the one of the refund: ${CLEAR.cleared.again} of ${CLEAR.cleared.runs}. C, old calls gone: a dashed frame with a question mark. ${OFF}`, panel: scene("contextCalls", 2) },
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
        { say: "No money went out twice, and **that was luck**. The price was gone with the old calls, so the model made up an amount each time.\nOur tool takes only the price of the items, so it refused. The right amount would have passed.", pic: `refund(order: "D-48213", item: "lamp", amount: 29.99) → “${AGAIN.call[2]}” 29.99 has a cross. The ${CLEAR.cut.again} amounts: ${AGAIN.amounts.join(", ")}. None is the right one. ${OFF}`, panel: scene("contextAgain", 1) },
        { say: `The other 3 runs called no refund. In one of them, Ben read: “... I cannot process a refund. The refund period for delivered orders is over.”\nThe period was not over, and **the refund was done**.`, pic: `Ben’s chat, context C: “Please refund both chairs in order D-51077. ...” The answer: “${BEN} ...” It has a cross. At the left, the shop’s database: D-51077, refund of 240 euros, done, day 10 of 30. ${OFF}`, panel: scene("contextAgain", 2) },
        { say: "B has the old calls, and C does not. This is the only difference between 0 and 7 runs. So **leave the calls**.\nIn B, each refund had worked. A refused one would look the same, so its result stays too.", pic: `The two contexts and their squares. B: the line refund(order: "D-48213", ...) → ${LINE} is marked, and the calls 1, 3, 4, 5 and 6 are there too. Refund called again: ${CLEAR.cleared.again} of ${CLEAR.cleared.runs}. C: a dashed frame, no call of refund, and the calls 4 to 6. Refund called again: ${CLEAR.cut.again} of ${CLEAR.cut.runs}. ${OFF}`, panel: scene("contextAgain", 3) },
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
      then: ["The agent can open the long letters again. The call of the invitation is one short line, and it tells the model what is done."],
    },
    /* ---------- 4. a summary ---------- */
    {
      id: "summary", kind: "show", title: "When the messages fill the context",
      keep: "A summary makes room. But a summary of a summary loses what the first one still had.",
      beats: [
        { say: `In a long chat, the messages fill the context, and not the results. Another day, Ana writes: “${ASKED}”\nBefore that, she has 14 questions.`, pic: `Ana’s long chat, 32 messages. The first two: a refund for her lamp, done at once. The third: “${CHAT.first[2]}” Then 14 questions with their answers, such as “${CHAT.asks[0]}” and “${CHAT.asks[1]}”`, panel: scene("contextSummary", 0) },
        { say: "Cut the oldest messages? The new address stands in message 3 of 32, so it would be one of the first to go.\nSo many programs let a model write a summary that takes their place. This is **[[compaction|compaction]]**.", pic: "The chat after 8 messages, as a row of small boxes. Message 3 is marked: 14 Rose Street, Porto. The messages 9 to 32 have a broken frame, as they come later. The first 8 go to a model with this prompt: “... Write one new summary ... in at most 100 words, so that the assistant can go on with the chat.” One text comes back, summary 1, and takes their place.", panel: scene("contextSummary", 1) },
        { say: `Our small model did this after 8 messages, in at most 100 words. It begins: “${FIRST} ...”\n**The new address is still there.**`, pic: `Summary 1: “${FIRST} ...” D-67409 and ${NEW} are marked, each with a tick. ${OFF}`, panel: scene("contextSummary", 2) },
        { say: `The chat goes on, and gets too long again. Now the model gets **summary 1 and 8 new messages**, and makes one text from both.\nIt begins: “${SECOND} ...”`, pic: `Summary 1 and the messages 9 to 16 go to the model. Summary 2 comes back: “${CHAT.summaries[1]}” D-67409 and ${NEW} stand under it, each with a cross: not there. ${OFF}`, panel: scene("contextSummary", 3) },
        { say: `The order and the address are gone. We made 24 long chats like Ana’s.\nThe order number was left in **${NUMBER[0]} after the first summary**, then in ${NUMBER[1]}, in ${NUMBER[2]}, and in ${NUMBER[3]}.`, pic: `Four bars out of 24, the chats in which the number of the open order is left. Summary 1: ${NUMBER[0]}. Summary 2: ${NUMBER[1]}. Summary 3: ${NUMBER[2]}. Summary 4: ${NUMBER[3]}. ${OFF}`, panel: scene("contextSummary", 4) },
        { say: `One summary of the whole chat kept the number in ${ONCE.number} of 24. It was longer, but most short ones kept it too.\nIt kept the new address in only ${ONCE.address} of 8. So one is **better than four, and still not safe**.`, pic: `Bars for the same 32 messages. The order number, out of 24: after four summaries ${NUMBER[3]}, in one summary of everything ${ONCE.number}. The new address, out of the 8 chats that have one: ${ONCE.address} in one summary. One summary has ${ONCE.words} words on average, and one of the four ${WORDS.plain}. Of the ${ONCE.short} single ones with at most 70 words, ${ONCE.shortKept} kept the number. ${OFF}`, panel: scene("contextSummary", 5) },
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
      then: ["Each note is made from the one before, so a lost fact stays lost. The entries still have it. A summary of all of them can miss it too, so an allergy needs more than a summary."],
    },
    /* ---------- 5. what the agent does ---------- */
    {
      id: "address", kind: "show", title: "“New address”",
      keep: "When the context lacks a fact, the model can make one up, act on it, and say that all is well.",
      beats: [
        { say: `What does an agent do with such a summary? Back to Ana’s long chat, after four summaries. She writes: “${CHAT.last}”\nHer new address **stands nowhere in the context**.`, pic: `The context: summary 4, “${LAST} ...”, and Ana’s new message: “${CHAT.last}” Under the context, a dashed frame with a cross: ${NEW} is not there. ${OFF}`, panel: scene("contextAddress", 0) },
        { say: "A person would ask her. Our model called `change_address(order: \"D-67409\", address: \"New address\")`.\nOur tool took it. So the desk now goes **to “New address”**.", pic: `The call comes from the model to your code: change_address(order: "D-67409", address: "New address"). At the left, the shop’s database: D-67409, 1 desk, address: New address. It is marked with a cross. ${OFF}`, panel: scene("contextAddress", 1) },
        { say: `And Ana reads: “${CHAT.lost}”\nThis test shop has no step in which she confirms the new address. So **nobody notices it** until the desk is missing.`, pic: `Ana’s chat: “${CHAT.last}” The answer: “${CHAT.lost}” Ana sees only this chat. At the left, the database: address: New address, with a cross.`, panel: scene("contextAddress", 2) },
        { say: `We tried ${ACT.full.chats} chats with a new address, with thinking off. With the whole chat, the agent set the right one in **${ACT.full.right} of ${ACT.full.chats}**. After four summaries, it was ${ACT.plain.right} of ${ACT.plain.chats}.\nAll ${ACT.plain.chats} customers read that the address was changed.`, pic: `Two rows of ${ACT.full.chats} squares. The whole chat: ${ACT.full.right} with a tick. Four summaries: ${ACT.plain.right} with a tick, ${ACT.plain.chats} with a cross. What the agent set there: ${NEWS} × “New address”, ${OTHERS.map((a) => `1 × “${a}”`).join(", ")}. All ${ACT.plain.chats} replies say that the address was changed. ${OFF}`, panel: scene("contextAddress", 3) },
        { say: "Our system prompt says to do at once what a customer asks for. This may be why the model did not ask.\nBut **the missing address made it wrong**. With the same prompt and the whole chat, all 8 were right.", pic: `The two contexts next to each other. Equal in both: the system prompt, the tools, Ana’s last message. Different, and marked: the whole chat with “${NEW}”, 8 of 8 right, or summary 4 and a dashed frame, “${NEW}: not there”, 0 of 8. ${OFF}`, panel: scene("contextAddress", 4) },
        { say: `Can the tool refuse “New address”? Yes, as it has no street and no number. That stops ${NEWS} of the 8.\nBut “${OTHERS[0]}” looks right, and goes through. So **the context needs the real words**.`, pic: `Say a check in the tool: is there a street with a number? ${NEWS} × “New address”: stopped. ${OTHERS.map((a) => `1 × “${a}”`).join(" and ")}: they go through, each with a cross, as Ana and the others never wrote that.`, panel: scene("contextAddress", 5) },
      ],
    },
    /* ---------- 6. the own words ---------- */
    {
      id: "words", kind: "show", title: "Keep the customer’s own words",
      keep: "Your code copies the customer’s own words next to the summary. No model writes them anew, so they stay exact.",
      beats: [
        { say: "What Ana wrote was exact, until a model wrote it anew. So her words also go **past the summary**: your code copies each message of the customer, word for word.\nNo model writes this part, so nothing in it can change.", pic: `Two ways. Summary 3 and the messages 25 to 32 go to the model, and summary 4 comes back. Your code copies Ana’s 16 messages, past the model: the customer’s own words. Under them the context, from top to bottom: summary 4, “Customer inquired about spare parts ...” Then, marked, the customer’s own words: “- ${CHAT.first[0]} - ${ASKED.split(" Nothing")[0]} ...” and 14 more messages. Then her new message: “... Now please change the address ...” ${OFF}`, panel: scene("contextWords", 0) },
        { say: `The same ${ACT.copy.chats} chats, the same bad summaries, and thinking off, now with the customer’s own words: **${ACT.copy.right} of ${ACT.copy.chats} right**.\nFor Ana, the model called \`change_address(order: "D-67409", address: "${NEW}")\`.`, pic: `Three rows of ${ACT.copy.chats} squares. The whole chat: ${ACT.full.right} right. Four summaries: ${ACT.plain.right} right. Four summaries and the customer’s own words: ${ACT.copy.right} right. ${OFF}`, panel: scene("contextWords", 1) },
        { say: `Does that still save tokens? On average, a step read ${n(ACT.full.tokens)} tokens with the whole chat, and ${n(ACT.copy.tokens)} with the summary and the own words. But writing the four summaries read about ${n(READS)}.\nSo it **saves only when the chat goes on**.`, pic: `Three bars on one scale, tokens in the first step after the summaries, average of ${ACT.full.chats} chats: the whole chat ${n(ACT.full.tokens)}, four summaries ${n(ACT.plain.tokens)}, four summaries and the customer’s own words ${n(ACT.copy.tokens)}. Each one holds the same rules and tools. A fourth bar: writing the four summaries read about ${n(READS)} tokens, once. With the own words, this step reads ${n(ACT.full.tokens - ACT.copy.tokens)} tokens less than with the whole chat.`, panel: scene("contextWords", 2) },
      ],
    },
    {
      id: "askwords", kind: "choice",
      ask: "The context of a repair shop’s agent is nearly full. Next to the summary, there is room for only one more message of the customer. Which one does your code copy?",
      options: ["“How long does a repair take?”, which was answered", "“Never call me at work”", "“Thanks, now I know enough about the price”"], ok: 1,
      miss: {
        0: "This question has its answer, so nothing is open.",
        2: "This message ends a topic. No later step has to follow it.",
      },
      hint: "Which of them must still hold in a later step?",
      then: ["This wish holds until the end, and it stands only in the chat. A summary can drop it, or turn it into “call at work”."],
    },
    /* ---------- 7. what is done ---------- */
    {
      id: "done", kind: "show", title: "What is done already?",
      keep: "Your code lists what is done, so that the model knows it. To stop a second payment, the tool itself must look first.",
      beats: [
        { say: `Ana’s first message was “${CHAT.first[0]}” This was done at once. In her copied words, it still **reads like an open wish**.\nOnly ${FIRST_DONE} of our 24 first summaries said that the first action was done.`, pic: `Ana’s copied words: “- ${CHAT.first[0]} - ${ASKED} ... and 14 more messages.” The first one is marked, with a question mark: done, or not? Under it 24 squares: ${FIRST_DONE} filled, the summary says that the first action is done. ${24 - FIRST_DONE} empty, such as “Customer requests a refund for lamp D-48213 (€49.90) ...” ${OFF}`, panel: scene("contextDone", 0) },
        { say: `Your code ran the refund, so it knows. From its trace, it writes **its own list**: “Actions that are done already: ${LIST}”.`, pic: `The trace in your code: refund, D-48213, lamp, 49.9: done. An arrow leads to a new part of the context: “Actions that are done already: - ${LIST}”. Above it stand the summary and the customer’s own words, and under it the newest messages.`, panel: scene("contextDone", 1) },
        { say: `Back to the ${CLEAR.cutdone.runs} requests with a refund, without their old calls. All ten customers had read something false. With it, **only ${CLEAR.cutdone.false} did**.\nBut ${CLEAR.cutdone.again} other runs called \`refund\` again. Before, ${CLEAR.cut.again} had.`, pic: `Two groups of squares for the same ${CLEAR.cut.runs} requests. Each request has the same place in each row. Read something false: ${CLEAR.cut.false} without the list, ${CLEAR.cutdone.false} with it. Called refund again: ${CLEAR.cut.again} without the list, ${CLEAR.cutdone.again} with it, and these are other requests. ${OFF}`, panel: scene("contextDone", 2) },
        { say: `These two runs were for Mia and Raj. Mia’s list said “${mia.line.split(" for ")[0]}”, and the model used this amount. It was right, so our tool took it.\nFor both, **the money went out twice**.`, pic: `Two rows. Mia: list “${mia.line}”, call refund(... amount: ${mia.calls[0]![1].amount}) → “Done. ...”, paid 2 × ${mia.calls[0]![1].amount} euros. Raj: list “${raj.line}”, call refund(... amount: ${raj.calls[0]![1].amount}) → “Done. ...”, paid 2 × ${raj.calls[0]![1].amount} euros. ${OFF}`, panel: scene("contextDone", 3) },
        { say: "A list informs the model, and **a text is no limit**. The check for equal calls was off in this test. It would stop these two, but it knows only one run.\nSo the tool itself looks into the database before the money goes out.", pic: "Your code between the database and the model. The list goes to the model, with the word “informs”, and one more call of refund comes back. Between your code and the database stands a question mark: paid already? This check can stop the refund. The list can’t.", panel: scene("contextDone", 4) },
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
      hint: "Ben’s refund was not paid twice. What did the answer say?",
      then: ["The check stops a second order, and the list tells the model what to say."],
    },
    /* ---------- 8. the whole picture ---------- */
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "Clear old results first. When that is not enough, build a new context from the full list: a summary, the own words, what is done, and the newest messages.",
      beats: [
        { say: "Your code keeps all messages, calls and results in one list, and **nothing is deleted there**. From it, your code makes the context.\nAs long as everything fits, with the place for the answer, the model reads all of it.", pic: "At the left, your code with the full list: all messages, calls and results. An arrow leads to the context: rules and tools, Ana’s chat, the refund with its result, two calls of read_page with an old page each, and the place for the answer. Its lower edge is the end of the context window, and everything fits.", panel: scene("contextWhole", 0) },
        { say: "When it is full, **your code first clears** old results of reading. The calls stay, and so do the results of actions.", pic: `Ana’s chat is longer now, and the place for the answer is under the end of the window: full. Then each of the two old pages is cleared. The calls stay, and so does the result of the refund. Everything fits again.`, panel: scene("contextWhole", 1) },
        { say: "Still full? Then a model writes a summary of the old messages. Next to it, your code puts Ana’s own words and the list of what is done.\n**The newest messages stay** as they are, say the last four.", pic: "Ana’s chat is even longer, and the place for the answer does not fit: still full. The new context, from top to bottom: rules and tools, summary, the customer’s own words, what is done already, the last 4 messages, and the place for the answer. It fits again.", panel: scene("contextWhole", 2) },
        { say: "And when it is full again? Your code makes all of it anew **from the full list**, also the summary.\nSo no summary is made from a summary, and Ana’s words are never a copy of a copy.", pic: "Two contexts: the new context, the first time and the second time. Each has rules and tools, summary, the customer’s own words, what is done already, and the last 4 messages. From the full list, an arrow leads to each of them. The arrow from the first context to the second one has a cross.", panel: scene("contextWhole", 3) },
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
        { say: "Some models have a context window of a million tokens. Ana’s chat fits into it hundreds of times.\nSo when you can pay for it, **send everything**. With the whole chat, our agent had 8 of 8 addresses right.", pic: "Say a window of 1,000,000 tokens as a long bar. Ana’s context with the whole chat is a thin line at its start. Next to it: the whole chat, 8 of 8 right. Settings: thinking off, temperature 0.", panel: scene("contextWhy", 0) },
        { say: "But each step reads and pays for all of it again. And a long context can make the answers worse.\nIn one study, all models did better with about 300 tokens than with about 113,000. This is called **[[context-rot|context rot]]**.", pic: "The same questions, with two contexts: about 300 tokens, only what the question needs, and about 113,000 tokens, with much that it does not need. A study by Chroma, not our agent: all its models did better with the short one.", panel: scene("contextWhy", 1) },
        { say: "Anthropic’s API and LangChain can write the summary and clear old results. For long chats, Anthropic calls the summary the first choice.\nBut both also clear **the result of a refund**, until you name this tool as an exception.", pic: "A table with two columns. Anthropic’s API: writes a summary, yes. Clears from 100,000 input tokens, keeps 3, exceptions: exclude_tools, empty. LangChain: yes, 100,000, 3, exclude_tools, empty. The empty lists are marked. Under it: exclude_tools: [\"refund\", \"cancel_order\", \"change_address\"].", panel: scene("contextWhy", 2) },
        { say: "And the own words? **[[codex|Codex]]**, OpenAI’s agent for code, keeps what its user wrote word for word next to the summary. It takes the newest first, up to a limit.", pic: "The context of Codex after a summary, from top to bottom: system prompt, tool definitions, the user’s own messages from old to new, and the summary as the last one. An arrow goes up along the messages: chosen from the newest back, up to the limit. The oldest message is above the limit, and stays out: a dashed frame.", panel: scene("contextWhy", 3) },
      ],
    },
    /* ---------- 10. by hand ---------- */
    {
      id: "hand", kind: "show", title: "When is the window full?",
      keep: `Each cleared result gives back ${HAND.round - HAND.short} tokens. The calls and the short lines stay, so the context grows on, only slower.`,
      beats: [
        { say: `Say the window has ${n(HAND.window)} tokens. The rules take ${HAND.rules}, the tools ${n(HAND.tools)}, and the answer needs ${n(HAND.answer)}, together ${n(FIXED)}. What is left for calls and results?\n${n(HAND.window)} − ${n(FIXED)} = ${n(HAND.room)}`, pic: `A bar of ${n(HAND.window)} tokens: rules ${HAND.rules}, tools ${n(HAND.tools)}, ${n(HAND.room)} that are free, and at the right end a dashed part for the answer, ${n(HAND.answer)}.`, panel: scene("contextHand", 0) },
        { say: `Each call with its result takes ${HAND.round} tokens. How many fit?\n${n(HAND.room)} ÷ ${HAND.round} = ${(HAND.room / HAND.round).toFixed(2)}\nSo ${HAND.fit} fit, and **the eighth does not**.`, pic: `The same bar, now with ${HAND.fit} blocks of ${HAND.round} tokens in the free part. The eighth block has a cross: with it, the place for the answer goes over the end of the window.`, panel: scene("contextHand", 1) },
        { say: `Now your code clears. The last ${HAND.keep} stay whole. Each older call and its short line take, say, ${HAND.short} tokens. After 10 calls:\n${n(FIXED)} + ${HAND.keep} × ${HAND.round} + 7 × ${HAND.short} = ${n(HAND.ten)}\nWithout clearing, it would be ${n(HAND.tenWhole)}, and that does not fit.`, pic: `Two bars after 10 calls, with the line of the window at ${n(HAND.window)}. Without clearing: ${n(HAND.tenWhole)}, over the line. The place for the answer stands last in both. With clearing: ${n(HAND.ten)}, made of ${n(FIXED)} for rules, tools and answer, one block for the 7 cleared calls of ${HAND.short}, and 3 blocks of ${HAND.round}.`, panel: scene("contextHand", 2) },
      ],
    },
    {
      id: "askhand", kind: "number",
      ask: `The run goes on to 30 calls. The last 3 stay whole with ${HAND.round} tokens each, and each older one takes ${HAND.short}. How many tokens does the next step need, with the ${n(FIXED)} for rules, tools and answer?`,
      value: HAND.thirty, tolerance: 0, unit: "tokens",
      hint: "3 of the 30 calls are whole. How many are older?",
      then: [`${n(FIXED)} + 3 × ${HAND.round} + 27 × ${HAND.short} = ${n(HAND.thirty)} tokens. Without clearing: ${n(HAND.thirtyWhole)}. But the short lines add up too: ${HAND.last} calls fit, and then you need a summary.`, "Some calls are long themselves, such as one that writes a file. Shorten these too, but keep the tool, the file and how it ended."],
    },
    /* ---------- 11. the cache ---------- */
    {
      id: "cache", kind: "show", title: "Clear seldom, and much",
      keep: "With a prompt cache, each clearing makes the next step cost more. So wait until it is needed, and then clear much at once.",
      beats: [
        { say: "Should your code clear before each step, so that the context is always small?\nThink of [[prompt-caching|prompt caching]]: only a start that is **equal to the last call** is cheap. A cleared result changes the text, and all after it is new.", pic: "The contexts of step 6 and step 7. They are equal up to one result, which is cleared in step 7. Above this place: from the cache. From here on: all new.", panel: scene("contextCache", 0) },
        { say: `Take step 7, after six calls, without clearing. ${n(keepIt.cached)} tokens come from the cache, say for 0.1 times the price. ${keepIt.new} are new, for 1.25 times the price.\n${n(keepIt.cached)} × 0.1 + ${keepIt.new} × 1.25 = ${n(keepIt.cost)}`, pic: `One bar, step 7 without clearing: ${n(keepIt.cached)} tokens from the cache, for rules and tools and the calls 1 to 5, and ${keepIt.new} new ones for call 6. Under it the price as a bar of its own: ${n(keepIt.cost)} tokens at the normal price. The place for the answer is not sent, so it costs nothing until it is used.`, panel: scene("contextCache", 1) },
        { say: `Now your code clears one more result before this step. Only ${n(clearIt.cached)} tokens are still equal, and ${n(clearIt.new)} are new.\n${n(clearIt.cached)} × 0.1 + ${n(clearIt.new)} × 1.25 = ${clearIt.cost.toLocaleString("en-US")}\n**Fewer tokens, and twice the price.**`, pic: `Two bars on one scale. Step 7 without clearing: ${n(keepIt.cached)} from the cache, ${keepIt.new} new. Step 7 with clearing: ${n(clearIt.cached)} from the cache, for rules and tools and 2 cleared calls, and ${n(clearIt.new)} new, for call 3, now cleared, and the calls 4 to 6. Under them the prices as two bars on one scale: ${n(keepIt.cost)} and ${clearIt.cost.toLocaleString("en-US")}, twice as long.`, panel: scene("contextCache", 2) },
        { say: `In 30 steps, that adds up to ${n(BILL.each.cost)} tokens at the normal price. Without clearing, it is ${n(BILL.never.cost)}. When your code clears only when the window is full, it is ${n(BILL.over.cost)}.\nSo with a cache, clear **seldom, and much at once**.`, pic: `A table for 30 steps, in tokens at the normal price, with a cache and without one. Never clear, which needs a larger window: ${n(BILL.never.cost)} and ${n(BILL.never.tokens)}. Before each step, ${BILL.each.times} times: ${n(BILL.each.cost)} and ${n(BILL.each.tokens)}. When it is full, ${BILL.over.times} times: ${n(BILL.over.cost)} and ${n(BILL.over.tokens)}. The lowest number of each column is marked.`, panel: scene("contextCache", 3) },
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
      id: "wish", kind: "show", title: "A summary can say the opposite",
      keep: "The number can be right, and the wish wrong. This can happen in the first summary already.",
      beats: [
        { say: `A wish is harder to keep than a number. In another chat, Ana wrote: “${KEEPS}”\nWhat does one summary make of it?`, pic: `Ana’s message: “${KEEPS}” An arrow leads to a dashed frame: summary 1?`, panel: scene("contextWish", 0) },
        { say: `It says: “... ${TURNEDTEXT} ...” The number is right, and it even names the headphones.\nBut now the text asks for the refund that Ana did not want. **It says the opposite.**`, pic: `The two texts, one above the other. Ana: “${KEEPS}” Summary 1: “... ${TURNEDTEXT} ...” “never for” and “refund for” are marked, and the second one has a cross. ${OFF}`, panel: scene("contextWish", 1) },
        { say: `We had ${TURNED.chats} chats with such a wish: everything back, but not this order. After one summary, **none of the ${TURNED.chats} was right**.\n${TURNED.kept} asked for the refund of the kept order, ${TURNED.other} for another wrong one, and ${TURNED.lost} lost the wish.`, pic: `${TURNED.chats} squares, one for each chat. ${TURNED.kept} have a cross: a refund for the kept order. ${TURNED.other} have a cross too: a refund for another wrong order. ${TURNED.lost} is a dashed frame: the wish is lost. ${OFF}`, panel: scene("contextWish", 2) },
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
    /* ---------- 13. a prompt or a form ---------- */
    {
      id: "fields", kind: "show", title: "Can the model keep it itself?",
      keep: "Does a form keep both the number and the wish?",
      beats: [
        { say: `You can also ask the model: “${KEEP_ALL}”\nThat helped, but **some wishes still got lost**. The fourth summaries were also longer, ${WORDS.keepFourth} words in place of ${WORDS.plainFourth}, so this can be the reason too.`, pic: `The prompt for the summary, with the new sentence marked. Under it two bars, the words of the fourth summary, average of the same 12 chats: without the sentence ${WORDS.plainFourth}, with it ${WORDS.keepFourth}. Then squares for the same chats: summary 4 lost the wish in ${GONE.plain} of ${GONE.chats} without the sentence, and in ${GONE.keep} of ${GONE.chats} with it. ${OFF}`, panel: scene("contextFields", 0) },
        { say: `Is a form with fields safer? In another test, with ${form.chats} chats, the model filled one in four times. Each was made from the last one and new messages.\nOne of these customers wrote: “${FORM.wish}”`, pic: `The form as JSON: { "order_number": ..., "limits": [...], "summary": ... } Four forms, one after the other, each made from the one before and new messages. At the start, the chat with “${FORM.wish}” ${OFF}`, panel: scene("contextFields", 1) },
      ],
    },
    {
      id: "guessfields", kind: "choice", guess: true,
      ask: `Each of the ${form.chats} chats has one order number, and one limit or wish. In how many was each of them left in the fourth form?`,
      options: ["Number 16, wish 14", "Number 3, wish 16", "Number 16, wish 3"], ok: 2, miss: {},
      hint: "Which of the two is easy to put into a field?",
      then: [`The number was left in all ${form.number}. Without a form, it was left in only ${FORM.plain} of these chats. So a field can hold a number well. But the limit or wish was left in only ${form.anywhere}.`],
    },
    {
      id: "form", kind: "show", title: "What the model leaves out",
      keep: "A field keeps what the model puts into it. But the model can leave a wish out, or a field empty. So your code copies the words.",
      beats: [
        { say: `What stood in a field stayed there, in all four forms. But only ${form.field} of the ${form.chats} limits and wishes **ever got into it**. The others got lost.\nIn a second test, the model left the field \`order\` empty in ${FORM.empty.empty} of ${FORM.empty.chats} first forms.`, pic: `The chat with “${FORM.wish}” Form 1: { "order_number": "${FORM.first.order_number}", "limits": [], "summary": ... } Form 4: { "order_number": "${FORM.last.order_number}", "limits": [], ... } The number is there in both, with a tick. limits is empty in both, with a cross. Under it for the forms 1, 2, 3 and 4, out of ${form.chats}: number in its field ${FORM.left.map((f) => f.number).join(", ")}; limit or wish in its field ${FORM.left.map((f) => f.field).join(", ")}. First test: ${form.chats} chats. In the second test, order was empty in ${FORM.empty.empty} of ${FORM.empty.chats} first forms. ${OFF}`, panel: scene("contextFields", 2) },
        { say: "Is it only our small model? In a study from 2026, a much larger one was told: “don’t act until I tell you to.” Before the summary, it deleted no email.\nAfter it, it deleted some in **30 of 100 runs**.", pic: "Two rows of 100 squares: runs in which the agent deleted emails without a yes. Before the summary: 0. After it: 30. In 28 of these 30, the summary had lost the sentence. The model: gpt-oss-120b.", panel: scene("contextFields", 3) },
        { say: "Then the sentence was written next to the summary again. Still, **13 of 100 runs** deleted emails.\nSo the own words help, and they are no guarantee. For an action that hurts, code must wait for the yes.", pic: "Three rows of 100 squares: before the summary 0, after it 30, after it with the sentence next to the summary 13. The model: gpt-oss-120b.", panel: scene("contextFields", 4) },
        { say: `We saw this too, in ${thinkOwn.chats} chats with thinking on. With the own words and the list, ${thinkOwn.right} addresses were right, and one run **overlooked the one in its context**.\nWith summaries alone, none was right, but two runs asked Ana in the end.`, pic: `Three rows of ${thinkOwn.chats} squares. The whole chat: ${ACT["full-think"].right} right. Four summaries: ${ACT["plain-think"].right} right, 3 set the old address again and 1 “New address”, and two of them then asked for the new one. Four summaries, the own words and the list: ${thinkOwn.right} right, and 1 with the old address. ${ON}`, panel: scene("contextFields", 5) },
      ],
    },
    /* ---------- 14. words that need more ---------- */
    {
      id: "own", kind: "show", title: "When the words are not enough",
      keep: "Copy the question before a short answer, keep the order of the messages, and let the newest wish count.",
      beats: [
        { say: "Some messages mean nothing alone. The agent asks “Which chair?”, and Ben writes “The second one.”\nSo when a message answers a question, your code **copies this question too**.", pic: "Say two contexts with Ben’s copied words. The first has only “The second one.”, with a question mark. The second has “Assistant: Which chair? Customer: The second one.”, with a tick.", panel: scene("contextOwn", 0) },
        { say: "And when Ana changes her mind? Then two wishes stand there. So keep the order of the messages, and write above them: **the newest wish counts**.\nBefore an action that can’t be undone, your code shows her the wish, and waits for a yes.", pic: `Say a context with Ana’s copied words. Above them: “The newest wish counts.” Then “- ${ASKED}” and under it “- No, send it to 3 Hill Lane, Bonn.” The last one is marked. Then your code shows her: “I send D-67409 to 3 Hill Lane, Bonn. Is this right?”`, panel: scene("contextOwn", 1) },
      ],
    },
    /* ---------- 15. less comes in ---------- */
    {
      id: "demand", kind: "show", title: "Let less come in",
      keep: "What never comes in needs no clearing. Give the model names, and let it open what it needs.",
      beats: [
        { say: `It is even better when a text never comes in. Our shop has ${SIZES.pages} pages, about ${ALL} tokens. The agent sees five titles, and opens one page of about ${SIZES.page} tokens.\nThis is **[[load-on-demand|loading on demand]]**. It costs one step more.`, pic: `At the left, ${SIZES.pages} pages, about ${ALL} tokens. search_help lets five titles into the context, under the system prompt and the tool definitions, and read_page lets in one page of about ${SIZES.page} tokens. All others stay outside.`, panel: scene("contextDemand", 0) },
        { say: "And what the agent finds out itself? It can write **[[notes|notes]]** into a file, and open them later, also in the next chat.\nBut a model writes these notes. So your code still copies what must stay exact.", pic: "The agent writes a note into a file outside the context: say “Parcels: up to 30 kg.” Ten steps later, it opens this file again. The customer’s own words go into the context on the way from your code.", panel: scene("contextDemand", 1) },
      ],
    },
    /* ---------- 16. the build ---------- */
    {
      id: "build", kind: "build", title: "Build the context for each step", keep: "You wrote the code that clears old results, copies the customer’s words, never cuts a call from its result, and builds each context from the full list.",
      task: [
        "`clear_old(messages, keep)` puts one short line in place of old results of tools that only read. The last `keep` results and all results of actions stay. `results_in` and `without` are there.",
        "`own_words(messages)` gives back the texts that the customer wrote, word for word. Results of tools have the role `user` too, and `is_result` finds them.",
        "`safe_start(messages, place)` goes on from `place` until the first message is no result.",
        "`next_context(everything, context, trace, window, keep)` leaves the context as it is when it fits. When it is `full`, it clears. When that is not enough, it builds a new one from `everything` with `new_context`.",
        "`new_context(messages, trace, window, keep)` is there. It gives back a note with the customer’s words and the actions, and then the newest messages. No model runs here, so the note takes the place of a summary.",
      ],
      given: GIVEN,
      data: ["context_shop"],
      parts: [
        {
          title: "Clear old results of reading",
          say: "First, your code clears. `newer` is the number of results that came after this one, and `keep` is how many of the newest stay. `only_reads` is true for a tool that changes nothing. Which results does your code clear?",
          code: CLEAR_OLD,
          fill: [GAPS[0]],
          python: [
            { code: "for place, (call_id, name) in enumerate(results):", means: "This goes through the results, the oldest first, and counts them. `place` is 0 for the first one." },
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
          say: "Our own notes to the model have the role `user` too. So your code marks them when it sends them, and leaves them out of the customer’s words.\nA new context keeps only the newest messages, and `place` says where they begin. When the first one is a result, its call is gone, and the API answers with an error. Then your code goes one message further. When must it go on?",
          code: SAFE,
          fill: [GAPS[2]],
          python: [{ code: "while place < len(messages) and", means: "This repeats the next line as long as both things are true. The first one stops it at the end of the list." }],
          tests: [TEST.cut, TEST.good, TEST.user, TEST.end],
          hint: "`messages[place]` is the message that would stand first. Which kind of message can’t stand there?",
        },
        {
          title: "Build it from everything",
          say: "`everything` is the full list, and `context` is what the model reads. When clearing is not enough, `new_context` writes a note and adds the newest messages. From what does it make them, so that nothing gets lost the next time?",
          code: NEXT,
          fill: [GAPS[3]],
          python: [{ code: "context = new_context(", means: "This gives back one note with the customer’s words and the actions, and then the newest messages. No model runs here, so the note takes the place of a summary." }],
          tests: [TEST.fits, TEST.enough, TEST.half, TEST.pair, TEST.copy, TEST.whole, TEST.small, TEST.person],
          hint: "The last context can hold a note already. What becomes of the words in it, when the next note is made from it?",
        },
      ],
      play: `def show(name, end):
    print(name, "->", end[1], "steps,", end[2], "euros went back")

show("a large window     ", run(QUESTION, "C-101", 8000, 3))
show("oldest calls cut   ", cut_oldest(QUESTION, "C-101", 2750))
show("your context       ", run(QUESTION, "C-101", 2750, 3))`,
      tries: {
        say: "Try another line. A press puts it last and runs it. The four functions take any messages.",
        miss: "The stand-in for the model knows only Ana’s request, which stands in `QUESTION`.",
        lines: [
          { name: "build each context from the last one", code: `context = [ask("Refund one chair. I keep the other one.")]\nfor time in range(2):\n    context = new_context(context, [], 8000, 3)\n    print(context[0]["content"])` },
          { name: "a window that is too small", code: `print(run(QUESTION, "C-101", 2550, 1))` },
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

def next_context(everything, context, trace, window, keep):
    # full? Clear. Still full? Build a new context from everything, with new_context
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
        "The refund was one of the oldest calls. Without it, the stand-in could not see that it was done, and did it again. This stand-in always does that. Our real model tried it in 7 of 10 runs. The tool stopped it, as it takes only the price of the items.",
        "The note only informs. With such a list, our real model still paid twice in 2 of 10 runs. So a real tool looks for the first refund in its database, and asks a person before a large refund.",
        "In a very long chat, the own words fill the window too. Don’t just drop the oldest, as a wish can stand there. First leave out short questions that were answered. When it is still too much, a person takes over.",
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
    { title: "Context editing", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/build-with-claude/context-editing", year: 2026, backs: "Clears from 100,000 tokens, keeps 3 results and all calls, has no exception until you name one, and breaks the prompt cache. For most apps, the summary is the first choice." },
    { title: "Context Rot", from: "Chroma", url: "https://www.trychroma.com/research/context-rot", year: 2025, backs: "All models did better with about 300 tokens than with about 113,000." },
    { title: "When LLM Systems Drop Side Constraints", from: "arXiv 2608.11242", url: "https://arxiv.org/abs/2608.11242", year: 2026, backs: "Emails deleted without a yes: in none of 100 runs before a summary, in 30 after it, and in 13 with the sentence next to it." },
    { title: "compact.rs", from: "OpenAI Codex", url: "https://github.com/openai/codex/blob/main/codex-rs/core/src/compact.rs", year: 2026, backs: "Keeps the user’s own messages next to the summary. It chooses them from the newest back, up to 20,000 tokens." },
    { title: "compact_remote_v2.rs", from: "OpenAI Codex", url: "https://github.com/openai/codex/blob/main/codex-rs/core/src/compact_remote_v2.rs", year: 2026, backs: "The same with OpenAI’s own models: up to 64,000 tokens." },
  ],
};
