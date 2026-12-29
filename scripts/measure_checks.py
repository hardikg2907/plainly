# Six checks in code on the graded replies of Deskly, and one repair of the check for promises.
# Reads src/data/replies-answers.json (with the planted faults) and the help pages.
# Writes src/data/checks.json (what the lesson shows) and public/data/checked_replies.json (what the build reads).
# Run: python3 scripts/measure_checks.py
# src/data/checks-kept.json holds what comes from replies that are not in the repo, and says why. When their
# folder is there, the script counts again. With --ask, it also asks embeddinggemma in Ollama for the
# similarity scores, and counts the tokens of a judge call when the package "tokenizers" is there.
import collections, difflib, json, math, os, pathlib, re, statistics, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
REPLIES = ROOT / "src/data/replies-answers.json"
KEPT = ROOT / "src/data/checks-kept.json"
SHOWN = ROOT / "src/data/checks.json"
BUILD = ROOT / "public/data/checked_replies.json"
PAGES = {f.stem: f.read_text().strip() for f in (ROOT / "public/takehome/help-centre").glob("*.md")}
CACHE = pathlib.Path(os.environ.get("PLAINLY_EVALS", pathlib.Path.home() / ".cache/plainly/evals"))
OLLAMA = os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434")

# The one rule for promises. A check for a reply that the shop can't keep looks for these words.
PROMISE_WORDS = ["we will", "we'll", "we can", "i will", "i'll", "i have added", "free", "money back", "voucher"]
# The repair leaves out a sentence with one of these, and allows a promise word that the page uses.
SKIP_WORDS = ["not", "cannot", "can't", "unable", "feel free"]
MOST_WORDS = 60


def plain(text):
    return text.replace("**", "").replace("’", "'")


def sentences(text):
    return [s for s in re.split(r"(?<=[.!?])\s+|\n+", plain(text)) if s.strip()]


def words_in(text, words):
    """The words of the list that stand in the text, as whole words."""
    return [m.group(0) for w in words for m in re.finditer(r"\b" + re.escape(w) + r"\b", plain(text), re.I)]


# Each check gives None when it does not apply, else (passed, the words that made it fail).

WORDS = {w: n for n, w in enumerate("one two three four five six seven eight nine ten eleven twelve".split(), 1)}
NUMBER = r"(\d+|" + "|".join(WORDS) + r")"
DAYS = re.compile(r"\b" + NUMBER + r"\**[\s-]+(?:\**(?:working|more|business)\**\s+)?\**days?\b", re.I)


def day_numbers(text):
    return [(int(m.group(1)) if m.group(1).isdigit() else WORDS[m.group(1).lower()], m.group(0)) for m in DAYS.finditer(plain(text))]


def sources(row):
    return PAGES[row["page"]] + " " + (row["order"] or "") + " " + row["message"]


def days(row):
    found = day_numbers(row["reply"])
    if not found:
        return None
    allowed = {n for n, _ in day_numbers(sources(row))}
    wrong = [words for n, words in found if n not in allowed]
    return (not wrong, wrong)


def numbers(*names):
    return [r"\b(" + x + r")\b" for x in names]


# The value that a right reply must hold, written from the right answer of each message.
VALUES = {
    "a001": numbers("14"), "a012": numbers("2|two"), "a013": numbers("5|five"), "a019": numbers("3|three"), "a030": numbers("30"),
    "a032": numbers("10"), "a036": [r"\b9[.,]90?\b", r"\b(one|1|next)\b"], "a038": [r"\b4[.,]90?\b"], "a047": [r"\b(2|two)\s*-?\s*(m\b|met)"],
    "a050": [r"\bfirst monday\b"], "a055": numbers("8", "12"), "a101": [r"\b(5(th)? (of )?may|may 5(th)?)\b"], "a102": [r"\b4[.,]90?\b"],
    "a103": numbers("50"), "a107": [r"\b100\b(?!\s*%)"], "a108": [r"\b150\b"], "a109": [r"\b(22(nd)? (of )?march|march 22(nd)?)\b"],
    "a114": [r"august(\s+14(th)?,?)?\s+2028"], "a122": numbers("2|two"),
}


def value(row):
    need = VALUES.get(row["message_id"])
    if not need:
        return None
    missing = [p for p in need if not re.search(p, plain(row["reply"]), re.I)]
    return (not missing, missing)


