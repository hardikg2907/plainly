# What the official Python libraries of Anthropic and OpenAI do by themselves when a call fails.
# They call a pretend server on this machine, with a pretend key, and never a provider. Writes src/data/fail-libs.json.
# Run, with the libraries in a virtual environment outside the repo:
#   uv venv --python 3.13 ~/.cache/plainly-measure/fail-venv
#   uv pip install --python ~/.cache/plainly-measure/fail-venv anthropic==2.25.0 openai==3.76.1
#   env -i HOME="$HOME" ~/.cache/plainly-measure/fail-venv/bin/python -I scripts/measure_libs.py
# The waits of a library have a random part, so the file keeps only what is the same on each run.
import json, os, pathlib, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import anthropic, openai

OUT = pathlib.Path(__file__).resolve().parent.parent / "src/data/fail-libs.json"
PORTS = (5421, 5422, 5423)
APP_TRIES = 3
# A slow answer that never stops for long: one byte after each pause, with a timeout that is longer than the pause.
TIMEOUT, BETWEEN, TRICKLES = 0.5, 0.2, 12
# A setting from the outside could send a call somewhere else.
for name in list(os.environ):
    if name.upper().endswith("_PROXY") or name.startswith(("ANTHROPIC_", "OPENAI_")):
        del os.environ[name]

real_sleep = time.sleep
waits, seen, answer = [], [], {}
time.sleep = lambda seconds: waits.append(float(seconds))


class Pretend(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def do_POST(self):
        self.rfile.read(int(self.headers.get("content-length", 0)))
        seen.append(self.path)
        if "trickle" in answer:
            body = b" " * TRICKLES + json.dumps(answer["trickle"]).encode()  # JSON may start with spaces
            self.send_response(200)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(body)))
            self.end_headers()
            for at in range(TRICKLES):
                real_sleep(BETWEEN)
                self.wfile.write(body[at:at + 1])
            self.wfile.write(body[TRICKLES:])
            return
        if "late" in answer:
            real_sleep(answer["late"])
        try:
            if "stream" in answer:
                self.send_response(200)
                self.send_header("content-type", "text/event-stream")
                self.send_header("connection", "close")
                self.end_headers()
                for event, data in answer["stream"]:
                    self.wfile.write(f"event: {event}\ndata: {json.dumps(data)}\n\n".encode())
                self.close_connection = True
                return
            body = json.dumps(answer.get("body", {"error": {"type": "api_error", "message": "x"}})).encode()
            self.send_response(answer["status"])
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(body)))
            for name, value in answer.get("headers", {}).items():
                self.send_header(name, value)
            self.end_headers()
            self.wfile.write(body)
        except OSError:
            pass  # the client gave up first


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, request, client_address):
        pass  # a client that gave up closes the line, and that is the case we test


def serve():
    for port in PORTS:
        try:
            server = Server(("127.0.0.1", port), Pretend)
        except OSError:
            continue
        threading.Thread(target=server.serve_forever, daemon=True).start()
        return server, f"http://127.0.0.1:{port}"
    sys.exit(f"The ports {PORTS} are all taken.")


server, URL = serve()
ASK = [{"role": "user", "content": "hi"}]


def a_client(**settings):
    return anthropic.Anthropic(api_key="pretend", base_url=URL, **settings)


def o_client(**settings):
    return openai.OpenAI(api_key="pretend", base_url=URL + "/v1", **settings)


CALLS = {
    "anthropic": lambda **settings: a_client(**settings).messages.create(model="m", max_tokens=16, messages=ASK),
    "openai": lambda **settings: o_client(**settings).responses.create(model="m", input="hi"),
}
# The body of a used-up balance, in the form of each provider.
MONEY = {
    "anthropic": {"type": "error", "error": {"type": "rate_limit_error", "message": "x", "details": {"error_code": "enforced_spend_limit_reached"}}},
    "openai": {"error": {"type": "insufficient_quota", "code": "credit_balance_exhausted", "message": "x"}},
}


def cases(library):
    """Each case: what the server answers, and the settings of the client. Only the late answer needs one."""
    money = {"status": 429, "body": MONEY[library]}
    yield "too_fast", {"status": 429}, {}
    yield "too_fast_with_wait", {"status": 429, "headers": {"retry-after": "2"}}, {}
    yield "money", money, {}
    yield "money_told_to_stop", {**money, "headers": {"x-should-retry": "false"}}, {}
    for status in (400, 401, 500, 503, 529):
        yield f"status_{status}", {"status": status}, {}
    yield "late", {"late": 0.8, "status": 500}, {"timeout": 0.3}


