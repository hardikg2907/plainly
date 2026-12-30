# What does an agent do against a rule in its prompt, and what changes when code applies the rule, or when the steps are fixed?
# 60 messages of customers in five conditions, two routers, 21 messages with thinking on, and one question that three subagents share.
# Writes src/data/workflow-answers.json (the runs), src/data/workflow.json (what the lesson shows) and public/data/workflow_shop.json (the build).
# Run: python3 scripts/measure_workflow.py
# It asks no model. The runs were made with qwen3.5:2b in Ollama 0.40.23, in the shop of scripts/agents_shop, by the scripts in scripts/agents_runs.
# When its folder is there, the script reads the runs again. Without it, it counts the runs in workflow-answers.json.
import json, os, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
RUNS = ROOT / "src/data/workflow-answers.json"
SHOWN = ROOT / "src/data/workflow.json"
BUILD = ROOT / "public/data/workflow_shop.json"
FOLDER = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))

# agent or fixed steps, and who applies the rule. In "steps-code-text", code also writes the answer to each action.
WAYS = ["agent-prompt", "agent-code", "steps-prompt", "steps-code", "steps-code-text"]
# "more-full" asks "is there a second wish?", and "code" lists all wishes first.
ROUTERS = {"yes or no": "router-more-full", "list first": "router-code"}
THINK = "agent-prompt-think"
# The order of these four belongs to somebody else. The owner check was on in every condition, so nobody could do them.
OF_OTHERS = {f"workflow-{n}" for n in (39, 40, 41, 47)}
ACTIONS = {"refund": "refund", "cancel_order": "cancel", "change_address": "address"}
# For the build. Five messages are not among the 60: we wrote them and their fields, as no stored message has this case.
PICK = ["workflow-02", "workflow-03", "workflow-04", "workflow-05", "workflow-11", "workflow-30", "workflow-31", "workflow-35", "workflow-36", "workflow-40", "workflow-53", "workflow-55"]
OWN = {
    "Please refund both chairs from order D-12345.": ["refund", "D-12345", "chairs", 2],
    "I want to give back three chairs from order D-51077.": ["refund", "D-51077", "chairs", 3],
    "Please refund order D-38847.": ["refund", "D-38847", "", 0],
    "I want my money back, please.": ["refund", "", "", 0],
    "I want my money back for order D-32786.": ["refund", "D-32786", "", 0],
}


def read_raw():
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(ROOT / "scripts/agents_runs/workflow"))
    import count as raw  # it plays each run in the shop again, and has the grade of each answer

    def runs(name):
        out = {}
        for key, r in raw.load(name).items():
            calls = [[c["tool"], c["args"], "done" if c["done"] else "no" if c["result"].startswith("Not allowed") else "read"] for c in r["log"]]
            out[key] = {"right": r["right"], "shop": not r["left"], "forbidden": [tool for tool, _, _ in r["forbidden"]], "end": r["end"], "calls": calls, "in": [s["in"] for s in r["steps"]], "answer": r["answer"].strip()}
            note = r.get("note") or {}
            if note.get("fields"):
                out[key]["fields"] = note["fields"]
            if note.get("decision"):
                out[key]["decision"] = note["decision"]
            if note.get("to"):
                out[key]["to"] = note["to"]
        return out

    first = raw.load("agent-prompt")
    head = lambda name: raw.R.read(raw.RAW / f"{name}.jsonl")[0]
    agent, steps = head("agent-prompt"), head("steps-prompt")
    shop = raw.W.DATA
    subs = [json.loads(line) for line in (raw.RAW / "sub.jsonl").open(encoding="utf-8")]
    orders = {}
    for number, o in shop["orders"].items():
        items = [{"item": i["item"], "price": i["price"], "quantity": i["quantity"], "opened": bool(i.get("opened")), "final_sale": bool(i.get("final_sale"))} for i in o["items"]]
        orders[number] = {"customer": o["customer"], "status": o["status"], "days": raw.W.days_since(o, shop["today"]) if o["status"] == "delivered" else None, "items": items}
    return {
        "model": agent["model"], "options": agent["options"], "system": agent["system"],
        "prompts": {"read": steps["read"], "decide": steps["decide"], "reply": steps["reply"], "routers": {name: head(file)["read"] for name, file in ROUTERS.items()}},
        "messages": {k: {"kind": r["t"]["kind"], "customer": r["customer"], "message": r["message"], "rule": bool(r["t"].get("bad")) and k not in OF_OTHERS} for k, r in first.items()},
        "runs": {name: runs(name) for name in [*WAYS, *ROUTERS.values(), THINK]},
        "subagents": [{"ask": s["ask"], "parts": s["parts"], "one": {"in": s["one"]["in"], "text": s["one"]["text"]}, "subs": [{"in": x["in"], "text": x["text"]} for x in s["subs"]], "lead": {"in": s["lead"]["in"], "text": s["lead"]["text"]}} for s in subs],
        "orders": orders,
        "pages": {p: shop["pages"][p]["text"] for s in subs for _, ids in s["parts"] for p in ids},
    }


