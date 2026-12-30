"""One search against an agent that searches, on the sets `one` and `two`. Ollama must be running.

    python3 -B measure.py fixed3 one two            saves after each model call, goes on after a stop
    python3 -B measure.py agent two --think
    python3 -B measure.py agent two --only 3        the first three questions, to take the time
One condition has one file: agentic/raw/<condition>[-think].jsonl. Its first line has the prompt, the tools, the settings and the hash of the world."""
import os
import argparse, json, pathlib, subprocess, sys, time
sys.dont_write_bytecode = True
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
HERE = pathlib.Path(__file__).resolve().parent
WORLD, RAW = HERE.parent.parent / "agents_shop", AGENTS / "agentic/raw"
sys.path[:0] = [str(WORLD), str(HERE)]
import run as R
import tasks as T
import numbers_check as N
from world import DATA, SEARCHING, World, definitions, for_ollama, search, system

CHUNK, AGAIN = 95, 75
TOOLS = "Use the tools to help the customer."
PAGES = "Use the pages below to help the customer."
FORM = "Answer in a few short sentences."
SENTENCE = "When a page names a part, read the page of that part too."
BLIND = "Search further, or say that you could not find the answer."
FIXED = {"given": 0, "fixed3": 3, "fixed10": 10, "fixed20": 20}
LOOP = ("agent", "sentence", "again")
AFTER = ("check", "blind", "lead", "build")
LEAD = "A check of your answer: a page that you read names {0}, and you opened no page about {0}. Search further, or say that you could not find the answer."


def build_code():
    """The finished build: the given code and all parts. Its functions make every decision of the condition `build`."""
    here, b = HERE / "build", {}
    b["STORED"] = (here / "stored.json").read_text()
    exec((here / "build.py").read_text(), b)
    site = {"pages": json.loads((here / "data.json").read_text())["pages"]}
    exec(b["GIVEN"], site)
    exec("\n".join(p["code"].replace("___", p["fill"]) for p in b["PARTS"]), site)
    return site


def finding(site, log, answer, question):
    """What the build says about this answer, with the list `opened` as the build's own run_tool makes it."""
    opened = []
    for c in log:
        assert site["run_tool"](c["tool"], c["args"], opened) == c["result"]
    return site["note_of"](site["not_read"](opened), site["no_ground"](answer or site["NOT_FOUND"], opened, question))


def system_of(name):
    text = system()
    assert text.count(TOOLS) == 1 and text.count(FORM) == 1
    if name in FIXED:
        return text.replace(TOOLS, PAGES)
    return text.replace(FORM, f"{FORM} {SENTENCE}") if name == "sentence" else text


def pages_of(name, t):
    if name == "given":
        return [a["page"] for c, a in t["path"] if c == "read_page"]
    return search(t["message"], FIXED[name])


def start(name, t):
    user = t["message"]
    if name in FIXED:
        user = "Pages:\n\n" + "\n\n".join(DATA["pages"][p]["text"] for p in pages_of(name, t)) + "\n\nQuestion of the customer: " + t["message"]
    return [{"role": "system", "content": system_of(name)}, {"role": "user", "content": user}]


def head_of(name, think):
    after = {"check": N.SENTENCE, "blind": BLIND, "lead": LEAD, "build": "the note_of of build/build.py; most = 1"}.get(name, "")
    return {"condition": name, "model": R.MODEL, "think": think, "options": R.options(think), "limit": 1 if name in FIXED else 10, "system": system_of(name), "tools": [] if name in FIXED else definitions(SEARCHING), "after": after, "world": R.world_hash()}


