# What thinking changes: sums of 2 to 5 prices, and 96 questions of three kinds (32 whose answer stands
# on a help page, 32 with one step, 32 with several), asked with "only the answer", "steps first" and
# thinking. Writes src/data/think.json, and public/data/think_runs.json for the build of the lesson.
# Run: python3 scripts/measure_think.py
# The answers stay as they are in the file, and the script counts them again. With --ask, it asks
# qwen3.5:2b and qwen3:1.7b in Ollama again, which takes some hours.
import json, pathlib, random, re, statistics, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src/data/think.json"
BUILD = ROOT / "public/data/think_runs.json"
OURS, OTHER = "qwen3.5:2b", "qwen3:1.7b"
ONLY = "Write only the answer."
STEPS = "Write your steps first. Write the answer alone in the last line."
# The settings that each maker gives for a model that does not think, and for one that thinks.
COMMON = {"top_k": 20, "min_p": 0.0, "repeat_penalty": 1.0, "num_ctx": 8192, "num_predict": 4096}
SETTINGS = {
    OURS: {"off": dict(COMMON, temperature=1.0, top_p=1.0, presence_penalty=2.0),
           "on": dict(COMMON, temperature=1.0, top_p=0.95, presence_penalty=1.5)},
    OTHER: {"off": dict(COMMON, temperature=0.7, top_p=0.8),
            "on": dict(COMMON, temperature=0.6, top_p=0.95)},
}
SUM_SETTINGS = dict(SETTINGS[OURS]["off"], temperature=0.0, presence_penalty=0.0)
# Our usual model mostly did not finish its thinking, so only these 20 questions with several steps ran:
# the 11 refunds and 9 of the others, chosen before the 9 ran.
OURS_THINKING = [f"several-{n:02d}" for n in [*range(1, 12), 13, 15, 17, 19, 21, 23, 26, 28, 30]]
# name: model, last line of the prompt, thinking, settings, runs.
# The two "other" runs change only the settings, to see that they are not the reason.
RUNS = {
    "only": (OTHER, ONLY, False, "off", 1), "steps": (OTHER, STEPS, False, "off", 1),
    "thinking": (OTHER, ONLY, True, "on", 1),
    "only-other-settings": (OTHER, ONLY, False, "on", 1), "steps-other-settings": (OTHER, STEPS, False, "on", 1),
    "ours-thinking": (OURS, ONLY, True, "on", 1),
}
# The questions with several steps ran twice with these three.
TWICE = ["only", "steps", "thinking"]
# The questions with several steps are of four kinds, by their number.
FOUR = {"refunds": range(1, 13), "shipping": range(13, 19), "dates": range(19, 26), "parcels": range(26, 33)}
# Words with which a model goes back over its own work.
CHECKS = re.compile(r"\b(wait|hmm|alternatively|let me check|let me verify|double-check|check again)\b", re.I)
MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December"
DATE = re.compile(rf"(\d{{1,2}})(?:st|nd|rd|th)?\s+(?:of\s+)?({MONTHS})|({MONTHS})\s+(\d{{1,2}})", re.I)
NUMBER = re.compile(r"\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?")
# The questions whose whole answer a screen shows, by run.
SHOWN = {
    "sum-only": ("sum-only", "sum3-00", 1), "sum-steps": ("sum-steps", "sum3-00", 1),
    "only": ("only", "several-01", 1), "thinking": ("thinking", "several-01", 1),
    "date-steps": ("steps", "several-24", 1), "date-thinking": ("thinking", "several-24", 2),
    "date-wrong": ("thinking", "several-20", 1),
}


def last_line(text, want):
    """The last line that holds a number, or a date when the right answer is one."""
    pattern = DATE if " " in want else NUMBER
    for line in reversed(text.replace("*", "").split("\n")):
        if pattern.search(line):
            return line.strip()[-80:]
    return ""


def value(line, want):
    if " " in want:
        found = DATE.findall(line)
        if not found:
            return None
        day, month, month_first, day_last = found[-1]
        return f"{int(day or day_last)} {(month or month_first).title()}"
    found = NUMBER.findall(line)
    return float(found[-1].replace(",", "")) if found else None


def right(answer, want):
    """An answer that the limit cut is wrong, whatever number it ends with."""
    return answer["stop"] != "length" and value(answer["end"], want) == (want if " " in want else float(want))


def sums():
    """40 sums for each length, with prices of three digits."""
    rng = random.Random(11)
    rows = []
    for count in (2, 3, 4, 5):
        for i in range(40):
            prices = [rng.randint(101, 999) for _ in range(count)]
            listed = ", ".join(str(p) for p in prices[:-1]) + f" and {prices[-1]}"
            rows.append({"id": f"sum{count}-{i:02d}", "count": count, "answer": str(sum(prices)),
                         "question": f"An order has items for {listed} euros. How many euros is the order in total?"})
    return rows


