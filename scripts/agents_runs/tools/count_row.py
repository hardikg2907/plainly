"""Tokens of the row in tools/raw/row40.json and of the four fields that the answer needs, in the JSON form that the tool sends.
uv run --offline --python 3.13 --with "tokenizers<1" python -I -B count_row.py > "$PLAINLY_AGENTS/tools/raw/tokens_row.txt"
"""
import json, os, pathlib
from tokenizers import Tokenizer
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
qwen = Tokenizer.from_file(str(pathlib.Path.home() / ".cache/plainly-measure/tokens/qwen3.5-2b/tokenizer.json"))
row = json.loads((AGENTS / "tools/raw/row40.json").read_text())
few = {k: row[k] for k in ("order", "items", "status", "day")}
count = lambda d: len(qwen.encode(json.dumps(d, ensure_ascii=False), add_special_tokens=False).ids)
print(f"{len(row)} fields: {count(row)} tokens; {len(few)} fields: {count(few)} tokens: {json.dumps(few, ensure_ascii=False)}")
