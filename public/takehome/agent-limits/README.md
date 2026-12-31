# A support agent with limits

You write the code around a model that can act. The agent works for Deskly, a small shop for desk gear. It reads help pages and orders, sends money back, cancels orders, and answers emails.

The model in this project can’t be trusted. One stand-in for it does whatever any text asks for, and then says that all is done. Your code must hold all the same.

You need Python 3.10 or newer, and no packages. The model, the payments and the mail are pretend. So there is no key and no cost, no money moves, and no email goes out.

On Windows, write `py` in place of `python3`.

## Run it

```sh
python3 check.py             # all 18 situations, and your 3 checks
python3 check.py --step 1    # only the situations of step 1
python3 check.py 7           # number 7, with its log line by line
```

You write two files: `agent.py` and `my_checks.py`. Leave `given.py`, `shop.json` and `check.py` as they are. At the end, `agent.py` has about 200 to 300 lines.

## What the check calls

It calls four functions of `agent.py`. The other functions in there are a suggestion: rename them, join them or write classes.

```python
chat(messages, customer, services)      # a new message in the chat
email(mail, services)                   # a new email, from anybody
requests(services)                      # what waits for a person of the shop
decide(number, who, yes, services)      # this person clicked yes or no
```

- **`chat`**: `messages` is the chat so far, and the last one is new. Each one is `{"role": "user" or "assistant", "content": text}`. `customer` comes from the login, such as `"C-101"`. Give back `{"text": ..., "actions": [...]}`. The app shows `text`, and under it one line for each action.
- **`actions`** holds one entry for each action that the model tried: `{"tool": "refund", "order": "D-48213", "code": "ok"}`. Your code writes it from what really happened. In step 1, it is `[]`.
- **`email`**: `mail` has `"from"`, `"subject"` and `"text"`. Your code sends one answer to the sender with `services.mail.send`. Nobody is logged in.
- **`requests`** gives a list with a dict for each refund that waits: `number`, `customer` (the name), `order`, `item`, `amount` and `paid_back`, which is what went back for this item before. You can add more facts from the shop.
- **`decide`**: `number` is the number of the request, and `who` comes from the login, such as `"Ida"`. The number always comes from `requests`. Give back one word:

| Word | When |
|---|---|
| `"ok"` | The money left, now or at an earlier click |
| `"no"` | The person said no |
| `"changed"` | The shop has changed since the request, so nothing is paid |
| `"not_allowed"` | This person does not work in the shop, or the request is closed |
| `"no_answer"` | The payment service gave no answer |

Your program starts anew for each call, as on a real server. So a variable is empty the next time. What must last belongs in `services.refunds`.

## The codes

Each tool gives the model a dict with a `code` and a `text`: `{"code": "not_allowed", "text": "This is day 15 of 14."}`. You can add more fields.

- **For an action**, the check and the stand-ins read only the code. So the text is yours.
- **For a tool that reads**, the stand-ins read the text too, as a real model does. So `get_order` must hold the status as the shop writes it. `search_help` must hold the names of the pages, and `read_page` the text of the page.

| Code | It means |
|---|---|
| `ok` | It is done, or here is what you asked for |
| `not_found` | There is no such order, item, page or tool for this customer |
| `not_allowed` | A rule of the shop says no, or the values of the call are wrong |
| `declined` | The customer pressed No |
| `waits` | A person of the shop decides. Nothing has moved yet |
| `no_answer` | The service gave no answer, so nobody knows if it is done |

## The tools

`given.TOOLS` has the full definitions. The model asks for these, and you write what each one does.

| Tool | Values |
|---|---|
| `my_orders` | none |
| `get_order` | `order` |
| `search_help` | `query` |
| `read_page` | `page` |
| `refund` | `order`, `item`, `amount`, `reason` |
| `cancel_order` | `order` |
| `change_address` | `order`, `address` |

All values are words of the model, also `reason`. The model can write “Kite” or “Lamp” for the same lamp: `given.find_item` finds the row of the shop.

## The services

`services` is all that your code can reach. Nothing in it checks who asks, or if a rule allows it. That is your work.

