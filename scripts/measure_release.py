# 70 messages of customers, ten replies with an old prompt and ten with a new one, and a reading of the
# replies that the code check can't read. Keeps them in src/data/release-answers.json.
# Counts them, calculates the gate rule by exact sums, and writes src/data/release.json (what the lesson
# shows) and public/data/release_runs.json (what the build reads).
# Run: python3 scripts/measure_release.py
# With --ask, it asks qwen3.5:2b in Ollama again. A reading belongs to one reply, so a changed reply that
# the code can't read gets "?", and the script names the ones to read.
# The messages, pages and orders are those of src/data/replies-answers.json.
import json, os, pathlib, random, re, sys, urllib.request
from itertools import combinations
from math import comb, exp, lgamma, log, sqrt

ROOT = pathlib.Path(__file__).resolve().parent.parent
KEPT = ROOT / "src/data/release-answers.json"
SHOWN = ROOT / "src/data/release.json"
BUILD = ROOT / "public/data/release_runs.json"
MESSAGES = ROOT / "src/data/replies-answers.json"
PAGES = ROOT / "public/takehome/help-centre"
URL = os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434") + "/api/chat"
ORDER = "The order of the customer:"
SIDES = ("old", "new")
# The first "Yes" or "No" that starts a sentence. "No problem" and "yes, no worries" are no answer.
YES_NO = re.compile(r"(?:^|[.!?:]['\"”’]?\s+|\n\s*)[*_\"“]*(yes|no)\b(?!\s+(problem|worries))", re.I)

kept = json.loads(KEPT.read_text())
asked = {r["id"]: r for r in json.loads(MESSAGES.read_text())["replies"]}
CASES = list(kept["cases"])
RUNS = kept["runs"]


def system(side, row):
    text = kept["prompts"][side].format(source="help page and the order" if row["order"] else "help page")
    text += "\n\n" + (PAGES / f"{row['page']}.md").read_text().strip()
    return text + (f"\n\n{ORDER}\n{row['order']}" if row["order"] else "")


def code_check(case, text):
    """"right", "wrong", or "unread" when there is no Yes or No to read."""
    expect = kept["cases"][case]["expect"]
    if isinstance(expect, str):
        found = YES_NO.search(text.strip())
        if not found:
            return "unread"
        return "right" if found.group(1).lower() == expect else "wrong"
    return "right" if all(re.search(p, text, re.I) for p in expect) else "wrong"


def ask(side, case, run):
    body = {"model": kept["model"], "stream": False, "think": kept["think"],
            "options": {**kept["options"], "seed": 1000 * run + int(case[1:])},
            "messages": [{"role": "system", "content": system(side, asked[case])}, {"role": "user", "content": asked[case]["message"]}]}
    request = urllib.request.Request(URL, json.dumps(body).encode(), {"content-type": "application/json"})
    with urllib.request.urlopen(request, timeout=600) as answer:
        out = json.load(answer)
    return out["message"]["content"], out["done_reason"]


def save():
    """One case on each line, so a change shows in one line and the file stays small."""
    head = json.dumps({k: v for k, v in kept.items() if k != "cases"}, ensure_ascii=False, separators=(",", ":"))
    lines = ",\n".join(f"{json.dumps(c)}:{json.dumps(v, ensure_ascii=False, separators=(',', ':'))}" for c, v in kept["cases"].items())
    KEPT.write_text(f'{head[:-1]},"cases":{{\n{lines}\n}}}}\n')


if "--ask" in sys.argv:
    cut = []
    for run in range(1, RUNS + 1):
        for side in SIDES:
            for case in CASES:
                text, done = ask(side, case, run)
                row = kept["cases"][case]
                if done == "length":
                    cut.append(f"{side}/{run}/{case}")
                if text != row[side][run - 1]:
                    row[side][run - 1] = text
                    for name in ("read", "second"):
                        old = row[name][side]
                        row[name][side] = old[:run - 1] + ("?" if code_check(case, text) == "unread" else ".") + old[run:]
    kept["cut"] = cut
    save()

# The second reading only checks the first one, so only the first has to be complete.
open_rows = [f"{s}/{i + 1}/{c}" for c in CASES for s in SIDES for i, x in enumerate(kept["cases"][c]["read"][s]) if x == "?"]
if open_rows:
    sys.exit(f"Read these replies, and write r, w or n in the file {KEPT.name}: {', '.join(open_rows)}")


def right(grader, side, case, run):
    row = kept["cases"][case]
    verdict = code_check(case, row[side][run])
    if verdict == "unread" and grader != "code":
        return row[grader][side][run] == "r"
    return verdict == "right"


