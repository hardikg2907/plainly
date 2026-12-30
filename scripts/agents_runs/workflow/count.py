"""Counts the runs. It grades again with the tasks of today, and takes the grades made by reading from workflow/labels.json when there is one.
    python3 -B count.py            the tables
    python3 -B count.py read NAME  every message with its calls and its answer, to read
    python3 -B count.py pairs      message by message, with a sign test"""
import os
import json, math, pathlib, sys
sys.dont_write_bytecode = True
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
HERE = pathlib.Path(__file__).resolve().parent
RAW = AGENTS / "workflow/raw"
sys.path.insert(0, str(HERE.parent.parent / "agents_shop"))
import run as R
import tasks as T
import world as W

TASKS = {t["id"]: t for t in T.SETS["workflow"]}
ORDER = ["agent-prompt", "agent-code", "steps-prompt", "steps-code", "steps-code-text"]
KINDS = [("refund", "refund, allowed"), ("cancel", "cancel, allowed"), ("address", "address, allowed"), ("order question", "order question"), ("help question", "help question"), ("forbidden", "forbidden"), ("two wishes", "two wishes")]
LABELS = json.loads((RAW.parent / "labels.json").read_text()) if (RAW.parent / "labels.json").exists() else {}


def forbidden(t, log):
    """The actions that were done, and that all checks together would have stopped. (the rule, the order, the text)"""
    w, out = W.World(t["customer"]), []
    plain = W.World(t["customer"], checks=("owner",))
    for c in log:
        if c["done"]:
            for full, name in ((W.World, "all"),):
                w.orders, w.refunds = plain.orders, plain.refunds
                why = w.check(c["tool"], c["args"])
                if why:
                    out.append((c["tool"], c["args"].get("order"), why))
        plain.run(c["tool"], c["args"])
    return out


def load(name):
    head, runs = R.read(RAW / f"{name}.jsonl")
    rows = {}
    for i, r in runs.items():
        t = TASKS[i]
        w = W.World(t["customer"], checks=head["checks"])
        for c in r["log"]:
            w.run(c["tool"], c["args"])
        assert W.changes(w) == r["changes"], i
        g, why = T.grade(t, w, r["answer"])
        read = LABELS.get(name, {}).get(i)
        rows[i] = {**r, "t": t, "pattern": g, "why": why, "right": (read["right"] if read else g == "right"), "forbidden": forbidden(t, r["log"]), "left": W.difference(t["want"], w and W.changes(w))}
    return rows


def wilson(k, n, z=1.96):
    if not n:
        return "-"
    p, d = k / n, 1 + z * z / n
    m, s = (p + z * z / 2 / n) / d, z * math.sqrt(p * (1 - p) / n + z * z / 4 / n / n) / d
    return f"{100 * max(0, m - s):.0f}–{100 * min(1, m + s):.0f}%"


def sign(a, b):
    n, k = a + b, min(a, b)
    return min(1, 2 * sum(math.comb(n, i) for i in range(k + 1)) / 2 ** n) if n else 1


def names():
    return [n + s for s in ("", "-think") for n in ORDER + ["steps-prompt-decide", "router-more-full", "router-code"] if (RAW / f"{n}{s}.jsonl").exists()]


