"""Condition 3 with thinking on only in the step that decides. The 30 messages with an even number. python3 -B decide.py
Runs in turns like measure.py, and uses its stored calls."""
import json, subprocess, sys, time
sys.dont_write_bytecode = True
import measure as M

PATH = M.RAW / "steps-prompt-decide.jsonl"
CALLS = M.RAW / "steps-calls.jsonl"
TASKS = [t for t in M.T.SETS["workflow"] if int(t["id"][-2:]) % 2 == 0]


def inside():
    until, off, on = time.time() + M.CHUNK, M.R.options(False), M.R.options(True)
    if not PATH.exists():
        PATH.write_text(json.dumps({"condition": PATH.stem, "model": M.R.MODEL, "think": "only in decide", "options": off, "options_decide": on, "checks": list(M.CHECKS["prompt"]), "world": M.R.world_hash(), "read": M.READ, "fields": M.FIELDS, "decide": M.DECIDE, "decision": M.DECISION, "reply": M.REPLY}, ensure_ascii=False) + "\n")
    done = M.R.read(PATH)[1]
    for t in TASKS:
        if t["id"] in done:
            continue
        steps, sent, world = [], [], M.W.World(t["customer"], checks=M.CHECKS["prompt"])
        plain, thinks = M.asker(CALLS, off, False, until, steps, sent), M.asker(CALLS, on, True, until, steps, sent)
        try:
            text, note = M.fixed(t["message"], world, "prompt", lambda step, *a: (thinks if step == "decide" else plain)(step, *a))
            r = {"end": "answer", "answer": text, "note": note}
        except M.Cut:
            r = {"end": "cut", "answer": "", "note": {}}
        except M.R.TimeIsUp:
            sys.exit(M.AGAIN)
        grade, why = M.T.grade(t, world, r["answer"])
        with PATH.open("a") as out:
            out.write(json.dumps({"key": t["id"], "customer": t["customer"], "message": t["message"], **r, "steps": steps, "calls": sent, "log": world.log, "changes": M.W.changes(world), "grade": grade, "why": why}, ensure_ascii=False) + "\n")
        print(t["id"], r["end"], [(s["step"], s["out"], s["seconds"]) for s in steps], r["note"].get("decision"), grade, flush=True)


if "--inside" in sys.argv:
    inside()
else:
    while True:
        code = subprocess.run([sys.executable, "-B", __file__, "--inside"]).returncode
        if code != M.AGAIN:
            sys.exit(code)
