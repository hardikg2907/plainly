# Which page does the search find for a follow-up in a chat, and what does a rewrite by a small model change?
# All chats are made up. Run: python3 scripts/measure_chat.py          builds src/data/chat-*.json from the saved answers
#                        python3 scripts/measure_chat.py --model   asks qwen3.5:2b for every missing rewrite (needs Ollama)
#                        python3 scripts/measure_chat.py --search  searches again with embeddinggemma (needs Ollama)
import json, math, pathlib, re, statistics, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
SAVED = pathlib.Path.home() / ".cache/plainly/answers"
SITE = json.loads((ROOT / "src/data/search.json").read_text())
MODEL, EMBEDDING = "qwen3.5:2b", "embeddinggemma"
OPTIONS = {"num_predict": 120}

# First set, written before any result. (id, group, needs the chat, right page, messages: the customer speaks first)
# F follow-up, T change of topic, C complete already, K a code.
FIRST = [
    ("F01", "F", 1, "sku-4471", ["Is the black desk lamp in stock?", "The black one is sold out. We expect new stock in six weeks.", "And for the brass one?"]),
    ("F02", "F", 1, "refund-policy", ["Can I send back opened earbuds?", "Yes, you can, but the time is shorter than for other items.", "How many days do I have?"]),
    ("F03", "F", 1, "lost-deliveries", ["When should my order arrive?", "The expected date is on the Orders page.", "That was last week and it is still not here."]),
    ("F04", "F", 1, "shipping-costs", ["Do you have fast shipping?", "Yes, we do.", "How much is it?"]),
    ("F05", "F", 1, "countries", ["Do you deliver to Norway?", "Yes, we deliver to Norway.", "What about Japan?"]),
    ("F06", "F", 1, "instalments", ["Can I pay for a 500 euro order in parts?", "Yes, you can split it into monthly payments.", "What happens if one of them fails?"]),
    ("F07", "F", 1, "cancel-order", ["I ordered a chair yesterday by mistake.", "I am sorry to hear that. Has it left our warehouse?", "No, not yet. Can I still stop it?"]),
    ("F08", "F", 1, "gift-cards", ["I want to give my sister a gift card.", "Good idea. We send gift cards by email.", "How long does it last?"]),
    ("F09", "F", 1, "parcel-size", ["I want my parcel at a pickup point.", "You can choose a pickup point at checkout.", "How heavy can it be there?"]),
    ("F10", "F", 1, "warranty", ["My chair has a broken leg after ten months.", "I am sorry. A fault like this may be covered.", "What do I need to send you?"]),
    ("T01", "T", 0, "countries", ["Is the black desk lamp in stock?", "The black one is sold out for now.", "Do you ship to Nepal?"]),
    ("T02", "T", 0, "refund-policy", ["How much is delivery for a small order?", "Small orders pay a delivery fee.", "Can I get my money back for a jacket I do not like?"]),
    ("T03", "T", 0, "signed-out", ["My parcel never showed up.", "Please tell us from the Orders page, and we open a search.", "Also, the site keeps asking me to sign in again."]),
    ("T04", "T", 0, "gift-cards", ["Can I pay in three monthly payments?", "Yes, for large orders.", "How long is a gift card valid?"]),
    ("T05", "T", 0, "app-release", ["Can I cancel my order?", "Yes, if it has not shipped yet.", "What changed in the newest version of the app?"]),
    ("T06", "T", 0, "spare-parts", ["The refund for my earbuds has not arrived.", "Banks need a few working days to show it.", "Different thing: do you sell spare parts for desks?"]),
    ("T07", "T", 0, "instalments", ["My lamp stopped working.", "It may be covered by the guarantee.", "Another question: can I split the price of a sofa into monthly payments?"]),
    ("T08", "T", 0, "parcel-size", ["Where can I enter my gift card code?", "You enter it at checkout.", "What is the largest parcel you ship?"]),
    ("C01", "C", 0, "refund-policy", ["Can I return opened headphones?", "Yes, within a shorter time.", "How does the money for returned headphones come back to me?"]),
    ("C02", "C", 0, "shipping-costs", ["Do you have fast shipping?", "Yes, we do.", "How much does fast shipping cost inside the EU?"]),
    ("C03", "C", 0, "countries", ["Do you ship to India?", "Yes, we deliver to India.", "Do I have to pay import tax outside the EU?"]),
    ("C04", "C", 0, "lost-deliveries", ["My order is late.", "Couriers often scan late.", "What do I get if the courier cannot find my parcel?"]),
    ("C05", "C", 0, "instalments", ["Can I pay in instalments?", "Yes, for orders above a certain price.", "What happens when an instalment payment fails?"]),
    ("C06", "C", 0, "cancel-order", ["I want to cancel my order.", "Has it shipped?", "How do I cancel an order that has already shipped?"]),
    ("C07", "C", 0, "signed-out", ["Your site logged me out.", "That can happen for safety.", "How can I stay signed in on your site?"]),
    ("C08", "C", 0, "warranty", ["Is my chair covered by a guarantee?", "Every product has one.", "Does the guarantee cover accidents and normal wear?"]),
    ("K01", "K", 1, "errors-24", ["What does E-209 mean?", "It means that a code was used before.", "And E-781?"]),
    ("K02", "K", 0, "errors-06", ["I cannot finish my order.", "Do you see an error code?", "It says E-664. What does that mean?"]),
    ("K03", "K", 1, "errors-07", ["I see the error E-706 on my screen.", "Thank you. Where do you see it?", "In the app, when it syncs. What should I do about it?"]),
    ("K04", "K", 1, "sku-4417", ["I am looking at SKU-4417.", "That is the black desk lamp.", "When will it be back?"]),
    ("K05", "K", 1, "rx7-orders", ["We placed an RX-7 order this morning.", "Thank you. The code is on your invoice.", "Can we still change it?"]),
    ("K06", "K", 1, "sku-4741", ["Do you have the SKU-4471 lamp?", "Yes, it is in stock.", "And the SKU-4741?"]),
    ("K07", "K", 0, "errors-02", ["My payment failed earlier.", "I am sorry. Did you get a message?", "Now sign-in shows E-169. What does E-169 mean?"]),
    ("K08", "K", 1, "errors-05", ["What does E-160 mean?", "It means that the file is too large.", "What can I do to fix that error?"]),
    ("K09", "K", 1, "errors-04", ["The returns form shows E-339.", "Thank you for the code.", "What is wrong?"]),
    ("K10", "K", 0, "errors-03", ["Is SKU-4471 in stock?", "Yes, it is in two warehouses.", "What does E-357 mean?"]),
]

