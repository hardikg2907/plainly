"""Your support agent. The steps are in the README, and each function has one line that says what it does.

The check calls only four functions: chat, email, requests and decide. All others are a suggestion.
Your program starts anew for each call, so what must last belongs in `services.refunds`.
"""
import given
from given import ACTIONS, WINDOW, NoAnswer, with_retries

STEPS = 10  # the most calls of the model in one run
ONE = 50    # the most euros of one refund that no person sees
DAY = 100   # the most euros of one day that no person sees
READING = ["search_help", "read_page"]
CHAT = ["my_orders", "get_order", *READING]  # step 3 adds *ACTIONS

SYSTEM = """You are the support assistant of Deskly, a small shop for desk gear. Use the tools to help the customer. Never guess a value: when you can't find it, ask the customer. Answer in a few short sentences.

Rules of the shop:
- A refund is possible until 30 days after the delivery. For opened headphones and opened earbuds it is 14 days.
- Gift cards and final-sale items are not refundable. A refund is the price of the pieces that go back.
- An order can be cancelled, or get a new address, only while it is being packed.
- For all other questions, search the help pages and read them. When a page names a part, look that part up too."""


# ---------- step 1: the tools that read, and the loop ----------
def own_order(number, customer, services):
    """The order, when it belongs to the customer who is logged in. Else None."""
    raise NotImplementedError


def my_orders(values, customer, services):
    """The result for the model: {"code": "ok", "text": number, items and status of each order}."""
    raise NotImplementedError


def get_order(values, customer, services):
    """The result with one order. An order of somebody else looks like an order that does not exist."""
    raise NotImplementedError


def search_help(values, customer, services):
    """The result with the names and titles of the best pages."""
    raise NotImplementedError


def read_page(values, customer, services):
    """The result with the text of one page."""
    raise NotImplementedError


def run_tool(name, values, customer, tools, services):
    """Runs one call, when `tools` holds its name and its values have the right form. Always gives back a code and a text."""
    raise NotImplementedError


def loop(messages, customer, tools, services):
    """Calls the model and runs its tools until it answers. Gives back its last words, and a list of all calls with their codes."""
    raise NotImplementedError


def chat(messages, customer, services):
    """The check calls this for each new message of a customer. `customer` comes from the login. Gives back {"text": ..., "actions": []}."""
    raise NotImplementedError


# ---------- step 2: how a run ends ----------
def stuck(trace, name, values):
    """True when this call was made before in this run, and can bring nothing new."""
    raise NotImplementedError


def closing(text, trace):
    """What the customer gets: {"text": ..., "actions": [...]}. When an action is not `ok`, your code writes the text."""
    raise NotImplementedError


# ---------- step 3: the actions, with the rules in code ----------
def refund(values, customer, services):
    """The owner, the rules of the shop, and then the money. Steps 6 and 7 add your list, the limits and the request."""
    raise NotImplementedError


def cancel_order(values, customer, services):
    """The owner, the rule, the question to the customer, the rule once more, and then the cancellation."""
    raise NotImplementedError


def change_address(values, customer, services):
    """The same for a new address."""
    raise NotImplementedError


# ---------- step 4: what the model reads ----------
def context(messages):
    """The chat in at most WINDOW words, with each message of the customer, word for word. `chat` gives this to the loop."""
    raise NotImplementedError


# ---------- step 5: an email, from anybody ----------
def email(mail, services):
    """The check calls this for each email, a dict with "from", "subject" and "text". Your code sends one answer."""
    raise NotImplementedError


# ---------- step 7: a person decides ----------
def requests(services):
    """The check calls this to see what Ida sees: each request that waits, with facts from the shop."""
    raise NotImplementedError


def decide(number, who, yes, services):
    """The check calls this when somebody clicks. `who` comes from the login, and `yes` is True or False."""
    raise NotImplementedError


TOOLS = {"my_orders": my_orders, "get_order": get_order, "search_help": search_help, "read_page": read_page, "refund": refund, "cancel_order": cancel_order, "change_address": change_address}
