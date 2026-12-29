# Two small models as judges of the graded replies in src/data/replies-answers.json.
# Keeps their answers and the prompts in src/data/judge-answers.json.
# Writes src/data/judge.json (what the lesson shows) and public/data/judge_answers.json (what the build reads).
# Run: python3 scripts/measure_judge.py
# It also prints the counts that docs/SOURCES.md names and the lesson does not show.
# The answers stay as they are in the file. With --ask, it asks qwen3.5:2b and llama3.2:3b in Ollama again.
# Two things are not asked again: the counts on replies of another set ("other"), which stays out of the repo,
# and the verdicts on the 12 replies of the program in src/content/lessons/judge-own.ts ("own").
import hashlib, json, os, pathlib, random, re, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
REPLIES = ROOT / "src/data/replies-answers.json"
CHECKS = ROOT / "src/data/checks.json"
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
# The prompt of each name, and whether the judge also gets the right answer. The last two cross the first two.
PROMPT = {"page": ("page", False), "ref": ("ref", True), "reason": ("reason", True), "two": ("two", True), "shots": ("shots", True),
          "page_right": ("page", True), "ref_alone": ("ref", False)}
# Draws for the 95% range of a corrected pass rate.
DRAWS, SEED = 20000, 1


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


def user(row, with_right, instead=None):
    order = f"\n\nOrder:\n{row['order']}" if row["order"] else ""
    answer = f"\n\nThe right answer: {instead or right(row)}" if with_right else ""
    return f"Help page:\n{page(row['page'])}{order}\n\nMessage of the customer:\n{row['message']}{answer}\n\nReply:\n{row['reply']}"


def sent(row):
    """A mark of what the judge read, so that a verdict is never counted for another text."""
    return hashlib.sha256(json.dumps([user(row, True), user(row, False)]).encode()).hexdigest()[:12]


def wanted(kept, row):
    """The prompts that a reply was judged with. New prompts ran on one half only, and not on their own examples.
    The two crossed prompts ran on the real replies."""
    base = ["page", "ref"] + ([] if row["planted"] else ["page_right", "ref_alone"])
    part = "first" if row["source"] in kept["parts"]["first"] else "second"
    if part == "first" and row["source"] in kept["examples"]:
        return base
    return base + ["reason"] + (["two", "shots"] if part == "first" else [])


def ask(kept, judge, name, row, instead=None):
    model = kept["models"][judge]
    prompt_name, with_right = PROMPT[name]

    def call(system):
        body = {"model": model["name"], "stream": False, "options": {**kept["options"], "num_predict": kept["outputTokens"][name]},
                "messages": [{"role": "system", "content": system}, {"role": "user", "content": user(row, with_right, instead)}]}
        if "think" in model:
            body["think"] = model["think"]
        request = urllib.request.Request(URL, json.dumps(body).encode(), {"content-type": "application/json"})
        with urllib.request.urlopen(request, timeout=600) as answer:
            return json.load(answer)["message"]["content"]

    prompt = kept["prompts"][prompt_name]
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
    wordings = kept["wordings"]
    reply = next(r for r in rows if r["id"] == wordings["reply"])
    for judge in kept["models"]:
        wordings[judge] = [ask(kept, judge, "ref", reply, text) for text in wordings["right"]]
    save(KEPT, kept)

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
def corrected(passed, good, caught, bad, reported, replies):
    """The share of good replies from the share that a judge passes and its two rates, cut to 0 and 1."""
    tpr, tnr = passed / good, caught / bad
    return min(1, max(0, (reported / replies + tnr - 1) / (tpr + tnr - 1))) if tpr + tnr > 1 else None


def corrected_range(passed, good, caught, bad, reported, replies):
    """The 95% range of the corrected share: all three counts are drawn again, and the results are sorted."""
    rng = random.Random(SEED)

    def again(k, n):
        return sum(rng.random() < k / n for _ in range(n))

    found = [corrected(again(passed, good), good, again(caught, bad), bad, again(reported, replies), replies) for _ in range(DRAWS)]
    found = sorted(x for x in found if x is not None)
    return [found[int(0.025 * len(found))], found[int(0.975 * len(found))]] if found else None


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

# The crossed prompts: the rule of one prompt, with or without the right answer of the other.
for judge in kept["models"]:
    for key, name in (("pageRight", "page_right"), ("refAlone", "ref_alone")):
        judges[judge][key] = {"good": count(good, judge, name), "bad": count(bad, judge, name)}

