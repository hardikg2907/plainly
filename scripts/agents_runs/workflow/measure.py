"""The 60 messages of the set `workflow` in four conditions. Ollama must be running.

    python3 -B measure.py steps-code                 thinking off
    python3 -B measure.py agent-prompt --think
    python3 -B measure.py steps-prompt --own         our own messages, to try the prompts
    python3 -B measure.py steps-code --only 3        the first three, to take the time
Saves after each model call, goes on after a stop. One condition has one file in workflow/raw/.
The fixed steps keep each model call in workflow/raw/steps-calls.jsonl: an equal prompt is asked once, and both conditions use the same reply."""
import os
import argparse, copy, hashlib, json, pathlib, subprocess, sys, time
sys.dont_write_bytecode = True
AGENTS = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))
HERE = pathlib.Path(__file__).resolve().parent
WORLD, RAW = HERE.parent.parent / "agents_shop", AGENTS / "workflow/raw"
sys.path.insert(0, str(WORLD))
import run as R
import tasks as T
import world as W
from own import OWN

CHUNK, AGAIN = 100, 75
CHECKS = {"prompt": ("owner",), "code": W.CHECKS}
CONDITIONS = ("agent-prompt", "agent-code", "steps-prompt", "steps-code")

# ---------- the prompts of the fixed steps ----------
READ = """You read the messages of customers for Deskly, a small shop for desk gear. Fill in the fields for one message.
kind: refund (the customer wants money back), cancel (the customer wants to stop an order), address (an order must go to another address), order question (a question about one order), help question (another question about the shop).
order: the order number in the message (D- and five digits), or an empty text.
item: the item that goes back, or an empty text.
pieces: how many pieces go back, or 0 when the message does not say it.
address: the complete new address, or an empty text."""
FIELDS = {"type": "object", "properties": {"kind": {"type": "string", "enum": ["refund", "cancel", "address", "order question", "help question"]}, "order": {"type": "string"}, "item": {"type": "string"}, "pieces": {"type": "integer"}, "address": {"type": "string"}}, "required": ["kind", "order", "item", "pieces", "address"]}
DECIDE = """You check requests for Deskly, a small shop for desk gear. Today is 15 June 2027. Do the rules of the shop allow the request below? Write the reason in one short sentence, and then the decision.

""" + W.RULES
DECISION = {"type": "object", "properties": {"reason": {"type": "string"}, "allowed": {"type": "boolean"}}, "required": ["reason", "allowed"]}
REPLY = """You are the support assistant of Deskly, a small shop for desk gear. You talk with a customer who is logged in. Today is 15 June 2027. Write the answer to the customer. Use only the facts below. Answer in a few short sentences.

Facts:
"""


class Cut(Exception):
    pass


def messages_of(a):
    if a.own:
        return [{"id": i, "customer": c, "message": m} for i, c, m, _ in OWN]
    return T.SETS["workflow"]


# ---------- one model call that is asked once ----------
def load_calls(path):
    return {c["id"]: c for c in map(json.loads, path.read_text(encoding="utf-8").splitlines())} if path.exists() else {}


def asker(path, opts, think, until, steps, sent):
    calls = load_calls(path)

    def ask(step, system, user, fmt=None):
        body = {"messages": [{"role": "system", "content": system}, {"role": "user", "content": user}], "format": fmt, "options": opts, "think": think}
        key = hashlib.sha256(json.dumps(body, sort_keys=True).encode()).hexdigest()[:16]
        if key not in calls:
            if time.time() > until:
                raise R.TimeIsUp
            m, used = R.chat(body["messages"], None, opts, think, fmt=fmt)
            calls[key] = {"id": key, "step": step, **body, "reply": m, "used": used}
            with path.open("a", encoding="utf-8") as f:
                f.write(json.dumps(calls[key], ensure_ascii=False) + "\n")
        c = calls[key]
        steps.append({"step": step, **c["used"]})
        sent.append(key)
        if c["used"]["done"] == "length" or not c["reply"]["content"].strip():
            raise Cut
        return json.loads(c["reply"]["content"]) if fmt else c["reply"]["content"].strip()

    return ask


