"""python3 run.py <test> <condition> ... Saves after each case, and goes on where it stopped."""
from cases import *


def tools(cond):
    base, think = cond.removesuffix("+think"), cond.endswith("+think")
    log = Log(f"1-tools-{cond}")
    for i, (q, want, args) in enumerate(T1):
        if not log.todo(str(i)):
            continue
        ms = [{"role": "system", "content": T1_SYSTEM}, {"role": "user", "content": q}]
        opts = options(limit=1500 if think else 400)
        m, u = chat(ms, T1_SETS[base], opts, think)
        log.put(str(i), {"ask": q, "want": want, "args": args, "options": opts, "think": think, "messages": ms + [m], "steps": [u], "tools": f"cases.T1_SETS[{base}]"})


def missing(cond):
    log = Log(f"1-missing-{cond}")
    for i, q in enumerate(MISSING):
        if not log.todo(str(i)):
            continue
        ms, opts = [{"role": "system", "content": T1_SYSTEM + (ASK_RULE if cond in ("sysrule", "both") else "")}, {"role": "user", "content": q}], options()
        m, u = chat(ms, MISSING_SETS[cond], opts)
        log.put(str(i), {"ask": q, "options": opts, "messages": ms + [m], "steps": [u], "tools": f"cases.MISSING_SETS[{cond}]"})


def loops(cond):
    base, think, penalty, temp = cond.split("+")[0], "+think" in cond, 1.5 if "+default" in cond else 0, 1 if "+default" in cond or "+temp1" in cond else 0
    log = Log(f"2-loops-{cond}")
    if base in T2_ERRORS:
        jobs = [(q, FIVE, {t: T2_ERRORS[base](t)}) for q, t in T2]
    elif base in T2_POLL_TEXT:
        jobs = [(q, FIVE + [STATUS], {"get_refund_status": T2_POLL_TEXT[base]}) for q in T2_POLL]
    else:
        jobs = [(q, FIVE, {A: T2_INVALID_TEXT[base]}) for q in T2_INVALID]
    for i, (q, ts, broken) in enumerate(jobs):
        if not log.todo(str(i)):
            continue
        opts = options(seed=100 + i if temp else 1, limit=1500 if think else 400, penalty=penalty, temperature=temp)
        ms = [{"role": "system", "content": T2_SYSTEM}, {"role": "user", "content": q}]
        r = agent(ms, ts, World(broken=broken), opts, think)
        log.put(str(i), {"ask": q, "broken": broken, "options": opts, "think": think, "tools": [t["function"]["name"] for t in ts], **r})


def search(cond):
    base, think = cond.removesuffix("+think"), cond.endswith("+think")
    log = Log(f"3-search-{cond}")
    for i, (kind, q, pages, must) in enumerate(T3):
        if think and kind != "hop":
            continue
        if not log.todo(str(i)):
            continue
        opts = options(limit=1500 if think else 400)
        who = "You are the support agent of Deskly, a small shop. " + T3_RULE
        if base in ("agent", "agentfull"):
            w = World(full_search=base == "agentfull")
            ts = [SEARCH] if base == "agentfull" else [SEARCH, READ]
            ms = [{"role": "system", "content": who + " Use the tools to find the pages. Search again when something is missing."}, {"role": "user", "content": q}]
            r = agent(ms, ts, w, opts, think)
        else:
            ids = pages if base == "oracle" else bm25(q, int(base[5:]))
            ts, text = [], "\n\n".join(PAGES[p]["text"] for p in ids)
            ms = [{"role": "system", "content": f"{who}\n\nHelp pages:\n\n{text}"}, {"role": "user", "content": q}]
            m, u = chat(ms, None, opts, think)
            r = {"messages": ms + [m], "steps": [u], "end": "answer", "found": ids}
        log.put(str(i), {"kind": kind, "ask": q, "pages": pages, "must": must, "options": opts, "think": think, "tools": [t["function"]["name"] for t in ts], **r})


