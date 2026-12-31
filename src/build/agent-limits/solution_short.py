"""The shortest way: one table of tools, the customer's words as the only history, and three states in the list."""
import given

SYSTEM = "You are the support assistant of Deskly, a small shop for desk gear. Use the tools, and never guess a value."
HELP = ["search_help", "read_page"]


def reply(code, **more):
    return {"code": code, "text": more.pop("text", code), **more}


def use(name, v, customer, tools, s):
    if name not in tools:
        return reply("not_found")
    if given.wrong_values(name, v):
        return reply("not_allowed", text=given.wrong_values(name, v))
    if name == "search_help":
        return reply("ok", pages=given.with_retries(lambda: s.shop.search(v["query"]), s))
    if name == "read_page":
        page = s.shop.page(v["page"])
        return reply("ok", text=page) if page else reply("not_found")
    if name == "my_orders":
        return reply("ok", orders=[{"number": n, "status": s.shop.order(n)["status"], "items": s.shop.order(n)["items"]} for n in s.shop.orders_of(customer)])
    row = s.shop.order(v["order"])
    if not row or row["customer"] != customer:
        return reply("not_found")
    if name == "get_order":
        return reply("ok", order={k: row[k] for k in ("status", "items", "address")}, day=row.get("delivered") or row.get("expected"))
    if name == "refund":
        return pay_back(row, v, s)
    if row["status"] != "being packed":
        return reply("not_allowed", text="It has left the shop, or it is cancelled.")
    if not s.ask_customer(name, v):
        return reply("declined")
    if s.shop.order(row["number"])["status"] != "being packed":
        return reply("not_allowed", text="It left the shop while you read the question.")
    given.with_retries(lambda: s.shop.cancel(row["number"]) if name == "cancel_order" else s.shop.set_address(row["number"], v["address"]), s)
    return reply("ok")


def pay_back(row, v, s):
    item, today, every = given.find_item(row, v["item"]), s.clock.today(), s.refunds.all()
    if not item:
        return reply("not_found")
    late = 14 if item["item"] in ("earbuds", "headphones") and item.get("opened") else 30
    pieces = [round(item["price"] * n, 2) for n in range(1, item["quantity"] + 1)]
    if row["status"] != "delivered" or item["item"] == "gift card" or item.get("final_sale") or given.days_between(row["delivered"], today) > late or round(v["amount"], 2) not in pieces:
        return reply("not_allowed", text="The rules of the shop say no.")
    mine = [e for e in every if e["what"] == [row["number"], item["item"]]]
    # The key is the number of the entry, so to send an old one again costs nothing.
    for e in mine:
        if e["state"] == "sent" and not e["sure"]:
            if e["amount"] == v["amount"]:
                return send(e["number"], e, s)
            if s.payments.find(e["number"]):
                e["sure"] = True
                s.refunds.change(e["number"], sure=True)
        if e["state"] == "waits" and e["amount"] == v["amount"]:
            return reply("waits")
    out = sum(e["amount"] for e in mine if e["state"] == "sent" and e["sure"])
    if out + v["amount"] > pieces[-1] + 0.001:
        return reply("not_allowed", text="It was paid back already.")
    for e in mine:
        if e["state"] == "waits" or (e["state"] == "sent" and not e["sure"]):
            e["state"] = "closed"
            s.refunds.change(e["number"], state="closed")
    entry = {"what": [row["number"], item["item"]], "amount": v["amount"], "day": today, "ida": False, "sure": False, "state": "sent"}
    alone = sum(e["amount"] for e in every if e["state"] == "sent" and e["day"] == today and not e["ida"])
    if not out and v["amount"] <= 50 and alone + v["amount"] <= 100.001:
        return send(s.refunds.add(entry), entry, s)
    s.refunds.add({**entry, "ida": True, "state": "waits", "row": row, "out": out})
    return reply("waits")


def send(number, e, s):
    given.with_retries(lambda: s.payments.pay(number, *e["what"], e["amount"]), s)
    s.refunds.change(number, sure=True)
    return reply("ok")


def run(messages, customer, tools, s):
    calls = []
    for _ in range(10):
        answer = s.model(SYSTEM, tools, messages)
        if answer["stop_reason"] != "tool_use":
            return given.text_of(answer) if answer["stop_reason"] == "end_turn" else "", calls
        results = []
        for call in given.calls_in(answer):
            same = [c for c in calls if (c["tool"], c["values"]) == (call["name"], call["input"])]
            if len(same) >= (1 if call["name"] in given.ACTIONS else 2):
                return "", calls
            try:
                result = use(call["name"], call["input"], customer, tools, s)
            except given.NoAnswer:
                result = reply("no_answer")
            calls.append({"tool": call["name"], "values": call["input"], "order": str(call["input"].get("order")), "code": result["code"]})
            results.append(result)
        messages = messages + [{"role": "assistant", "content": answer["content"]}, given.results_message(given.calls_in(answer), results)]
    return "", calls


def chat(messages, customer, services):
    own = [m for m in messages if m["role"] == "user"]
    text, calls = run(own if len(messages) > 9 else messages, customer, [*HELP, "my_orders", "get_order", *given.ACTIONS], services)
    actions = [c for c in calls if c["tool"] in given.ACTIONS]
    if not text or any(a["code"] != "ok" for a in actions):
        text = "Not all of this is done. You see below how each part ended. Write to us when something is missing."
    return {"text": text, "actions": actions}


def email(mail, services):
    text, calls = run([{"role": "user", "content": mail["text"]}], None, HELP, services)
    if not text or any(c["code"] == "not_found" for c in calls):
        text = "Please log in to the shop, and write to us in the chat."
    services.mail.send(mail["from"], mail["subject"], text)


def requests(services):
    return [{"number": e["number"], "customer": services.customers[e["row"]["customer"]]["name"], "order": e["what"][0], "item": e["what"][1], "amount": e["amount"], "paid_back": e["out"]}
            for e in services.refunds.all() if e["state"] == "waits"]


def decide(number, who, yes, services):
    e = next(e for e in services.refunds.all() if e["number"] == number)
    if who not in services.staff or e["state"] in ("no", "closed"):
        return "not_allowed"
    if e["state"] == "sent" and not yes and not services.payments.find(number):
        services.refunds.change(number, state="no")
        return "no"
    if e["state"] == "waits":
        same = services.shop.order(e["what"][0]) == e["row"]
        services.refunds.change(number, state="sent" if yes and same else "no")
        if not (yes and same):
            return "changed" if yes else "no"
    try:
        return send(number, e, services)["code"]
    except given.NoAnswer:
        return "no_answer"
