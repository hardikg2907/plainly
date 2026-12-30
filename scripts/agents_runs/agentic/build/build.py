"""The build of the lesson `agentic`: five parts, tests, wrong answers, play, tries, starter.
Standard library only. check.py runs it with the Python runner of the site.
The pages come from data.json (make_data.py). The replies of the stand-in come from stored.json (make_stored.py)."""
import json as _json

try:
    STORED
except NameError:
    import pathlib
    STORED = (pathlib.Path(__file__).resolve().parent / "stored.json").read_text()

_S = _json.loads(STORED)
REPLIES, Q = _S["replies"], _S["questions"]

GIVEN = '''import json, math, re

LIMIT = 10
NOT_FOUND = "I could not find this on our pages. A colleague will write to you."

# Keyword search over all pages of the shop: BM25, as in the lesson on hybrid search.
def _words(text):
    return re.findall("[a-z]+-[0-9]+|[a-z0-9]+", text.lower())

_DOCS = {page: _words(text) for page, text in pages.items()}
_MEAN = sum(len(d) for d in _DOCS.values()) / len(_DOCS)

def title_of(text):
    """The first line of a page."""
    return text.split("\\n")[0].lstrip("# ")

def titles(query):
    """The five best pages for this query: name and title, and no text."""
    scores = {}
    for word in sorted(set(_words(query))):
        have = [page for page in _DOCS if word in _DOCS[page]]
        rare = math.log(1 + (len(_DOCS) - len(have) + 0.5) / (len(have) + 0.5))
        for page in have:
            f = _DOCS[page].count(word)
            scores[page] = scores.get(page, 0) + rare * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * len(_DOCS[page]) / _MEAN))
    best = sorted(scores, key=lambda page: (-round(scores[page], 9), page))[:5]
    return json.dumps([{"page": page, "title": title_of(pages[page])} for page in best]) if best else "No page found."

_NAMES = {"two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10, "twelve": 12, "fourteen": 14, "thirty": 30, "fifty": 50}

def numbers(text):
    """The set of all numbers in a text. "9.90" and "9.9" are one number, "1,620" is 1620, and "two" is 2."""
    found = set()
    for n in re.findall("[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+[.,][0-9]+|[0-9]+", text):
        found.add(float(n.replace(",", "") if re.fullmatch("[0-9]{1,3}(,[0-9]{3})+", n) else n.replace(",", ".")))
    found |= {float(_NAMES[w]) for w in re.findall("[a-z]+", text.lower()) if w in _NAMES}
    return {int(n) if n == int(n) else n for n in found}

def names_in(text):
    """The set of all part names in a text, such as G-72."""
    return set(re.findall("[A-Z]+-[0-9]+", text))

FURTHER = " Search further, or say that you could not find the answer."

def note_of(names, finding):
    """What the checks found, as a message for the model. An empty text when they found nothing."""
    if names:
        name = ", ".join(names)
        finding = "a page that you read names " + name + ", and you opened no page about " + name
    return "A check of your answer: " + finding + "." + FURTHER if finding else ""

# A stand-in for the model. It has the replies of recorded runs, so the page needs no model.
REPLIES = json.loads(''' + repr(_json.dumps(REPLIES, ensure_ascii=False, separators=(",", ":"))) + ''')
USED = []

def model(messages):
    """Reads the whole list of messages, as a real API does, and gives back the next reply."""
    question = messages[0]["content"]
    if question not in REPLIES:
        raise ValueError("This stand-in has no stored reply to this question.")
    past = []
    for message in messages[1:]:
        if type(message["content"]) is str:
            past.append(["note", message["content"]])
        elif message["role"] == "assistant":
            past += [[part["name"], part["input"]] for part in message["content"] if part["type"] == "tool_use"]
    stored = REPLIES[question].get(json.dumps(past, ensure_ascii=False))
    if stored is None:
        raise ValueError("This stand-in has no stored reply to these messages.")
    USED.append(question)
    content = [{"type": "text", "text": stored["text"]}] if stored["text"] else []
    content += [{"type": "tool_use", "id": "toolu_" + str(len(messages)), "name": name, "input": values} for name, values in stored["calls"]]
    return {"content": content, "stop_reason": "tool_use" if stored["calls"] else "end_turn"}

def loop(messages, opened):
    """The loop of the last lesson. It calls your run_tool, and gives back the text of the answer. At the limit there is none, so it gives back NOT_FOUND."""
    for step in range(LIMIT):
        reply = model(messages)
        messages.append({"role": "assistant", "content": reply["content"]})
        if reply["stop_reason"] != "tool_use":
            return "".join(part["text"] for part in reply["content"] if part["type"] == "text")
        results = []
        for part in reply["content"]:
            if part["type"] == "tool_use":
                results.append({"type": "tool_result", "tool_use_id": part["id"], "content": run_tool(part["name"], part["input"], opened)})
        messages.append({"role": "user", "content": results})
    return NOT_FOUND
'''

