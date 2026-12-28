# 1,000 apps call one server in the same second. The server answers 100 calls a second and rejects the rest,
# and a rejected call costs it nothing. Three ways to wait, in whole seconds. Writes src/data/fail.json.
# It also runs the same apps against a server that is down at the start, with no limit on tries, and with other waits that all apps share.
# Run: python3 scripts/simulate_herd.py
# It is a model and not a measurement, so it needs no network. A seed fixes the random numbers, so the file is the same on each run.
# The build of the lesson `fail` runs the same model in the browser, and a test compares the two.
import json, math, pathlib, random, statistics

OUT = pathlib.Path(__file__).resolve().parent.parent / "src/data/fail.json"
APPS, CAPACITY, TRIES, LONGEST, SEEDS = 1000, 100, 5, 32, 30
DOWN = 10  # seconds at the start in which the server answers nothing, in the second run
SHARED = ([1, 1, 2, 4], [1, 2, 3, 4])  # other waits that are the same for all apps


def doubled(tried):
    return min(LONGEST, 2 ** (tried - 1))


WAYS = {
    "fixed": lambda tried, chances: 1,
    "doubled": lambda tried, chances: doubled(tried),
    "jitter": lambda tried, chances: max(1, math.ceil(chances.random() * doubled(tried))),
}


def run(wait, tries=TRIES, seed=1, down=0):
    """The calls of each second, and how many apps got an answer. With no limit on tries, `tries` is None."""
    chances = random.Random(seed)
    waiting = {0: [1] * APPS}  # second -> for each app that calls then, the number of its try
    load, served, last, second = [], 0, 0, 0
    while waiting:
        calls = waiting.pop(second, [])
        load.append(len(calls))
        if calls:
            chances.shuffle(calls)
            answered = 0 if second < down else min(CAPACITY, len(calls))
            served += answered
            if answered:
                last = second
            for tried in calls[answered:]:
                if tried != tries:
                    waiting.setdefault(second + wait(tried, chances), []).append(tried + 1)
        second += 1
    return {"served": served, "calls": sum(load), "last": last, "load": load}


def spread(values):
    values = sorted(values)
    return {"low": values[0], "high": values[-1]}


if __name__ == "__main__":
    seeds = range(1, SEEDS + 1)
    served = [run(WAYS["jitter"], seed=seed)["served"] for seed in seeds]
    after_down = [run(WAYS["jitter"], seed=seed, down=DOWN)["served"] for seed in seeds]
    ends = [run(WAYS["jitter"], tries=None, seed=seed)["last"] for seed in seeds]
    short = lambda r: {k: v for k, v in r.items() if k != "load"}
    result = {
        "apps": APPS, "capacity": CAPACITY, "tries": TRIES,
        "ways": {way: run(wait) for way, wait in WAYS.items()},
        "seeds": {"runs": SEEDS, **spread(served)},
        "down": {"seconds": DOWN, "ways": {way: run(wait, down=DOWN) for way, wait in WAYS.items()}, "seeds": spread(after_down)},
        "unlimited": {**{way: short(run(wait, tries=None)) for way, wait in WAYS.items()},
                      "jitter_last": {**spread(ends), "median": statistics.median(ends)}},
        "shared_waits": [{"waits": waits, "served": run(lambda tried, chances: waits[tried - 1])["served"]} for waits in SHARED],
    }
    OUT.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    print(json.dumps(result))