def ask_model(model, prompt, think, options):
    body = {"model": model, "messages": [{"role": "user", "content": prompt}], "stream": True,
            "think": think, "options": options}
    request = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"content-type": "application/json"})
    thinking, content, thought, last = "", "", 0, {}
    with urllib.request.urlopen(request, timeout=900) as stream:
        for line in stream:
            part = json.loads(line)
            if "error" in part:
                raise RuntimeError(part["error"])
            message = part.get("message", {})
            if message.get("thinking"):
                thinking += message["thinking"]
                thought += 1  # Ollama sends one token in each part
            content += message.get("content", "")
            if part.get("done"):
                last = part
    seconds = (last["total_duration"] - last.get("load_duration", 0)) / 1e9
    return thinking, content, {"tokens": last["eval_count"], "thought": thought, "stop": last["done_reason"], "seconds": round(seconds, 1)}


def ask(data):
    pages = data["pages"]
    calls = []
    for name, way in (("sum-only", ONLY), ("sum-steps", STEPS)):
        calls += [(name, row, 1, OURS, way, False, dict(SUM_SETTINGS, seed=1), "") for row in sums()]
    for name, (model, way, think, settings, runs) in RUNS.items():
        for run in (1, 2) if name in TWICE else (runs,):
            for index, row in enumerate(data["questions"]):
                if run == 2 and row["group"] != "several" or name == "ours-thinking" and row["id"] not in OURS_THINKING:
                    continue
                # One seed for each question, or all questions get the same random draws and fail together.
                options = dict(SETTINGS[model][settings], seed=run * 1000 + index)
                page = f"{pages[row['page']]}\n\n" if "page" in row else ""
                calls.append((name, row, run, model, way, think, options, page))
    data["runs"], data["shown"] = {}, {}
    for number, (name, row, run, model, way, think, options, page) in enumerate(calls, 1):
        thinking, content, counts = ask_model(model, f"{page}Question: {row['question']}\n\n{way}", think, options)
        data["runs"].setdefault(name, []).append(
            {"id": row["id"], "run": run, "end": last_line(content, row["answer"]), "sign": "=" in content, "blank": not content.strip(),
             "checks": bool(CHECKS.search(f"{thinking} {content}")), **counts})
        for key, wanted in SHOWN.items():
            if wanted == (name, row["id"], run):
                data["shown"][key] = {"thinking": thinking, "content": content}
        print(number, "of", len(calls), name, row["id"], flush=True)


def write(data):
    """One question or one answer on each line, so a change can be read."""
    line = lambda item: json.dumps(item, ensure_ascii=False, separators=(",", ":"))
    block = lambda items: "[\n" + ",\n".join("  " + line(i) for i in items) + "\n ]"
    parts = [f' "{name}": {line(data[name])}' for name in ("models", "ways", "settings", "pages", "shown")]
    parts += [f' "{name}": {block(data[name])}' for name in ("questions", "sums")]
    parts.append(' "runs": {\n' + ",\n".join(f' "{name}": {block(rows)}' for name, rows in data["runs"].items()) + "\n }")
    OUT.write_text("{\n" + ",\n".join(parts) + "\n}\n")


def kind_of(question):
    """The kind that a row of the build stands under."""
    if question["group"] != "several":
        return {"read": "help page", "one": "one step"}[question["group"]]
    number = int(question["id"].split("-")[1])
    return next(kind for kind, numbers in FOUR.items() if number in numbers)


def build_rows(data):
    """For each kind, one row for each question: the share of its runs that were right, and the tokens,
    for only the answer, steps first and thinking."""
    groups = {}
    for question in data["questions"]:
        row = []
        for name in TWICE:
            mine = [a for a in data["runs"][name] if a["id"] == question["id"]]
            row += [sum(a["ok"] for a in mine) / len(mine), sum(a["tokens"] for a in mine) / len(mine)]
        groups.setdefault(kind_of(question), []).append(row)
    return groups


data = json.loads(OUT.read_text())
data.update(models={"ours": OURS, "other": OTHER}, ways={"only": ONLY, "steps": STEPS},
            settings={**SETTINGS, "sums": SUM_SETTINGS}, sums=sums())
if "--ask" in sys.argv:
    ask(data)
for question in data["questions"]:
    question["kind"] = kind_of(question)
keys = {row["id"]: row for row in data["questions"] + data["sums"]}
for rows in data["runs"].values():
    for answer in rows:
        answer["ok"] = right(answer, keys[answer["id"]]["answer"])
write(data)
BUILD.write_text(json.dumps(build_rows(data), separators=(",", ":")) + "\n")

for name, rows in data["runs"].items():
    for kind in dict.fromkeys(keys[r["id"]].get("kind", r["id"].split("-")[0]) for r in rows):
        mine = [r for r in rows if keys[r["id"]].get("kind", r["id"].split("-")[0]) == kind]
        runs = sorted({r["run"] for r in mine})
        print(f"{name:21} {kind:9}", "right", " and ".join(f"{sum(r['ok'] for r in mine if r['run'] == k)} of {sum(r['run'] == k for r in mine)}" for k in runs),
              "| tokens", statistics.median(r["tokens"] for r in mine), "| empty", sum(r["blank"] for r in mine),
              "| checks", sum(r["checks"] for r in mine), "of", len(mine))
