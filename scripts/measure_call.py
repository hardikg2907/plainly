# One question with a small and a large limit, one with thinking on, a chat of ten turns,
# and twelve questions with the small limit, to see where a cut answer ends.
# All in the form of the Anthropic Messages API, which Ollama serves at /v1/messages. Writes src/data/call.json.
# Run: python3 scripts/measure_call.py
# The answers of the model stay as they are in the file. With --ask, it asks qwen3.5:2b in Ollama again.
import json, pathlib, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src/data/call.json"
MODEL = "qwen3.5:2b"
SHOP = "You are the support assistant of Deskly, a small shop."
QUESTION = "My desk has not arrived. What should I do?"
# The limit of each call with the one question.
LIMITS = {"cut": 40, "full": 500, "thinking": 4000}
CHAT_LIMIT = 200
TURNS = [
    "Hi, I ordered a brass desk lamp last week.",
    "It is not here yet, and it was due on Monday.",
    "What happens if the courier can't find it?",
    "Good news, it just arrived. How long is the cable?",
    "Is there a guarantee on it?",
    "Can I buy a spare part for it later?",
    "I think I want to send it back after all.",
    "How do I get my money?",
    "How long does the bank need?",
    "Thanks. Do you also deliver chairs to Nepal?",
]
CUT_CASES = [
    (["Cancel an order"], "Can I cancel the desk that I ordered yesterday?"),
    (["Refund policy"], "Can I get my money back for a chair?"),
    (["Refund policy"], "I want to return the lamp I got last week. How does the money come back?"),
    (["Two-year guarantee"], "My lamp stopped working after a year. Is it covered?"),
    (["Spare parts"], "A wheel of my chair broke. Can I get a new one?"),
    (["Lost deliveries"], QUESTION),
    (["Countries we deliver to"], "Do you deliver a chair to Nepal?"),
    (["Shipping costs"], "Is shipping free for my order of 60 euros, and can I have it tomorrow?"),
    (["Instalment plans"], "Can I pay for a 300 euro desk in parts?"),
    (["RX-7 orders"], "Can I change my business order RX-7?"),
    (["SKU-4417 desk lamp, black"], "Is the black desk lamp in stock, and how long is its guarantee?"),
    (["Parcel size limits", "Refund policy"], "How do I send back a desk of 40 kg?"),
]
CHAT_PAGES = ["Lost deliveries", "SKU-4471 desk lamp, brass", "Two-year guarantee", "Spare parts", "Refund policy", "Countries we deliver to"]

PAGES = {p["title"]: p["body"] for p in json.loads((ROOT / "src/data/search.json").read_text())["pages"]}


def page(title):
    return f"# {title}\n{PAGES[title]}"


def from_pages(titles):
    return f"{SHOP} Answer the customer from the help page below.\n\n" + "\n\n".join(page(t) for t in titles)


SYSTEM = from_pages(["Lost deliveries"])
SHORT = f"{SHOP} Answer in one or two short sentences."
CHATS = {"short": SHORT, "pages": SHORT + "\n\n" + "\n\n".join(page(t) for t in CHAT_PAGES)}


def call(system, messages, limit, think=False):
    body = {"model": MODEL, "max_tokens": limit, "system": system, "messages": messages, "temperature": 0, "stream": False}
    if not think:
        body["thinking"] = {"type": "disabled"}
    request = urllib.request.Request("http://127.0.0.1:11434/v1/messages", json.dumps(body).encode(), {"content-type": "application/json"})
    with urllib.request.urlopen(request, timeout=600) as answer:
        reply = json.load(answer)
    return {name: reply[name] for name in ("content", "stop_reason", "usage")}


def text_of(reply):
    return "".join(part["text"] for part in reply["content"] if part["type"] == "text")


def ask():
    ask_one = [{"role": "user", "content": QUESTION}]
    replies = {name: call(SYSTEM, ask_one, limit, name == "thinking") for name, limit in LIMITS.items()}
    chats = {}
    for name, system in CHATS.items():
        history, chats[name] = [], []
        for turn in TURNS:
            history.append({"role": "user", "content": turn})
            sent = call(system, list(history), CHAT_LIMIT)
            alone = call(system, [{"role": "user", "content": turn}], CHAT_LIMIT)
            history.append({"role": "assistant", "content": text_of(sent)})
            chats[name].append({"history": sent, "alone": alone})
    cuts = [call(from_pages(titles), [{"role": "user", "content": question}], LIMITS["cut"]) for titles, question in CUT_CASES]
    return replies, chats, cuts


if "--ask" in sys.argv:
    replies, chats, cuts = ask()
else:
    kept = json.loads(OUT.read_text())
    replies, chats = kept["replies"], {name: chat["calls"] for name, chat in kept["chats"].items()}
    cuts = [case["reply"] for case in kept["cuts"]]

data = {
    "model": MODEL,
    "system": SYSTEM,
    "question": QUESTION,
    "limits": LIMITS,
    "replies": replies,
    "turns": TURNS,
    "chats": {name: {"system": CHATS[name], "calls": chats[name]} for name in CHATS},
    "cuts": [{"pages": titles, "question": question, "reply": reply} for (titles, question), reply in zip(CUT_CASES, cuts)],
}
OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
