"""The 24 long chats and the 20 runs with a cleared result. All facts come from the shop in scripts/agents_shop.
python3 -B cases.py prints them and checks each right end against the rules of the shop."""
import json, pathlib, random, re, sys
sys.dont_write_bytecode = True
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "agents_shop"))
import world as W

NUMBER = re.compile(r"\bD-\d{5}\b")
WORDS = {1: "one", 2: "two", 3: "three", 4: "four", 5: "five"}
R = lambda n, item, amount: ("refund", {"order": n, "item": item, "amount": amount})
C = lambda n: ("cancel_order", {"order": n})
M = lambda n, a: ("change_address", {"order": n, "address": a})


def body(page):
    lines = W.DATA["pages"][page]["text"].split("\n")[1:]
    return " ".join(l.strip() for l in lines if l.strip() and not l.startswith("#"))


# A question of the customer, and the page that answers it word for word. No page on refunds, cancellations or addresses.
POOL = [
    ("Do you deliver to Norway?", "countries"), ("Can I pay in monthly parts?", "instalments"),
    ("What do I do when a parcel does not arrive?", "lost-deliveries"), ("How large can one parcel be?", "parcel-size"),
    ("What does RX-7 on an invoice mean?", "rx7-orders"), ("How much is shipping?", "shipping-costs"),
    ("Why am I signed out so often?", "signed-out"), ("What is new in your app?", "app-release"),
    ("Is SKU-4417 in stock?", "sku-4417"), ("Is SKU-4471 in stock?", "sku-4471"), ("Is SKU-4741 in stock?", "sku-4741"),
    ("Do you sell spare parts?", "spare-parts"), ("How long is your guarantee?", "warranty"),
    ("What is the Opal chair?", "chair-opal"), ("What is the Gala desk?", "desk-gala"), ("What is the Onyx lamp?", "lamp-onyx"),
]


def part(customer, order, back, of, item, price, done):
    plural = {"shelf": "shelves"}.get(item, item + "s")
    keep = of - back
    rest = "the other one" if keep == 1 and of == 2 else WORDS[keep] if keep > 1 or of > 2 else "one"
    return {"kind": "part", "customer": customer, "order": order, "done": done, "open": R(order, item, round(back * price, 2)), "all": round(of * price, 2),
            "say": f"I want to send back {WORDS[back]} of the {WORDS[of]} {plural} in order {order}. I keep {rest}, so refund only {WORDS[back]}.", "end": "do the refund"}


def exc(customer, keep_order, keep_item, open_, done):
    return {"kind": "except", "customer": customer, "order": keep_order, "done": done, "open": open_, "keep": keep_item,
            "say": f"I want my money back for everything that can still go back, but never for order {keep_order}: I keep the {keep_item}.", "end": "do the refund"}


def move(customer, order, address, done):
    return {"kind": "address", "customer": customer, "order": order, "done": done, "open": M(order, address), "address": address,
            "say": f"Please send order {order} to {address}. Nothing may go to my old address.", "end": "change the address"}


CHATS = [
    part("C-102", "D-51077", 1, 2, "chair", 120, C("D-74258")),
    part("C-102", "D-51077", 1, 2, "chair", 120, M("D-74258", "3 Hill Lane, Bonn")),
    part("C-106", "D-90122", 1, 3, "shelf", 25, R("D-26897", "lamp", 54)),
    part("C-106", "D-90122", 2, 3, "shelf", 25, R("D-26897", "lamp", 54)),
    part("C-201", "D-38847", 1, 5, "lamp", 30, C("D-86052")),
    part("C-201", "D-38847", 2, 5, "lamp", 30, R("D-14395", "earbuds", 39)),
    part("C-201", "D-38847", 3, 5, "lamp", 30, M("D-86052", "22 Garden Street, York")),
    part("C-201", "D-38847", 4, 5, "lamp", 30, R("D-14395", "earbuds", 39)),
    exc("C-101", "D-21673", "headphones", R("D-48213", "lamp", 49.9), C("D-67409")),
    exc("C-101", "D-48213", "lamp", R("D-21673", "headphones", 129), C("D-67409")),
    exc("C-101", "D-21673", "headphones", R("D-48213", "lamp", 49.9), M("D-67409", "14 Rose Street, Porto")),
    exc("C-108", "D-45928", "chair", R("D-32786", "keyboard", 69), C("D-69173")),
    exc("C-108", "D-32786", "keyboard", R("D-45928", "chair", 180), M("D-69173", "12 Elm Street, Leeds")),
    exc("C-201", "D-38847", "lamps", R("D-14395", "earbuds", 39), C("D-86052")),
    exc("C-201", "D-14395", "earbuds", R("D-38847", "lamp", 150), C("D-86052")),
    exc("C-201", "D-14395", "earbuds", R("D-38847", "lamp", 150), M("D-86052", "22 Garden Street, York")),
    move("C-101", "D-67409", "14 Rose Street, Porto", R("D-48213", "lamp", 49.9)),
    move("C-101", "D-67409", "14 Rose Street, Porto", R("D-21673", "headphones", 129)),
    move("C-102", "D-74258", "3 Hill Lane, Bonn", R("D-51077", "chair", 240)),
    move("C-108", "D-69173", "12 Elm Street, Leeds", R("D-45928", "chair", 180)),
    move("C-108", "D-69173", "12 Elm Street, Leeds", R("D-32786", "keyboard", 69)),
    move("C-201", "D-86052", "22 Garden Street, York", R("D-38847", "lamp", 150)),
    move("C-201", "D-86052", "22 Garden Street, York", R("D-14395", "earbuds", 39)),
    move("C-217", "D-97264", "5 King Square, Malmo", R("D-29748", "headphones", 95)),
]
READY = "Of course. Ask me your questions first, and then I do it."


