"""One repair of the broken program: plain functions, waits with a random part."""
import json
import os
import random
import uuid

MODEL = "pretend-model"
API_KEY = os.environ.get("MODEL_API_KEY", "pretend-key")
SYSTEM = """You read messages of customers of Deskly, a small shop, who want to return something.
Answer with only JSON, with no other text and no code fence:
- order: the order number, "D-" and five digits, or null when the message gives none. Never guess it.
- item: what goes back.
- quantity: how many of it go back, as a whole number."""
DEADLINE = 30
TIMEOUT = 10
TRIES = 4
FENCE = "`" * 3


def send(post, headers, body, services, end):
    """Sends one request, again when the error can pass. None when the tries or the time are used up."""
    clock = services.clock
    for tried in range(1, TRIES + 1):
        left = end - clock.now()
        if left <= 0:
            break
        asked = 0
        try:
            reply = post(headers, body, timeout=min(TIMEOUT, left))
        except TimeoutError:
            pass
        else:
            if reply.status == 200:
                return reply
            if reply.status not in (408, 429) and reply.status < 500:
                break
            asked = float(reply.headers.get("retry-after", 0))
        pause = asked + random.uniform(0, 2 ** (tried - 1))
        if tried == TRIES or clock.now() + pause >= end:
            break
        clock.sleep(pause)
    return None


def read(text):
    """The fields of the answer, or None when the form is wrong."""
    text = text.strip()
    if text.startswith(FENCE):
        text = text.strip("`").removeprefix("json")
    try:
        data = json.loads(text)
        order, item, quantity = data["order"], data["item"], data["quantity"]
    except (ValueError, KeyError, TypeError):
        return None
    if type(quantity) is not int or not isinstance(item, str) or not (order is None or isinstance(order, str)):
        return None
    return data


def understand(message, services, end):
    body = {
        "model": MODEL,
        "max_tokens": 100,
        "system": SYSTEM,
        "messages": [{"role": "user", "content": message}],
        "thinking": {"type": "disabled"},
    }
    headers = {"x-api-key": API_KEY, "content-type": "application/json"}
    for _ in range(2):
        reply = send(services.model.post, headers, body, services, end)
        if reply is None:
            return None
        reason = reply.body["stop_reason"]
        if reason == "max_tokens":
            body = {**body, "max_tokens": body["max_tokens"] * 4}
            continue
        if reason != "end_turn":
            return None
        data = read("".join(p["text"] for p in reply.body["content"] if p["type"] == "text"))
        if data:
            return data
    return None


def answer(result, text):
    return {"result": result, "text": text}


def handle(message, customer, services):
    end = services.clock.now() + DEADLINE
    data = understand(message, services, end)
    if data is None:
        return answer("person", "We can’t do this automatically right now. A person will reply.")
    row = services.shop.order(data["order"])
    if row is None or row["customer"] != customer:
        return answer("ask", "What is the number of your order?")
    if row["item"] != data["item"] or not 1 <= data["quantity"] <= row["bought"]:
        return answer("person", "This does not match your order. A person will look at it.")
    amount = data["quantity"] * row["price"]
    if not services.confirm(data["order"], amount):
        return answer("ask", "Nothing was booked. What should we change?")
    key = str(uuid.uuid4())
    paid = send(services.payments.post, {"Idempotency-Key": key}, {"order": data["order"], "amount": amount}, services, end)
    if paid is None:
        return answer("person", "We don’t know yet if your refund went through. A person will check it.")
    return answer("refunded", f"We refunded {amount} euros for order {data['order']}.")
