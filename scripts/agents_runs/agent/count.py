"""Counts the saved runs. No model.   python3 -B count.py            all files
                                      python3 -B count.py again      one file, run by run, with the calls and the answer"""
import os
import json, pathlib, re, sys
from math import comb
sys.dont_write_bytecode = True
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
HERE = pathlib.Path(__file__).resolve().parent
RAW = AGENTS / "agent/raw"


def load(name):
    lines = [json.loads(l) for l in (RAW / f"{name}.jsonl").read_text(encoding="utf-8").splitlines()]
    return lines[0], lines[1:]


def call(c):
    return c["tool"] + json.dumps(c["args"], sort_keys=True, ensure_ascii=False)


def failed(result):
    return not result.strip() or result.startswith(("Error", "No answer after"))


def facts(r):
    """What one run did: repeated equal calls, calls after which nothing new came, steps, tokens."""
    seen, texts, again, old = [], [], 0, 0
    for c in r["log"]:
        k = call(c)
        again += k in seen
        old += c["result"] in texts or not c["result"].strip()
        seen.append(k); texts.append(c["result"])
    return {"steps": len(r["steps"]), "calls": len(r["log"]), "again": again, "old": old, "end": r["end"], "in": sum(s["in"] for s in r["steps"]), "out": sum(s["out"] for s in r["steps"]), "seconds": sum(s["seconds"] for s in r["steps"])}


def sign(better, worse):
    n = better + worse
    return 1.0 if n == 0 else min(1.0, 2 * sum(comb(n, i) for i in range(min(better, worse) + 1)) / 2 ** n)


def show(name):
    head, runs = load(name)
    for r in runs:
        f = facts(r)
        print(f"\n### {r['key']} | {r['message']}\n    {f['end']}, {f['steps']} steps, {f['again']} equal calls again, grade {r['grade']} {r['why'] or ''}")
        for c in r["log"]:
            print("    -", call(c), "->", (c["result"] or "(nothing)")[:110].replace("\n", " "))
        m = r["messages"][-1]
        print("    ANSWER:", m["content"].strip() if m["role"] == "assistant" else "(none: the limit)")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        for n in sys.argv[1:]:
            show(n)
        sys.exit()
    print(f"{'file':24}{'runs':>5}{'repeat':>8}{'limit':>7}{'limit, no repeat':>18}{'cut':>5}{'steps':>7}{'tokens in':>11}{'sec':>7}{'s/run':>7}")
    total = 0
    for p in sorted(RAW.glob("*.jsonl")):
        head, runs = load(p.stem)
        if not runs:
            continue
        f = [facts(r) for r in runs]
        lim = [x for x in f if x["end"] == "limit"]
        sec = sum(x["seconds"] for x in f); total += sec
        print(f"{p.stem:24}{len(f):5}{sum(x['again'] > 0 for x in f):8}{len(lim):7}{sum(x['again'] == 0 for x in lim):18}{sum(x['end'] in ('cut', 'empty') for x in f):5}{sum(x['steps'] for x in f) / len(f):7.1f}{sum(x['in'] for x in f) / len(f):11,.0f}{sec:7.0f}{sec / len(f):7.1f}")
    print(f"model time {total / 60:.1f} minutes")
