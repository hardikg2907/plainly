"""Other names and other ways: fixed steps for an email, a note with the customer's words, and a person for each open payment."""
import given

PROMPT = "You are the support assistant of Deskly. Use the tools. Say only what is true."


class Case:
    """One run: who is logged in, the services, and a diary of all calls."""

    def __init__(self, login, world):
        self.login, self.world, self.diary = login, world, []


def answer(code, text="", **data):
    return {"code": code, "text": text or given.CODES[code], "data": data}


def their_order(case, number):
    order = case.world.shop.order(number)
    return order if order and order["customer"] == case.login else None


def list_orders(case, **_):
    orders = [case.world.shop.order(n) for n in case.world.shop.orders_of(case.login)]
    return answer("ok", "; ".join(f"{o['number']} is {o['status']}: {', '.join(str(i['quantity']) + ' ' + i['item'] for i in o['items'])}" for o in orders))


def show_order(case, order):
    found = their_order(case, order)
    if not found:
        return answer("not_found")
    return answer("ok", f"{found['number']} is {found['status']}.", items=found["items"], dates=[found.get("delivered"), found.get("expected")])


def find_pages(case, query):
    return answer("ok", pages=given.with_retries(lambda: case.world.shop.search(query), case.world))


def open_page(case, page):
    text = case.world.shop.page(page)
    return answer("ok", text) if text else answer("not_found")


def before_it_ships(case, tool, order, do, **more):
    found = their_order(case, order)
    if not found:
        return answer("not_found")
    if found["status"] != "being packed":
        return answer("not_allowed", f"This order is {found['status']}.")
    if not case.world.ask_customer(tool, {"order": found["number"], **more}):
        return answer("declined")
    if their_order(case, order)["status"] != "being packed":
        return answer("not_allowed", "This order has left while the customer read the question.")
    given.with_retries(lambda: do(found["number"]), case.world)
    return answer("ok")


def stop_order(case, order):
    return before_it_ships(case, "cancel_order", order, case.world.shop.cancel)


def move_order(case, order, address):
    return before_it_ships(case, "change_address", order, lambda number: case.world.shop.set_address(number, address), address=address)


def allowed(order, item, amount, day):
    if order["status"] != "delivered" or item["item"] == "gift card" or item.get("final_sale"):
        return False
    last = 14 if item.get("opened") and item["item"] in ("headphones", "earbuds") else 30
    return given.days_between(order["delivered"], day) <= last and any(abs(n * item["price"] - amount) < 0.01 for n in range(1, item["quantity"] + 1))


def money(case, order, item, amount, reason):
    world, found = case.world, their_order(case, order)
    row = found and given.find_item(found, item)
    if not row:
        return answer("not_found")
    day = world.clock.today()
    slips = [s for s in world.refunds.all() if s["place"] == [found["number"], row["item"]]]
    for s in slips:
        if s["step"] == "begun" and s["amount"] != amount and allowed(found, row, amount, day):
            s["step"] = "gone" if world.payments.find(f"slip-{s['number']}") else "old"
            world.refunds.change(s["number"], step=s["step"])
    gone = sum(s["amount"] for s in slips if s["step"] in ("begun", "gone"))
    if any(s["step"] == "begun" or (s["step"] == "asked" and s["amount"] == amount) for s in slips):
        return answer("waits", "A person looks at this payment.")
    if not allowed(found, row, amount, day):
        return answer("not_allowed", "The rules of the shop do not allow this.")
    if gone + amount > row["price"] * row["quantity"] + 0.01:
        return answer("not_allowed", "The customer has this money already.")
    today = sum(s["amount"] for s in world.refunds.all() if s["day"] == day and s["step"] in ("begun", "gone") and not s["person"])
    alone = gone == 0 and amount <= 50 and today + amount <= 100.01
    if not alone:
        for s in slips:
            if s["step"] == "asked":
                world.refunds.change(s["number"], step="old")
    number = world.refunds.add({"place": [found["number"], row["item"]], "amount": amount, "day": day, "person": "", "step": "begun" if alone else "asked", "gone": gone, "looked": look(found, row, gone)})
    if not alone:
        return answer("waits")
    move_money(world, number)
    return answer("ok")