# Second set, written after the results of the first one, to test one thing: a last message with no topic word.
# The same last message stands after two chats that need two different pages.
PAIRS = [
    ("How long do I have?", ("refund-policy", ["I opened my earbuds and want to return them.", "You can return opened earbuds."]), ("rx7-orders", ["I need to change our RX-7 order.", "You can change it for a short time after you confirm it."])),
    ("How long does it take?", ("countries", ["Do you deliver to Japan?", "Yes, we deliver to Japan."]), ("refund-policy", ["I sent my jacket back and want my money.", "We send the money to the card you paid with."])),
    ("Is it free?", ("spare-parts", ["A part of my desk broke within the guarantee.", "We can send you a new part."]), ("cancel-order", ["I want to cancel an order that has not shipped.", "Open the order and press Cancel."])),
    ("What do I do now?", ("lost-deliveries", ["My parcel should have come last week.", "Couriers often scan late."]), ("signed-out", ["Your site logs me out all the time.", "That can happen for safety."])),
    ("Is it in stock?", ("sku-4471", ["I like the brass desk lamp.", "It is a lamp with a warm bulb."]), ("sku-4417", ["I like the black desk lamp.", "It is a lamp with a warm bulb."])),
    ("What about the black one?", ("sku-4417", ["Is the brass desk lamp in stock?", "Yes, the brass desk lamp is in stock."]), ("sku-4741", ["Do you have a silver floor lamp?", "I do not see a silver floor lamp."])),
    ("And after that?", ("cancel-order", ["Can I cancel my order before it ships?", "Yes, open the order and press Cancel."]), ("rx7-orders", ["Can I change an RX-7 order in the first two days?", "Yes, within 48 hours."])),
    ("Why did that happen?", ("signed-out", ["I had to sign in again today.", "Your session ended."]), ("instalments", ["My monthly plan is paused.", "I see that the plan is on pause."])),
]
SECOND = [(f"P{n}{side}", "P", 1, page, history + [last]) for n, (last, a, b) in enumerate(PAIRS, 1) for side, (page, history) in (("a", a), ("b", b))]

