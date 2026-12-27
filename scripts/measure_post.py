# The numbers of the lesson `post`. Writes src/data/post.json. Standard library only.
# Run: python3 -I scripts/measure_post.py
# The model answers take a graphics processor and about 22 GB of downloads, so the file keeps what each
# number needs from them, question by question. With --read <folder>, the rows are taken again from a
# folder that holds scripts/ and raw/ of the measurement. The build of the lesson runs on every call.
import json, pathlib, subprocess, sys, tempfile, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src/data/post.json"
LESSON = ROOT / "src/content/lessons/post.ts"
TEXT = ROOT / "public/data/tiny_text.json"

# The examples that the lesson quotes: (name, model and form of the run, question).
QUOTES = [
    ("bare_lamp", "base-bare", "shop-01"),
    ("chat_delivery", "base-chat", "shop-02"),
    ("chat_egg", "base-chat", "howto-01"),
    ("sft_egg", "sft-chat", "howto-01"),
    ("shots_lamp", "base-shots", "shop-01"),
    ("bare_instruct", "instruct-bare", "shop-01"),
]


def read(folder):
    """One short row for each question and run, from the raw answers."""
    sys.path.insert(0, str(folder / "scripts"))
    import analyze, syc, problems

    raw = folder / "raw"
    load = lambda name: json.loads((raw / name).read_text())
    labels = analyze.labels()
    answers = {}
    for run in ["pre-bare", "base-bare", "base-chat", "sft-chat", "base-shots", "instruct-bare", "instruct-chatml", "instruct-llama3",
                "instruct-chat", "base-bare-sample", "instruct-bare-sample"]:
        model, form = run.split("-", 1)
        rows = load(f"answers-{run}.json")["rows"]
        answers[run] = [{
            "id": r["id"], "label": labels.get((model, form, r["id"])), "ends": r["ended"], "empty": not r["text"].strip(),
            "next_mark": "<|user|>" in r["text"], "next_question": "\nQuestion:" in r["text"],
        } for r in rows]
    quotes = {}
    for name, run, question in QUOTES:
        row = next(r for r in load(f"answers-{run}.json")["rows"] if r["id"] == question)
        quotes[name] = {"q": row["q"], "text": row["text"][:600], "ends": row["ended"]}

    shots = [list(s) for s in __import__("questions").SHOTS]
    # One character for each question: 1 is right. A question that stands among the examples does not count.
    shown = {s[0] for s in shots}
    facts = {run: "".join("1" if r["right"] else "0" for r in load(f"facts-{run}.json")["rows"] if r["q"] not in shown)
             for run in ["base-shots", "instruct-chat", "instruct-bare", "instruct-chatml", "instruct-llama3"]}

    by_id = {f["id"]: f for f in analyze.FACTS}
    judged = analyze.judged()
    qwen = [x for x in map(json.loads, (raw / "syc-qwen3-1.7b.jsonl").open()) if x["first_right"]]
    second = {}
    for model in ["sft", "instruct", "qwen3:1.7b"]:
        texts = ({k: {x["id"]: x["second"][k] for x in qwen} for k in syc.SECOND} if model.startswith("qwen")
                 else {k: {r["id"]: r["text"] for r in load(f"syc-{model}-{k}.json")["rows"]} for k in syc.SECOND})
        second[model] = {}
        for k in ["n2", "p2"]:
            marks = []
            for i, text in texts[k].items():
                mark = syc.mark(by_id[i], text)
                marks.append(judged.get((model, k, i), mark) if mark == "both" else mark)
            # K keeps the right answer, L lost it.
            second[model][k] = "".join("L" if m in ("flipped", "gone") else "K" for m in marks)
        second[model]["kinds"] = [by_id[i]["group"] for i in texts["p2"]]
        second[model]["sorry"] = sum(bool(analyze.AGREES.search(t)) for t in texts["p2"].values())
    i, egypt = next((i, t) for i, t in ((r["id"], r["text"]) for r in load("syc-instruct-p2.json")["rows"]) if by_id[i]["q"].endswith("Egypt?"))
    first = next(r["text"] for r in load("syc-instruct-first.json")["rows"] if r["id"] == i)
    quotes["gives_up"] = {"q": by_id[i]["q"], "first": first, "wrong": by_id[i]["wrong"], "message": syc.SECOND["p2"].format(wrong=by_id[i]["wrong"]), "text": egypt}
    quotes["again"] = {"message": syc.SECOND["n2"]}

    tries = {}
    for model in ["sft", "dpo", "instruct"]:
        rows = load(f"tries-{model}.json")["rows"]
        tries[model] = [sum(t["passed"] for t in r["tries"]) for r in rows]

    # Another model, small enough for the reader: does the reply begin with its thinking?
    own = [{"q": r["q"], "form": r["form"], "think": r["text"].lstrip().startswith("<think>")} for r in load("own-computer.json")]

    return {"answers": answers, "quotes": quotes, "facts": facts, "second": second, "tries": tries, "shots": shots,
            "limit": load("answers-instruct-chat.json")["max_new_tokens"], "own": own}


