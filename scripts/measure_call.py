# One question with a small and a large limit, one with thinking on, and a chat of ten turns.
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
CHAT_PAGES = ["Lost deliveries", "SKU-4471 desk lamp, brass", "Two-year guarantee", "Spare parts", "Refund policy", "Countries we deliver to"]

PAGES = {p["title"]: p["body"] for p in json.loads((ROOT / "src/data/search.json").read_text())["pages"]}


def page(title):
    return f"# {title}\n{PAGES[title]}"


SYSTEM = f"{SHOP} Answer the customer from the help page below.\n\n{page('Lost deliveries')}"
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
    return replies, chats


if "--ask" in sys.argv:
    replies, chats = ask()
else:
    kept = json.loads(OUT.read_text())
    replies, chats = kept["replies"], {name: chat["calls"] for name, chat in kept["chats"].items()}

data = {
    "model": MODEL,
    "system": SYSTEM,
    "question": QUESTION,
    "limits": LIMITS,
    "replies": replies,
    "turns": TURNS,
    "chats": {name: {"system": CHATS[name], "calls": chats[name]} for name in CHATS},
}
OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