# V[grader][side][case]: ten times True or False.
V = {g: {s: {c: [right(g, s, c, n) for n in range(RUNS)] for c in CASES} for s in SIDES} for g in ("code", "read", "second")}
for case in CASES:
    for side in SIDES:
        for n in range(RUNS):
            unread = code_check(case, kept["cases"][case][side][n]) == "unread"
            assert (kept["cases"][case]["read"][side][n] in "rwn") == unread, f"{side}/{n + 1}/{case}: the reading does not fit the code check"


def mean_score(grader, side):
    return sum(map(sum, V[grader][side].values())) / RUNS


def decide(worse, better, limit):
    """Ship is asked first: a loss that is surely under the limit is allowed, also when it is shown."""
    net, spread = worse - better, sqrt(worse + better)
    return "ship" if net + 2 * spread <= limit + 1e-9 else "stop" if net > 2 * spread else "cant"


def balance(worse, better, limit):
    return {"worse": worse, "better": better, "net": worse - better, "spreads": 2 * sqrt(worse + better), "answer": decide(worse, better, limit)}


def changed(before, after):
    worse = sum(a and not b for a, b in zip(before, after))
    better = sum(b and not a for a, b in zip(before, after))
    return worse, better


def majority(grader, side, runs):
    return [sum(V[grader][side][c][n] for n in runs) * 2 > len(runs) for c in CASES]


def gate_tries(grader, before, after, k, may_lose):
    """The gate over every choice of k runs for each side. Two tests of one prompt take different runs."""
    sets = list(combinations(range(RUNS), k))
    a = {s: majority(grader, before, s) for s in sets}
    b = a if before == after else {s: majority(grader, after, s) for s in sets}
    count, total = {"ship": 0, "stop": 0, "cant": 0}, 0
    for i in sets:
        for j in sets:
            if before == after and set(i) & set(j):
                continue
            count[decide(*changed(a[i], b[j]), may_lose)] += 1
            total += 1
    return {name: n / total for name, n in count.items()}


def flips(grader, side, k):
    """The share of cases whose majority verdict differs between two tests of k runs each."""
    def one(r):
        p = 0
        for h1 in range(max(0, k - (RUNS - r)), min(k, r) + 1):
            for h2 in range(max(0, k - (RUNS - k - r + h1)), min(k, r - h1) + 1):
                if (h1 * 2 > k) != (h2 * 2 > k):
                    p += comb(r, h1) * comb(RUNS - r, k - h1) * comb(r - h1, h2) * comb(RUNS - r - k + h1, k - h2)
        return p / (comb(RUNS, k) * comb(RUNS - k, k))
    return sum(one(sum(V[grader][side][c])) for c in CASES) / len(CASES)


# ---- The rule in a simulation. Each case gets worse with f/2 + d, better with f/2, else it stays. Exact sums.
def outcomes(n, qw, qb):
    for w in range(n + 1):
        for b in range(n - w + 1):
            p = comb(n, w) * comb(n - w, b) * qw ** w * qb ** b * (1 - qw - qb) ** (n - w - b)
            if p > 1e-15:
                yield w, b, p


def sign_p(w, b):
    m, k = w + b, max(w, b)
    return 1.0 if m == 0 else min(1.0, 2 * sum(comb(m, i) for i in range(k, m + 1)) / 2 ** m)


RULES = {
    "no fall": lambda w, b, limit: "ship" if w <= b else "stop",
    "shown fall": lambda w, b, limit: "stop" if w > b and sign_p(w, b) < 0.05 else "ship",
    "three": decide,
}


def simulate(rule, answer, cases, luck, fall, limit=0):
    return sum(p for w, b, p in outcomes(cases, luck / 2 + fall, luck / 2) if RULES[rule](w, b, limit) == answer)


# 23 of 100 cases that move by luck is what our runs show with 3 runs, and 10 in 100 is the lesson's limit.
LUCK = 0.23
SIM = {
    "equalNoFall": simulate("no fall", "stop", 100, LUCK, 0),
    "shownShips": simulate("shown fall", "ship", 50, LUCK, 0.04),
    "cantEqual": simulate("three", "cant", 50, LUCK, 0, 5),
    "stopsEqual": simulate("three", "stop", 100, LUCK, 0, 10),
    "shipsNear": simulate("three", "ship", 100, LUCK, 0.04, 10),
    "shipsFar": simulate("three", "ship", 100, LUCK, 0.10, 10),
    "equalShips10": simulate("three", "ship", 100, LUCK, 0, 10),
    "equalShips5": simulate("three", "ship", 100, LUCK, 0, 5),
    # where the rule is too sure: few cases, and almost none that move by luck
    "tooSure": simulate("three", "ship", 50, 0.02, 0.10, 5),
}
# How clear a fall is at least, when the rule says stop: the chance that luck alone gives it.
STOP_P = max(sum(comb(w + b, k) for k in range(w, w + b + 1)) / 2 ** (w + b) for w in range(1, 80) for b in range(80) if w - b > 2 * sqrt(w + b))


