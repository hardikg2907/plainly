# How often does a small model find the answer with one fixed search, and how often when it searches by itself?
# 60 questions: 30 with the answer on one page, and 30 where one page names a part and only the page of the part has the number.
# Writes src/data/agentic-answers.json (the runs), src/data/agentic.json (what the lesson shows) and public/data/agentic_pages.json (the build).
# Run: python3 scripts/measure_agentic.py
# It asks no model. The runs were made with qwen3.5:2b in Ollama 0.40.23, over the 191 pages of the shop in scripts/agents_shop, by the scripts in scripts/agents_runs.
# When its folder is there, the script reads the runs again. Without it, it counts the runs in agentic-answers.json.
import json, math, os, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
RUNS = ROOT / "src/data/agentic-answers.json"
SHOWN = ROOT / "src/data/agentic.json"
BUILD = ROOT / "public/data/agentic_pages.json"
FOLDER = pathlib.Path(os.environ.get("PLAINLY_AGENTS", pathlib.Path.home() / ".cache/plainly/agents"))

# given: only the right pages. fixed3, 10 and 20: one search, and the best pages in the prompt. agent: the model searches.
# sentence: one more rule in the system prompt. These four go on from the runs of agent, after our code sent the answer back:
# numbers: when a number has no place. lead: when a part was not looked up. always: after each answer. checks: the three checks of the build.
# both: the three checks too, but on the runs of sentence.
WAYS = {"given": "given", "fixed3": "fixed3", "fixed10": "fixed10", "fixed20": "fixed20", "agent": "agent", "thinking": "agent-think", "sentence": "sentence", "numbers": "check", "lead": "lead", "always": "blind", "checks": "build", "both": "../raw-both/build"}
SETS = ["one", "two"]
FOR_BUILD = ["two-01", "two-11", "two-10", "two-13", "one-04", "one-11", "one-13", "one-19", "one-29"]
WORDS = {"two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10, "twelve": 12, "fourteen": 14, "thirty": 30, "fifty": 50}


def rows(name):
    return [json.loads(line) for line in (FOLDER / f"agentic/raw/{name}.jsonl").open(encoding="utf-8")]


def replies(run):
    """The replies of one run, with the message that our code sent after a reply, if it did."""
    sizes, out = iter(run["steps"]), []
    for m in run["messages"][2:]:
        if m["role"] == "assistant":
            out.append({"text": m["content"].strip(), "calls": [{"name": c["function"]["name"], "input": c["function"]["arguments"]} for c in m.get("tool_calls") or []]})
        elif m["role"] == "user":
            out[-1]["note"] = m["content"]
    # The runs that go on hold the replies of `agent` too, and the sizes of the new ones only.
    for reply, size in zip(out[-len(run["steps"]):] if run["steps"] else [], sizes):
        reply.update({"in": size["in"], "out": size["out"], "seconds": size["seconds"]})
    return out


def read_raw():
    sys.dont_write_bytecode = True
    sys.path[:0] = [str(ROOT / "scripts/agents_runs/agentic"), str(ROOT / "scripts/agents_shop")]
    import count as graded  # a pattern finds the number, and read.json has the grades that changed after reading
    from world import DATA
    kept = {"pages": {name: page["text"] for name, page in DATA["pages"].items()}, "ways": {}, "whole": {}}
    for way, file in WAYS.items():
        head, *runs = rows(file)
        one = {"thinking": head["think"], "options": head["options"], "limit": head["limit"], "system": head["system"], "after": head.get("after", ""), "runs": []}
        for run in sorted(runs, key=lambda r: r["key"]):
            # An answer of `both` that did not go back keeps the grade that it had.
            saw = graded.look(("both" if run["note"] else "sentence") if way == "both" else file, run)
            sizes = {k: [s[k] for s in run["steps"]] for k in ("in", "out", "seconds")}
            short = {"id": run["key"], "question": run["message"], "end": run["end"], "right": saw["grade"] == "right", "answer": saw["answer"], **sizes}
            if "pages" in run:
                short["pages"] = run["pages"]
            else:
                short["calls"] = [[c["tool"], *c["args"].values()] for c in run["log"]]
            if way in ("checks", "both"):
                short.update(note=run["note"], second=run["second"])
            one["runs"].append(short)
        kept["ways"][way] = one
        if way in ("agent", "checks"):
            kept["whole"][way] = {r["key"]: replies(r) for r in runs if r["key"] in FOR_BUILD}
    kept["need"] = {key: [args["page"] for call, args in task["path"] if call == "read_page"] for key, task in graded.TASKS.items()}
    return kept


def words(text):
    return re.findall("[a-z]+-[0-9]+|[a-z0-9]+", text.lower())


def ranks(pages, query):
    """BM25 over whole pages, as in the build: the names of the pages, best first."""
    docs = {name: words(text) for name, text in pages.items()}
    mean, scores = sum(map(len, docs.values())) / len(docs), {}
    for word in sorted(set(words(query))):
        have = [name for name in docs if word in docs[name]]
        rare = math.log(1 + (len(docs) - len(have) + 0.5) / (len(have) + 0.5))
        for name in have:
            f = docs[name].count(word)
            scores[name] = scores.get(name, 0) + rare * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * len(docs[name]) / mean))
    return sorted(scores, key=lambda name: (-round(scores[name], 9), name))