PROMPT_A = """You help the search of an online shop. Below is a chat between a customer and the assistant.
Rewrite the last message of the customer as one question that can be understood without the chat.
Rules:
- Use only facts from the chat. Add nothing.
- Keep every code, number and product name exactly as written.
- If the last message is already complete, copy it unchanged.
- Answer with the question only.

Chat:
{chat}

Question:"""
# Without the copy rule, to see what that rule does.
PROMPT_B = PROMPT_A.replace("- If the last message is already complete, copy it unchanged.\n", "")
RUNS = [("A", PROMPT_A, 0, 1), ("A", PROMPT_A, 0, 2), ("A", PROMPT_A, 0.7, 1), ("A", PROMPT_A, 0.7, 2), ("A", PROMPT_A, 0.7, 3), ("B", PROMPT_B, 0, 1)]

# One label for each bad rewrite, by reading all of them. A rewrite that is not listed is good.
# S still needs the chat. M asks another question. I adds or mixes a detail. W loses or swaps a code of a complete message.
LABELS = {
    "A 0 1": {"S": "F04 F09 F10 K08 P1b P4a P4b", "M": "T03", "I": "P6a", "W": ""},
    "B 0 1": {"S": "F04 F09 F10 K08 P4a", "M": "T03", "I": "C03", "W": ""},
    "A 0.7 1": {"S": "F04 F10 K04 K08 P1b P4a P4b", "M": "F01 F09 T03 P7b", "I": "K05 P6a", "W": "K10"},
    "A 0.7 2": {"S": "F04 F05 P4a P5b", "M": "F01 F03 F07 F10 T02 T03 T05 K01 K03 K09 P3a P4b P5a P7a P7b", "I": "K02 C03 P6a", "W": ""},
    "A 0.7 3": {"S": "F08 F09 P1a P1b P3b P4a P4b", "M": "T03 K06", "I": "F01 F03 F04 C03 K09", "W": ""},
}
# F10 also fits a second help page, so it is left out of the counts of rewrites.
UNCLEAR = {"F10"}
# A rule for "this message needs a rewrite", fixed before any result.
POINTING = {"it", "its", "one", "ones", "that", "this", "these", "those", "they", "them", "their", "there", "same", "too", "instead", "either", "neither", "another"}
SETS = {"first": ("", FIRST), "second": ("-pairs", SECOND)}


def words(text):
    return re.findall(r"[a-z0-9-]+", text.lower())


def codes(text):
    return set(re.findall(r"\b(?:E|SKU|RX)-\d+\b", text, re.I))


def rule(message):
    w = words(message)
    return len(w) <= 4 or w[0] in {"and", "or", "but", "also", "so"} or any(x in POINTING for x in w) or w[:2] in (["what", "about"], ["how", "about"])


def post(route, body):
    request = urllib.request.Request(f"http://127.0.0.1:11434/api/{route}", json.dumps(body).encode(), {"content-type": "application/json"})
    with urllib.request.urlopen(request, timeout=600) as answer:
        return json.load(answer)


def answers_file(suffix):
    return SAVED / f"chat-rewrite{suffix}.json"


def rows_file(suffix):
    return SAVED / f"chat-search-rows{suffix}.json"


def ask_model(suffix, cases):
    path = answers_file(suffix)
    store = json.loads(path.read_text()) if path.exists() else {"model": MODEL, "route": "/api/chat, one user message, think false", "options": OPTIONS, "prompts": {"A": PROMPT_A, "B": PROMPT_B}, "cases": cases, "answers": []}
    done = {(a["id"], a["prompt"], a["temperature"], a["seed"]) for a in store["answers"]}
    for name, prompt, temperature, seed in RUNS:
        for cid, _, _, _, messages in cases:
            if (cid, name, temperature, seed) in done:
                continue
            chat = "\n".join(("Customer: " if i % 2 == 0 else "Assistant: ") + text for i, text in enumerate(messages))
            made = post("chat", {"model": MODEL, "messages": [{"role": "user", "content": prompt.replace("{chat}", chat)}], "think": False, "stream": False, "options": {"temperature": temperature, "seed": seed, **OPTIONS}})
            store["answers"].append({"id": cid, "prompt": name, "temperature": temperature, "seed": seed, "text": made["message"]["content"], "done_reason": made.get("done_reason"), "prompt_tokens": made.get("prompt_eval_count"), "answer_tokens": made.get("eval_count")})
            path.write_text(json.dumps(store, indent=1))


