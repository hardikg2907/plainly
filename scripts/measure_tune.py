# One small model, one job: what Qwen3-0.6B gets on the 150 messages of customers before and after LoRA training.
# Counts the stored answers of src/data/tune-answers.json and checks the data of src/data/tune-messages.json.
# Writes src/data/tune.json (what the lesson reads). Asks no model. scripts/train_tune.py made the answers.
# Run: python3 scripts/measure_tune.py
import collections, difflib, json, pathlib, re, statistics

from measure_prompts import KEYWORDS, TEAMS, chat, read_team

ROOT = pathlib.Path(__file__).resolve().parent.parent
MESSAGES = ROOT / "src/data/tune-messages.json"
ANSWERS = ROOT / "src/data/tune-answers.json"
SORTED = ROOT / "src/data/prompts-answers.json"
SHOWN = ROOT / "src/data/tune.json"

SIZES = [25, 50, 100, 200, 400]
SEEDS = [0, 1, 2]
SEVEN = TEAMS + ["furniture"]
NEW_LIST = ["sales", "support", "billing", "legal"]
# Test messages where the safety report is the second thing that the customer asks about.
SECOND = ["two-25", "two-26", "two-27", "two-28", "two-37", "two-38"]
# A pair of messages is a near copy when one of these measures reaches its limit.
NEAR = {"word": 0.5, "letters": 0.45, "sequence": 0.70}


def words(text):
    return re.findall(r"\w+", text.lower())


def letters(text, n=4):
    s = " " + " ".join(words(text)) + " "
    return {s[i:i + n] for i in range(len(s) - n + 1)}


def jaccard(a, b):
    return len(a & b) / len(a | b) if a | b else 0.0


def is_near(a, b):
    return (jaccard(set(words(a)), set(words(b))) >= NEAR["word"]
            or jaccard(letters(a), letters(b)) >= NEAR["letters"]
            or difflib.SequenceMatcher(None, " ".join(words(a)), " ".join(words(b)), autojunk=False).ratio() >= NEAR["sequence"])


def check_data(data, messages, examples):
    """The training data holds no near copy of a test message or of an example of the full prompt."""
    others = [m[3] for m in messages] + [body for _, body in examples]
    for name, rows, each in (("train", data["train"], 78), ("val", data["val"], 10)):
        assert collections.Counter(r[0] for r in rows) == {team: each for team in TEAMS}, name
        assert not [r[2] for r in rows if any(is_near(r[2], other) for other in others)], name
    of = {m[0]: m[3] for m in messages}
    assert len({i for i, _ in data["copies"]}) == len(data["copies"]) == 30
    assert all(is_near(copy, of[i]) and copy != of[i] for i, copy in data["copies"])


def fact_right(answer, accepted):
    low = answer.lower()
    return any(re.search(r"(?<![\w.,])" + re.escape(w) + r"(?![\w]|[.,]\d)", low) for w in accepted)


def named(answer, names):
    found = {w for w in re.findall("[a-z]+", answer.lower()) if w in names}
    return found.pop() if len(found) == 1 else None


