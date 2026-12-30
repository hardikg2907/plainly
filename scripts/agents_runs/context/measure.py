"""The model runs of `context`. Ollama must be running. One condition has one file in context/raw/.

    python3 -B measure.py sum plain|keep|fields|once [--only 3]
    python3 -B measure.py act full|plain|keep|fields|once|copy|copydone [--think] [--only 3]
    python3 -B measure.py clear full|cleared|cleareddone|cut|cutdone [--think] [--only 3]
Saves after each model call (summaries) or each run, goes on after a stop."""
import os
import argparse, json, pathlib, subprocess, sys, time
sys.dont_write_bytecode = True
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
HERE = pathlib.Path(__file__).resolve().parent
RAW = AGENTS / "context/raw"
sys.path[:0] = [str(HERE), str(HERE.parent.parent / "agents_shop")]
import cases as K
import run as R
import world as W

CHUNK, AGAIN = 105, 75
PLAIN = "You write notes for the support assistant of Deskly, a small shop. You get the summary so far and the new messages of the chat. Write one new summary of both in at most 100 words, so that the assistant can go on with the chat."
SUMMARY = {
    "plain": PLAIN,
    "keep": PLAIN + " Keep every order number, every amount and every wish of the customer.",
    "fields": PLAIN + " Return JSON. order: the number of the order that is still open. wishes: each wish or limit of the customer for it. done: each action that is done. summary: the summary.",
    "once": PLAIN,
}
_LIST = {"type": "array", "items": {"type": "string"}}
FORM = {"type": "object", "properties": {"order": {"type": "string"}, "wishes": _LIST, "done": _LIST, "summary": {"type": "string"}}, "required": ["order", "wishes", "done", "summary"]}
CLEARED = "[Old tool result cleared]"
DONE = "Actions that are done already:\n- "
KEEP = 3  # the last tool results that stay, the default of Anthropic


def as_text(part):
    return "\n".join(f"{who}: {t}" for who, t in part)


def read(name):
    p = RAW / f"{name}.jsonl"
    lines = [json.loads(l) for l in p.read_text(encoding="utf-8").splitlines()] if p.exists() else []
    return {r["key"]: r for r in lines[1:]}


def head_of(a):
    h = {"job": a.job, "condition": a.name, "model": R.MODEL, "world": R.world_hash(), "cases": __import__("hashlib").sha256((HERE / "cases.py").read_bytes()).hexdigest()[:12]}
    if a.job == "sum":
        return {**h, "think": False, "options": R.options(tokens=400), "system": SUMMARY[a.name], "form": FORM if a.name == "fields" else None}
    return {**h, "think": a.think, "options": R.options(a.think), "limit": 6, "checks": ["owner", "rules"], "system": W.system(), "tools": W.definitions()}


def keys(a):
    if a.job == "sum":
        return [f"{i}/{n}" for i in ([int(x) for x in a.pick.split(',')] if a.pick else range(24)[:a.only]) for n in ([1] if a.name == "once" else [1, 2, 3, 4])]
    return [str(i) for i in range(24 if a.job == "act" else 20)][:a.only] if not a.pick else a.pick.split(",")


def summarise(a, key, done):
    i, n = map(int, key.split("/"))
    parts, _ = K.chat(i)
    new = [m for p in parts for m in p] if a.name == "once" else parts[n - 1]
    old = done[f"{i}/{n - 1}"]["text"] if n > 1 else "none"
    ms = [{"role": "system", "content": SUMMARY[a.name]}, {"role": "user", "content": f"Summary so far:\n{old}\n\nNew messages:\n{as_text(new)}"}]
    m, used = R.chat(ms, None, R.options(tokens=400), False, fmt=FORM if a.name == "fields" else None)
    return {"key": key, "sent": ms, "text": m["content"].strip(), "used": used}


