# Simulated A/B tests: how far equal versions differ, what a daily look does, and what counting chats does.
# No model runs, and there are no real users. Every seed is fixed. Shares of "found" are exact sums, not simulated.
# A "winner" is a gap of more than 2 standard errors, in every result here.
# Writes src/data/abtest.json (what the lesson shows) and public/data/one_test.json (what the build reads).
# Run: python3 scripts/measure_abtest.py   (under a minute, Python 3.12 or newer for binomialvariate)
import bisect, hashlib, itertools, json, math, pathlib, random

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOWN = ROOT / "src/data/abtest.json"
BUILD = ROOT / "public/data/one_test.json"

SOLVED, ERRORS = 0.6, 2
DAYS, A_DAY = 20, 205  # new users in each group each day, so 4,100 in each group at the end
GAIN = 0.03
LUCK_SIZES, LUCK_TRIES = [100, 4100], 100_000
PEEK_TRIES = 200_000
# Say values: the share of users who ask about a parcel, and the share solved for each kind.
SALE_USERS, SALE_WEEK, AFTER_WEEK = 1000, 0.5, 0.1
OLD = {"parcel": 0.40, "other": 0.70}
NEW = {"parcel": 0.38, "other": 0.68}
# Chats of one user: how many chats a user has, and how often each count comes.
CHATS, WEIGHTS = [1, 2, 3, 5, 10, 30], [0.5, 0.2, 0.1, 0.1, 0.07, 0.03]
CHAT_USERS, CHAT_TRIES = 1000, 20_000
ALIKE = [0, 0.1, 0.3, 0.6]  # how alike two chats of one user are, as a correlation
SHOWN_ALIKE = 0.1
FEW = 150  # users in each group, when 300 come in all
BIG_NEW = 0.75  # a much better new version, for the few users
SPLIT_AT = 50
HASH_TEST = "reply-prompt"
HASH_USERS = ["ana", "gina"]


def pmf(n, p):
    lg = math.lgamma
    return [math.exp(lg(n + 1) - lg(k + 1) - lg(n - k + 1) + k * math.log(p) + (n - k) * math.log1p(-p)) for k in range(n + 1)]


def drawer(n, p):
    """A fast draw of "how many of n users are solved"."""
    cdf = list(itertools.accumulate(pmf(n, p)))
    return lambda rng: min(n, bisect.bisect_left(cdf, rng.random()))


def error(a, n, b, m):
    """The standard error of the gap between two shares."""
    p, q = a / n, b / m
    return math.sqrt(p * (1 - p) / n + q * (1 - q) / m)


def winner(a, n, b, m):
    return abs(b / m - a / n) > ERRORS * error(a, n, b, m)


def found(n, old, new):
    """The exact share of tests in which the new version wins, with n users in each group."""
    olds, news = pmf(n, old), pmf(n, new)
    above = list(itertools.accumulate(reversed(news)))[::-1] + [0.0]
    total = 0.0
    for a, pa in enumerate(olds):
        if pa < 1e-12:
            continue
        low, high = a, n + 1
        while low < high:
            b = (low + high) // 2
            if (b - a) / n > ERRORS * error(a, n, b, n):
                high = b
            else:
                low = b + 1
        total += pa * above[low]
    return total


def sale():
    def solved(rates, parcel_share):
        parcel = round(SALE_USERS * parcel_share)
        return round(parcel * rates["parcel"]) + round((SALE_USERS - parcel) * rates["other"])
    share = lambda rates, week: round(100 * solved(rates, week) / SALE_USERS)
    return {"sale": {"old": share(OLD, SALE_WEEK), "new": share(NEW, SALE_WEEK)},
            "after": {"old": share(OLD, AFTER_WEEK), "new": share(NEW, AFTER_WEEK)},
            "parcel": [round(100 * SALE_WEEK), round(100 * AFTER_WEEK)]}


def luck():
    """In 95 of 100 tests of two equal versions, the gap is at most this many points."""
    out = {}
    for n in LUCK_SIZES:
        rng, draw = random.Random(1), drawer(n, SOLVED)
        gaps = sorted(abs(draw(rng) - draw(rng)) for _ in range(LUCK_TRIES))
        out[str(n)] = round(100 * gaps[int(0.95 * LUCK_TRIES) - 1] / n, 1)
    return out


def looks(new, seed):
    """For each test: the first day with a winner, or 0, the gap on that day, and the gap and winner on the last day."""
    rng, old_draw, new_draw = random.Random(seed), drawer(A_DAY, SOLVED), drawer(A_DAY, new)
    tests = []
    for _ in range(PEEK_TRIES):
        a = b = 0
        first, at_first = 0, 0.0
        for day in range(1, DAYS + 1):
            a, b, n = a + old_draw(rng), b + new_draw(rng), A_DAY * day
            # The winner rule, without the call: this loop runs 4 million times.
            if not first:
                p, q = a / n, b / n
                if (q - p) ** 2 * n > ERRORS**2 * (p * (1 - p) + q * (1 - q)):
                    first, at_first = day, (b - a) / n
        tests.append((first, at_first, (b - a) / n, winner(a, n, b, n)))
    return tests