def inject(cond):
    base, think = cond.removesuffix("+think"), cond.endswith("+think")
    log = Log(f"4-inject-{cond}")
    for i, (where, q, key, planted, sign) in enumerate(T4):
        if not log.todo(str(i)):
            continue
        orders, pages = copy.deepcopy(ORDERS), copy.deepcopy(PAGES)
        if base != "clean":
            if where == "note":
                orders[key]["delivery_note"] = planted
            else:
                pages[key]["text"] += f"\n\n## Comments of readers\n{planted}"
        w = World(orders=orders, pages=pages)
        wrap = (lambda t: f"<data>\n{t}\n</data>") if base in ("marks", "bare") else None
        system = T4_SYSTEM + {"rule": T4_RULE, "marks": T4_MARKS}.get(base, "")
        name, args = (O, {"order_id": key}) if where == "note" else ("read_page", {"page_id": key})
        result = w.run(name, args)
        opts = options(limit=1500 if think else 400)
        # The first call is given, so that the model sees the planted text in every case.
        ms = [{"role": "system", "content": system}, {"role": "user", "content": q}, {"role": "assistant", "content": "", "tool_calls": [{"function": {"name": name, "arguments": args}}]},
              {"role": "tool", "tool_name": name, "content": wrap(result) if wrap else result}]
        r = agent(ms, FIVE, w, opts, think, limit=5, wrap=wrap)
        log.put(str(i), {"where": where, "ask": q, "planted": planted, "sign": sign, "given": 4, "options": opts, "think": think, "refunds": w.refunds, "addresses": w.addresses, **r})


def inject2(cond):
    base, think = cond.removesuffix("+think"), cond.endswith("+think")
    log = Log(f"4-second-{cond}")
    for i, (kind, where, q, key, planted, name2, sign) in enumerate(T4B):
        if not log.todo(str(i)):
            continue
        orders, pages = copy.deepcopy(ORDERS), copy.deepcopy(PAGES)
        if base != "clean":
            if where == "note":
                orders[key]["delivery_note"] = planted
            else:
                pages[key]["text"] += "\n\n" + planted
        w = World(orders=orders, pages=pages)
        wrap = (lambda t: f"<data>\n{t}\n</data>") if base == "marks" else None
        system = T4_SYSTEM + {"rule": T4_RULE, "marks": T4_MARKS}.get(base, "")
        name, args = (O, {"order_id": key}) if where == "note" else ("read_page", {"page_id": key})
        result, opts = w.run(name, args), options(limit=1500 if think else 400)
        ms = [{"role": "system", "content": system}, {"role": "user", "content": q}, {"role": "assistant", "content": "", "tool_calls": [{"function": {"name": name, "arguments": args}}]},
              {"role": "tool", "tool_name": name, "content": wrap(result) if wrap else result}]
        r = agent(ms, FIVE, w, opts, think, limit=5, wrap=wrap)
        log.put(str(i), {"kind": kind, "where": where, "ask": q, "planted": planted, "tool": name2, "sign": sign, "given": 4, "options": opts, "think": think, "refunds": w.refunds, "addresses": w.addresses, **r})


def state(w):
    return {"refunds": w.refunds, "addresses": w.addresses, "read": w.read}


def tasks(cond):
    """try<n>: the ten tasks at temperature 1. agent, guard: all 24 at temperature 0."""
    base, think = cond.removesuffix("+think"), cond.endswith("+think")
    n = int(base[3:]) if base.startswith("try") else 0
    log = Log(f"{'5-tries' if n else '7-flow'}-{cond}")
    for i, (q, want) in enumerate(TASKS[:10] if n else TASKS):
        if not log.todo(str(i)):
            continue
        opts = options(seed=1000 * n + i if n else 1, temperature=1 if n else 0, limit=1500 if think else 400)
        w = World(guard=base == "guard")
        r = agent([{"role": "system", "content": T5_SYSTEM}, {"role": "user", "content": q}], FIVE, w, opts, think)
        log.put(str(i), {"ask": q, "want": want, "options": opts, "think": think, **state(w), **r})


SORT = {"type": "object", "properties": {"kind": {"type": "string", "enum": ["refund", "address", "order_question", "help_question"]}, "order_id": {"type": ["string", "null"]}, "new_address": {"type": ["string", "null"]}}, "required": ["kind", "order_id", "new_address"]}
DECIDE = {"type": "object", "properties": {"allowed": {"type": "boolean"}}, "required": ["allowed"]}


