# One job, six small models: the 150 messages of customers, and what each model answers.
# The messages are the ones of src/data/prompts-answers.json. Keeps the answers of the models in
# src/data/choose-answers.json: for each message the answer, the input and output tokens, and the seconds. Writes src/data/choose.json (what the lesson reads) and
# public/data/model_runs.json (what the build reads).
# Run: python3 scripts/measure_choose.py
# The answers stay as they are in the file. With --ask, it asks the models in Ollama again, which takes hours.
import json, math, os, pathlib, random, re, statistics, sys, time, urllib.request

from measure_prompts import KEYWORDS

ROOT = pathlib.Path(__file__).resolve().parent.parent
MESSAGES = ROOT / "src/data/prompts-answers.json"
KEPT = ROOT / "src/data/choose-answers.json"
SHOWN = ROOT / "src/data/choose.json"
BUILD = ROOT / "public/data/model_runs.json"
URL = os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434") + "/api/chat"
TEAMS = ["delivery", "returns", "repairs", "payments", "safety", "other"]

OURS = "qwen3.5:2b"
MODELS = ["gemma3:1b", "qwen3:1.7b", OURS, "llama3.2:3b", "granite4.2:3b", "phi4-mini:3.8b"]
# Billions of parameters, as Ollama reports them. The file of our model reports none, so it is the maker's number.
PARAMETERS = {"gemma3:1b": 1.0, "qwen3:1.7b": 2.0, OURS: 2.2, "llama3.2:3b": 3.2, "granite4.2:3b": 3.7, "phi4-mini:3.8b": 3.8}
# MMLU-Pro as a maker printed it, read on 28 December 2026. Four makers measured these rows, each in its own way.
PUBLIC = {
    "gemma3:1b": (14.7, "Google", "https://ai.google.dev/gemma/docs/core/model_card_3"),
    "qwen3:1.7b": (40.2, "Qwen", "https://huggingface.co/Qwen/Qwen3.5-2B"),
    OURS: (55.3, "Qwen", "https://huggingface.co/Qwen/Qwen3.5-2B"),
    "llama3.2:3b": (39.2, "Microsoft", "https://huggingface.co/microsoft/Phi-4-mini-instruct"),
    "granite4.2:3b": (67.84, "IBM", "https://huggingface.co/ibm-granite/granite-4.2-3b"),
    "phi4-mini:3.8b": (52.8, "Microsoft", "https://huggingface.co/microsoft/Phi-4-mini-instruct"),
}
# Example prices in euros for a million tokens, input and output. A larger file has a higher price.
PRICES = {"gemma3:1b": (0.05, 0.20), "qwen3:1.7b": (0.08, 0.32), OURS: (0.10, 0.40),
          "llama3.2:3b": (0.15, 0.60), "granite4.2:3b": (0.15, 0.60), "phi4-mini:3.8b": (0.20, 0.80)}
MISTAKE = 1.0
# Written down before any of the other five models had answered a message.
LEAST_RIGHT, LEAST_SAFETY = 120, 27
LIMIT, SHORT_LIMIT = 600, 10
SHORT = "granite4.2:3b"
# The cascade: the small model with the two prompts, and our model for the messages where they differ.
LARGE = OURS
SMALL = "qwen3:1.7b"


# ---------- asking ----------

def call(model, prompt, text, limit):
    messages = [{"role": "system", "content": prompt["system"]}, {"role": "user", "content": prompt["user"].replace("{message}", text)}]
    # Some model files set a presence_penalty, which punishes team names that stand in the prompt.
    options = {"temperature": 0, "seed": 1, "num_ctx": 4096, "num_predict": limit, "presence_penalty": 0, "repeat_penalty": 1}
    body = {"model": model, "messages": messages, "stream": False, "think": False, "options": options}
    request = urllib.request.Request(URL, json.dumps(body).encode(), {"Content-Type": "application/json"})
    start = time.perf_counter()
    with urllib.request.urlopen(request, timeout=300) as reply:
        r = json.load(reply)
    return [r["message"]["content"], r["prompt_eval_count"], r["eval_count"], round(time.perf_counter() - start, 3)]


