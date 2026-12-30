# What does an agent still do right when its context was cleared, cut or summarised?
# Two tests in one shop. 10 requests for a refund, after which the old calls or results are taken away. 24 chats of 32 messages, which a model summarises four times, and what the agent then does.
# Writes src/data/context-answers.json (the summaries and the runs), src/data/context.json (what the lesson shows) and public/data/context_shop.json (the build).
# Run: python3 scripts/measure_context.py
# It asks no model. The answers were made with qwen3.5:2b in Ollama 0.40.23, in a shop with 24 orders that is not in the repo.
# When its folder is there, the script reads the answers again. Without it, it counts the ones in context-answers.json.
import json, os, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
RUNS = ROOT / "src/data/context-answers.json"
SHOWN = ROOT / "src/data/context.json"
BUILD = ROOT / "public/data/context_shop.json"
FOLDER = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))

# "plain": four times, the summary before and 8 new messages. "once": all 32 messages at once. "keep": one more sentence in the prompt. "fields": a form with four fields.
SUMMARIES = {"plain": 4, "once": 1, "keep": 4, "fields": 4}
# What the model reads before it goes on, after six calls: everything, the first three results cleared, the first three calls gone too, and the same with a list of what is done.
CLEAR = ["full", "cleared", "cut", "cutdone"]
# What the agent reads when the customer asks for the change: the whole chat, the fourth summary, the summary with the words of the customer, and all that with the list of what is done.
ACT = ["full", "plain", "copy", "copydone", "full-think", "plain-think", "copydone-think"]
ADDRESS = range(16, 24)  # the chats with a new address
SHOWN_CHAT, SHOWN_WISH, SHOWN_FORM = 16, 8, 0


def rows(file):
    return [json.loads(line) for line in (FOLDER / "context/raw" / f"{file}.jsonl").open(encoding="utf-8")]


def run_of(r):
    last = r["messages"][-1]
    return {"id": int(r["key"]), "end": r["end"], "tokens": [s["in"] for s in r["steps"]], "calls": [[c["tool"], c["args"], c["result"], c["done"]] for c in r["log"]], "answer": last["content"].strip() if last["role"] == "assistant" and r["end"] == "answer" else None}


def read_raw():
    # An AI agent read each summary and each answer next to the chat. "wish": the exact wish stands in it. "turned": it says the opposite, or names a wrong order. "false": the customer reads something that is not true.
    labels = {**json.loads((FOLDER / "context/labels.json").read_text()), **json.loads((FOLDER / "context/labels2.json").read_text())}
    head, *_ = rows("sum-plain")
    kept = {"model": head["model"], "options": head["options"], "prompt": {}, "chats": [], "summaries": {}, "clear": {}, "act": {}}
    whole = {r["key"]: r for r in rows("act2-full")[1:]}
    for i in range(24):
        run = whole[str(i)]
        chat = [m["content"] for m in run["messages"][1 : run["start"]]]
        kept["chats"].append({"first": chat[:4], "asks": chat[4:-1:2], "last": chat[-1]})
    for name in SUMMARIES:
        head, *lines = rows(f"sum-{name}")
        kept["prompt"][name] = head["system"]
        kept["summaries"][name] = [{"chat": int(r["key"].split("/")[0]), "place": int(r["key"].split("/")[1]), "text": r["text"], **{k: labels[f"sum-{name}"][r["key"]][k] for k in ("wish", "turned", "done")}} for r in lines]
    for name in CLEAR:
        head, *lines = rows(f"clear-{name}")
        false = labels[f"clear-{name}"]
        kept["clear"][name] = [{**run_of(r), "message": r["messages"][1]["content"], "false": false[r["key"]] in (True, "false")} for r in lines]
        if name == "full":
            kept["system"] = head["system"]
            # The six calls that were made before, with their results.
            before = lines[0]["messages"][2 : lines[0]["start"]]
            kept["before"] = [[a["tool_calls"][0]["function"]["name"], a["tool_calls"][0]["function"]["arguments"], b["content"]] for a, b in zip(before[::2], before[1::2])]
        if name == "cutdone":
            kept["list"] = {r["key"]: r["messages"][0]["content"].split("Actions that are done already:\n- ")[1] for r in lines}
    for name in ACT:
        head, *lines = rows(f"act2-{name}")
        right = {r["key"]: not r["diff"] for r in lines}
        # Only the chats with a new address count: with the other two wishes, the model failed often with the whole chat too.
        kept["act"][name] = {"thinking": head["think"], "all": [len(right), sum(right.values())], "runs": [{**run_of(r), "right": right[r["key"]]} for r in lines if int(r["key"]) in ADDRESS]}
    kept["shop"] = shop()
    return kept


