"""Plays the first task of own/five_runs.py again with the same five seeds, and saves each call. The table of five_runs.py prints no trace.
python3 -B own_trace.py"""
import copy, json, os, pathlib, sys
sys.dont_write_bytecode = True
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / "own"))
import five_runs as F
real = F.use
with (AGENTS / "agenttest/raw/own-trace.jsonl").open("w") as f:
    for place in (0, 1, 3):
        customer, message, must = F.TASKS[place]
        for run in range(5):
            log = []
            def use(shop, who, name, a):
                text = real(shop, who, name, a); log.append([name, a, text]); return text
            F.use, shop = use, copy.deepcopy(F.SHOP)
            words = F.my_agent(shop, customer, message, 1000 * run + place)
            f.write(json.dumps({"message": message, "seed": 1000 * run + place, "calls": log, "words": words, "refunds": shop["refunds"], "status": {n: o["status"] for n, o in shop["orders"].items()}, "right": F.right(shop, must)}, ensure_ascii=False) + "\n"); f.flush()
