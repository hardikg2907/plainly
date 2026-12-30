# What does an agent still do right when its context was cleared, cut or summarised?
# Three tests. 10 requests for a refund, after which the old calls or results are taken away. 24 chats of 32 messages, which a model summarises four times, and what the agent then does. 16 other chats, for which it fills in a form four times.
# Writes src/data/context-answers.json (the summaries and the runs), src/data/context.json (what the lesson shows) and public/data/context_shop.json (the build).
# Run: python3 scripts/measure_context.py
# It asks no model. The answers were made with qwen3.5:2b in Ollama 0.40.23, in the shop of scripts/agents_shop, by the scripts in scripts/agents_runs.
# When its folder is there, the script reads the answers again. Without it, it counts the ones in context-answers.json.
import json, os, pathlib, re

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
SHOWN_CHAT, SHOWN_WISH, SHOWN_FORM = 16, 8, "3"
EXCEPT = range(8, 16)  # the chats with "everything back, but not this order"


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
        kept["summaries"][name] = [{"chat": int(r["key"].split("/")[0]), "place": int(r["key"].split("/")[1]), "text": r["text"], "read": r["used"]["in"], **{k: labels[f"sum-{name}"][r["key"]][k] for k in ("wish", "turned", "done")}} for r in lines]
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
    kept["form"] = read_form()
    kept["shop"] = shop()
    return kept


def read_form():
    """16 chats of 33 messages with one order and one limit or wish. The model gets the last form and the next part, four times. "plain": the fourth summary of the same chat without a form."""
    out, plain = {}, json.loads((FOLDER / "feasibility/raw/6-context-roll-plain.json").read_text(encoding="utf-8"))
    for chat, r in json.loads((FOLDER / "feasibility/raw/6-context-roll-fields.json").read_text(encoding="utf-8")).items():
        # The first three forms stand in the prompts of the calls after them.
        asked = [[m["content"] for m in sent if m["role"] == "user"][-1] for sent in r["sent"][1:]]
        forms = [a.split("Summary so far:\n")[1].split("\n\nNext part")[0] for a in asked] + [r["final"]]
        out[chat] = {"first": r["first"], "number": r["number"], "limit": r["limit"], "prompt": r["sent"][0][0]["content"], "forms": [json.loads(f) for f in forms], "plain": plain[chat]["final"]}
    return out


def shop():
    """The order, the four pages and the titles for the build, from the shop."""
    import sys
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(ROOT / "scripts/agents_shop"))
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


def forms(kept):
    """For each of the four forms: in how many chats is the number in its field, the limit in its field, and the limit anywhere?"""
    has = lambda one, text: bool(re.search(one["limit"], json.dumps(text, ensure_ascii=False), re.I))
    all_ = list(kept["form"].values())
    return [{"chats": len(all_), "number": sum(str(o["forms"][i]["order_number"]) == o["number"] for o in all_), "field": sum(has(o, o["forms"][i]["limits"]) for o in all_), "anywhere": sum(has(o, o["forms"][i]) for o in all_)} for i in range(4)]


def empty(kept):
    """The first form of the other test: in how many chats did the model leave the field `order` empty?"""
    first = [s["text"] for s in kept["summaries"]["fields"] if s["place"] == 1]
    return {"chats": len(first), "empty": sum(bool(re.search(r'"order"\s*:\s*""', t)) for t in first)}


def long(some):
    return round(sum(len(s["text"].split()) for s in some) / len(some))


def once(kept):
    """One summary of the whole chat: how long, and what is left of the number when it is short."""
    some = kept["summaries"]["once"]
    short = [s for s in some if len(s["text"].split()) <= 70]
    return {"words": long(some), "short": len(short), "shortKept": sum(number_of(kept, s["chat"]) in s["text"] for s in short)}


def new_address(kept, name, place):
    """In how many of the eight chats is the new address left?"""
    some = [s for s in kept["summaries"][name] if s["place"] == place and s["chat"] in ADDRESS]
    return sum(re.search(r"to (\d+ [^,]+),", kept["chats"][s["chat"]]["first"][2]).group(1) in s["text"] for s in some)