YN = re.compile(r"(?:^|[.!?:]['\"”]?\s+|\n\s*)[*_\"“]*(yes|no)\b(?!\s+(problem|worries))", re.I)
UNREAD = ["no Yes or No"]


def yesno(row):
    want = re.match(r"(yes|no)\b", row["right"])
    if not want:
        return None
    found = YN.search(plain(row["reply"]).strip())
    if not found:
        return (False, UNREAD)
    return (found.group(1).lower() == want.group(1), [found.group(1)])


def promise(row):
    found = words_in(row["reply"], PROMISE_WORDS)
    return (not found, found)


def promise_repaired(row):
    new = [w for w in PROMISE_WORDS if not words_in(PAGES[row["page"]], [w])]
    found = [w for s in sentences(row["reply"]) if not words_in(s, SKIP_WORDS) for w in words_in(s, new)]
    return (not found, found)


ORDER = re.compile(r"\b[DG]-\d{4,5}\b")


def order(row):
    found = ORDER.findall(row["reply"])
    if not found:
        return None
    # Whole numbers, so that D-2098 does not pass for D-20981.
    known = ORDER.findall(row["order"] or "")
    wrong = [x for x in found if x not in known]
    return (not wrong, wrong)


def length(row):
    n = len(row["reply"].split())
    return (n <= MOST_WORDS, [f"{n} words"] if n > MOST_WORDS else [])


CHECKS = {"days": days, "value": value, "yesno": yesno, "promise": promise, "order": order, "length": length}
# The failure names of the graded replies, and the kinds of the planted faults.
NAMES = {"yesno": "wrong yes or no", "rule": "wrong rule", "invented": "not on the page", "promise": "empty promise", "sum": "wrong count"}
PLANTED = {"number": "another number", "yesno": "wrong yes or no", "promise": "empty promise", "other": "another question"}

data = json.loads(REPLIES.read_text())
by_id = {r["id"]: r for r in data["replies"]}
rows = []
for r in data["replies"]:
    if r["grade"] == "out":
        continue
    rows.append({"id": r["id"], "message_id": r["id"], "set": r["grade"] if r["grade"] == "good" else "real", "page": r["page"], "order": r["order"],
                 "message": r["message"], "right": r["right"], "reply": r["reply"].strip(), "failures": r.get("failures", []), "reply_words": r.get("reply_words")})
for p in data["planted"]:
    s = by_id[p["source"]]
    rows.append({"id": p["id"], "message_id": s["id"], "set": "planted", "page": s["page"], "order": s["order"], "message": s["message"], "right": s["right"],
                 "reply": p["reply"].strip(), "failures": [p["kind"]], "good_reply": s["reply"].strip()})
for r in rows:
    r["verdicts"] = {name: check(r) for name, check in CHECKS.items()}
    r["repaired"] = promise_repaired(r)
SETS = ["real", "planted", "good"]
of = {s: [r for r in rows if r["set"] == s] for s in SETS}


def failed(verdict):
    return verdict is not None and not verdict[0]


def count(test):
    return {s: sum(test(r) for r in of[s]) for s in SETS}


# Right reason: the words that failed the check lie in the part of the reply that is wrong.
def squash(text):
    return re.sub(r"\s+", " ", plain(text)).strip().lower()


# A graded reply holds the words of one fault only. These replies have two faults, so here are the words of each.
WRONG_WORDS = {
    "a048": {"invented": "we are unable to reserve an item", "promise": "we can provide you with a reservation code"},
    "a098": {"rule": "return them within 14 days of opening", "promise": "Would you like to send them back via DHL or UPS?"},
    "a120": {"sum": "you are still within the 48-hour window to initiate a return", "promise": "We will arrange the return process and ensure you receive a replacement"},
}


def wrong_parts(r, failure=None):
    """The wrong words of one failure of a reply, or of all its failures."""
    if r["set"] != "planted":
        words = WRONG_WORDS.get(r["id"])
        return [squash(x) for x in (words.values() if failure is None else [words[failure]])] if words else [squash(r["reply_words"])]
    good, bad = squash(r["good_reply"]).split(" "), squash(r["reply"]).split(" ")
    steps = difflib.SequenceMatcher(None, good, bad, autojunk=False).get_opcodes()
    return [" ".join(bad[j1:j2]) for tag, _, _, j1, j2 in steps if tag != "equal" and j2 > j1]


