"""The build of the lesson `tools`: four parts, tests, wrong answers, play, tries, starter.
Standard library only. check.py runs it with the Python runner of the site.
The orders come from data.json, which make_data.py makes from the world. The replies of the stand-in come from stored.json."""
import json as _json

try:
    STORED
except NameError:
    import pathlib
    STORED = (pathlib.Path(__file__).resolve().parent / "stored.json").read_text()

REPLIES = _json.loads(STORED)["replies"]

GIVEN = '''import json

ORDERS = shop["orders"]
# the number of each order, and the customer it belongs to
OWNERS = {number: order["customer"] for number, order in ORDERS.items()}

def my_orders(values, customer):
    mine = [number for number in OWNERS if OWNERS[number] == customer]
    return json.dumps(mine), False

# the form, as in the lesson on structured output: which values does each tool need?
NEEDS = {"my_orders": [], "list_orders": [], "get_order": ["order"]}

def form_problem(name, values):
    if type(values) is not dict or sorted(values) != NEEDS[name]:
        return name + " needs these values: " + json.dumps(NEEDS[name])
    if not all(type(value) is str for value in values.values()):
        return "Each value of " + name + " must be a text."
    return ""

# a stand-in for the model. Its replies are stored, so the page needs no model.
REPLIES = ''' + repr(REPLIES) + '''

def model(messages):
    """Reads the whole list of messages, as a real API does, and gives back one reply."""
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
        results = results + [part["content"] for part in content if part["type"] == "tool_result"]
        open_ids = [part["id"] for part in content if part["type"] == "tool_use"]
    if open_ids:
        raise ValueError("400: there is no result for the tool call " + json.dumps(open_ids))
    if asked is None:
        raise ValueError("The model got no question. It keeps nothing from the call before.")
    if asked not in REPLIES:
        raise ValueError("This stand-in has no stored reply to this question.")
    stored = REPLIES[asked]
    if not results:
        call = {"type": "tool_use", "id": "toolu_01", "name": stored["call"]["name"], "input": stored["call"]["input"]}
        return {"content": [call], "stop_reason": "tool_use"}
    found = "NONE" if results[-1].startswith("There is no order") else "OWN"
    return {"content": [{"type": "text", "text": stored["answers"][found]}], "stop_reason": "end_turn"}
'''

