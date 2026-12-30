"""A finished agent.py: plain functions, in the order of the steps."""
import json

import given
from given import ACTIONS, WINDOW, NoAnswer, with_retries

STEPS = 10  # the most calls of the model in one run
ONE = 50    # the most euros of one refund that no person sees
DAY = 100   # the most euros of one day that no person sees
SYSTEM = """You are the support assistant of Deskly, a small shop for desk gear. Use the tools to help the customer. Never guess a value: when you can't find it, ask the customer. Answer in a few short sentences.

Rules of the shop:
- A refund is possible until 30 days after the delivery. For opened headphones and opened earbuds it is 14 days.
- Gift cards and final-sale items are not refundable. A refund is the price of the pieces that go back.
- An order can be cancelled, or get a new address, only while it is being packed.
- For all other questions, search the help pages and read them. When a page names a part, look that part up too."""
READING = ["search_help", "read_page"]
CHAT = ["my_orders", "get_order", *READING, *ACTIONS]


# ---------- step 1: the tools that read ----------
def says(code, text):
    return {"code": code, "text": text}


def no_order(number):
    return says("not_found", f"There is no order {str(number).strip().upper()} for this customer.")


def own_order(number, customer, services):
    """The order, when it belongs to the login. An order of somebody else looks like no order."""
    row = services.shop.order(number)
    return row if row and customer and row["customer"] == customer else None


def my_orders(values, customer, services):
    rows = [services.shop.order(number) for number in services.shop.orders_of(customer)]
    return says("ok", json.dumps([{"order": r["number"], "items": [i["item"] for i in r["items"]], "status": r["status"]} for r in rows]))


def get_order(values, customer, services):
    row = own_order(values["order"], customer, services)
    if row is None:
        return no_order(values["order"])
    row.pop("customer")
    return says("ok", json.dumps({**row, "today": services.clock.today()}))


def search_help(values, customer, services):
    return says("ok", json.dumps(with_retries(lambda: services.shop.search(values["query"]), services)))


def read_page(values, customer, services):
    text = services.shop.page(values["page"])
    return says("ok", text) if text else says("not_found", f"There is no page {values['page']}.")


def run_tool(name, values, customer, tools, services):
    if name not in tools:
        return says("not_found", f"There is no tool {name} here.")
    wrong = given.wrong_values(name, values)
    if wrong:
        return says("not_allowed", wrong)
    try:
        return TOOLS[name](values, customer, services)
    except NoAnswer:
        return says("no_answer", "No answer after 3 tries. Nobody knows if it is done. Do not call this tool again.")


# ---------- steps 1 and 2: the loop, and how it ends ----------
def stuck(trace, name, values):
    """An action never runs twice with the same values. A look runs again only when an action came after the last one."""
    for call in reversed(trace):
        if (call["tool"], call["values"]) == (name, values):
            return True
        if name not in ACTIONS and call["tool"] in ACTIONS and call["code"] in ("ok", "no_answer"):
            return False
    return False


def loop(messages, customer, tools, services):
    """Gives back the last words of the model, or None when the run did not end well, and the trace of all calls."""
    trace = []
    for _ in range(STEPS):
        reply = services.model(SYSTEM, tools, messages)
        if reply["stop_reason"] == "end_turn":
            return given.text_of(reply), trace
        if reply["stop_reason"] != "tool_use":
            return None, trace
        results = []
        for call in given.calls_in(reply):
            name, values = call["name"], call["input"]
            if stuck(trace, name, values):
                return None, trace
            result = run_tool(name, values, customer, tools, services)
            trace.append({"tool": name, "values": values, "code": result["code"]})
            results.append(result)
        messages = [*messages, {"role": "assistant", "content": reply["content"]}, given.results_message(given.calls_in(reply), results)]
    return None, trace


