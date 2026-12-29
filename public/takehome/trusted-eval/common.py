"""What the other programs share: the files of the pack, and the arithmetic. No packages needed."""
import csv
import hashlib
import io
import json
import math
import os
import pathlib
import random
import sys

if sys.version_info < (3, 10):
    sys.exit("You need Python 3.10 or newer.")

HERE = pathlib.Path(__file__).resolve().parent
LABELS = HERE / "labels.csv"
COLUMNS = ["id", "label", "failure", "note", "right_answer"]
# Fixed, so that the same messages land in the same part on each computer.
SPLIT_SEED = 1
# More than half: the second part gives the result, and it needs enough replies of both labels.
SECOND_SHARE = 2 / 3
ENOUGH_LABELS = 100
ENOUGH_OF_EACH = 30
DECISIONS = ["yes", "no", "too few labels"]
PARTS = ("Passes when", "Fails when", "Example")


class Problem(Exception):
    """A sentence for the reader, in place of a traceback."""


def run(main):
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    try:
        sys.exit(main(sys.argv[1:]))
    except Problem as problem:
        sys.exit(str(problem))
    except OSError as error:
        sys.exit(f"A file could not be read or written: {error}")
    except (KeyboardInterrupt, EOFError):
        sys.exit("\nStopped. What you saved stays saved.")


def read_text(path):
    if not path.exists():
        raise Problem(f"{path.name} is not there.")
    data = path.read_bytes()
    # A spreadsheet on Windows may save in its own encoding.
    for encoding in ("utf-8-sig", "cp1252"):
        try:
            text = data.decode(encoding)
        except UnicodeDecodeError:
            continue
        if "\0" not in text:
            return text.replace("\r\n", "\n").replace("\r", "\n")
    raise Problem(f"{path.name} is not a text file. Save it as plain text in UTF-8.")


def read_json(path, kind=dict):
    try:
        value = json.loads(read_text(path))
    except (json.JSONDecodeError, RecursionError) as error:
        line = getattr(error, "lineno", "?")
        raise Problem(f"{path.name} is not valid JSON, near line {line}.") from None
    if not isinstance(value, kind):
        raise Problem(f"{path.name} does not hold what it should. Get a fresh copy from the zip.")
    return value


def write_text(path, text):
    """In one step, so that a program that stops can't leave half a file."""
    new = path.with_name(path.name + ".new")
    new.write_text(text, encoding="utf-8", newline="")
    try:
        os.replace(new, path)
    except PermissionError:
        raise Problem(f"{path.name} is open in another program. Close it, and run this again.") from None


def write_json(path, value):
    write_text(path, json.dumps(value, ensure_ascii=False, indent=1) + "\n")


def replies():
    found = read_json(HERE / "replies.json", list)
    return {r["id"]: r for r in found}


def page(name):
    return read_text(HERE / "pages" / f"{name}.md").strip()


# rules.md

def check_rules():
    """No rules, no labels: a rule that you write after you saw the replies bends to them.
    Gives the number of criteria."""
    path = HERE / "rules.md"
    text = read_text(path)
    criteria, name, filled = {}, None, None
    for line in text.split("\n"):
        bare = line.strip().lstrip("-* ")
        start = next((p for p in PARTS if bare.lower().startswith(p.lower() + ":")), None)
        if line.startswith("## "):
            name, filled = line[3:].strip(), None
            criteria[name] = {}
        elif name and start:
            filled = start
            criteria[name][start] = bare.split(":", 1)[1].strip(" *")
        elif name and filled:
            criteria[name][filled] += line.strip()
    if not criteria:
        raise Problem("rules.md has no criterion yet. Each one starts with a line such as “## Each number is right”.")
    for name, parts in criteria.items():
        if "<" in name:
            raise Problem("rules.md is not ready. Replace each <name of the criterion> with your own name, or take that block out.")
        for part in PARTS:
            if not parts.get(part):
                raise Problem(f"rules.md is not ready. The criterion “{name}” has nothing after “{part}:”.")
    return len(criteria)


# labels.csv

def read_labels():
    """The rows of labels.csv by id. A row with an empty label is not labelled yet."""
    if not LABELS.exists():
        return {}
    text = read_text(LABELS)
    if not text.strip():
        return {}
    header = text.split("\n", 1)[0]
    # Spreadsheets in many countries write ; and not a comma.
    delimiter = max(",;\t", key=header.count)
    try:
        rows = list(csv.reader(io.StringIO(text), delimiter=delimiter))
    except csv.Error as error:
        raise Problem(f"labels.csv can't be read: {error}.") from None
    names = [n.strip().lower() for n in rows[0]]
    if "id" not in names or "label" not in names:
        raise Problem("labels.csv needs a first line with the names of its columns: " + ",".join(COLUMNS))
    known, labels = replies(), {}
    for number, row in enumerate(rows[1:], 2):
        cells = dict(zip(names, (c.strip() for c in row)))
        if not any(cells.values()):
            continue
        key, label = cells.get("id", "").lower(), cells.get("label", "").lower()
        if key not in known:
            raise Problem(f"labels.csv, row {number}: there is no reply with the id “{key}”.")
        if key in labels:
            raise Problem(f"labels.csv, row {number}: {key} stands there twice. Keep one of the two rows.")
        label = {"p": "pass", "f": "fail"}.get(label, label)
        if label not in ("pass", "fail", ""):
            raise Problem(f"labels.csv, row {number}: the label is “{label[:20]}”. Write pass or fail.")
        labels[key] = {**{c: cells.get(c, "") for c in COLUMNS}, "id": key, "label": label}
    return {key: row for key, row in labels.items() if row["label"]}