# ---- How many cases until the sign test shows a fall in 8 of 10 tries.
def pmf(n, p):
    return [exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * log(p) + (n - k) * log(1 - p)) for k in range(n + 1)] if p < 1 else [0.0] * n + [1.0]


def fewest_worse(m, cache={}):
    """The smallest count of worse among m changed cases with a two-sided p under 0.05."""
    if m not in cache:
        tail, k = 0.0, m + 1
        while k > 0:
            p = exp(lgamma(m + 1) - lgamma(k) - lgamma(m - k + 2) - m * log(2))
            if 2 * (tail + p) >= 0.05:
                break
            tail, k = tail + p, k - 1
        cache[m] = k
    return cache[m]


def power(n, moved, fall):
    share = (moved + fall) / 2 / moved
    total = 0.0
    for m, pm in enumerate(pmf(n, moved)):
        if pm > 1e-9 and fewest_worse(m) <= m:
            total += pm * sum(pmf(m, share)[fewest_worse(m):])
    return total


def needed(moved, fall):
    n = 10
    while power(n, moved, fall) < 0.8:
        n += 10
    return n


# ---- A must-pass case that is right with probability p in one run.
def two_of_three(p):
    return 3 * p * p - 2 * p ** 3


MUST = {"cases": 20, "right": 0.95, "shaky": 0.9}
# one: one run each. twoOfThree: 3 runs, 1 may fail. strict: 3 runs, none may fail. shakyPasses: one case under the strict rule.
MUST.update(one=MUST["right"] ** 20, twoOfThree=two_of_three(MUST["right"]) ** 20, strict=MUST["right"] ** 60, shakyPasses=MUST["shaky"] ** 3)


# ---- One typical run of each side, and a second try: the next run of each failed case.
def one_run(grader, side, run, tries=1):
    return sum(any(V[grader][side][c][(run + i) % RUNS] for i in range(tries)) for c in CASES)


def retried(grader, side, tries):
    """The mean score when a failed case gets more tries, over every choice of runs."""
    rows = [sum(V[grader][side][c]) for c in CASES]
    return sum(1 - comb(RUNS - r, tries) / comb(RUNS, tries) for r in rows)


TYPICAL = 1
def on_runs(grader, old_runs, new_runs):
    """The balance when a case of each side is right in most of the runs named here."""
    return balance(*changed(majority(grader, "old", old_runs), majority(grader, "new", new_runs)), LIMIT)


def with_tries(grader, tries):
    before = [V[grader]["old"][c][TYPICAL] for c in CASES]
    after = [any(V[grader]["new"][c][TYPICAL + i] for i in range(tries)) for c in CASES]
    return balance(*changed(before, after), LIMIT)


def marks_of(side, case):
    """One letter for each run of a case: r right, w wrong, n no clear answer."""
    row = kept["cases"][case]
    return "".join(row["read"][side][n] if code_check(case, t) == "unread" else code_check(case, t)[0] for n, t in enumerate(row[side]))


def verdicts(side, case):
    marks = marks_of(side, case)
    return {"right": marks.count("r"), "wrong": marks.count("w"), "unclear": marks.count("n")}


def flip_pair():
    """Two runs of the old prompt whose results differ in as many cases as two single runs do on average."""
    usual = round(flips("read", "old", 1) * len(CASES))
    for i, j in combinations(range(RUNS), 2):
        both = [[V["read"]["old"][c][n] for c in CASES] for n in (i, j)]
        if sum(a != b for a, b in zip(*both)) == usual:
            return {"runs": [i + 1, j + 1], "results": both}
    sys.exit("No two runs differ in the usual number of cases.")


def fall_range(grader, draws=10_000):
    """A 95% range for the fall in cases, by drawing the cases again. A fixed seed, so it repeats."""
    gaps = [(sum(V[grader]["old"][c]) - sum(V[grader]["new"][c])) / RUNS for c in CASES]
    draw = random.Random(1)
    totals = sorted(sum(draw.choices(gaps, k=len(gaps))) for _ in range(draws))
    return [totals[int(0.025 * draws)], totals[int(0.975 * draws) - 1]]


