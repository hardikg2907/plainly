# Simulated days of graded replies, and what an alarm rule does on them. No model runs, and no real traffic.
# Each graded reply passes with the true chance. A day is one random sample, and every seed is fixed.
# Writes src/data/live.json (what the lesson shows) and public/data/daily_passes.json (what the build reads).
# Run: python3 scripts/measure_live.py   (a few seconds)
import bisect, itertools, json, math, pathlib, random

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOWN = ROOT / "src/data/live.json"
BUILD = ROOT / "public/data/daily_passes.json"

NORMAL, FELL, LESS = 0.9, 0.8, 0.85
SIZES = [20, 50, 100]
FEW = 10
WINDOW, ERRORS = 7, 3
NAIVE = 0.85  # "ring when a day is under 85%": a line that somebody picks by hand
TRIES, QUIET_TRIES, SPAN, CAP = 2000, 500, 90, 20000
# The days of the one try: quiet days, then days after the fall.
BEFORE, AFTER = 30, 30
# A judge that passes 95 of 100 good replies and catches 70 of 100 bad ones. Assumed, not measured.
TPR, TNR = 0.95, 0.70
# A group of 5 in 100 replies falls to 40%, and gets 10 graded replies of its own each day.
GROUP, GROUP_FELL, GROUP_DAILY, GROUP_IN = 0.05, 0.4, 10, 50
# A fixed test of 50 cases, a true fall of 10 points, and 10%, 14% or 20% of the cases that change.
CASES, CASES_FALL, CHANGED = 50, 0.10, [0.10, 0.14, 0.20]
ALPHA = 0.05
_cdf = {}


def draw(rng, n, p):
    """How many of n graded replies pass, when each passes with chance p."""
    key = (n, round(p, 6))
    if key not in _cdf:
        _cdf[key] = list(itertools.accumulate(math.comb(n, k) * p**k * (1 - p) ** (n - k) for k in range(n + 1)))
    return min(n, bisect.bisect_left(_cdf[key], rng.random()))


def error(p, n):
    return math.sqrt(p * (1 - p) / n)


def under(normal, errors=ERRORS):
    return lambda passed, graded: passed / graded < normal - errors * error(normal, graded) - 1e-12


def first_ring(rng, n, window, rings, good, after):
    """The first day on which the rule rings. Good days fill the window before day 1."""
    days = [draw(rng, n, good) for _ in range(window - 1)]
    total = sum(days)
    for day in range(1, CAP + 1):
        days.append(draw(rng, n, after))
        total += days[-1]
        if len(days) > window:
            total -= days[-window - 1]
        if rings(total, n * window):
            return day
    return CAP


def falls(n, window, rings, good, after, seed=1):
    rng = random.Random(seed)
    return sorted(first_ring(rng, n, window, rings, good, after) for _ in range(TRIES))


def quiet(n, window, rings, good, seed=2):
    """The first ring when nothing changed."""
    rng = random.Random(seed)
    return sorted(first_ring(rng, n, window, rings, good, good) for _ in range(QUIET_TRIES))