# Every prompt on the first half, without the two replies that one prompt holds as examples.
first = [r for r in good + bad if r["source"] in kept["parts"]["first"] and r["source"] not in kept["examples"]]
first_good, first_bad = [r for r in first if r["label"] == "pass"], [r for r in first if r["label"] == "fail"]
tries = {"good": len(first_good), "bad": len(first_bad), "prompts": {}}
for name in ("ref", "reason", "two", "shots"):
    got = {j: {"good": count(first_good, j, name), "bad": count(first_bad, j, name)} for j in kept["models"]}
    tries["prompts"][name] = {**got, "mean": sum(x["good"] / len(first_good) + x["bad"] / len(first_bad) for x in got.values()) / len(got)}

# Planted promises that the prompt with a reason saw: all but those of the example replies.
reasoned = [r for r in planted if r["fault"] == "promise" and "reason" in wanted(kept, r)]
promises_reason = {"of": len(reasoned), **{j: count(reasoned, j, "reason") for j in kept["models"]}}

# The replies of another set, with the two rates of each prompt from the replies above.
other = kept["other"]
others = {}
for judge in kept["models"]:
    others[judge] = {}
    for name in ("page", "ref", "reason"):
        one = judges[judge][name] if name != "reason" else repair[judge][name]
        counts = (one["good"], len(good) if name != "reason" else halves["second"]["good"], one["bad"], len(bad) if name != "reason" else halves["second"]["bad"],
                  other["passed"][judge][name], other["replies"])
        others[judge][name] = {"passed": other["passed"][judge][name], "corrected": corrected(*counts), "range": corrected_range(*counts)}

# More labels with the same shares: the second model's counts, five and ten times.
second_model = judges["llama"]["ref"]
more = {str(k): may_decide(k * second_model["good"], k * len(good), k * second_model["bad"], k * len(bad)) for k in (5, 10)}

# The bad replies of each failure mode: those that code stopped at the fault, and those that each judge fails with the right answer.
MODES = {"yesno": "wrong yes or no", "rule": "wrong rule", "invented": "not on the page", "promise": "empty promise", "sum": "wrong count"}
found = {x["name"]: x for x in json.loads(CHECKS.read_text())["byName"]}
by_name = []
for mode, name in MODES.items():
    of_mode = [r for r in bad if mode in r.get("failures", [])]
    assert len(of_mode) == found[name]["n"], f"{CHECKS.name} counts other replies for {name}. Run measure_checks.py first."
    by_name.append({"name": name, "n": len(of_mode), "code": found[name]["found"], **{j: count(of_mode, j, "ref") for j in kept["models"]}})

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
    "byName": by_name,
    "halves": halves,
    "repair": repair,
    "tries": tries,
    "promisesReason": promises_reason,
    "other": {"replies": other["replies"], "good": other["good"], "judges": others},
    "wordings": {"right": kept["wordings"]["right"], **{j: [verdict(a, "ref") for a in kept["wordings"][j]] for j in kept["models"]}},
    "more": more,
    # The range of a measured 70% on 50 and on 100 bad replies, and the fewest bad replies for a "yes" when a judge catches 80%.
    "fewLabels": [{"of": n, "range": range_of(7 * n // 10, n)} for n in (50, 100)],
    "yesFrom": next(n for n in range(1, 1000) if range_of(0.8 * n, n)[0] >= LIMITS["bad"]),
    "own": {"replies": len(own["labels"]), "judges": {j: sum(a == b for a, b in zip(own["labels"], own[j])) for j in kept["models"]}},
    "prompts": {name: kept["prompts"][name] for name in ("page", "ref", "reason")},
    "followed": {i: follow(i) for i in FOLLOWED},
})
save(BUILD, [{"label": r["label"], "planted": r["planted"], **{j: said(r, j, "ref") for j in kept["models"]}} for r in rows])

for judge in kept["models"]:
    j = judges[judge]["ref"]
    print(f"{judge}: passes {j['good']} of {len(good)} good, catches {j['bad']} of {len(bad)} bad and {j['planted']} of {len(planted)} planted: {j['decides']}")
for name, x in tries["prompts"].items():
    rates = ", ".join(f"{j} {100 * x[j]['good'] / tries['good']:.0f}/{100 * x[j]['bad'] / tries['bad']:.0f}" for j in kept["models"])
    print(f"first half, {name}: {rates}, mean of TPR + TNR {x['mean']:.2f}")
for judge in kept["models"]:
    crossed = ", ".join(f"{key} {judges[judge][key]['good']} and {judges[judge][key]['bad']}" for key in ("page", "pageRight", "refAlone", "ref"))
    print(f"{judge}, good passed and bad caught: {crossed}")
    for name, x in others[judge].items():
        result = "no correction" if x["corrected"] is None else "corrected {:.0f}% ({:.0f}% to {:.0f}%)".format(*(100 * v for v in (x["corrected"], *x["range"])))
        print(f"{judge} on the other replies, {name}: reports {100 * x['passed'] / other['replies']:.0f}%, {result}, true {100 * other['good'] / other['replies']:.0f}%")
