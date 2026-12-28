# What the lesson `json` measures: whether an answer parses and has the right fields, what a schema changes in
# the probabilities of the next token, what a model writes for a value that the message does not give, what a
# limit cuts off, what the order of two fields does, and what one retry fixes.
# Writes the counts into src/data/json.json, which keeps every answer, and the data of the build into
# public/data/returns.json.
# Run: python3 scripts/measure_json.py
# The answers of the models stay as they are in the file. With --ask, it asks them again in Ollama.
# "seen" holds four answers of an earlier sampled run, which the lesson shows as examples. No count uses them.
import json, math, pathlib, re, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src/data/json.json"
BUILD_DATA = ROOT / "public/data/returns.json"
OURS, OTHER = "qwen3.5:2b", "qwen3:1.7b"
ITEMS = ["lamp", "chair", "desk", "keyboard", "mouse", "headphones", "shelf", "monitor stand"]
KEYS = ["order", "item", "quantity", "price"]

HEAD = "You work for Deskly, a small shop. A customer wants to return something. "
RULES = f"""{HEAD}Take these fields from the message of the customer.
- order: the order number. It is "D-" and five digits.
- item: what goes back. One of: {", ".join(ITEMS)}.
- quantity: how many of it go back, as a whole number.
- price: the price in euros that the customer paid for one of them, without shipping, after a discount or money back."""
ASK_JSON = "Answer as JSON with the fields order, item, quantity and price."
ONLY_JSON = "Answer with only the JSON, with the fields order, item, quantity and price. No other text and no code fence."
SAY_NULL = "When the message does not give the order number or the price, write null for that field. Never guess it."


def schema(nullable):
    kind = lambda name: {"type": [name, "null"]} if nullable else {"type": name}
    return {"type": "object",
            "properties": {"order": kind("string"), "item": {"type": "string", "enum": ITEMS},
                           "quantity": {"type": "integer"}, "price": kind("number")},
            "required": KEYS, "additionalProperties": False}


# name: (model, last lines of the system prompt, schema, sets of messages, extra settings)
ALL, FULL, MISSING = ["full", "no_order", "no_price", "calc"], ["full"], ["no_order", "no_price"]
# Each message gets its own seed. With one seed for all, their random draws and so their mistakes come together.
SAMPLED = {"temperature": 1, "top_k": 20, "top_p": 0.95}
IN_PROMPT = ONLY_JSON + "\nThe JSON must follow this JSON Schema: " + json.dumps(schema(True), separators=(",", ":"))
RUNS = {
    "asked": (OURS, ASK_JSON, None, ALL, {}),
    "askedSampled": (OURS, ASK_JSON, None, ALL, SAMPLED),
    "only": (OURS, ONLY_JSON, None, ALL, {}),
    "onlySampled": (OURS, ONLY_JSON, None, ALL, SAMPLED),
    "typed": (OURS, ONLY_JSON, False, ALL, {}),
    "typedSampled": (OURS, ONLY_JSON, False, ALL, SAMPLED),
    "nullable": (OURS, ONLY_JSON, True, ALL, {}),
    "told": (OURS, f"{ONLY_JSON} {SAY_NULL}", True, ALL, {}),
    "toldTyped": (OURS, f"{ONLY_JSON} {SAY_NULL}", False, ALL, {}),
    # The same as "told", with the default of our model in Ollama.
    "toldPenalty": (OURS, f"{ONLY_JSON} {SAY_NULL}", True, MISSING, {"presence_penalty": 1.5}),
    "inPrompt": (OURS, IN_PROMPT, True, MISSING, {}),
    "cut": (OURS, f"{ONLY_JSON} {SAY_NULL}", True, FULL, {"num_predict": 30}),
    "otherOnly": (OTHER, ONLY_JSON, None, ALL, {}),
    "otherTyped": (OTHER, ONLY_JSON, False, ALL, {}),
    "otherTold": (OTHER, f"{ONLY_JSON} {SAY_NULL}", True, ALL, {}),
}
# The yes-or-no question on the cost of a return, and on its date. name: (fields in their order, last line)
DECIDE = {
    "reasonFirst": (["reason", "allowed"], "Answer with only JSON with the fields reason and allowed, in this order. reason is one short sentence. allowed is true or false."),
    "allowedFirst": (["allowed", "reason"], "Answer with only JSON with the fields allowed and reason, in this order. allowed is true or false. reason is one short sentence."),
}
RULE = {
    "cost": "The shop pays for the return when the things that go back cost more than 50 euros together. Does the shop pay for this return?",
    "days": "A thing can go back up to 30 days after its delivery. Can this thing go back?",
}
# The message without an order number whose probabilities the lesson shows.
NO_NUMBER = "noorder-16"
# How many the customer bought, when the message says more than go back, and the shop's price of each thing.
BOUGHT = {"calc-01": 5, "calc-03": 6, "calc-09": 1, "calc-10": 3, "calc-11": 5, "calc-15": 6}
LIST_PRICE = {"lamp": 30, "chair": 120, "desk": 250, "keyboard": 70, "mouse": 20, "headphones": 90, "shelf": 25, "monitor stand": 35}


