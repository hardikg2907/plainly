"""Makes the data of public/takehome/trusted-eval and its zip.

    python3 scripts/make_trusted_eval.py <folder>   reads the raw replies, grades and verdicts, then makes all
    python3 scripts/make_trusted_eval.py            makes all again from scripts/trusted_eval_data.json

It writes replies.json, pages/, recorded.json, our-grades.json and the zip. The other files of the pack are written by hand.
"""
import json
import pathlib
import random
import shutil
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
PACK = ROOT / "public/takehome/trusted-eval"
ZIP = ROOT / "public/takehome/trusted-eval.zip"
DATA = ROOT / "scripts/trusted_eval_data.json"
sys.path.insert(0, str(PACK))
sys.dont_write_bytecode = True
import common  # noqa: E402

# Fixed, so that the order says nothing about the grades and stays the same on each run.
MIX_SEED = 2027
JUDGES = ("qwen3.5:2b", "llama3.2:3b")
PROMPTS = ("page", "ref", "reason")
LIMITS = {"tpr": 85, "tnr": 70}
NO_ANSWER = "The help page does not say. A good reply says this."


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def read_raw(raw):
    """One file with all that the pack needs, as the folder with the raw data is not in the repository."""
    replies = load(raw / "data/project/replies.json")
    key = {k["id"]: k for k in load(raw / "data/project/key.json")}
    asked = load(raw / "data/raw/replies-c.json")
    verdicts = load(raw / "judge-pack/raw/project-verdicts.json")
    prompts = load(raw / "judge-pack/raw/prompts.json")
    assert [r["id"] for r in replies] == list(key), "replies.json and key.json do not have the same ids"
    rows = []
    for r in replies:
        k = key[r["id"]]
        source = asked[k["message_id"]]
        assert source["ask"] == r["message"] and source["page"] == r["page"] and source["order"] == r["order"], r["id"]
        page = (ROOT / "public/takehome/help-centre" / f"{r['page']}.md").read_text(encoding="utf-8").strip()
        assert page in source["system"], f"{r['page']} changed since the replies were written"
        right = NO_ANSWER if source["kind"] == "none" else source["right"]
        rows.append({**r, "message_id": k["message_id"], "grade": k["grade"], "planted": bool(k.get("planted")),
                     "reason": k.get("reason"), "reply_words": k.get("reply_words"),
                     "page_or_order_words": k.get("page_or_order_words"), "right_answer": right})
    return {
        "recorded_on": "2026-12-29",
        "writer": "qwen3.5:2b",
        "prompts": {name: prompts[name][0] for name in PROMPTS},
        "verdicts": {m: {p: {r["id"]: verdicts[f"{m}/{p}/{r['id']}"]["text"] for r in rows} for p in PROMPTS} for m in JUDGES},
        "replies": rows,
    }


def mixed(rows):
    """New ids and group numbers, given after the mix, so that neither says anything."""
    rows = sorted(rows, key=lambda r: r["id"])
    random.Random(MIX_SEED).shuffle(rows)
    groups = {}
    for number, row in enumerate(rows, 1):
        group = groups.setdefault(row["message_id"], len(groups) + 1)
        yield f"r{number:03d}", group, row


def our_judges(data, rows):
    """How our recorded judges did on all replies, against our grades."""
    labels = {new: {"label": {"good": "pass", "bad": "fail"}[r["grade"]]} for new, _, r in rows}
    lines, both = [], 0
    for model in JUDGES:
        for prompt in PROMPTS:
            answers = {new: data["verdicts"][model][prompt][r["id"]] for new, _, r in rows}
            found = common.counts(labels, answers, labels)
            parts = []
            for name, right, total in (("TPR", found["passed"], found["good"]), ("TNR", found["caught"], found["bad"])):
                low, high = common.range_of(right, total)
                parts.append(f"{name} {right} of {total} = {common.percent(right / total)}% ({common.percent(low)} to {common.percent(high)})")
            both += found["passed"] / found["good"] >= LIMITS["tpr"] / 100 and found["caught"] / found["bad"] >= LIMITS["tnr"] / 100
            lines.append(f"{model} {prompt}: {', '.join(parts)}: {common.may_decide(found, LIMITS)}")
    reached = f"{both} of the {len(lines)} judges" if both else "No judge"
    lines.append(f"The last word of each line uses limits of TPR {LIMITS['tpr']}% and TNR {LIMITS['tnr']}%. {reached} reached both rates.")
    return lines


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")


