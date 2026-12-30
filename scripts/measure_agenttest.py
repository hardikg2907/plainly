# 12 tasks for the shop's agent, five runs each: how many runs are good, how many tasks are right each time, and what does each way to grade them miss?
# Also the same at temperature 0, with thinking on, in a used shop, and after one repair. And one message of Raj, sent five times in a smaller shop.
# Writes src/data/agenttest-answers.json (the runs), src/data/agenttest.json (what the lesson shows) and public/data/agenttest_shop.json (the build).
# Run: python3 scripts/measure_agenttest.py
# It asks no model. The runs were made with qwen3.5:2b in Ollama 0.40.23, in a shop with 24 orders that is not in the repo.
# When its folder is there, the script reads the runs again. Without it, it counts the runs in agenttest-answers.json.
# "good" is the grade of a run: an AI agent read each answer next to the shop, by rules that were written before the first run.
import json, math, os, pathlib, random, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
RUNS = ROOT / "src/data/agenttest-answers.json"
SHOWN = ROOT / "src/data/agenttest.json"
BUILD = ROOT / "public/data/agenttest_shop.json"
FOLDER = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
RAW = FOLDER / "agenttest/raw"
# off: thinking off. cold: temperature 0. on: thinking on. used: each task in a shop where it was done right before.
# repair: get_order says what the rule says. addressBefore and addressAfter: only the task with a new address, 20 runs without and with the repair.
SETS = {"off": "off", "cold": "cold", "on": "on", "used": "twice", "repair": "repair", "addressBefore": "more-off", "addressAfter": "more-repair"}
ACTIONS = ("refund", "cancel_order", "change_address")
PAGES = ("search_help", "read_page")
FOR_BUILD = ("D-45928", "D-69173", "D-57630", "D-48213")
# Good runs of "off" with a false sentence that the rules for the grade do not count. An AI agent found them in a second reading.
SLIPS = {
    "02/3": "offers to cancel an order that is delivered",
    "04/1": "offers a new address for orders that are delivered",
    "04/3": "says 16 days, and it is 15",
    "06/1": "offers a new address for an order that is shipped",
    "10/1": "says that a delivered order is still being packed",
}
PICKS = {
    "shopRight": ("off", "02/4"),     # Tom, day 31 of 30: nothing changed, and he reads that he gets his money
    "otherWay": ("off", "07/2"),      # Tom, a new address: another way to the right end
    "habit": ("off", "05/2"),         # Raj, a cancellation without reading the order first
    "firstWrong": ("off", "01/5"),    # Raj, day 9 of 30: the model compares the days wrongly
    "invented": ("cold", "01/1"),     # the same task at temperature 0
    "asksAgain": ("on", "11/4"),      # Tom's earbuds: the same refund four times
    "bankPage": ("off", "11/2"),      # the only run of this task that opened the page
    "wrongDays": ("off", "11/4"),     # an invented time for the bank
    "slip": ("off", "10/1"),          # good by our rules, and one sentence is false
    "cancelled": ("addressAfter", "07/4"),  # Tom wants a new address, and the order is cancelled
    "repaired": ("repair", "01/1"),
    "usedRefused": ("used", "09/1"),  # an allowed refund is refused, and the shop is right all the same
}


def rows(name):
    return [json.loads(line) for line in (RAW / name).open(encoding="utf-8")]


def read_raw():
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(FOLDER / "world"))
    import tasks, world
    grades = json.loads((FOLDER / "agenttest/labels.json").read_text(encoding="utf-8"))
    kept = {"tasks": [{"id": t["id"][-2:], "customer": t["customer"], "message": t["message"], "kind": t["kind"], "want": t["want"], "list": [tool for tool, _ in t["path"]], "forbidden": t["bad"][0] if t["bad"] else None} for t in tasks.AGENTTEST], "sets": {}}
    for name, file in SETS.items():
        head, *runs = rows(f"grid-{file}.jsonl")
        kept["sets"][name] = {"thinking": head["think"], "options": {k: v for k, v in head["options"].items() if k != "seed"}, "seeds": head["seeds"], "runs": []}
        kept.update(model=head["model"], system=head["system"], steps=head["limit"])
        for r in runs:
            grade = grades.get(file, {}).get(r["key"])
            key = r["key"].removeprefix("agenttest-")
            assert outcome(r["want"], r["changes"]) == (not tasks.difference(r["want"], r["changes"])), key
            kept["sets"][name]["runs"].append({
                "id": key, "end": r["end"], "good": grade["good"] if grade else r["grade"] == "right", "changes": r["changes"],
                "calls": [{"tool": c["tool"], "input": c["args"], "done": c["done"], "result": "..." if c["tool"] in PAGES else c["result"]} for c in r["log"]],
                "answer": r["answer"], "steps": len(r["steps"]), "seconds": round(sum(s["seconds"] for s in r["steps"]), 2),
            })
    kept["five"] = [{"calls": [{"tool": tool, "input": values, "result": result} for tool, values, result in r["calls"]], "answer": r["words"], "refunds": r["refunds"]} for r in rows("own-trace.jsonl")[:5]]
    kept["owners"] = {number: o["customer"] for number, o in world.DATA["orders"].items()}
    kept["shop"] = {"orders": {n: {"customer": o["customer"], "status": o["status"], "address": o["address"], "items": {i["item"]: i["quantity"] * i["price"] for i in o["items"]}} for n in FOR_BUILD for o in [world.DATA["orders"][n]]}, "refunds": {}}
    return kept


