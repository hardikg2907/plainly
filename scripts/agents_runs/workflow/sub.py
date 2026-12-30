"""Three questions that need six help pages, read by one call and by three subagents with a lead. Ollama must be running. python3 -B sub.py"""
import json, pathlib, subprocess, sys
sys.dont_write_bytecode = True
import measure as M

START = "You are the support assistant of Deskly, a small shop for desk gear. You talk with a customer who is logged in. Today is 15 June 2027. "
ONE = START + "Use only the facts below. Answer each part of the question in a few short sentences.\n\nFacts:\n"
SUB = "You read help pages of Deskly, a small shop for desk gear, for a colleague who can't see them. Give back only what the task asks for, in one or two short sentences.\n\nPages:\n"
CASES = [
    {"id": "sub-1", "ask": "I want to send a Nord chair to my sister in Norway. What do I pay for the delivery and at the border, until when can she send it back, and what happens if a part breaks?",
     "parts": [("What does a customer pay for the delivery of a chair for 180 euros to Norway, and at the border?", ["shipping-costs", "countries"]), ("Until when can a chair go back, and when is the money there?", ["refund-policy", "cancel-order"]), ("What happens if a part of a chair breaks?", ["warranty", "spare-parts"])]},
    {"id": "sub-2", "ask": "I'm moving to Japan in a month. Do you deliver there and how long does it take, can a gift card pay for several orders, and can I still change the address when the parcel is on its way?",
     "parts": [("Does the shop deliver to Japan, how long does it take, and what does the customer pay at the border?", ["countries", "shipping-costs"]), ("Can one gift card pay for several orders, and how long is it valid?", ["gift-cards", "instalments"]), ("Can a customer change the address of an order that has shipped?", ["change-address", "cancel-order"])]},
    {"id": "sub-3", "ask": "I need a desk for 310 euros. Can I pay in parts, how heavy can a parcel for a pickup point be, and what do I do if it never arrives?",
     "parts": [("Can a customer pay a desk for 310 euros in parts?", ["instalments", "gift-cards"]), ("How heavy can a parcel for a pickup point be?", ["parcel-size", "shipping-costs"]), ("What does a customer do when an order never arrives, and what does the shop do?", ["lost-deliveries", "refund-policy"])]},
]
PATH = M.RAW / "sub.jsonl"
pages = lambda ids: "\n\n".join(M.W.DATA["pages"][p]["text"] for p in ids)


def call(system, user):
    m, used = M.R.chat([{"role": "system", "content": system}, {"role": "user", "content": user}], None, M.R.options(False))
    return {"system": system, "user": user, "text": m["content"].strip(), **used}


if "--inside" in sys.argv:
    done = {json.loads(l)["id"] for l in PATH.read_text().splitlines()} if PATH.exists() else set()
    for c in CASES:
        if c["id"] in done:
            continue
        one = call(ONE + pages([p for _, ids in c["parts"] for p in ids]), c["ask"])
        subs = [call(SUB + pages(ids), task) for task, ids in c["parts"]]
        lead = call(ONE + "\n".join(f"- {s['text']}" for s in subs), c["ask"])
        with PATH.open("a") as f:
            f.write(json.dumps({"id": c["id"], "ask": c["ask"], "parts": c["parts"], "model": M.R.MODEL, "options": M.R.options(False), "one": one, "subs": subs, "lead": lead}, ensure_ascii=False) + "\n")
elif "--show" in sys.argv:
    for r in map(json.loads, PATH.read_text().splitlines()):
        t = [*r["subs"], r["lead"]]
        print(f"\n{r['id']} {r['ask']}\n  one  : {r['one']['in']} in, {r['one']['out']} out, {r['one']['seconds']} s\n    {r['one']['text']}")
        print(f"  team : lead {r['lead']['in']} in; all {sum(x['in'] for x in t)} in, {sum(x['out'] for x in t)} out, {sum(x['seconds'] for x in t):.1f} s; side by side {max(x['seconds'] for x in r['subs']) + r['lead']['seconds']:.1f} s")
        for s in r["subs"]:
            print(f"    sub {s['in']} in: {s['text']}")
        print(f"    lead: {r['lead']['text']}")
else:
    sys.exit(subprocess.run([sys.executable, "-B", str(pathlib.Path(__file__).resolve()), "--inside"]).returncode)
