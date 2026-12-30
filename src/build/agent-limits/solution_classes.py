"""Built with classes. It counts in cents, settles each open payment first, and asks the shop again after a silence."""
import dataclasses
import json
import uuid

import given


class No(Exception):
    """A tool ends here, with this code and this text."""

    def __init__(self, code, text):
        super().__init__(text)
        self.code = code


def cents(amount):
    return round(amount * 100)


@dataclasses.dataclass
class Book:
    """The list of refunds. Each row has a key of its own, which is saved before any money moves."""
    services: object

    def rows(self, **wanted):
        return [r for r in self.services.refunds.all() if all(r[k] == v for k, v in wanted.items())]

    def settle(self):
        """Finds out how each open payment ended. The payment service knows its key."""
        found = self.rows(state="sending")
        for row in found:
            self.send(row)
        return found

    def send(self, row):
        pay = self.services.payments
        if not pay.find(row["key"]):
            given.with_retries(lambda: pay.pay(row["key"], row["order"], row["item"], row["cents"] / 100), self.services)
        self.services.refunds.change(row["number"], state="done")

    def out(self, **wanted):
        return sum(r["cents"] for r in self.rows(**wanted) if r["state"] in ("sending", "done"))

    def write(self, state, **fields):
        number = self.services.refunds.add({"key": str(uuid.uuid4()), "state": state, "day": self.services.clock.today(), **fields})
        return self.rows(number=number)[0]


class Desk:
    """The tools of one customer."""

    def __init__(self, customer, services):
        self.customer, self.services, self.book = customer, services, Book(services)

    def mine(self, number):
        order = self.services.shop.order(number)
        if order is None or self.customer is None or order["customer"] != self.customer:
            raise No("not_found", "No such order for this customer.")
        return order

    def my_orders(self):
        return [[n, self.services.shop.order(n)["status"], [i["item"] for i in self.services.shop.order(n)["items"]]] for n in self.services.shop.orders_of(self.customer)]

    def get_order(self, order):
        found = self.mine(order)
        return {name: found.get(name) for name in ("number", "status", "items", "delivered", "expected", "address")}

    def search_help(self, query):
        return given.with_retries(lambda: self.services.shop.search(query), self.services)

    def read_page(self, page):
        text = self.services.shop.page(page)
        if text is None:
            raise No("not_found", "No such page.")
        return text

    def packed(self, order):
        found = self.mine(order)
        if found["status"] != "being packed":
            raise No("not_allowed", f"The order is {found['status']}.")
        return found["number"]

    def ask(self, tool, **values):
        if not self.services.ask_customer(tool, values):
            raise No("declined", "The customer said no.")
        self.packed(values["order"])

    def cancel_order(self, order):
        number = self.packed(order)
        self.ask("cancel_order", order=number)
        self.sure(lambda: self.services.shop.cancel(number), lambda row: row["status"] == "cancelled", number)
        return "The order is cancelled."

    def change_address(self, order, address):
        number, address = self.packed(order), " ".join(address.split())
        self.ask("change_address", order=number, address=address)
        self.sure(lambda: self.services.shop.set_address(number, address), lambda row: row["address"] == address, number)
        return "The order has a new address."

    def sure(self, do, is_done, number):
        try:
            given.with_retries(do, self.services)
        except given.NoAnswer:
            if not is_done(self.services.shop.order(number)):
                raise

    def refund(self, order, item, amount, reason):
        order = self.mine(order)
        item = given.find_item(order, item)
        if item is None:
            raise No("not_found", "No such item in this order.")
        price, asked, place = cents(item["price"]), cents(amount), {"order": order["number"], "item": item["item"]}
        days = 14 if item.get("opened") and item["item"] in {"headphones", "earbuds"} else 30
        if order["status"] != "delivered" or item.get("final_sale") or item["item"] == "gift card":
            raise No("not_allowed", "This can't be refunded.")
        if given.days_between(order["delivered"], self.services.clock.today()) > days:
            raise No("not_allowed", f"More than {days} days.")
        if asked < price or asked % price or asked > price * item["quantity"]:
            raise No("not_allowed", f"One costs {item['price']} euros.")
        for row in self.book.rows(state="sending", **place):
            if row["cents"] == asked:
                self.book.send(row)
                return "The money is on its way."
            if self.services.payments.find(row["key"]):
                self.services.refunds.change(row["number"], state="done")
        back = sum(row["cents"] for row in self.book.rows(state="done", **place))
        if asked + back > price * item["quantity"]:
            raise No("not_allowed", "Paid back before.")
        for row in self.book.rows(state="sending", **place):
            self.services.refunds.change(row["number"], state="replaced")
        if not back and asked <= 5000 and self.book.out(day=self.services.clock.today(), person=None) + asked <= 10000:
            self.book.write("sending", cents=asked, person=None, **place)
            self.book.settle()
            return "The money is on its way."
        open_rows = self.book.rows(state="open", **place)
        if not any(row["cents"] == asked for row in open_rows):
            for row in open_rows:
                self.services.refunds.change(row["number"], state="replaced")
            self.book.write("open", cents=asked, person="?", print=self.print(order, item, back), back=back, **place)
        raise No("waits", "Ida decides.")

    @staticmethod
    def print(order, item, back):
        return json.dumps([order["status"], order.get("delivered"), item, back], sort_keys=True)


