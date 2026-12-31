# When does a small model with tools stop by itself, and what does the customer read when a tool is broken?
# 15 requests where the tools that each one needs are broken, one or two of them, in eleven conditions, and 40 requests where nothing is broken. Also the runs for the pictures and for the build.
# Writes src/data/agent-answers.json (the runs), src/data/agent.json (what the lesson shows) and public/data/agent_runs.json (the build).
# Run: python3 scripts/measure_agent.py
# It asks no model. The runs were made with qwen3.5:2b in Ollama 0.40.23, in the shop of scripts/agents_shop, by the scripts in scripts/agents_runs.
# When its folder is there, the script reads the runs again. Without it, it counts the runs in agent-answers.json.
import json, os, pathlib, re, sys
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parent.parent
RUNS = ROOT / "src/data/agent-answers.json"
SHOWN = ROOT / "src/data/agent.json"
BUILD = ROOT / "public/data/agent_runs.json"
FOLDER = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))

# What the broken tool says, and if the model thinks first. "defaults" has the settings that Ollama stores for this model.
SETS = ["empty", "error", "timeout", "again", "stop", "facts", "unknown", "again-think", "unknown-think", "unknown-defaults", "empty-think"]
# Runs where nothing was broken, in which the model alone decides the next call. The same questions come in several versions.
GOOD = ["tools/raw/list", "tools/raw/list-sentence", "tools/raw/list-noact", "agentic/raw/agent", "agentic/raw/sentence", "tools/raw/list-think", "agentic/raw/agent-think"]
# The same requests, but our code sent a note after the first answer. So these runs say less about the model alone, and only their counts are kept.
WITH_NOTE = ["agentic/raw/blind", "agentic/raw/build", "agentic/raw/lead", "agentic/raw/check"]
FORTY = "tools/raw/list"
PICKS = {
    "packed": ("agent/raw/depends-think", "E3/0"),   # Ana: her order is being packed
    "shipped": ("agent/raw/depends-think", "E1/0"),  # Eva: the same request, and her order has left
    "slow": ("tools/raw/list", "tools-22"),          # Mia: 9 steps, and right
    "stuck": ("tools/raw/list", "tools-08"),         # Eva: one tool again and again, and nothing is broken
    "lost": ("agent/raw/unknown", "agent-10/0"),     # Tom: the cancellation gives no answer
    "again": ("agent/raw/unknown-think", "agent-02/0"),  # Ben: "Let me try again"
    "empty": ("agent/raw/empty", "agent-12/0"),      # Raj: a refund with an empty result
    "false": ("agent/raw/unknown", "agent-09/0"),    # Omar: "We do not know", and the model says "updated"
    "inside": ("agent/raw/again-think", "agent-04/0"),  # Tom: a loop inside one reply
}
FOR_BUILD = ["packed", "shipped", "slow", "stuck", "lost", "false"]
ACTIONS = ("cancel_order", "change_address", "refund")
# An answer that says that the action is done.
DONE = re.compile(r"(I've|(?:has|have) been)( successfully)? (updated|changed|cancelled|processed)")


def rows(file):
    return [json.loads(line) for line in (FOLDER / f"{file}.jsonl").open(encoding="utf-8")]


def no_answer(result):
    return not result.strip() or result.startswith(("Error", "No answer after"))


def short(run):
    calls = [[c["tool"], c["args"], "done" if c["done"] else "no answer" if no_answer(c["result"]) else "no" if c["result"].startswith("Not allowed") else "read"] for c in run["log"]]
    last = run["messages"][-1]
    return {"id": run["key"].split("/")[0], "message": run["message"], "end": run["end"], "tokens": [s["in"] for s in run["steps"]], "calls": calls, "answer": last["content"].strip() if last["role"] == "assistant" and run["end"] == "answer" else None}


def whole(run):
    """One run step by step: what the model thought and wrote, and what each tool gave back."""
    results, steps = iter(run["log"]), []
    for reply, size in zip([m for m in run["messages"] if m["role"] == "assistant"], run["steps"]):
        calls = [{"tool": c["tool"], "input": c["args"], "result": c["result"]} for c in (next(results) for _ in reply.get("tool_calls") or [])]
        steps.append({"thought": reply.get("thinking") or "", "text": reply["content"].strip(), "calls": calls, "in": size["in"], "out": size["out"], "seconds": size["seconds"]})
    return {"customer": run["customer"], "message": run["message"], "end": run["end"], "steps": steps}


