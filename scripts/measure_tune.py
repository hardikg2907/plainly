# One small model, one job: what Qwen3-0.6B gets on the 150 messages of customers before and after LoRA training,
# and what a small classifier on embeddings gets on the same messages.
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
SEEDS = ["0", "1", "2"]
SEVEN = TEAMS + ["furniture"]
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
    """No training example is a near copy of a message that a model is scored on."""
    test = [m[3] for m in messages] + [body for _, body in examples]
    new = [r[3] for r in data["new60"]]
    for name, rows, each in (("train", data["train"], 78), ("val", data["val"], 10)):
        assert collections.Counter(r[0] for r in rows) == {team: each for team in TEAMS}, name
        assert not [r[2] for r in rows if any(is_near(r[2], other) for other in test + new)], name
    for name, texts, others in (("train_h", [t for _, t in data["train_h"]], test + new),
                                ("train_i", data["train_i"], test + data["assembly"])):
        assert len(texts) == 40, name
        assert not [t for t in texts if any(is_near(t, other) for other in others)], name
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
    wall = lambda teams: [team == m[2] for team, m in zip(teams, messages)]
    right = lambda answers: sum(wall(said(answers)))
    safety = [n for n, m in enumerate(messages) if m[2] == "safety"]
    found = lambda teams: sum(teams[n] == "safety" for n in safety)
    alarms = lambda teams: sum(t == "safety" and m[2] != "safety" for t, m in zip(teams, messages))
    seven = lambda answers: [named(a, SEVEN) for a in answers]
    full = [said(runs[f"400-{s}"]["test"]) for s in SEEDS]

    second = [ids.index(i) for i in SECOND]
    misses = [n for teams in full for n in safety if teams[n] != "safety"]

    # New messages: some with a danger as the second wish, some with two wishes and no danger.
    ids_new = [r[0] for r in data["new60"]]
    danger, calm = ([n for n, r in enumerate(data["new60"]) if r[1] == half] for half in ("danger", "calm"))
    heard = lambda answers, places: sum(read_team(answers[n]) == "safety" for n in places)
    before = [kept["new60"][s] for s in SEEDS]
    with_safety = [kept["more_safety"][s]["new60"] for s in SEEDS]
    with_ordinary = [kept["more_ordinary"][s]["new60"] for s in SEEDS]
    shown, mistaken = ids_new.index("h-d12"), ids_new.index("h-c09")

    copied = [ids.index(i) for i, _ in data["copies"]]
    other = [n for n in range(len(messages)) if n not in copied]
    at = lambda flags, places: sum(flags[n] for n in places)
    pairs = [(wall(said(runs[f"100-{s}"]["test"])), wall(said(kept["leak"][f"100-{s}"]["test"]))) for s in SEEDS]

    replies = [kept["facts"]["base"]] + [kept["facts"][s] for s in SEEDS]
    accepted = [w for _, w in data["facts"]]
    asked = [q for q, _ in data["facts"]]
    reply = lambda question: {"ask": question, "answers": [row[asked.index(question)] for row in replies],
                              "ok": [fact_right(row[asked.index(question)], accepted[asked.index(question)]) for row in replies]}

    of_furniture = lambda answers: seven(answers).count("furniture")
    meta = kept["meta"]
    adapter = meta["adapter"]
    clf = kept["classifier"]
    clf_runs = [clf["runs"][s] for s in SEEDS]
    # The word check of the sorter in code: a message with one of its safety words goes to safety.
    flags = KEYWORDS[0][1]
    checked = [["safety" if any(w in m[3].lower() for w in flags) else team for m, team in zip(messages, r["test"])] for r in clf_runs]
    sizes = [{"n": n, "right": (row := [right(runs[f"{n}-{s}"]["test"]) for s in SEEDS]),
              "median": statistics.median(row), "gap": max(row) - min(row)} for n in SIZES]
    return {
        "count": len(messages),
        "safety": len(safety),
        "prompt": chat("")[0]["content"],
        "row": {"team": data["train"][0][0], "text": data["train"][0][2]},
        # A few more examples of the training pile, one of each of these teams, for the pictures.
        "shown": [next([t, text] for t, kind, text in data["train"] if t == team and kind == "plain") for team in ("returns", "safety", "payments")],
        "assembly": data["assembly"][2],
        "data": {"train": len(data["train"]), "val": len(data["val"]), "used": 400},
        "tokens": {name: kept["base"][name]["input_tokens"] for name in ("short", "full")},
        "base": {name: right(kept["base"][name]["test"]) for name in ("short", "full")},
        "sizes": sizes,
        "safetyFound": [found(teams) for teams in full],
        "missed": {"safety": len(misses), "second": sum(n in second for n in misses), "of": len(second),
                   "found": [sum(teams[n] == "safety" for n in second) for teams in full]},
        # We read every training message with two wishes: the first one gives the team, except where a danger stands second.
        "two": {"train": sum(r[1] == "two" for r in data["train"]), "danger": sum(r[0] == "safety" and r[1] == "two" for r in data["train"])},
        "new": {
            "of": len(danger), "calm": len(calm), "added": len(data["train_h"]),
            "before": [heard(a, danger) for a in before], "safety": [heard(a, danger) for a in with_safety],
            "ordinary": [heard(a, danger) for a in with_ordinary],
            "alarms": {"before": [heard(a, calm) for a in before], "safety": [heard(a, calm) for a in with_safety]},
            "example": {"text": data["new60"][shown][3], "said": [read_team(a[shown]) for a in before]},
            "mistaken": {"text": data["new60"][mistaken][3], "said": [read_team(a[mistaken]) for a in with_safety]},
        },
        "wrongLabels": {"changed": len(kept["wrong_labels"]["400-0"]["labels"]),
                        "right": [right(kept["wrong_labels"][f"400-{s}"]["test"]) for s in SEEDS]},
        "leak": {"of": len(data["copies"]), "copied": [[at(a, copied), at(b, copied)] for a, b in pairs], "others": [[at(a, other), at(b, other)] for a, b in pairs],
                 "total": [[sum(a), sum(b)] for a, b in pairs],
                 "example": {"test": messages[ids.index("plain-33")][3], "copy": dict(data["copies"])["plain-33"]}},
        "long": {"right": [right(kept["long"]["test_at_100"]), right(kept["long"]["test"])], "steps": [meta["steps"], kept["long"]["steps"]],
                 "loss": kept["long"]["notes"]},
        "furniture": {
            "of": len(data["assembly"]), "added": len(data["train_i"]), "base": of_furniture(kept["assembly"]["base"]),
            "tuned": [of_furniture(kept["assembly"][s]) for s in SEEDS], "onTest": of_furniture(kept["seven_on_test"]["base"]),
            "earlier": of_furniture(kept["step80"]["assembly"]),
            "more": [of_furniture(kept["more_furniture"][s]["assembly"]) for s in SEEDS],
            "safetyBefore": [found(seven(kept["seven_on_test"][s])) for s in SEEDS],
            "safetyAfter": [found(seven(kept["more_furniture"][s]["test"])) for s in SEEDS],
        },
        "facts": {"of": len(data["facts"]), "right": [sum(fact_right(a, w) for a, w in zip(row, accepted)) for row in replies],
                  "words": [round(statistics.mean(len(a.split()) for a in row), 1) for row in replies],
                  "italy": reply("What is the capital of Italy?"), "japan": reply("What is the capital of Japan?"),
                  "mouse": reply("What is the plural of the word mouse, the animal?")},
        "classifier": {"model": clf["model"], "right": [sum(wall(r["test"])) for r in clf_runs], "safety": [found(r["test"]) for r in clf_runs],
                       "checked": {"right": [sum(wall(a)) for a in checked], "safety": [found(a) for a in checked]},
                       "fitSeconds": max(r["fit_seconds"] for r in clf_runs), "embedSeconds": clf["embed_seconds"], "texts": clf["texts"]},
        "adapter": {"trained": adapter["trained_numbers"], "model": meta["numbers_in_model"], "tables": adapter["tables"],
                    "inTables": adapter["numbers_in_those_tables"], "bytes": adapter["files"]["adapter_model.safetensors"],
                    "modelBytes": meta["model_bytes"], "rank": meta["rank"]},
        "seconds": [round(runs[f"400-{s}"]["seconds"]) for s in SEEDS],
        "steps": meta["steps"],
        "batch": meta["batch"],
    }


if __name__ == "__main__":
    data, kept, sorted_ = (json.loads(path.read_text()) for path in (MESSAGES, ANSWERS, SORTED))
    check_data(data, sorted_["messages"], sorted_["examples"])
    out = summary(data, kept, sorted_)
    SHOWN.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(json.dumps({k: v for k, v in out.items() if k != "prompt"}, ensure_ascii=False))
