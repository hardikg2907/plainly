"""Reads a message of a customer and books a refund. Written in one afternoon."""
import json
import os

MODEL = "pretend-model"
API_KEY = os.environ.get("MODEL_API_KEY", "pretend-key")
SYSTEM = """You read messages of customers of Deskly, a small shop, who want to return something.
Answer with JSON and these fields:
- order: the order number. It is "D-" and five digits.
- item: what goes back.
- quantity: how many of it go back, as a whole number.
- price: the price in euros that the customer paid for one of them."""


def ask_model(message, services):
    headers = {"x-api-key": API_KEY, "content-type": "application/json"}
    body = {
        "model": MODEL,
        "max_tokens": 100,
        "system": SYSTEM,
        "messages": [{"role": "user", "content": message}],
        "thinking": {"type": "disabled"},
    }
    while True:
        reply = services.model.post(headers, body)
        if reply.status == 200:
            parts = reply.body["content"]
            return "".join(part["text"] for part in parts if part["type"] == "text")
        print("The model call failed, trying again:", reply.status)


def book_refund(order, amount, services):
    while True:
        try:
            reply = services.payments.post({}, {"order": order, "amount": amount})
            if reply.status != 200:
                raise RuntimeError(f"the payment service refused the refund: {reply.body}")
            return
        except TimeoutError:
            print("No reply from the payment service, trying again")


def handle(message, customer, services):
    data = json.loads(ask_model(message, services))
    amount = data["quantity"] * data["price"]
    if not services.confirm(data["order"], amount):
        return {"result": "ask", "text": "Nothing was booked. What should we change?"}
    book_refund(data["order"], amount, services)
    return {"result": "refunded", "text": f"We refunded {amount} euros for order {data['order']}."}


if __name__ == "__main__":
    # One message, to see it work: the first one of check.py.
    import pretend

    first = pretend.SITUATIONS[0]
    print(handle(first["message"], pretend.CUSTOMER, pretend.Services(first))["text"])
