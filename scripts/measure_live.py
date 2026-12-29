# Simulated days of graded replies, and what an alert rule does on them. No model runs, and no real traffic.
# Each graded reply passes with the true share of its day. A day is one random sample, and every seed is fixed.
# Writes src/data/live.json (what the lesson shows) and public/data/daily_passes.json (what the build reads).
# Run: python3 scripts/measure_live.py   (about a minute, Python 3.12 or newer)
import bisect, itertools, json, math, pathlib, random

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOWN = ROOT / "src/data/live.json"
BUILD = ROOT / "public/data/daily_passes.json"

NORMAL, FELL, LESS = 0.9, 0.8, 0.85
SIZES = [20, 50, 100]
WINDOW, ERRORS = 7, 3
NAIVE = 0.85  # "alert when a day is under 85%": a line that somebody picks by hand
TRIES, SPAN, CAP = 20000, 90, 20000
# The days of the one try: quiet days, then days after the fall.
BEFORE, AFTER = 30, 30
# Real quality that moves between days: how far, and how much of it the next day keeps.
SPREAD, KEEP = 0.02, 0.8
LOWER = 5
# A judge that passes 95 of 100 good replies and catches 70 of 100 bad ones. Assumed, not measured.
TPR, TNR = 0.95, 0.70
# A group of 5 in 100 replies falls to 40%, and gets 10 graded replies of its own each day.
GROUP, GROUP_FELL, GROUP_DAILY, GROUP_IN, GROUPS = 0.05, 0.4, 10, 50, 10
# A fixed test of 50 cases run once, a true fall of 10 points, and the share of cases that change.
CASES, CASES_FALL, CHANGED, CHANGED_HIGH = 50, 0.10, [0.10, 0.14, 0.20], 0.30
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


def line(normal, graded, errors=ERRORS):
    return normal - errors * error(normal, graded)


def under(limit):
    """A rule: the share of the passes is under the limit that `graded` replies get."""
    return lambda passed, graded: passed / graded < limit(graded) - 1e-12


def rule(normal=NORMAL, errors=ERRORS):
    return under(lambda graded: line(normal, graded, errors))


HAND_PICKED = under(lambda graded: NAIVE)


def first_alert(rng, n, window, alerts, good, after, cap):
    """The first day on which the rule alerts. Good days fill the window before day 1."""
    days = [draw(rng, n, good) for _ in range(window - 1)]
    total = sum(days)
    for day in range(1, cap + 1):
        days.append(draw(rng, n, after))
        total += days[-1]
        if len(days) > window:
            total -= days[-window - 1]
        if alerts(total, n * window):
            return day
    return cap + 1


def falls(n, window, alerts, good=NORMAL, after=FELL, seed=1):
    rng = random.Random(seed)
    return sorted(first_alert(rng, n, window, alerts, good, after, CAP) for _ in range(TRIES))