def numbers(text):
    found = {float(n.replace(",", "") if re.fullmatch("[0-9]{1,3}(,[0-9]{3})+", n) else n.replace(",", ".")) for n in re.findall("[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+[.,][0-9]+|[0-9]+", text)}
    return found | {float(WORDS[w]) for w in re.findall("[a-z]+", text.lower()) if w in WORDS}


def parts(text):
    return set(re.findall("[A-Z]+-[0-9]+", text))


def count(kept):
    pages, need = kept["pages"], kept["need"]
    # Only a part with a page of its own counts, so a list of error codes sets nothing off.
    titled = set().union(*(parts(t.split("\n")[0]) for t in pages.values()))
    runs = {way: {r["id"]: r for r in one["runs"]} for way, one in kept["ways"].items()}
    of = lambda way, kind: [r for r in runs[way].values() if r["id"].startswith(kind)]
    opened = lambda r: r["pages"] if "pages" in r else [c[1] for c in r["calls"] if c[0] == "read_page" and c[1] in pages]
    texts = lambda r: [pages[name] for name in opened(r)]
    no_place = lambda r: bool(numbers(r["answer"]) - set().union(numbers(r["question"]), *map(numbers, texts(r))))
    unread = lambda r: bool(titled & set().union(*map(parts, texts(r)), set()) - set().union(*(parts(t.split("\n")[0]) for t in texts(r)), set()))
    mean = lambda way, kind, what: sum(sum(r[what]) for r in of(way, kind)) / len(of(way, kind))
    table = {way: {kind: {"right": sum(r["right"] for r in of(way, kind)), "runs": len(of(way, kind)), "calls": round(sum(len(r["in"]) for r in of(way, kind)) / 30, 1), "in": round(mean(way, kind, "in")), "seconds": round(mean(way, kind, "seconds"), 1)} for kind in SETS} for way in kept["ways"]}

    early = [r for r in of("agent", "two") if not r["right"]]
    none = [r for r in of("agent", "one") if not opened(r)]
    # Before the checks, 7 of the answers that are not right state something false. We read them. The others state nothing, or have no answer.
    false_before = ["one-01", "one-11", "one-13", "one-19", "one-21", "one-24", "two-10"]
    assert not any(runs["agent"][key]["right"] for key in false_before)
    returns = {14.0, 30.0}  # the days in the two rules for returns, which stand in the system prompt
    failures = {
        "two": {"wrong": len(early), "readFirst": sum(need[r["id"]][0] in opened(r) for r in early), "readSecond": sum(need[r["id"]][1] in opened(r) for r in early), "limit": sum(r["end"] == "limit" for r in early), "invented": sum(no_place(r) for r in early), "unread": sum(unread(r) for r in early), "unreadRight": sum(unread(r) for r in of("agent", "two") if r["right"])},
        "one": {"wrong": sum(not r["right"] for r in of("agent", "one")), "noPage": len(none), "noPageRight": sum(r["right"] for r in none), "noPageFalse": sum(r["id"] in false_before for r in none), "fromPrompt": sum(r["id"] in false_before and bool(numbers(r["answer"]) & returns) for r in none), "earbuds": runs["agent"]["one-08"]["answer"], "unreadRight": sum(unread(r) and r["right"] for r in of("agent", "one")), "unread": sum(unread(r) for r in of("agent", "one"))},
    }
    failures["two"]["noNumber"] = failures["two"]["wrong"] - failures["two"]["limit"] - failures["two"]["invented"]
    more = {way: {"wrong": sum(not r["right"] for r in of(way, "two")), "noPlace": sum(no_place(r) for r in of(way, "two") if not r["right"])} for way in ("fixed3", "fixed10", "fixed20")}
    found = {k: sum(set(need[r["id"]]) <= set(ranks(pages, r["question"])[:k]) for r in of("agent", "two")) for k in (3, 10, 20, 30, 50)}

    # The finished build. An answer goes out when the second look finds nothing.
    after, before = runs["checks"], runs["agent"]
    sent = lambda r: bool(r["answer"]) and not r["second"]
    build = {"before": sum(r["right"] for r in before.values()), "falseBefore": len(false_before), "back": sum(bool(r["note"]) for r in after.values()), "backRight": sum(bool(r["note"]) and before[k]["right"] for k, r in after.items()), "right": sum(sent(r) and r["right"] for r in after.values()), "wrong": [k for k, r in after.items() if sent(r) and not r["right"]], "notFound": sum(not sent(r) for r in after.values()), "heldRight": [k for k, r in after.items() if not sent(r) and r["right"]], "lostRight": [k for k, r in after.items() if not sent(r) and before[k]["right"]], "calls": sum(len(r["in"]) for r in after.values()), "in": round(sum(sum(r["in"]) for r in after.values()) / 60), "seconds": round(sum(sum(r["seconds"]) for r in after.values()) / 60, 1), "one": sum(sent(r) and r["right"] for r in of("checks", "one")), "two": sum(sent(r) and r["right"] for r in of("checks", "two")), "secondsTwo": round(mean("agent", "two", "seconds") + mean("checks", "two", "seconds"), 1)}
    always = {"right": sum(r["right"] for r in runs["always"].values()), "calls": sum(len(r["in"]) for r in runs["always"].values()), "onlyHere": sum(r["right"] and not (sent(after[k]) and after[k]["right"]) for k, r in runs["always"].items()), "onlyChecks": sum(sent(after[k]) and after[k]["right"] and not r["right"] for k, r in runs["always"].items()), "seconds": round(sum(sum(r["seconds"]) for r in runs["always"].values()) / 60, 1), "noAnswer": sum(r["end"] == "limit" for r in runs["always"].values())}
    always.update(one=table["always"]["one"]["right"], two=table["always"]["two"]["right"], secondsTwo=round(mean("agent", "two", "seconds") + mean("always", "two", "seconds"), 1))
    # With one more rule in the system prompt, two false answers were left. We read them. The checks find both.
    false_rule = ["one-21", "two-08"]
    assert not any(runs["sentence"][key]["right"] for key in false_rule)
    rule = {"right": sum(r["right"] for r in runs["sentence"].values()), "false": len(false_rule), "found": sum(not opened(runs["sentence"][key]) or no_place(runs["sentence"][key]) or unread(runs["sentence"][key]) for key in false_rule), "bank": runs["sentence"]["one-21"]["answer"]}
    then = runs["both"]
    both = {"right": sum(sent(r) and r["right"] for r in then.values()), "false": sum(sent(r) and not r["right"] for r in then.values()), "notFound": sum(not sent(r) for r in then.values()), "back": sum(bool(r["note"]) for r in then.values()), "backRight": sum(bool(r["note"]) and runs["sentence"][k]["right"] for k, r in then.items()), "calls": sum(len(r["in"]) for r in then.values()), "one": sum(sent(r) and r["right"] for r in of("both", "one")), "two": sum(sent(r) and r["right"] for r in of("both", "two")), "secondsTwo": round(mean("sentence", "two", "seconds") + mean("both", "two", "seconds"), 1)}
    single = {"numbers": {"flags": sum(no_place(r) for r in early), "rightAfter": table["numbers"]["two"]["right"]}, "lead": {"flags": failures["two"]["unread"], "rightAfter": table["lead"]["two"]["right"]}}

    nord = ranks(pages, before["two-01"]["question"])
    # The number that the model took with 20 pages belongs to another part.
    other = [name for name in runs["fixed20"]["two-01"]["pages"] if numbers(pages[name]) & (numbers(runs["fixed20"]["two-01"]["answer"]) - numbers(before["two-01"]["question"]) - {72.0})]
    picks = {key: {"question": before[key]["question"], "replies": kept["whole"]["agent"][key]} for key in ("two-01", "two-11", "one-13", "one-04")}
    picks.update({key: {"question": before[key]["question"], "replies": merged(kept, key)} for key in ("two-01", "two-10", "two-13", "one-13", "one-19", "one-29", "one-11")})
    picks = {key: {**run, "replies": [{k: v for k, v in reply.items() if k in ("text", "calls", "note")} for reply in run["replies"]]} for key, run in picks.items()}
    shown_pages = ["chair-nord", "spring-g-72", "desk-fjord", "motor-m-18", "chair-wren", "spring-g-57", "refund-policy", "lost-deliveries", "signed-out", "shipping-costs", "desk-ember", "spring-g-14", "errors-15"]
    return {
        "table": table, "failures": failures, "more": more, "found": found, "build": build, "always": always, "rule": rule, "both": both, "single": single,
        "nord": {"rank": nord.index("spring-g-72") + 1 if "spring-g-72" in nord else None, "top": nord[:3], "fixed3": runs["fixed3"]["two-01"]["answer"], "fixed20": runs["fixed20"]["two-01"]["answer"], "otherPart": other},
        "hand": {"one": [runs["fixed3"]["one-04"]["in"], before["one-04"]["in"]], "two": [runs["fixed3"]["two-11"]["in"], before["two-11"]["in"]]},
        "shop": {"pages": len(pages), "springs": sum(name.startswith("spring") for name in pages)},
        "picks": picks, "pages": {name: pages[name] for name in shown_pages},
    }