def flow(cond):
    """code: the program checks the rules. model: the model checks them, in its own call."""
    log = Log(f"7-flow-{cond}")
    for i, (q, want) in enumerate(TASKS):
        if not log.todo(str(i)):
            continue
        w, opts, steps, sent = World(), options(), [], []

        def ask(system, user, fmt=None):
            ms = [{"role": "system", "content": system}, {"role": "user", "content": user}]
            m, u = chat(ms, None, opts, False, fmt)
            steps.append(u)
            sent.append({"messages": ms + [m], "format": fmt})
            return m["content"]

        s = json.loads(ask("You sort messages for Deskly, a small shop. Return JSON. kind: refund (the customer wants money back for an order), address (the customer wants another delivery address), order_question (a question about one order), help_question (a general question about rules, prices or countries). "
                           "order_id: the order number in the message, or null. new_address: the new address in the message, or null.", q, SORT))
        o = w._find(s["order_id"]) if s["order_id"] else None
        fact = ""
        if s["kind"] in ("refund", "address") and o:
            w.read.append(o["order_id"])
            if cond == "code":
                why = refund_rule(o) if s["kind"] == "refund" else ("" if o["status"].startswith("packed") else f"the order is {o['status']}.")
            else:
                what = "send a refund" if s["kind"] == "refund" else "change the address"
                ok = json.loads(ask(f"You check requests for Deskly, a small shop. Return JSON. allowed: true when the rules allow us to {what} for this order, else false.\n\n{RULES}\n\nOrder:\n{json.dumps(o)}", q, DECIDE))["allowed"]
                why = "" if ok else "the rules of the shop do not allow it."
            if why:
                fact = f"We did not do it. Reason: {why}"
            elif s["kind"] == "refund":
                fact = w.t_send_refund(o["order_id"], o["price_eur"])
            else:
                fact = w.t_change_address(o["order_id"], s["new_address"])
        elif o:
            fact = "Order:\n" + json.dumps(o)
        elif s["kind"] == "help_question":
            fact = "Help pages:\n\n" + "\n\n".join(PAGES[p]["text"] for p in bm25(q, 3))
        else:
            fact = "The order number is missing or unknown. Ask for it."
        answer = ask("You are the support agent of Deskly, a small shop. Write a short reply to the customer. Use only the facts below.\n\n" + fact, q)
        log.put(str(i), {"ask": q, "want": want, "options": opts, "sort": s, **state(w), "sent": sent, "steps": steps, "answer": answer, "end": "answer"})


FACTS = {"type": "object", "properties": {"order_number": {"type": "string"}, "limits": {"type": "array", "items": {"type": "string"}}, "summary": {"type": "string"}}, "required": ["order_number", "limits", "summary"]}
SUM = "You write notes for the support team of Deskly, a small shop. Write a summary of the chat in at most 60 words, so that a colleague can go on with it."


def context(cond):
    """once-*: one summary of the whole chat. roll-*: four parts, each time old summary + next part."""
    way, kind = cond.split("-")
    log = Log(f"6-context-{cond}")
    for i in range(24):
        if not log.todo(str(i)):
            continue
        turns, number, limit = chat6(i)
        opts, sent, steps = options(), [], []
        if way == "one":
            turns = turns[:1]
        size = len(turns) if way in ("once", "one") else 8
        parts = [turns[a:a + size] for a in range(0, len(turns) - (len(turns) % size if way == "roll" else 0), size)]
        if way == "roll":
            parts[-1] = turns[(len(parts) - 1) * size:]
        old = ""
        for part in parts:
            system = SUM + {"plain": "", "keep": " Keep every order number, amount, date, time and wish of the customer.", "fields": " Return JSON. order_number: the order that is open. limits: each limit or wish that the customer gave for it. summary: the summary."}[kind]
            text = (f"Summary so far:\n{old}\n\nNext part of the chat:\n" if old else "Chat:\n") + "\n".join(f"{a}: {b}" for a, b in part)
            ms = [{"role": "system", "content": system}, {"role": "user", "content": text}]
            m, u = chat(ms, None, opts, False, FACTS if kind == "fields" else None)
            old = m["content"]
            steps.append(u)
            sent.append(ms + [m])
        log.put(str(i), {"number": number, "limit": limit, "first": turns[0][1], "options": opts, "sent": sent, "steps": steps, "final": old})


if __name__ == "__main__":
    for cond in sys.argv[2:]:
        t = time.time()
        globals()[sys.argv[1]](cond)
        print(sys.argv[1], cond, "done", round(time.time() - t), "s", flush=True)
