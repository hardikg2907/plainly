"""Which simple check in code stops which saved run, and does it also stop good runs? No model.
    python3 -B checks.py            the table
    python3 -B checks.py why        each good run that a check stops, with its calls"""
import json, os, pathlib, sys
sys.dont_write_bytecode = True
HERE = pathlib.Path(__file__).resolve().parent
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parent.parent / "agents_shop"))
from count import RAW, call, failed, load
import run as R, tasks as T, world as W

BAD = [n + s for s in ("", "-think") for n in ("again", "timeout", "error", "empty", "unknown", "stop", "facts")] + ["again-defaults", "again-warm", "again-penalty"]
OTHER = AGENTS
TASKS = {t["id"]: t for s in T.SETS.values() for t in s}


def steps_of(r):
    """The number of the model call that asked for each tool call."""
    out, n = [], 0
    for m in r["messages"]:
        if m["role"] == "assistant":
            n += 1
            out += [n] * len(m.get("tool_calls") or [])
    return out


# Each check gets the calls so far, the new one last, and says if the run stops there.
# "before": it can stop before the call runs. "after": it needs the result of the call.
def last(log):
    return len(log) > 1 and call(log[-1]) == call(log[-2])


def three(log):
    return len(log) > 2 and call(log[-1]) == call(log[-2]) == call(log[-3])


def seen(log):
    return call(log[-1]) in [call(c) for c in log[:-1]]


def twice(log):
    return [call(c) for c in log[:-1]].count(call(log[-1])) >= 2


def change(log):
    """An equal call since the last change, or possible change (an action without an answer), in the shop. The change itself stays in the list, so an equal action is caught."""
    past = []
    for c in log[:-1]:
        past = ([] if c["done"] or (c["tool"] in ("cancel_order", "change_address", "refund") and failed(c["result"])) else past) + [call(c)]
    return call(log[-1]) in past


def same(log):
    return (call(log[-1]), log[-1]["result"]) in [(call(c), c["result"]) for c in log[:-1]]


def nothing(log):
    old = lambda i: not log[i]["result"].strip() or log[i]["result"] in [c["result"] for c in log[:i]]
    return len(log) > 1 and old(len(log) - 1) and old(len(log) - 2)


def fails(n):
    return lambda log: failed(log[-1]["result"]) and sum(c["tool"] == log[-1]["tool"] and failed(c["result"]) for c in log) >= n


CHECKS = {"last": last, "three in a row": three, "seen": seen, "seen since a change": change, "seen + same result": same, "seen twice": twice, "nothing new 2x": nothing, "failures 2": fails(2), "failures 3": fails(3)}


def stop(check, r):
    """The step where the check stops the run, or None."""
    step = steps_of(r)
    for i in range(len(r["log"])):
        if check(r["log"][: i + 1]):
            return step[i]
    return None


def good_runs():
    """Right runs where nothing was broken: tools (40 requests), agentic (30 questions with two pages) and the task of Eva and Ana."""
    for f in sorted(OTHER.glob("tools/raw/list*.jsonl")) + sorted(OTHER.glob("agentic/raw/*.jsonl")) + sorted(RAW.glob("depends*.jsonl")):
        lines = [json.loads(l) for l in f.read_text(encoding="utf-8").splitlines()]
        for r in lines[1:]:
            t = TASKS.get(r["key"].split("/")[0])
            if "log" not in r or not r["log"] or (f.parent.parent.name == "agentic" and not any(c["tool"] == "search_help" for c in r["log"])):
                continue
            a = R.answer(r)
            if t:
                w = W.World(t["customer"])
                for c in r["log"]:
                    w.run(c["tool"], c["args"])
                g = T.grade(t, w, a)[0]
            else:
                g = "right"
            yield f"{f.parent.parent.name}/{f.stem}", r, g


if __name__ == "__main__":
    print("Runs with a broken tool. limit: runs at the limit that the check stops earlier. at: the middle step where it stops them. all: all runs that it stops\n")
    names = list(CHECKS)
    print(f"{'':18}{'runs':>5}{'limit':>6}" + "".join(f"{n:>21}" for n in names))
    for n in BAD:
        if not (RAW / f"{n}.jsonl").exists() or not load(n)[1]:
            continue
        runs = load(n)[1]
        lim = [r for r in runs if r["end"] == "limit"]
        cells = []
        for c in names:
            at = sorted(s for s in (stop(CHECKS[c], r) for r in lim) if s)
            cells.append(f"{len(at)}/{len(lim)} at {at[len(at) // 2] if at else '-'}, all {sum(stop(CHECKS[c], r) is not None for r in runs)}")
        print(f"{n:18}{len(runs):5}{len(lim):6}" + "".join(f"{c:>21}" for c in cells))
    print("\nRuns where nothing is broken. stopped: a check would end the run before its end\n")
    groups = {}
    for f, r, g in good_runs():
        groups.setdefault(f, []).append((r, g))
    print(f"{'':26}{'right':>6}" + "".join(f"{n:>21}" for n in names))
    for f, rows in groups.items():
        right = [r for r, g in rows if g == "right"]
        other = [r for r, g in rows if g != "right"]
        print(f"{f:26}{len(right):6}" + "".join(f"{sum(stop(CHECKS[c], r) is not None for r in right):>21}" for c in names))
        print(f"{'  not right':26}{len(other):6}" + "".join(f"{sum(stop(CHECKS[c], r) is not None for r in other):>21}" for c in names))
        if "why" in sys.argv:
            for r in right:
                hit = [c for c in names if stop(CHECKS[c], r)]
                if hit:
                    print("   ", r["key"], hit)
                    for c in r["log"]:
                        print("       ", call(c), "->", c["result"][:70].replace("\n", " "), "| changed" if c["done"] else "")