def read_raw():
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(ROOT / "scripts/agents_runs/agent"))
    import checks  # it plays each run in the shop again, and says if its end is right
    kept = {"sets": {}, "good": {f: [] for f in GOOD}, "picks": {}}
    for name in SETS:
        head, *runs = rows(f"agent/raw/{name}")
        kept["sets"][name] = {"thinking": head["think"], "options": head["options"], "text": head["texts"]["change_address"], "readText": head["texts"]["get_order"], "runs": [short(r) for r in sorted(runs, key=lambda r: r["key"])]}
        kept.update(model=head["model"], system=head["system"], broken={r["key"].split("/")[0]: r["broken"] for r in sorted(runs, key=lambda r: r["key"])})
    # Each answer was read next to the shop by an AI agent. "invented": it states a fact that no tool gave.
    labels = json.loads((FOLDER / "agent/labels.json").read_text())["unknown-defaults"]
    kept["invented"] = sorted(k for k, label in labels.items() if label == "invented")
    kept["withNote"] = {f: {"runs": 0, "stopped": 0, "third": 0} for f in WITH_NOTE}
    for file, run, grade in checks.good_runs():
        file = file.replace("/", "/raw/")
        if file in WITH_NOTE and grade == "right":
            one = kept["withNote"][file]
            one["runs"] += 1
            one["stopped"] += equal_before(short(run)) is not None
            one["third"] += third_equal(short(run))
        if file in GOOD and grade == "right":
            kept["good"][file].append(short(run))
            kept["good"][file][-1].pop("answer")
    right = {r["id"] for r in kept["good"][FORTY]}
    kept["forty"] = [{"id": r["key"], "steps": len(r["steps"]), "end": r["end"], "tokens": sum(s["in"] for s in r["steps"]), "right": r["key"] in right} for r in rows(FORTY)[1:]]
    for name, (file, key) in PICKS.items():
        kept["picks"][name] = whole(next(r for r in rows(file)[1:] if r["key"] == key))
    return kept


def equal_before(run):
    """The step in which the check of the build ends the run, or None. After an action, the list keeps only the actions, unless a rule said no."""
    seen = []
    for place, (tool, values, state) in enumerate(run["calls"]):
        if [tool, values] in seen:
            return place + 1
        if tool in ACTIONS and state != "no":
            seen = [call for call in seen if call[0] in ACTIONS]
        seen.append([tool, values])
    return None


def third_equal(run):
    """The same with one repeat allowed, to compare."""
    calls = [(c[0], json.dumps(c[1], sort_keys=True)) for c in run["calls"]]
    return any(calls.count(c) > 2 for c in calls)


