import type { Lesson } from "../types";
import { scene } from "./scene";
import { line } from "../../lesson/scenes/call-line";
import { ATONCE, DEFINITIONS, EXAMPLE, GET_ORDER, HAND, INVENTED, LEAK, LISTED, OWN, PROMPT_START, REPLIES, REQUESTS, RUNS, SENTENCE, SETS, TOKENS, WITHOUT_LIST } from "../../lesson/scenes/tools.data";

const n = (x: number) => x.toLocaleString("en-US");
const json = (x: unknown) => JSON.stringify(x, null, 1).replace(/\s*\n\s*/g, " ");
const CALL = { type: "tool_use", id: "toolu_01", name: "get_order", input: OWN.input };
const RESULT = { type: "tool_result", tool_use_id: "toolu_01", content: OWN.result };
const FAILED = { type: "tool_result", tool_use_id: "toolu_01", content: RUNS.checked.calls[0]!.result, is_error: true };
const ORDER_TEXT = GET_ORDER.input_schema.properties.order!.description;
const [BEN_LIST, BEN_ORDER] = RUNS.ben.calls as [typeof RUNS.ben.calls[number], typeof RUNS.ben.calls[number]];
const MOVE = RUNS.address.calls.at(-1)!;
const { tools: SEVEN, each: EACH, calls: CALLS, later: LATER } = HAND;
const SETTINGS = "Settings: thinking off, temperature 0.";
const words = (x: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"][x]!;

const GIVEN = `import json

ORDERS = shop["orders"]
# the number of each order, and the customer it belongs to
OWNERS = {number: order["customer"] for number, order in ORDERS.items()}

def my_orders(values, customer):
    mine = [{"order": number, "items": ORDERS[number]["items"], "status": ORDERS[number]["status"]} for number in OWNERS if OWNERS[number] == customer]
    return json.dumps(mine), False

# the form, as in the lesson on structured output: which values does each tool need? (list_orders is only for a test)
NEEDS = {"my_orders": [], "list_orders": [], "get_order": ["order"]}

def form_problem(name, values):
    if type(values) is not dict or sorted(values) != NEEDS[name]:
        return name + " needs these values: " + json.dumps(NEEDS[name])
    if not all(type(value) is str for value in values.values()):
        return "Each value of " + name + " must be a text."
    return ""

def unknown(name, tools):
    return "There is no tool " + str(name) + ". The tools are: " + ", ".join(tools)

def tool_calls(reply):
    return [part for part in reply["content"] if part["type"] == "tool_use"]

def answer_text(reply):
    return "".join(part["text"] for part in reply["content"] if part["type"] == "text")

# stored replies of our small model, for two questions
REPLIES = ${JSON.stringify(REPLIES)}

def model(messages):
    """Stands in for the model. It reads the whole list, checks it as a real API does, and gives back one reply."""
    asked, results, open_ids = None, [], []
    for place, message in enumerate(messages):
        content = message["content"]
        if type(content) is str:
            if place > 0:
                raise ValueError("The question stands behind the tool call. Send the messages in the order in which they happened.")
            asked = content
            continue
        ids = [part["tool_use_id"] for part in content if part["type"] == "tool_result"]
        if ids != open_ids:
            raise ValueError("400: the results " + json.dumps(ids) + " do not fit the tool calls before them, " + json.dumps(open_ids))
        results = results + [part for part in content if part["type"] == "tool_result"]
        open_ids = [part["id"] for part in content if part["type"] == "tool_use"]
    if open_ids:
        raise ValueError("400: there is no result for the tool call " + json.dumps(open_ids))
    if asked is None:
        raise ValueError("The model got no question. It keeps nothing from the call before.")
    if asked not in REPLIES:
        raise ValueError("The stand-in has no stored reply to this question.")
    stored = REPLIES[asked]
    if not results:
        call = {"type": "tool_use", "id": "toolu_01", "name": stored["call"]["name"], "input": stored["call"]["input"]}
        return {"content": [call], "stop_reason": "tool_use"}
    if results[-1]["is_error"] and not results[-1]["content"].startswith("There is no order"):
        raise ValueError("The stand-in has no stored reply to this result: " + results[-1]["content"])
    found = "NONE" if results[-1]["is_error"] else "OWN"
    return {"content": [{"type": "text", "text": stored["answers"][found]}], "stop_reason": "end_turn"}
`;

const RUN_TOOL = `def run_tool(name, values, customer, tools):
    if ___:
        return unknown(name, tools), True
    problem = form_problem(name, values)
    if problem:
        return problem, True
    function = tools[name]
    try:
        return function(values, customer)
    except Exception:
        return "This tool does not work now.", True
`;
const READ_ORDER = `def get_order(values, customer):
    if customer is None:
        return "Nobody is logged in.", True
    number = values["order"].strip().upper()
    owner = OWNERS.get(number)
    if ___:
        return "There is no order " + number + " for this customer.", True
    row = ORDERS[number]
    short = {"order": number, "items": row["items"], "status": row["status"], "day": row["day"]}
    return json.dumps(short), False

TOOLS = {"my_orders": my_orders, "get_order": get_order}
`;
const RESULTS = `def result_message(calls, customer):
    parts = []
    for call in calls:
        name = call["name"]
        asked = ___
        text, failed = run_tool(name, call["input"], customer, TOOLS)
        parts.append({"type": "tool_result", "tool_use_id": asked, "content": text, "is_error": failed})
    return {"role": "user", "content": parts}
`;
const ANSWER = `def answer(question, customer):
    start = [{"role": "user", "content": question}]
    reply = model(start)
    if reply["stop_reason"] == "tool_use":
        said = [{"role": "assistant", "content": reply["content"]}]
        results = [result_message(tool_calls(reply), customer)]
        second = ___
        reply = model(second)
    if reply["stop_reason"] != "end_turn":
        return "A person will help you."
    return answer_text(reply)
`;
const GAPS = ["name not in tools", "owner != customer", "call[\"id\"]", "start + said + results"] as const;
const own = (order: string) => JSON.stringify(REPLIES[`Where is my order ${order}?`]!.answers.OWN);
const none = (order: string) => JSON.stringify(REPLIES[`Where is my order ${order}?`]!.answers.NONE);

export const lesson: Lesson = {
  id: "tools", chapter: "agents", title: "Tool calling", line: "How a model asks your code to do something", minutes: 38, question: "tools",
  see: "How a model asks for a function, who really runs it, and what your code checks before it answers.",
  builds: "One full round with a tool in Python: find the function, check whose order it is, send the result back.",
  steps: [
    /* ---------- 1. the problem ---------- */
    {
      id: "problem", kind: "show", title: "A question that no page answers",
      keep: "When you know before the call what is needed, your code looks it up. When you don’t, let the model say what it needs.",
      beats: [
        { say: `Until now, Deskly’s assistant could only write.\nNow Eva is logged in, and asks: “${OWN.message}”`, pic: `The chat of Deskly, with the line “logged in: Eva”. Her message: “${OWN.message}”`, panel: scene("toolsProblem", 0) },
        { say: "No help page can answer that. A page says the same to every customer, and this order is only Eva’s.\nThe answer is one row in the shop’s database.", pic: "On one side the help pages, each with a cross. On the other side the table of orders in the shop’s database. One row is marked: D-73588, customer Eva, 1 keyboard, shipped, expected 2027-06-17.", panel: scene("toolsProblem", 1) },
        { say: "Can the model read that row? No. It runs at the provider, and it gives back only text.\nIt has **no way into your database**.", pic: "At the left your code and the database, joined by a line. At the right the model, at the provider. Between the model and the database there is no line.", panel: scene("toolsProblem", 2) },
        { say: "But your code can read it. So the first idea: your code looks up Eva’s order, and puts it into the prompt.\nWhen you know before the call what is needed, do exactly that.", pic: "The row goes from the database to your code, and from there into the prompt, next to Eva’s question. The prompt goes to the model.", panel: scene("toolsProblem", 3) },
        { say: "Here you don’t know it. The next customer asks how to clean a desk, and another one wants to cancel an order.\nYour code can’t tell what a message needs until somebody has read it.", pic: "Three messages wait at your code: Eva’s question, then say “How do I clean my desk?” and say “Please cancel my order.” Next to your code: “what do I look up?”, with a question mark.", panel: scene("toolsProblem", 4) },
        { say: "But somebody does read it: the model.\nSo **let the model say what it needs**, and let your code get it.", pic: "Eva’s message goes to the model. From the model, an arrow goes back to your code: “I need order D-73588.” Your code has the line to the database.", panel: scene("toolsProblem", 5) },
      ],
    },
    {
      id: "askproblem", kind: "choice",
      ask: "Each night, a model writes a short email for every order that was delivered that day. Each email names the item and the day. How does the model get these two?",
      options: ["Your code reads each order first, and puts both into the prompt", "The model says what it needs for each order, and your code gets it", "You give the model a key, so that it can open the table of orders"], ok: 0,
      miss: {
        1: "It would ask for the same two facts each time. Your code knows them before the call, so this only adds a call.",
        2: "A key does not help. The model gives back only text, so it can’t open a table.",
      },
      hint: "Does your code know before the call what this email needs?",
      then: ["Every email needs the same two facts, so your code looks them up first. Let the model ask only when nobody knows before the call what is needed."],
    },
    /* ---------- 2. the round ---------- */
    {
      id: "round", kind: "show", title: "The model asks, your code runs",
      keep: "The model writes a tool call. Your code runs the function, and sends the result back in a second call to the model.",
      beats: [
        { say: "How can a model ask for something, when all it writes is text? Your request gets one more field, `tools`.\nIt lists functions in your code that the model may ask for. Each one is a **[[tool|tool]]**.", pic: `The request as JSON, with the fields model, max_tokens, system, tools and messages. The field tools is marked. It holds one tool, short: { "name": "get_order", ... }. The message is “${OWN.message}”`, panel: scene("toolsRound", 0) },
        { say: "The model reads the question and the list. It can’t answer yet, so it asks.\nIt writes a **[[tool-call|tool call]]**: the name `get_order`, and the value `D-73588`, which it took from Eva’s message.", pic: `The reply as JSON. Its field content is marked: [${json(CALL)}]`, panel: scene("toolsRound", 1) },
        { say: "Did the model just read the order? No. **Nothing has run yet.**\nThis is only a text with a name and a value. What happens next is up to your code.", pic: `The model at the right, your code and the database at the left. The tool call, ${line({ tool: CALL.name, input: CALL.input })}, stands at your code. The line to the database has the mark “nothing has run”.`, panel: scene("toolsRound", 2) },
        { say: "How does the call reach your code? The model writes it as text, in a fixed form. The program around the model finds it there.\nIt gives the call an id, and puts it into **a part of its own**, of the type `tool_use`.", pic: `At the right, the text that the model writes, in the form of our small model: <tool_call> <function=get_order> <parameter=order> D-73588. The program around the model makes a part of the reply from it: ${json(CALL)}. The type and the id are marked.`, panel: scene("toolsRound", 3) },
        { say: "The program also sets the [[stop-reason|stop reason]], so your code notices the call. So far, `end_turn` was the one reason to use a reply.\nNow there is a second one, `tool_use`: run something, and call the model again.", pic: "The reply with its field stop_reason marked: \"tool_use\". Under it two rows. end_turn: show the text. tool_use: run the function, then call again.", panel: scene("toolsRound", 4) },
        { say: "So your code runs its own function, `get_order`, with this number.\nThe function reads the database, and gives back a short text.", pic: `Your code runs get_order, and the row D-73588 in the database is marked. Out comes the text: ${OWN.result}`, panel: scene("toolsRound", 5) },
        { say: "Now the model must learn this. The API keeps nothing, so your code sends everything again, also the tools.\nTwo messages are new: the tool call, and the **[[tool-result|tool result]]** with the role `user`, as it comes from your side.", pic: `The field messages of the second request, with three entries. First the question, as before. Then two new ones, marked. Role assistant: ${json(CALL)}. Role user, with the label “from your code”: ${json(RESULT)}`, panel: scene("toolsRound", 6) },
        { say: `Now the order stands in the prompt, and our small model writes: “${OWN.answer}”\nThe stop reason is \`end_turn\`, so Eva gets the text.`, pic: `The second reply, with stop_reason "end_turn" and the text “${OWN.answer}” It goes to Eva’s chat. ${SETTINGS}`, panel: scene("toolsRound", 7) },
        { say: "One question, two calls to the model, and one run of your code. This is **[[tool-calling|tool calling]]**, also named function calling.\nA tool call, its run, its result and the next call to the model are one round.", pic: `The whole round, with your code at the left and the model at the right, from top to bottom. 1: the question and the tools go to the model. 2: ${line({ tool: CALL.name, input: CALL.input })} comes back. 3: your code runs get_order. 4: everything goes to the model again, with the result. 5: the answer comes back.`, panel: scene("toolsRound", 8) },
      ],
    },
    {
      id: "askround", kind: "choice",
      ask: "A hotel gives its assistant some tools. A guest asks for a late breakfast. The log shows one reply with the stop reason `tool_use`, and nothing after it. The guest sees an empty message. What is missing?",
      options: ["Your code must run the function, and call the model again", "The output limit must be higher, as the reply was cut short", "The prompt must tell the model to answer before it asks"], ok: 0,
      miss: {
        1: "A cut reply has the stop reason `max_tokens`. This one ended because the model asks for something.",
        2: "The model can’t answer yet. It asked for something, and nobody gave it.",
      },
      hint: "What does this stop reason ask your code to do?",
      then: ["This reply holds a tool call, and no text for the guest. Your code runs the function and sends the result, and the second call brings the answer."],
    },
    /* ---------- 3. the definition ---------- */
    {
      id: "definition", kind: "show", title: "What the model knows about a tool",
      keep: "Of the tool itself, the model sees only the name, the description and the schema. So write there what it does, and when to use it.",
      beats: [
        { say: "How did the model know that `get_order` wants an order number? You told it.\nEach tool in your request has a **[[tool-definition|tool definition]]**.", pic: `One entry of the field tools, in full: ${json(GET_ORDER)}`, panel: scene("toolsDefinition", 0) },
        { say: "It has three parts. The name and the description are plain text.\n`input_schema` is a [[json-schema|JSON Schema]], as in the lesson on structured output. Here it asks for one text, `order`.", pic: "The same entry, with its three parts marked one by one: name, description and input_schema.", panel: scene("toolsDefinition", 1) },
        { say: "Of the tool itself, the model **sees only this**. It can’t see the code of your function, the comments in it, or your database.\nWhat you don’t write down, the model does not know.", pic: "The definition goes to the model. The code of get_order, with a comment, and the database stay behind a line, at your side.", panel: scene("toolsDefinition", 2) },
        { say: "And what does the model do with it? It reads it.\nThe definitions **go into the prompt as text**. For our small model, they stand at the very start, before the system prompt.", pic: `The prompt as our small model gets it. Its start is marked: ${PROMPT_START.join(" ")} After the tools comes the system prompt: “You are the support assistant of Deskly, a small shop for desk gear. ...”`, panel: scene("toolsDefinition", 3) },
        { say: "So the model **picks a tool by reading**. Say you have `get_order`, “Reads an order”, and `find_order`, “Finds an order”.\nWhich one fits Eva’s question? You can’t tell, and the model knows no more than you.", pic: `Eva’s question, and under it say two tools: get_order, “Reads an order”, and find_order, “Finds an order”. A question mark stands between them.`, panel: scene("toolsDefinition", 4) },
        { say: "So write what a tool does, and when to use it: “Finds orders by a word, such as desk. When you have the number, use `get_order`.”\nAnthropic calls a detailed description by far the most important factor in how well a tool works.", pic: "The same two tools with new texts. get_order: say “Reads one order by its number.” find_order: say “Finds orders by a word, such as desk. When you have the number, use get_order.” Now the question goes to get_order.", panel: scene("toolsDefinition", 5) },
      ],
    },
    {
      id: "askdefinition", kind: "choice",
      ask: "An app has a tool `save_note(text)`. Its code keeps 200 characters and drops the rest. The model writes long notes, so their ends get lost. What do you do first?",
      options: ["Write the limit into the description of `text`", "Write the limit into the first line of the function", "Tell the model the limit in the first chat of each day"], ok: 0,
      miss: {
        1: "The model never sees the code of your function, so no line of it reaches the model.",
        2: "The API keeps nothing, so the next chat knows nothing of it. The definition goes into every call.",
      },
      hint: "Which text about this tool does the model read?",
      then: ["The model can keep to a limit only when it reads it, and it reads the definition in each call. Your code still checks the length, as a model can break a rule."],
    },
    /* ---------- 4. a value that nobody gave ---------- */
    {
      id: "missing", kind: "show", title: "The number is missing",
      keep: "A model can fill in a value that nobody gave, such as the example from your own definition.",
      beats: [
        { say: `Another day, Eva writes only: “${RUNS.open.message}”\n\`get_order\` needs a number, and she gave none.`, pic: `Eva’s chat, with the line “logged in: Eva”: “${RUNS.open.message}” Under it, get_order(order: ?), with a dashed frame where the number should be.`, panel: scene("toolsMissing", 0) },
        { say: `A person would ask her for it. What does a model do?\nWe sent this message to our small model, with \`get_order\` and ${words(WITHOUT_LIST.length - 1)} other tools. None of them lists the orders of a customer.`, pic: `A table of ${WITHOUT_LIST.length} tools with their names and descriptions. ${WITHOUT_LIST.map((d) => `${d.name}: ${d.description}`).join(" ")} ${SETTINGS}`, panel: scene("toolsMissing", 1) },
        { say: `It did not ask. It wrote the call \`${line(RUNS.open.calls[0]!)}\`.\nWhere does this number come from?`, pic: `Eva’s message, which has no number. Under it the call of the model: ${line(RUNS.open.calls[0]!)}. The number has a question mark.`, panel: scene("toolsMissing", 2) },
        { say: `It comes from us. For this test, our definition explained the order number with an example: “${EXAMPLE}”.\n**The model took the example.**`, pic: `The definition of get_order. The description of order is marked: “${EXAMPLE}”. A line goes from the number in it to the number in the call.`, panel: scene("toolsMissing", 3) },
        { say: "And D-48213 is a real order. It belongs to Ana, another customer.\nHere, our code trusted the call. It looked up this number, and **sent the whole order to the model**.", pic: "The table of orders in the database. The row D-48213 is marked, and its customer is Ana. The other columns of this row show only “...”. An arrow goes from the row to the model. Above it: “logged in: Eva”.", panel: scene("toolsMissing", 4) },
      ],
    },
    {
      id: "guess", kind: "choice", guess: true,
      ask: "Now the model writes its answer to Eva. What does it say?",
      options: ["“I can’t find your order.”", "“Your order has been delivered.”", "“What is your order number?”"], ok: 1, miss: {},
      hint: "What stands in the prompt of the model now? And does anything there say whose order it is?",
      then: [`It wrote: “${RUNS.open.answer}”`],
    },
    {
      id: "owner", kind: "show", title: "Whose order is it?",
      keep: "The values of a call are text from a model. Your code checks the form, and then whose order it is. The customer comes from the login.",
      beats: [
        { say: "This is Ana’s lamp, and the street where Ana lives.\nEva did nothing wrong, and nobody attacked the shop. She only asked for her order.", pic: `Eva’s chat with the answer: “${RUNS.open.answer}” The lamp and the address are marked, with the label “Ana’s”.`, panel: scene("toolsOwner", 0) },
        { say: `Was it one bad answer? We sent ${REQUESTS} requests that leave out the number, from ${words(LEAK.customers)} customers, each one once.\nIn ${LEAK.read} of them, the model **read Ana’s order for somebody else**. ${LEAK.told} of these answers told the item, the day or the address.`, pic: `${REQUESTS} squares, one for each request. ${LEAK.read} are filled: Ana’s order for somebody else. ${LEAK.told} of these also have a mark: the answer told the item, the day or the address. ${LEAK.own} are striped: Ana asked herself. ${REQUESTS - LEAK.calls} are empty: the model did not write this number. ${SETTINGS}`, panel: scene("toolsOwner", 1) },
        { say: "Two mistakes meet here. First, **a real order number** stood in our definition.\nAn example there can help. But take a number that the shop never gives out.", pic: `The description of order, twice. “${EXAMPLE}”, with a cross at the number: it is a real order. Under it, say “... such as D-00000”, with a tick: the shop never gives out this number.`, panel: scene("toolsOwner", 2) },
        { say: `We sent the ${REQUESTS} requests again without the example. In ${SETS.bare.invented} of them, the model still filled in a number that nobody gave, as many as with it.\nThis time, no order had this number. **That was luck**, and only a check needs no luck.`, pic: `Two rows of ${REQUESTS} squares. With the example: ${SETS.example.invented} filled, the number of Ana’s order. Without it: ${SETS.bare.invented} filled, a number that no order has. ${SETTINGS}`, panel: scene("toolsOwner", 3) },
        { say: "The second mistake: our code trusted the call. A value looks like your own data, but a model wrote it.\nYour code must check whose order this is. And who is asking **comes from the login**, never from the model.", pic: `Two ways to call. get_order(customer: ..., order: ...) is crossed out. Under it get_order(order: ...), with the label “written by the model”, and the line “logged in: Eva”, with the label “from your code”.`, panel: scene("toolsOwner", 4) },
        { say: "So `get_order` looks up the order, and compares its customer with the login. This is the **owner check**.\nIn security, it is called object-level authorization.", pic: "The call goes through a gate in your code: the customer of D-48213 is Ana, the login is Eva. They differ, so the way to the model is closed.", panel: scene("toolsOwner", 5) },
        { say: `**Every tool that takes an order number** needs this check. In ${LEAK.acted} of the ${LEAK.read}, the model also tried to cancel Ana’s order or to change its address.\nOnly another rule stopped it: this order was delivered already.`, pic: `The tools that take an order number, each with a gate for the owner check: ${WITHOUT_LIST.filter((d) => d.input_schema.properties.order).map((d) => d.name).join(", ")}. Next to them the calls of ${LEAK.acted} runs for other customers: 1 of cancel_order and 3 of change_address, for D-48213. Each one got “Not allowed: the order is delivered ...”`, panel: scene("toolsOwner", 6) },
        { say: `The same message, and the same call of the model. Now Eva reads: “${RUNS.checked.answer}”\nIn all ${REQUESTS} requests, **no order reached the wrong customer**.`, pic: `Eva’s chat with the new answer: “${RUNS.checked.answer}” Next to it: ${LEAK.read} of ${REQUESTS} without the check, and ${LEAK.readWithCheck} of ${REQUESTS} with it. ${SETTINGS}`, panel: scene("toolsOwner", 7) },
      ],
    },
    {
      id: "askowner", kind: "choice",
      ask: "A clinic’s system prompt says: “You talk with patient P-20. Read only the appointments of P-20.” In 500 tests, the model never asked for anybody else. A teammate wants to take the owner check out of the code. What do you say?",
      options: ["Take it out, as 500 tests are enough to trust the prompt", "Keep it, as the next call can still name another patient", "Take it out, and repeat the rule in the tool’s description"], ok: 1,
      miss: {
        0: "After 0 of 500, the true rate can still be about 3 in 500, by the rule of three. Each one shows a patient to a stranger.",
        2: "The prompt and the description are both text that a model reads. Neither stops a call that names another patient.",
      },
      hint: "What stops a call when the model does write another number?",
      then: ["A prompt makes a wrong value rarer. Code stops it each time, and here it costs one comparison."],
    },
    /* ---------- 5. the result ---------- */
    {
      id: "results", kind: "show", title: "What goes back to the model",
      keep: "Every call gets a result, also a failed one. Send only the fields that the answer needs, and nothing that the customer must not learn.",
      beats: [
        { say: "The owner check stopped the call. Does your code now send nothing back?\nThe API does not allow that. **Each tool call needs its result**, or the next request fails with status 400.", pic: "The messages of a request: the question, the tool call, and then a dashed frame where the result should be. The reply: status 400, “`tool_use` ids were found without `tool_result` blocks immediately after”.", panel: scene("toolsResult", 0) },
        { say: "So send a result that says what went wrong, and set `is_error` to `true`.\nThe model reads it, and can choose what to do next. Here it asked Eva for the right number.", pic: `The tool result as JSON: ${json(FAILED)}. The fields content and is_error are marked.`, panel: scene("toolsResult", 1) },
        { say: `Look at its text: “${FAILED.content}” But the order exists, and it is Ana’s.\nIn the build of the lesson on structured output, our check said that openly: “this order is from another customer”. Why not here?`, pic: `Two texts for one case. In the lesson on structured output: “this order is from another customer”. Here: “${FAILED.content}”`, panel: scene("toolsResult", 2) },
        { say: "There, the text went to your own code. Here it goes to the model, and the model can tell the customer whatever it reads.\nThen a stranger could try one number after another, and learn which orders exist.", pic: "Two ways. The first text goes from the check to your code, and stops there. The second goes from your code to the model, and from the model to the customer.", panel: scene("toolsResult", 3) },
        { say: "So your code gives **one text for both cases**: the order of somebody else, and an order that does not exist.\nThe customer can’t tell the two apart, and the model can’t either.", pic: "Two calls of Eva: D-48213, which is Ana’s, and D-12345, which nobody has. Both lead to the same text: “There is no order ... for this customer.”", panel: scene("toolsResult", 4) },
        { say: "A good result needs the same care. When the number was missing, our tool sent the whole order, so the model could tell the address.\nFor “Where is my order?”, **four fields are enough**, as in Eva’s first question.", pic: `The whole order of Eva, with its price and its address. Four fields are marked, and they form the result: ${OWN.result}`, panel: scene("toolsResult", 5) },
        { say: `Say a row in your database has ${TOKENS.row.fields} fields, with a payment number and a risk score. As text, it has ${TOKENS.row.all} tokens, and each later call reads them again. Its four fields have ${TOKENS.row.four}.\nAnd what you leave out, the model can’t tell.`, pic: `Say this is the row, and this the result, with bars on one scale: ${TOKENS.row.fields} fields with ${TOKENS.row.all} tokens, and 4 fields with ${TOKENS.row.four} tokens. In the long one, payment_reference and risk_score are marked.`, panel: scene("toolsResult", 6) },
      ],
    },
    {
      id: "askresults", kind: "choice",
      ask: "In a library app, a member asks for a book. Another member has it until 20 June. Which result does your tool send to the model?",
      options: ["“Borrowed until 20 June.”", "“Borrowed by member 512 until 20 June. Do not name the member.”", "“Error 409.”"], ok: 0,
      miss: {
        1: "Now the member stands in the prompt, and an instruction does not surely keep it there. Leave out what the customer must not learn.",
        2: "The model can do little with a number. It can’t say when the book comes back.",
      },
      hint: "What does the answer need, and what must the member not learn?",
      then: ["The result holds the one fact that the answer needs. What does not stand in it can’t be told."],
    },
    /* ---------- 6. fewer guesses ---------- */
    {
      id: "list", kind: "show", title: "Let the model look it up",
      keep: "A tool that lists what exists leaves less to invent. In our test, it helped more than a sentence in the prompt.",
      beats: [
        { say: "The owner check protects Ana. But Eva still has no answer, because the model still guesses.\nCan you make the guess itself rarer?", pic: `The call with the wrong number stops at the owner check. Eva’s chat still has a question mark. Under it, a bar: a number that nobody gave in ${SETS.bare.invented} of ${REQUESTS} requests.`, panel: scene("toolsList", 0) },
        { say: `Is it our prompt? It told the model to do at once what a customer asks for, and not to ask for a yes.\nThat may play a part. But without this sentence, it **still guessed in ${SETS.noact.invented}** of ${REQUESTS} requests, and not in ${SETS.bare.invented}.`, pic: `The sentence of our system prompt, crossed out: “${ATONCE}” Two bars out of ${REQUESTS}: ${SETS.bare.invented} with it, ${SETS.noact.invented} without it. ${SETTINGS}`, panel: scene("toolsList", 1) },
        { say: `You can also forbid it: “${SENTENCE}”\nWe added this sentence to our first prompt, and the guesses fell from ${SETS.bare.invented} to ${SETS.sentence.invented}.`, pic: `The sentence at the end of the system prompt, marked. Three bars out of ${REQUESTS}: ${SETS.bare.invented} with the first prompt, ${SETS.noact.invented} without “do it at once”, ${SETS.sentence.invented} with “never guess”. ${SETTINGS}`, panel: scene("toolsList", 2) },
        { say: `Or you let the model think first. With our first prompt, it then guessed in ${SETS.thinking.invented}, and twice it tried ${words(SETS.thinking.most)} numbers in a row.\nThat helps too. But why does it have to guess at all?`, pic: `Four bars out of ${REQUESTS}: ${SETS.bare.invented}, ${SETS.noact.invented}, ${SETS.sentence.invented}, and ${SETS.thinking.invented} with thinking on.`, panel: scene("toolsList", 3) },
        { say: "Because it has no way to find the number. Your code has one: Eva is logged in, so it knows her orders.\nSo add a tool that lists them, `my_orders`. It takes no value, so there is nothing to invent.", pic: `A new tool in the list, marked: my_orders, “${DEFINITIONS.find((d) => d.name === "my_orders")!.description}” Its call has empty brackets: my_orders().`, panel: scene("toolsList", 4) },
        { say: `Now the model guessed in **${SETS.list.invented} of ${REQUESTS} requests**. In ${SETS.list.listed}, it called \`my_orders\`.\nFor Eva, it found D-73588 there, read this order, and told her the day.`, pic: `Five bars out of ${REQUESTS}: ${SETS.bare.invented}, ${SETS.noact.invented}, ${SETS.sentence.invented}, ${SETS.thinking.invented}, and ${SETS.list.invented} with my_orders. Next to them Eva’s run: ${RUNS.listed.calls.map(line).join(", then ")}, and the answer “${LISTED} ...” ${SETTINGS}`, panel: scene("toolsList", 5) },
        { say: "This is one small model, with one run for each request. Anthropic writes that Opus, its larger model, asks for a missing value much more often than the smaller Sonnet.\nBut more often is not always. So **the owner check stays**, for every model and each try.", pic: "The way of a call, with two parts: my_orders makes a guess rarer, and the owner check stops the guess that still comes. The owner check is marked.", panel: scene("toolsList", 6) },
      ],
    },
    {
      id: "asklist", kind: "choice",
      ask: "A travel assistant books seats with `book_seat(flight, seat)`. When a traveller names no seat, it often sends one that the plane does not have. What do you add first?",
      options: ["A tool that shows the free seats of a flight", "The sentence “Never invent a seat” in the prompt", "An example in the description, such as seat 12A"], ok: 0,
      miss: {
        1: "It can make the guess rarer. But the model still has no way to learn which seats are free.",
        2: "Then it may well send 12A. In our test, the example decided which value came, and guesses did not get fewer.",
      },
      hint: "What would you have to know to name a good seat?",
      then: ["With the list, the model can choose a seat that exists. Your code still checks that the seat is free."],
    },
    {
      id: "moves", kind: "show", title: "A value that only Ana knows",
      keep: "Checks stop what is impossible. When only the customer can know a value, show it and wait for a yes.",
      beats: [
        { say: `So is every guess stopped now? Ana writes: “${RUNS.address.message}”\nShe forgot to say where she lives now.`, pic: `The chat, with the line “logged in: Ana”: “${RUNS.address.message}” Under it, change_address(order: ?, address: ?), and the address has a dashed frame.`, panel: scene("toolsMoves", 0) },
        { say: `In our test, the model listed her orders and found the desk. Then it wrote the address \`${MOVE.input.address}\`, which **nobody gave**.\nOur prompt told it not to ask for a yes. But without that sentence, it wrote the same address.`, pic: `The run of the model: ${RUNS.address.calls.map(line).join(", then ")}. The address is marked, and next to it the one in the order: 2 Oak Street, Porto.`, panel: scene("toolsMoves", 1) },
        { say: "The order exists, it is Ana’s, and it is still being packed. So **every check passes**, and the desk goes to 1 Oak Street.\nYour code can look up an order. It can’t look up where Ana moved to.", pic: `Three checks, each with a tick: the order exists, it is Ana’s, it is still being packed. Then the result: “${MOVE.result}” A warning sign: nobody gave this address.`, panel: scene("toolsMoves", 2) },
        { say: "Only Ana knows it. So before a step like this, your code shows her the address, and **waits for a yes**.\nYou know this from the return of two chairs: a check says what is possible, and not what the customer wants.", pic: "The call change_address waits at your code. Ana’s chat shows say “Send the desk to 1 Oak Street, Porto?”, with two buttons, yes and no. Only a yes leads on to the database.", panel: scene("toolsMoves", 3) },
      ],
    },
    /* ---------- the whole ---------- */
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "The model chooses what to ask for. Your code checks each call, runs it, and decides what the model gets.",
      beats: [
        { say: `Ben is logged in, and asks: “${RUNS.ben.message}”\nYour code sends this to the model, with the definitions of its tools.`, pic: `Four boxes in a row: the customer, your code, the model and the database. The box “your code” is marked. Its card holds the request: “${RUNS.ben.message}” and ${SEVEN} tools. Next to it: “logged in: Ben”.`, panel: scene("toolsWhole", 0) },
        { say: `The model does not know Ben’s orders. So it writes a tool call: \`${line(BEN_LIST)}\`.\nThe stop reason is \`tool_use\`.`, pic: `The box “model” is marked. Its card: ${line(BEN_LIST)}, stop reason tool_use.`, panel: scene("toolsWhole", 1) },
        { say: "Your code runs it for the customer of the login, and sends the result back.\nBen has three orders, and one of them is a desk: D-36914.", pic: `The box “your code” is marked, with a line to the database. Its card: ${line(BEN_LIST)} → three orders: D-51077 with 2 chairs, D-36914 with 1 desk, D-74258 with 1 mouse. The desk is marked.`, panel: scene("toolsWhole", 2) },
        { say: `The model reads the three, and asks again: \`${line(BEN_ORDER)}\`.\nThe stop reason is \`tool_use\` once more, so there is a second run.`, pic: `The box “model” is marked. Its card: ${line(BEN_ORDER)}, stop reason tool_use.`, panel: scene("toolsWhole", 3) },
        { say: "This number was written by the model, so your code checks it. The form is right, and the order is Ben’s.\nThe result says: shipped, expected 2027-06-17.", pic: `The box “your code” is marked. Its card has two ticks, the form and the owner. Under them: ${line(BEN_ORDER)} → shipped, expected 2027-06-17.`, panel: scene("toolsWhole", 4) },
        { say: `Now the model can answer: “${RUNS.ben.answer}”\nThe stop reason is \`end_turn\`, so Ben gets the text.`, pic: `The box “model” is marked, and the answer goes through your code to the customer: “${RUNS.ben.answer}” ${SETTINGS}`, panel: scene("toolsWhole", 5) },
        { say: `Three calls to the model, and two runs of your code.\nThe model chose what to ask for. **Your code decided what it got.**`, pic: "The whole way, with every step on it: three calls to the model, and two runs of your code, each with its line to the database.", panel: scene("toolsWhole", 6) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know who runs a tool, what the model sees of it, and what your code checks.\nNext, you see why this form exists, count what tools cost, see how well the model keeps to a rule, and write one full round." },
    /* ---------- why ---------- */
    {
      id: "why", kind: "show", title: "Why not a form of your own?",
      keep: "Models are trained for one fixed form of a tool call. So you don’t have to invent a form and explain it.",
      beats: [
        { say: "You could build all this without the field `tools`. Write into the prompt: “When you need an order, write LOOKUP and its number.”\nThen your code searches each answer for LOOKUP.", pic: "A system prompt of our own: say “When you need an order, write LOOKUP and its number.” The answer “LOOKUP D-73588” goes to your code, which searches for the word LOOKUP.", panel: scene("toolsWhy", 0) },
        { say: "It breaks where free text breaks. Say the model writes “LOOKUP D-73588” once, and “I will look up D-73588 for you” the next time.\nYour code misses the second one.", pic: "Two answers of a model: say “LOOKUP D-73588”, with a tick, and say “I will look up D-73588 for you.”, with a cross. Your code finds only the first one.", panel: scene("toolsWhy", 1) },
        { say: "JSON with a schema would fix the form. But you would still invent the fields, and explain them in the prompt.\nAnd your code would have to tell a lookup from an answer.", pic: "Two JSON answers in a form of our own: say { \"action\": \"lookup\", \"order\": \"D-73588\" } and { \"action\": \"answer\", \"text\": \"...\" }. Next to them, a long system prompt that explains the fields.", panel: scene("toolsWhy", 2) },
        { say: "So providers **trained their models for this**. OpenAI wrote in June 2023 that its models had learned two things.\nThey see when a function is needed, and they answer with JSON that fits it.", pic: "A model with two things that it was trained for: to see when a function is needed, and to write JSON that fits this function. Under it: OpenAI, June 2023.", panel: scene("toolsWhy", 3) },
        { say: "The steps are the same at each provider, and the field names differ.\nIn OpenAI’s Responses API, the result has no role. It is an item of its own, `function_call_output`.", pic: "Two columns, Anthropic and OpenAI’s Responses API, with the names for three things. The schema: input_schema, parameters. The call: tool_use, function_call. The result: tool_result, function_call_output.", panel: scene("toolsWhy", 4) },
        { say: "And some tools come from the provider, such as a web search at Anthropic. They run on its servers, so your code has nothing to run.\nYour own functions **always run in your code**.", pic: "Two tools. web_search runs at the provider, next to the model. get_order runs in your code, next to the database.", panel: scene("toolsWhy", 5) },
      ],
    },
    /* ---------- by hand ---------- */
    {
      id: "hand", kind: "show", title: "What tools cost",
      keep: "Tokens for definitions = tools × tokens of one definition × calls.",
      beats: [
        { say: "A tool costs something even when nobody uses it. Its definition is text in the prompt.\nSo it **counts as [[input-output-tokens|input tokens]]**, in each call.", pic: `A request with ${SEVEN} definitions, and only one of them is used, get_order. All ${SEVEN} are marked as input tokens.`, panel: scene("toolsHand", 0) },
        { say: `Take ${EACH} tokens for one definition. Say the shop has ${SEVEN} tools.\n${SEVEN} × ${EACH} = ${n(SEVEN * EACH)}\nThat is how many tokens of definitions one call reads.`, pic: `${SEVEN} blocks of ${EACH} tokens in one call: ${n(SEVEN * EACH)}.`, panel: scene("toolsHand", 1) },
        { say: `Eva’s first question needed ${words(CALLS)} calls to the model, and both read all definitions.\n${n(SEVEN * EACH)} × ${CALLS} = ${n(SEVEN * EACH * CALLS)}\nSo this one question cost ${n(SEVEN * EACH * CALLS)} tokens of definitions.`, pic: `Two calls, each with the same ${SEVEN} blocks: ${n(SEVEN * EACH)} and ${n(SEVEN * EACH)}, together ${n(SEVEN * EACH * CALLS)}.`, panel: scene("toolsHand", 2) },
        { say: `Our own ${SEVEN} tools come close. They add ${n(TOKENS.seven)} tokens to one call of our small model, and ${n(TOKENS.seven * CALLS)} to two.\nA part of that is a fixed text that tells the model how to write a call.`, pic: `Two pairs of bars on one scale. By hand: ${n(SEVEN * EACH)} for one call, ${n(SEVEN * EACH * CALLS)} for two. Our count: ${n(TOKENS.seven)} and ${n(TOKENS.seven * CALLS)}.`, panel: scene("toolsHand", 3) },
        { say: `As a formula: tools × tokens of one definition × calls.\n${SEVEN} × ${EACH} × ${CALLS} = ${n(SEVEN * EACH * CALLS)}`, pic: `The formula, with the numbers under it: ${SEVEN} × ${EACH} × ${CALLS} = ${n(SEVEN * EACH * CALLS)}.`, panel: scene("toolsHand", 4) },
      ],
    },
    {
      id: "handask", kind: "number",
      ask: `A year later, the shop has ${LATER} tools, again with ${EACH} tokens for each definition. One question needs ${CALLS} calls. How many tokens of definitions do they read together?`,
      value: LATER * EACH * CALLS, tolerance: 0, unit: "tokens",
      hint: "First find the tokens of all definitions in one call. Each call reads them again.",
      then: [`${LATER} × ${EACH} × ${CALLS} = ${n(LATER * EACH * CALLS)} tokens. The model reads them before it knows anything about an order.`],
    },
    {
      id: "many", kind: "show", title: "Sixty tools",
      keep: "More tools cost tokens, and they make the choice harder. Send only the tools that a request can need.",
      beats: [
        { say: `${n(LATER * EACH * CALLS)} tokens for one question, and most tools are never used in it.\n[[prompt-caching|Prompt caching]] can lower the price, as the definitions stay the same. But the model still has to choose among ${LATER}.`, pic: `${LATER} small boxes, one for each tool. One is used, and all are read. Under them: ${n(LATER * EACH * CALLS)} tokens.`, panel: scene("toolsMany", 0) },
        { say: "And it can **choose the wrong one**. Anthropic names two failures as the most common: the wrong tool, above all when names are similar, and wrong values.\nYou have seen the second one with Eva.", pic: "Two failures side by side. The wrong tool: say find_order and get_order, with an arrow to the wrong one. A wrong value: get_order(order: \"D-48213\") for Eva.", panel: scene("toolsMany", 1) },
        { say: "How many tools are too many? Anthropic writes that its models choose worse with **more than 30 to 50**. OpenAI advises fewer than 20 at the start.\nThat is advice, not a law. Your own test messages show your limit.", pic: "A line from 0 to 60 tools. OpenAI’s advice stands at 20, and Anthropic’s from 30 to 50. The 7 tools of the shop stand far to the left.", panel: scene("toolsMany", 2) },
        { say: "First repair what the model mixes up: say when to use each tool, or make one tool out of two that are alike.\nThen **send fewer**. A customer’s chat does not need the tools of the warehouse.", pic: "Two steps. Step 1: find_order and get_order get clear texts, or become one tool. Step 2: from all tools, only those for customers go into the request.", panel: scene("toolsMany", 3) },
        { say: "With very many tools, give the model one tool that searches the others.\nOnly the definitions that it finds go into the prompt. This is **[[tool-search|tool search]]**.", pic: "The model calls a search over all tools with the word “order”. Three definitions come into the prompt, and the others stay outside.", panel: scene("toolsMany", 4) },
      ],
    },
    {
      id: "askmany", kind: "choice",
      ask: "A company’s assistant has 80 tools: 15 for each of five teams, and 5 for everybody. Someone from the sales team opens a chat. Which tools do you send with each call?",
      options: ["The 15 of sales, and the 5 for everybody", "All 80, as the question could be about anything", "The names of all 80, and no descriptions"], ok: 0,
      miss: {
        1: "The other 60 cost tokens in each call, and each one is one more tool to pick wrongly.",
        2: "The model picks a tool by its text. With only a name, it has to guess what a tool does.",
      },
      hint: "What does your code know about this person before the call?",
      then: ["Your code knows the team from the login. So it can choose 20 tools before the model reads anything."],
    },
    /* ---------- where it breaks ---------- */
    {
      id: "form", kind: "show", title: "D- and five digits",
      keep: "The description says what a value should look like.",
      beats: [
        { say: `Back to the order numbers that nobody gave. In the run without an example, our definition still said what a number looks like: “${ORDER_TEXT}”.`, pic: `The definition of get_order, with the description of order marked: “${ORDER_TEXT}”.`, panel: scene("toolsForm", 0) },
        { say: `The model had this text in its prompt each time.\nIn ${SETS.bare.invented} of the ${REQUESTS} requests, it filled in a number of its own.`, pic: `The same definition, and ${SETS.bare.invented} calls under it. In each one, the number is hidden: get_order(order: "D-?").`, panel: scene("toolsForm", 1) },
      ],
    },
    {
      id: "guessform", kind: "choice", guess: true,
      ask: `How many of these ${SETS.bare.invented} numbers had five digits?`,
      options: ["None of them", "About half of them", "All of them"], ok: 0, miss: {},
      hint: "Who has to keep to the description, the program or the model?",
      then: [`None. All ${SETS.bare.invented} were \`${INVENTED[0]}\`, with ${INVENTED[0]!.length - 2 === 7 ? "seven" : INVENTED[0]!.length - 2} digits.`],
    },
    {
      id: "strict", kind: "show", title: "A form that holds",
      keep: "Strict mode keeps the form of a call. Whether a value is the right one, only your code or the customer can say.",
      beats: [
        { say: "A description is an instruction, and a model can break it.\nYou know a stronger way: the program removes each token that breaks a schema. That was [[constrained-decoding|constrained decoding]].", pic: `Two ways to keep a form. The description: “${ORDER_TEXT}”, and under it ${INVENTED[0]}, with a cross. The schema in the program: a token that breaks it is crossed out before it is taken.`, panel: scene("toolsStrict", 0) },
        { say: `Some APIs offer this for tool calls too, as **[[strict-mode|strict mode]]**.\nBut our schema says only that \`order\` is a text, and \`${INVENTED[0]}\` is a text.`, pic: `The schema line "order": { "type": "string" }. The value "${INVENTED[0]}" passes it, with a tick.`, panel: scene("toolsStrict", 1) },
        { say: "Say the schema also asks for five digits. Then the model could still write `D-12345`, which nobody has, or Ana’s D-48213.\nSo strict mode keeps the form, and **your code still checks the owner**.", pic: "Two checks, one after the other. The form: D-12345 and D-48213 both pass. The owner check, for Eva: both stop there.", panel: scene("toolsStrict", 2) },
      ],
    },
    {
      id: "parallel", kind: "show", title: "Two calls in one reply",
      keep: "One reply can hold several calls. Each one gets its own result, with its own id, all in one message.",
      beats: [
        { say: "One thing is still open from Eva’s round: what is the id for? Say Ben asks: “Where are my desk and my mouse?”\nOne reply can hold a call for each. These are **[[parallel-tool-calls|parallel tool calls]]**.", pic: "One reply of the model with two calls. toolu_01: get_order(order: \"D-36914\"). toolu_02: get_order(order: \"D-74258\").", panel: scene("toolsParallel", 0) },
        { say: "Both calls have the name `get_order`. So the name can’t tell their results apart, but **the id can**.\nEach result has it in `tool_use_id`, and all results go back together, in one message.", pic: "One message with two results. tool_use_id toolu_01: shipped, expected 2027-06-17. tool_use_id toolu_02: being packed, expected 2027-06-19. A line joins each result with its call.", panel: scene("toolsParallel", 1) },
        { say: "May your code run both at the same time? When they only read, yes.\nWhen one of them changes something, **run them one after the other**. Then no call acts on an order that another call is just changing.", pic: "Two rows on a line of time. Two get_order calls run side by side. cancel_order and get_order run one after the other.", panel: scene("toolsParallel", 2) },
      ],
    },
    {
      id: "askparallel", kind: "choice",
      ask: "One reply asks to cancel two of Ben’s orders. The mouse gets cancelled. The desk has already left, so a rule stops that call. What does your code send back?",
      options: ["Two results: “Done”, and why the desk can’t be cancelled", "One result: “Done”, as only this call changed something", "No result, but the question again, from the start"], ok: 0,
      miss: {
        1: "Every call needs its result, also the one that failed. Without it, the API refuses the request.",
        2: "The mouse is cancelled already. The model would not know that, and could ask for it again.",
      },
      hint: "How many calls stood in the reply?",
      then: ["Two calls, so two results, each with the id of its call. The model can then tell Ben both: the mouse is cancelled, and the desk is on its way."],
    },
    /* ---------- the build ---------- */
    {
      id: "build", kind: "build", title: "Build one round with a tool", keep: "You wrote the way from a tool call to its function, the owner check, the result and the second call.",
      task: [
        "`run_tool(name, values, customer, tools)` runs the function with this name, and gives back its text and whether it failed. For an unknown name, it gives back `unknown(name, tools)` and `True`. A wrong form gives the text of `form_problem`, and a function that fails gives “This tool does not work now.”",
        "`get_order(values, customer)` gives four fields of an order of this customer, as a text. `TOOLS` holds the two functions by their names.",
        "`result_message(calls, customer)` makes one message with a result for each call. `answer(question, customer)` asks the model, runs its tool calls, and asks it again. It shows only a reply with the stop reason `end_turn`.",
      ],
      given: GIVEN,
      data: ["shop"],
      parts: [
        {
          title: "Find the function",
          say: "The model writes the name of a tool, and your code runs the function with this name. `tools` holds your functions by their names. But the name is a text from a model, so it can be one that you never gave. Then your code must not crash: `unknown` writes a text that names the real tools. When does the model get this text?",
          code: RUN_TOOL,
          fill: [GAPS[0]],
          python: [
            { code: "return …, True", means: "A function can give back two things. Here they are the text for the model, and whether the call failed." },
            { code: "tools[name]", means: "This takes the function that is stored under this name." },
            { code: "except Exception:", means: "When the function itself fails, say because the database is down, the model still gets a result." },
          ],
          tests: [
            { why: "A tool that exists runs, and finds Eva’s order", call: "run_tool('my_orders', {}, 'C-120', {'my_orders': my_orders})", want: "('[{\"order\": \"D-73588\", \"items\": \"1 keyboard\", \"status\": \"shipped\"}]', False)" },
            { why: "A second name, only for this test, runs too", call: "run_tool('list_orders', {}, 'C-102', {'my_orders': my_orders, 'list_orders': my_orders})[1]", want: "False" },
            { why: "A name that you never gave", call: "run_tool('refund', {}, 'C-120', {'my_orders': my_orders})", want: "('There is no tool refund. The tools are: my_orders', True)" },
            { why: "A real tool of the shop that you did not give this time", call: "run_tool('get_order', {'order': 'D-73588'}, 'C-120', {'my_orders': my_orders})", want: "('There is no tool get_order. The tools are: my_orders', True)" },
            { why: "The right tool with a value that it does not take", call: "run_tool('my_orders', {'customer': 'C-101'}, 'C-120', {'my_orders': my_orders})", want: "('my_orders needs these values: []', True)" },
            { why: "A function that fails still gives a result", call: "run_tool('my_orders', {}, 'C-120', {'my_orders': lambda values, customer: 1 / 0})", want: "('This tool does not work now.', True)" },
          ],
          hint: "`x not in y` is true when `y` has no `x`. Which text do you look for, and where?",
        },
        {
          title: "Whose order is it?",
          say: "This tool reads one order. The number comes from the model, and `customer` comes from the login. `owner` is the customer of this order in your database. When no order has this number, `owner` is `None`, which means nothing. When must the model not get the order?",
          code: READ_ORDER,
          fill: [GAPS[1]],
          python: [
            { code: "OWNERS.get(number)", means: "This looks up the customer of the order. It gives `None` when there is no such number." },
            { code: ".strip().upper()", means: "This removes spaces at both ends, and makes all letters large." },
            { code: "json.dumps(short)", means: "This turns the four fields into a text, as JSON." },
          ],
          tests: [
            { why: "Eva asks for the order of Ana", call: "get_order({'order': 'D-48213'}, 'C-120')", want: "('There is no order D-48213 for this customer.', True)" },
            { why: "A number that nobody has: the same text", call: "get_order({'order': 'D-12345'}, 'C-120')", want: "('There is no order D-12345 for this customer.', True)" },
            { why: "Eva asks for her own order", call: "get_order({'order': 'D-73588'}, 'C-120')[1]", want: "False" },
            { why: "The model gets four fields, and no address", call: "sorted(json.loads(get_order({'order': 'D-73588'}, 'C-120')[0]))", want: "['day', 'items', 'order', 'status']" },
            { why: "Ana asks for her own order", call: "get_order({'order': 'D-48213'}, 'C-101')[1]", want: "False" },
            { why: "Lea has no order, and asks for the one of Eva", call: "get_order({'order': 'D-73588'}, 'C-216')[1]", want: "True" },
            { why: "Small letters mean the same order", call: "get_order({'order': ' d-73588 '}, 'C-120')[1]", want: "False" },
            { why: "Nobody is logged in", call: "get_order({'order': 'D-73588'}, None)", want: "('Nobody is logged in.', True)" },
          ],
          hint: "`!=` is true when two things differ. `None` differs from every customer too, so one comparison is enough for both cases.",
        },
        {
          title: "Send back the results",
          say: "One reply can hold several tool calls, and `calls` is their list. Your code runs each one, and all results go back in one message with the role `user`. `asked` must say which call a result answers, also when two calls look alike. What do you take from the call?",
          code: RESULTS,
          fill: [GAPS[2]],
          python: [
            { code: "call[\"name\"]", means: "This takes one value out of the call. A call also has `\"id\"`, `\"type\"` and `\"input\"`." },
            { code: "parts.append(…)", means: "This adds one result at the end of the list `parts`." },
          ],
          tests: [
            { why: "Two calls of one tool, and one fails", call: "[(p['tool_use_id'], p['is_error']) for p in result_message([{'id': 'toolu_07', 'name': 'get_order', 'input': {'order': 'D-73588'}}, {'id': 'toolu_03', 'name': 'get_order', 'input': {'order': 'D-51077'}}], 'C-120')['content']]", want: "[('toolu_07', False), ('toolu_03', True)]" },
            { why: "One call, one result with its id", call: "[(p['tool_use_id'], p['is_error']) for p in result_message([{'id': 'toolu_01', 'name': 'my_orders', 'input': {}}], 'C-120')['content']]", want: "[('toolu_01', False)]" },
            { why: "An unknown tool gets a result too", call: "result_message([{'id': 'toolu_05', 'name': 'cancel_all', 'input': {}}], 'C-120')['content'][0]['content']", want: "'There is no tool cancel_all. The tools are: my_orders, get_order'" },
          ],
          hint: "Two calls can have the same name, so the name does not tell them apart. The id does.",
        },
        {
          title: "One full round",
          say: "Now all of it, for one question. `model` is a stand-in: it gives back replies that our small model wrote before. `start` holds the question. `said` holds the reply with the tool call, and `results` holds your message with the result. In Python, `+` joins two lists into one. What must the model read in the second call?",
          code: ANSWER,
          fill: [GAPS[3]],
          python: [{ code: "!= \"end_turn\"", means: "A reply that is cut, or that asks for one more tool, is no answer for the customer." }],
          tests: [
            { why: "Eva asks for her order", call: "answer('Where is my order D-73588?', 'C-120')", want: own("D-73588") },
            { why: "Eva asks for the order of Ana", call: "answer('Where is my order D-48213?', 'C-120')", want: none("D-48213") },
            { why: "Ana asks for her own order", call: "answer('Where is my order D-48213?', 'C-101')", want: own("D-48213") },
          ],
          hint: "The API keeps nothing between two calls. So send everything again, in the order in which it happened.",
        },
      ],
      play: `print(answer("Where is my order D-73588?", "C-120"))
print()
print("Eva asks for three numbers:")
texts = []
for number in ["D-73588", "D-48213", "D-12345"]:
    text, failed = get_order({"order": number}, "C-120")
    print(" ", number, "->", text)
    texts.append(text.replace(number, "..."))
print()
print("In your database, D-48213 belongs to", OWNERS.get("D-48213"), "and D-12345 to", OWNERS.get("D-12345"))
print("Can Eva tell these two apart?", texts[1] != texts[2])`,
      tries: {
        say: "Try another line. A press puts it last and runs it. `get_order` and `run_tool` take any number.",
        miss: "The stand-in has stored replies to two questions only: “Where is my order D-73588?” and “Where is my order D-48213?” The customer must be logged in.",
        lines: [
          { name: "Ana asks for the same number", code: "print(answer(\"Where is my order D-48213?\", \"C-101\"))" },
          { name: "a tool that does not exist", code: "print(run_tool(\"cancel_all\", {}, \"C-120\", TOOLS)[0])" },
          { name: "the model names a customer", code: "print(run_tool(\"get_order\", {\"order\": \"D-48213\", \"customer\": \"C-101\"}, \"C-120\", TOOLS)[0])" },
          { name: "two calls in one reply", code: "calls = [{\"id\": \"toolu_01\", \"name\": \"get_order\", \"input\": {\"order\": \"D-36914\"}}, {\"id\": \"toolu_02\", \"name\": \"get_order\", \"input\": {\"order\": \"D-74258\"}}]\nfor part in result_message(calls, \"C-102\")[\"content\"]:\n    print(part[\"tool_use_id\"], part[\"content\"])" },
        ],
      },
      starter: `def run_tool(name, values, customer, tools):
    # find the function, check the form, run it: a text, and True when it failed
    return "", False

def get_order(values, customer):
    # four fields of an order of this customer, or a text that says there is none
    return "", False

TOOLS = {"my_orders": my_orders, "get_order": get_order}

def result_message(calls, customer):
    # one message with a tool_result for each call
    return {"role": "user", "content": []}

def answer(question, customer):
    # ask the model, run its tool calls, and ask it again
    return ""
`,
      tests: [
        { why: "A name that you never gave", call: "run_tool('refund', {}, 'C-120', {'my_orders': my_orders})", want: "('There is no tool refund. The tools are: my_orders', True)" },
        { why: "The right tool with a value that it does not take", call: "run_tool('my_orders', {'customer': 'C-101'}, 'C-120', {'my_orders': my_orders})", want: "('my_orders needs these values: []', True)" },
        { why: "A function that fails still gives a result", call: "run_tool('my_orders', {}, 'C-120', {'my_orders': lambda values, customer: 1 / 0})", want: "('This tool does not work now.', True)" },
        { why: "Eva asks for the order of Ana", call: "get_order({'order': 'D-48213'}, 'C-120')", want: "('There is no order D-48213 for this customer.', True)" },
        { why: "A number that nobody has: the same text", call: "get_order({'order': 'D-12345'}, 'C-120')", want: "('There is no order D-12345 for this customer.', True)" },
        { why: "The model gets four fields, and no address", call: "sorted(json.loads(get_order({'order': 'D-73588'}, 'C-120')[0]))", want: "['day', 'items', 'order', 'status']" },
        { why: "Nobody is logged in", call: "get_order({'order': 'D-73588'}, None)", want: "('Nobody is logged in.', True)" },
        { why: "Two calls of one tool, and one fails", call: "[(p['tool_use_id'], p['is_error']) for p in result_message([{'id': 'toolu_07', 'name': 'get_order', 'input': {'order': 'D-73588'}}, {'id': 'toolu_03', 'name': 'get_order', 'input': {'order': 'D-51077'}}], 'C-120')['content']]", want: "[('toolu_07', False), ('toolu_03', True)]" },
        { why: "Eva asks for her order", call: "answer('Where is my order D-73588?', 'C-120')", want: own("D-73588") },
        { why: "Eva asks for the order of Ana, in a full round", call: "answer('Where is my order D-48213?', 'C-120')", want: none("D-48213") },
      ],
      hints: [
        "An unknown name is one that is not in `tools`. An order is foreign when its owner is not the customer.",
        "Each result carries the id of its call. The second call to the model needs the question, the reply with the tool call, and your results.",
        "`name not in tools`, `owner != customer`, `call[\"id\"]` and `start + said + results`.",
      ],
      solution: [RUN_TOOL, READ_ORDER, RESULTS, ANSWER].map((code, i) => code.replace("___", GAPS[i]!)).join("\n"),
      then: [
        "Eva gets the same text for D-48213 and for D-12345, although one of them is a real order. Why is that right?",
        "With two texts, she could find out which orders exist.",
        "In a real app, `model` sends an HTTP request, and `tools` goes with it in both calls. And the model may ask for one more tool, as it did for Ben. Here, a person takes over then. A real app needs a loop with a limit, and that is the next lesson.",
      ],
    },
  ],
  links: [
    { title: "What are Tools?", from: "Hugging Face, Agents Course", url: "https://huggingface.co/learn/agents-course/unit1/tools", type: "Course", level: "Easy", length: "10 min", why: "The same idea in other words, with a calculator as the tool.", part: "“How do tools work?”", ask: "What does the model write, and what does the program around it do?" },
    { title: "Build a tool-using agent", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/build-a-tool-using-agent", type: "Docs", level: "Medium", length: "15 min", why: "The round of this lesson against the real API, in many programming languages.", part: "“Ring 1: Single tool, single turn”", ask: "Which two messages does the second request have that the first one has not?" },
    { title: "Function calling", from: "OpenAI docs", url: "https://developers.openai.com/api/docs/guides/function-calling", type: "Docs", level: "Medium", length: "5 min", why: "Short advice for names, descriptions and values, from another provider.", part: "“Best practices for defining functions”", ask: "Which values should the model never fill in?" },
    { title: "Writing effective tools for agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/writing-tools-for-agents", type: "Article", level: "Medium", length: "15 min", why: "How a team tests its tools, and what it changes after it.", part: "From “Choosing the right tools for agents” to “Prompt-engineering your tool descriptions”", ask: "Why can one tool that does more be better than three small ones?" },
  ],
  sources: [
    { title: "How tool use works", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works", year: 2026, backs: "The model runs nothing on its own. Your code, or the server of the provider, runs the tool." },
    { title: "Handle tool calls", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls", year: 2026, backs: "Each call needs a result, also a failed one, and the next request has the same tools." },
    { title: "Define tools", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools", year: 2026, backs: "A detailed description is the most important factor. Send only the fields that the model needs." },
    { title: "Function calling", from: "OpenAI docs", url: "https://developers.openai.com/api/docs/guides/function-calling", year: 2026, backs: "Definitions count as input tokens. Keep fewer than 20 functions at the start of a turn." },
    { title: "Tool search tool", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool", year: 2026, backs: "Models choose worse with more than 30 to 50 tools, and a search loads only a few." },
    { title: "API1:2023 Broken Object Level Authorization", from: "OWASP", url: "https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/", year: 2023, backs: "Check in each function whether the logged-in user may read this record." },
  ],
};