def merged(kept, key):
    """The replies of `agent`, and then the ones after the message of our code."""
    first, then = kept["whole"]["agent"][key], kept["whole"]["checks"][key]
    return first + then[len(first):] if len(then) <= len(first) else [{**new, **old} for new, old in zip(then, first)] + then[len(first):]


def for_build(kept):
    out = {"pages": kept["pages"], "runs": {}}
    for key in FOR_BUILD:
        question = next(r["question"] for r in kept["ways"]["agent"]["runs"] if r["id"] == key)
        out["runs"][question] = [{k: v for k, v in reply.items() if k != "seconds"} for reply in merged(kept, key)]
    return out


kept = read_raw() if (FOLDER / "agentic/raw").exists() else json.loads(RUNS.read_text(encoding="utf-8"))
RUNS.write_text(json.dumps(kept, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
shown = count(kept)
# The page of the lesson loads this file, so it holds only the ways and the counts that stand there. The print below has all of them.
IN_LESSON = ("given", "fixed3", "fixed20", "agent", "thinking", "sentence")
site = {k: v for k, v in shown.items() if k not in ("more", "found")}
site["table"] = {way: {kind: {k: v for k, v in counts.items() if k in ("right", "runs", "seconds")} for kind, counts in shown["table"][way].items()} for way in IN_LESSON}
site["pages"] = {name: text for name, text in shown["pages"].items() if name != "errors-15"}
SHOWN.write_text(json.dumps(site, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
BUILD.write_text(json.dumps(for_build(kept), separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
print(json.dumps({k: v for k, v in shown.items() if k not in ("picks", "pages")}, indent=1))
