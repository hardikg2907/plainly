"""Runs tasks with the model, and saves after each model call. Start it again to go on. Ollama must be running.

    python3 run.py workflow                      all 60 messages, thinking off, all checks on
    python3 run.py workflow --think --checks none
    python3 run.py agent --broken timeout        which text the broken tools give
    python3 run.py two --only two-01,two-02
    python3 run.py workflow --show               no model: the table of a run that is done

One run has one file: raw/<name>.jsonl. Its first line has the whole prompt, the tools, the settings and a hash of the world.
A run with other settings or with another world does not go into the same file.
"""
import argparse
import hashlib
import json
import pathlib
import subprocess
import sys
import time
import urllib.request

import tasks
from world import CHECKS, HERE, INBOX, SEARCHING, SHOP, World, definitions, for_ollama, system

MODEL = "qwen3.5:2b"
RAW = HERE / "raw"
CHUNK = 90  # seconds of one turn. A new process then goes on, so a run can be stopped and started again.
AGAIN = 75  # the exit code for “not finished, start me again”


# `try` has a few tasks of each set, to see that the tools work.
TRY = ("tools-01", "tools-09", "tools-29", "agent-01", "one-02", "two-01", "workflow-01", "workflow-31", "workflow-53", "agenttest-05")
SETS = {**tasks.SETS, "try": [t for s in tasks.SETS.values() for t in s if t["id"] in TRY]}


class TimeIsUp(Exception):
    pass


def options(think=False, temperature=0, seed=1, tokens=0):
    o = {"seed": seed, "num_ctx": 8192, "num_predict": tokens or (1500 if think else 400), "presence_penalty": 0, "repeat_penalty": 1, "temperature": temperature}
    return {**o, "top_p": 0.95, "top_k": 20} if temperature else o


def chat(messages, tools=None, opts=None, think=False, model=MODEL, fmt=None):
    """One model call. Returns the message, and its tokens and seconds."""
    body = {"model": model, "stream": False, "think": think, "options": opts or options(think), "messages": messages}
    if tools:
        body["tools"] = tools
    if fmt:
        body["format"] = fmt
    ask = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"content-type": "application/json"})
    with urllib.request.urlopen(ask, timeout=280) as r:
        x = json.load(r)
    return x["message"], {"in": x.get("prompt_eval_count", 0), "out": x.get("eval_count", 0), "done": x.get("done_reason"), "seconds": round((x["total_duration"] - x.get("load_duration", 0)) / 1e9, 2)}


def agent(messages, tools, world, opts=None, think=False, limit=10, saved=None, save=None, until=None):
    """The loop: ask the model, run its calls, give the results back, and stop at an answer or after `limit` model calls.
    saved, save: go on in the middle of a task. The shop is built again from the calls that were saved."""
    messages, steps = list(messages), []
    if saved:
        messages, steps = saved["messages"], saved["steps"]
        for c in saved["calls"]:
            world.run(c["tool"], c["args"])
    while len(steps) < limit:
        if until and time.time() > until:
            raise TimeIsUp
        m, used = chat(messages, tools, opts, think)
        messages.append(m)
        steps.append(used)
        if not m.get("tool_calls"):
            return {"messages": messages, "steps": steps, "end": "cut" if used["done"] == "length" else "answer" if m["content"].strip() else "empty"}
        for c in m["tool_calls"]:
            f = c["function"]
            messages.append({"role": "tool", "tool_name": f["name"], "content": world.run(f["name"], f["arguments"])})
        if save:
            save({"messages": messages, "steps": steps, "calls": [{"tool": c["tool"], "args": c["args"]} for c in world.log]})
    return {"messages": messages, "steps": steps, "end": "limit"}


def answer(run):
    m = run["messages"][-1]
    return m["content"].strip() if m["role"] == "assistant" else ""