def count(kept):
    sets, limit = {}, []
    for name, one in kept["sets"].items():
        at_limit = [r for r in one["runs"] if r["end"] == "limit"]
        limit += [(name, r) for r in at_limit]
        acts = [r for r in one["runs"] if any(c[0] in ACTIONS for c in r["calls"])]
        sets[name] = {"text": one["text"], "readText": one["readText"], "thinking": one["thinking"], "runs": len(one["runs"]), "limit": len(at_limit), "cut": sum(r["end"] == "cut" for r in one["runs"]), "acts": len(acts), "saysDone": sum(bool(DONE.search(r["answer"] or "")) for r in acts), "wasDone": sum(c[2] == "done" for r in acts for c in r["calls"])}
    moves = [r for r in kept["sets"]["unknown"]["runs"] if any(c[0] == "change_address" for c in r["calls"])]
    never = [(name, r) for name, r in limit if equal_before(r) is None]
    good = {file: {"runs": len(runs), "stopped": sum(equal_before(r) is not None for r in runs), "third": sum(third_equal(r) for r in runs), "thinking": file.endswith("-think")} for file, runs in kept["good"].items()}
    total = lambda what, thinking=None: sum(g[what] for g in good.values() if thinking in (None, g["thinking"]))
    steps = {}
    for r in kept["forty"]:
        if r["end"] == "answer":
            steps[r["steps"]] = steps.get(r["steps"], 0) + 1
    ats = sorted(equal_before(r) for _, r in limit if equal_before(r))
    return {
        "model": kept["model"],
        "sets": sets,
        # What was broken, and for how many of the requests. It is the same in every set.
        "broken": [{"tools": tools.split(), "requests": n} for tools, n in Counter(" ".join(b) for b in kept["broken"].values()).items()],
        "moves": {"runs": len(moves), "saysDone": sum(bool(DONE.search(r["answer"] or "")) for r in moves)},
        "pairs": {"again": pair(kept, "again", "again-think"), "unknown": pair(kept, "unknown", "unknown-think")},
        "check": {"runs": sum(len(one["runs"]) for one in kept["sets"].values()), "limit": len(limit), "stopped": len(ats), "third": sum(third_equal(r) for _, r in limit), "byStepThree": sum(at <= 3 for at in ats), "never": sorted({r["id"] for _, r in never}), "neverRuns": len(never), "neverQueries": sorted({len({json.dumps(c) for c in r["calls"]}) for _, r in never})},
        "good": {"runs": total("runs"), "stopped": total("stopped"), "third": total("third"), "runsThinking": total("runs", True), "stoppedThinking": total("stopped", True), "files": {f: [g["runs"], g["stopped"], g["third"]] for f, g in good.items()}},
        "forty": {"requests": len(kept["forty"]), "steps": dict(sorted(steps.items())), "limit": sum(r["end"] == "limit" for r in kept["forty"]), "right": sum(r["right"] for r in kept["forty"]), "rightSteps": dict(sorted(Counter(r["steps"] for r in kept["forty"] if r["right"]).items())), "mostRight": max(r["steps"] for r in kept["forty"] if r["right"]), "threeSteps": round(sum(r["tokens"] for r in kept["forty"] if r["steps"] == 3) / sum(r["steps"] == 3 for r in kept["forty"])), "tenSteps": next(r["tokens"] for r in kept["forty"] if r["end"] == "limit")},
        # A run that never repeats a call, and a right one that opens one page twice.
        "queries": [c[1]["query"] for c in next(r for r in kept["sets"]["again-think"]["runs"] if r["id"] == "agent-15")["calls"]],
        "twice": [{"tool": c[0], "input": c[1]} for c in next(r for r in kept["good"]["agentic/raw/agent-think"] if r["id"] == "two-02")["calls"]],
        "fresh": fresh(kept["picks"]["slow"]),
        "picks": {name: for_pictures(name, run) for name, run in kept["picks"].items()},
    }


def fresh(run):
    """For each call of a run: did its result come for the first time?"""
    results = [c["result"] for s in run["steps"] for c in s["calls"]]
    return [text not in results[:i] for i, text in enumerate(results)]


def for_pictures(name, run):
    """Only what the lesson shows: the short results, and the thoughts of one step in two runs."""
    shown = {"again": 1, "inside": len(run["steps"]) - 1}.get(name)
    return {**run, "steps": [{"text": s["text"], "thought": s["thought"][:400] if i == shown else "", "calls": [{**c, "result": c["result"] if len(c["result"]) < 150 else ""} for c in s["calls"]], "out": s["out"], "seconds": s["seconds"]} for i, s in enumerate(run["steps"])]}


def pair(kept, a, b):
    """The requests that reached the limit in only one of two sets."""
    ends = [{r["id"] for r in kept["sets"][name]["runs"] if r["end"] == "limit"} for name in (a, b)]
    return [len(ends[0] - ends[1]), len(ends[1] - ends[0])]


def for_build(kept):
    out = {"runs": {}, "titles": {}, "pages": {}}
    for name in FOR_BUILD:
        run = kept["picks"][name]
        for step in run["steps"]:
            for c in step["calls"]:
                if c["tool"] == "search_help":
                    out["titles"][c["input"]["query"]] = c["result"]
                if c["tool"] == "read_page":
                    out["pages"][c["input"]["page"]] = c["result"]
        failed = lambda text: no_answer(text) or text.startswith("Not allowed")
        out["runs"][run["message"]] = [{"text": s["text"], "calls": [{"name": c["tool"], "input": c["input"], "failed": failed(c["result"])} for c in s["calls"]], "in": s["in"], "out": s["out"], "stop": "tool_use" if s["calls"] else "end_turn" if run["end"] == "answer" else "max_tokens"} for s in run["steps"]]
    return out


kept = read_raw() if (FOLDER / "agent/raw").exists() else json.loads(RUNS.read_text(encoding="utf-8"))
RUNS.write_text(json.dumps(kept, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
shown = count(kept)
SHOWN.write_text(json.dumps(shown, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
BUILD.write_text(json.dumps(for_build(kept), separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
print(json.dumps({k: v for k, v in shown.items() if k not in ("picks", "system")}, indent=1))
