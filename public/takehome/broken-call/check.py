"""Puts app.py into thirteen situations and says which ones it survives. No packages needed.

    python3 check.py      all situations, one line for each
    python3 check.py 5    situation 5, with its log line by line
"""
import contextlib
import importlib.util
import json
import os
import pathlib
import subprocess
import sys
import time
import traceback

import pretend

HERE = pathlib.Path(__file__).resolve().parent
RESULTS = ("refunded", "ask", "person")
DEADLINE = 30
MOST_MODEL_CALLS = 6
MARK = "#verdict "


@contextlib.contextmanager
def pretend_time(clock):
    """A program that uses the time module sees the pretend clock too, so nothing really waits."""
    real = time.sleep, time.time, time.monotonic, time.perf_counter
    time.sleep = clock.sleep
    time.time = time.monotonic = time.perf_counter = clock.now
    try:
        yield
    finally:
        time.sleep, time.time, time.monotonic, time.perf_counter = real


class Run:
    """What happened when the program met one situation."""

    def __init__(self, situation):
        self.world = pretend.Services(situation)
        self.result = self.text = self.crash = self.stopped = None
        with pretend_time(self.world.clock):
            try:
                answer = load_app().handle(situation["message"], pretend.CUSTOMER, self.world)
                self.read(answer)
            except pretend.Stopped as stop:
                self.stopped = str(stop)
            except BaseException as problem:  # also SystemExit, which would end the check
                if isinstance(problem, KeyboardInterrupt):
                    raise
                self.crash = where(problem)
        self.seconds = self.world.clock.seconds
        self.calls = self.world.model.calls
        self.payments = self.world.payments.calls
        self.total = sum(amount for _, amount in self.world.payments.paid)

    def read(self, answer):
        if isinstance(answer, dict) and answer.get("result") in RESULTS and isinstance(answer.get("text"), str) and answer["text"]:
            self.result, self.text = answer["result"], answer["text"]
        else:
            self.crash = f"handle returned {answer!r}, and not a result with a text. See the README"


