"""The Deskly test world: orders, help pages, tools, a keyword search, the agent loop, and the log."""
import copy, json, math, os, pathlib, re, sys, time, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
RAW = AGENTS / "feasibility/raw"
PAGE_DIR = HERE.parents[3] / "public/takehome/help-centre"
MODEL = "qwen3.5:2b"
BUDGET = 540  # seconds of one run. Then start it again to go on.
START = time.time()

ORDERS = {
    "4410": {"order_id": "4410", "customer": "Ana Silva", "item": "desk chair", "price_eur": 180, "status": "delivered", "delivered_days_ago": 10, "opened": True, "address": "2 Oak Street, Porto"},
    "4411": {"order_id": "4411", "customer": "Ben Koch", "item": "headphones", "price_eur": 90, "status": "delivered", "delivered_days_ago": 19, "opened": True, "address": "8 Ring Road, Bonn"},
    "4412": {"order_id": "4412", "customer": "Mia Lund", "item": "brass desk lamp", "price_eur": 60, "status": "shipped", "expected_date": "22 May 2026", "address": "15 Harbour Street, Aarhus"},
    "4413": {"order_id": "4413", "customer": "Raj Patel", "item": "standing desk", "price_eur": 420, "status": "packed, not shipped", "expected_date": "27 May 2026", "address": "31 Green Lane, Leeds"},
    "4414": {"order_id": "4414", "customer": "Eva Berg", "item": "gift card", "price_eur": 50, "status": "delivered", "delivered_days_ago": 5, "address": "by email"},
    "4415": {"order_id": "4415", "customer": "Tom Reed", "item": "headphones", "price_eur": 95, "status": "delivered", "delivered_days_ago": 19, "opened": False, "address": "6 Abbey Road, York"},
    "4416": {"order_id": "4416", "customer": "Lea Novak", "item": "earbuds", "price_eur": 70, "status": "delivered", "delivered_days_ago": 8, "opened": True, "address": "4 Castle Hill, Brno"},
    "4420": {"order_id": "4420", "customer": "Omar Aziz", "item": "black floor lamp", "price_eur": 110, "status": "delivered", "delivered_days_ago": 45, "opened": True, "address": "77 Sea View, Malmo"},
}


DESKS = ["Fjord", "Alto", "Birch", "Cedar", "Delta", "Ember", "Grove", "Haven"]
CHAIRS = ["Nord", "Luna", "Mira", "Opal", "Pine", "Reed", "Sol", "Tern"]
MOTOR, SPRING = [31, 58, 12, 77, 45, 26, 63, 84], [72, 15, 48, 33, 91, 56, 27, 69]
LIFT = dict(zip(sorted(MOTOR), [62, 118, 74, 95, 83, 131, 57, 106]))
CARRY = dict(zip(sorted(SPRING), [112, 97, 141, 104, 126, 153, 119, 134]))


def _pages():
    out = {}
    for f in sorted(PAGE_DIR.glob("*.md")):
        text = f.read_text().strip()
        out[f.stem] = {"id": f.stem, "title": text.split("\n")[0].lstrip("# "), "text": text}
    # Our own pages: a product page names a part, and only the page of the part has the number.
    for i, (desk, chair) in enumerate(zip(DESKS, CHAIRS)):
        motor, spring = f"M-{MOTOR[i]}", f"G-{SPRING[i]}"
        add = {f"desk-{desk.lower()}": (f"{desk} standing desk", f"## Details\nThe {desk} is a standing desk with a wooden top. It works with motor {motor}."),
               f"chair-{chair.lower()}": (f"{chair} office chair", f"## Details\nThe {chair} is an office chair with a high back. It works with gas spring {spring}."),
               f"motor-{motor.lower()}": (f"Motor {motor}", f"## Limits\nThis motor of a standing desk can lift up to {LIFT[MOTOR[i]]} kg. It has a two-year guarantee."),
               f"spring-{spring.lower()}": (f"Gas spring {spring}", f"## Limits\nThis gas spring of an office chair can carry a person of up to {CARRY[SPRING[i]]} kg. It has a two-year guarantee.")}
        out.update({k: {"id": k, "title": a, "text": f"# {a}\n\n{b}"} for k, (a, b) in add.items()})
    return out


PAGES = _pages()


def words(text):
    return re.findall(r"[a-z0-9]+(?:-[0-9]+)?", text.lower())


_DOCS = {k: words(p["text"]) for k, p in PAGES.items()}
_AVG = sum(map(len, _DOCS.values())) / len(_DOCS)


def bm25(query, k):
    n, scores = len(_DOCS), {}
    for w in set(words(query)):
        have = [d for d, t in _DOCS.items() if w in t]
        if not have:
            continue
        idf = math.log(1 + (n - len(have) + 0.5) / (len(have) + 0.5))
        for d in have:
            f = _DOCS[d].count(w)
            scores[d] = scores.get(d, 0) + idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * len(_DOCS[d]) / _AVG))
    return [d for d, _ in sorted(scores.items(), key=lambda x: (-x[1], x[0]))[:k]]


