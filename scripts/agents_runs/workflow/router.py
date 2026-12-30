"""Condition 5: a router in front. One wish goes through the fixed steps, and everything else to the free agent with the rule in code.
    python3 -B router.py --own      our own messages, to try the prompt
    python3 -B router.py --more [--full]   version 1, only the reading step, or all steps
    python3 -B router.py            version 2, the 60 messages. It needs workflow/raw/agent-code.jsonl
Runs in turns like measure.py, and uses its stored calls."""
import json, subprocess, sys, time
sys.dont_write_bytecode = True
import measure as M
from own import MORE, OWN

READ = M.READ.replace("\nkind: ", "\nwishes: each wish and each question of the customer, in a few words, one entry for each.\nkind: ", 1)
FIELDS = {**M.FIELDS, "properties": {"wishes": {"type": "array", "items": {"type": "string"}}, **M.FIELDS["properties"]}, "required": ["wishes"] + M.FIELDS["required"]}
if "--more" in sys.argv:  # version 1, only the reading step
    READ = M.READ + "\nmore: true when the message holds a second wish or another question, else false."
    FIELDS = {**M.FIELDS, "properties": {**M.FIELDS["properties"], "more": {"type": "boolean"}}, "required": M.FIELDS["required"] + ["more"]}
own, is_inside = "--own" in sys.argv, "--inside" in sys.argv
READ_ONLY = own or ("--more" in sys.argv and "--full" not in sys.argv)
PATH = M.RAW / ("own-router-code.jsonl" if own else ("router-more-full.jsonl" if "--full" in sys.argv else "router-more.jsonl") if "--more" in sys.argv else "router-code.jsonl")
TASKS = [{"id": i, "customer": c, "message": m} for i, c, m, _ in OWN + MORE] if own else M.T.SETS["workflow"]


def inside():
    until, opts = time.time() + M.CHUNK, M.R.options(False)
    if not PATH.exists():
        PATH.write_text(json.dumps({"condition": PATH.stem, "model": M.R.MODEL, "think": False, "options": opts, "checks": list(M.W.CHECKS), "world": M.R.world_hash(), "read": READ, "fields": FIELDS, "reply": M.REPLY, "agent": "raw/agent-code.jsonl"}, ensure_ascii=False) + "\n")
    done, agent = M.R.read(PATH)[1], {} if READ_ONLY else M.R.read(M.RAW / "agent-code.jsonl")[1]
    for t in TASKS:
        if t["id"] in done:
            continue
        steps, sent, world = [], [], M.W.World(t["customer"])
        ask = M.asker(M.RAW / f"{'own-' if own else ''}steps-calls.jsonl", opts, False, until, steps, sent)
        try:
            f = ask("read", READ, t["message"], FIELDS)
            if READ_ONLY:
                r = {"answer": "", "end": "answer", "note": {"fields": f}}
            elif f.get("more") or len(f.get("wishes", [1])) != 1:
                a = agent[t["id"]]
                for c in a["log"]:
                    world.run(c["tool"], c["args"])
                steps += a["steps"]
                r = {"answer": a["answer"], "end": a["end"], "note": {"fields": f, "to": "agent"}}
            else:
                only = {k: v for k, v in f.items() if k not in ("wishes", "more")}
                text, note = M.fixed(t["message"], world, "code", lambda step, s, u, fmt=None: only if step == "read" else ask(step, s, u, fmt))
                r = {"answer": text, "end": "answer", "note": {**note, "fields": f, "to": "steps"}}
        except M.R.TimeIsUp:
            sys.exit(M.AGAIN)
        except M.Cut:
            r = {"answer": "", "end": "cut", "note": {}}
        grade, why = M.T.grade(t, world, r["answer"]) if "want" in t and not READ_ONLY else ("", [])
        with PATH.open("a") as out:
            out.write(json.dumps({"key": t["id"], "customer": t["customer"], "message": t["message"], **r, "steps": steps, "calls": sent, "log": world.log, "changes": M.W.changes(world), "grade": grade, "why": why}, ensure_ascii=False) + "\n")
        print(t["id"], json.dumps(r["note"].get("fields")), r["note"].get("to"), grade, flush=True)


if is_inside:
    inside()
else:
    while True:
        code = subprocess.run([sys.executable, "-B", __file__, *sys.argv[1:], "--inside"]).returncode
        if code != M.AGAIN:
            sys.exit(code)