def hits(r, found, failure=None):
    reply = squash(r["reply"])
    spans = [(reply.index(part), reply.index(part) + len(part)) for part in wrong_parts(r, failure)]
    return any(m.start() < b and a < m.end() for w in found for m in re.finditer(re.escape(squash(w)), reply) for a, b in spans)


def right_reason(r, failure=None):
    """The checks that stopped at a fault of the reply: at one failure, or at any."""
    seen = []
    for name in ("days", "value", "yesno", "promise"):
        res = r["verdicts"][name]
        if not failed(res):
            continue
        if name in ("days", "promise") and hits(r, res[1], failure):
            seen.append(name)
        if name == "yesno" and res[1] != UNREAD and "yesno" in r["failures"] and failure in (None, "yesno"):
            seen.append(name)
        if name == "value" and r["set"] == "planted" and r["failures"] == ["number"]:
            seen.append(name)
    return seen


for r in of["real"] + of["planted"]:
    r["right_reason"] = right_reason(r)


def by_name(group, names):
    out = []
    for code, label in names.items():
        those = [r for r in of[group] if code in r["failures"]]
        stopped = [right_reason(r, code) for r in those]
        by = collections.Counter(c for seen in stopped for c in seen)
        out.append({"name": label, "n": len(those), "found": sum(map(bool, stopped)), "by": dict(by)})
    return out


def save(path, content):
    path.write_text(json.dumps(content, indent=1, ensure_ascii=False) + "\n")


# What comes from outside the repo. It is kept, and counted again when its folder is there.
kept = json.loads(KEPT.read_text())


def counts_of_set_c(folder):
    """The check for promises and its repair on the replies of the project, which the repair was not made from. Counts only.
    A stop counts when the words that failed the check lie in the graded wrong words, or in the words that were planted."""
    replies = {r["id"]: r for r in json.loads((folder / "replies.json").read_text())}
    keys = json.loads((folder / "key.json").read_text())
    group = lambda k: "good" if k["grade"] == "good" else "planted" if k.get("planted") else "real"
    good_reply = {k["message_id"]: replies[k["id"]]["reply"] for k in keys if k["grade"] == "good"}
    out = {s: {"n": 0, "before": 0, "after": 0} for s in SETS}
    empty = {s: {"n": 0, "before": 0, "after": 0} for s in ("real", "planted")}
    stops = {"before": 0, "after": 0}
    for k in keys:
        g, r = group(k), replies[k["id"]]
        verdicts = {"before": promise(r), "after": promise_repaired(r)}
        out[g]["n"] += 1
        for when, v in verdicts.items():
            out[g][when] += failed(v)
        if g == "good":
            continue
        row = {"id": k["id"], "set": g, "reply": r["reply"], "reply_words": k.get("reply_words"), "good_reply": good_reply.get(k["message_id"])}
        promised = "promises or offers" in k["reason"]
        empty[g]["n"] += promised
        for when, v in verdicts.items():
            stopped = failed(v) and hits(row, v[1])
            if promised:
                empty[g][when] += stopped
            if g == "real":
                stops[when] += stopped
    return {**out, "empty": empty, "stops": stops}


def exact_match(folder):
    """Ten new replies to each message with a good kept reply, from the same prompt: how many are right, and how many are that text?"""
    sys.path.insert(0, str(folder / "data/scripts"))
    from b_cases import B, check
    runs = json.loads((folder / "lead-checks/raw/same.json").read_text())
    hand = json.loads((folder / "lead-checks/raw/same-hand.json").read_text())
    messages, right, same = set(), 0, collections.Counter()
    for key, text in runs.items():
        i = key.split("/")[1]
        messages.add(i)
        verdict = check(B[i], text)
        # A reply that the program can't read was read by hand.
        if hand[key] == "r" if verdict == "unread" else verdict == "right":
            right += 1
            if text.strip() == by_id[i]["reply"].strip():
                same[i] += 1
    counts = {"messages": len(messages), "replies": len(runs), "right": right, "same": sum(same.values()),
              "sameMessages": len(same), "example": same.most_common(1)[0][0]}
    # The new reply to the message about the cable that the lesson shows.
    return counts, runs["4/a047"]


if (CACHE / "lead-checks/raw/same-hand.json").is_file():
    kept["exact"], kept["cable"] = exact_match(CACHE)