def requests_for(run):
    """How many requests arrive at the server for one run of the app."""
    seen.clear()
    waits.clear()
    try:
        run()
    except anthropic.APIError:
        pass
    except openai.APIError:
        pass
    return len(seen)


def app_loop(call):
    """A loop of the app around the library, as many apps have one."""
    for attempt in range(APP_TRIES):
        try:
            return call()
        except (anthropic.APIError, openai.APIError):
            if attempt == APP_TRIES - 1:
                raise


result = {"python": sys.version.split()[0], "app_tries": APP_TRIES, "libraries": {}}
for library, call in CALLS.items():
    client = a_client() if library == "anthropic" else o_client()
    row = {
        "version": {"anthropic": anthropic, "openai": openai}[library].__version__,
        "default_retries": client.max_retries,
        "default_seconds_for_a_try": client.timeout.read,
        "requests": {},
    }
    for name, reply, settings in cases(library):
        answer.clear()
        answer.update(reply)
        row["requests"][name] = requests_for(lambda: call(**settings))
        if name == "too_fast_with_wait":
            row["waits_when_told_2"] = waits[:]
        if name == "too_fast":
            row["own_waits_grow"] = len(waits) == 2 and waits[1] > waits[0]
    answer.clear()
    answer.update({"status": 503})
    row["requests"]["with_a_loop_of_the_app"] = requests_for(lambda: app_loop(call))
    row["requests"]["with_a_loop_and_no_retries"] = requests_for(lambda: app_loop(lambda: call(max_retries=0)))
    result["libraries"][library] = row


def event(kind, **more):
    return kind, {"type": kind, **more}


MESSAGE = {"id": "msg_1", "type": "message", "role": "assistant", "model": "m", "content": [], "stop_reason": None, "stop_sequence": None, "usage": {"input_tokens": 1, "output_tokens": 1}}
RESPONSE = {"id": "r1", "object": "response", "created_at": 0, "model": "m", "output": [], "status": "in_progress", "parallel_tool_calls": True, "tool_choice": "auto", "tools": []}
HALF = {
    "anthropic": [
        event("message_start", message=MESSAGE),
        event("content_block_start", index=0, content_block={"type": "text", "text": ""}),
        event("content_block_delta", index=0, delta={"type": "text_delta", "text": "Your refund is on the "}),
    ],
    "openai": [
        event("response.created", sequence_number=0, response=RESPONSE),
        event("response.output_text.delta", sequence_number=1, item_id="m1", output_index=0, content_index=0, delta="Your refund is on the ", logprobs=[]),
    ],
}
ERROR = {
    "anthropic": event("error", error={"type": "overloaded_error", "message": "Overloaded"}),
    "openai": event("error", sequence_number=2, code="server_error", message="Overloaded", param=None),
}


def read_stream(library):
    """Reads a stream as the pages of the library show it. Says if it raised, and which events arrived."""
    text, events, raised = [], [], None
    seen.clear()
    try:
        if library == "anthropic":
            with a_client().messages.stream(model="m", max_tokens=16, messages=ASK) as stream:
                for piece in stream.text_stream:
                    text.append(piece)
        else:
            for item in o_client().responses.create(model="m", input="hi", stream=True):
                events.append(item.type)
                text.append(getattr(item, "delta", ""))
    except (anthropic.APIError, openai.APIError) as error:
        raised = type(error).__name__
    out = {"requests": len(seen), "raised": raised, "text_kept": "".join(text)}
    return {**out, "events": events} if events else out


for library, row in result["libraries"].items():
    row["streams"] = {}
    for name, stream in (("error_in_the_middle", HALF[library] + [ERROR[library]]), ("ends_too_early", HALF[library])):
        answer.clear()
        answer.update({"stream": stream})
        row["streams"][name] = read_stream(library)

WHOLE = {"anthropic": {**MESSAGE, "stop_reason": "end_turn"}, "openai": {**RESPONSE, "status": "completed"}}
for library, row in result["libraries"].items():
    answer.clear()
    answer.update({"trickle": WHOLE[library]})
    seen.clear()
    started = time.monotonic()
    CALLS[library](timeout=TIMEOUT, max_retries=0)  # raises when the timeout ends the call
    row["slow_bytes"] = {"timeout": TIMEOUT, "seconds_between_bytes": BETWEEN, "answered": True, "lasted_over_4_timeouts": time.monotonic() - started > 4 * TIMEOUT}

server.shutdown()
OUT.write_text(json.dumps(result, indent=1) + "\n")
print(json.dumps(result, indent=1))