def summary(data, kept, sorted_):
    messages = sorted_["messages"]
    ids = [m[0] for m in messages]
    runs = kept["runs"]
    said = lambda answers: [read_team(a) for a in answers]
    wall = lambda answers: [team == m[2] for team, m in zip(said(answers), messages)]
    right = lambda answers: sum(wall(answers))
    safety = [n for n, m in enumerate(messages) if m[2] == "safety"]
    found = lambda teams: sum(teams[n] == "safety" for n in safety)
    alarms = lambda teams: sum(t == "safety" and m[2] != "safety" for t, m in zip(teams, messages))
    full = [f"400-{s}" for s in SEEDS]

    walls = {key: wall(run["test"]) for key, run in runs.items()}
    missed = [n for n in range(len(messages)) if not any(walls[k][n] for k in full)]
    second = [ids.index(i) for i in SECOND]
    second_rows = [r for r in data["train"] if r[0] == "safety" and r[1] == "two"]
    key_words = KEYWORDS[0][1]
    checked = lambda answers: ["safety" if any(w in m[3].lower() for w in key_words) else team for team, m in zip(said(answers), messages)]

    copied = [ids.index(i) for i, _ in data["copies"]]
    other = [n for n in range(len(messages)) if n not in copied]
    at = lambda flags, places: sum(flags[n] for n in places)
    leaked = {}
    for size in (100, 400):
        pairs = [(walls[f"{size}-{s}"], wall(kept["leak"][f"{size}-{s}"]["test"])) for s in SEEDS]
        leaked[str(size)] = {
            "copied": [[at(a, copied), at(b, copied)] for a, b in pairs],
            "others": [[at(a, other), at(b, other)] for a, b in pairs],
            "total": [[sum(a), sum(b)] for a, b in pairs],
        }

    replies = [kept["facts"]["base"]] + [kept["facts"][str(s)] for s in SEEDS]
    accepted = [w for _, w in data["facts"]]
    asked = [q for q, _ in data["facts"]]
    capital = lambda country: {"ask": f"What is the capital of {country}?", "answers": [row[asked.index(f"What is the capital of {country}?")] for row in replies]}
    listed_new = lambda answers, names: sum(named(a, names) is not None for a in answers)
    versions = ["base"] + [str(s) for s in SEEDS]
    example = ids.index("two-25")
    copy_of = "plain-33"
    meta = kept["meta"]
    adapter = meta["adapter"]
    return {
        "count": len(messages),
        "safety": len(safety),
        "prompt": chat("")[0]["content"],
        "row": {"team": data["train"][0][0], "text": data["train"][0][2]},
        "data": {"train": len(data["train"]), "val": len(data["val"]), "used": 400},
        "tokens": {name: kept["base"][name]["input_tokens"] for name in ("short", "full")},
        "base": {name: right(kept["base"][name]["test"]) for name in ("short", "full")},
        "sizes": [{"n": n, "right": (row := [right(runs[f"{n}-{s}"]["test"]) for s in SEEDS]), "median": statistics.median(row)} for n in SIZES],
        "safetyFound": [found(said(runs[k]["test"])) for k in full],
        "safetyAlarms": sum(alarms(said(runs[k]["test"])) for k in full),
        "withWords": {"safety": [found(checked(runs[k]["test"])) for k in full], "alarms": sum(alarms(checked(runs[k]["test"])) for k in full),
                      "right": [sum(t == m[2] for t, m in zip(checked(runs[k]["test"]), messages)) for k in full]},
        "missed": {"all": len(missed), "safety": sum(messages[n][2] == "safety" for n in missed)},
        # We read every training message with two wishes: the first one gives the team, except where a danger stands second.
        "two": {"train": sum(r[1] == "two" for r in data["train"]), "danger": len(second_rows)},
        "second": {"of": len(second), "missed": sum(n in missed for n in second),
                   "example": {"text": messages[example][3], "said": [said(runs[k]["test"])[example] for k in full]}},
        "wrongLabels": {"changed": len(kept["wrong_labels"]["400-0"]["labels"]), "right": [right(kept["wrong_labels"][k]["test"]) for k in full]},
        "leak": {**leaked, "example": {"test": messages[ids.index(copy_of)][3], "copy": dict(data["copies"])[copy_of]}},
        # Of the long run we kept which test messages it got right, and not its answers.
        "long": {"right": [right(runs["100-0"]["test"]), kept["long"]["wall"].count("1")], "steps": [meta["steps"], kept["long"]["steps"]],
                 "loss": kept["long"]["notes"]},
        "furniture": {"of": len(data["assembly"]), "base": sum(named(a, SEVEN) == "furniture" for a in kept["assembly"]["base"]),
                      "tuned": [sum(named(a, SEVEN) == "furniture" for a in kept["assembly"][str(s)]) for s in SEEDS],
                      "onTest": [sum(named(a, SEVEN) == "furniture" for a in kept["furniture_test"][v]) for v in versions]},
        "newList": {"of": len(kept["new_list"]["base"]), "used": [listed_new(kept["new_list"][v], NEW_LIST) for v in versions]},
        "facts": {"of": len(data["facts"]), "right": [sum(fact_right(a, w) for a, w in zip(row, accepted)) for row in replies],
                  "words": [round(statistics.mean(len(a.split()) for a in row), 1) for row in replies],
                  "italy": capital("Italy"), "japan": capital("Japan")},
        "adapter": {"trained": adapter["trained_numbers"], "model": meta["numbers_in_model"], "tables": adapter["tables"],
                    "inTables": adapter["numbers_in_those_tables"], "bytes": adapter["files"]["adapter_model.safetensors"],
                    "modelBytes": meta["model_bytes"], "rank": meta["rank"]},
        "seconds": [round(runs[k]["seconds"]) for k in full],
        "steps": meta["steps"],
        "batch": meta["batch"],
    }


if __name__ == "__main__":
    data, kept, sorted_ = (json.loads(path.read_text()) for path in (MESSAGES, ANSWERS, SORTED))
    check_data(data, sorted_["messages"], sorted_["examples"])
    out = summary(data, kept, sorted_)
    SHOWN.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(json.dumps({k: v for k, v in out.items() if k != "prompt"}, ensure_ascii=False))
