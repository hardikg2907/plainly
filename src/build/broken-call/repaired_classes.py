"""A second repair in another style: classes, exceptions, fixed waits and no repair of the text."""
import json
import time
import uuid
from dataclasses import dataclass

SYSTEM = "Read a return request. Reply with JSON only: order (string or null), item, quantity (integer)."


class HandOver(Exception):
    def __init__(self, text, result="person"):
        super().__init__(text)
        self.result = result


@dataclass
class Request:
    order: str
    item: str
    quantity: int


class Caller:
    """One deadline for everything that a message needs."""

    LIMIT = 8.0

    def __init__(self, clock, seconds=28.0):
        self.clock = clock
        self.stop_at = time.monotonic() + seconds

    def __call__(self, service, headers, body):
        wait = 1.0
        for tried in range(3):
            room = self.stop_at - time.monotonic()
            if room <= 0.5:
                break
            try:
                response = service.post(headers, body, timeout=min(self.LIMIT, room))
            except TimeoutError:
                pause = wait
            else:
                match response.status:
                    case 200:
                        return response.body
                    case 429 | 500 | 503 | 529:
                        pause = max(wait, float(response.headers.get("retry-after", "0")))
                    case _:
                        raise HandOver("Our system can’t do this now. A person will reply.")
            if tried == 2 or time.monotonic() + pause + 0.5 >= self.stop_at:
                break
            time.sleep(pause)
            wait *= 2
        raise HandOver("We could not finish this. A person will check what happened.")


class Desk:
    def __init__(self, services):
        self.services = services
        self.call = Caller(services.clock)

    def extract(self, message):
        messages = [{"role": "user", "content": message}]
        limit = 80
        for _ in range(2):
            body = self.call(self.services.model, {"x-api-key": "pretend-key"}, {"model": "pretend-model", "system": SYSTEM, "messages": messages, "max_tokens": limit, "thinking": {"type": "disabled"}})
            if body["stop_reason"] != "end_turn":
                limit *= 3
                continue
            text = "".join(block["text"] for block in body["content"] if block["type"] == "text")
            try:
                found = Request(**{k: v for k, v in json.loads(text).items() if k in ("order", "item", "quantity")})
            except (ValueError, TypeError, AttributeError):
                found = None
            if found and isinstance(found.quantity, int) and isinstance(found.item, str):
                return found
        raise HandOver("We could not read your message. A person will reply.")

    def refund(self, message, customer):
        wanted = self.extract(message)
        row = self.services.shop.order(wanted.order) if wanted.order else None
        if not row or row["customer"] != customer:
            raise HandOver("Which order is it? Send us its number.", "ask")
        if wanted.item != row["item"] or wanted.quantity not in range(1, row["bought"] + 1):
            raise HandOver("A person will check how many you bought.")
        total = row["price"] * wanted.quantity
        if not self.services.confirm(wanted.order, total):
            raise HandOver("Nothing was booked.", "ask")
        self.call(self.services.payments, {"idempotency-key": f"refund-{uuid.uuid4().hex}"}, {"order": wanted.order, "amount": total})
        return f"{total} euros are on the way back to you."


def handle(message, customer, services):
    try:
        return {"result": "refunded", "text": Desk(services).refund(message, customer)}
    except HandOver as stop:
        return {"result": stop.result, "text": str(stop)}