def middle(days):
    return days[len(days) // 2]


def nine(days):
    """By this day, 9 of 10 tries have an alert."""
    return days[int(0.9 * (len(days) - 1))]


def quiet(n, window, alerts, good=NORMAL, seed=2):
    """Of 100 quiet spans of 90 days, how many have an alert."""
    rng = random.Random(seed)
    return round(100 * sum(first_alert(rng, n, window, alerts, good, good, SPAN) <= SPAN for _ in range(TRIES)) / TRIES)


def quiet_both(n, seed=2):
    """The same, when a line for one day and a line for 7 days both watch."""
    rng, alerts, hit = random.Random(seed), rule(), 0
    for _ in range(TRIES):
        days = [draw(rng, n, NORMAL) for _ in range(WINDOW - 1)]
        for _ in range(SPAN):
            days.append(draw(rng, n, NORMAL))
            if alerts(days[-1], n) or alerts(sum(days[-WINDOW:]), n * WINDOW):
                hit += 1
                break
    return round(100 * hit / TRIES)


def quiet_moving(n, errors=ERRORS, seed=3):
    """Nothing is released, but the true share moves a little and stays high or low for some days."""
    rng, hit = random.Random(seed), 0
    limit = line(NORMAL, n * WINDOW, errors) * n * WINDOW
    for _ in range(TRIES):
        moved, days, total = rng.gauss(0, SPREAD), [], 0
        for t in range(WINDOW - 1 + SPAN):
            if t:
                moved = KEEP * moved + math.sqrt(1 - KEEP**2) * rng.gauss(0, SPREAD)
            days.append(rng.binomialvariate(n, min(1, max(0, NORMAL + moved))))
            total += days[-1]
            if len(days) > WINDOW:
                total -= days[-WINDOW - 1]
            if len(days) >= WINDOW and total < limit - 1e-9:
                hit += 1
                break
    return round(100 * hit / TRIES)


def enough(fall):
    """The graded replies a day at which the line of 7 days stands about at the new share."""
    return round(ERRORS**2 * NORMAL * (1 - NORMAL) / fall**2 / WINDOW)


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


def typical(n, alerts, alert_day):
    """One try for the build. It is picked to be a usual one, and not the first:
    no alert in the quiet days, and the first alert after the fall on the middle day of all tries."""
    for seed in itertools.count(1):
        rng = random.Random(seed)
        days = [draw(rng, n, NORMAL) for _ in range(BEFORE)] + [draw(rng, n, FELL) for _ in range(AFTER)]
        rung = [i - BEFORE + 1 for i in range(WINDOW - 1, len(days)) if alerts(sum(days[i - WINDOW + 1 : i + 1]), n * WINDOW)]
        if rung and rung[0] == alert_day:
            return days


def main():
    week = rule()
    out = {"normal": NORMAL, "fell": FELL, "less": LESS, "window": WINDOW, "errors": ERRORS, "span": SPAN, "tries": TRIES, "sizes": SIZES}

    out["naive"] = {"line": NAIVE, "every": round(1 / at_most(SIZES[0], math.ceil(NAIVE * SIZES[0] - 1e-9) - 1, NORMAL)),
                    "chance": round(at_most(SIZES[0], math.ceil(NAIVE * SIZES[0] - 1e-9) - 1, NORMAL), 3)}

    # Four rules on the same size of sample and the same fall: false alarms, and how soon the alert comes.
    small = SIZES[0]
    table = []
    for window, alerts in [(1, HAND_PICKED), (1, week), (WINDOW, week), (WINDOW, rule(errors=2))]:
        days = falls(small, window, alerts)
        table.append({"quiet": quiet(small, window, alerts), "half": middle(days), "nine": nine(days)})
    out["rules"] = table

    seven = {n: falls(n, WINDOW, week) for n in SIZES}
    out["week"] = {"days": [middle(seven[n]) for n in SIZES], "quiet": [quiet(n, WINDOW, week) for n in SIZES]}
    out["small"] = {"week": middle(falls(small, WINDOW, week, after=LESS)), "day": middle(falls(small, 1, week, after=LESS))}
    out["day"] = {"big": middle(falls(SIZES[2], 1, week))}
    out["both"] = {"quiet": quiet_both(small)}

    choose = []
    for fall in [NORMAL - FELL, NORMAL - LESS]:
        n = enough(round(fall, 2))
        days = falls(n, WINDOW, week, after=round(NORMAL - fall, 2))
        choose.append({"graded": n, "half": middle(days), "nine": nine(days)})
    out["choose"] = choose

    out["moving"] = {"spread": SPREAD, "keep": KEEP, "quiet": [quiet_moving(n) for n in SIZES],
                     # A line further down on the same days, to see what moving it down buys.
                     "lowerErrors": LOWER, "lower": [quiet_moving(n, LOWER) for n in SIZES]}

    own = rule(judged(NORMAL))
    out["judge"] = {
        "tpr": TPR, "tnr": TNR, "seen": round(judged(NORMAL), 4), "after": round(judged(FELL), 4),
        "days": middle(falls(SIZES[0], WINDOW, own, judged(NORMAL), judged(FELL))),
        "line": round(line(judged(NORMAL), SIZES[0] * WINDOW), 4),
        "quiet": quiet(SIZES[1], WINDOW, own, judged(NORMAL)),
        # The mistake to show: the line comes from the 90% of a person, while the judge reads 88.5% on a good week.
        "goalQuiet": quiet(SIZES[1], WINDOW, week, judged(NORMAL)),
    }

    total = (1 - GROUP) * NORMAL + GROUP * GROUP_FELL
    hidden = falls(GROUP_IN, WINDOW, week, after=total)
    alone = falls(GROUP_DAILY, WINDOW, week, after=GROUP_FELL)
    one = quiet(GROUP_DAILY, WINDOW, week) / 100
    out["group"] = {
        "share": GROUP, "fell": GROUP_FELL, "total": round(total, 4), "daily": GROUP_IN, "own": GROUP_DAILY,
        "line": round(line(NORMAL, GROUP_IN * WINDOW), 4),
        "days": middle(hidden), "nine": nine(hidden), "ownDays": middle(alone),
        "groups": GROUPS, "groupsQuiet": round(100 * (1 - (1 - one) ** GROUPS)),
    }

    seen = [sign_seen(CASES, changed, CASES_FALL) for changed in CHANGED]
    out["cases"] = {"n": CASES, "fall": CASES_FALL, "seen": [round(100 * min(seen)), round(100 * max(seen))],
                    "seenHigh": round(100 * sign_seen(CASES, CHANGED_HIGH, CASES_FALL))}

    series = typical(small, week, out["week"]["days"][0])
    out["series"] = {"graded": small, "quiet": BEFORE, "passed": series}

    SHOWN.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    BUILD.write_text(json.dumps([[passed, small] for passed in series], separators=(",", ":")) + "\n")
    out["series"] = "..."
    print(json.dumps(out))


if __name__ == "__main__":
    main()