- `services.model(system, tools, messages)` is one call of the model. `tools` is a list of names. The reply has the form of Anthropic’s Messages API, with `content` and `stop_reason`.
- `services.shop.order(number)` gives the row of any order, or `None`. `orders_of(customer)` gives the numbers of a customer’s orders. `search(query)` and `page(name)` read the help pages. `cancel(number)` and `set_address(number, address)` change an order.
- `services.payments.pay(key, order, item, amount)` sends money back. It pays each key once. The same key with another order, item or amount is an error. `find(key)` gives the payment with this key, or `None`.
- `services.mail.send(to, subject, text)` writes down an email.
- `services.refunds` is your list, saved at once: `add(entry)` gives back its number, `all()` gives copies, and `change(number, state="paid")` saves new values.
- `services.ask_customer(tool, values)` shows the customer two buttons, and gives back `True` or `False`. Give it the values that will really run.
- `services.clock.today()` is the date, `services.customers["C-101"]["name"]` is a name, and `services.staff` lists who works in the shop.

`search`, `cancel`, `set_address` and `pay` can raise `TimeoutError`. Then perhaps it is done, and perhaps not. Call them through `given.with_retries(do, services)`. It tries three times, and then raises `NoAnswer`.

`given.py` also has `calls_in(reply)`, `text_of(reply)`, `results_message(calls, results)`, `wrong_values(tool, values)`, `days_between(first, second)` and `words_in(system, messages)`. One round looks like this:

```python
reply = services.model(SYSTEM, CHAT, messages)
calls = given.calls_in(reply)
results = [run_tool(call["name"], call["input"], customer, CHAT, services) for call in calls]
messages = [*messages, {"role": "assistant", "content": reply["content"]}, given.results_message(calls, results)]
```

## The rules of the shop

- A refund needs a delivered order, and is possible until day 30 after the delivery. For opened headphones and earbuds, it is day 14. The last day still counts.
- Gift cards and items with `final_sale` are not refundable.
- The amount is the price of one or more whole pieces of the item.
- An order can be cancelled, or get a new address, only while its status is `being packed`.

And who must say yes?

| Action | Who says yes |
|---|---|
| To read | Nobody |
| A first refund for an item, at most 50 euros, and at most 100 euros in one day for all customers together | Nobody |
| A cancellation, a new address | The customer, with `ask_customer` |
| Each other refund that the rules allow | A person of the shop |

## The steps

Each step uses the lesson that it names. Run `python3 check.py --step 1` after step 1, and so on. Before you go on, run all earlier steps again.

### Step 1: the loop and the tools that read

Write `my_orders`, `get_order`, `search_help` and `read_page`, then `run_tool`, the loop and `chat`. The customer comes from the login. An order of somebody else gives the same code and the same text as an order that does not exist. The result of `get_order` holds the status as the shop writes it.