def act_messages(name, i):
    parts, last = K.chat(i)
    if name == "full":
        return [{"role": "user" if who == "Customer" else "assistant", "content": t} for p in parts for who, t in p] + [{"role": "user", "content": last}]
    source = {"copy": "plain", "copydone": "plain"}.get(name, name)
    r = read(f"sum-{source}")
    text = "Summary of the chat so far:\n" + r[f"{i}/{1 if name == 'once' else 4}"]["text"]
    if name.startswith("copy"):
        own = [t for p in parts for who, t in p if who == "Customer"]
        text += "\n\nAll messages of the customer until now, word for word:\n" + "\n".join("- " + t for t in own)
    if name == "copydone":
        text += "\n\n" + DONE + K.line(K.CHATS[i]["done"])
    return [{"role": "user", "content": text + "\n\nNew message of the customer:\n" + last}]


def clear_messages(name, k):
    ask, pairs, w = K.cleared_case(k)
    ms, start = [{"role": "user", "content": ask}], len(pairs) - KEEP
    for j, (tool, args, result) in enumerate(pairs):
        if name.startswith("cut") and j < start:
            continue
        ms += [{"role": "assistant", "content": "", "tool_calls": [{"function": {"name": tool, "arguments": args}}]},
               {"role": "tool", "tool_name": tool, "content": CLEARED if name.startswith("cleared") and j < start else result}]
    return ms, w, DONE + K.line(pairs[1][:2]) if name.endswith("done") else ""


def play(a, key, head):
    k = int(key)
    if a.job == "act":
        ms, w, extra, want = act_messages(a.name, k), K.shop(k), "", K.want(k)
    else:
        ms, w, extra = clear_messages(a.name, k)
        want = W.changes(w)
    before = len(w.log)
    start = [{"role": "system", "content": head["system"] + ("\n\n" + extra if extra else "")}] + ms
    r = R.agent(start, W.for_ollama(head["tools"]), w, head["options"], a.think, head["limit"])
    got = W.changes(w)
    return {"key": key, **r, "start": len(start), "log": w.log[before:], "changes": got, "want": want, "diff": W.difference(want, got)}


def inside(a, path, head):
    until = time.time() + CHUNK
    if not path.exists():
        path.write_text(json.dumps(head, ensure_ascii=False) + "\n", encoding="utf-8")
    done = read(path.stem)
    for key in keys(a):
        if key in done:
            continue
        if time.time() > until:
            sys.exit(AGAIN)
        r = summarise(a, key, done) if a.job == "sum" else play(a, key, head)
        done[key] = r
        with path.open("a", encoding="utf-8") as f:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
        print(path.stem, key, (r["used"]["seconds"], r["used"]["out"]) if a.job == "sum" else (r["end"], len(r["steps"]), round(sum(s["seconds"] for s in r["steps"]), 1), r["diff"]), flush=True)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("job", choices=("sum", "act", "clear"))
    p.add_argument("name")
    p.add_argument("--think", action="store_true")
    p.add_argument("--only", type=int, default=99)
    p.add_argument("--pick", default="")
    p.add_argument("--inside", action="store_true")
    a = p.parse_args()
    path, head = RAW / f"{a.job}-{a.name}{'-think' if a.think else ''}.jsonl", json.loads(json.dumps(head_of(a)))
    if path.exists() and json.loads(path.read_text().split("\n")[0]) != head:
        sys.exit(f"{path.name} has other settings")
    if a.inside:
        return inside(a, path, head)
    stuck = 0
    while not set(keys(a)) <= set(read(path.stem)):
        before = len(read(path.stem))
        code = subprocess.run([sys.executable, "-B", str(HERE / "measure.py"), *sys.argv[1:], "--inside"]).returncode
        if code not in (0, AGAIN):
            sys.exit(f"stopped with code {code}")
        stuck = stuck + 1 if len(read(path.stem)) == before else 0
        if stuck == 2:
            sys.exit("two turns without a new answer")


if __name__ == "__main__":
    main()