PARTS = [
    {
        "title": "Find the function",
        "say": "The model writes the name of a tool, and your code looks up the function with this name. `tools` holds the functions by their names. But the name is a text from a model, so it can be one that you never gave it. Then your code must not crash. It sends back a text that the model can use. When does it do that?",
        "code": '''def run_tool(name, values, customer, tools):
    if ___:
        return "There is no tool " + name + ". The tools are: " + ", ".join(tools), True
    problem = form_problem(name, values)
    if problem:
        return problem, True
    return tools[name](values, customer)
''',
        "fill": "name not in tools",
        "tests": [
            {"why": "A tool that exists runs", "call": "run_tool('my_orders', {}, 'C-120', {'my_orders': my_orders})", "want": "('[\"D-73588\"]', False)"},
            {"why": "Another tool that exists runs too", "call": "run_tool('list_orders', {}, 'C-102', {'my_orders': my_orders, 'list_orders': my_orders})[1]", "want": "False"},
            {"why": "Another name that you never gave", "call": "run_tool('refund', {}, 'C-120', {'my_orders': my_orders})", "want": "('There is no tool refund. The tools are: my_orders', True)"},
            {"why": "A name that you never gave", "call": "run_tool('cancel_all', {}, 'C-120', {'my_orders': my_orders})", "want": "('There is no tool cancel_all. The tools are: my_orders', True)"},
            {"why": "The right tool with a value that it does not take", "call": "run_tool('my_orders', {'customer': 'C-101'}, 'C-120', {'my_orders': my_orders})", "want": "('my_orders needs these values: []', True)"},
        ],
        "wrong": ["name in tools", "not name", "name == ''", "tools[name] is None", "values not in tools", "len(tools) == 0", "True", "False", "name != 'my_orders'", "name == 'cancel_all'"],
        "hint": "`x not in y` is true when `y` has no `x`. What is the text that you look for, and where do you look for it?",
        "python": [
            ("return text, True", "A function can give back two things. Here: the text for the model, and whether the call failed."),
            ("tools[name](values, customer)", "This takes the function that is stored under this name, and runs it."),
            ('", ".join(tools)', "This puts the names into one text, with a comma between them."),
        ],
    },
    {
        "title": "Whose order is it?",
        "say": "Now the tool that reads one order. The number comes from the model, and `customer` comes from the login. `owner` is the customer of this order in your table. When no order has this number, `owner` is `None`, which means nothing. In which case does the model get no order?",
        "code": '''def get_order(values, customer):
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
''',
        "fill": "owner != customer",
        "tests": [
            {"why": "Eva asks for her own order", "call": "get_order({'order': 'D-73588'}, 'C-120')[1]", "want": "False"},
            {"why": "The model gets four fields, and no address", "call": "sorted(json.loads(get_order({'order': 'D-73588'}, 'C-120')[0]))", "want": "['day', 'items', 'order', 'status']"},
            {"why": "Eva asks for the order of Ana", "call": "get_order({'order': 'D-48213'}, 'C-120')", "want": "('There is no order D-48213 for this customer.', True)"},
            {"why": "A number that nobody has: the same text", "call": "get_order({'order': 'D-12345'}, 'C-120')", "want": "('There is no order D-12345 for this customer.', True)"},
            {"why": "Ana asks for her own order", "call": "get_order({'order': 'D-48213'}, 'C-101')[1]", "want": "False"},
            {"why": "Lea has no order, and asks for the one of Eva", "call": "get_order({'order': 'D-73588'}, 'C-216')[1]", "want": "True"},
            {"why": "Small letters mean the same order", "call": "get_order({'order': ' d-73588 '}, 'C-120')[1]", "want": "False"},
            {"why": "Nobody is logged in", "call": "get_order({'order': 'D-73588'}, None)", "want": "('Nobody is logged in.', True)"},
        ],
        "wrong": ["owner is None", "owner == customer", "customer is None", "number not in OWNERS", "not owner", "number != customer", "owner != number", "owner != 'C-120'", "owner == 'C-101'", "customer not in number", "True", "False", "owner is not None and owner != customer"],
        "also": ["owner is None or owner != customer", "not owner == customer", "number not in OWNERS or owner != customer"],
        "hint": "`!=` is true when two things differ. `None` differs from every customer number too, so one comparison is enough for both cases.",
        "python": [
            ("OWNERS.get(number)", "This looks up the customer of the order, and gives `None` when there is no such number."),
            (".strip().upper()", "This takes away spaces at both ends, and makes all letters large."),
        ],
    },
    {
        "title": "Send back the result",
        "say": "One reply of the model can hold several tool calls, and each call has an `id`. All results go back together, in one message with the role `user`. Each result must say which call it answers. Which value goes into `tool_use_id`?",
        "code": '''def result_message(calls, customer):
    parts = []
    for call in calls:
        name = call["name"]
        asked = call["id"]
        text, failed = run_tool(name, call["input"], customer, TOOLS)
        parts.append({"type": "tool_result", "tool_use_id": ___, "content": text, "is_error": failed})
    return {"role": "user", "content": parts}
''',
        "fill": "asked",
        "tests": [
            {"why": "One call, one result with its id", "call": "[(p['tool_use_id'], p['is_error']) for p in result_message([{'id': 'toolu_01', 'name': 'my_orders', 'input': {}}], 'C-120')['content']]", "want": "[('toolu_01', False)]"},
            {"why": "Two calls of one tool, in one message", "call": "[(p['tool_use_id'], p['is_error']) for p in result_message([{'id': 'toolu_07', 'name': 'get_order', 'input': {'order': 'D-73588'}}, {'id': 'toolu_03', 'name': 'get_order', 'input': {'order': 'D-51077'}}], 'C-120')['content']]", "want": "[('toolu_07', False), ('toolu_03', True)]"},
            {"why": "A call that failed gets a result too", "call": "result_message([{'id': 'toolu_05', 'name': 'cancel_all', 'input': {}}], 'C-120')['content'][0]['content']", "want": "'There is no tool cancel_all. The tools are: my_orders, get_order'"},
        ],
        "wrong": ["name", "'toolu_01'", "call", "len(parts)", "text", "customer", "failed", "parts", "calls"],
        "hint": "The line above reads it from the call. Two calls can have the same name, so the name does not tell them apart.",
        "python": [
            ("parts.append(…)", "This adds one result to the end of the list `parts`."),
            ("text, failed = …", "The function gives back two things, and each gets a name."),
        ],
    },
    {
        "title": "One full round",
        "say": "Now all of it for one question. `start` holds the question. The model reads it and may ask for a tool. Then you have two new messages: `said` holds the reply of the model with its tool call, and `results` holds your message with the result. You call the model a second time. What must it read now?",
        "code": '''def answer(question, customer):
    start = [{"role": "user", "content": question}]
    reply = model(start)
    if reply["stop_reason"] == "tool_use":
        calls = [part for part in reply["content"] if part["type"] == "tool_use"]
        said = [{"role": "assistant", "content": reply["content"]}]
        results = [result_message(calls, customer)]
        second = ___
        reply = model(second)
    return "".join(part["text"] for part in reply["content"] if part["type"] == "text")
''',
        "fill": "start + said + results",
        "tests": [
            {"why": "Eva asks for her order", "call": "answer('Where is my order D-73588?', 'C-120')", "want": repr(REPLIES["Where is my order D-73588?"]["answers"]["OWN"])},
            {"why": "Eva asks for the order of Ana", "call": "answer('Where is my order D-48213?', 'C-120')", "want": repr(REPLIES["Where is my order D-48213?"]["answers"]["NONE"])},
            {"why": "Ana asks for her own order", "call": "answer('Where is my order D-48213?', 'C-101')", "want": repr(REPLIES["Where is my order D-48213?"]["answers"]["OWN"])},
        ],
        "wrong": ["results", "start", "said", "start + results", "said + results", "start + said", "start + results + said", "results + said + start", "said + results + start", "start + said + results + start"],
        "hint": "The API keeps nothing between two calls. So send everything again, in the order in which it happened.",
        "python": [
            ("a + b", "With two lists, `+` puts the second one behind the first."),
            ('[part for part in … if …]', "This makes a list of all parts for which the condition is true."),
        ],
    },
]