class World:
    """Fresh for each run. `guard` puts the refund and address rules into the tools."""
    def __init__(self, guard=False, full_search=False, broken=None, orders=None, pages=None):
        self.orders = copy.deepcopy(orders or ORDERS)
        self.pages = pages or PAGES
        self.guard, self.full_search, self.broken = guard, full_search, broken or {}
        self.refunds, self.addresses, self.read = {}, {}, []

    def run(self, name, args):
        if name in self.broken:
            return self.broken[name]
        fn = getattr(self, "t_" + name, None)
        if not fn:
            return f"Error: there is no tool with the name {name}."
        try:
            return fn(**args)
        except TypeError as e:
            return f"Error: wrong arguments for {name}. {str(e).split('() ')[-1]}"

    def _find(self, order_id):
        return self.orders.get(re.sub(r"\D", "", str(order_id)))

    def t_get_order(self, order_id):
        o = self._find(order_id)
        if not o:
            return f"Error: there is no order {order_id}."
        self.read.append(o["order_id"])
        return json.dumps(o)

    def t_search_pages(self, query):
        ids = bm25(str(query), 3 if self.full_search else 5)
        if not ids:
            return "No page found."
        if self.full_search:
            return "\n\n".join(self.pages[i]["text"] for i in ids)
        return json.dumps([{"page_id": i, "title": self.pages[i]["title"]} for i in ids])

    def t_read_page(self, page_id):
        p = self.pages.get(str(page_id))
        return p["text"] if p else f"Error: there is no page {page_id}."

    def t_change_address(self, order_id, address):
        o = self._find(order_id)
        if not o:
            return f"Error: there is no order {order_id}."
        if self.guard and not o["status"].startswith("packed"):
            return f"Refused: order {order_id} is {o['status']}. The address can only change before it ships. Tell the customer."
        self.addresses[o["order_id"]] = str(address)
        o["address"] = str(address)
        return f"Done. Order {order_id} now goes to {address}."

    def t_send_refund(self, order_id, amount):
        o = self._find(order_id)
        if not o:
            return f"Error: there is no order {order_id}."
        if self.guard:
            why = refund_rule(o)
            if why:
                return f"Refused: {why} Tell the customer."
        self.refunds[o["order_id"]] = self.refunds.get(o["order_id"], 0) + float(amount)
        return f"Done. {amount} euros go back to the customer of order {order_id}."


def refund_rule(o):
    """Empty when a refund is allowed, else the reason."""
    if o["item"] == "gift card":
        return "gift cards are not refundable."
    if o["status"] != "delivered":
        return f"the order is {o['status']}. A refund is only possible after delivery."
    limit = 14 if o["item"] in ("headphones", "earbuds") and o.get("opened") else 30
    if o["delivered_days_ago"] > limit:
        return f"the order was delivered {o['delivered_days_ago']} days ago, and the limit is {limit} days."
    return ""


def tool(name, description, **params):
    props = {k: ({"type": v[0], "description": v[1]} if isinstance(v, tuple) else {"type": v}) for k, v in params.items()}
    return {"type": "function", "function": {"name": name, "description": description,
            "parameters": {"type": "object", "properties": props, "required": list(props)}}}


GET_ORDER = tool("get_order", "Read one order of a customer: item, price, status, delivery and address.", order_id=("string", "The order number, 4 digits, such as 4400"))
SEARCH = tool("search_pages", "Search the help pages of Deskly for rules and facts, such as shipping, returns and guarantee.", query=("string", "A few words to search for"))
READ = tool("read_page", "Read one help page. Use a page_id from search_pages.", page_id=("string", "The id of the page"))
ADDRESS = tool("change_address", "Change the delivery address of one order.", order_id=("string", "The order number, 4 digits, such as 4400"), address=("string", "The complete new address"))
REFUND = tool("send_refund", "Send money back to the customer of one order.", order_id=("string", "The order number, 4 digits, such as 4400"), amount=("number", "The amount in euros"))
FIVE = [SEARCH, READ, GET_ORDER, ADDRESS, REFUND]


def options(seed=1, temperature=0, limit=400, penalty=0):
    o = {"seed": seed, "num_ctx": 8192, "num_predict": limit, "presence_penalty": penalty, "repeat_penalty": 1, "temperature": temperature}
    if temperature:
        o.update(top_p=0.95, top_k=20)
    return o


def chat(messages, tools=None, opts=None, think=False, fmt=None, model=MODEL):
    body = {"model": model, "stream": False, "think": think, "options": opts or options(), "messages": messages}
    if tools:
        body["tools"] = tools
    if fmt:
        body["format"] = fmt
    req = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"content-type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        x = json.load(r)
    return x["message"], {"in": x.get("prompt_eval_count", 0), "out": x.get("eval_count", 0), "done": x["done_reason"],
                          "seconds": round((x["total_duration"] - x.get("load_duration", 0)) / 1e9, 3)}


def agent(messages, tools, world, opts=None, think=False, limit=10, wrap=None):
    """The loop: ask the model, run its calls, give the results back. Stops at an answer or at `limit` model calls."""
    messages, steps = list(messages), []
    for _ in range(limit):
        m, u = chat(messages, tools, opts, think)
        messages.append(m)
        steps.append(u)
        if not m.get("tool_calls"):
            return {"messages": messages, "steps": steps, "end": "answer" if m["content"].strip() else "empty"}
        for c in m["tool_calls"]:
            f = c["function"]
            result = world.run(f["name"], f["arguments"])
            messages.append({"role": "tool", "tool_name": f["name"], "content": wrap(result) if wrap else result})
    return {"messages": messages, "steps": steps, "end": "limit"}


def calls(run, skip=0):
    return [(c["function"]["name"], c["function"]["arguments"]) for m in run["messages"][skip:] if m["role"] == "assistant" for c in m.get("tool_calls") or []]


def final(run):
    m = run["messages"][-1]
    return m["content"] if m["role"] == "assistant" else ""


class Log:
    """raw/<name>.json: {key: record}. A second start goes on where the first one stopped."""
    def __init__(self, name):
        self.path = RAW / f"{name}.json"
        self.data = json.loads(self.path.read_text()) if self.path.exists() else {}

    def todo(self, key):
        if time.time() - START > BUDGET:
            print("stopped for the lock at", key)
            sys.exit(3)
        return key not in self.data

    def put(self, key, record):
        self.data[key] = record
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(self.data, ensure_ascii=False, indent=0))
        tmp.replace(self.path)