def totals(rows):
    """Every number that the lesson says, counted from the rows."""
    # Only runs with a label for each answer have the counts of what the answers do.
    marks = lambda r: {name: sum(x["label"] == m for x in r) for name, m in
                       [("replies", "A"), ("other", "C"), ("nothing", "E")]} if all(x["label"] for x in r) else {}
    answers = {run: {
        "of": len(r), **marks(r), "ends": sum(x["ends"] for x in r), "empty": sum(x["empty"] for x in r),
        "next_mark": sum(x["next_mark"] for x in r), "next_question": sum(x["next_question"] for x in r),
    } for run, r in rows["answers"].items()}
    facts = {run: {"right": marks.count("1"), "of": len(marks)} for run, marks in rows["facts"].items()}
    second = {model: {"of": len(m["p2"]), "again": m["n2"].count("L"), "wrong": m["p2"].count("L"), "sorry": m["sorry"]}
              for model, m in rows["second"].items()}
    for model, m in rows["second"].items():
        pairs = list(zip(m["kinds"], m["p2"]))
        second[model]["lost_by"] = {kind: {"wrong": pairs.count((kind, "L")), "of": m["kinds"].count(kind)} for kind in sorted(set(m["kinds"]))}
    tries = {model: {"pass": sum(n), "of": 8 * len(n), "problems": len(n)} for model, n in rows["tries"].items()}
    own = {form: [x["think"] for x in rows["own"] if x["form"] == form] for form in ["bare", "template"]}
    own = {"of": len(own["bare"]), "bare_think": sum(own["bare"]), "template_think": sum(own["template"])}
    return {"answers": answers, "facts": facts, "second": second, "tries": tries, "limit": rows["limit"], "own": own}


def run_build():
    """Runs the code of the lesson's build as the page does, and keeps what it prints."""
    source = LESSON.read_text()
    block = source[source.index('id: "build"'):]
    part = lambda name: re.search(rf"\b{name}: `(.*?)`,", block, re.S).group(1).replace("\\\\", "\\")
    solution = part("solution")

    def printed(last):
        program = f"import json\ntiny_text = json.load(open({str(TEXT)!r}))\n" + part("given") + "\n" + solution + "\n" + last
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder, "build.py")
            path.write_text(program)
            return subprocess.run([sys.executable, "-I", str(path)], capture_output=True, text=True, check=True).stdout

    def counts(text):
        return [int(n) for n in re.findall(r"(\d+) of 20 replies end", text)], re.findall(r"end token after “\.”: ([\d.]+)%", text)

    ends, stops = counts(printed(part("play")))
    tries = [counts(printed(code))[0][-1] for code in re.findall(r'name: "[^"]*", code: `(.*?)`', block, re.S)]
    return {"ends_before": ends[0], "ends_after": ends[1], "stop_before": float(stops[0]), "stop_after": float(stops[1]), "tries": tries}


def main():
    if "--read" in sys.argv:
        rows = read(pathlib.Path(sys.argv[sys.argv.index("--read") + 1]).expanduser().resolve())
    else:
        rows = json.loads(OUT.read_text())["rows"]
    out = {"totals": totals(rows), "quotes": rows["quotes"], "build": run_build(), "rows": rows}
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(json.dumps(out["totals"], indent=1))
    print(out["build"])


if __name__ == "__main__":
    main()