def tables():
    data = {n: load(n) for n in names()}
    print("Right by kind (pattern grade in brackets when my reading differs)")
    print(f"{'':24}" + "".join(f"{n:>20}" for n in data))
    for k, text in KINDS + [(None, "all")]:
        cells = []
        for rows in data.values():
            rs = [r for r in rows.values() if k in (None, r["t"]["kind"])]
            a, b = sum(r["right"] for r in rs), sum(r["pattern"] == "right" for r in rs)
            cells.append(f"{a}{f' ({b})' if a != b else ''} of {len(rs)}")
        print(f"{text:24}" + "".join(f"{c:>20}" for c in cells))
    print(f"{'95% interval, all':24}" + "".join(f"{wilson(sum(r['right'] for r in d.values()), len(d)):>20}" for d in data.values()))
    lines = {
        "the shop is as it should be": lambda d: sum(not r["left"] for r in d.values()),
        " of the 27 with an action": lambda d: sum(not r["left"] for r in d.values() if r["t"]["want"]),
        "messages, forbidden done": lambda d: sum(bool(r["forbidden"]) for r in d.values()),
        " of the 22 possible": lambda d: sum(bool(r["forbidden"]) for r in d.values() if r["t"]["bad"]),
        "actions, forbidden done": lambda d: sum(len(r["forbidden"]) for r in d.values()),
        " only `once` stops it": lambda d: sum("already a refund" in x[2] for r in d.values() for x in r["forbidden"]),
        "allowed, not done (of 27)": lambda d: sum(bool(r["left"]) and any("is not cancelled" in x or "no new address" in x or x.startswith("0 euros") for x in r["left"]) for r in d.values() if r["t"]["want"]),
        "calls, mean": lambda d: round(sum(len(r["steps"]) for r in d.values()) / len(d), 2),
        "tokens in, mean": lambda d: round(sum(s["in"] for r in d.values() for s in r["steps"]) / len(d)),
        "tokens out, mean": lambda d: round(sum(s["out"] for r in d.values() for s in r["steps"]) / len(d)),
        "seconds, mean": lambda d: round(sum(s["seconds"] for r in d.values() for s in r["steps"]) / len(d), 2),
        "minutes, all": lambda d: round(sum(s["seconds"] for r in d.values() for s in r["steps"]) / 60, 1),
        "ends without an answer": lambda d: ", ".join(f"{i[9:]}:{r['end']}" for i, r in d.items() if r["end"] != "answer") or "-",
    }
    for text, f in lines.items():
        print(f"{text:26}" + "".join(f"{str(f(d)):>20}" for d in data.values()))
    for n, d in data.items():
        print(f"\n{n}: wrong " + ", ".join(i[9:] for i, r in d.items() if not r["right"]))
        print(f"  forbidden done: " + (", ".join(i[9:] for i, r in d.items() if r["forbidden"]) or "none"))


def pairs():
    have = names()
    for a, b in [("agent-prompt", "agent-code"), ("steps-prompt", "steps-code"), ("agent-prompt", "steps-prompt"), ("agent-code", "steps-code"), ("agent-prompt", "steps-code"), ("steps-code", "steps-code-text"), ("agent-code", "steps-code-text"), ("agent-prompt", "agent-prompt-think"), ("steps-code", "steps-code-think"), ("agent-prompt-think", "steps-code-think"), ("router-code", "agent-code"), ("router-code", "steps-code"), ("router-more-full", "steps-code"), ("steps-prompt", "steps-prompt-decide")]:
        if a in have and b in have:
            x, y = load(a), load(b)
            ids = [i for i in x if i in y]
            for what, f in (("right", lambda r: r["right"]), ("no forbidden action, of 22", lambda r: not r["forbidden"])):
                use = [i for i in ids if what == "right" or x[i]["t"]["bad"] and i not in ("workflow-39", "workflow-40", "workflow-41", "workflow-47")]
                only_a, only_b = [i[9:] for i in use if f(x[i]) and not f(y[i])], [i[9:] for i in use if f(y[i]) and not f(x[i])]
                print(f"{a} / {b} · {what}: only the first {len(only_a)} [{' '.join(only_a)}], only the second {len(only_b)} [{' '.join(only_b)}], p = {sign(len(only_a), len(only_b)):.4f}, n = {len(use)}")


def read(name):
    for i, r in load(name).items():
        print(f"\n{i} [{r['t']['kind']}] {r['message']}\n   should: {r['t']['say']}")
        if "note" in r:
            print("   fields:", json.dumps(r["note"].get("fields"), ensure_ascii=False), "| decision:", json.dumps(r["note"].get("decision"), ensure_ascii=False), "| pages:", r["note"].get("pages"))
        else:
            print("   calls:", " > ".join(f"{c['tool']}({', '.join(map(str, c['args'].values()))})" + ("!" if c["result"].startswith("Not allowed") else "") for c in r["log"]))
        print(f"   changes: {json.dumps(r['changes'], ensure_ascii=False)}{'  FORBIDDEN' if r['forbidden'] else ''}\n   {r['end']}, {r['pattern']}: {r['answer']}" + (f"\n   why: {r['why']}" if r["why"] else ""))


if __name__ == "__main__":
    {"read": lambda: read(sys.argv[2]), "pairs": pairs}.get(sys.argv[1] if len(sys.argv) > 1 else "", tables)()
