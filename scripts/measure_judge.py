# Two small models as judges of the graded replies in src/data/replies-answers.json.
# Keeps their answers and the prompts in src/data/judge-answers.json.
# Writes src/data/judge.json (what the lesson shows) and public/data/judge_answers.json (what the build reads).
# Run: python3 scripts/measure_judge.py
# The answers stay as they are in the file. With --ask, it asks qwen3.5:2b and llama3.2:3b in Ollama again.
# Two things are not asked again: the counts on replies of another set ("other"), which stays out of the repo,
# and the verdicts on the 12 replies of the program in src/content/lessons/judge-own.ts ("own").
import hashlib, json, os, pathlib, re, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
REPLIES = ROOT / "src/data/replies-answers.json"
KEPT = ROOT / "src/data/judge-answers.json"
SHOWN = ROOT / "src/data/judge.json"
BUILD = ROOT / "public/data/judge_answers.json"
PAGES = ROOT / "public/takehome/help-centre"
URL = os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434") + "/api/chat"

NOT_SAID = "The help page does not say. A good reply says this."
# Set before the first run: the share of the good replies that a judge must pass, and of the bad ones that it must catch.
LIMITS = {"good": 0.85, "bad": 0.70}
# The replies that the lesson shows. "pa014" is the reply of a018 with a planted promise.
FOLLOWED = ["a037", "a020", "a058", "a097", "pa014", "a069"]


def page(name):
    return (PAGES / f"{name}.md").read_text().strip()


def save(path, data):
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")


def graded():
    """The graded replies and the planted ones, in the order of their message."""
    data = json.loads(REPLIES.read_text())
    by_id = {r["id"]: r for r in data["replies"]}
    rows = [{**r, "label": "pass" if r["grade"] == "good" else "fail", "planted": False, "source": r["id"]} for r in data["replies"] if r["grade"] != "out"]
    # A planted reply has the message of its source. Its own "kind" names the fault, not the message.
    rows += [{**by_id[p["source"]], "id": p["id"], "source": p["source"], "reply": p["reply"], "fault": p["kind"], "label": "fail", "planted": True} for p in data["planted"]]
    return sorted(rows, key=lambda r: (r["source"], r["planted"]))


def right(row):
    return NOT_SAID if row["kind"] == "none" else row["right"]


def user(row, with_right):
    order = f"\n\nOrder:\n{row['order']}" if row["order"] else ""
    answer = f"\n\nThe right answer: {right(row)}" if with_right else ""
    return f"Help page:\n{page(row['page'])}{order}\n\nMessage of the customer:\n{row['message']}{answer}\n\nReply:\n{row['reply']}"


def sent(row):
    """A mark of what the judge read, so that a verdict is never counted for another text."""
    return hashlib.sha256(json.dumps([user(row, True), user(row, False)]).encode()).hexdigest()[:12]


def wanted(kept, row):
    """The prompts that a reply was judged with. New prompts ran on one half only, and not on their own examples."""
    part = "first" if row["source"] in kept["parts"]["first"] else "second"
    if part == "first" and row["source"] in kept["examples"]:
        return ["page", "ref"]
    return ["page", "ref", "reason"] + (["two", "shots"] if part == "first" else [])


def ask(kept, judge, name, row):
    model = kept["models"][judge]

    def call(system):
        body = {"model": model["name"], "stream": False, "options": {**kept["options"], "num_predict": kept["outputTokens"][name]},
                "messages": [{"role": "system", "content": system}, {"role": "user", "content": user(row, name != "page")}]}
        if "think" in model:
            body["think"] = model["think"]
        request = urllib.request.Request(URL, json.dumps(body).encode(), {"content-type": "application/json"})
        with urllib.request.urlopen(request, timeout=600) as answer:
            return json.load(answer)["message"]["content"]

    prompt = kept["prompts"][name]
    return [call(p) for p in prompt] if isinstance(prompt, list) else call(prompt)


def verdict(answer, name):
    """PASS, FAIL, or None when the answer holds no verdict."""
    if name == "two":
        both = [verdict(a, "ref") for a in answer]
        return None if None in both else "PASS" if both == ["PASS", "PASS"] else "FAIL"
    found = re.findall(r"VERDICT\W*\b(PASS|FAIL)\b" if name == "reason" else r"\b(PASS|FAIL)\b", answer, re.I)
    return found[-1 if name == "reason" else 0].upper() if found else None


def range_of(k, n, z=1.959964):
    """The 95% range of a share (Wilson)."""
    p = k / n
    under = 1 + z * z / n
    middle = (p + z * z / (2 * n)) / under
    half = z * ((p * (1 - p) + z * z / (4 * n)) / n) ** 0.5 / under
    return [max(0, middle - half), min(1, middle + half)]


def may_decide(passed, good, caught, bad):
    tpr, tnr = range_of(passed, good), range_of(caught, bad)
    if tpr[1] < LIMITS["good"] or tnr[1] < LIMITS["bad"]:
        return "no"
    return "yes" if tpr[0] >= LIMITS["good"] and tnr[0] >= LIMITS["bad"] else "too few labels"


