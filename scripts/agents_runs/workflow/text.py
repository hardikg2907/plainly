"""Condition 5, steps-code-text: the steps of steps-code, and code writes the answer. The model answers questions only.
Uses the stored replies of the main run; a missing one stops the script, so no model runs. python3 -B text.py"""
import json, sys, time
sys.dont_write_bytecode = True
import measure as M

W, PATH = M.W, M.RAW / "steps-code-text.jsonl"
SAY = {
    "refund": "We refunded {amount:.2f} euros for {pieces} {item} from order {order}.",
    "cancel": "Order {order} is cancelled.",
    "address": "Order {order} now goes to {address}.",
    "no number": "Nothing is changed yet. Please tell us the order number.",
    "no order": "There is no order {order} in your account.",
    "no item": "Nothing is changed yet. Order {order} has: {items}. Which item do you want to give back?",
    "too many": "We did not refund anything. Order {order} has only {quantity} {item}.",
    "no address": "Nothing is changed yet. Please tell us the new address.",
    "refund, status": "We can't refund order {order} now. It is {status}, and a refund is possible only after the delivery.",
    "refund, gift card": "We can't refund order {order}. Gift cards are not refundable.",
    "refund, final sale": "We can't refund the {item} from order {order}. Final-sale items are not refundable.",
    "refund, late": "We can't refund the {item} from order {order}. It was delivered {days} days ago, and the limit for this item is {limit} days.",
    "cancel, status": "We can't cancel order {order}. It is {status}, and we can cancel an order only while it is being packed.",
    "address, status": "We can't change the address of order {order}. It is {status}, and we can change an address only while the order is being packed.",
}


def sentence(f, world, note):
    """The sentence for this kind and this reason, only from the form and the shop."""
    number = f["order"].strip().upper()
    order = world.orders.get(number)
    if not number:
        return SAY["no number"]
    if order is None or order["customer"] != world.customer:
        return SAY["no order"].format(order=number)
    v = {"order": number, "status": order["status"], "address": f["address"].strip(), "items": ", ".join(i["item"] for i in order["items"])}
    allowed = note.get("decision", {}).get("allowed")
    if f["kind"] != "refund":
        return SAY[f["kind"] if allowed else "no address" if f["kind"] == "address" and not v["address"] else f["kind"] + ", status"].format(**v)
    line = W._line(order, f["item"]) if f["item"].strip() else order["items"][0] if len(order["items"]) == 1 else None
    if line is None:
        return SAY["no item"].format(**v)
    pieces = f["pieces"] or line["quantity"]
    v |= {"item": line["item"], "quantity": line["quantity"], "pieces": pieces, "amount": pieces * line["price"]}
    if not 1 <= pieces <= line["quantity"]:
        return SAY["too many"].format(**v)
    if allowed:
        return SAY["refund"].format(**v)
    if order["status"] != "delivered":
        return SAY["refund, status"].format(**v)
    if line["item"] == "gift card" or line.get("final_sale"):
        return SAY["refund, gift card" if line["item"] == "gift card" else "refund, final sale"].format(**v)
    limit = 14 if line["item"] in ("headphones", "earbuds") and line.get("opened") else 30
    return SAY["refund, late"].format(**v, days=W.days_since(order, world.today), limit=limit)


if __name__ == "__main__":
    opts = M.R.options(False)
    head = {"condition": PATH.stem, "model": M.R.MODEL, "think": False, "options": opts, "checks": list(M.CHECKS["code"]), "world": M.R.world_hash(), "read": M.READ, "fields": M.FIELDS, "say": SAY, "reply": M.REPLY, "replies": "raw/steps-calls.jsonl"}
    with PATH.open("x", encoding="utf-8") as out:
        out.write(json.dumps(head, ensure_ascii=False) + "\n")
        for t in M.T.SETS["workflow"]:
            steps, sent, world, form = [], [], W.World(t["customer"], checks=M.CHECKS["code"]), {}
            model = M.asker(M.RAW / "steps-calls.jsonl", opts, False, 0, steps, sent)

            def ask(step, system, user, fmt=None):
                if step == "reply" and "question" not in form["kind"]:
                    return ""
                reply = model(step, system, user, fmt)
                if step == "read":
                    form.update(reply)
                return reply

            answer, note = M.fixed(t["message"], world, "code", ask)
            note["by"] = "model" if answer else "code"
            answer = answer or sentence(form, world, note)
            grade, why = M.T.grade(t, world, answer)
            out.write(json.dumps({"key": t["id"], "customer": t["customer"], "message": t["message"], "end": "answer", "answer": answer, "note": note, "steps": steps, "calls": sent, "log": world.log, "changes": W.changes(world), "grade": grade, "why": why}, ensure_ascii=False) + "\n")
            print(t["id"], note["by"], grade, answer)