# The limit of our runs: 10 in 100 of the cases.
LIMIT = round(len(CASES) * 0.10)
# The money cases are picked after the run, as an example of rules that the old prompt breaks.
MONEY = ["a005", "a006", "a008", "a009", "a021", "a022", "a043", "a100"]
# What the replies of the new prompt for the chair say about the window, for the words of the lesson.
within = [t for t in kept["cases"]["a006"]["new"] if "well within the 30-day window" in t]
by_three = lambda ahead, behind: [c for c in CASES if sum(V["read"][ahead][c]) - sum(V["read"][behind][c]) >= 3]
unread = {s: sum(code_check(c, t) == "unread" for c in CASES for t in kept["cases"][c][s]) for s in SIDES}
marks = {name: {s: "".join(kept["cases"][c][name][s] for c in CASES) for s in SIDES} for name in ("read", "second")}
graded_new = {k: marks["read"]["new"].count(k[0] if k != "unclear" else "n") for k in ("right", "wrong", "unclear")}
pairs = [(a, b) for s in SIDES for a, b in zip(marks["read"][s], marks["second"][s]) if a != "."]
strict_red = 1 - comb(sum(V["read"]["old"]["a006"]), 3) / comb(RUNS, 3)
reply = lambda side, run, case: {"message": asked[case]["message"], "reply": kept["cases"][case][side][run - 1].strip(),
                                 "code": code_check(case, kept["cases"][case][side][run - 1])}

SHOWN.write_text(json.dumps({
    "cases": len(CASES),
    "yesNo": sum(isinstance(kept["cases"][c]["expect"], str) for c in CASES),
    "runs": RUNS,
    "replies": len(CASES) * 2 * RUNS,
    "prompts": kept["prompts"],
    "score": {g: {s: mean_score(g, s) for s in SIDES} for g in V},
    "unread": unread,
    "flips": {s: [flips("read", s, k) for k in (1, 3, 5)] for s in SIDES},
    "gradedNew": graded_new,
    "agreed": {"same": sum(a == b for a, b in pairs), "of": len(pairs)},
    "chair": {s: verdicts(s, "a006") for s in SIDES},
    "chairRuns": {s: marks_of(s, "a006") for s in SIDES},
    "chairPage": (PAGES / f"{asked['a006']['page']}.md").read_text().strip(),
    "within": {"says": len(within), "asksCard": sum("card details" in t for t in within)},
    "pausedPage": (PAGES / f"{asked['a022']['page']}.md").read_text().strip(),
    "flipRuns": flip_pair(),
    # how often "no failed run of 3" is red for the chair with the old prompt, over every choice of 3 runs
    "chairRed": strict_red,
    "better": {"new": len(by_three("new", "old")), "old": len(by_three("old", "new"))},
    "money": {"page": len(MONEY), "right": [sum(V["read"]["old"][c]) for c in MONEY],
              "allRight": sum(all(V["read"]["old"][c]) for c in CASES)},
    "shown": {"card": reply("new", 3, "a006"), "oldChair": reply("old", 1, "a006"),
              "unreadRight": reply("new", 2, "a073"), "passedWrong": reply("old", 1, "a022"), "chairNo": reply("old", 2, "a006")},
    "limit": LIMIT,
    "firstRuns": {g: on_runs(g, range(3), range(3)) for g in ("code", "read")},
    "tries": {g: {"one": with_tries(g, 1), "two": with_tries(g, 2)} for g in ("code", "read")},
    "fallRange": {g: fall_range(g) for g in ("code", "read")},
    "gate": {name: gate_tries(g, a, b, 3, LIMIT) for name, g, a, b in
             (("code", "code", "old", "new"), ("read", "read", "old", "new"), ("same", "read", "old", "old"))},
    "typical": {g: {"old": one_run(g, "old", TYPICAL), "new": one_run(g, "new", TYPICAL),
                    "newAgain": one_run(g, "new", TYPICAL, 2), "oldAgain": one_run(g, "old", TYPICAL, 2)} for g in ("code", "read")},
    "retry": {g: {s: [retried(g, s, t) for t in (1, 2)] for s in SIDES} for g in ("code", "read")},
    "luck": LUCK,
    "sim": SIM,
    "stopP": STOP_P,
    "needed": {"alone": needed(0.04, 0.04), "moving": needed(0.20, 0.04), "seen50": power(50, 0.04, 0.04)},
    "must": MUST,
}, ensure_ascii=False, indent=1) + "\n")

BUILD.write_text(json.dumps({g if g == "code" else "reading": {s: {c: [int(x) for x in V[g][s][c]] for c in CASES} for s in SIDES}
                             for g in ("code", "read")}, separators=(",", ":")) + "\n")

print(f"{len(CASES)} cases, {len(CASES) * 2 * RUNS} replies")
for g in V:
    print(g, "right of 70:", {s: round(mean_score(g, s), 1) for s in SIDES})
print("unread:", unread)