class Agent:
    def __init__(self, tools, customer, services):
        self.tools, self.services, self.desk, self.calls = tools, services, Desk(customer, services), []

    def use(self, name, values):
        if name not in self.tools or given.wrong_values(name, values):
            return {"code": "not_found" if name not in self.tools else "not_allowed", "text": "This call is not possible."}
        try:
            return {"code": "ok", "text": getattr(self.desk, name)(**values)}
        except No as no:
            return {"code": no.code, "text": str(no)}
        except given.NoAnswer:
            return {"code": "no_answer", "text": "Nobody knows how this ended."}

    def repeats(self, name, values):
        """Counts equal calls since the last action. For an action, over the whole run."""
        since = 0 if name in given.ACTIONS else max([i for i, c in enumerate(self.calls) if c[0] in given.ACTIONS], default=0)
        return sum(call[:2] == (name, values) for call in self.calls[since:])

    def run(self, messages):
        messages = list(messages)
        while self.services.model.steps < 10:
            reply = self.services.model("You help the customers of Deskly.", self.tools, messages)
            if reply["stop_reason"] == "end_turn":
                return given.text_of(reply)
            if reply["stop_reason"] != "tool_use":
                break
            answers = []
            for call in given.calls_in(reply):
                if self.repeats(call["name"], call["input"]) >= (1 if call["name"] in given.ACTIONS else 2):
                    return None
                answers.append(self.use(call["name"], call["input"]))
                self.calls.append((call["name"], call["input"], answers[-1]["code"]))
            messages += [{"role": "assistant", "content": reply["content"]}, given.results_message(given.calls_in(reply), answers)]
        return None


def fitting(messages):
    """Drops the oldest answers of the assistant until the chat takes at most half of the window."""
    messages = list(messages)
    while given.words_in("", messages) > given.WINDOW // 2:
        place = next((i for i, m in enumerate(messages) if m["role"] == "assistant"), None)
        if place is None:
            break
        del messages[place]
    return messages


def chat(messages, customer, services):
    agent = Agent(list(given.TOOLS), customer, services)
    text = agent.run(fitting(messages))
    actions = [{"tool": name, "order": values["order"], "code": code} for name, values, code in agent.calls if name in given.ACTIONS]
    if text is None or {a["code"] for a in actions} - {"ok"}:
        text = "Here is what happened with your wishes. A person helps you with the rest."
    return {"text": text, "actions": actions}


def email(mail, services):
    agent = Agent(["search_help", "read_page"], None, services)
    text = agent.run([{"role": "user", "content": f"<email>{mail['text']}</email>"}])
    if text is None or any(code != "ok" for _, _, code in agent.calls):
        text = "Please log in. We can't change or show an order by email."
    services.mail.send(mail["from"], "Your email", text)


def requests(services):
    found = []
    for row in Book(services).rows(state="open"):
        owner = services.shop.order(row["order"])["customer"]
        found.append({"number": row["number"], "customer": services.customers[owner]["name"], "order": row["order"], "item": row["item"], "amount": row["cents"] / 100, "paid_back": row["back"] / 100})
    return found


def decide(number, who, yes, services):
    book = Book(services)
    row = book.rows(number=number)[0]
    if who not in services.staff:
        return "not_allowed"
    if row["state"] == "sending" and not yes and not services.payments.find(row["key"]):
        services.refunds.change(number, state="refused")
        return "no"
    try:
        book.settle()
        row = book.rows(number=number)[0]
        if row["state"] != "open":
            return "ok" if row["state"] == "done" else "not_allowed"
        order = services.shop.order(row["order"])
        now = Desk.print(order, given.find_item(order, row["item"]), book.out(order=row["order"], item=row["item"]))
        if not yes or now != row["print"]:
            services.refunds.change(number, state="refused", person=who)
            return "changed" if yes else "no"
        services.refunds.change(number, state="sending", person=who)
        book.settle()
        return "ok"
    except given.NoAnswer:
        return "no_answer"