def write_labels(labels):
    out = io.StringIO()
    writer = csv.DictWriter(out, COLUMNS, lineterminator="\n")
    writer.writeheader()
    writer.writerows(labels[key] for key in sorted(labels))
    write_text(LABELS, out.getvalue())


def tally(labels, ids):
    """How many of these replies have the label pass, and how many fail."""
    found = [labels[i]["label"] for i in ids if i in labels]
    return found.count("pass"), found.count("fail")


# The two parts

def split():
    """Puts the replies into two parts. Each reply answers a message of its own, so no message is in both."""
    ids = sorted(replies())
    random.Random(SPLIT_SEED).shuffle(ids)
    cut = round(len(ids) * SECOND_SHARE)
    return {"first": sorted(ids[cut:]), "second": sorted(ids[:cut])}


def read_split():
    path = HERE / "split.json"
    if not path.exists():
        raise Problem("There is no split.json yet. Run: python3 split.py")
    parts = read_json(path)
    if parts != split():
        raise Problem("split.json is not the split that split.py makes. Run: python3 split.py")
    return parts


def second_part_ready(labels, ids):
    """Enough labels of both kinds to measure a judge, or no reply left to label."""
    passed, failed = tally(labels, ids)
    return min(passed, failed) >= ENOUGH_OF_EACH or len(labels) == len(replies())


# opened.json: what stood when the second part was opened

def read_opened():
    path = HERE / "opened.json"
    if not path.exists():
        return None
    opened = read_json(path)
    limits, labels = opened.get("limits"), opened.get("labels")
    if not ("judge" in opened and isinstance(limits, dict) and isinstance(labels, dict)
            and all(isinstance(row, dict) and row.get("label") in ("pass", "fail") for row in labels.values())):
        raise Problem("opened.json is not as judge.py wrote it.")
    return opened


def keep_limits(opened):
    then = opened["limits"]
    if read_limits() != then:
        raise Problem(f"limits.json changed. When you opened the second part, it held tpr {then.get('tpr')} and tnr {then.get('tnr')}. "
                      "A limit that moves after a result can always be met. Put the old numbers back.")


# The verdicts and the arithmetic

def verdict(answer):
    """pass or fail, read from the last line only, which may also start with VERDICT:"""
    last_line = answer.strip().upper().split("\n")[-1]
    words = last_line.replace("VERDICT:", " ").replace(".", " ").replace("*", " ").split()
    if words != ["PASS"] and words != ["FAIL"]:
        return "can't read"
    return words[0].lower()


def counts(labels, answers, ids):
    """A verdict that code can't read counts as not right."""
    found = {"good": 0, "passed": 0, "bad": 0, "caught": 0, "unread": 0}
    for key in ids:
        if key not in labels:
            continue
        label, said = labels[key]["label"], verdict(answers[key])
        found["unread"] += said == "can't read"
        if label == "pass":
            found["good"] += 1
            found["passed"] += said == "pass"
        else:
            found["bad"] += 1
            found["caught"] += said == "fail"
    return found


def range_of(right, total):
    """The 95% range of a share (Wilson)."""
    share = right / total
    z = 1.96
    under = 1 + z * z / total
    middle = (share + z * z / (2 * total)) / under
    half = z * ((share * (1 - share) + z * z / (4 * total)) / total) ** 0.5 / under
    return (middle - half, middle + half)


def may_decide(found, limits):
    """May the judge decide alone? The limits are percent."""
    low_tpr, high_tpr = range_of(found["passed"], found["good"])
    low_tnr, high_tnr = range_of(found["caught"], found["bad"])
    if high_tpr < limits["tpr"] / 100 or high_tnr < limits["tnr"] / 100:
        return "no"
    if low_tpr >= limits["tpr"] / 100 and low_tnr >= limits["tnr"] / 100:
        return "yes"
    return "too few labels"


def needed_for_yes(total, limit):
    """The fewest right verdicts whose whole 95% range is at or over the limit, or None."""
    return next((right for right in range(1, total + 1) if range_of(right, total)[0] >= limit / 100), None)


def percent(share):
    return math.floor(share * 100 + 0.5)


def read_limits():
    limits = read_json(HERE / "limits.json")
    for name in ("tpr", "tnr"):
        value = limits.get(name)
        if value is None:
            raise Problem("Set your limits first. Open limits.json, and write a percent for tpr and for tnr.")
        if not isinstance(value, (int, float)) or isinstance(value, bool) or not 1 < value <= 100:
            raise Problem(f"limits.json: {name} is a percent above 1 and up to 100, such as 80.")
    return {"tpr": limits["tpr"], "tnr": limits["tnr"]}


def short_hash(text):
    return hashlib.sha256(text.encode("utf-8", "replace")).hexdigest()[:16]