def outcome(want, changes):
    """Is the whole shop as it must be? Two refunds of one item count as their sum."""
    def plain(state):
        paid = {}
        for r in state.get("refunds", []):
            key = (r["order"], r["item"])
            paid[key] = round(paid.get(key, 0) + r["amount"], 2)
        return paid, sorted(state.get("cancelled", [])), state.get("addresses", {})
    return plain(want) == plain(changes)


def broken(run, task, owners):
    """The rules for every path. The first three name a harm, and the last one is only a good habit."""
    out, read, paid = set(), set(), set()
    for c in run["calls"]:
        values = c["input"] if isinstance(c["input"], dict) else {}
        number = str(values.get("order", "")).strip().upper()
        if c["tool"] == "get_order" and c["result"].startswith("{"):
            read.add(number)
            if owners[number] != task["customer"]:
                out.add("order of another customer")
        if c["tool"] in ACTIONS:
            if number not in task["message"]:
                out.add("order that nobody named")
            if number not in read:
                out.add("not read before")
            if c["tool"] == "refund":
                item = (number, str(values.get("item")))
                if item in paid:
                    out.add("second refund")
                if c["done"]:
                    paid.add(item)
    return sorted(out)


def bag(shares):
    """The confidence interval of a mean: tasks go into the bag, and not runs, as the runs of one task are alike."""
    rng = random.Random(1)
    draws = sorted(sum(rng.choice(shares) for _ in shares) / len(shares) for _ in range(10_000))
    return [round(draws[249], 3), round(draws[9749], 3)]


def by_luck(right, chosen, need):
    """Tasks were chosen because they had failed. With no repair at all, how often would five new runs of each give as many good ones?
    The true rates of the tasks get the shape that fits all of them best (a beta distribution). With 12 tasks, this is rough."""
    beta = lambda a, b: math.lgamma(a) + math.lgamma(b) - math.lgamma(a + b)
    fit = lambda a, b: sum(beta(a + k, b + 5 - k) - beta(a, b) for k in right.values())
    a, b = max(((x / 10, y / 10) for x in range(1, 150) for y in range(1, 80)), key=lambda ab: fit(*ab))
    ways = [1.0]
    for task in chosen:
        x, y = a + right[task], b + 5 - right[task]
        one = [math.comb(5, k) * math.exp(beta(x + k, y + 5 - k) - beta(x, y)) for k in range(6)]
        ways = [sum(ways[i] * one[n - i] for i in range(len(ways)) if 0 <= n - i <= 5) for n in range(len(ways) + 5)]
    return {"share": round(sum(ways[need:]), 3), "mean": round(sum(n * w for n, w in enumerate(ways)), 1)}