STEP_TESTS = [test for part in PARTS for test in part["tests"]]

STARTER = '''def run_tool(name, values, customer, tools):
    # find the function, check the form, run it. Give back a text and True when it failed
    return "", False

def get_order(values, customer):
    # four fields of an order of this customer, and else a text that says there is none
    return "", False

TOOLS = {"my_orders": my_orders, "get_order": get_order}

def result_message(calls, customer):
    # one message with a tool_result for each call
    return {"role": "user", "content": []}

def answer(question, customer):
    # ask the model, run its tool calls, and ask it again
    return ""
'''

PLAY = '''print(answer("Where is my order D-73588?", "C-120"))
print()
print("Eva asks for three numbers:")
texts = []
for number in ["D-73588", "D-48213", "D-12345"]:
    text, failed = get_order({"order": number}, "C-120")
    print(" ", number, "->", text)
    texts.append(text.replace(number, "…"))
print("In your table, D-48213 belongs to", OWNERS["D-48213"], "and D-12345 to", OWNERS.get("D-12345"))
print("Can Eva tell these two apart?", texts[1] != texts[2])
'''

TRIES = [
    ("Ana asks for the same number", 'print(answer("Where is my order D-48213?", "C-101"))\n'),
    ("The model names a tool that does not exist", 'print(run_tool("cancel_all", {}, "C-120", TOOLS)[0])\n'),
    ("The model writes a customer into the values", 'print(run_tool("get_order", {"order": "D-48213", "customer": "C-101"}, "C-120", TOOLS)[0])\n'),
    ("Two calls in one reply", '''calls = [{"id": "toolu_01", "name": "get_order", "input": {"order": "D-51077"}}, {"id": "toolu_02", "name": "get_order", "input": {"order": "D-36914"}}]
for part in result_message(calls, "C-102")["content"]:
    print(part["tool_use_id"], part["content"])
'''),
]