def post(path, body):
    request = urllib.request.Request(f"http://127.0.0.1:11434{path}", json.dumps(body).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=300) as response:
        return json.load(response)


def request(model, system, text, form, extra):
    options = {"temperature": 0, "seed": 1, "num_ctx": 4096, "num_predict": 300, "presence_penalty": 0, "repeat_penalty": 1, **extra}
    body = {"model": model, "stream": False, "think": False, "options": options,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": text}]}
    if form:
        body["format"] = form
    return body


def chat(body):
    reply = post("/api/chat", body)
    return [reply["message"]["content"], reply.get("done_reason"), reply.get("prompt_eval_count")]


def first_tokens(body, place):
    """The probabilities of the next token at one place of the answer: its first token, or the start of the order number."""
    reply = post("/api/chat", {**body, "logprobs": True, "top_logprobs": 20, "options": {**body["options"], "num_predict": 10}})
    written = ""
    for step in reply["logprobs"]:
        if place == "first" or written.rstrip().endswith('"order":'):
            # The runner gives a forbidden token a logprob of -9999.
            return {top["token"]: round(math.exp(top["logprob"]), 6) for top in step["top_logprobs"] if top["logprob"] > -100}
        written += step["token"]
    raise ValueError("the answer has no order number")


def run(name, messages):
    model, last, nullable, sets, extra = RUNS[name]
    form = None if nullable is None else schema(nullable)
    return {m["id"]: chat(request(model, f"{RULES}\n\n{last}", m["text"], form, {**extra, "seed": 7000 + n} if extra is SAMPLED else extra))
            for n, m in enumerate(messages) if m["set"] in sets}


def ask(data):
    messages = data["messages"]
    data["runs"] = {}
    for name in RUNS:
        data["runs"][name] = run(name, messages)
        print(name, len(data["runs"][name]), flush=True)
    by_id = {m["id"]: m for m in messages}
    free = lambda i, last, nullable: request(OURS, f"{RULES}\n\n{last}", by_id[i]["text"], None if nullable is None else schema(nullable), {})
    data["probabilities"] = {
        "first": {m["id"]: {"free": first_tokens(free(m["id"], ASK_JSON, None), "first"), "schema": first_tokens(free(m["id"], ASK_JSON, False), "first")} for m in messages if m["set"] == "full"},
        "order": {"free": first_tokens(free(NO_NUMBER, ONLY_JSON, None), "order"), "schema": first_tokens(free(NO_NUMBER, ONLY_JSON, True), "order")},
    }
    data["decide"] = {}
    for name, (keys, line) in DECIDE.items():
        form = {"type": "object", "properties": {k: {"type": "boolean" if k == "allowed" else "string"} for k in keys}, "required": keys, "additionalProperties": False}
        data["decide"][name] = {c["id"]: chat(request(OURS, f"{HEAD}{RULE[c['family']]}\n\n{line}", c["text"], form, {}))[0] for c in data["cases"]}
        print(name, flush=True)
    data["retries"] = {}
    for run in ("told", "typed"):
        data["retries"][run] = {}
        _, last, nullable, _, _ = RUNS[run]
        for i, (text, _, _) in data["runs"][run].items():
            step, problem = first_step(parse(text), by_id[i], orders_of(messages))
            if step != "ask":
                continue
            body = request(OURS, f"{RULES}\n\n{last}", by_id[i]["text"], schema(nullable), {})
            body["messages"] += [{"role": "assistant", "content": text}, {"role": "user", "content": f"A check of this answer failed: {problem}. Read the message again and answer with only the JSON."}]
            data["retries"][run][i] = [problem, chat(body)[0]]


# ---- reading an answer ----

def parses(text):
    try:
        json.loads(text)
        return True
    except ValueError:
        return False


def parse(text):
    """The JSON of an answer, also after the repair that many programs make: no code fence, then the first { to the last }."""
    if not parses(text):
        text = re.sub(r"^\s*```[a-zA-Z]*\s*|\s*```\s*$", "", text.strip())
        start, end = text.find("{"), text.rfind("}")
        text = text[start:end + 1] if 0 <= start < end else text
    return json.loads(text) if parses(text) else None


def is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def right_types(answer, label):
    return (isinstance(answer, dict) and set(answer) == set(KEYS)
            and (isinstance(answer["order"], str) or (answer["order"] is None and label["order"] is None))
            and isinstance(answer["item"], str) and isinstance(answer["quantity"], int) and not isinstance(answer["quantity"], bool)
            and (is_number(answer["price"]) or (answer["price"] is None and label["price"] is None)))


def right_values(answer, label):
    """Whether each value says what the message says. A number that stands in quotes counts as that number."""
    if not isinstance(answer, dict) or set(answer) != set(KEYS):
        return False
    for key in KEYS:
        value, want = answer[key], label[key]
        if key in ("quantity", "price") and isinstance(value, str) and re.fullmatch(r"\d+(\.\d+)?", value.strip()):
            value = float(value)
        if value != want:
            return False
    return True


NOTHING = re.compile(r"^(unknown|none|null|nil|n/?a|not[ _-]?(given|provided|specified|available|mentioned|found|stated|applicable)|no[ _-]?(order[ _-]?)?(number)?|missing|empty|unspecified|-+|\?+|)$", re.I)


def missing(answer, key):
    """What an answer holds for a field that the message does not give."""
    value = answer[key]
    if value is None:
        return "null"
    if (is_number(value) and value == 0) or (isinstance(value, str) and (NOTHING.match(value.strip()) or re.fullmatch(r"(D-?)?0+|0+([.,]0+)?", value.strip()))):
        return "placeholder"
    return "invented"


# ---- the checks of the build, as the reader writes them ----

def customer_of(message, messages):
    return f"C-{messages.index(message) + 101}"


def orders_of(messages):
    """The shop's table of orders, made from the right answers."""
    orders = {}
    for m in messages:
        if m["order"]:
            price = m["price"] if m["price"] is not None else LIST_PRICE[m["item"]]
            orders[m["order"]] = {"customer": customer_of(m, messages), "things": {m["item"]: [BOUGHT.get(m["id"], m["quantity"]), price]}}
    return orders


KINDS = {"order": (str, type(None)), "item": (str,), "quantity": (int,), "price": (int, float, type(None))}


def first_step(answer, message, orders):
    """What the build does with the first answer, and what its checks found."""
    problem = "the form is wrong"
    if set(answer) == set(KINDS) and all(type(answer[k]) in KINDS[k] for k in KINDS):
        order = orders.get(answer["order"])
        thing = order["things"].get(answer["item"]) if order else None
        if not order:
            problem = "there is no such order"
        elif order["customer"] != customer_of(message, MESSAGES):
            problem = "this order is from another customer"
        elif not thing:
            problem = "this thing is not in the order"
        elif not 1 <= answer["quantity"] <= thing[0]:
            problem = "this quantity is not possible"
        elif answer["price"] is not None and answer["price"] != thing[1]:
            problem = "the price is not the price in the order"
        else:
            problem = ""
    step = "customer" if answer.get("order") is None else "use" if not problem else "ask"
    return step, problem


# ---- the counts ----

def count(data):
    by_id = {m["id"]: m for m in data["messages"]}
    ids = lambda name: [i for i, m in by_id.items() if m["set"] == name]
    run = data["runs"]
    out = {"messages": len(by_id), "sets": {name: len(ids(name)) for name in ALL}}
    for name, answers in run.items():
        read = {i: parse(a[0]) for i, a in answers.items()}
        row = {
            "n": len(answers),
            "atOnce": sum(parses(a[0]) for a in answers.values()),
            "fenced": sum("```" in a[0] for a in answers.values()),
            "types": sum(right_types(read[i], by_id[i]) for i in answers),
            "values": sum(right_values(read[i], by_id[i]) for i in answers),
            "atLimit": sum(a[1] == "length" for a in answers.values()),
        }
        for key, of in (("order", "no_order"), ("price", "no_price")):
            kinds = [missing(read[i], key) for i in ids(of) if i in answers and read[i] is not None]
            if kinds:
                row[key] = {kind: kinds.count(kind) for kind in ("null", "invented", "placeholder")}
        out[name] = row

    # The messages that give every value, and those that lack one.
    full = [i for i, m in by_id.items() if m["order"] is not None and m["price"] is not None]
    out["allGiven"] = {"n": len(full), **{name: sum(right_values(parse(run[name][i][0]), by_id[i]) for i in full) for name in ("only", "typed")}}
    # What "told" writes for a field that the message does not give, and whether it writes null for one that it does.
    out["nullWhenGiven"] = {}
    for key in ("order", "price"):
        given = [i for i, m in by_id.items() if m[key] is not None]
        out["nullWhenGiven"][key] = {"n": len(given), "null": sum(parse(run["told"][i][0])[key] is None for i in given)}
    out["toldUsual"] = sum(parse(run["told"][i][0])["order"] == "D-12345" for i in ids("no_order"))
    out["priceZero"] = {"n": len(ids("no_price")), "zero": sum(parse(run["typed"][i][0])["price"] == 0 for i in ids("no_price"))}

    # Which wrong types the answers have, when only words ask for the right ones.
    wrong = {"numberAsText": 0, "nullWhereGiven": 0, "other": 0}
    for i, a in run["onlySampled"].items():
        answer = parse(a[0])
        if right_types(answer, by_id[i]):
            continue
        text_number = any(isinstance(answer.get(k), str) for k in ("quantity", "price"))
        wrong["numberAsText" if text_number else "nullWhereGiven" if None in answer.values() else "other"] += 1
    out["wrongTypes"] = wrong

    # The invented order numbers of the run whose schema allows null.
    prompt = f"{RULES}\n\n{ONLY_JSON}"
    for name, key in (("typed", "invented"), ("nullable", "inventedWithNull")):
        numbers = [str(parse(run[name][i][0])["order"]) for i in ids("no_order")]
        out[key] = {"n": len(numbers), "usual": numbers.count("D-12345"), "inText": sum(re.sub(r"\D", "", n) in prompt + by_id[i]["text"] for n, i in zip(numbers, ids("no_order")))}

    out["sameInput"] = {model: sum(run[a][i][2] == run[b][i][2] for i in by_id) for model, a, b in (("ours", "only", "typed"), ("other", "otherOnly", "otherTyped"))}

    p = data["probabilities"]
    removed = [100 * (1 - sum(v for t, v in row["free"].items() if t in row["schema"])) for row in p["first"].values()]
    out["removed"] = {"min": round(min(removed)), "max": round(max(removed)), "n": len(removed)}

    out["decide"] = {}
    for name, answers in data["decide"].items():
        for family in RULE:
            cases = [c for c in data["cases"] if c["family"] == family]
            said = {c["id"]: (parse(answers[c["id"]]) or {}).get("allowed") for c in cases}
            out["decide"].setdefault(family, {"n": len(cases), "yes": sum(c["yes"] for c in cases)})[name] = {
                "right": sum(said[c["id"]] is c["yes"] for c in cases), "saidTrue": sum(said[c["id"]] is True for c in cases),
                # Whether the reason names the number that decides the case: the total in euros, or the days.
                "number": sum(bool(re.search(rf"\b{c['n']}\b", str((parse(answers[c["id"]]) or {}).get("reason")))) for c in cases)}

    orders = orders_of(data["messages"])
    steps = {"use": 0, "ask": 0, "customer": 0}
    used_wrong, retried, calculated = 0, {}, 0
    numbers = {"invented": 0, "inventedNull": 0, "noPrefix": 0, "noPrefixRight": 0}
    for i, a in run["told"].items():
        answer = parse(a[0])
        step, problem = first_step(answer, by_id[i], orders)
        steps[step] += 1
        used_wrong += step == "use" and not right_values(answer, by_id[i])
        if step == "ask":
            again = parse(data["retries"]["told"][i][1])
            calculated += problem == "the price is not the price in the order" and by_id[i]["set"] == "calc"
            passes = first_step(again, by_id[i], orders)[0] == "use"
            row = retried.setdefault(problem, {"n": 0, "right": 0})
            row["n"] += 1
            right = passes and right_values(again, by_id[i])
            row["right"] += right
            if problem == "there is no such order":
                if by_id[i]["order"] is None:
                    numbers["invented"] += 1
                    numbers["inventedNull"] += again["order"] is None
                elif "D-" + str(answer["order"]) == by_id[i]["order"]:
                    numbers["noPrefix"] += 1
                    numbers["noPrefixRight"] += right
    out["checks"] = {**steps, "usedWrong": used_wrong}
    out["retry"] = {"quantity": retried["this quantity is not possible"], "price": {**retried["the price is not the price in the order"], "calculated": calculated}, "order": {**retried["there is no such order"], **numbers}, "n": steps["ask"]}
    # The retries of the schema without null, for a message that has no order number.
    again = [(i, a) for i, (_, a) in data["retries"]["typed"].items() if by_id[i]["set"] == "no_order"]
    out["sameNumber"] = {"n": len(again), "same": sum(parse(a)["order"] == parse(run["typed"][i][0])["order"] for i, a in again)}
    return out


def build_data(data):
    """What the build of the lesson reads: the table of orders, and each stored answer with who wrote its message."""
    messages = data["messages"]
    by_id = {m["id"]: m for m in messages}
    stored = [[text, stop, customer_of(by_id[i], messages), {k: by_id[i][k] for k in KEYS}] for i, (text, stop, _) in data["runs"]["told"].items()]
    return {"orders": orders_of(messages), "stored": stored}


data = json.loads(OUT.read_text())
MESSAGES = data["messages"]
if "--ask" in sys.argv:
    ask(data)
# What was sent, for the pictures of the requests.
data["prompts"] = {"rules": RULES, "ask": ASK_JSON, "only": ONLY_JSON, "sayNull": SAY_NULL, "schema": schema(False), "nullable": schema(True)}
data["counts"] = count(data)
# The shop's table that the checks use, for the pictures of the lesson.
data["orders"] = orders_of(data["messages"])
OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
BUILD_DATA.write_text(json.dumps(build_data(data), ensure_ascii=False, separators=(",", ":")) + "\n")
print(json.dumps(data["counts"], indent=1))