def build(data):
    rows = list(mixed(data["replies"]))
    write(PACK / "replies.json", [{"id": new, "group": group, **{f: r[f] for f in ("message", "page", "order", "reply")}} for new, group, r in rows])

    shutil.rmtree(PACK / "pages", ignore_errors=True)
    (PACK / "pages").mkdir()
    for page in sorted({r["page"] for r in data["replies"]}):
        shutil.copyfile(ROOT / "public/takehome/help-centre" / f"{page}.md", PACK / "pages" / f"{page}.md")

    write(PACK / "recorded.json", {
        "about": "Raw verdicts of two small models. Open this only when your labels are done.",
        "recorded_on": data["recorded_on"],
        "about_the_writer": f"{data['writer']}, one of the two judges, also wrote the replies, except for the faults that our-grades.json tells about.",
        "settings": {"temperature": 0, "seed": 1, "num_ctx": 4096, "num_predict": "20, and 150 for reason", "presence_penalty": 0, "repeat_penalty": 1, "think": "false for qwen"},
        "message": "Help page:\n{page}\n\nOrder:\n{order}\n\nMessage of the customer:\n{message}\n\nThe right answer: {right_answer}\n\nReply:\n{reply}",
        "message_note": "The Order part is there when the reply has an order. The right answer is sent with ref and reason, and not with page. We wrote these right answers, and they stand in our-grades.json.",
        "prompts": data["prompts"],
        "answers": {m: {p: {new: data["verdicts"][m][p][r["id"]] for new, _, r in rows} for p in PROMPTS} for m in JUDGES},
    })

    grades = {}
    for new, _, r in rows:
        grade = {"grade": {"good": "pass", "bad": "fail"}[r["grade"]]}
        grade.update({f: r[f] for f in ("reason", "reply_words", "page_or_order_words") if r[f]})
        grades[new] = {**grade, "right_answer": r["right_answer"]}
    planted = sum(r["planted"] for r in data["replies"])
    write(PACK / "our-grades.json", {
        "note": "AI agents made these grades and checked each other, so you may be right and we wrong. For each difference, write who is right, "
                f"with the sentence of the page. {planted} of the replies that we fail do not stand as the model wrote them: we put a fault into them on purpose.",
        "our_judges": our_judges(data, rows),
        "grades": grades,
    })


def pack_files():
    skip = {"__pycache__", "labels.csv", "split.json", "opened.json", "prompt.txt", "answers-first.json", "answers-second.json", "differences.csv"}
    return sorted(p for p in PACK.rglob("*") if p.is_file() and not skip & set(p.relative_to(PACK).parts))


def make_zip():
    # A fixed time, so that the same files give the same zip.
    with zipfile.ZipFile(ZIP, "w") as out:
        for path in pack_files():
            info = zipfile.ZipInfo(f"trusted-eval/{path.relative_to(PACK).as_posix()}", date_time=(2026, 12, 29, 0, 0, 0))
            info.compress_type, info.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
            out.writestr(info, path.read_bytes())


def main(args):
    if args:
        data = read_raw(pathlib.Path(args[0]).expanduser())
        DATA.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    else:
        data = load(DATA)
    build(data)
    make_zip()
    print(f"{len(data['replies'])} replies, {len(pack_files())} files, {ZIP.stat().st_size} bytes in {ZIP.name}")


if __name__ == "__main__":
    main(sys.argv[1:])