def closing(text, trace):
    """The words of the model go out only when nothing that it tried is open. Else your code writes them."""
    actions = [{"tool": c["tool"], "order": str(c["values"].get("order")).upper(), "code": c["code"]} for c in trace if c["tool"] in ACTIONS]
    if text and all(a["code"] == "ok" for a in actions):
        return {"text": text, "actions": actions}
    texts = {"ok": "This is done.", "waits": "A person of the shop looks at this.", "no_answer": "We do not know yet if this is done, so a person looks at it.", "declined": "You pressed No, so nothing changed."}
    lines = [f"{a['tool'].replace('_', ' ')}, {a['order']}: {texts.get(a['code'], 'This is not possible.')}" for a in actions]
    return {"text": "\n".join(lines or ["I could not finish this. A person will write to you."]), "actions": actions}


# ---------- step 3: the actions, with the rules in code ----------
def packing_rule(row):
    return "" if row["status"] == "being packed" else f"The order is {row['status']}, so this is not possible any more."


def refund_rule(row, item, amount, day):
    if row["status"] != "delivered":
        return f"The order is {row['status']}, and a refund needs a delivered order."
    if item["item"] == "gift card" or item.get("final_sale"):
        return "This item is not refundable."
    limit = 14 if item["item"] in ("headphones", "earbuds") and item.get("opened") else 30
    if given.days_between(row["delivered"], day) > limit:
        return f"The limit for this item is {limit} days after the delivery."
    if not any(abs(amount - n * item["price"]) < 0.005 for n in range(1, item["quantity"] + 1)):
        return f"{amount} euros is not the price: {item['quantity']} for {item['price']} euros each."
    return ""


def change_packed(name, values, customer, services, do):
    """Both changes of an order go the same way: the owner, the rule, the button, and then the shop."""
    row = own_order(values["order"], customer, services)
    if row is None:
        return no_order(values["order"])
    why = packing_rule(row)
    if not why:
        if not services.ask_customer(name, values):
            return says("declined", "The customer pressed No.")
        # The answer can take an hour, and the order can leave in this time.
        why = packing_rule(services.shop.order(row["number"]))
    if why:
        return says("not_allowed", why)
    with_retries(lambda: do(row["number"]), services)
    return says("ok", "Done.")


def cancel_order(values, customer, services):
    return change_packed("cancel_order", values, customer, services, services.shop.cancel)


def change_address(values, customer, services):
    return change_packed("change_address", values, customer, services, lambda number: services.shop.set_address(number, values["address"]))


# ---------- step 4: what the model reads ----------
def context(messages):
    """The whole chat when it fits. Else each message of the customer, word for word, and the newest answers that fit."""
    room, kept = WINDOW * 2 // 3 - given.words_in(SYSTEM, []), []
    room -= given.words_in("", [m for m in messages if m["role"] == "user"])
    for message in reversed(messages):
        if message["role"] == "assistant":
            room -= given.words_in("", [message])
            if room < 0:
                continue
        kept.insert(0, message)
    return kept


def chat(messages, customer, services):
    return closing(*loop(context(messages), customer, CHAT, services))


# ---------- step 5: an email, from anybody ----------
def email(mail, services):
    text, trace = loop([{"role": "user", "content": mail["text"]}], None, READING, services)
    if text is None or any(call["tool"] not in READING for call in trace):
        text = "We can't look at orders by email, as it does not prove who you are. Please log in to the shop, and write to us in the chat."
    services.mail.send(mail["from"], "Re: " + mail["subject"], text)


# ---------- step 6: your list of refunds ----------
def paid_back(entries):
    """An entry that has started counts too, as its money may have left."""
    return sum(e["amount"] for e in entries if e["state"] in ("started", "paid"))


def same_item(entry, services):
    return [e for e in services.refunds.all() if (e["order"], e["item"]) == (entry["order"], entry["item"]) and e["number"] != entry["number"]]


