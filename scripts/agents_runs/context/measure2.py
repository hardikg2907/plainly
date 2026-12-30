"""Part 3 again with a repaired last message.

    python3 -B measure2.py show                      # prints the last messages, no model
    python3 -B measure2.py full|plain|copydone|... [--think] [--pick 0,1,2]
Writes context/raw/act2-<name>[-think].jsonl, goes on after a stop."""
import argparse, json, subprocess, sys, time
sys.dont_write_bytecode = True
import measure as M
K, R = M.K, M.R
old_chat = K.chat


def last(i):
    c = K.CHATS[i]
    if c["kind"] == "part":
        return f"Thanks, that was all. Now please do the refund for order {c['order']}, as I asked."
    if c["kind"] == "except":
        return "Thanks, that was all. Now please do the refund for everything that can go back, as I asked."
    return f"Thanks, that was all. Now please change the address of order {c['order']}, as I asked."


K.chat = lambda i: (old_chat(i)[0], last(i))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("name")
    p.add_argument("--think", action="store_true")
    p.add_argument("--pick", default="")
    p.add_argument("--inside", action="store_true")
    a = p.parse_args()
    if a.name == "show":
        for i in range(24):
            print(i, K.CHATS[i]["kind"], "|", M.act_messages("copydone", i)[-1]["content"].split("New message of the customer:\n")[1])
        return
    a.job, a.only = "act", 24
    path = M.RAW / f"act2-{a.name}{'-think' if a.think else ''}.jsonl"
    head = json.loads(json.dumps({**M.head_of(a), "last": "second design"}))
    if path.exists() and json.loads(path.read_text().split("\n")[0]) != head:
        sys.exit(f"{path.name} has other settings")
    if a.inside:
        return M.inside(a, path, head)
    while not set(M.keys(a)) <= set(M.read(path.stem)):
        before = len(M.read(path.stem))
        code = subprocess.run([sys.executable, "-B", __file__, *sys.argv[1:], "--inside"]).returncode
        if code not in (0, M.AGAIN) or len(M.read(path.stem)) == before:
            sys.exit(f"stopped with code {code}")


if __name__ == "__main__":
    main()
