# 128 messages of customers, each with a help page, the reply of the model and our grade of it.
# Most also have a second reply, from a run with one more line in the prompt.
# Keeps them in src/data/replies-answers.json, with replies in which we planted one fault.
# Writes src/data/testset.json (what the lesson shows) and public/data/graded_replies.json (what the build reads).
# Run: python3 scripts/measure_replies.py
# The answers of the model stay as they are in the file. With --ask, it asks qwen3.5:2b in Ollama again.
# A grade belongs to one reply, so a new reply loses its grade, and the script names the ones to grade.
import collections, json, os, pathlib, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
KEPT = ROOT / "src/data/replies-answers.json"
SHOWN = ROOT / "src/data/testset.json"
BUILD = ROOT / "public/data/graded_replies.json"
PAGES = ROOT / "public/takehome/help-centre"
URL = os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434") + "/api/chat"

PROMPT = "You are the support assistant of Deskly, a shop for desk gear. Write a short reply to the message of the customer. Use only the {source} below."
ORDER = "The order of the customer:"
KINDS = ["direct", "step", "none"]
# The names of the three kinds that a reader sees.
SHOWN_KINDS = {"direct": "stated", "step": "one more step", "none": "no answer"}
NAMES = {"yesno": "wrong yes or no", "rule": "wrong rule", "invented": "not on the page", "promise": "empty promise", "sum": "wrong count"}
# The replies that the lesson shows: four to follow, one for each other name, a short direct one, and one that can pass or fail.
FOLLOWED = ["a037", "a048", "a006", "a053", "a039", "a097", "a036", "a118", "a070"]


def page(name):
    return (PAGES / f"{name}.md").read_text().strip()


def system(row, line=""):
    text = PROMPT.format(source="help page and the order" if row["order"] else "help page") + (f" {line}" if line else "") + "\n\n" + page(row["page"])
    return text + (f"\n\n{ORDER}\n{row['order']}" if row["order"] else "")


def ask(kept, row, line=""):
    body = {"model": kept["model"], "stream": False, "think": kept["think"], "options": kept["options"],
            "messages": [{"role": "system", "content": system(row, line)}, {"role": "user", "content": row["message"]}]}
    request = urllib.request.Request(URL, json.dumps(body).encode(), {"content-type": "application/json"})
    with urllib.request.urlopen(request, timeout=600) as answer:
        out = json.load(answer)
    return {"reply": out["message"]["content"], "done": out["done_reason"], "tokens": out.get("eval_count")}


def save(path, data):
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")


kept = json.loads(KEPT.read_text())
if "--ask" in sys.argv:
    for row in kept["replies"]:
        new = ask(kept, row)
        if new["reply"] != row["reply"]:
            for field in ("grade", "failures", "reply_words", "settled_by", "why"):
                row.pop(field, None)
        row.update(new)
        if "lined" in row:
            new = ask(kept, row, kept["line"])["reply"]
            if new != row["lined"]["reply"]:
                row["lined"] = {"reply": new}
    save(KEPT, kept)

open_rows = [r["id"] for r in kept["replies"] if "grade" not in r]
if open_rows:
    sys.exit(f"Grade these replies in {KEPT.name}, and check the planted ones that start from them: {', '.join(open_rows)}")
# With the extra line, every reply without an answer is graded, and every other one that passed before.
open_rows = [r["id"] for r in kept["replies"] if r["grade"] != "out" and (r["kind"] == "none" or r["grade"] == "good") and "grade" not in r.get("lined", {})]
if open_rows:
    sys.exit(f"Grade the replies with the extra line in {KEPT.name}: {', '.join(open_rows)}")

rows = [r for r in kept["replies"] if r["grade"] != "out"]
names = lambda r: [NAMES[f] for f in r.get("failures", [])]
counts = collections.Counter(n for r in rows for n in names(r))
by_id = {r["id"]: r for r in kept["replies"]}
unanswered = [r for r in rows if r["kind"] == "none"]
passed = [r for r in rows if r["kind"] != "none" and r["grade"] == "good"]
good = lambda grade: grade == "good"


def both(i):
    r = by_id[i]
    return {"message": r["message"], "order": r["order"], "page": page(r["page"]), "before": r["reply"].strip(), "after": r["lined"]["reply"].strip()}


save(SHOWN, {
    "messages": len(kept["replies"]),
    "graded": len(rows),
    "out": len(kept["replies"]) - len(rows),
    "bad": sum(r["grade"] == "bad" for r in rows),
    "kinds": {k: {"n": sum(r["kind"] == k for r in rows), "bad": sum(r["kind"] == k and r["grade"] == "bad" for r in rows)} for k in KINDS},
    # Most frequent first; names with the same count keep the order of NAMES.
    "names": [{"name": n, "count": counts[n], "kinds": {k: sum(n in names(r) for r in rows if r["kind"] == k) for k in KINDS},
               "withOrder": sum(n in names(r) for r in rows if r["order"])} for n in sorted(NAMES.values(), key=lambda n: -counts[n])],
    "twice": sum(len(names(r)) > 1 for r in rows),
    # Failed replies to messages without an answer, where every failure is a claim or an offer of its own.
    "noneClaims": sum(bool(names(r)) and set(names(r)) <= {NAMES["invented"], NAMES["promise"]} for r in rows if r["kind"] == "none"),
    "system": PROMPT.format(source="help page"),
    "line": {
        "text": kept["line"],
        "none": {"n": len(unanswered), "before": sum(good(r["grade"]) for r in unanswered), "after": sum(good(r["lined"]["grade"]) for r in unanswered),
                 "repaired": sum(not good(r["grade"]) and good(r["lined"]["grade"]) for r in unanswered),
                 "broken": sum(good(r["grade"]) and not good(r["lined"]["grade"]) for r in unanswered),
                 "items": [[good(r["grade"]), good(r["lined"]["grade"])] for r in unanswered]},
        "passed": {"n": len(passed), "lost": sum(not good(r["lined"]["grade"]) for r in passed), "items": [good(r["lined"]["grade"]) for r in passed]},
        "helped": both("a081"),
        "lost": both("a108"),
    },
    "followed": {i: {**{k: by_id[i][k] for k in ("kind", "message", "order", "grade")}, "reply": by_id[i]["reply"].strip(),
                     "page": page(by_id[i]["page"]), "names": names(by_id[i])} for i in FOLLOWED},
})
save(BUILD, [[SHOWN_KINDS[r["kind"]], names(r)] for r in rows])
print(f"{len(rows)} graded replies, {sum(bool(names(r)) for r in rows)} failed, {len(kept['replies']) - len(rows)} taken out")