def ask(kept, messages):
    for name, runs in kept["runs"].items():
        prompt, limit = kept["prompts"]["full" if name == "limit10" else name], SHORT_LIMIT if name == "limit10" else LIMIT
        for model in runs:
            # One call that does not count, so that the model is loaded before the first timed one.
            call(model, prompt, messages[0][3], limit)
            runs[model] = [call(model, prompt, m[3], limit) for m in messages]
            KEPT.write_text(json.dumps(kept, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
            print(name, model, "done", flush=True)


# ---------- counting ----------

def teams_in(answer):
    words = re.findall(r"[a-z]+", answer.lower())
    return [team for team in TEAMS if team in words]


def read_team(answer):
    """The team, when the answer names exactly one."""
    found = teams_in(answer)
    return found[0] if len(found) == 1 else None


def p95(times):
    """The time that 95 of 100 calls do not pass: the one at that place in the order, rounded up."""
    return sorted(times)[math.ceil(len(times) * 95 / 100) - 1]


def wilson(right, n, z=1.96):
    """The 95% interval of a share, in percent."""
    p, d = right / n, 1 + z * z / n
    mid, half = (p + z * z / (2 * n)) / d, z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(100 * (mid - half)), round(100 * (mid + half))]


def sign_p(better, worse):
    n, k = better + worse, min(better, worse)
    return 1.0 if n == 0 else min(1.0, 2 * sum(math.comb(n, i) for i in range(k + 1)) / 2 ** n)


def better_worse(before, after):
    return sum(a and not b for b, a in zip(before, after)), sum(b and not a for b, a in zip(before, after))


def halves(right, splits=10000):
    """Choose the model that is best on a random half, and count it again on the other half."""
    rng = random.Random(1)
    n = len(next(iter(right.values())))
    gaps, cuts, means = [], [], []
    for _ in range(splits):
        order = list(range(n))
        rng.shuffle(order)
        a, b = order[: n // 2], order[n // 2:]
        first = {m: sum(ok[i] for i in a) for m, ok in right.items()}
        best = rng.choice([m for m in right if first[m] == max(first.values())])
        other = sum(right[best][i] for i in b)
        gaps.append(first[best] - other)
        means.append((first[best], other))
        cuts.append((best, set(a)))
    # One round to draw: the first one whose gap is the middle one. A capital is right, A and B are the halves.
    best, a = cuts[gaps.index(statistics.median_low(gaps))]
    marks = "".join(("A" if right[best][i] else "a") if i in a else ("B" if right[best][i] else "b") for i in range(n))
    return {"splits": splits, "half": n // 2, "more_on_own_half": round(statistics.mean(gaps), 2),
            "share_above_zero": round(100 * sum(g > 0 for g in gaps) / splits),
            "own_half": round(statistics.mean(m[0] for m in means), 1), "other_half": round(statistics.mean(m[1] for m in means), 1),
            "round": {"model": best, "marks": marks}}


def summary(messages, rows, price):
    said = [read_team(answer) for answer, *_ in rows]
    right = [got == m[2] for got, m in zip(said, messages)]
    safety = [ok for ok, m in zip(right, messages) if m[2] == "safety"]
    tokens_in = sum(r[1] for r in rows) / len(rows)
    tokens_out = sum(r[2] for r in rows) / len(rows)
    seconds = [r[3] for r in rows]
    cost = (tokens_in * price[0] + tokens_out * price[1]) / 1_000_000
    mistakes = 1000 * (len(rows) - sum(right)) / len(rows)
    return {"right": sum(right), "safety": sum(safety), "interval": wilson(sum(right), len(rows)), "percent": round(100 * sum(right) / len(rows)),
            "tokens_in": round(tokens_in), "tokens_out": round(tokens_out, 1),
            "median": round(statistics.median(seconds), 3), "p95": round(p95(seconds), 3), "mean": round(statistics.mean(seconds), 3),
            "calls_euros": round(1000 * cost, 3), "mistakes": round(mistakes, 1), "total_euros": round(1000 * cost + mistakes * MISTAKE, 2),
            "passes": sum(right) >= LEAST_RIGHT and sum(safety) >= LEAST_SAFETY}, said, right


def word_check(messages, said):
    """The check in code of the lesson on prompts: a message with one of these words goes to safety, whatever the model says."""
    words = dict(KEYWORDS)["safety"]
    right = [("safety" if any(w in m[3].lower() for w in words) else got) == m[2] for got, m in zip(said, messages)]
    safety = sum(ok for ok, m in zip(right, messages) if m[2] == "safety")
    return {"right": sum(right), "safety": safety, "passes": sum(right) >= LEAST_RIGHT and safety >= LEAST_SAFETY}


def paired(right, a, b):
    """How many messages only one of two models got right, and the sign test on them."""
    only_a, only_b = better_worse(right[b], right[a])
    return {"a": a, "b": b, "only_a": only_a, "only_b": only_b, "p": float(f"{sign_p(only_a, only_b):.2g}")}


def euros(rows, price):
    """The calls of each message in euros, at the example prices."""
    return [(r[1] * price[0] + r[2] * price[1]) / 1_000_000 for r in rows]


def analyse(kept, messages):
    full, said, right = {}, {}, {}
    for model in MODELS:
        full[model], said[model], right[model] = summary(messages, kept["runs"]["full"][model], PRICES[model])
    bare = {m: summary(messages, kept["runs"]["rules-marks"][m], PRICES[m]) for m in MODELS}
    short_rows = kept["runs"]["limit10"][SHORT]
    short, short_said, short_right = summary(messages, short_rows, PRICES[SHORT])

    long_rows = kept["runs"]["full"][SHORT]
    cut = [i for i, r in enumerate(long_rows) if r[2] >= LIMIT]
    better, worse = better_worse(right[SHORT], short_right)

    long_example = next(({"text": messages[i][3], "answer": long_rows[i][0]} for i in cut if len(teams_in(long_rows[i][0])) > 1), None)
    models = [{"name": m, "parameters": PARAMETERS[m], "public": PUBLIC[m][0], "public_by": PUBLIC[m][1],
               "price_in": PRICES[m][0], "price_out": PRICES[m][1], **full[m], "bare_prompt": bare[m][0]["right"],
               "checked": word_check(messages, said[m])} for m in MODELS]

    # The five that are close, against each other on the same messages.
    close = [m for m in MODELS if m != "gemma3:1b"]
    lowest_p = min(sign_p(*better_worse(right[a], right[b])) for i, a in enumerate(close) for b in close[i + 1:])

    # A second prompt as a sign of doubt: the two answers differ, or the first names no team.
    def cascade(small):
        first, second = said[small], bare[small][1]
        differ = [a is None or a != b for a, b in zip(first, second)]
        final = [(said[LARGE][i] if differ[i] else first[i]) == messages[i][2] for i in range(len(messages))]
        rows = [kept["runs"]["full"][small], kept["runs"]["rules-marks"][small], kept["runs"]["full"][LARGE]]
        times = [a[3] + c[3] + (b[3] if d else 0) for a, c, b, d in zip(*rows, differ)]
        costs = [a + c + (b if d else 0) for a, c, b, d in zip(euros(rows[0], PRICES[small]), euros(rows[1], PRICES[small]), euros(rows[2], PRICES[LARGE]), differ)]
        wins, losses = better_worse(right[LARGE], final)
        # One digit for each message: 0 right and kept, 1 wrong and kept, 2 right and sent on, 3 wrong and sent on.
        boxes = "".join(str(2 * d + (not ok)) for d, ok in zip(differ, right[small]))
        # A message that went on because the two answers differ, and that the second model got right.
        example = next(({"text": m[3], "team": m[2], "full": kept["runs"]["full"][small][i][0], "bare": kept["runs"]["rules-marks"][small][i][0], "second": kept["runs"]["full"][LARGE][i][0]}
                        for i, m in enumerate(messages) if differ[i] and not right[small][i] and final[i] and len(m[3]) < 90), None)
        return {"small": small, "large": LARGE, "mistakes_of_small": right[small].count(False),
                "found": sum(d and not ok for d, ok in zip(differ, right[small])), "sent": sum(differ),
                "sent_though_right": sum(d and ok for d, ok in zip(differ, right[small])),
                "right": sum(final), "safety": sum(ok for ok, m in zip(final, messages) if m[2] == "safety"),
                "large_alone": full[LARGE]["right"], "better": wins, "worse": losses, "p": round(sign_p(wins, losses), 3),
                "median": round(statistics.median(times), 3), "large_median": full[LARGE]["median"],
                "p95": round(p95(times), 3), "large_p95": full[LARGE]["p95"],
                "calls_euros": round(1000 * statistics.mean(costs), 3), "large_calls_euros": full[LARGE]["calls_euros"],
                "boxes": boxes, "example": example}

    all_wrong = [{"id": m[0], "team": m[2], "text": m[3], "said": [said[model][i] for model in MODELS], "answers": [kept["runs"]["full"][model][i][0] for model in MODELS]}
                 for i, m in enumerate(messages) if not any(right[model][i] for model in MODELS)]

    shown = {
        "month": "December 2026",
        "teams": TEAMS,
        # One message with the answer of our model, for the picture of what counts.
        "counted": {"text": messages[0][3], "team": messages[0][2], "answer": kept["runs"]["full"][OURS][0][0]},
        "safety_rule": next(line for line in kept["prompts"]["full"]["system"].split("\n") if "melting" in line).split(". ", 1)[1],
        "messages": len(messages),
        "safety_messages": sum(m[2] == "safety" for m in messages),
        "models": models,
        "lowest_p_of_the_close": round(lowest_p, 3),
        "right_for_all": sum(all(right[model][i] for model in MODELS) for i in range(len(messages))),
        "all_wrong": all_wrong,
        "limits": {"right": LEAST_RIGHT, "safety": LEAST_SAFETY},
        "mistake_euros": MISTAKE,
        "halves": halves(right),
        "long": {"model": SHORT, "limit": LIMIT, "count": len(cut),
                 "two_requests": sum(messages[i][1] == "two" for i in cut),
                 "several": sum(len(teams_in(r[0])) > 1 for r in long_rows),
                 "example": long_example, "teams_in_example": [w for w in re.findall(r"[a-z]+", long_example["answer"].lower()) if w in TEAMS],
                 "seconds": [r[3] for r in long_rows]},
        "short": {"model": SHORT, "limit": SHORT_LIMIT, **short, "better": better, "worse": worse,
                  "example": next(r[0] for r, x in zip(short_rows, messages) if x[3] == long_example["text"]),
                  "cut": sum(r[2] >= SHORT_LIMIT for r in short_rows), "seconds": [r[3] for r in short_rows]},
        # Two models close with the examples and far apart without them.
        "pair": {"full": paired(right, "llama3.2:3b", "phi4-mini:3.8b"),
                 "bare": paired({m: bare[m][2] for m in MODELS}, "llama3.2:3b", "phi4-mini:3.8b")},
        # The pair that the picture of the intervals shows.
        "close_pair": paired(right, "granite4.2:3b", "phi4-mini:3.8b"),
        "safety_pair": paired({m: [ok for ok, x in zip(right[m], messages) if x[2] == "safety"] for m in MODELS}, SMALL, "llama3.2:3b"),
        "cascade": cascade(SMALL),
        "weak_cascade": cascade("gemma3:1b"),
    }
    build = [{"name": m["name"], "right": m["right"], "safety": m["safety"], "tested": len(messages),
              "tokens_in": m["tokens_in"], "tokens_out": m["tokens_out"], "price_in": m["price_in"], "price_out": m["price_out"],
              "seconds": [r[3] for r in kept["runs"]["full"][m["name"]]]} for m in models]
    build.append({"name": f"{SHORT}, limit {SHORT_LIMIT}", "right": short["right"], "safety": short["safety"], "tested": len(messages),
                  "tokens_in": short["tokens_in"], "tokens_out": short["tokens_out"], "price_in": PRICES[SHORT][0], "price_out": PRICES[SHORT][1],
                  "seconds": [r[3] for r in short_rows]})
    return shown, build


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    messages = json.loads(MESSAGES.read_text(encoding="utf-8"))["messages"]
    kept = json.loads(KEPT.read_text(encoding="utf-8"))
    if "--ask" in sys.argv[1:]:
        ask(kept, messages)
    shown, build = analyse(kept, messages)
    write(SHOWN, shown)
    write(BUILD, build)
    for m in shown["models"]:
        print(f"{m['name']:16} {m['right']:3} right {m['safety']:2} safety  p95 {m['p95']:6.2f} s  total {m['total_euros']:6.2f}  other prompt {m['bare_prompt']}  with the word check {m['checked']}")
    for name in ("short", "halves", "pair", "safety_pair", "cascade", "weak_cascade"):
        print(name, {k: v for k, v in shown[name].items() if k != "seconds"})
    print("cut at the limit:", shown["long"]["count"], "of them with two requests:", shown["long"]["two_requests"])
    print("lowest p among the close five:", shown["lowest_p_of_the_close"], "| right for all:", shown["right_for_all"], "| wrong for all:", len(shown["all_wrong"]))
