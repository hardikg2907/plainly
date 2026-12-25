"""The range of each score in the lesson about measuring. The draws are the same as in the reader's code,
so that the reader's program prints the numbers of the lesson. Run: python3 scripts/measure_measure.py"""
import json
from pathlib import Path
from random import Random

ROOT = Path(__file__).resolve().parent.parent
DRAWS, SEED = 10_000, 1


def score_range(marks):
    rng = Random(SEED)
    results = sorted(sum(rng.choices(marks, k=len(marks))) for _ in range(DRAWS))
    cut = int(DRAWS * 0.025)
    n = len(marks)
    counts = [results.count(k) for k in range(n + 1)]
    return {"hits": sum(marks), "n": n, "low": results[cut] / n, "high": results[-1 - cut] / n, "counts": counts}


places = json.loads((ROOT / "public/data/measure_places.json").read_text())
marks = {name: [1 if 0 < p <= 3 else 0 for p in saved] for name, saved in places.items()}
# Two made-up tests with the same score, to show what the number of questions does.
marks["ten"] = [1] * 8 + [0] * 2
marks["hundred"] = [1] * 80 + [0] * 20
ranges = {name: score_range(m) for name, m in marks.items()}
(ROOT / "src/data/measure-ranges.json").write_text(json.dumps({"draws": DRAWS, "seed": SEED, "ranges": ranges}, separators=(",", ":")) + "\n")
for name, r in ranges.items():
    print(f"{name:12s} {r['hits']}/{r['n']}  {100 * r['low']:.1f} to {100 * r['high']:.1f}")
