"""Asks our model for the replies of the stand-in in the build, with exactly the results that the code of the reader sends.
python3 -B fill_stored.py      Writes tools/raw/stored-runs.json and tools/stored.json."""
import os
import json, pathlib, sys
sys.dont_write_bytecode = True
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "agents_shop"))
import run as R
from world import definitions, for_ollama, system

b, space = {"STORED": (HERE / "build/stored.json").read_text()}, {}
exec((HERE / "build/build.py").read_text(), b)
space.update(json.loads((HERE / "build/data.json").read_text()))
exec(b["GIVEN"], space)
exec("\n".join(p["code"].replace("___", p["fill"]) for p in b["PARTS"]), space)

tools, runs, replies = definitions(("my_orders", "get_order")), [], {}
for number in ("D-73588", "D-48213"):
    question = f"Where is my order {number}?"
    for customer in ("C-120", "C-101"):
        start = [{"role": "system", "content": system()}, {"role": "user", "content": question}]
        first, used = R.chat(start, for_ollama(tools))
        call = first["tool_calls"][0]["function"]
        text, failed = space["run_tool"](call["name"], call["arguments"], customer, space["TOOLS"])
        second, used2 = R.chat(start + [first, {"role": "tool", "tool_name": call["name"], "content": text}], for_ollama(tools))
        runs.append({"customer": customer, "question": question, "first": first, "result": text, "failed": failed, "second": second, "used": [used, used2], "options": R.options()})
        entry = replies.setdefault(question, {"call": {"name": call["name"], "input": call["arguments"]}, "answers": {}})
        entry["answers"]["NONE" if failed else "OWN"] = second["content"].strip()
        print(customer, question, call, text, "->", second["content"], used, used2)
        if second.get("tool_calls"):
            print("   A SECOND CALL, not usable for one round:", second["tool_calls"])
(AGENTS / "tools/raw/stored-runs.json").write_text(json.dumps({"model": R.MODEL, "system": system(), "tools": tools, "runs": runs}, indent=1, ensure_ascii=False))
(AGENTS / "tools/stored.json").write_text(json.dumps({"source": f"{R.MODEL}, thinking off, temperature 0, seed 1", "replies": replies}, indent=1, ensure_ascii=False))
