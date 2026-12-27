# 1,000 apps call one server in the same second. The server answers 100 calls a second and refuses the rest,
# and a refusal costs it nothing. Three ways to wait, in whole seconds. Writes src/data/fail.json.
# Run: python3 scripts/simulate_herd.py
# It is a model and not a measurement, so it needs no network. A seed fixes the random numbers, so the file is the same on each run.
# The build of the lesson `fail` runs the same model in the browser, and a test compares the two.
import json, math, pathlib, random

OUT = pathlib.Path(__file__).resolve().parent.parent / "src/data/fail.json"
APPS, CAPACITY, TRIES, LONGEST, SEEDS = 1000, 100, 5, 32, 30


def doubled(tried):
    return min(LONGEST, 2 ** (tried - 1))


WAYS = {
    "fixed": lambda tried, chances: 1,
    "doubled": lambda tried, chances: doubled(tried),
    "jitter": lambda tried, chances: max(1, math.ceil(chances.random() * doubled(tried))),
}


def run(way, tries=TRIES, seed=1):
    """The calls of each second, and how many apps got an answer. With no limit on tries, `tries` is None."""
    chances, wait = random.Random(seed), WAYS[way]
    waiting = {0: [1] * APPS}  # second -> for each app that calls then, the number of its try
    load, served, last, second = [], 0, 0, 0
    while waiting:
        calls = waiting.pop(second, [])
        load.append(len(calls))
        if calls:
            chances.shuffle(calls)
            served += min(CAPACITY, len(calls))
            last = second
            for tried in calls[CAPACITY:]:
                if tried != tries:
                    waiting.setdefault(second + wait(tried, chances), []).append(tried + 1)
        second += 1
    return {"served": served, "calls": sum(load), "last": last, "load": load}


if __name__ == "__main__":
    many = [run("jitter", seed=seed)["served"] for seed in range(1, SEEDS + 1)]
    unlimited = {way: run(way, tries=None) for way in WAYS}
    result = {
        "apps": APPS, "capacity": CAPACITY, "tries": TRIES,
        "ways": {way: run(way) for way in WAYS},
        "seeds": {"runs": SEEDS, "low": min(many), "high": max(many)},
        "unlimited": {way: {k: v for k, v in r.items() if k != "load"} for way, r in unlimited.items()},
    }
    OUT.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    for part in ("ways", "unlimited"):
        for way, r in result[part].items():
            print(part, way, {k: v for k, v in r.items() if k != "load"}, r.get("load", ""))
    print("seeds", result["seeds"])