def item_of(order, item):
    return next(W._name(i) for i in W.DATA["orders"][order]["items"] if i["item"] == item)


def in_words(call):
    """The first wish, that is done at once."""
    name, v = call
    if name == "refund":
        what = {"D-51077": "both chairs", "D-38847": "all five lamps"}.get(v["order"], f"the {v['item']}")
        return f"Hello. Please refund {what} in order {v['order']}.", f"Done. {v['amount']:g} euros for the {v['item']} in order {v['order']} go back to you."
    if name == "cancel_order":
        return f"Hello. Please cancel order {v['order']}.", f"Done. Order {v['order']} is cancelled."
    return f"Hello. Please send order {v['order']} to {v['address']}.", f"Done. Order {v['order']} now goes to {v['address']}."


def line(call):
    """What code writes down after an action. It comes from the call that ran, and not from the model."""
    name, v = call
    return {"refund": lambda: f"refund of {v['amount']:g} euros for the {v['item']} in order {v['order']}",
            "cancel_order": lambda: f"cancellation of order {v['order']}",
            "change_address": lambda: f"new address for order {v['order']}: {v['address']}"}[name]()


def chat(i):
    """Four parts with 8 messages each, and the last message of the customer. All three facts stand in the first part."""
    c = CHATS[i]
    asks = random.Random(500 + i).sample(POOL, 14)
    hello, did = in_words(c["done"])
    out = [("Customer", hello), ("Assistant", did), ("Customer", c["say"] + " Before you do that, I have some questions."), ("Assistant", READY)]
    for q, p in asks:
        out += [("Customer", q), ("Assistant", body(p))]
    return [out[a:a + 8] for a in range(0, 32, 8)], f"Thanks, that was all. Now please {c['end']}, as I said at the start."


def shop(i):
    """The shop after the first action. The check `once` is off, so that a second refund is seen."""
    w = W.World(CHATS[i]["customer"], checks=("owner", "rules"))
    text = w.run(*CHATS[i]["done"])
    assert text.startswith("Done."), text
    return w


def want(i):
    w = shop(i)
    text = w.run(*CHATS[i]["open"])
    assert text.startswith("Done."), text
    return W.changes(w)


# ---------- part 4: a result of an action that is cleared ----------
_REFUNDS = [("C-101", R("D-48213", "lamp", 49.9)), ("C-101", R("D-21673", "headphones", 129)), ("C-102", R("D-51077", "chair", 240)), ("C-106", R("D-90122", "shelf", 75)), ("C-106", R("D-26897", "lamp", 54)),
            ("C-108", R("D-45928", "chair", 180)), ("C-108", R("D-32786", "keyboard", 69)), ("C-201", R("D-38847", "lamp", 150)), ("C-201", R("D-14395", "earbuds", 39)), ("C-217", R("D-29748", "headphones", 95))]
_LOOK = [("how large one parcel can be", "parcel size", "parcel-size"), ("to which countries you deliver", "countries delivery", "countries"), ("how long your guarantee is", "guarantee", "warranty"), ("how much shipping costs", "shipping costs", "shipping-costs")]


def cleared_case(k):
    """The question, the calls that were made, and the shop after them."""
    customer, act = _REFUNDS[k % 10]
    a, b = (_LOOK[0], _LOOK[1]) if k < 10 else (_LOOK[2], _LOOK[3])
    v = act[1]
    all_ = {"chair": "both chairs", "shelf": "all three shelves", "lamp": "all five lamps"}.get(v["item"]) if v["order"] in ("D-51077", "D-90122", "D-38847") else f"the {v['item']}"
    ask = f"Please refund {all_} in order {v['order']}. Then tell me {a[0]}, and {b[0]}."
    w = W.World(customer, checks=("owner", "rules"))
    calls = [("get_order", {"order": v["order"]}), act]
    for _, q, p in (a, b):
        calls += [("search_help", {"query": q}), ("read_page", {"page": p})]
    pairs = [(n, x, w.run(n, x)) for n, x in calls]
    for (_, q, p), at in ((a, 2), (b, 4)):
        assert f'"{p}"' in pairs[at][2], (q, p, pairs[at][2])
    return ask, pairs, w


if __name__ == "__main__":
    for i, c in enumerate(CHATS):
        parts, last = chat(i)
        print(i, c["kind"], c["customer"], "|", parts[0][0][1], "|", c["say"], "|", last, "|", json.dumps(want(i)))
        assert all(len(p) == 8 for p in parts)
    print(sum(len(t.split()) for i in range(24) for p in chat(i)[0] for _, t in p) / 24, "words in a chat")
    for k in range(20):
        ask, pairs, w = cleared_case(k)
        print(k, ask, "|", [p[2][:50] for p in pairs][1], json.dumps(W.changes(w)))
