# Shared by the three scripts measure_running*.py. It keeps their results in src/data/running.json.
import json, pathlib, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src/data/running.json"
SYSTEM = "You are the support assistant of Deskly. Answer from the pages below."
# Each format of the same 1.7 billion model, and its tag in Ollama.
TAGS = {"fp16": "qwen3:1.7b-fp16", "q8_0": "qwen3:1.7b-q8_0", "q4_K_M": "qwen3:1.7b"}


def load():
    return json.loads(OUT.read_text()) if OUT.exists() else {}


def save(data):
    """One record on each line, so that a change of one number shows as one line."""
    def pack(value):
        return json.dumps(value, ensure_ascii=False, separators=(", ", ": "))

    def block(value):
        if isinstance(value, list) and value and isinstance(value[0], (dict, list)):
            return "[\n  " + ",\n  ".join(map(pack, value)) + "\n ]"
        if isinstance(value, dict) and any(isinstance(v, list) for v in value.values()):
            return "{\n " + ",\n ".join(f"{pack(k)}: {block(v)}" for k, v in value.items()) + "\n }"
        return pack(value)

    OUT.write_text("{\n" + ",\n".join(f" {pack(k)}: {block(v)}" for k, v in data.items()) + "\n}\n")


def post(url, body, timeout=600):
    request = urllib.request.Request(url, json.dumps(body).encode(), {"content-type": "application/json"})
    with urllib.request.urlopen(request, timeout=timeout) as answer:
        return json.load(answer)


def pages():
    return json.loads((ROOT / "src/data/search.json").read_text())["pages"]


def help_text():
    return "\n\n".join(f"# {p['title']}\n{p['body']}" for p in pages())


def middle(numbers):
    s = sorted(numbers)
    n = len(s)
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2


def short(number):
    """Four digits are more than a timing can tell."""
    return float(f"{number:.4g}")
