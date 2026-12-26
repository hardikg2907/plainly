import contextlib
import io
import json
import math
import sys
import traceback

FILE = "<your code>"
MAX_PRINT = 4000
MAX_VALUE = 300
GIVEN = None
DATA = {}


class Printed(io.TextIOBase):
    """Keeps the start of the output, so a print in an endless loop can't fill the memory."""

    def __init__(self):
        self.parts, self.size, self.cut = [], 0, False

    def writable(self):
        return True

    def write(self, text):
        room = MAX_PRINT - self.size
        if len(text) > room:
            self.cut = True
        if room > 0:
            self.parts.append(text[:room])
            self.size += min(len(text), room)
        return len(text)

    def text(self):
        return "".join(self.parts) + ("\n(more output was cut)" if self.cut else "")


def same(got, want):
    try:
        if got == want:
            return True
    except Exception:
        return False
    if isinstance(got, float) or isinstance(want, float):
        try:
            return math.isclose(got, want, rel_tol=1e-9, abs_tol=1e-9)
        except (TypeError, ValueError, OverflowError):
            return False
    if type(got) is type(want) and isinstance(got, (list, tuple)):
        return len(got) == len(want) and all(same(g, w) for g, w in zip(got, want))
    if isinstance(got, dict) and isinstance(want, dict):
        return got.keys() == want.keys() and all(same(got[k], want[k]) for k in want)
    return False


def is_number(value):
    # Python counts True as 1.
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def about(got, want, near):
    """Like same, but a number may be off by `near`, also inside a list, a tuple or a dict."""
    if is_number(got) and is_number(want):
        try:
            # The tiny extra part is for a limit such as 0.4 - 0.3, which a computer makes a little more than 0.1.
            return got == want or abs(got - want) <= near + 1e-12
        except OverflowError:
            return False
    if isinstance(got, bool) or isinstance(want, bool):
        return got is want
    for kind in (list, tuple):
        if isinstance(got, kind) and isinstance(want, kind):
            return len(got) == len(want) and all(about(g, w, near) for g, w in zip(got, want))
    if isinstance(got, dict) and isinstance(want, dict):
        return got.keys() == want.keys() and all(about(got[k], want[k], near) for k in want)
    return same(got, want)


def problem(error):
    line = None
    if isinstance(error, SyntaxError) and error.filename == FILE:
        line, text = error.lineno, error.msg
    else:
        for frame in traceback.extract_tb(error.__traceback__):
            if frame.filename == FILE:
                line = frame.lineno
        text = str(error)
    name = type(error).__name__
    return {"line": line, "text": (f"{name}: {text}" if text else name)[:MAX_VALUE]}


def quiet(out):
    stack = contextlib.ExitStack()
    stack.enter_context(contextlib.redirect_stdout(out))
    stack.enter_context(contextlib.redirect_stderr(out))
    return stack


def fresh():
    """The names that are there before the reader's code. Each run gets its own copy, so no test can change the data of the next one."""
    space = {"__name__": "__main__", **{name: json.loads(text) for name, text in DATA.items()}}
    if GIVEN:
        with quiet(Printed()):
            exec(GIVEN, space)
    return space


def prepare(given, data):
    global GIVEN, DATA
    DATA = json.loads(data)
    # Another file name keeps its lines out of the reader's line numbers.
    GIVEN = compile(given, "<given>", "exec") if given else None
    fresh()


def load(code, out, space):
    with quiet(out):
        exec(compile(code, FILE, "exec"), space)
    return space


def check(code, test):
    out = Printed()
    row = {"call": test["call"], "want": test["want"], "got": None, "ok": False, "error": None}
    # Outside of the try, because a failure here is never a mistake in the reader's code.
    space = fresh()
    try:
        # Output from the code itself is already shown once, so only the call is recorded here.
        load(code, Printed(), space)
        with quiet(out):
            got = eval(test["call"], space)
            row["got"] = repr(got)[:MAX_VALUE]
            want, near = eval(test["want"], {}), test.get("near")
            row["ok"] = same(got, want) if near is None else about(got, want, near)
    except BaseException as error:
        row["error"] = problem(error)
    row["printed"] = out.text()
    return row


def run(code, tests):
    sys.stdin = io.StringIO("")
    out = Printed()
    space = fresh()
    try:
        load(code, out, space)
    except BaseException as error:
        return json.dumps({"error": problem(error), "printed": out.text(), "tests": []})
    return json.dumps({"error": None, "printed": out.text(), "tests": [check(code, t) for t in json.loads(tests)]})