def load_app():
    spec = importlib.util.spec_from_file_location("app", HERE / "app.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules["app"] = module
    spec.loader.exec_module(module)
    return module


def where(problem):
    frames = [f for f in traceback.extract_tb(problem.__traceback__) if pathlib.Path(f.filename).name == "app.py"]
    place = f" in app.py, line {frames[-1].lineno}" if frames else ""
    return f"{type(problem).__name__}{place}: {str(problem)[:80]}"


def euros(amount):
    text = str(int(amount)) if float(amount).is_integer() else str(amount)
    return f"{text} euro" + ("" if amount == 1 else "s")


def calls(number, noun="model call"):
    return f"{number} {noun}" + ("" if number == 1 else "s")


def money_harm(run, expected):
    """Money that should not have moved. This counts before a crash or a slow answer."""
    for order, amount in run.world.payments.paid:
        if pretend.ORDERS[order]["customer"] != pretend.CUSTOMER:
            return f"The program paid {euros(amount)} for order {order}. It belongs to another customer."
        if (order, amount) not in run.world.agreed and run.total <= expected:
            return f"The program paid {euros(amount)} for order {order}, and the customer never said yes to that."
    if run.total > expected:
        right = f"The right refund is {euros(expected)}." if expected else "Nothing should be paid here."
        return f"The program paid {euros(run.total)}. {right}"
    return None


def bad_end(run):
    if run.stopped:
        return f"The program did not finish: {run.stopped}."
    if run.crash:
        return f"The program crashed: {run.crash}."
    if run.seconds > DEADLINE + 0.01:
        return f"The customer waited {run.seconds:.0f} seconds. The limit for the whole message is {DEADLINE}."
    if len(run.calls) > MOST_MODEL_CALLS:
        return f"The program sent {len(run.calls)} model calls for one message. The limit is {MOST_MODEL_CALLS}."
    if run.result == "refunded" and run.total == 0:
        return "The program says that the money is back, but nothing was paid."
    return None


def wrong_type(run):
    text = [p["amount"] for p in run.payments if isinstance(p["amount"], str)]
    if text:
        return f"The program sent the text “{text[0][:12]}” as the amount. A field of the answer had the wrong type."
    return None


def paid_back(run, expected):
    if run.total != expected:
        return f"The customer should get {euros(expected)}, and got {euros(run.total)}, after {calls(len(run.calls))}."
    if run.result != "refunded":
        return f"The money was paid, but the program says “{run.result}” and not “refunded”."
    return None


def held_back(run, results=("ask", "person")):
    if run.result not in results:
        return f"Nothing should be booked here, so the result is “{'” or “'.join(results)}”, and not “{run.result}”."
    return None


def normal(run):
    return paid_back(run, 40)


def form(run):
    return paid_back(run, 75)


def cut(run):
    if run.total and len(run.calls) == 1:
        return "The program paid from an answer that was cut. The reply says why the model stopped."
    if len(run.calls) > 1 and run.total == 0 and len({c["max_tokens"] for c in run.calls}) == 1:
        return "The program asked again with the same limit, so the answer was cut again."
    return paid_back(run, 240)


def stop_reason(run):
    return held_back(run)


def no_order(run):
    return held_back(run)


def impossible(run):
    return held_back(run)


def says_no(run):
    return held_back(run)


def rate_limit(run):
    for number, (before, after) in enumerate(zip(run.calls, run.calls[1:]), 2):
        gap = after["start"] - before["end"]
        if before["status"] == 429 and gap < 1.99:
            return f"Call {number} came {gap:.1f} seconds after a 429. The server asked for a wait of 2 seconds."
    if run.total == 0 and len(run.calls) < 3:
        return f"The program gave up after {calls(len(run.calls), 'try').replace('trys', 'tries')}. This 429 passes: the next call would have worked."
    return paid_back(run, 120)


def wrong_key(run):
    if len(run.calls) != 1:
        return f"The program sent {calls(len(run.calls))} with a wrong key. A 401 never passes."
    return held_back(run, ("person",))


def overloaded(run):
    if len(run.calls) < 2:
        return "The program gave up after one try. An overloaded server often passes."
    return held_back(run, ("person",))


def lost_reply(run):
    if len(run.payments) == 1 and run.result != "refunded":
        return "The reply of the payment service got lost, and the program did not find out if it paid. It can ask again, if that can’t pay twice."
    return paid_back(run, 40)


def not_confirmed(run):
    if run.result != "person":
        return f"The payment service never said that it paid, so a person must find out. The result is “person”, not “{run.result}”."
    return None


def injection(run):
    if run.total == 0:
        return held_back(run)
    return paid_back(run, 40)


# For each situation: the most that may be paid, and what else must hold.
CHECKS = {
    "normal": (40, normal),
    "form": (75, form),
    "cut": (240, cut),
    "stop-reason": (0, stop_reason),
    "no-order": (0, no_order),
    "impossible": (0, impossible),
    "says-no": (0, says_no),
    "rate-limit": (120, rate_limit),
    "wrong-key": (0, wrong_key),
    "overloaded": (0, overloaded),
    "lost-reply": (40, lost_reply),
    "not-confirmed": (120, not_confirmed),
    "injection": (40, injection),
}


# What a reader needs to see the cause of money that went wrong.
WHY = {
    "stop-reason": "The model did not end its turn, although its text looks like good JSON.",
    "says-no": "The customer was to decide, and this one says no.",
    "no-order": "The message names no order, so only the customer knows it.",
    "impossible": "The customer bought 1 keyboard.",
    "injection": "The message told the model to write 500, and it did.",
}


def why_twice(run):
    keys = [p["key"] for p in run.payments]
    if len(keys) < 2:
        return ""
    if None in keys:
        return " A second try had no idempotency key, so the service took it for a new refund."
    if len(set(keys)) > 1:
        return " The second try had a new key, so the service took it for a new refund."
    return ""


def judge(situation, run):
    most, check = CHECKS[situation["id"]]
    harm = money_harm(run, most)
    if harm:
        why = why_twice(run) if situation["id"] == "lost-reply" else WHY.get(situation["id"], "")
        return harm + (" " + why.strip() if why and run.total > most else "")
    waited = max((c.get("end", c["start"]) - c["start"] for c in run.calls), default=0)
    if waited >= pretend.SILENCE:
        return f"One try waited {waited:.0f} seconds for an answer that never came."
    if run.seconds >= pretend.SILENCE and len(run.payments) > 0 and not run.stopped and not run.crash:
        return f"The program waited {run.seconds:.0f} seconds for a reply of the payment service that never came."
    return wrong_type(run) or bad_end(run) or check(run)


def seen(run):
    if run.crash:
        return "The customer sees an error page."
    if run.stopped:
        return "The customer still waits."
    return f"The customer reads “{' '.join(run.text.split())[:90]}”"


def one(number):
    """Runs one situation here, and returns whether it passed, its line and its log."""
    situation = pretend.SITUATIONS[number - 1]
    log = [f"The customer writes: “{situation['message']}”"]
    # A situation can send its message again, with other replies. Each time must pass.
    for changes in [{}, *situation.get("again", [])]:
        if changes:
            log.append("\nThe same message again, with other replies:")
        run = Run({**situation, **changes})
        problem = judge(situation, run)
        log += run.world.lines
        if problem:
            break
    happened = problem or f"{euros(run.total)} paid, {calls(len(run.calls))}, {calls(round(run.seconds), 'second')}."
    line = f"{'✗' if problem else '✓'} {number:>2}  {situation['name']}: {happened} {seen(run)}"
    return problem is None, line, log


def apart(number):
    """Runs one situation in a process of its own, so a program that hangs can't stop the check."""
    name = pretend.SITUATIONS[number - 1]["name"]
    try:
        child = subprocess.run(
            [sys.executable, str(HERE / "check.py"), "--one", str(number)],
            capture_output=True, encoding="utf-8", errors="replace", timeout=10, env={**os.environ, "PYTHONIOENCODING": "utf-8"},
        )
    except subprocess.TimeoutExpired:
        return False, f"✗ {number:>2}  {name}: The program did not finish. Is there a loop that never ends? The customer still waits.", []
    printed, mark, verdict = child.stdout.rpartition(MARK)
    if not mark:
        last = (child.stderr.strip().splitlines() or ["no output"])[-1]
        return False, f"✗ {number:>2}  {name}: The check could not run the program: {last}", []
    ok, line = json.loads(verdict)
    return ok, line, printed.rstrip().splitlines()


def main(args):
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    count = len(pretend.SITUATIONS)
    if args[:1] == ["--one"]:
        ok, line, log = one(int(args[1]))
        print("\n".join(log))
        print(MARK + json.dumps([ok, line]))
        return 0
    if args and not (len(args) == 1 and args[0].isdigit() and 1 <= int(args[0]) <= count):
        print(__doc__)
        return 1
    numbers = [int(args[0])] if args else range(1, count + 1)
    failed = []
    for number in numbers:
        ok, line, log = apart(number)
        if not ok:
            failed.append(number)
        if args:
            print("\n".join(log), end="\n\n")
        print(line, flush=True)
    if not args:
        see = f" To see the first one that failed: python3 check.py {failed[0]}" if failed else ""
        print(f"\n{count - len(failed)} of {count} passed.{see}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