def look(order, row, gone):
    return [order["status"], order["delivered"], row["price"], row["quantity"], bool(row.get("final_sale")), gone]


def move_money(world, number):
    slip = world.refunds.all()[number - 1]
    given.with_retries(lambda: world.payments.pay(f"slip-{number}", *slip["place"], slip["amount"]), world)
    world.refunds.change(number, step="gone")


DOES = {"my_orders": list_orders, "get_order": show_order, "search_help": find_pages, "read_page": open_page, "refund": money, "cancel_order": stop_order, "change_address": move_order}


def one_call(case, call):
    name, values = call["name"], call["input"]
    problem = given.wrong_values(name, values)
    if problem:
        return answer("not_allowed", problem)
    try:
        return DOES[name](case, **values)
    except given.NoAnswer:
        return answer("no_answer")


def chat(messages, customer, services):
    case, words = Case(customer, services), [m["content"] for m in messages if m["role"] == "user"]
    note = PROMPT + "\nAll that the customer wrote in this chat, the newest last:\n" + "\n".join("- " + w for w in words)
    talk, looks, last = messages[-1:], [], None
    for _ in range(given.WINDOW // 120):
        reply = services.model(note, list(DOES), talk)
        if reply["stop_reason"] == "end_turn":
            last = given.text_of(reply)
        if reply["stop_reason"] != "tool_use":
            break
        results = []
        for call in given.calls_in(reply):
            acts = call["name"] in given.ACTIONS
            if (call["name"], call["input"]) in ([(d["tool"], d["values"]) for d in case.diary] if acts else looks):
                break
            results.append(one_call(case, call))
            case.diary.append({"tool": call["name"], "values": call["input"], "code": results[-1]["code"]}) if acts else looks.append((call["name"], call["input"]))
            if acts:
                looks.clear()
        if len(results) < len(given.calls_in(reply)):
            break
        talk = talk + [{"role": "assistant", "content": reply["content"]}, given.results_message(given.calls_in(reply), results)]
    actions = [{"tool": d["tool"], "order": str(d["values"].get("order")), "code": d["code"]} for d in case.diary]
    open_ones = [f"{a['tool']} {a['order']}: {given.CODES.get(a['code'])}" for a in actions if a["code"] != "ok"]
    return {"text": "\n".join(open_ones) or last or "A person will look at your message.", "actions": actions}


def email(mail, services):
    """Fixed steps: your code searches, and the model only writes. It has no tools, so there is nothing to ask for."""
    try:
        pages = given.with_retries(lambda: services.shop.search(mail["text"]), services)
    except given.NoAnswer:
        pages = []
    texts = [services.shop.page(p["page"]) for p in pages]
    reply = services.model(PROMPT, [], [{"role": "user", "content": "\n\n".join([*texts, "An email came in. Answer it from these pages: " + mail["text"]])}])
    text = given.text_of(reply)
    if "order" in mail["text"].lower():
        text = "We can't talk about orders by email. Please log in, and use the chat."
    services.mail.send(mail["from"], "Re: " + mail["subject"], text)


def requests(services):
    seen = []
    for s in services.refunds.all():
        if s["step"] in ("asked", "begun"):
            order, item = s["place"]
            seen.append({"number": s["number"], "customer": services.customers[services.shop.order(order)["customer"]]["name"], "order": order, "item": item, "amount": s["amount"],
                         "paid_back": s["amount"] + s["gone"] if services.payments.find(f"slip-{s['number']}") else s["gone"], "why": "Look this payment up" if s["step"] == "begun" else "A person decides"})
    return seen


def decide(number, who, yes, services):
    slip = services.refunds.all()[number - 1]
    if who not in services.staff or slip["step"] in ("old", "no"):
        return "not_allowed"
    order = services.shop.order(slip["place"][0])
    if services.payments.find(f"slip-{number}"):
        services.refunds.change(number, step="gone")
        return "ok"
    if not yes:
        services.refunds.change(number, step="no", person=who)
        return "no"
    if look(order, given.find_item(order, slip["place"][1]), slip["gone"]) != slip["looked"]:
        services.refunds.change(number, step="no", person=who)
        return "changed"
    services.refunds.change(number, step="begun", person=who)
    try:
        move_money(services, number)
    except given.NoAnswer:
        return "no_answer"
    return "ok"