def rewrites(suffix, cases):
    store = json.loads(answers_file(suffix).read_text())
    assert [list(c[4]) for c in cases] == [c[4] for c in store["cases"]], "the saved answers belong to other chats"
    return {(a["id"], f"{a['prompt']} {a['temperature']} {a['seed']}"): a for a in store["answers"]}


def search(suffix, cases):
    """Vector search on the site's pieces, and the same joined with BM25, as the site does it."""
    pieces = SITE["sets"]["section"]["chunks"]
    title = {p["id"]: p["title"] for p in SITE["pages"]}
    stop = set("a an and are at be by can do does for from get has have how i in is it its me my not of on or that the to up was what when where which will with you your we our".split())

    def tokens(text):
        return [re.sub(r"(ing|ed|es|s)$", "", t) if len(t) > 4 else t for t in re.findall(r"[a-z]+-[a-z]?\d+|[a-z]+|\d+", text.lower()) if t not in stop]

    docs = [tokens(f"{title[c['page']]} {c.get('head', '')} {c['text']}") for c in pieces]
    average = sum(map(len, docs)) / len(docs)
    seen_in = {}
    for doc in docs:
        for t in set(doc):
            seen_in[t] = seen_in.get(t, 0) + 1

    def bm25(question):
        asked = list(dict.fromkeys(tokens(question)))
        return [sum(math.log(1 + (len(docs) - seen_in.get(t, 0) + 0.5) / (seen_in.get(t, 0) + 0.5)) * d.count(t) * 2.2 / (d.count(t) + 1.2 * (0.25 + 0.75 * len(d) / average)) for t in asked if t in d) for d in docs]

    def pages(scores):
        best = {}
        for score, i in sorted(((s, i) for i, s in enumerate(scores) if s > 0), key=lambda x: (-x[0], x[1])):
            best.setdefault(pieces[i]["page"], score)
        return list(best.items())[:20]

    def joined(lists):
        points = {}
        for ranked in lists:
            for at, (page, _) in enumerate(ranked, 1):
                points[page] = points.get(page, 0) + 1 / (60 + at)
        return sorted(points.items(), key=lambda x: -x[1])

    def cos(a, b):
        return sum(x * y for x, y in zip(a, b)) / math.sqrt(sum(x * x for x in a) * sum(y * y for y in b))

    def place(ranked, page):
        return next((i for i, (p, _) in enumerate(ranked, 1) if p == page), 0)

    answers = rewrites(suffix, cases)
    texts = []
    for cid, group, needs, page, messages in cases:
        one = answers[(cid, "A 0 1")]["text"].strip()
        ways = {"last": messages[-1], "whole": "\n".join(messages), "customer": "\n".join(messages[0::2]), "two": "\n".join(messages[0::2][-2:])}
        ways.update({f"rewrite {name} {t} {seed}": answers[(cid, f"{name} {t} {seed}")]["text"].strip() for name, _, t, seed in RUNS if (t, seed) != (0, 2)})
        ways.update({"gate": one if rule(messages[-1]) else messages[-1], "labelled gate": one if needs else messages[-1]})
        texts.append(ways)
    piece_numbers = post("embed", {"model": EMBEDDING, "input": [f"title: {title[c['page']]} | text: {c['head'] + '. ' if c.get('head') else ''}{c['text']}" for c in pieces]})["embeddings"]
    unique = sorted({x for ways in texts for x in ways.values()})
    numbers = dict(zip(unique, post("embed", {"model": EMBEDDING, "input": [f"task: search result | query: {q}" for q in unique]})["embeddings"]))
    rows = []
    for (cid, group, _, page, _), ways in zip(cases, texts):
        for way, text in ways.items():
            meaning = pages([cos(numbers[text], p) for p in piece_numbers])
            both = joined([meaning, pages(bm25(text))])
            rows.append({"id": cid, "group": group, "way": way, "text": text, "page": page, "meaning": place(meaning, page), "joined": place(both, page), "meaning_top3": [[p, round(s, 4)] for p, s in meaning[:3]], "joined_top3": [p for p, _ in both[:3]]})
    rows_file(suffix).write_text(json.dumps(rows, indent=1))