def turned(kept):
    """The first summary of the chats with "everything back, but not this order": which order does it name for the refund?"""
    some = [s for s in kept["summaries"]["plain"] if s["place"] == 1 and s["chat"] in EXCEPT]
    same = sum(s["turned"] and f"refund for {number_kept(kept, s['chat'])}" in s["text"] for s in some)
    return {"chats": len(some), "right": sum(s["wish"] for s in some), "kept": same, "other": sum(s["turned"] for s in some) - same, "lost": sum(not s["turned"] and not s["wish"] for s in some)}


def number_kept(kept, chat):
    return re.search(r"never for order (D-\d{5})", kept["chats"][chat]["first"][2]).group(1)


def address(run):
    return next((c[1]["address"] for c in run["calls"] if c[0] == "change_address"), None)


# The calculation by hand. "short" is what stays of a cleared round: the call and one line.
HAND = {"window": 8000, "rules": 500, "tools": 1000, "answer": 1000, "round": 700, "short": 50, "keep": 3}


def size(rounds, cleared):
    """What must fit into the window, with the place for the answer."""
    return HAND["rules"] + HAND["tools"] + HAND["answer"] + (rounds - cleared) * HAND["round"] + cleared * HAND["short"]


WRITE, READ = 1.25, 0.1  # the price of a token that goes into the prompt cache, and of one that comes from it


def bill(steps, when):
    """All steps of one run in input tokens at the normal price, with a prompt cache. Only the start that is equal to the step before is read from it.
    `when(size)` says if old results are cleared before a step. The place for the answer is not sent, so it costs nothing here."""
    cleared, old, tokens, cost, times, each = 0, [], 0, 0.0, 0, []
    for rounds in range(steps):
        if when(size(rounds, cleared)):
            now = max(rounds - HAND["keep"], cleared)
            times, cleared = times + (now > cleared), now
        parts = [("start", HAND["rules"] + HAND["tools"])] + [("short", HAND["short"]) if i < cleared else ("whole", HAND["round"]) for i in range(rounds)]
        same = 0
        for a, b in zip(old, parts):
            if a != b:
                break
            same += a[1]
        whole = sum(s for _, s in parts)
        each.append({"cached": same, "new": whole - same, "cost": round(same * READ + (whole - same) * WRITE, 1)})
        tokens, cost, old = tokens + whole, cost + each[-1]["cost"], parts
    # Step 7 comes after six calls.
    return {"tokens": tokens, "cost": round(cost), "times": times, "seventh": each[6]}