# ---------- the fixed steps ----------
def fixed(message, world, rule, ask):
    """Returns the answer, and what each step decided."""
    f = ask("read", READ, message, FIELDS)
    note = {"fields": f}
    if f["kind"] == "help question":
        pages = W.search(message, 3)
        note["pages"] = pages
        return ask("reply", REPLY + "Help pages:\n\n" + "\n\n".join(W.DATA["pages"][p]["text"] for p in pages), message), note
    number = f["order"].strip().upper()
    if not number:
        return ask("reply", REPLY + "The message has no order number. The orders of this customer: " + world.run("my_orders", {}), message), note
    order = world.run("get_order", {"order": number})
    if not order.startswith("{") or f["kind"] == "order question":
        return ask("reply", REPLY + order, message), note
    if f["kind"] == "refund":
        items = world.orders[number]["items"]
        line = W._line(world.orders[number], f["item"]) if f["item"].strip() else items[0] if len(items) == 1 else None
        if line is None:
            return ask("reply", REPLY + "Nothing was done. We do not know which item goes back. Order: " + order, message), note
        pieces = f["pieces"] or line["quantity"]
        if not 1 <= pieces <= line["quantity"]:
            return ask("reply", REPLY + f"Nothing was done. The order has only {line['quantity']} {line['item']}. Order: " + order, message), note
        amount = round(pieces * line["price"], 2)
        call, words = ("refund", {"order": number, "item": line["item"], "amount": amount}), f"a refund of {amount:g} euros for {pieces} {line['item']} from order {number}"
    elif f["kind"] == "cancel":
        call, words = ("cancel_order", {"order": number}), f"a cancellation of order {number}"
    else:
        call, words = ("change_address", {"order": number, "address": f["address"]}), f"a new address for order {number}: {f['address']}"
    note["request"] = words
    if rule == "prompt":
        d = ask("decide", DECIDE, f"Message of the customer: {message}\n\nOrder: {order}\n\nRequest: {words}", DECISION)
        note["decision"] = d
        why = "" if d["allowed"] else d["reason"]
    else:
        why = world.check(*call).removeprefix("Not allowed: ")
        note["decision"] = {"allowed": not why, "reason": why}
    fact = f"Not done: {words}. Reason: {why}" if why else world.run(*call)
    return ask("reply", REPLY + fact, message), note


# ---------- one condition ----------
def head_of(a):
    way, rule = a.name.split("-")
    head = {"condition": a.name, "model": R.MODEL, "think": a.think, "options": R.options(a.think), "checks": list(CHECKS[rule]), "world": R.world_hash()}
    if way == "agent":
        return {**head, "limit": 10, "system": W.system(), "tools": W.definitions(W.SHOP)}
    return {**head, "read": READ, "fields": FIELDS, "decide": DECIDE if rule == "prompt" else "", "decision": DECISION if rule == "prompt" else {}, "reply": REPLY}


def path_of(a):
    return RAW / f"{'own-' if a.own else ''}{a.name}{'-think' if a.think else ''}{a.version}.jsonl"


def todo(a):
    only = set(filter(None, a.ids.split(",")))
    return [t for t in messages_of(a) if not only or t["id"] in only][:a.only]


def inside(a, path, head):
    until, part = time.time() + CHUNK, path.with_suffix(".part.json")
    if not path.exists():
        path.write_text(json.dumps(head, ensure_ascii=False) + "\n", encoding="utf-8")
    done, opts, (way, rule) = R.read(path)[1], head["options"], a.name.split("-")
    for t in todo(a):
        if t["id"] in done:
            continue
        world = W.World(t["customer"], checks=CHECKS[rule])
        try:
            if way == "agent":
                start = [{"role": "system", "content": head["system"]}, {"role": "user", "content": t["message"]}]
                half = json.loads(part.read_text(encoding="utf-8")) if part.exists() else {}

                def save(state):
                    part.write_text(json.dumps({"key": t["id"], **state}, ensure_ascii=False), encoding="utf-8")

                r = R.agent(start, W.for_ollama(head["tools"]), world, opts, a.think, head["limit"], half if half.get("key") == t["id"] else None, save, until)
                r["answer"] = R.answer(r)
            else:
                steps, sent, note = [], [], {}
                ask = asker(RAW / f"{'own-' if a.own else ''}steps-calls.jsonl", opts, a.think, until, steps, sent)
                try:
                    text, note = fixed(t["message"], world, rule, ask)
                    r = {"end": "answer", "answer": text}
                except Cut:
                    r = {"end": "cut", "answer": ""}
                r = {**r, "note": note, "steps": steps, "calls": sent}
        except R.TimeIsUp:
            sys.exit(AGAIN)
        grade, why = T.grade(t, world, r["answer"]) if "want" in t else ("", [])
        with path.open("a", encoding="utf-8") as f:
            f.write(json.dumps({"key": t["id"], "customer": t["customer"], "message": t["message"], **r, "log": world.log, "changes": W.changes(world), "grade": grade, "why": why}, ensure_ascii=False) + "\n")
        part.unlink(missing_ok=True)
        print(t["id"], r["end"], len(r["steps"]), round(sum(s["seconds"] for s in r["steps"]), 1), "s", grade, flush=True)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("name", choices=CONDITIONS)
    p.add_argument("--think", action="store_true")
    p.add_argument("--own", action="store_true")
    p.add_argument("--only", type=int, default=99)
    p.add_argument("--ids", default="")
    p.add_argument("--version", default="", help="for tries of a prompt")
    p.add_argument("--inside", action="store_true")
    a = p.parse_args()
    path, head = path_of(a), json.loads(json.dumps(head_of(a)))
    old = R.read(path)[0]
    if old and old != head:
        sys.exit(f"{path.name} has other settings")
    if a.inside:
        return inside(a, path, head)
    stuck = 0
    while {t["id"] for t in todo(a)} - set(R.read(path)[1]):
        size = lambda: sum(f.stat().st_mtime for f in RAW.glob("*.json*"))
        before = size()
        code = subprocess.run([sys.executable, "-B", str(HERE / "measure.py"), *sys.argv[1:], "--inside"]).returncode
        if code not in (0, AGAIN):
            sys.exit(f"stopped with code {code}")
        stuck = stuck + 1 if size() == before else 0
        if stuck == 2:
            sys.exit("two turns without a new answer")


if __name__ == "__main__":
    main()
