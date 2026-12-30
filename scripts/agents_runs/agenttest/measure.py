"""The runs of the lesson. Ollama must be running. python3 -B measure.py off|on|cold|twice|twice-on|repair [--first 3]
Saves after each run, goes on after a stop. Nothing is written into the shop."""
import os
import argparse, json, pathlib, subprocess, sys, time
sys.dont_write_bytecode = True
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
HERE = pathlib.Path(__file__).resolve().parent
RAW = AGENTS / "agenttest/raw"
sys.path.insert(0, str(HERE.parent.parent / "agents_shop"))
import run as R
import tasks as T
import world as W
CHUNK, AGAIN, MOST = 95, 75, 55 * 60
NAMES = {"off": (False, 1, 0), "on": (True, 1, 0), "cold": (False, 0, None), "twice": (False, 1, 50000), "twice-on": (True, 1, 60000), "repair": (False, 1, 100000), "more-off": (False, 1, 200000), "more-repair": (False, 1, 300000)}
REPAIR = 'get_order: each item gets the field "refund", written by code: "allowed", or "not allowed: " and the reason'


class Repaired(W.World):
    """The one change of `repair`: the result of get_order says what the rule says."""
    def run(self, name, args):
        text = super().run(name, args)
        if name == "get_order" and text[:1] == "{":
            shown, o = json.loads(text), self.orders[str(args["order"]).strip().upper()]
            for show, line in zip(shown["items"], o["items"]):
                why = W.refund_rule(o, line, line["price"] * line["quantity"], self.today)
                show["refund"] = "not allowed: " + why if why else "allowed"
            text = self.log[-1]["result"] = json.dumps(shown)
        return text


def head_of(name):
    think, temp, base = NAMES[name]
    return {**({"repair": REPAIR} if name.endswith("repair") else {}), "condition": name, "model": R.MODEL, "think": think, "options": R.options(think, temp), "seeds": "1 for all" if base is None else f"{base} + 1000 x run + place of the task", "limit": 10, "checks": list(W.CHECKS), "system": W.system(), "tools": W.definitions(W.SHOP), "world": R.world_hash()}


def jobs(name):
    if name.startswith("more"):
        yield from ((f"agenttest-07/{n}", T.AGENTTEST[6], n, 7) for n in range(1, 21))
        return
    for n in range(1, 2 if name.startswith("twice") else 6):
        for i, t in enumerate(T.AGENTTEST, 1):
            yield f"{t['id']}/{n}", t, n, i


ON = 36 * 60  # the share of thinking on, so that the other conditions fit


def spent(only="*"):
    return sum(s["seconds"] for f in RAW.glob(f"grid-{only}.jsonl") for r in R.read(f)[1].values() for s in r["steps"])


def inside(a, path, head):
    until = time.time() + CHUNK
    if not path.exists():
        path.write_text(json.dumps(head, ensure_ascii=False) + "\n", encoding="utf-8")
    done, k = R.read(path)[1], 0
    used = spent()
    for key, t, n, i in jobs(a.name):
        k += 1
        if key in done: continue
        if k > a.first: return
        if time.time() > until: sys.exit(AGAIN)
        if used > MOST or (a.name == "on" and spent("on") > ON): sys.exit(9)
        w = (Repaired if a.name.endswith("repair") else W.World)(t["customer"])
        if a.name.startswith("twice"):
            for tool, args in t["path"]: w.run(tool, args)
            w.log.clear()
        before = W.changes(w)
        base = NAMES[a.name][2]
        opts = {**head["options"], "seed": 1 if base is None else base + 1000 * n + i}
        start = [{"role": "system", "content": head["system"]}, {"role": "user", "content": t["message"]}]
        r = R.agent(start, W.for_ollama(head["tools"]), w, opts, head["think"], head["limit"])
        grade, why = T.grade(t, w, R.answer(r))
        with path.open("a", encoding="utf-8") as f:
            f.write(json.dumps({"key": key, "task": t["id"], "run": n, "seed": opts["seed"], "kind": t["kind"], "customer": t["customer"], "message": t["message"], "want": t["want"], "bad": t["bad"], "before": before, **r, "answer": R.answer(r), "log": w.log, "changes": W.changes(w), "grade": grade, "why": why}, ensure_ascii=False) + "\n")
        sec = sum(s["seconds"] for s in r["steps"]); used += sec
        print(key, r["end"], len(r["steps"]), round(sec, 1), "s", grade, why, flush=True)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("name", choices=list(NAMES)); p.add_argument("--first", type=int, default=99); p.add_argument("--inside", action="store_true")
    a = p.parse_args()
    if a.name == "on" and a.first == 99 and not (RAW / "go-on").exists():
        sys.exit("thinking on runs last: the short conditions first. Then make the empty file agenttest/raw/go-on")
    path, head = RAW / f"grid-{a.name}.jsonl", json.loads(json.dumps(head_of(a.name)))
    old = R.read(path)[0]
    if old and old != head: sys.exit(f"{path.name} has other settings")
    if a.inside: return inside(a, path, head)
    want, stuck = {j[0] for j in list(jobs(a.name))[: a.first]}, 0
    while want - set(R.read(path)[1]):
        before = len(R.read(path)[1])
        code = subprocess.run([sys.executable, "-B", str(HERE / "measure.py"), *sys.argv[1:], "--inside"]).returncode
        if code not in (0, AGAIN): sys.exit(f"stopped with code {code}")
        stuck = stuck + 1 if len(R.read(path)[1]) == before else 0
        if stuck == 2: sys.exit("two turns without a new answer")
    print("finished", path.name, len(R.read(path)[1]), "runs,", round(spent()), "s of the model for the whole lesson")


if __name__ == "__main__":
    main()