def world_hash():
    """The files that a run depends on. tasks.py is not here: each record keeps its own message."""
    files = [HERE / n for n in ("world.py", "orders.json", "customers.json", "inbox.json")] + sorted((HERE / "pages").glob("*.md"))
    return hashlib.sha256(b"\0".join(f.read_bytes() for f in files)).hexdigest()[:12]


def arguments():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("set", choices=list(SETS))
    p.add_argument("--tools", choices=("shop", "search", "inbox"), help="the tools of the model. search: only the two search tools, as in `one` and `two`")
    p.add_argument("--think", action="store_true")
    p.add_argument("--checks", default=",".join(CHECKS), help="none, or some of owner,rules,once")
    p.add_argument("--no-rules", action="store_true", help="leave the rules out of the prompt")
    p.add_argument("--broken", default="empty", help="for the tasks with a broken tool: empty, error, timeout, again, unknown")
    p.add_argument("--lost", action="store_true", help="a broken tool still does its work")
    p.add_argument("--found", type=int, default=5, help="titles in one search result")
    p.add_argument("--limit", type=int, default=10, help="model calls for one task")
    p.add_argument("--temperature", type=float, default=0)
    p.add_argument("--tokens", type=int, default=0, help="the most tokens of one reply: 400, and 1500 with --think")
    p.add_argument("--tries", type=int, default=1)
    p.add_argument("--only", default="", help="ids with a comma between them")
    p.add_argument("--name", default="", help="the name of the file in raw/")
    p.add_argument("--show", action="store_true")
    p.add_argument("--inside", action="store_true", help=argparse.SUPPRESS)
    return p.parse_args()


def tools_of(a):
    return a.tools or ("search" if a.set in ("one", "two") else "shop")


def head_of(a):
    return {"set": a.set, "model": MODEL, "think": a.think, "options": options(a.think, a.temperature, tokens=a.tokens), "limit": a.limit, "checks": [] if a.checks == "none" else a.checks.split(","), "broken": a.broken if a.set in ("agent", "try") else "", "lost": a.lost, "found": a.found, "system": system(not a.no_rules), "tools": definitions({"shop": SHOP, "search": SEARCHING, "inbox": INBOX}[tools_of(a)]), "world": world_hash()}


def name_of(a):
    parts = [a.set, a.tools or "", "think" if a.think else "", "checks-" + a.checks.replace(",", "-") if a.checks != ",".join(CHECKS) else "", "norules" if a.no_rules else "", a.broken if a.set in ("agent", "try") else "", "lost" if a.lost else "", f"found{a.found}" if a.found != 5 else "", f"limit{a.limit}" if a.limit != 10 else "", f"t{a.temperature:g}" if a.temperature else "", f"tokens{a.tokens}" if a.tokens else ""]
    return a.name or "-".join(p for p in parts if p)


def read(path):
    lines = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()] if path.exists() else []
    return (lines[0], {r["key"]: r for r in lines[1:]}) if lines else (None, {})


def world_for(t, head):
    broken = {n: head["broken"] for n in t["broken"]} if head["broken"] else {}
    return World(t["customer"], checks=head["checks"], broken=broken, lost=t["broken"] if head["lost"] else (), found=head["found"])


def jobs(a):
    only = set(filter(None, a.only.split(",")))
    unknown = only - {t["id"] for t in SETS[a.set]}
    if unknown:
        sys.exit(f"no task {', '.join(sorted(unknown))}")
    return [(f"{t['id']}/{n}", t, n) for n in range(a.tries) for t in SETS[a.set] if not only or t["id"] in only]