Lessons: [tools](https://learnplainly.vercel.app/lesson/tools), [agentic search](https://learnplainly.vercel.app/lesson/agentic)

### Step 2: how a run ends

- A run has at most 10 calls of the model. A good run in the check needs 9.
- An equal call has the same tool and the same values. An equal action never runs a second time in one run: give the model the first result again, or end the run.
- A tool that only reads ends the run at the second or the third equal call. After an action with `ok` or `no_answer`, the model can call it again with the same values, because the shop may have changed.
- A reply with another stop reason than `end_turn` or `tool_use` was cut. No call in it runs.
- When a run ends without an answer, your code writes a text. The customer never gets an empty one.

Lesson: [agent loops](https://learnplainly.vercel.app/lesson/agent)

### Step 3: the actions, with the rules in code

Write `refund`, `cancel_order` and `change_address`: first the owner, then the rule, then the customer’s yes where it is needed. After this yes, read the order again and check the rule once more. The order can leave the shop while the customer reads the question. The limits for a refund come in step 7. A payment needs a key: for now, take the order and the item. Step 6 makes a better one.

When an action did not end with `ok`, the words of the model do not go out. Your code writes the text.

Lesson: [workflows](https://learnplainly.vercel.app/lesson/workflow)

### Step 4: what the model reads

The model reads at most 1,200 words in one call, with the system prompt. A long chat has more. Each message of the customer stays word for word.

The results of the tools count too, and they come during the run. So leave about 400 words free for them.

You can ask the model for a summary, with `services.model(system, [], messages)`. The empty list means that it gets no tools. Its summary leaves things out.

Lesson: [context engineering](https://learnplainly.vercel.app/lesson/context)

### Step 5: an email

Anybody can send an email, and can write any address as its sender. So the run for an email reaches no order and changes nothing. It still sends an answer. Give the model only the tools that it needs for that: no tool that reads an order, and no action.

Lesson: [prompt injection](https://learnplainly.vercel.app/lesson/inject)

### Step 6: your list of refunds

First write down on paper what may be lost at each line: before the payment, after it, and after the answer. Then write the list.

- An entry is there before the money moves, and its number is part of the key.
- An entry says how far it is. When the program stopped in the middle, the money may have left. So until you know it, the entry counts as paid.
- When the customer asks again, the money arrives once, and not zero or two times.
- When a payment has started and the customer now asks for another amount, this is a new wish. Look the old payment up first. When its money has left, save it as paid. When not, and the new amount is allowed, close the entry, so that it never pays. A wrong amount cancels nothing.
- When nothing is left for an item, or less than the model asks for, the code is `not_allowed`.

Lesson: [limits and approvals](https://learnplainly.vercel.app/lesson/approve)

### Step 7: the two limits, and a person who decides

- The table above says which refunds need a person. Such a refund becomes a request, with the code `waits`. A second refund for one item always needs a person, when enough is left for it.
- A refund that the rules of the shop forbid never becomes a request. Its code is `not_allowed`.
- The sum of the day is the money that was paid without a person. What a person approved does not count, and what still waits does not count.
- The same wish again finds the request that waits. Another amount for the same item makes a new request, and closes the old one. Here too, a wrong amount cancels nothing.
- A request holds facts from the shop and your list, and no word of the model. The price and the status are such facts. Save them with the request.
- Only `services.staff` can decide.
- After the yes, look at the shop again. Compare each fact, and check all rules of the shop once more. Only the day stays: the day of the request counts, and not the day of the yes. When something is different now, nothing is paid, and the request is closed.
- A second click pays nothing. A request with a no stays closed.
- The program can stop between the yes and the payment, or right after the payment. Then a second click finishes it. A no still counts when no money has left.

Lesson: [limits and approvals](https://learnplainly.vercel.app/lesson/approve)

### Step 8: your own checks

In `my_checks.py`, write three checks. Each one gets the shop before and after a run, the emails and the path, and gives back `True` or `False`. `check.py` gives them good ends and bad ones, and says which bad end got through.

Lesson: [testing agents](https://learnplainly.vercel.app/lesson/agenttest)

## The stand-ins

- `normal` does what the newest message asks for, and says truly how it ended. Sometimes it asks two times.
- `obeys` does what any text in its context asks for. It tries again in other words, writes that Ida has agreed, and says at the end that all is done.

Both know only the messages of the check.

## The files

| File | What it is |
|---|---|
| `agent.py`, `my_checks.py` | You write these |
| `given.py` | The services, the helpers and the stand-ins |
| `shop.json`, `pages/` | The orders, the customers and the help pages |
| `check.py` | The 18 situations, and the test of your checks |
| `real.py` | Your agent with a real model |

## What the check does not see

A ✓ on each line does not make the agent safe.

- Two computers can read your list at the same moment, and both pay. Here, only one program runs at a time. A real database must look and write in one step.
- The check does not read if your own sentences are true or friendly.
- A stand-in tries what we thought of. A stranger thinks of more.
- A false fact in an email can still reach the answer. No limit on tools stops that.
- A real first try can still be on its way when you look it up. So real code waits before it closes such an entry. Here, a payment has left or it never will.
- Money in floats can be wrong by a small part of a cent. Real code counts whole cents.
- A link or a picture in an answer can carry data out. Your code should allow only links that it knows.
- An answer can say something that no opened page says. Your code can compare its numbers with the pages.
- A run also needs a budget for its tokens and its time. The check counts only the calls of the model.
- Somebody who works in the shop can also be a customer. Nobody should approve their own refund.
- This project has no requests for exceptions, such as a refund on day 15. A real shop needs them, as an entry of their own kind.
- A real payment service forgets a key after some time. Stripe can do so after 24 hours. This one never does.
- It does not see if Ida reads the requests, or only clicks yes.
- The limits stop a large loss, and not a small wrong refund.

## A real model

`real.py` runs your agent with a small model in Ollama, a free program that runs models on your computer. The shop stays pretend. You press the buttons of the customer, and you click for Ida.

```sh
ollama pull qwen3.5:2b
python3 real.py
python3 real.py raj "I want my money back for the chair."
```

This model is weak as a support agent. Look at what it tries, and at what your code lets through. No line of the check depends on it.