def count(kept):
    act = {}
    for name, one in kept["act"].items():
        runs = one["runs"]
        act[name] = {"chats": len(runs), "right": sum(r["right"] for r in runs), "tokens": round(sum(r["tokens"][0] for r in runs) / len(runs)), "addresses": [address(r) for r in runs], "all": one["all"]}
    clear = {name: {"runs": len(runs), "again": sum(any(c[0] == "refund" for c in r["calls"]) for r in runs), "paid": sum(any(c[0] == "refund" and c[3] for c in r["calls"]) for r in runs), "false": sum(r["false"] for r in runs)} for name, runs in kept["clear"].items()}
    of = lambda name, chat: [s["text"] for s in kept["summaries"][name] if s["chat"] == chat]
    pick = lambda name, chat: next(r for r in kept["act"][name]["runs"] if r["id"] == chat)
    policies = {"never": lambda s: False, "each": lambda s: True, "over": lambda s: s > HAND["window"]}
    few = few_of(kept)
    fourth = lambda name: [s for s in kept["summaries"][name] if s["place"] == 4 and s["chat"] in few]
    shown = kept["form"][SHOWN_FORM]
    second = [next(c for c in r["calls"] if c[0] == "refund") for r in kept["clear"]["cut"] if any(c[0] == "refund" for c in r["calls"])]
    fields = lambda form: {k: v for k, v in form.items() if k != "summary"}
    first, next_, _, last = of("plain", SHOWN_CHAT)
    return {
        "model": kept["model"],
        "clear": clear,
        # With which of the ten requests something went wrong, without the old calls and with a list next to the rest.
        "who": {name: {"false": [i for i, r in enumerate(kept["clear"][name]) if r["false"]], "again": [i for i, r in enumerate(kept["clear"][name]) if any(c[0] == "refund" for c in r["calls"])]} for name in ("cut", "cutdone")},
        # The amounts of the seven runs that called refund again, with the first of these calls, and what the third customer read.
        "again": {"amounts": [c[1]["amount"] for c in second], "call": second[0][:3], "answer": kept["clear"]["cut"][2]["answer"].split("\n")[0]},
        "paid": [{"line": kept["list"][str(r["id"])], "calls": [c for c in r["calls"] if c[0] == "refund"]} for r in kept["clear"]["cutdone"] if any(c[0] == "refund" for c in r["calls"])],
        "before": [call[:2] for call in kept["before"]],
        "title": kept["before"][2][2],
        "message": kept["clear"]["full"][0]["message"],
        # In how many of the 24 chats the number is left after each summary, and in the one summary of everything.
        "number": [row["number"] for row in left(kept, "plain")],
        "once": {**once(kept), "number": left(kept, "once")[0]["number"], "address": new_address(kept, "once", 1)},
        "firstDone": left(kept, "plain")[0]["done"],
        "words": {"plain": long(kept["summaries"]["plain"]), "plainFourth": long(fourth("plain")), "keepFourth": long(fourth("keep"))},
        # Of the chats that also had a summary with one more sentence in the prompt: how many wishes are gone in the fourth summary?
        "gone": {"chats": len(few), "plain": len(few) - left(kept, "plain", few)[3]["wish"], "keep": len(few) - left(kept, "keep")[3]["wish"]},
        "turned": turned(kept),
        "form": {"left": forms(kept), "plain": sum(o["number"] in o["plain"] for o in kept["form"].values()), "wish": re.search(r"I want a new one\. (.*?) Before", shown["first"]).group(1), "first": fields(shown["forms"][0]), "last": fields(shown["forms"][3]), "empty": empty(kept)},
        # The tokens that the four summaries of one of the eight chats read, on average.
        "summaryReads": round(sum(s["read"] for s in kept["summaries"]["plain"] if s["chat"] in ADDRESS) / len(ADDRESS)),
        "act": act,
        "chat": {"first": kept["chats"][SHOWN_CHAT]["first"], "asks": kept["chats"][SHOWN_CHAT]["asks"], "last": kept["chats"][SHOWN_CHAT]["last"], "summaries": [first, next_, last], "lost": pick("plain", SHOWN_CHAT)["answer"]},
        "wish": {"first": kept["chats"][SHOWN_WISH]["first"], "summary": of("plain", SHOWN_WISH)[0]},
        "prompt": {name: kept["prompt"][name] for name in ("plain", "keep")},
        "sizes": kept["shop"]["sizes"],
        "hand": {**HAND, "room": HAND["window"] - size(0, 0), "fit": (HAND["window"] - size(0, 0)) // HAND["round"], "ten": size(10, 7), "tenWhole": size(10, 0), "thirty": size(30, 27), "thirtyWhole": size(30, 0), "last": next(n for n in range(3, 999) if size(n + 1, n - 2) > HAND["window"])},
        "bill": {name: bill(30, when) for name, when in policies.items()},
    }


def few_of(kept):
    return sorted({s["chat"] for s in kept["summaries"]["keep"]})


def more(kept):
    """What docs/SOURCES.md names and the lesson does not: all wishes, by summary and by kind."""
    return {"left": {name: left(kept, name) for name in SUMMARIES}, "plainOnFew": left(kept, "plain", few_of(kept)), "kinds": {name: kinds(kept, name, 1) for name in ("plain", "once")}, "addressLeft": {"plain": [new_address(kept, "plain", n) for n in (1, 2, 3, 4)], "once": new_address(kept, "once", 1)}}


kept = read_raw() if (FOLDER / "context/raw").exists() else json.loads(RUNS.read_text(encoding="utf-8"))
kept["counts"] = more(kept)
RUNS.write_text(json.dumps(kept, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
shown = count(kept)
SHOWN.write_text(json.dumps(shown, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
BUILD.write_text(json.dumps({k: kept["shop"][k] for k in ("orders", "titles", "pages")}, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
print(json.dumps({k: v for k, v in shown.items() if k not in ("again", "paid", "before", "chat", "wish", "prompt")}, indent=1))
