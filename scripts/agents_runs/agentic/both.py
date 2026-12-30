"""The sentence in the prompt AND the checks. Goes on from the stored runs of `sentence`: first copy agentic/raw/sentence.jsonl to agentic/raw-both/agent.jsonl, as `build` goes on from `agent`.
One difference from `build`: a name counts only when some page has it in its title, so a list of error codes sets nothing off.
python3 -B both.py        python3 -B both.py --count"""
import json, sys
import measure as M
import count as C
import tasks as T
from world import World

OUT = M.RAW.parent / "raw-both"
M.RAW = OUT
plain = M.system_of
M.system_of = lambda name: plain("sentence" if name == "build" else name)
site_of = M.build_code
def build_code():
    site = site_of()
    old = site["not_read"]
    import re
    titled = {n for t in M.DATA["pages"].values() for n in re.findall("[A-Z]+-[0-9]+", t["text"].split("\n")[0])}
    site["not_read"] = lambda opened: [n for n in old(opened) if n in titled]
    return site
M.build_code = build_code
if "--count" not in sys.argv:
    todo = [t for s in ("two", "one") for t in T.SETS[s]]
    M.inside("build", False, todo, OUT / "build.jsonl", {**M.head_of("build", False), "goes_on_from": "raw/sentence.jsonl"})
rows, first = M.R.read(OUT / "build.jsonl")[1], M.R.read(OUT / "agent.jsonl")[1]
def right(k, text):
    return T.grade(C.TASKS[k], World(C.TASKS[k]["customer"]), text)[0] == "right"
for s in ("one", "two", ""):
    ks = [k for k in rows if k.startswith(s)]
    was = {k: C.look("sentence", first[k])["grade"] == "right" for k in ks}
    held = [k for k in ks if rows[k]["second"]]
    good = [k for k in ks if k not in held and (was[k] if not rows[k]["note"] else right(k, C.R.answer(rows[k])))]
    extra = [p for k in ks for p in rows[k]["steps"]]
    print(s or "both", len(ks), "right before", sum(was.values()), "| sent back", [k for k in ks if rows[k]["note"]], "| right and sent", len(good), "| held", held, "| sent and not right", [k for k in ks if k not in held and k not in good], "| extra calls", len(extra), "seconds", round(sum(p["seconds"] for p in extra), 1))
for k in rows:
    if rows[k]["note"]:
        print("\n", k, C.TASKS[k]["message"], "| wants:", C.TASKS[k]["say"], "\n  1", C.R.answer(first[k])[:300], "\n  note", rows[k]["note"], "\n  2", C.R.answer(rows[k])[:300], "\n  second", rows[k]["second"])
