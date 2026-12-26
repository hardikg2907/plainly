"""The numbers of the lesson `docs`, on made-up files of the shop Deskly.
Run: python3 scripts/measure_docs.py ~/.cache/plainly/answers
It reads docs-table-rules.json, docs-search.json, docs-ocr.json, docs-extracted.json, docs-answers.json, docs-header.json
and docs-table-parse.json from that folder, and the grades in src/data/docs-grades.json.
Without docs-table-rules.json it asks Ollama again, so the main test can be repeated from this file alone.
The other files come from PDF files and from macOS text recognition; the sheet of codes used random.seed(7)."""
import json, random, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src/data"
MODEL, OPTIONS = "qwen3.5:2b", {"temperature": 0, "seed": 1, "num_ctx": 4096, "num_predict": 120}
EMBEDDING = "embeddinggemma"
RULE = "Answer the question with only the pages below. Answer in one short sentence."
RULES = {"rule": RULE + " If the pages do not say it, say that you don't know.", "noRule": RULE}

COLUMNS = ["Product", "Part", "Price in euros", "Pieces in stock", "Delivery in days", "Guarantee in months"]
ROWS = [r.split("|") for r in """Oslo desk|Leg set|42|18|6|24
Oslo desk|Cable tray|15|7|3|12
Oslo desk|Desk top|89|4|12|24
Oslo desk|Screw bag|3|55|2|6
Bergen desk|Leg set|48|9|8|24
Bergen desk|Crank handle|11|23|4|12
Bergen desk|Desk top|95|2|14|24
Bergen desk|Motor|120|5|10|36
Nilo chair|Wheel set|14|31|3|12
Nilo chair|Gas lift|27|16|7|36
Nilo chair|Arm rest|19|8|5|12
Nilo chair|Seat cover|22|13|9|6
Tova chair|Wheel set|17|6|4|12
Tova chair|Gas lift|31|11|6|36
Tova chair|Back frame|44|3|15|24
Tova chair|Head rest|26|14|5|12
SKU-4417 lamp|Bulb|6|40|2|6
SKU-4417 lamp|Switch|8|25|3|12
SKU-4417 lamp|Shade|18|12|8|12
SKU-4471 lamp|Bulb|7|33|3|6
SKU-4471 lamp|Base|29|5|11|24
SKU-4471 lamp|Cable|9|21|4|12
SKU-4741 lamp|Foot switch|12|10|6|12
SKU-4741 lamp|Pole|34|7|9|24
Fjord shelf|Board|21|15|7|24
Fjord shelf|Wall bracket|5|60|2|12
Fjord shelf|Side panel|37|4|13|24
Aro stool|Seat|24|9|5|12
Aro stool|Foot ring|13|19|8|12
Aro stool|Leg|10|28|4|6""".split("\n")]
# Each question with the row that holds its answer.
QUESTIONS = [("How much is a new set of legs for the Oslo desk?", 0), ("How many cable trays for the Oslo desk do you have?", 1),
    ("How long until a new Bergen desk top arrives?", 6), ("What is the price of a motor for the Bergen desk?", 7),
    ("How long is the guarantee on a Nilo chair gas lift?", 9), ("Are there Nilo chair arm rests in stock, and how many?", 10),
    ("How many days does a Tova chair back frame take to come?", 14), ("What does a head rest for the Tova chair cost?", 15),
    ("How many months of guarantee does the SKU-4417 lamp switch have?", 17), ("How many bulbs for the SKU-4471 lamp are left?", 19),
    ("How fast can you send a base for the SKU-4471 lamp?", 20), ("What do I pay for a pole for the SKU-4741 lamp?", 23),
    ("How many wall brackets for the Fjord shelf are there?", 25), ("For how long is an Aro stool foot ring covered?", 28)]
bare = lambda r: " | ".join(r)
named = lambda r: ". ".join(f"{c}: {v}" for c, v in zip(COLUMNS, r)) + "."
FORMS = {"bare": ("rows without names", lambda g: "\n".join(map(bare, g))),
         "top": ("names on top of each piece", lambda g: "\n".join([bare(COLUMNS), *map(bare, g)])),
         "named": ("names in each row", lambda g: "\n".join(map(named, g)))}
SHOWN = 28  # the foot ring of the Aro stool
# One row makes one chunk, as in the code of the lesson. Only the header row stands above a block of five rows.
SIZE = {"bare": 1, "top": 5, "named": 1}
group = lambda form, i: ROWS[i - i % SIZE[form]:i - i % SIZE[form] + SIZE[form]]


def generate():
    out = []
    for rule in ["rule", "noRule"]:
        for form, (label, make) in FORMS.items():
            for q, i in QUESTIONS:
                body = {"model": MODEL, "stream": False, "think": False, "options": OPTIONS,
                        "prompt": f"{RULES[rule]}\n\n{make(group(form, i))}\n\nQuestion: {q}"}
                request = urllib.request.Request("http://127.0.0.1:11434/api/generate", json.dumps(body).encode(), {"content-type": "application/json"})
                with urllib.request.urlopen(request, timeout=900) as reply:
                    answer = json.load(reply)["response"].strip()
                out.append({"rule": "without it" if rule == "noRule" else "with the don't-know rule", "form": label, "q": q, "answer": answer})
    return out