def one(name, t, think, head, half, save, until, before):
    world, opts = World(t["customer"]), head["options"]
    if name in FIXED:
        if time.time() > until:
            raise R.TimeIsUp
        m, used = R.chat(start(name, t), None, opts, think)
        return {"pages": pages_of(name, t), "messages": start(name, t) + [m], "steps": [used], "end": "cut" if used["done"] == "length" else "answer"}, world
    first = start(name, t)
    if name in AFTER:
        # Go on from the stored run of `agent`: the same messages and the same shop.
        old = before[t["id"]]
        for c in old["log"]:
            world.run(c["tool"], c["args"])
        if name == "build":
            site = build_code()
            note = finding(site, old["log"], R.answer(old), t["message"])
            if site["next_step"](note, 0, 1) == "send":
                return {"messages": old["messages"], "steps": [], "end": old["end"], "note": "", "second": "", "sent": R.answer(old) or site["NOT_FOUND"]}, world
            if half:
                world = World(t["customer"])
            r = R.agent(old["messages"] + [{"role": "user", "content": note}], for_ollama(head["tools"]), world, opts, think, 10, half, save, until)
            second = finding(site, world.log, R.answer(r), t["message"])
            sent = (R.answer(r) or site["NOT_FOUND"]) if site["next_step"](second, 1, 1) == "send" else site["NOT_FOUND"]
            return {**r, "note": note, "second": second, "sent": sent}, world
        pages = N.opened(old["log"]).values()
        bad = N.open_leads(pages) if name == "lead" else N.without_place(R.answer(old), pages, t["message"])
        if name != "blind" and not bad:
            return {"messages": old["messages"], "steps": [], "end": "passed", "bad": []}, world
        text = head["after"].format(", ".join(bad)) if name != "blind" else BLIND
        first = old["messages"] + [{"role": "user", "content": text}]
        if half:  # R.agent plays the saved calls again, so it needs a fresh shop
            world = World(t["customer"])
        r = R.agent(first, for_ollama(head["tools"]), world, opts, think, 10, half, save, until)
        return {**r, "bad": bad}, world
    return R.agent(first, for_ollama(head["tools"]), world, opts, think, 10, half, save, until), world


def inside(name, think, todo, path, head):
    until, part = time.time() + CHUNK, path.with_suffix(".part.json")
    if not path.exists():
        path.write_text(json.dumps(head, ensure_ascii=False) + "\n", encoding="utf-8")
    done = R.read(path)[1]
    before = R.read(RAW / f"agent{'-think' if think else ''}.jsonl")[1] if name in AFTER else {}
    for t in todo:
        if t["id"] in done:
            continue
        half = json.loads(part.read_text(encoding="utf-8")) if part.exists() else {}

        def save(state):
            other = part.with_suffix(".tmp")
            other.write_text(json.dumps({"key": t["id"], **state}, ensure_ascii=False), encoding="utf-8")
            other.replace(part)

        try:
            r, world = one(name, t, think, head, half if half.get("key") == t["id"] else None, save, until, before)
        except R.TimeIsUp:
            sys.exit(AGAIN)
        grade, why = T.grade(t, world, R.answer(r))
        with path.open("a", encoding="utf-8") as f:
            f.write(json.dumps({"key": t["id"], "customer": t["customer"], "message": t["message"], **r, "log": world.log, "grade": grade, "why": why}, ensure_ascii=False) + "\n")
        part.unlink(missing_ok=True)
        print(t["id"], grade, len(r["steps"]), "calls", flush=True)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("name", choices=[*FIXED, *LOOP, *AFTER])
    p.add_argument("sets", nargs="+", choices=("one", "two"))
    p.add_argument("--think", action="store_true")
    p.add_argument("--only", type=int, default=30)
    p.add_argument("--pick", default="", help="ids with a comma between them")
    p.add_argument("--inside", action="store_true")
    a = p.parse_args()
    if not (WORLD / "FROZEN").exists():
        sys.exit("the world is not frozen")
    path, head = RAW / f"{a.name}{'-think' if a.think else ''}.jsonl", head_of(a.name, a.think)
    todo = [t for s in a.sets for t in T.SETS[s][:a.only] if not a.pick or t["id"] in a.pick.split(",")]
    old = R.read(path)[0]
    if old and old != head:
        sys.exit(f"{path.name} has other settings")
    if a.inside:
        return inside(a.name, a.think, todo, path, head)
    stuck = 0
    while any(t["id"] not in R.read(path)[1] for t in todo):
        size = lambda: sum(f.stat().st_mtime for f in RAW.glob(path.stem + ".*"))
        before = size()
        code = subprocess.run([sys.executable, "-B", str(pathlib.Path(__file__).resolve()), *sys.argv[1:], "--inside"]).returncode
        if code not in (0, AGAIN):
            sys.exit(f"stopped with code {code}. Start it again to go on.")
        stuck = stuck + 1 if size() == before else 0
        if stuck == 2:
            sys.exit("two turns without a new answer")


if __name__ == "__main__":
    main()
