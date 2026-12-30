"""The input tokens as Ollama counts them, for a call with and without tools, and the exact prompt. One output token for each.
python3 -B tokens_ollama.py > "$PLAINLY_AGENTS/tools/raw/tokens_ollama.txt"
"""
import os
import json, pathlib, sys
sys.dont_write_bytecode = True
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "agents_shop"))
sys.path.insert(0, str(HERE))
import measure as M
import run as R
from world import SHOP, World, definitions, for_ollama, system

opts = R.options(tokens=1)
start = [{"role": "system", "content": system()}, {"role": "user", "content": "Where is my order D-73588?"}]
count = lambda ms, tools, o=opts: M.post("/api/chat", {"model": R.MODEL, "stream": False, "think": False, "options": o, "messages": ms, **({"tools": for_ollama(tools)} if tools else {})})["prompt_eval_count"]
none = count(start, [])
print("no tools:", none)
for names in (("my_orders",), ("my_orders", "get_order"), SHOP):
    n = count(start, definitions(names))
    print(len(names), "tools:", n, "=", n - none, "more")
call = {"role": "assistant", "content": "", "tool_calls": [{"function": {"name": "get_order", "arguments": {"order": "D-73588"}}}]}
second = count(start + [call, {"role": "tool", "tool_name": "get_order", "content": World("C-120").run("get_order", {"order": "D-73588"})}], definitions(SHOP))
print("second call of the round with 7 tools:", second)
for k in (20, 40, 60):
    many = [{**definitions([SHOP[i % 7]])[0], "name": f"{SHOP[i % 7]}_{i}"} for i in range(k)]
    n = count(start, many)
    print(k, "tools:", n, "=", n - none, "more")
text = M.post("/api/chat", {"model": R.MODEL, "stream": False, "think": False, "options": opts, "messages": start, "tools": for_ollama(definitions(SHOP)), "_debug_render_only": True})["_debug_info"]["rendered_template"]
(AGENTS / "tools/raw/rendered-prompt.txt").write_text(text)
print("the prompt is in raw/rendered-prompt.txt,", len(text), "characters")