def middle(days):
    return days[len(days) // 2]


def nine(days):
    """By this day, 9 of 10 tries have rung."""
    return days[int(0.9 * (len(days) - 1))]


def in_span(days):
    """Of 100 quiet spans of 90 days, how many have a ring."""
    return round(100 * sum(d <= SPAN for d in days) / len(days))


def at_most(n, k, p):
    return sum(math.comb(n, i) * p**i * (1 - p) ** (n - i) for i in range(k + 1))


def sign_seen(n, changed, fall):
    """The exact chance that a paired sign test sees the fall: a sum over how many cases change."""
    worse = (changed + fall) / 2 / changed
    seen = 0.0
    for m in range(1, n + 1):
        here = math.comb(n, m) * changed**m * (1 - changed) ** (n - m)
        tail, cut = 0, -1
        for better in range((m + 1) // 2):
            tail += math.comb(m, better)
            if 2 * tail / 2**m < ALPHA:
                cut = better
        if cut >= 0:
            seen += here * sum(math.comb(m, k) * worse**k * (1 - worse) ** (m - k) for k in range(m - cut, m + 1))
    return seen


def judged(good):
    """The share that the judge passes when `good` is the true share."""
    return good * TPR + (1 - good) * (1 - TNR)


def typical(n, rings, ring_day):
    """One try for the pictures and the build. It is picked to be a usual one, and not the first:
    no alarm in the quiet days, and the first alarm after the fall on the middle day of all tries."""
    for seed in itertools.count(1):
        rng = random.Random(seed)
        days = [draw(rng, n, NORMAL) for _ in range(BEFORE)] + [draw(rng, n, FELL) for _ in range(AFTER)]
        rung = [i - BEFORE + 1 for i in range(WINDOW - 1, len(days)) if rings(sum(days[i - WINDOW + 1 : i + 1]), n * WINDOW)]
        if rung and rung[0] == ring_day:
            return days


def main():
    week, day = under(NORMAL), under(NORMAL)
    out = {"normal": NORMAL, "fell": FELL, "less": LESS, "window": WINDOW, "errors": ERRORS, "span": SPAN, "tries": TRIES, "sizes": SIZES}

    naive_chance = {n: at_most(n, math.ceil(NAIVE * n - 1e-9) - 1, NORMAL) for n in SIZES}
    out["naive"] = {
        "line": NAIVE,
        "every": [round(1 / naive_chance[n]) for n in SIZES],
        "chance": [round(naive_chance[n], 3) for n in SIZES],
        "days": [middle(falls(n, 1, lambda k, m: k / m < NAIVE, NORMAL, FELL)) for n in SIZES],
    }

    seven = {n: falls(n, WINDOW, week, NORMAL, FELL) for n in SIZES}
    out["week"] = {
        "days": [middle(seven[n]) for n in SIZES],
        "nine": [nine(seven[n]) for n in SIZES],
        "quiet": [in_span(quiet(n, WINDOW, week, NORMAL)) for n in SIZES],
        "quietTwo": [in_span(quiet(n, WINDOW, under(NORMAL, 2), NORMAL)) for n in SIZES],
        "less": [middle(falls(n, WINDOW, week, NORMAL, LESS)) for n in SIZES],
    }
    # A small stream of its own, such as one language, with 10 graded replies a day.
    out["few"] = {"graded": FEW, "days": middle(falls(FEW, WINDOW, week, NORMAL, FELL))}
    out["day"] = {
        "days": [middle(falls(n, 1, day, NORMAL, FELL)) for n in SIZES],
        "less": [middle(falls(n, 1, day, NORMAL, LESS)) for n in SIZES],
    }

    own = under(judged(NORMAL))
    out["judge"] = {
        "tpr": TPR, "tnr": TNR, "seen": round(judged(NORMAL), 4), "after": round(judged(FELL), 4),
        "days": [middle(falls(n, WINDOW, own, judged(NORMAL), judged(FELL))) for n in SIZES],
        "quiet": [in_span(quiet(n, WINDOW, own, judged(NORMAL))) for n in SIZES],
        # The mistake to show: the line comes from the goal of 90%, while the judge reads 88.5% on a good week.
        "goalQuiet": [in_span(quiet(n, WINDOW, week, judged(NORMAL))) for n in SIZES],
    }

    total = (1 - GROUP) * NORMAL + GROUP * GROUP_FELL
    out["group"] = {
        "share": GROUP, "fell": GROUP_FELL, "total": round(total, 4), "daily": GROUP_IN, "own": GROUP_DAILY,
        "days": middle(falls(GROUP_IN, WINDOW, week, NORMAL, total)),
        "ownDays": middle(falls(GROUP_DAILY, WINDOW, week, NORMAL, GROUP_FELL)),
    }

    seen = [sign_seen(CASES, changed, CASES_FALL) for changed in CHANGED]
    out["cases"] = {"n": CASES, "fall": CASES_FALL, "seen": [round(100 * min(seen)), round(100 * max(seen))]}

    series = typical(SIZES[0], week, middle(seven[SIZES[0]]))
    out["series"] = {"graded": SIZES[0], "quiet": BEFORE, "passed": series}

    SHOWN.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    BUILD.write_text(json.dumps(series) + "\n")
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
