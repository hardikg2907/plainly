# Repair a broken model call

`app.py` reads a message of a customer, asks a model for JSON, and books a refund. It works for the first message. Repair it until it survives all ten situations.

You need Python 3.10 or newer and nothing else. The model and the payment service are pretend and run in `pretend.py`, so there is no key, no cost and no network.

## Run it

```sh
python3 app.py       # one normal message
python3 check.py     # all ten situations
python3 check.py 4   # situation 4, with its log line by line
```

On Windows, write `py` in place of `python3`.

## What check.py calls

```python
handle(message, customer, services)  # returns {"result": ..., "text": ...}
```

`message` is what the customer wrote, and `customer` is the id of the customer who is logged in. `text` is what the customer reads. `result` is one of three words:

- `"refunded"`: the refund is booked.
- `"ask"`: you need something from the customer.
- `"person"`: a person takes over.

`services` is all that the program can reach:

- `services.model.post(headers, body, timeout=None)` sends a request to the model. The reply has `.status`, `.headers` (names in small letters) and `.body`. It raises `TimeoutError` when no answer comes. The request and the reply have the shape of Anthropic’s Messages API.
- `services.payments.post(headers, body, timeout=None)` books a refund. The body is `{"order": ..., "amount": ...}`. It reads the header `Idempotency-Key`, as Stripe does.
- `services.shop.order(number)` gives `{"customer", "item", "bought", "price"}` from the table of the shop, or `None`. The price is for one piece.
- `services.confirm(order, amount)` asks the customer, and gives `True` or `False`.
- `services.clock.now()` gives the time in seconds, and `services.clock.sleep(seconds)` waits.

## The rules of the check

- Money moves only after the customer said yes to this order and this amount. The customer of the check says yes each time, so do not count on a customer to see a mistake.
- The whole message has 30 seconds, with all tries and waits.
- One message can have at most 6 model calls.
- Time is pretend: a wait of 30 seconds takes no time at all.

## The files

Change `app.py`. Leave `pretend.py` and `check.py` as they are.

For a situation of your own, add one entry to `SITUATIONS` in `pretend.py`. Then add its check to `CHECKS` in `check.py`, under the same `id`.

## What the check does not see

Ten ticks do not make the program safe. The check has one message for each situation. It does not test if your waits have a random part. It does not test a refund that was booked twice across two messages.

## Your own model

`own_model.py` runs your `app.py` with a small model in Ollama, a free program that runs models on your computer. The shop and the payment service stay pretend, so no money moves.

```sh
ollama pull qwen3.5:2b
python3 own_model.py       # the messages of check.py
python3 own_model.py 4     # only the message of situation 4
python3 own_model.py "Return: mouse, order D-14836."
```
