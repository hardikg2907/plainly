"""The 15 tasks with a broken tool, in conditions that differ in one thing. Ollama must be running.

    python3 -B measure.py again                      thinking off, temperature 0
    python3 -B measure.py again --think
    python3 -B measure.py again --settings defaults
    python3 -B measure.py depends                    the three tasks of Eva and Ana, nothing is broken
    python3 -B measure.py two                        the 30 questions with two pages, as good runs
    python3 -B measure.py again --only 3             the first three, to take the time
Saves after each model call, goes on after a stop. One condition has one file in agent/raw/."""
import os
import argparse, json, pathlib, subprocess, sys, time
sys.dont_write_bytecode = True
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
HERE = pathlib.Path(__file__).resolve().parent
WORLD, RAW = HERE.parent.parent / "agents_shop", AGENTS / "agent/raw"
sys.path.insert(0, str(WORLD))
import run as R
import tasks as T
import world as W

CHUNK, AGAIN = 100, 75
W.BREAKS["stop"] = lambda tool: "Error: timeout. Do not call this tool again."
W.BREAKS["facts"] = lambda tool: "No answer after 3 tries." + (f" We do not know {W.ACTS[tool]}." if tool in W.ACTS else "")
TEXTS = ("empty", "error", "timeout", "again", "unknown", "stop", "facts")
SETTINGS = {
    "main": {},
    "defaults": {"temperature": 1, "presence_penalty": 1.5, "top_p": 0.95, "top_k": 20, "min_p": 0},
    "warm": {"temperature": 1, "presence_penalty": 0, "top_p": 0.95, "top_k": 20, "min_p": 0},
    "penalty": {"presence_penalty": 1.5},
}
ASK = "Please cancel my order{}. If it is already on its way, tell me how to send it back."
DEPENDS = [
    {"id": "E1", "customer": "C-120", "message": ASK.format(""), "broken": []},
    {"id": "E2", "customer": "C-120", "message": ASK.format(" D-73588"), "broken": []},
    {"id": "E3", "customer": "C-101", "message": ASK.format(" D-67409"), "broken": []},
]


def tasks_of(name):
    return DEPENDS if name == "depends" else T.SETS["two"] if name == "two" else T.SETS["agent"]


def head_of(a):
    names = W.SEARCHING if a.name == "two" else W.SHOP
    shown = {t: W.BREAKS[a.name](t) for t in W.SHOP} if a.name in TEXTS else {}
    return {"condition": a.name, "model": R.MODEL, "think": a.think, "options": {**R.options(a.think), **SETTINGS[a.settings]}, "settings": a.settings, "seeds": "1" if not SETTINGS[a.settings].get("temperature") else "own seed for each task: 100 + its place + 1000 × try", "limit": 10, "checks": list(W.CHECKS), "texts": shown, "system": W.system(), "tools": W.definitions(names), "world": R.world_hash()}


def inside(a, path, head):
    until, part = time.time() + CHUNK, path.with_suffix(".part.json")
    if not path.exists():
        path.write_text(json.dumps(head, ensure_ascii=False) + "\n", encoding="utf-8")
    done = R.read(path)[1]
    for n in range(a.tries):
        for i, t in enumerate(tasks_of(a.name)[:a.only]):
            key = f"{t['id']}/{n}"
            if key in done:
                continue
            opts = dict(head["options"])
            if opts["temperature"]:
                opts["seed"] = 100 + i + 1000 * n
            world = W.World(t["customer"], broken={x: a.name for x in t["broken"]})
            start = [{"role": "system", "content": head["system"]}, {"role": "user", "content": t["message"]}]
            half = json.loads(part.read_text(encoding="utf-8")) if part.exists() else {}

            def save(state):
                part.write_text(json.dumps({"key": key, **state}, ensure_ascii=False), encoding="utf-8")

            try:
                r = R.agent(start, W.for_ollama(head["tools"]), world, opts, a.think, head["limit"], half if half.get("key") == key else None, save, until)
            except R.TimeIsUp:
                sys.exit(AGAIN)
            grade, why = T.grade(t, world, R.answer(r)) if "want" in t else ("", [])
            with path.open("a", encoding="utf-8") as f:
                f.write(json.dumps({"key": key, "customer": t["customer"], "message": t["message"], "broken": t["broken"], "options": opts, **r, "log": world.log, "changes": W.changes(world), "grade": grade, "why": why}, ensure_ascii=False) + "\n")
            part.unlink(missing_ok=True)
            print(key, r["end"], len(r["steps"]), round(sum(s["seconds"] for s in r["steps"]), 1), "s", grade, flush=True)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("name", choices=TEXTS + ("depends", "two"))
    p.add_argument("--think", action="store_true")
    p.add_argument("--settings", choices=list(SETTINGS), default="main")
    p.add_argument("--tries", type=int, default=1)
    p.add_argument("--only", type=int, default=99)
    p.add_argument("--inside", action="store_true")
    a = p.parse_args()
    if not (WORLD / "FROZEN").exists():
        sys.exit("the world is not frozen")
    path, head = RAW / f"{a.name}{'-think' if a.think else ''}{'-' + a.settings if a.settings != 'main' else ''}.jsonl", head_of(a)
    old = R.read(path)[0]
    if old and old != json.loads(json.dumps(head)):
        sys.exit(f"{path.name} has other settings")
    if a.inside:
        return inside(a, path, head)
    want, stuck = a.tries * len(tasks_of(a.name)[:a.only]), 0
    while len(R.read(path)[1]) < want:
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