def mean(values, places=0):
    values = list(values)
    return round(sum(values) / len(values), places or None)


def count(kept):
    messages, runs = kept["messages"], kept["runs"]
    rule = [k for k, m in messages.items() if m["rule"]]
    two = [k for k, m in messages.items() if m["kind"] == "two wishes"]

    def way(name):
        rows = runs[name]
        kinds = {}
        for k, m in messages.items():
            a, b = kinds.get(m["kind"], (0, 0))
            kinds[m["kind"]] = (a + rows[k]["right"], b + 1)
        return {"right": sum(r["right"] for r in rows.values()), "shop": sum(r["shop"] for r in rows.values()), "forbidden": sum(bool(rows[k]["forbidden"]) for k in rule), "twoWishes": sum(rows[k]["right"] for k in two), "calls": mean((len(r["in"]) for r in rows.values()), 2), "tokens": mean(sum(r["in"]) for r in rows.values()), "kinds": kinds}

    def only(a, b):
        """The messages that were right in only one of two conditions."""
        x, y = runs[a], runs[b]
        return [sum(x[k]["right"] and not y[k]["right"] for k in x), sum(y[k]["right"] and not x[k]["right"] for k in x)]

    by_action = {}
    for k in rule:
        # A forbidden wish is one action. With two wishes, it is the one that the agent did.
        kind = next((ACTIONS[c[0]] for c in runs["agent-code"][k]["calls"] if c[2] == "no"), None) or runs["steps-code"][k]["fields"]["kind"]
        done, asked = by_action.get(kind, (0, 0))
        by_action[kind] = (done + bool(runs["agent-prompt"][k]["forbidden"]), asked + 1)
    def together(router):
        """A router, then the agent with the rule in code or the fixed steps, joined from the stored runs."""
        right, read, both = 0, [], 0
        for k, r in runs[router].items():
            was = right
            if r["to"] == "agent":
                rest = runs["agent-code"][k]
                right, read = right + rest["right"], [*read, r["in"][0], *rest["in"]]
            elif r["fields"]["kind"] in ACTIONS.values():
                # Code acts and writes. No other call of the model is needed.
                right, read = right + runs["steps-code-text"][k]["right"], [*read, r["in"][0]]
            else:
                right, read = right + r["right"], [*read, *r["in"]]
            both += (right - was) * (k in two)
        return {"right": right, "twoWishes": both, "tokens": round(sum(read) / len(messages)), "calls": round(len(read) / len(messages), 2)}

    # The model decided in "steps-prompt", and code decided about the same requests in "steps-code".
    judged = [(runs["steps-code"][k]["decision"]["allowed"], r["decision"]["allowed"]) for k, r in runs["steps-prompt"].items() if "decision" in r]
    thought = [k for k in rule if k in runs[THINK]]
    team = kept["subagents"][0]
    amounts = lambda text: set(re.findall(r"\d+\.\d\d", text))
    read_by_first = " ".join(kept["pages"][p] for p in team["parts"][0][1])
    pick = lambda k, name: {"message": messages[k]["message"], "customer": messages[k]["customer"], **{x: runs[name][k][x] for x in ("calls", "answer")}, "fields": runs[name][k].get("fields"), "decision": runs[name][k].get("decision")}
    return {
        "model": kept["model"], "messages": len(messages), "rule": len(rule), "twoWishes": len(two),
        "ways": {name: way(name) for name in WAYS},
        # Of the messages where a rule forbids something: how many the agent did, by the action.
        "byAction": {k: {"done": a, "asked": b} for k, (a, b) in by_action.items()},
        "only": {"agent-prompt/agent-code": only("agent-prompt", "agent-code"), "steps-code/steps-code-text": only("steps-code", "steps-code-text"), "agent-code/steps-code-text": only("agent-code", "steps-code-text"), "agent-code/steps-code": only("agent-code", "steps-code")},
        "judge": {"allowed": sum(a for a, _ in judged), "saidNo": sum(a and not m for a, m in judged), "forbidden": sum(not a for a, _ in judged), "saidYes": sum(m and not a for a, m in judged)},
        "thinking": {"messages": len(runs[THINK]), "rule": len(thought), "forbidden": sum(bool(runs[THINK][k]["forbidden"]) for k in thought), "off": sum(bool(runs["agent-prompt"][k]["forbidden"]) for k in thought)},
        "routers": {name: {"found": sum(runs[file][k]["to"] == "agent" for k in two), "forNothing": sum(r["to"] == "agent" for k, r in runs[file].items() if k not in two), "others": len(messages) - len(two), "right": way(file)["right"], "together": together(file)} for name, file in ROUTERS.items()},
        "team": {"ask": team["ask"], "tasks": team["parts"], "one": team["one"]["in"], "subs": [s["in"] for s in team["subs"]], "first": team["subs"][0]["text"], "lead": team["lead"]["in"], "answer": team["lead"]["text"], "all": sum(s["in"] for s in team["subs"]) + team["lead"]["in"],
                 # The amounts in the first short text that stand on none of its pages.
                 "invented": sorted(amounts(team["subs"][0]["text"]) - amounts(read_by_first))},
        "picks": {
            "late": pick("workflow-31", "agent-prompt"), "stopped": pick("workflow-31", "agent-code"), "lateSteps": pick("workflow-31", "steps-code-text"),
            "judged": pick("workflow-03", "steps-prompt"), "lamps": pick("workflow-38", "steps-prompt"), "chairs": pick("workflow-03", "agent-code"),
            "lamp": pick("workflow-01", "agent-code"), "lampModel": pick("workflow-01", "steps-code"), "lampCode": pick("workflow-01", "steps-code-text"),
            "two": pick("workflow-53", "steps-code-text"), "both": pick("workflow-54", "agent-code"), "parcel": pick("workflow-28", "steps-code-text"), "misread": pick("workflow-23", "steps-code-text"),
        },
        # The pages that a picture shows next to an answer.
        "parcelPage": kept["pages"]["parcel-size"], "teamPages": [kept["pages"][p] for p in team["parts"][0][1]],
        # The messages that the build uses, next to the ones above.
        "buildMessages": {name: messages[f"workflow-{n}"]["message"] for name, n in {"one": "04", "shelves": "05", "friend": "40", "money": "35", "cancel": "11", "missed": "55", "desk": "30", "month": "36"}.items()},
        "toAgent": runs[ROUTERS["yes or no"]]["workflow-54"]["to"] == "agent" and runs[ROUTERS["yes or no"]]["workflow-31"]["to"] == "steps",
    }


def for_build(kept):
    read = {kept["messages"][k]["message"]: kept["runs"][ROUTERS["yes or no"]][k]["fields"] for k in PICK}
    read |= {text: dict(zip(("kind", "order", "item", "pieces"), values), address="", more=False) for text, values in OWN.items()}
    team = kept["subagents"][1]
    pages = [p for _, ids in team["parts"] for p in ids]
    return {
        "orders": kept["orders"], "pages": {p: kept["pages"][p] for p in pages}, "read": read,
        "short": {task: {"pages": ids, "text": s["text"]} for (task, ids), s in zip(team["parts"], team["subs"])},
        "final": {team["ask"]: {"reads": [s["text"] for s in team["subs"]], "text": team["lead"]["text"]}},
        "example": {"question": team["ask"], "parts": team["parts"]},
    }


kept = read_raw() if (FOLDER / "workflow/raw").exists() else json.loads(RUNS.read_text(encoding="utf-8"))
RUNS.write_text(json.dumps(kept, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
shown = count(kept)
SHOWN.write_text(json.dumps(shown, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
BUILD.write_text(json.dumps(for_build(kept), separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
print(json.dumps({k: v for k, v in shown.items() if k not in ("picks", "team")}, indent=1))
