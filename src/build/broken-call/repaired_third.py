"""A third repair: reads error codes, and says for each payment if it is paid, refused or not known."""
import json
import os
import random
import uuid

MODEL = "pretend-model"
DEADLINE, MODEL_TIMEOUT, PAYMENT_TIME = 30, 8, 10
# Codes that say the money is used up, so no wait helps.
MONEY_GONE = {"enforced_spend_limit_reached", "credit_balance_exhausted", "billing_not_active"}
API_KEY = os.environ.get("MODEL_API_KEY", "pretend-key")
SYSTEM = """You read messages of customers of Deskly, a small shop, who want to return something.
Answer with JSON and these fields:
- order: the order number. It is "D-" and five digits.
- item: what goes back.
- quantity: how many of it go back, as a whole number.
- price: the price in euros that the customer paid for one of them."""


def try_again(reply):
    """True when the same request can work later."""
    code = (reply.body.get("error") or {}).get("code") or ""
    if reply.headers.get("x-should-retry") == "false" or code in MONEY_GONE:
        return False
    return reply.status in (408, 429) or reply.status >= 500


def ask_model(message, max_tokens, deadline, services):
    headers = {"x-api-key": API_KEY, "content-type": "application/json"}
    body = {
        "model": MODEL,
        "max_tokens": max_tokens,
        "system": SYSTEM,
        "messages": [{"role": "user", "content": message}],
        "thinking": {"type": "disabled"},
    }
    for tried in range(1, 4):
        time_left = deadline - services.clock.now()
        if time_left <= 0:
            return None
        asked = 0.0
        try:
            reply = services.model.post(headers, body, timeout=min(MODEL_TIMEOUT, time_left))
        except TimeoutError:
            print("The model call timed out")
        else:
            if reply.status == 200:
                return reply.body
            print("The model call failed:", reply.status)
            if not try_again(reply):
                return None
            asked = float(reply.headers.get("retry-after", 0))
        if tried == 3:
            return None
        pause = asked + random.random() * 2 ** (tried - 1)
        if services.clock.now() + pause >= deadline:
            return None
        services.clock.sleep(pause)
    return None


def book_refund(order, amount, services):
    """"paid", "refused" or "not known". All tries carry one key, so the service pays once."""
    headers = {"Idempotency-Key": str(uuid.uuid4())}
    for tried in range(1, 4):
        try:
            reply = services.payments.post(headers, {"order": order, "amount": amount}, timeout=3)
        except TimeoutError:
            print("No reply from the payment service")
        else:
            if reply.status == 200:
                return "paid"
            if reply.status < 500 and reply.status not in (408, 409, 429):
                return "refused"
        if tried < 3:
            services.clock.sleep(random.random() * 2 ** (tried - 1))
    return "not known"


KINDS = {"order": str, "item": str, "quantity": int, "price": (int, float)}


def parse(text):
    """The fields, or None when the text is not an answer of the right form."""
    text = text.strip().removeprefix("```json").removeprefix("```").removesuffix("```")
    try:
        data = json.loads(text)
    except ValueError:
        return None
    if not isinstance(data, dict):
        return None
    good = all(isinstance(data.get(k), t) and not isinstance(data.get(k), bool) for k, t in KINDS.items())
    return data if good else None


def read_message(message, deadline, services):
    max_tokens = 200
    for _ in range(2):
        body = ask_model(message, max_tokens, deadline, services)
        if not body:
            return None
        if body["stop_reason"] == "max_tokens":
            max_tokens *= 4
        elif body["stop_reason"] != "end_turn":
            return None
        else:
            data = parse("".join(p["text"] for p in body["content"] if p["type"] == "text"))
            if data:
                return data
    return None


def handle(message, customer, services):
    # One limit for all tries and waits, with room left for the payment service.
    deadline = services.clock.now() + DEADLINE - PAYMENT_TIME
    data = read_message(message, deadline, services)
    if not data:
        return {"result": "person", "text": "We could not handle your message. Nothing is refunded yet. A person will reply."}
    # A model can invent a number of this customer, so it must stand in the message.
    order = services.shop.order(data["order"]) if data["order"] in message else None
    if not order or order["customer"] != customer:
        return {"result": "ask", "text": "We could not find that order. What is your order number?"}
    if data["item"] != order["item"] or not 1 <= data["quantity"] <= order["bought"]:
        return {"result": "person", "text": "What you want to return does not fit your order. A person will look at it. Nothing is refunded yet."}
    # The price comes from the shop, so no message and no model can set it.
    amount = data["quantity"] * order["price"]
    if not services.confirm(data["order"], amount):
        return {"result": "ask", "text": "Nothing was booked. What should we change?"}
    state = book_refund(data["order"], amount, services)
    if state == "refused":
        return {"result": "person", "text": "The payment service did not accept the refund. Nothing is refunded. A person will reply."}
    if state == "not known":
        return {"result": "person", "text": "We do not know yet if your refund went through. A person will check it. Please do not ask again."}
    return {"result": "refunded", "text": f"We refunded {amount} euros for order {data['order']}."}


if __name__ == "__main__":
    # One message, to see it work: the first one of check.py.
    import pretend

    first = pretend.SITUATIONS[0]
    print(handle(first["message"], pretend.CUSTOMER, pretend.Services(first))["text"])
