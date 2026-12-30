"""The second round, under one budget of model seconds. python3 -B measure3.py <job> [<job> …], where a job is name[:think][:chats], for example
    act2-full:0,8,16   act2-plain:think:0,1,2   clear-cutdone:0,1   sum2-plain:think:0,1
Goes on after a stop. Adds up the seconds of all files of this round and stops at BUDGET."""
import argparse, json, subprocess, sys, time, types, urllib.error
sys.dont_write_bytecode = True
import measure as M
import measure2  # replaces the last message of part 3
K, R = M.K, M.R
BUDGET, AGAIN, OVER = 1500, 75, 76
ROUND2 = ["act2-*.jsonl", "clear-full.jsonl", "clear-cutdone.jsonl", "sum2-*.jsonl"]


ask_model = R.chat


def chat(*a, **k):
    """Ollama answers 500 when the model writes a tool call that it can't read. Then the app has no reply: an empty text, and the run ends."""
    start = time.time()
    try:
        return ask_model(*a, **k)
    except urllib.error.HTTPError as e:
        if e.code != 500:
            raise
        return {"role": "assistant", "content": ""}, {"in": 0, "out": 0, "done": "broken call", "seconds": round(time.time() - start, 2)}


R.chat = chat


def used():
    s = 0
    for g in ROUND2:
        for p in M.RAW.glob(g):
            for r in M.read(p.stem).values():
                s += sum(u["seconds"] for u in r["steps"]) if "steps" in r else r["used"]["seconds"]
    return s


def job(text):
    name, *more = text.split(":")
    think = "think" in more
    pick = [m for m in more if m != "think"]
    kind, cond = name.split("-")
    chats = [int(x) for x in pick[0].split(",")] if pick else list(range(10 if kind == "clear" else 24))
    a = types.SimpleNamespace(job={"act2": "act", "sum2": "sum"}.get(kind, kind), name=cond, think=think, only=99, pick="")
    head = json.loads(json.dumps(M.head_of(a)))
    if kind == "act2":
        head["last"] = "second design"
    if kind == "sum2":
        head.update(think=True, options=R.options(tokens=1500))
    keys = [f"{i}/{n}" for i in chats for n in (1, 2)] if kind == "sum2" else [str(i) for i in chats]
    return a, kind, M.RAW / f"{name}{'-think' if think else ''}.jsonl", head, keys


def summarise(a, key, done, head):
    i, n = map(int, key.split("/"))
    old = done[f"{i}/{n - 1}"]["text"] if n > 1 else "none"
    ms = [{"role": "system", "content": M.SUMMARY[a.name]}, {"role": "user", "content": f"Summary so far:\n{old}\n\nNew messages:\n{M.as_text(K.chat(i)[0][n - 1])}"}]
    m, u = R.chat(ms, None, head["options"], True)
    return {"key": key, "sent": ms, "text": m["content"].strip(), "thinking": m.get("thinking", ""), "used": u}


def inside(texts):
    until = time.time() + 75
    for text in texts:
        a, kind, path, head, keys = job(text)
        if not path.exists():
            path.write_text(json.dumps(head, ensure_ascii=False) + "\n", encoding="utf-8")
        assert json.loads(path.read_text().split("\n")[0]) == head, f"{path.name} has other settings"
        done = M.read(path.stem)
        for key in keys:
            if key in done:
                continue
            if used() > BUDGET - 15:
                print("budget used", round(used())); sys.exit(OVER)
            if time.time() > until:
                sys.exit(AGAIN)
            r = summarise(a, key, done, head) if kind == "sum2" else M.play(a, key, head)
            done[key] = r
            with path.open("a", encoding="utf-8") as f:
                f.write(json.dumps(r, ensure_ascii=False) + "\n")
            print(path.stem, key, (r["used"]["seconds"], r["used"]["out"], r["used"]["done"]) if kind == "sum2" else (r["end"], len(r["steps"]), round(sum(s["seconds"] for s in r["steps"]), 1), r["diff"]), "| used", round(used()), flush=True)


if __name__ == "__main__":
    texts = [t for t in sys.argv[1:] if t != "--inside"]
    if "--inside" in sys.argv:
        inside(texts)
    else:
        code, stuck = AGAIN, 0
        while code == AGAIN and stuck < 2:
            before = used()
            code = subprocess.run([sys.executable, "-B", __file__, *texts, "--inside"]).returncode
            stuck = stuck + 1 if used() == before else 0
        print("end, code", code, "used", round(used()))