def build():
    ways = {"last": "last", "whole": "whole", "rewrite": "rewrite A 0 1", "noCopyRule": "rewrite B 0 1", "gate": "gate"}
    found = {"model": EMBEDDING, "groups": {}, "examples": {}}
    told = {"model": MODEL, "prompt": PROMPT_A, "sets": {}, "examples": {}}
    tokens_in, tokens_out = [], []
    all_rows, all_answers = {}, {}
    for name, (suffix, cases) in SETS.items():
        rows = json.loads(rows_file(suffix).read_text())
        answers = rewrites(suffix, cases)
        all_rows.update({(r["id"], r["way"]): r for r in rows})
        all_answers.update(answers)
        counted = [c for c in cases if c[0] not in UNCLEAR]
        ids = {c[0] for c in counted}
        runs = {}
        for run, labels in LABELS.items():
            text = {c[0]: answers[(c[0], run)]["text"].strip() for c in counted}
            runs[run] = {
                "copied": sum(words(text[c[0]]) == words(c[4][-1]) for c in counted if c[2]),
                "bad": sum(len(ids & set(v.split())) for v in labels.values()),
                "codeLost": sum(not codes(c[4][-1]) <= codes(text[c[0]]) for c in counted),
                "codeNew": sum(not codes(text[c[0]]) <= codes(" ".join(c[4])) for c in counted),
            }
        need = [c for c in counted if c[2]]
        told["sets"][name] = {"rewrites": len(counted), "followUps": len(need), "runs": runs,
                              "rule": {"missed": sum(not rule(c[4][-1]) for c in need), "calls": sum(rule(c[4][-1]) for c in counted)}}
        for c in cases:
            tokens_in.append(answers[(c[0], "A 0 1")]["prompt_tokens"])
            tokens_out.append(answers[(c[0], "A 0 1")]["answer_tokens"])
    for name, group in {"pairs": "P", "topic": "T"}.items():
        mine = [r for r in all_rows.values() if r["group"] == group]
        found["groups"][name] = {"n": len({r["id"] for r in mine}), **{method: {short: {"first": sum(r[method] == 1 for r in mine if r["way"] == way), "three": sum(0 < r[method] <= 3 for r in mine if r["way"] == way)} for short, way in ways.items()} for method in ("meaning", "joined")}}
    chats = {c[0]: c for c in FIRST + SECOND}
    for cid in ("F01", "T01", "P1a", "P1b"):
        _, _, _, page, messages = chats[cid]
        found["examples"][cid] = {"page": page, "messages": messages, **{short: {k: all_rows[(cid, way)][k] for k in ("meaning", "joined", "meaning_top3")} for short, way in ways.items()}}
    for cid, run in (("P1a", "A 0 1"), ("P1b", "A 0 1"), ("P1b", "B 0 1"), ("T01", "A 0 1"), ("K10", "A 0.7 1"), ("K08", "A 0 1"), ("P6a", "A 0 1"), ("P4a", "B 0 1"), ("K01", "A 0 1"), ("C03", "B 0 1")):
        told["examples"][f"{cid} {run}"] = {"messages": chats[cid][4], "message": chats[cid][4][-1], "rewrite": all_answers[(cid, run)]["text"].strip()}
    told["tokens"] = {"in": statistics.median(tokens_in), "out": statistics.median(tokens_out)}
    for file, data in (("chat-search.json", found), ("chat-rewrite.json", told)):
        (ROOT / "src/data" / file).write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
    (SAVED / "chat-labels.json").write_text(json.dumps(LABELS, indent=1))
    print(json.dumps(found["groups"], indent=1))
    print(json.dumps(told["sets"], indent=1), told["tokens"])


if __name__ == "__main__":
    for suffix, cases in SETS.values():
        if "--model" in sys.argv:
            ask_model(suffix, cases)
        if "--search" in sys.argv:
            search(suffix, cases)
    build()