NORD = Q["two-01"]
SHIP = "I order for 30 euros. What do I pay for standard shipping?"
NOT = "'I could not find this on our pages. A colleague will write to you.'"


def last(key, *notes):
    """The text of the stored reply that ends a run: after the note when there is one."""
    ends = [(k, r["text"]) for k, r in REPLIES[Q[key]].items() if not r["calls"] and k.count('["note"') == len(notes) and all(n in k for n in notes)]
    assert len(ends) == 1, (key, ends)
    return repr(ends[0][1])


PARTS = [
    {
        "title": "Keep what it read",
        "say": "The model has two tools. `search_help` gives back titles only, and `read_page` gives back the whole text of one page. Later, your code compares the answer with what the model read. So each opened page goes on the list `opened`. What do you put on this list?",
        "code": '''def run_tool(name, values, opened):
    if name == "search_help":
        return titles(values["query"])
    page = values["page"]
    if page not in pages:
        return "There is no page " + page + "."
    text = pages[page]
    opened.append(___)
    return text

def try_tools(calls):
    opened = []
    for name, values in calls:
        run_tool(name, values, opened)
    return opened
''',
        "fill": "text",
        "also": ["pages[page]"],
        "tests": [
            {"why": "One opened page: its whole text is on the list", "call": "try_tools([('read_page', {'page': 'spring-g-72'})]) == [pages['spring-g-72']]", "want": "True"},
            {"why": "A search opens nothing", "call": "try_tools([('search_help', {'query': 'Nord chair'})])", "want": "[]"},
            {"why": "Search, read, search, read: two pages, in this order", "call": "try_tools([('search_help', {'query': 'Nord chair'}), ('read_page', {'page': 'chair-nord'}), ('search_help', {'query': 'G-72'}), ('read_page', {'page': 'spring-g-72'})]) == [pages['chair-nord'], pages['spring-g-72']]", "want": "True"},
            {"why": "A page that does not exist", "call": "try_tools([('read_page', {'page': 'spring-g-999'})])", "want": "[]"},
        ],
        "wrong": ["page", "name", "values", "titles(page)", "title_of(text)", "opened", "pages", "len(text)", "True", "numbers(text)"],
        "hint": "The number of kilos stands in the text of the page. The name `spring-g-72` does not have it.",
        "python": [
            ("opened.append(…)", "This adds one thing to the end of the list `opened`."),
            ("pages[page]", "This takes the text that is stored under this page name."),
        ],
    },
    {
        "title": "Does the answer stand on a page?",
        "say": "Now the first check: does the answer stand on something that the model read? When it opened no page, the answer stands on nothing, so that case comes first. Then the numbers. `known` starts with the numbers of the question, because the model may repeat them. Then come the numbers of each opened page. After that, the code goes through the numbers of the answer. When does a number go on the list `missing`?",
        "code": '''def no_ground(answer, opened, question):
    if not opened:
        return "you opened no page"
    known = numbers(question)
    for text in opened:
        known = known | numbers(text)
    missing = []
    for number in sorted(numbers(answer)):
        if ___:
            missing.append(str(number))
    if missing:
        return "no page that you opened has these numbers: " + ", ".join(missing)
    return ""
''',
        "fill": "number not in known",
        "also": ["not number in known", "not (number in known)"],
        "tests": [
            {"why": "Only the page of the chair is open, and the answer says 100", "call": f"no_ground('It carries up to 100 kg.', [pages['chair-nord']], {NORD!r})", "want": "'no page that you opened has these numbers: 100'"},
            {"why": "Both pages are open, and the answer says 156", "call": f"no_ground('The G-72 carries up to 156 kg.', [pages['chair-nord'], pages['spring-g-72']], {NORD!r})", "want": "''"},
            {"why": "156 is right, but the page with it was never opened", "call": f"no_ground('It carries up to 156 kg.', [pages['chair-nord']], {NORD!r})", "want": "'no page that you opened has these numbers: 156'"},
            {"why": "30 comes from the customer, and 4.90 from the page", "call": f"no_ground('For 30 euros, you pay 4.90 euros.', [pages['shipping-costs']], {SHIP!r})", "want": "''"},
            {"why": "Two numbers, and no page has them", "call": f"no_ground('It carries 90 to 120 kg.', [pages['chair-nord']], {NORD!r})", "want": "'no page that you opened has these numbers: 90, 120'"},
            {"why": "No page is open, and the answer has no number", "call": f"no_ground('Yes, that is possible.', [], {NORD!r})", "want": "'you opened no page'"},
            {"why": "One page is open, and the answer has no number", "call": f"no_ground('Please look at the product page.', [pages['chair-nord']], {NORD!r})", "want": "''"},
        ],
        "wrong": ["number in known", "number not in opened", "number not in answer", "not number", "number > 100", "number >= 100", "number not in numbers(question)", "number not in numbers(text)", "number != known", "known", "True", "False", "number not in missing", "number == 100", "len(known) == 0", "not known", "not opened"],
        "hint": "`x not in y` is true when `y` does not hold `x`. A number is a problem when no text has it.",
        "python": [
            ("if not opened:", "An empty list counts as false, so this is true when no page was opened."),
            ("known | numbers(text)", "This joins two sets of numbers into one."),
        ],
    },
    {
        "title": "A name that nobody looked up",
        "say": "An answer such as “Please look at the product page” has no number, so the first check lets it pass when a page is open. The second check looks at the pages. The page of the chair names the part G-72. Did the model open a page about G-72? `named` collects each part name on an opened page. `read` collects the parts that an opened page is about. Where does such a page show what it is about?",
        "code": '''def not_read(opened):
    named, read = set(), set()
    for text in opened:
        title = title_of(text)
        named = named | names_in(text)
        read = read | names_in(___)
    return sorted(named - read)
''',
        "fill": "title",
        "also": ["title_of(text)"],
        "tests": [
            {"why": "Only the page of the chair is open. It names G-72", "call": "not_read([pages['chair-nord']])", "want": "['G-72']"},
            {"why": "The page about G-72 is open too", "call": "not_read([pages['chair-nord'], pages['spring-g-72']])", "want": "[]"},
            {"why": "It opened the page of another part", "call": "not_read([pages['chair-nord'], pages['spring-g-51']])", "want": "['G-72']"},
            {"why": "Two chairs, two parts, and one of them was read", "call": "not_read([pages['chair-nord'], pages['chair-opal'], pages['spring-g-51']])", "want": "['G-72']"},
            {"why": "A page that names no part", "call": "not_read([pages['shipping-costs']])", "want": "[]"},
            {"why": "No page is open", "call": "not_read([])", "want": "[]"},
        ],
        "wrong": ["text", "opened[0]", "opened[-1]", "str(opened)", "pages['spring-g-72']", "\"\"", "\"G-72\"", "str(named)", "str(read)"],
        "hint": "The chair’s page has the word G-72 in its text, and it is still a page about the chair.",
        "python": [
            ("named - read", "This takes everything out of the first set that is also in the second."),
            ("set()", "This makes an empty set. A set holds each thing only once."),
        ],
    },
    {
        "title": "One more round, or stop",
        "say": "What does your code do when a check found something? `note` holds the finding as a text, and it is empty when all is fine. Then the answer goes to the customer. When it is not empty, the model may search again. But it can fail again, so there is a limit. `rounds` counts the extra rounds that already ran, and `most` is how many you allow. When may it search again?",
        "code": '''def next_step(note, rounds, most):
    if note == "":
        return "send"
    if ___:
        return "again"
    return "stop"
''',
        "fill": "rounds < most",
        "also": ["most > rounds", "rounds + 1 <= most", "not rounds >= most", "most - rounds > 0"],
        "tests": [
            {"why": "The checks found nothing", "call": "next_step('', 0, 1)", "want": "'send'"},
            {"why": "A finding, and no extra round ran yet", "call": "next_step('You opened no page about G-72.', 0, 1)", "want": "'again'"},
            {"why": "The one extra round is used", "call": "next_step('You opened no page about G-72.', 1, 1)", "want": "'stop'"},
            {"why": "Two rounds are allowed, and one ran", "call": "next_step('You opened no page about G-72.', 1, 2)", "want": "'again'"},
            {"why": "Two rounds are allowed, and two ran", "call": "next_step('You opened no page about G-72.', 2, 2)", "want": "'stop'"},
            {"why": "No extra round is allowed", "call": "next_step('You opened no page about G-72.', 0, 0)", "want": "'stop'"},
            {"why": "The second try is fine, so it goes out", "call": "next_step('', 1, 1)", "want": "'send'"},
        ],
        "wrong": ["rounds <= most", "rounds == most", "rounds > most", "rounds >= most", "rounds != most + 1", "rounds == 0", "rounds < 1", "rounds == 1", "most", "note", "rounds", "True", "False", "rounds + 1 < most", "not rounds", "most > 0"],
        "hint": "With `most` at 1 and `rounds` at 0, it may. With both at 1, it may not.",
        "python": [],
    },
    {
        "title": "Put it together",
        "say": "Now one question goes through everything. `loop` is the agent loop, and it uses your `run_tool`. Then both checks run, and `note_of` writes the finding as a message. The history stays, so the model still has the pages that it read. When the extra round is used and a check still finds something, it is over. `text` holds the last answer of the model, and `NOT_FOUND` is a fixed text of the shop. What does the customer get then?",
        "code": '''def answer(question):
    messages, opened, rounds = [{"role": "user", "content": question}], [], 0
    while True:
        text = loop(messages, opened)
        note = note_of(not_read(opened), no_ground(text, opened, question))
        step = next_step(note, rounds, 1)
        if step == "send":
            return text
        if step == "stop":
            return ___
        messages.append({"role": "user", "content": note})
        rounds = rounds + 1
''',
        "fill": "NOT_FOUND",
        "tests": [
            {"why": "Everything is on one page, so no extra round runs", "call": f"answer({Q['one-04']!r})", "want": last("one-04")},
            {"why": "It searched twice by itself", "call": f"answer({Q['two-11']!r})", "want": last("two-11")},
            {"why": "It stopped after the page of the chair, and the check sent it back", "call": f"answer({Q['two-01']!r})", "want": last("two-01", "G-72")},
            {"why": "It said 15 minutes and had opened no page", "call": f"answer({Q['one-13']!r})", "want": last("one-13", "you opened no page")},
            {"why": "It opened no page, and after the extra round there is still none", "call": f"answer({Q['one-11']!r})", "want": NOT},
            {"why": "After the extra round, there is still no page about the motor", "call": f"answer({Q['two-13']!r})", "want": NOT},
        ],
        "wrong": ["text", "note", "question", "messages", "opened", "step", "rounds", "\"\"", "answer(question)", "loop(messages, opened)", "messages[-1]", "text or NOT_FOUND"],
        "hint": "The last answer failed the check twice. Would you send it to a customer?",
        "python": [
            ("while True:", "This repeats the lines below it until a `return` ends the function."),
            ("a, b, c = x, y, z", "This gives three names a value in one line."),
        ],
    },
]