# The codes of the scanned sheet. The last 12 use only characters that look alike.
def sheet():
    random.seed(7)
    pick = lambda alphabet, n: "".join(random.choice(alphabet) for _ in range(n))
    return ([f"E-{pick('0123456789', 3)}" for _ in range(10)] + [f"SKU-{pick('0123456789', 4)}" for _ in range(8)]
            + [f"SN-{pick('B8O0I1S5Z2', 6)}" for _ in range(12)])


def write(name, value):
    (DATA / name).write_text(json.dumps(value, indent=1, ensure_ascii=False) + "\n")


def main(folder):
    saved = folder / "docs-table-rules.json"
    if not saved.exists():
        saved.write_text(json.dumps(generate(), indent=1))
        sys.exit("New answers are saved. Grade them by reading, in src/data/docs-grades.json, and run again.")
    load = lambda name: json.loads((folder / name).read_text())
    answers = load("docs-table-rules.json")
    said = lambda rule, form: [a["answer"] for a in answers if a["rule"] == rule and a["form"] == FORMS[form][0]]
    grades = json.loads((DATA / "docs-grades.json").read_text())
    counts = {rule: {form: {"right": g.count("R"), "wrong": g.count("W"), "none": g.count("N")} for form, g in grades[rule].items()} for rule in ["noRule", "rule"]}
    runs = {r["variant"]: r for r in load("docs-search.json")["runs"] if r["doc"] == "parts"}
    found = {form: runs[f"{FORMS[form][0]}, {SIZE[form]} row per piece"] for form in FORMS}
    at = [i for _, i in QUESTIONS].index(SHOWN)
    header = {r["variant"]: r for r in load("docs-header.json") if r["size"] == 60}
    tool = load("docs-table-parse.json")
    write("docs-table.json", {
        "model": MODEL, "temperature": OPTIONS["temperature"], "embedding": EMBEDDING,
        "n": len(QUESTIONS), "rows": len(ROWS), "columns": COLUMNS,
        "found": {form: run["top3"] for form, run in found.items()},
        **counts,
        "shown": {"question": QUESTIONS[at][0], "row": ROWS[SHOWN], "found": found["bare"]["questions"][at]["rank"],
                  "bare": said("without it", "bare")[at], "named": said("without it", "named")[at]},
        "block": group("top", SHOWN),
        "grades": grades["noRule"],
        "examples": [{"answer": said("without it", "bare")[i], "right": grades["noRule"]["bare"][i] == "R"} for i in (0, 6, 1, 12)],
        "tool": {"default": tool["default_settings"], "helped": tool["with_top_line"], "rows": tool["n"]},
        "header": {"kept": header["raw / pypdf"]["right_page_top3"], "dropped": header["repaired (repeated lines out)"]["right_page_top3"], "n": header["raw / pypdf"]["n"]},
    })

    sheets = {r["file"].split("/")[1].split("-")[0]: r for r in load("docs-ocr.json") if r["language_correction"] == "on"}
    good, low = sheets["a"], sheets["d"]
    wrong = good["codes"]["which"]
    write("docs-scan.json", {
        "codes": good["codes"]["n"], "wrong": good["codes"]["wrong_items"], "signs": good["codes"]["signs"], "wrongSigns": good["codes"]["wrong_signs"],
        "prices": good["prices"]["n"], "wrongPrices": good["prices"]["wrong_items"],
        "built": 12, "wrongBuilt": sum(w[0].startswith("SN-") for w in wrong),
        "read": [[w[0], w[1]] for w in wrong],
        "sheet": sheet(),
        "low": {"dpi": 60, "gone": [w[0] for w in low["codes"]["which"] if w[1] is None], "misread": [w[0] for w in low["codes"]["which"] if w[1]]},
    })

    texts = load("docs-extracted.json")
    mixed = next(e for e in load("docs-answers.json")["end_to_end"] if e["state"] == "raw (pdfplumber)" and e["q"].startswith("How long can our company send back"))
    lines = lambda text, n: text.split("\n")[:n]
    write("docs-text.json", {
        "columns": lines(texts["guide-across"]["pdfplumber"], 4),
        "mixed": {"question": mixed["q"], "answer": mixed["answer"], "found": mixed["found"],
                  "lines": [l for l in "\n".join(mixed["pages"]).split("\n") if "20 chairs" in l or l.startswith("Volume discount")]},
        "apart": [l for l in lines(texts["parts"]["pdftotext"], 40) if l],
        "rows": lines(texts["parts"]["pdfplumber"], 4),
    })


if __name__ == "__main__":
    main(Path(sys.argv[1]).expanduser())
