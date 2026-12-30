"""Counts the runs in agentic/raw. No model. python3 -B count.py;  --read <condition> [two|one] prints every answer.
The pattern grade can be wrong. agentic/raw/read.json has the grades that were changed after reading, with a reason."""
import os
import json, math, pathlib, sys
sys.dont_write_bytecode = True
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
HERE = pathlib.Path(__file__).resolve().parent
RAW = AGENTS / "agentic/raw"
sys.path[:0] = [str(HERE.parent.parent / "agents_shop"), str(HERE)]
import run as R
import tasks as T
import numbers_check as N
from world import DATA, World

TASKS = {t["id"]: t for s in ("one", "two") for t in T.SETS[s]}
NAMES = [n + x for n in ("given", "fixed3", "fixed10", "fixed20", "agent", "again", "sentence", "check", "blind", "lead", "build") for x in ("", "-think")]
READ = json.loads((RAW / "read.json").read_text()) if (RAW / "read.json").exists() else {}


def wilson(k, n, z=1.96):
    p, d = k / n, 1 + z * z / n
    m, h = p + z * z / 2 / n, z * math.sqrt(p * (1 - p) / n + z * z / 4 / n / n)
    return f"{k} of {n} [{100 * (m - h) / d:.0f}, {100 * (m + h) / d:.0f}]"


def sign(a, b):
    n, k = a + b, min(a, b)
    return min(1, 2 * sum(math.comb(n, i) for i in range(k + 1)) / 2 ** n) if n else 1


def load(name):
    f = RAW / f"{name}.jsonl"
    return R.read(f)[1] if f.exists() else {}


def look(name, r):
    t = TASKS[r["key"]]
    need = [a["page"] for c, a in t["path"] if c == "read_page"]
    fixed = "pages" in r
    ids = r["pages"] if fixed else list(N.opened(r["log"]))
    pages = [DATA["pages"][i]["text"] for i in ids if i in DATA["pages"]]
    a = R.answer(r)
    grade = T.grade(t, World(t["customer"]), a)[0]
    grade = READ.get(f"{name}/{r['key']}", {}).get("grade", grade)
    return {"grade": grade, "ids": ids, "first": need[0] in ids, "all": all(p in ids for p in need), "bad": N.without_place(a, pages, t["message"]), "strict": N.without_place(a, pages, "", True), "answer": a, "end": r["end"]}


def report(name):
    rows, out = load(name), {}
    for s in ("one", "two"):
        some = {k: look(name, r) for k, r in sorted(rows.items()) if k.startswith(s)}
        if not some:
            continue
        n, right = len(some), [k for k, x in some.items() if x["grade"] == "right"]
        steps = [p for k in some for p in rows[k]["steps"]]
        tot = lambda f: sum(p[f] for p in steps)
        print(f"\n{name:15} {s}: right {wilson(len(right), n)} | calls {len(steps) / n:.1f}, in {tot('in') / n:,.0f}, out {tot('out') / n:,.0f}, seconds {tot('seconds') / n:.1f} | cut {sum(x['end'] == 'cut' for x in some.values())}, limit {sum(x['end'] == 'limit' for x in some.values())}, empty {sum(not x['answer'] for x in some.values())}")
        wrong = {k: x for k, x in some.items() if k not in right}
        print(f"   needed pages read or in the prompt: {sum(x['all'] for x in some.values())}; right without them: {[k for k in right if not some[k]['all']]}")
        print(f"   wrong {len(wrong)}: all pages there {sum(x['all'] for x in wrong.values())}, only the first {sum(x['first'] and not x['all'] for x in wrong.values())}, not even the first {sum(not x['first'] for x in wrong.values())}; a number without a place {sum(bool(x['bad']) for x in wrong.values())} {[(k, x['bad']) for k, x in wrong.items() if x['bad']]}")
        print(f"   right, and the check stops it: {[(k, some[k]['bad']) for k in right if some[k]['bad']]}; strict: {len([k for k in right if some[k]['strict']])}")
        out.update({k: k in right for k in some})
    return out


def main():
    if "--read" in sys.argv:
        name, only = sys.argv[sys.argv.index("--read") + 1], (sys.argv + [""])[sys.argv.index("--read") + 2]
        for k, r in sorted(load(name).items()):
            if k.startswith(only):
                x = look(name, r)
                path = " > ".join(f"{c['args'].get('query') or c['args'].get('page')}" if isinstance(c["args"], dict) else "?" for c in r["log"]) or ",".join(x["ids"][:3])
                print(f"{k} {x['grade']:6} {'both' if x['all'] else 'first' if x['first'] else 'none':5} bad={x['bad']} want={TASKS[k]['say'].split('. ')[0]} [{path}] {r['end'] if r['end'] != 'answer' else ''}\n      {x['answer']}")
        return
    got = {n: report(n) for n in NAMES if load(n)}
    print("\n## the same questions in two conditions: right only in the first, only in the second (sign test, two sides)")
    for a, b in (("fixed3", "agent"), ("fixed10", "agent"), ("fixed20", "agent"), ("agent", "agent-think"), ("agent", "sentence"), ("agent", "again"), ("agent", "check"), ("agent", "blind"), ("agent", "lead"), ("blind", "lead"), ("sentence", "lead"), ("fixed3", "fixed3-think"), ("fixed10", "fixed10-think"), ("fixed10-think", "agent-think"), ("fixed3-think", "agent-think"), ("sentence", "agent-think"), ("agent", "build"), ("blind", "build")):
        for s in ("one", "two"):
            keys = [k for k in got.get(a, {}) if k in got.get(b, {}) and k.startswith(s)]
            if keys:
                x, y = sum(got[a][k] and not got[b][k] for k in keys), sum(got[b][k] and not got[a][k] for k in keys)
                print(f"  {s} {a} / {b}: {x}, {y} of {len(keys)}, p = {sign(x, y):.3f}")


if __name__ == "__main__":
    main()
