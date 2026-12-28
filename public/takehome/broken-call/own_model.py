"""Runs your app.py with a model in Ollama, in place of the pretend one. No packages needed.

    ollama pull qwen3.5:2b
    python3 own_model.py          the messages of check.py
    python3 own_model.py 4        the message of situation 4
    python3 own_model.py "..."    a message of your own

The shop and the payment service stay pretend, so no money moves.
"""
import json
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

import app
import pretend

MODEL = "qwen3.5:2b"
URL = "http://localhost:11434/v1/messages"


class Clock:
    now = staticmethod(time.monotonic)
    sleep = staticmethod(time.sleep)


class Ollama:
    """The same post() as the pretend model, over HTTP."""

    def __init__(self, show=True):
        self.show = show

    def post(self, headers, body, timeout=None):
        body = {**body, "model": MODEL, "stream": False}
        headers = {**headers, "content-type": "application/json", "anthropic-version": "2023-06-01"}
        request = Request(URL, json.dumps(body).encode(), headers)
        try:
            with urlopen(request, timeout=timeout) as answer:
                status, found, raw = answer.status, answer.headers, answer.read()
        except HTTPError as problem:
            status, found, raw = problem.code, problem.headers, problem.read()
        except URLError as problem:
            if isinstance(problem.reason, TimeoutError):
                raise TimeoutError("the model did not answer in time") from problem
            raise SystemExit("Ollama does not answer. Is it running?")
        try:
            data = json.loads(raw)
        except ValueError:
            data = {"error": {"type": "api_error", "message": raw.decode(errors="replace")}}
        if not self.show:
            pass
        elif status == 200:
            text = "".join(part.get("text", "") for part in data["content"])
            print(f"  the model ({data['stop_reason']}): {text}")
        else:
            print(f"  the model server: {status} {data.get('error')}")
        return pretend.Response(status, data, {name.lower(): value for name, value in found.items()})


def load_the_model():
    """The first call loads the model, which can take longer than the timeout of your app."""
    body = {"max_tokens": 1, "messages": [{"role": "user", "content": "Hi"}]}
    reply = Ollama(show=False).post({}, body, timeout=300)
    if reply.status != 200:
        raise SystemExit(f"Ollama answers {reply.status}: {reply.body.get('error')}. Run: ollama pull {MODEL}")


def one(number, message):
    label = f"Situation {number}. " if number else ""
    print(f"{label}The customer writes: “{message}”")
    services = pretend.Services(pretend.SITUATIONS[0])
    services.model, services.clock = Ollama(), Clock()
    try:
        answer = app.handle(message, pretend.CUSTOMER, services)
    except Exception as problem:
        print(f"  your program crashed: {type(problem).__name__}: {problem}\n")
        return
    for order, amount in services.payments.paid:
        print(f"  paid: {amount} euros for order {order}")
    print(f"  result: {answer['result']}. The customer reads “{answer['text']}”\n")


def main(args):
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    messages = [(number, s["message"]) for number, s in enumerate(pretend.SITUATIONS, 1)]
    if args:
        number = int(args[0]) if args[0].isdigit() else 0
        messages = [messages[number - 1]] if 1 <= number <= len(messages) else [(0, args[0])]
    load_the_model()
    for number, message in messages:
        one(number, message)


if __name__ == "__main__":
    main(sys.argv[1:])