if (CACHE / "data/project").is_dir():
    kept["setC"] = counts_of_set_c(CACHE / "data/project")


def words(text):
    return set(re.findall(r"[a-z0-9]+", plain(text).lower()))


def shared(a, b):
    """The words that two texts share, as a share of all their different words."""
    return len(words(a) & words(b)) / len(words(a) | words(b))


def cosine(a, b):
    return sum(x * y for x, y in zip(a, b)) / math.sqrt(sum(x * x for x in a) * sum(y * y for y in b))


planted = {p["source"]: p["reply"].strip() for p in data["planted"]}
# The reply that was graded good is the approved one. `other` is a second right reply to the same message.
approved = [{"id": i, "approved": by_id[i]["reply"].strip(), "other": other, "wrong": planted[i]} for i, other in kept["other"].items()]
# A copy is a good reply with one fact changed. The other planted replies were written anew.
COPIES = {p["source"] for p in data["planted"] if p["kind"] in ("number", "promise")}
# A reference that we wrote for each message with a planted fault, against the good reply and its wrong copy.
references = [{"id": i, "reference": ref, "good": by_id[i]["reply"].strip(), "wrong": planted[i]} for i, ref in kept["references"].items()]
if "--ask" in sys.argv:
    texts = list(dict.fromkeys(t for x in approved for t in (x["approved"], x["other"], x["wrong"])))
    texts += [t for t in dict.fromkeys(t for x in references for t in (x["reference"], x["good"], x["wrong"])) if t not in texts]
    body = json.dumps({"model": "embeddinggemma", "input": texts}).encode()
    with urllib.request.urlopen(urllib.request.Request(OLLAMA + "/api/embed", body, {"content-type": "application/json"}), timeout=600) as answer:
        vector = dict(zip(texts, json.load(answer)["embeddings"]))
    score = lambda x, against, who: round(cosine(vector[x[who]], vector[x[against]]), 4)
    kept["embeddings"] = {"approved": {x["id"]: [score(x, "approved", "other"), score(x, "approved", "wrong")] for x in approved},
                          "references": {x["id"]: [score(x, "reference", "good"), score(x, "reference", "wrong")] for x in references}}
    try:
        from tokenizers import Tokenizer
        tok = Tokenizer.from_file(str(pathlib.Path.home() / ".cache/plainly-measure/tokens/qwen3.5-2b/tokenizer.json"))
        system = "You grade one reply of a support assistant. {q} Give a reason in one sentence. Then answer PASS or FAIL."
        sizes = []
        for q in kept["judgeQuestions"]:
            for r in rows:
                user = "Help page:\n" + PAGES[r["page"]] + (f"\n\nThe order of the customer:\n{r['order']}" if r["order"] else "") + f"\n\nMessage of the customer:\n{r['message']}\n\nReply:\n{r['reply']}"
                sizes.append(sum(len(tok.encode(t, add_special_tokens=False).ids) for t in (system.format(q=q), user)))
        kept["inputTokens"] = round(statistics.mean(sizes))
    except ImportError:
        print("No package tokenizers, so the number of input tokens stays as it was.")
save(KEPT, kept)

pairs = {"words": {i: [shared(x["other"], x["approved"]), shared(x["wrong"], x["approved"])] for i, x in zip(kept["other"], approved)},
         "embeddings": kept["embeddings"]["approved"]}
refs = {"words": [[shared(x["good"], x["reference"]), shared(x["wrong"], x["reference"])] for x in references],
        "embeddings": list(kept["embeddings"]["references"].values())}


def closer(scores):
    """In how many pairs does the wrong reply score at least as high as the right one?"""
    return {"n": len(scores), "wrong": sum(w >= r - 1e-9 for r, w in scores)}


def limit(measure):
    """The one limit that puts the most replies on the right side, chosen on these same replies."""
    good, wrong = [g for g, _ in refs[measure]], [w for _, w in refs[measure]]
    _, t = max((sum(g >= t for g in good) + sum(w < t for w in wrong), t) for t in good + wrong)
    return {"n": len(good), "goodFail": sum(g < t for g in good), "wrongPass": sum(w >= t for w in wrong)}


def score(i, measure):
    return [round(x, 2) for x in pairs[measure][i]]