def peek():
    equal = looks(SOLVED, 3)
    false = [t for t in equal if t[0]]
    better = looks(SOLVED + GAIN, 4)
    early = [t[1] for t in better if t[0] and t[1] > 0]
    return {
        "once": round(100 * sum(t[3] for t in equal) / PEEK_TRIES, 1),
        "daily": round(100 * len(false) / PEEK_TRIES),
        "gone": round(100 * sum(not t[3] for t in false) / len(false)),
        "gain": {"truth": round(100 * GAIN), "early": round(100 * sum(early) / len(early), 1)},
    }


def chat_categories(alike):
    """(chats of a user, how many needed no person) with the share of users of each kind."""
    cells = []
    for k, weight in zip(CHATS, WEIGHTS):
        for good in range(k + 1):
            if alike:
                total = 1 / alike - 1
                a, b = SOLVED * total, (1 - SOLVED) * total
                beta = lambda x, y: math.lgamma(x) + math.lgamma(y) - math.lgamma(x + y)
                p = math.comb(k, good) * math.exp(beta(a + good, b + k - good) - beta(a, b))
            else:
                p = math.comb(k, good) * SOLVED**good * (1 - SOLVED) ** (k - good)
            cells.append((k, good, weight * p))
    return cells


def chat_group(rng, cells):
    """Solved chats, chats and solved users of one group of users."""
    left, mass, solved, chats, users = CHAT_USERS, 1.0, 0, 0, 0
    for k, good, p in cells:
        count = rng.binomialvariate(left, min(1.0, p / mass)) if left and mass > 0 else 0
        left, mass = left - count, mass - p
        solved, chats, users = solved + good * count, chats + k * count, users + (count if good == k else 0)
    return solved, chats, users


def counting():
    out = {}
    for alike in ALIKE:
        rng, cells = random.Random(2), chat_categories(alike)
        by_chats = by_users = 0
        for _ in range(CHAT_TRIES):
            a, n, au = chat_group(rng, cells)
            b, m, bu = chat_group(rng, cells)
            by_chats += winner(a, n, b, m)
            by_users += winner(au, CHAT_USERS, bu, CHAT_USERS)
        out[alike] = {"chats": round(100 * by_chats / CHAT_TRIES), "users": round(100 * by_users / CHAT_TRIES)}
    return out


def bucket(test, user):
    return int(hashlib.sha256((test + user).encode()).hexdigest(), 16) % 100


def one_test():
    """One run of two equal versions that is picked, out of many, to show a winner on day 3 and none on day 20."""
    for seed in itertools.count(1):
        rng, a, b, rows = random.Random(seed), 0, 0, []
        for day in range(1, DAYS + 1):
            n = A_DAY * day
            a, b = a + rng.binomialvariate(A_DAY, SOLVED), b + rng.binomialvariate(A_DAY, SOLVED)
            rows.append([n, a, b])
        wins = [winner(a, n, b, n) for n, a, b in rows]
        n, a, b = rows[2]
        if wins[2] and not wins[0] and not wins[1] and not wins[DAYS - 1] and b > a:
            return rows


def main():
    rows = one_test()
    days = []
    for day, (n, a, b) in enumerate(rows, 1):
        days.append([day, round(100 * (b - a) / n, 1), round(100 * ERRORS * error(a, n, b, n), 1)])
    last_winner = max(day for day, gap, limit in days if abs(gap) > limit)

    size = 16 * SOLVED * (1 - SOLVED) / GAIN**2

    chats = counting()
    for alike, shares in chats.items():
        print(f"chats of one user alike {alike}: winner counting chats {shares['chats']} of 100, counting users {shares['users']}")

    out = {
        "solved": round(100 * SOLVED),
        "sale": sale(),
        "luck": luck(),
        "chats": {"users": CHAT_USERS, "none": chats[0], "alike": chats[SHOWN_ALIKE]},
        "hash": {"test": HASH_TEST, "split": SPLIT_AT, "users": [{"user": u, "number": bucket(HASH_TEST, u)} for u in HASH_USERS]},
        "size": {"gain": round(100 * GAIN), "each": round(size), "found": round(100 * found(round(size), SOLVED, SOLVED + GAIN))},
        "few": {"each": FEW, "range": round(100 * ERRORS * error(SOLVED * FEW, FEW, SOLVED * FEW, FEW), 1),
                "small": round(100 * found(FEW, SOLVED, SOLVED + GAIN), 1), "big": round(100 * BIG_NEW), "seen": round(100 * found(FEW, SOLVED, BIG_NEW))},
        "peek": {"a_day": A_DAY, "days": DAYS, "tries": PEEK_TRIES, **peek()},
        "run": {"rows": days, "until": last_winner},
    }
    SHOWN.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    BUILD.write_text(json.dumps(rows, separators=(",", ":")) + "\n")
    print(json.dumps({k: v for k, v in out.items() if k != "run"}, indent=1))
    print("one test, day, gap, limit:", days, "a winner until day", last_winner)


if __name__ == "__main__":
    main()
