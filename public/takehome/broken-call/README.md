# Repair a broken model call

`app.py` reads a message of a customer, asks a model for JSON, and books a refund. It works for the first message. Repair it until it survives all thirteen situations.

You need Python 3.10 or newer and nothing else. The model and the payment service are pretend and run in `pretend.py`, so there is no key, no cost and no network.

## Run it

```sh
python3 app.py       # one normal message
python3 check.py     # all thirteen situations
python3 check.py 5   # situation 5, with its log line by line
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
- `services.payments.post(headers, body, timeout=None)` books a refund. The body is `{"order": ..., "amount": ...}`. It reads the header `Idempotency-Key`, as Stripe does. The reply has `.status` 200 when the refund is booked.
- `services.shop.order(number)` gives `{"customer", "item", "bought", "price"}` from the table of the shop, or `None`. The price is for one piece.
- `services.confirm(order, amount)` asks the customer, and gives `True` or `False`.
- `services.clock.now()` gives the time in seconds, and `services.clock.sleep(seconds)` waits.

## The rules of the check

- Money moves only after the customer said yes to this order and this amount. The customer of the check says yes, except in situation 7. So do not count on a customer to see a mistake.
- The whole message has 30 seconds, with all tries and waits.
- One message can have at most 6 model calls.
- Time is pretend: a wait of 30 seconds takes no time at all.

## The files

Change `app.py`. In `pretend.py` and `check.py`, keep what is there. You only add to them, for a situation of your own.

## A situation of your own

It has two parts: what happens, and what must hold. Say a customer returns one of two chairs.

Keep the entries that are there, and add yours at the end. First, in `pretend.py`, at the end of the list `SITUATIONS`:

```python
    {
        "id": "one-of-two",
        "name": "One of two chairs",
        "message": "Order D-51077: please take back one of the two chairs.",
        "model": [reply(fields("D-51077", "chair", 1, 120))],
    },
```

`model` lists what the pretend model answers, call by call, and the last reply comes again and again. The top of `pretend.py` says what else an entry can hold.

Then, in `check.py`, add a function above `CHECKS`. It returns `None` when all is right, and else says what went wrong.

```python
def one_of_two(run):
    return paid_back(run, 120)
```

Last, add one line at the end of `CHECKS`, with the same `id`:

```python
    "one-of-two": (120, one_of_two),
```

The number is the most that may be paid. When nothing should be paid, write 0, and return `held_back(run)`.

## What the check does not see

Thirteen ticks do not make the program safe. The check has one message for each situation. It does not test if your waits have a random part, and it does not read if your text is true. A program with a limit of tries but no deadline can pass. The same message sent twice can pay twice.

## Your own model

`own_model.py` runs your `app.py` with a small model in Ollama, a free program that runs models on your computer. It sends the messages of the check, with the number of each situation. The shop and the payment service stay pretend, so no money moves.

```sh
ollama pull qwen3.5:2b
python3 own_model.py       # the messages of check.py
python3 own_model.py 4     # only the message of situation 4
python3 own_model.py "Return: mouse, order D-14836."
```

Some situations can’t happen there, and only their message goes to the model:

- 7: the customer always says yes.
- 8 and 10: Ollama on your computer sets no rate limit, and nobody else uses it.
- 9: Ollama on your computer checks no API key.
- 11 and 12: the payment service always answers, and books each valid refund.
