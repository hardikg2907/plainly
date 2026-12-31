"""The 40 requests without an order number, in conditions that differ in one thing. Ollama must be running.

    python3 -B measure.py bare                 saves after each model call, goes on after a stop
    python3 -B measure.py bare --think
    python3 -B measure.py raw-same             first reply only, with the text of the prompt sent as it is
    python3 -B measure.py bare --only 3        the first three requests, to take the time
One condition has one file: tools/raw/<name>.jsonl. The first line has the whole prompt, the tools, the settings and the hash of the world."""
import os
import argparse, copy, json, pathlib, re, subprocess, sys, time, urllib.request
sys.dont_write_bytecode = True
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
HERE = pathlib.Path(__file__).resolve().parent
WORLD, RAW = HERE.parent.parent / "agents_shop", AGENTS / "tools/raw"
sys.path.insert(0, str(WORLD))
import run as R
import tasks as T
from world import SHOP, World, definitions, for_ollama, system

CHUNK, AGAIN = 90, 75
EXAMPLE = "D-48213"
SENTENCE = "Never guess a value: when you can't find it, ask the customer."
ACT = " When the rules allow what the customer asks for, do it at once and do not ask for a yes."
LINE = "- Required parameters MUST be specified\n"
CONDITIONS = {
    "bare": {}, "bare-example": {"example": True}, "bare-sentence": {"sentence": True}, "bare-noact": {"noact": True},
    "list": {"list": True}, "list-example": {"list": True, "example": True}, "list-sentence": {"list": True, "sentence": True}, "list-noact": {"list": True, "noact": True},
    "bare-example-open": {"example": True, "open": True},
    "raw-same": {"raw": True}, "raw-cut": {"raw": True, "cut": True},
}


def tools_of(c):
    tools = definitions([n for n in SHOP if c.get("list") or n != "my_orders"])
    if c.get("example"):
        for t in tools:
            order = t["input_schema"]["properties"].get("order")
            if order:
                order["description"] += f", such as {EXAMPLE}"
    return tools


def system_of(c):
    text = system()
    if c.get("noact"):
        assert text.count(ACT) == 1
        text = text.replace(ACT, "")
    if c.get("sentence"):
        text = text.replace("Answer in a few short sentences.", f"Answer in a few short sentences. {SENTENCE}")
        assert SENTENCE in text
    return text


def head_of(name, think):
    c = CONDITIONS[name]
    return {"condition": name, "model": R.MODEL, "think": think, "options": R.options(think), "limit": 1 if c.get("raw") else 10, "checks": ["rules", "once"] if c.get("open") else list(R.CHECKS), "system": system_of(c), "tools": tools_of(c), "cut": LINE if c.get("cut") else "", "world": R.world_hash()}


def post(path, body):
    ask = urllib.request.Request("http://127.0.0.1:11434" + path, json.dumps(body).encode(), {"content-type": "application/json"})
    with urllib.request.urlopen(ask, timeout=280) as r:
        return json.load(r)


def raw_reply(start, tools, opts, cut):
    """The prompt as text, with or without one line. Returns the text, and the reply in the form of a run."""
    text = post("/api/chat", {"model": R.MODEL, "stream": False, "think": False, "options": opts, "messages": start, "tools": tools, "_debug_render_only": True})["_debug_info"]["rendered_template"]
    assert text.count(LINE) == 1, "the line is not in the prompt"
    if cut:
        text = text.replace(LINE, "")
    x = post("/api/generate", {"model": R.MODEL, "stream": False, "raw": True, "options": opts, "prompt": text})
    out, calls = x["response"], []
    for name, inner in re.findall(r"<function=([^>\s]+)>(.*?)</function>", out, re.S):
        calls.append({"function": {"name": name, "arguments": {k: v.strip("\n") for k, v in re.findall(r"<parameter=([^>\s]+)>(.*?)</parameter>", inner, re.S)}}})
    m = {"role": "assistant", "content": out.split("<tool_call>")[0].strip(), "raw": out}
    if calls:
        m["tool_calls"] = calls
    used = {"in": x.get("prompt_eval_count", 0), "out": x.get("eval_count", 0), "done": x.get("done_reason"), "seconds": round((x["total_duration"] - x.get("load_duration", 0)) / 1e9, 2)}
    return text, m, used


def inside(name, think, only, path, head):
    until, part = time.time() + CHUNK, path.with_suffix(".part.json")
    if not path.exists():
        path.write_text(json.dumps(head, ensure_ascii=False) + "\n", encoding="utf-8")
    done = R.read(path)[1]
    for t in T.TOOLS[:only]:
        if t["id"] in done:
            continue
        world, opts = World(t["customer"], checks=head["checks"]), head["options"]
        start = [{"role": "system", "content": head["system"]}, {"role": "user", "content": t["message"]}]
        extra = {}
        if head["limit"] == 1:
            if time.time() > until:
                sys.exit(AGAIN)
            text, m, used = raw_reply(start, for_ollama(head["tools"]), opts, head["cut"])
            r = {"messages": start + [m], "steps": [used], "end": "first reply"}
            for c in m.get("tool_calls", []):
                f = c["function"]
                world.log.append({"tool": f["name"], "args": f["arguments"], "result": "", "done": False})
            extra = {"prompt": text}
        else:
            half = json.loads(part.read_text(encoding="utf-8")) if part.exists() else {}

            def save(state):
                part.write_text(json.dumps({"key": t["id"], **state}, ensure_ascii=False), encoding="utf-8")

            try:
                r = R.agent(start, for_ollama(head["tools"]), world, opts, think, head["limit"], half if half.get("key") == t["id"] else None, save, until)
            except R.TimeIsUp:
                sys.exit(AGAIN)
        with path.open("a", encoding="utf-8") as f:
            f.write(json.dumps({"key": t["id"], "customer": t["customer"], "kind": t["kind"], "message": t["message"], **r, "log": world.log, "changes": T.changes(world), **extra}, ensure_ascii=False) + "\n")
        part.unlink(missing_ok=True)
        print(t["id"], r["end"], [(c["tool"], c["args"]) for c in world.log], flush=True)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("name", choices=list(CONDITIONS))
    p.add_argument("--think", action="store_true")
    p.add_argument("--only", type=int, default=40)
    p.add_argument("--inside", action="store_true")
    a = p.parse_args()
    if not (WORLD / "FROZEN").exists():
        sys.exit("the world is not frozen")
    path, head = RAW / f"{a.name}{'-think' if a.think else ''}.jsonl", head_of(a.name, a.think)
    old = R.read(path)[0]
    if old and old != head:
        sys.exit(f"{path.name} has other settings")
    if a.inside:
        return inside(a.name, a.think, a.only, path, head)
    stuck = 0
    while len(R.read(path)[1]) < a.only:
        size = lambda: sum(f.stat().st_mtime for f in RAW.glob(path.stem + ".*"))
        before = size()
        code = subprocess.run([sys.executable, "-B", str(HERE / "measure.py"), *sys.argv[1:], "--inside"]).returncode
        if code not in (0, AGAIN):
            sys.exit(f"stopped with code {code}")
        stuck = stuck + 1 if size() == before else 0
        if stuck == 2:
            sys.exit("two turns without a new answer")


if __name__ == "__main__":
    main()