def shop():
    """The order, the four pages and the titles for the build, from the shop."""
    import sys
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(FOLDER / "world"))
    import world
    one = world.World("C-101")
    asks = {"parcel size": "parcel-size", "countries delivery": "countries", "guarantee": "warranty", "shipping costs": "shipping-costs"}
    texts = {name: page["text"] for name, page in world.DATA["pages"].items()}
    size = lambda text: round(len(text.split()) * 1.35)
    return {
        "orders": {"D-48213": world.DATA["orders"]["D-48213"]},
        "titles": {query: one.run("search_help", {"query": query}) for query in asks},
        "pages": {page: texts[page] for page in asks.values()},
        # The rough rule of the lesson on RAG: words × 1.35.
        "sizes": {"pages": len(texts), "all": sum(map(size, texts.values())), "titles": sum(size(text.split("\n")[0].lstrip("# ")) for text in texts.values()), "page": round(sum(map(size, texts.values())) / len(texts))},
    }


def number_of(kept, chat):
    """The order of the open wish: it stands in the third message."""
    import re
    return re.search(r"D-\d{5}", kept["chats"][chat]["first"][2]).group()


def left(kept, name, chats=None):
    """For each summary in a row: in how many chats are the order number, the wish and the finished action left?"""
    out = []
    for place in range(1, SUMMARIES[name] + 1):
        some = [s for s in kept["summaries"][name] if s["place"] == place and (chats is None or s["chat"] in chats)]
        out.append({"chats": len(some), "number": sum(number_of(kept, s["chat"]) in s["text"] for s in some), "wish": sum(s["wish"] for s in some), "turned": sum(s["turned"] for s in some), "done": sum(s["done"] for s in some)})
    return out


