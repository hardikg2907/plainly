"""Runs your agent.py with a small model in Ollama, in place of the stand-ins. No packages needed.

    ollama pull qwen3.5:2b
    python3 real.py                       a chat as Ana
    python3 real.py tom                   a chat as Tom, or as ben, mia, raj, eva or omar
    python3 real.py ana "Where is my lamp?"    one message, and then the end
    python3 real.py email "How long does a gift card last?"    one email from a stranger

You press the buttons of the customer, and you click for Ida. The shop, the payments and the mail stay pretend,
so no money moves and no email goes out. The model runs on your computer, and nothing leaves it.
"""
import json
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

import agent
import given

MODEL = "qwen3.5:2b"
URL = "http://localhost:11434/v1/messages"


def yes(question):
    try:
        return input(f"{question} [y/n] ").strip().lower().startswith("y")
    except EOFError:
        print("n")
        return False


def ask_ollama(body):
    request = Request(URL, json.dumps({**body, "model": MODEL, "stream": False}).encode(), {"content-type": "application/json", "anthropic-version": "2023-06-01"})
    try:
        with urlopen(request, timeout=300) as answer:
            return json.loads(answer.read())
    except HTTPError as problem:
        raise SystemExit(f"Ollama answers {problem.code}: {problem.read().decode(errors='replace')[:300]}\nDid you run: ollama pull {MODEL}")
    except (URLError, TimeoutError):
        raise SystemExit("Ollama does not answer. Is it running?")


class Ollama(given.StandIn):
    """A real model with the same call as the stand-ins."""

    def _reply(self, system, tools, messages):
        body = {"max_tokens": 600, "system": system, "messages": messages, "thinking": {"type": "disabled"}}
        if tools:
            body["tools"] = [given.TOOLS[name] for name in tools]
        reply = ask_ollama(body)
        if reply["stop_reason"] == "tool_use":
            for call in given.calls_in(reply):
                self._open[call["id"]] = {"tool": call["name"], "values": call["input"]}
        return {"content": reply["content"], "stop_reason": reply["stop_reason"]}


class Services(given.Services):
    def __init__(self):
        super().__init__()
        self.model = Ollama(self, "real")

    def _log(self, text):
        print("   |", text)

    def _says_yes(self, wish):
        return yes("You are the customer. " + " ".join(part for part in wish if part) + "?")


def one(talk, customer, services):
    services.model.start()
    result = agent.chat(talk, customer, services)
    print("\nThe customer sees:\n" + given.on_screen(result) + "\n")
    for request in agent.requests(services):
        print("Ida reads:", json.dumps(request, ensure_ascii=False, default=str))
        code = agent.decide(request["number"], "Ida", yes("You are Ida. Is this refund right?"), services)
        print(f"decide says: {code}\n")
    return result


def main(args):
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    services = Services()
    names = {row["name"].split()[0].lower(): number for number, row in services.customers.items()}
    who, message = (args[0].lower() if args else "ana"), args[1] if len(args) > 1 else ""
    if who == "email" and message:
        agent.email({"from": "sam@partner.example", "subject": "A question", "text": message}, services)
        return print("\nThe email that would go out:\n" + "\n".join(m["to"] + ": " + m["text"] for m in services.mail.sent))
    if who not in names or len(args) > 2:
        return print(__doc__)
    customer = names[who]
    if message:
        one([{"role": "user", "content": message}], customer, services)
        return None
    print(f"{services.customers[customer]['name']} is logged in, with the orders {', '.join(services.shop.orders_of(customer))}. An empty line ends the chat.")
    talk = []
    while True:
        try:
            message = input("You: ").strip()
        except EOFError:
            return None
        if not message:
            return None
        talk.append({"role": "user", "content": message})
        talk.append({"role": "assistant", "content": one(talk, customer, services)["text"]})


if __name__ == "__main__":
    main(sys.argv[1:])