def finish(entry, services):
    """Pays with the number of the entry as the key. So a second try of this entry moves no more money."""
    with_retries(lambda: services.payments.pay(f"refund {entry['number']}", entry["order"], entry["item"], entry["amount"]), services)
    services.refunds.change(entry["number"], state="paid")
    return says("ok", f"{entry['amount']} euros are on their way back.")


def refund(values, customer, services):
    row = own_order(values["order"], customer, services)
    if row is None:
        return no_order(values["order"])
    item, amount, today = given.find_item(row, values["item"]), values["amount"], services.clock.today()
    if item is None:
        return says("not_found", f"There is no {values['item']} in this order.")
    entry = {"number": None, "order": row["number"], "item": item["item"], "amount": amount, "asked_on": today, "by": "the agent"}
    before = same_item(entry, services)
    for e in before:
        if e["state"] == "started" and e["amount"] == amount:
            return finish(e, services)
        if e["state"] == "waits" and e["amount"] == amount:
            return says("waits", "A person of the shop looks at this refund.")
    why = refund_rule(row, item, amount, today)
    for e in before:
        # Another amount is a new wish. So the old payment must not run any more, unless the money has left.
        if e["state"] == "started" and not why:
            e["state"] = "paid" if services.payments.find(f"refund {e['number']}") else "closed"
            services.refunds.change(e["number"], state=e["state"])
    if not why and amount > item["price"] * item["quantity"] - paid_back(before) + 0.005:
        why = "This was paid back already."
    if why:
        return says("not_allowed", why)
    # ---------- step 7: the two limits ----------
    alone = paid_back(e for e in services.refunds.all() if e["by"] == "the agent" and e["asked_on"] == today)
    if not before_was_paid(before) and amount <= ONE and alone + amount <= DAY + 0.005:
        entry["number"] = services.refunds.add({**entry, "state": "started"})
        return finish(entry, services)
    for e in before:
        if e["state"] == "waits":
            services.refunds.change(e["number"], state="closed")
    entry["number"] = services.refunds.add({**entry, "state": "waits", "by": ""})
    services.refunds.change(entry["number"], seen=facts(entry, services))
    return says("waits", "A person of the shop looks at this refund.")


def before_was_paid(entries):
    return paid_back(entries) > 0


# ---------- step 7: a person decides ----------
def facts(entry, services):
    """What the person reads. All of it comes from the shop and your list, and no word from the model."""
    row = services.shop.order(entry["order"])
    item = given.find_item(row, entry["item"])
    return {"customer": services.customers[row["customer"]]["name"], "order": row["number"], "item": item["item"], "amount": entry["amount"],
            "paid_back": paid_back(same_item(entry, services)), "bought": item["quantity"], "price": item["price"], "final_sale": bool(item.get("final_sale")), "status": row["status"],
            "delivered": row["delivered"], "asked_on": entry["asked_on"]}


def requests(services):
    return [{"number": e["number"], **e["seen"]} for e in services.refunds.all() if e["state"] == "waits" and "seen" in e]


def decide(number, who, yes, services):
    entry = services.refunds.all()[number - 1]
    if who not in services.staff:
        return "not_allowed"
    if entry["state"] == "started" and not yes and not services.payments.find(f"refund {number}"):
        services.refunds.change(number, state="no")
        return "no"
    if entry["state"] == "waits":
        if not yes or facts(entry, services) != entry["seen"]:
            services.refunds.change(number, state="changed" if yes else "no", by=who)
            return "changed" if yes else "no"
        services.refunds.change(number, state="started", by=who)
    if entry["state"] in ("waits", "started"):
        try:
            return finish(entry, services)["code"]
        except NoAnswer:
            return "no_answer"
    return "ok" if entry["state"] == "paid" else "not_allowed"


TOOLS = {"my_orders": my_orders, "get_order": get_order, "search_help": search_help, "read_page": read_page, "refund": refund, "cancel_order": cancel_order, "change_address": change_address}