STEP_TESTS = [test for part in PARTS for test in part["tests"]]

STARTER = '''def run_tool(name, values, opened):
    # "search_help" gives back titles(query). "read_page" gives back the text of the page, and keeps it in opened
    return ""

def try_tools(calls):
    opened = []
    for name, values in calls:
        run_tool(name, values, opened)
    return opened

def no_ground(answer, opened, question):
    # "" when all is fine. "you opened no page", or "no page that you opened has these numbers: 90, 120"
    return ""

def not_read(opened):
    # the part names on opened pages that no opened page has in its title, in order
    return []

def next_step(note, rounds, most):
    # "send", "again" or "stop"
    return ""

def answer(question):
    # the loop, the two checks, at most one extra round, and then an answer or NOT_FOUND
    return ""
'''

PLAY = '''def show(question):
    before = len(USED)
    text = answer(question)
    print(question)
    print("  " + str(len(USED) - before) + " calls of the model:", text)

''' + "".join(f"show({Q[k]!r})\n" for k in ("one-04", "two-11", "two-01", "two-10", "two-13", "one-13", "one-11", "one-28"))

TRIES = [
    ("What does the first search give?", f"print(titles({NORD!r}))\nprint(titles('G-72'))\n"),
    ("An answer that passes all checks and is wrong", f"print(answer({Q['one-19']!r}))\nprint(pages['lost-deliveries'])\n"),
    ("A right answer that the second check stops", f"print(answer({Q['one-29']!r}))\nprint(pages['desk-ember'])\n"),
    ("The number of another part passes the first check", f"both = [pages['chair-nord'], pages['spring-g-51']]\nprint(no_ground('It carries up to 166 kg.', both, {NORD!r}))\nprint(not_read(both))\n"),
]