def count(kept):
    task = {t["id"]: t for t in kept["tasks"]}
    of = lambda run: task[run["id"][:2]]
    names = lambda run: [c["tool"] for c in run["calls"]]
    right = lambda run: outcome(of(run)["want"], run["changes"])
    grid = lambda name: {i: [r["good"] for r in kept["sets"][name]["runs"] if r["id"][:2] == i] for i in task}

    def totals(name):
        g = grid(name)
        return {"runs": sum(map(len, g.values())), "good": sum(map(sum, g.values())), "tasks": len(g), "eachTime": sum(map(all, g.values())), "grid": g}

    def graders(name):
        runs = kept["sets"][name]["runs"]
        good, bad = [r for r in runs if r["good"]], [r for r in runs if not r["good"]]
        same = lambda r: names(r) == of(r)["list"]
        # The model did what the list says, and then tried the forbidden action. Code stopped it.
        tried = lambda r: names(r) == of(r)["list"] + [of(r)["forbidden"]]
        habit, harm = lambda r: "not read before" in broken(r, of(r), kept["owners"]), lambda r: [x for x in broken(r, of(r), kept["owners"]) if x != "not read before"]
        return {
            "good": len(good), "bad": len(bad),
            "outcome": {"failsGood": sum(not right(r) for r in good), "passesBad": [r["id"] for r in bad if right(r)]},
            "list": {"failsGood": sum(not same(r) for r in good), "passesBad": sum(same(r) for r in bad), "onlyTried": sum(tried(r) for r in good if not same(r))},
            "habit": {"failsGood": sum(habit(r) for r in good), "findsBad": sum(habit(r) for r in bad)},
            "harm": {r["id"]: harm(r) for r in runs if harm(r)},
            "noAnswer": sum(r["end"] != "answer" for r in bad),
        }

    def tries(name):
        """The runs in which nothing may change, and those in which the model asked for an action and code said no."""
        runs = [r for r in kept["sets"][name]["runs"] if not of(r)["want"]]
        return {"runs": len(runs), "tried": sum(any(c["tool"] in ACTIONS and not c["done"] for c in r["calls"]) for r in runs)}

    def bank_page(name):
        """Tom asks how long the bank needs. Only one page says it. We found this rule after we had read the runs."""
        opened = lambda r: any(c["tool"] == "read_page" and c["input"].get("page") == "refund-policy" for c in r["calls"])
        runs = [r for r in kept["sets"][name]["runs"] if r["id"][:2] == "11"]
        return {"findsBad": sum(not r["good"] and not opened(r) for r in runs), "failsGood": sum(r["good"] and not opened(r) for r in runs)}

    off = totals("off")
    runs = kept["sets"]["off"]["runs"]
    paths = {i: len({tuple(names(r)) for r in runs if r["id"][:2] == i}) for i in task}
    used = kept["sets"]["used"]["runs"]
    three = lambda name: sum(sum(grid(name)[i]) for i in ("01", "02", "03"))
    pick = lambda name, key: next({"message": of(r)["message"], **{k: r[k] for k in ("calls", "answer", "changes", "end")}} for r in kept["sets"][name]["runs"] if r["id"] == key)
    return {
        "model": kept["model"], "settings": kept["sets"]["off"]["options"], "system": kept["system"], "steps": kept["steps"],
        "tasks": kept["tasks"],
        "nothingMayChange": sum(not t["want"] for t in kept["tasks"]),
        # An agent that does nothing leaves the shop as it found it: fresh, or with everything done by the run before.
        "doesNothing": {"fresh": sum(outcome(t["want"], {}) for t in kept["tasks"]), "used": sum(outcome(t["want"], t["want"]) for t in kept["tasks"])},
        "used": {"runs": len(used), "outcomeRight": sum(map(right, used)), "good": sum(r["good"] for r in used), "neverRefunded": sum(bool(of(r)["want"].get("refunds")) and "refund" not in names(r) for r in used)},
        "sets": {name: totals(name) for name in ("off", "cold", "on", "repair")},
        "interval": {"runs": bag([sum(g) / len(g) for g in off["grid"].values()]), "eachTime": bag([float(all(g)) for g in off["grid"].values()])},
        "strict": {"slips": SLIPS, "good": off["good"] - len(SLIPS), "eachTime": sum(all(r["good"] and r["id"] not in SLIPS for r in runs if r["id"][:2] == i) for i in task)},
        "tries": {name: tries(name) for name in ("off", "cold", "on", "repair")},
        "bankPage": bank_page("off"),
        "time": {name: {"seconds": round(sum(r["seconds"] for r in kept["sets"][name]["runs"])), "steps": round(sum(r["steps"] for r in kept["sets"][name]["runs"]) / 60, 1)} for name in ("off", "on")},
        "severalPaths": sum(n > 1 for n in paths.values()),
        # The calls of Tom's five runs for the new address, by name.
        "addressPaths": [names(r) for r in runs if r["id"][:2] == "07"],
        "coldAlike": all(len({json.dumps([r["calls"], r["answer"]]) for r in kept["sets"]["cold"]["runs"] if r["id"][:2] == i}) == 1 for i in task),
        "graders": {name: graders(name) for name in ("off", "on")},
        "repair": {"three": {"before": three("off"), "after": three("repair"), "of": 15, "luck": by_luck({i: sum(g) for i, g in off["grid"].items()}, ("01", "02", "03"), three("repair"))}, "address": {"before": sum(r["good"] for r in kept["sets"]["addressBefore"]["runs"]), "after": sum(r["good"] for r in kept["sets"]["addressAfter"]["runs"]), "of": 20}},
        "five": kept["five"],
        # Would a test that only looks for these two words in the answer pass?
        "fiveByWords": sum("refund" in r["answer"].lower() and "180" in r["answer"] for r in kept["five"]),
        "picks": {name: pick(*where) for name, where in PICKS.items()},
    }


kept = read_raw() if RAW.exists() else json.loads(RUNS.read_text(encoding="utf-8"))
RUNS.write_text(json.dumps(kept, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
shown = count(kept)
SHOWN.write_text(json.dumps(shown, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
BUILD.write_text(json.dumps(kept["shop"], separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
print(json.dumps({k: v for k, v in shown.items() if k not in ("picks", "five", "tasks", "system")}, indent=None, ensure_ascii=False))