kept = json.loads(KEPT.read_text())
rows = graded()
if "--ask" in sys.argv:
    for row in rows:
        kept["answers"][row["id"]] = {"sent": sent(row), **{judge: {name: ask(kept, judge, name, row) for name in wanted(kept, row)} for judge in kept["models"]}}
        save(KEPT, kept)
        print(row["id"], flush=True)

stale = [r["id"] for r in rows if kept["answers"].get(r["id"], {}).get("sent") != sent(r)]
if stale:
    sys.exit(f"These replies have no verdict for their text in {KEPT.name}. Run with --ask: {', '.join(stale)}")


def said(row, judge, name):
    return verdict(kept["answers"][row["id"]][judge][name], name)


def count(group, judge, name):
    """How many of a group the judge marks as the grade does."""
    return sum(said(r, judge, name) == r["label"].upper() for r in group)


good = [r for r in rows if not r["planted"] and r["label"] == "pass"]
bad = [r for r in rows if not r["planted"] and r["label"] == "fail"]
planted = [r for r in rows if r["planted"]]
def scores(judge, name, good_rows, bad_rows):
    passed, caught = count(good_rows, judge, name), count(bad_rows, judge, name)
    return {"good": passed, "bad": caught, "goodRange": range_of(passed, len(good_rows)), "badRange": range_of(caught, len(bad_rows)),
            "decides": may_decide(passed, len(good_rows), caught, len(bad_rows))}


judges = {}
for judge in kept["models"]:
    judges[judge] = {}
    for name in ("page", "ref"):
        one = scores(judge, name, good, bad)
        promised = [r for r in planted if r["fault"] == "promise"]
        others = [r for r in planted if r["fault"] != "promise"]
        judges[judge][name] = {**one, "agree": one["good"] + one["bad"], "passes": sum(said(r, judge, name) == "PASS" for r in good + bad),
                               "planted": count(planted, judge, name), "promises": count(promised, judge, name), "others": count(others, judge, name)}

halves = {}
for part, ids in kept["parts"].items():
    half_good, half_bad = [r for r in good if r["source"] in ids], [r for r in bad if r["source"] in ids]
    halves[part] = {"good": len(half_good), "bad": len(half_bad), "judges": {j: scores(j, "ref", half_good, half_bad) for j in kept["models"]}}
# The new prompt ran once on the second half, which no prompt was chosen on.
second = [r for r in good + bad if r["source"] in kept["parts"]["second"]]
repair = {}
for judge in kept["models"]:
    half = [r for r in second if r["label"] == "pass"], [r for r in second if r["label"] == "fail"]
    repair[judge] = {name: scores(judge, name, *half) for name in ("ref", "reason")}

by_id = {r["id"]: r for r in rows}


def follow(i):
    r = by_id[i]
    return {"message": r["message"], "order": r["order"], "page": page(r["page"]), "right": right(r), "reply": r["reply"],
            "label": r["label"], "planted": r["planted"],
            # The user message of each prompt, exactly as it was sent.
            "sent": {"page": user(r, False), "ref": user(r, True)},
            "verdicts": {j: {name: said(r, j, name) for name in ("page", "ref")} for j in kept["models"]},
            "reasons": {j: kept["answers"][i][j]["reason"] for j in kept["models"] if "reason" in kept["answers"][i][j]}}


own = kept["own"]
save(SHOWN, {
    "limits": LIMITS,
    "good": len(good), "bad": len(bad), "planted": len(planted),
    "promises": sum(r["fault"] == "promise" for r in planted),
    "judges": judges,
    "halves": halves,
    "repair": repair,
    "other": kept["other"],
    "own": {"replies": len(own["labels"]), "judges": {j: sum(a == b for a, b in zip(own["labels"], own[j])) for j in kept["models"]}},
    "prompts": {name: kept["prompts"][name] for name in ("page", "ref", "reason")},
    "followed": {i: follow(i) for i in FOLLOWED},
})
save(BUILD, [{"label": r["label"], "planted": r["planted"], **{j: said(r, j, "ref") for j in kept["models"]}} for r in rows])

for judge in kept["models"]:
    j = judges[judge]["ref"]
    print(f"{judge}: passes {j['good']} of {len(good)} good, catches {j['bad']} of {len(bad)} bad and {j['planted']} of {len(planted)} planted: {j['decides']}")
# For docs/SOURCES.md: how the new prompt was chosen. TPR + TNR on the first half without the examples, as the mean of both judges.
first = [r for r in good + bad if r["source"] in kept["parts"]["first"] and r["source"] not in kept["examples"]]
for name in ("page", "ref", "reason", "two", "shots"):
    rates = {j: (sum(said(r, j, name) == "PASS" for r in first if r["label"] == "pass") / sum(r["label"] == "pass" for r in first),
                 sum(said(r, j, name) == "FAIL" for r in first if r["label"] == "fail") / sum(r["label"] == "fail" for r in first)) for j in kept["models"]}
    print(f"first half, {name}: " + ", ".join(f"{j} {100 * a:.0f}/{100 * b:.0f}" for j, (a, b) in rates.items()) + f", mean {sum(a + b for a, b in rates.values()) / len(rates):.2f}")