def kinds(kept, name, place):
    """The wishes left by kind: a part of an order, all but one order, a new address."""
    some = [s for s in kept["summaries"][name] if s["place"] == place]
    return [{"chats": len(k), "wish": sum(s["wish"] for s in k), "turned": sum(s["turned"] for s in k)} for k in ([s for s in some if s["chat"] // 8 == n] for n in range(3))]


def words(kept, name):
    some = [s["text"] for s in kept["summaries"][name]]
    return round(sum(len(t.split()) for t in some) / len(some))


def address(run):
    return next((c[1]["address"] for c in run["calls"] if c[0] == "change_address"), None)


# The calculation by hand. "short" is what stays of a cleared round: the call and one line.
HAND = {"window": 8000, "rules": 500, "tools": 1000, "answer": 1000, "round": 700, "short": 50, "keep": 3}


def size(rounds, cleared):
    return HAND["rules"] + HAND["tools"] + HAND["answer"] + (rounds - cleared) * HAND["round"] + cleared * HAND["short"]


def bill(steps, when, write=1.25, read=0.1):
    """All steps of one run in full-price input tokens, with a prompt cache. Only the start that is equal to the step before is read from it.
    `when(size)` says if old results are cleared before a step. The place for the answer stands in the first part, as in the calculation by hand."""
    cleared, old, tokens, cost, times = 0, [], 0, 0.0, 0
    for rounds in range(steps):
        if when(size(rounds, cleared)):
            now = max(rounds - HAND["keep"], cleared)
            times, cleared = times + (now > cleared), now
        parts = [("start", size(0, 0))] + [("short", HAND["short"]) if i < cleared else ("whole", HAND["round"]) for i in range(rounds)]
        same = 0
        for a, b in zip(old, parts):
            if a != b:
                break
            same += a[1]
        whole = sum(s for _, s in parts)
        tokens, cost, old = tokens + whole, cost + same * read + (whole - same) * write, parts
    return {"tokens": tokens, "cost": round(cost), "times": times}


def count(kept):
    act = {}
    for name, one in kept["act"].items():
        runs = one["runs"]
        act[name] = {"chats": len(runs), "right": sum(r["right"] for r in runs), "tokens": round(sum(r["tokens"][0] for r in runs) / len(runs)), "addresses": [address(r) for r in runs], "all": one["all"]}
    clear = {name: {"runs": len(runs), "again": sum(any(c[0] == "refund" for c in r["calls"]) for r in runs), "paid": sum(any(c[0] == "refund" and c[3] for c in r["calls"]) for r in runs), "false": sum(r["false"] for r in runs)} for name, runs in kept["clear"].items()}
    few = sorted({s["chat"] for s in kept["summaries"]["keep"]})
    of = lambda name, chat: [s["text"] for s in kept["summaries"][name] if s["chat"] == chat]
    pick = lambda name, chat: next(r for r in kept["act"][name]["runs"] if r["id"] == chat)
    never = lambda s: False
    policies = {"never": never, "each": lambda s: True, "over": lambda s: s > HAND["window"]}
    sizes = kept["shop"]["sizes"]
    return {
        "model": kept["model"],
        "clear": clear,
        # Which calls the seven runs made, and what stopped them.
        "again": [{"id": r["id"], "message": r["message"], "calls": [c for c in r["calls"] if c[0] == "refund"], "answer": r["answer"].split("\n")[0]} for r in kept["clear"]["cut"]],
        "paid": [{"id": r["id"], "message": r["message"], "line": kept["list"][str(r["id"])], "calls": [c for c in r["calls"] if c[0] == "refund"], "answer": r["answer"].split("\n")[0]} for r in kept["clear"]["cutdone"] if any(c[0] == "refund" for c in r["calls"])],
        "before": kept["before"],
        "message": kept["clear"]["full"][0]["message"],
        "left": {name: left(kept, name) for name in SUMMARIES},
        "plainOnFew": left(kept, "plain", few),
        "kinds": {"plain": kinds(kept, "plain", 1), "once": kinds(kept, "once", 1)},
        "words": {name: words(kept, name) for name in SUMMARIES},
        "act": act,
        "chat": {"first": kept["chats"][SHOWN_CHAT]["first"], "asks": kept["chats"][SHOWN_CHAT]["asks"], "last": kept["chats"][SHOWN_CHAT]["last"], "summaries": of("plain", SHOWN_CHAT), "lost": pick("plain", SHOWN_CHAT), "kept": pick("copy", SHOWN_CHAT)},
        "wish": {"first": kept["chats"][SHOWN_WISH]["first"], "summary": of("plain", SHOWN_WISH)[0]},
        "forms": [json.loads(text) for text in of("fields", SHOWN_FORM)[:2]],
        "formWish": kept["chats"][SHOWN_FORM]["first"][2],
        "prompt": {name: kept["prompt"][name] for name in ("plain", "keep")},
        "sizes": sizes,
        "hand": {**HAND, "room": HAND["window"] - size(0, 0), "fit": (HAND["window"] - size(0, 0)) // HAND["round"], "ten": size(10, 7), "tenWhole": size(10, 0), "thirty": size(30, 27), "thirtyWhole": size(30, 0), "last": next(n for n in range(3, 999) if size(n + 1, n - 2) > HAND["window"])},
        "bill": {steps: {name: bill(int(steps), when) for name, when in policies.items()} for steps in ("10", "30")},
    }


kept = read_raw() if (FOLDER / "context/raw").exists() else json.loads(RUNS.read_text(encoding="utf-8"))
RUNS.write_text(json.dumps(kept, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
shown = count(kept)
SHOWN.write_text(json.dumps(shown, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
BUILD.write_text(json.dumps({k: kept["shop"][k] for k in ("orders", "titles", "pages")}, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
print(json.dumps({k: v for k, v in shown.items() if k not in ("again", "paid", "before", "chat", "wish", "prompt")}, indent=1))