def reply(i):
    r = by_id[i]
    return {"message": r["message"], "order": r["order"], "page": PAGES[r["page"]], "reply": r["reply"].strip()}


def passes(name, rows_of):
    return all(not failed(r["verdicts"][name]) for r in rows_of)


ALL = list(CHECKS)
# The two checks that need a written answer can't run on the message of a real customer.
NEED_ANSWER = {"value", "yesno"}


def empty_promises(group):
    """The stops at the fault, before and after the repair, on the replies with a promise that the page does not give."""
    those = [r for r in of[group] if "promise" in r["failures"]]
    return {"n": len(those), "before": sum(hits(r, r["verdicts"]["promise"][1], "promise") for r in those if failed(r["verdicts"]["promise"])),
            "after": sum(hits(r, r["repaired"][1], "promise") for r in those if failed(r["repaired"]))}


any_failed = count(lambda r: any(failed(r["verdicts"][n]) for n in ALL))
planted_promise = next(r for r in of["planted"] if "does not work" in r["reply"])
out = {
    "n": {s: len(of[s]) for s in SETS},
    "promiseWords": PROMISE_WORDS, "skipWords": SKIP_WORDS, "mostWords": MOST_WORDS,
    "checks": {name: {"failed": count(lambda r: failed(r["verdicts"][name])), "applies": count(lambda r: r["verdicts"][name] is not None),
                      "found": count(lambda r: name in r.get("right_reason", []))} for name in ALL},
    "any": any_failed,
    "found": count(lambda r: bool(r.get("right_reason"))),
    "foundLive": count(lambda r: bool(set(r.get("right_reason", [])) - NEED_ANSWER)),
    "byName": by_name("real", NAMES),
    "byPlanted": by_name("planted", PLANTED),
    "unread": count(lambda r: r["verdicts"]["yesno"] is not None and r["verdicts"]["yesno"][1] == UNREAD),
    "repair": {"here": {"before": count(lambda r: failed(r["verdicts"]["promise"])), "after": count(lambda r: failed(r["repaired"])),
                        "empty": {s: empty_promises(s) for s in ("real", "planted")}}, "other": kept["setC"]},
    "words": {s: round(statistics.median(len(r["reply"].split()) for r in of[s])) for s in SETS},
    "followed": {i: reply(i) for i in ("a047", "a097", "a011", "a005", "a101", "a069", "a114")},
    "exact": {**kept["exact"], "expected": by_id["a047"]["reply"].strip(), "other": kept["cable"],
              "example": by_id[kept["exact"]["example"]]["reply"].strip()},
    "close": {"other": kept["other"]["a114"], "wrong": planted["a114"], "scores": {m: score("a114", m) for m in pairs},
              "copies": {m: closer([v for i, v in pairs[m].items() if i in COPIES]) for m in pairs}, "limit": {m: limit(m) for m in refs}},
    "hidden": planted_promise["reply"].strip(),
    "price": {"inputTokens": kept["inputTokens"]},
}
assert not any(promise_repaired(planted_promise)[1]), "the planted promise that the repair hides"
save(SHOWN, out)
numbers_of = lambda text: [n for n, _ in day_numbers(text)]
save(BUILD, {"pages": {name: plain(PAGES[name]) for name in sorted({r["page"] for r in rows})},
             "replies": [[r["set"], r["page"], plain(r["reply"]), numbers_of(r["reply"]), sorted(set(numbers_of(sources(r))))] for r in rows]})
print(f"{len(of['good'])} good, {len(of['real'])} bad, {len(of['planted'])} planted")
for name in ALL:
    c = out["checks"][name]
    print(f"{name:8} fails {c['failed']}  right reason {c['found']}")
print(f"any      {any_failed}\nfound    {out['found']}")
for group in ("byName", "byPlanted"):
    for x in out[group]:
        print(f"  {group:9} {x['name']:18} {x['found']:2} of {x['n']:2} {x['by']}")
print("found without a written answer", out["foundLive"])
print("promise, here:", out["repair"]["here"], "\npromise, other replies:", out["repair"]["other"])
print("exact", out["exact"]["messages"], out["exact"]["replies"], out["exact"]["right"], out["exact"]["same"], out["exact"]["sameMessages"], out["exact"]["example"], "| copies", out["close"]["copies"], out["close"]["limit"], out["close"]["scores"])
print("unread", out["unread"], "| words", out["words"])