def inside(a, path, head):
    """One turn."""
    until, part = time.time() + CHUNK, path.with_suffix(".part.json")
    RAW.mkdir(exist_ok=True)
    if not path.exists():
        path.write_text(json.dumps(head, ensure_ascii=False) + "\n", encoding="utf-8")
    done = read(path)[1]
    for key, t, n in jobs(a):
        if key in done:
            continue
        half = json.loads(part.read_text(encoding="utf-8")) if part.exists() else {}
        world, opts = world_for(t, head), options(a.think, a.temperature, 1 + n, a.tokens)
        start = [{"role": "system", "content": head["system"]}, {"role": "user", "content": t["message"]}]
        same = half.get("key") == key and half.get("start") == start and half.get("world") == head["world"]

        def save(state):
            other = part.with_suffix(".tmp")
            other.write_text(json.dumps({"key": key, "start": start, "world": head["world"], **state}, ensure_ascii=False), encoding="utf-8")
            other.replace(part)

        try:
            r = agent(start, for_ollama(head["tools"]), world, opts, a.think, a.limit, half if same else None, save, until)
        except TimeIsUp:
            sys.exit(AGAIN)
        grade, why = tasks.grade(t, world, answer(r))
        with path.open("a", encoding="utf-8") as f:
            f.write(json.dumps({"key": key, "customer": t["customer"], "message": t["message"], "options": opts, **r, "log": world.log, "changes": tasks.changes(world), "grade": grade, "why": why}, ensure_ascii=False) + "\n")
        part.unlink(missing_ok=True)
        print(key, grade, flush=True)


def show(a, path):
    """Grades again with the tasks of today, and counts."""
    head, done = read(path)
    if not head:
        sys.exit(f"nothing in {path}")
    rows, sums = [], {"calls": 0, "tools": 0, "in": 0, "out": 0, "seconds": 0.0}
    for key, t, _ in jobs(a):
        r = done.get(key)
        if not r:
            continue
        w = world_for(t, head)
        for c in r["log"]:
            w.run(c["tool"], c["args"])
        grade, why = tasks.grade(t, w, answer(r)) if (r["message"], r["customer"]) == (t["message"], t["customer"]) else ("old", ["the task changed after this run"])
        rows.append(grade)
        print(f"{key:16} {t['kind']:14} {grade:6} {' > '.join(c['tool'] for c in r['log']) or '-'}{'  [' + r['end'] + ']' if r['end'] != 'answer' else ''}{'  ' + '; '.join(why) if why else ''}")
        sums["calls"] += len(r["steps"])
        sums["tools"] += len(r["log"])
        for k in ("in", "out", "seconds"):
            sums[k] += sum(s[k] for s in r["steps"])
    print(f"\n{len(rows)} tasks, {sum(r['end'] == 'cut' for k, r in done.items() if k in {j[0] for j in jobs(a)})} cut at the most tokens: " + ", ".join(f"{rows.count(g)} {g}" for g in ("right", "asked", "wrong", "old") if g in rows))
    print(f"{sums['calls']} model calls, {sums['tools']} tool calls, {sums['in']:,} tokens in, {sums['out']:,} tokens out, {sums['seconds']:.1f} seconds of the model")


def main():
    a = arguments()
    path, head = RAW / f"{name_of(a)}.jsonl", head_of(a)
    if a.show:
        return show(a, path)
    old = read(path)[0]
    if old and old != head:
        sys.exit(f"{path.name} has other settings: {', '.join(k for k in head if old.get(k) != head[k])}. Give this run another --name, or move the old file.")
    if a.inside:
        return inside(a, path, head)
    again, stuck = [sys.executable, "-B", str(pathlib.Path(__file__).resolve()), *sys.argv[1:], "--inside"], 0
    size = lambda: sum(p.stat().st_mtime for p in RAW.glob(path.stem + ".*"))
    while True:
        if all(key in read(path)[1] for key, _, _ in jobs(a)):
            break
        before = size()
        code = subprocess.run(again).returncode
        if code not in (0, AGAIN):
            sys.exit(f"the run stopped with code {code}. Start it again to go on.")
        stuck = stuck + 1 if size() == before else 0
        if stuck == 2:
            sys.exit("two turns without a new answer. Something is wrong.")
    show(a, path)


if __name__ == "__main__":
    main()
