# What the lesson `fields` measures: how often a small model reads all values of an invoice right, what the sums
# find, what the shop's own data finds after them, what a second read adds, and what none of them finds.
# Writes the counts into src/data/fields.json, and the reads of 100 invoices into public/data/invoice_reads.json.
# Run: python3 scripts/measure_fields.py
# The answers of the model stay as they are in src/data/fields-answers.json, one block for each set of invoices.
# With --ask, it makes the invoices again (scripts/fields_invoices.py) and asks qwen3.5:2b in Ollama, which takes
# about two hours. That needs Tesseract:
# Run: uv run --python 3.13 --with reportlab==4.4.4 --with pypdfium2 --with pillow --with pdfplumber python scripts/measure_fields.py --ask
import base64, datetime, json, math, pathlib, random, re, subprocess, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
KEPT = ROOT / "src/data/fields-answers.json"
OUT = ROOT / "src/data/fields.json"
BUILD_DATA = ROOT / "public/data/invoice_reads.json"
MODEL = "qwen3.5:2b"

PROMPT = """You work for Deskly, a small shop. Read one invoice from a supplier and take its values.
- supplier: the name of the company that sent the invoice. Deskly is the buyer, never the supplier.
- invoice_number: the number of the invoice.
- date: the date of the invoice, copied as it is printed.
- lines: one entry for each line of goods, with description, quantity, unit_price and amount.
- net: the sum before tax. tax: the tax amount. total: the amount to pay.
- Copy each amount of money as it is printed, with its dots and commas, without the currency.
- confidence: "high" when you are sure that each value is right, else "low"."""
LAST = """Write null for a value that the invoice does not show. Never calculate or guess a value. Copy a value as it is printed, also when a sum looks wrong."""
# Written after the mistakes of the image read were seen, for the same pages. So it is the best case for such a rule.
NAMED = "An order number, such as PO-1234, is not the invoice number. A due date is not the date of the invoice. When the invoice prints no invoice number, no invoice date, no net or no tax, write null for that field."
# The clean pages that are asked again with the named fields, to see what the rule costs.
AGAIN = [f"c{n:02d}" for n in range(1, 21)]
# The second change to the instructions: a field of its own for each value that looks like a wanted one.
# The order number in it is an example, and the model can copy it.
EXAMPLE_ORDER = "PO-1234"
LOOK_ALIKES = f"- order_number: the number of our own order, such as {EXAMPLE_ORDER}.\n- due_date: the last day to pay, copied as it is printed.\n"
# The layouts whose page prints no order number.
NO_ORDER = ("letter", "sidebar", "landscape")


def maybe(kind):
    return {"type": [kind, "null"]}


def obj(props):
    return {"type": "object", "properties": props, "required": list(props), "additionalProperties": False}


SCHEMA = obj({
    "supplier": maybe("string"), "invoice_number": maybe("string"), "date": maybe("string"),
    "lines": {"type": "array", "items": obj({"description": maybe("string"), "quantity": maybe("integer"), "unit_price": maybe("string"), "amount": maybe("string")})},
    "net": maybe("string"), "tax": maybe("string"), "total": maybe("string"),
    "confidence": {"type": "string", "enum": ["high", "low"]},
})
OPTIONS = {"temperature": 0, "seed": 1, "num_ctx": 8192, "num_predict": 900, "presence_penalty": 0, "repeat_penalty": 1}
SAMPLED = {"temperature": 1, "seed": 7, "top_k": 20, "top_p": 0.95}
# The same schema with the two look-alike fields, each after the field that it looks like.
LIKE_SCHEMA = obj({name: value for k, v in SCHEMA["properties"].items()
                   for name, value in [(k, v)] + [(twin, maybe("string")) for twin in {"invoice_number": ["order_number"], "date": ["due_date"]}.get(k, [])]})
# name: (kind of read, which invoices, the last paragraph of the prompt, extra settings)
RUNS = {
    "image": ("image", "all", LAST, {}),
    "text": ("text", "all", LAST, {}),
    "sampled": ("text", "mix", LAST, SAMPLED),
    "bare": ("image", "faults", "", {}),
    "named": ("image", "named", LAST + " " + NAMED, {}),
    "like": ("image", "named", LAST, {}),
    # The look-alike fields again, on every invoice of a set.
    "twin": ("image", "all", LAST, {}),
}
# The runs of each set of invoices.
SETS = {"first": [r for r in RUNS if r != "twin"], "new": ["image", "text", "twin"]}


def request(kind, content, last=LAST, extra={}, like=False):
    """`content` is the text of the page, or the bytes of its picture."""
    prompt, schema = (PROMPT.replace("- lines:", LOOK_ALIKES + "- lines:"), LIKE_SCHEMA) if like else (PROMPT, SCHEMA)
    system = prompt + ("\n" + last if last else "") + "\n\nAnswer as JSON with this schema:\n" + json.dumps(schema)
    if kind == "text":
        user = {"role": "user", "content": "The invoice:\n\n" + content}
    else:
        user = {"role": "user", "content": "The invoice is in the image.", "images": [base64.b64encode(content).decode()]}
    return {"model": MODEL, "stream": False, "think": False, "format": schema, "options": {**OPTIONS, **extra},
            "messages": [{"role": "system", "content": system}, user]}


def chat(body):
    req = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as response:
        reply = json.load(response)
    return [reply["message"]["content"], reply.get("done_reason"), reply.get("prompt_eval_count")]


def page_text(path):
    """The text layer of a PDF with its positions, or the OCR text of a scan."""
    if path.suffix == ".pdf":
        import pdfplumber
        with pdfplumber.open(path) as pdf:
            text = "\n".join(page.extract_text(layout=True) for page in pdf.pages)
        return "\n".join(line.rstrip() for line in text.splitlines() if line.strip()) + "\n"
    return subprocess.run(["tesseract", str(path), "-"], capture_output=True, text=True, check=True).stdout.strip() + "\n"


def chosen(rows, which):
    if which == "mix":
        return [r for r in rows if r["main"]]
    if which == "named":
        return [r for r in rows if r["set"] == "missing" or r["id"] in AGAIN]
    return [r for r in rows if r["set"] in ("missing", "wrong")] if which == "faults" else rows


def ask(data):
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(ROOT / "scripts"))
    import fields_invoices
    for name, runs in SETS.items():
        # In a process of its own, so that the scans of a set don't depend on the set before.
        subprocess.run([sys.executable, str(ROOT / "scripts/fields_invoices.py"), name], check=True)
        folder = fields_invoices.OUT / fields_invoices.SETS[name][2]
        block = {"invoices": json.loads((fields_invoices.OUT / f"truth-{name}.json").read_text()), "runs": {}}
        for row in block["invoices"]:
            row["text"] = page_text(folder / row["file"])
        for run in runs:
            kind, which, last, extra = RUNS[run]
            block["runs"][run] = {}
            for row in chosen(block["invoices"], which):
                content = row["text"] if kind == "text" else (folder / row["image"]).read_bytes()
                block["runs"][run][row["id"]] = chat(request(kind, content, last, extra, run in ("like", "twin")))
            print(name, run, len(block["runs"][run]), flush=True)
        data["sets"][name] = block


# ---- one form for the values of a read ----

NOTHING = re.compile(r"^(|-+|null|none|nil|n/?a|unknown|not (given|shown|provided|printed|found|available))$", re.I)
HEAD = ["supplier", "invoice_number", "date", "net", "tax", "total"]
MONTHS = "january february march april may june july august september october november december".split()


class Odd(str):
    """A value that can't be turned into the one form."""


def money(s):
    t = re.sub(r"EUR|€|\s", "", str(s))
    m = re.fullmatch(r"-?[\d.,']*?(?:[.,](\d\d?))?", t)
    if not m or not re.search(r"\d", t):
        return Odd(s)
    cents = m.group(1) or ""
    whole = re.sub(r"\D", "", t[: len(t) - len(cents)] if cents else t)
    return int(whole or 0) * 100 + int(cents.ljust(2, "0") or 0)


def month(name):
    hits = [i for i, m in enumerate(MONTHS, 1) if len(name) >= 3 and m.startswith(name.lower())]
    return hits[0] if hits else 0


def date(s):
    t = str(s).strip().rstrip(".")
    for pattern, order in [(r"(\d{4})-(\d\d?)-(\d\d?)", "ymd"), (r"(\d\d?)[./](\d\d?)[./](\d{4})", "dmy"),
                           (r"(\d\d?)\.? ([A-Za-z]+)\.? (\d{4})", "dMy"), (r"([A-Za-z]+)\.? (\d\d?), ?(\d{4})", "Mdy")]:
        m = re.fullmatch(pattern, t)
        if not m:
            continue
        part = dict(zip(order, m.groups()))
        mo = month(part["M"]) if "M" in part else int(part["m"])
        try:
            return datetime.date(int(part["y"]), mo, int(part["d"])).isoformat()
        except ValueError:
            return Odd(s)
    return Odd(s)


def supplier(s):
    words = [w for w in re.findall(r"[^\W_]+", str(s).lower()) if w not in ("ltd", "limited", "gmbh", "bv")]
    return "".join(words) or Odd(s)


def number(s):
    return re.sub(r"^(NO\.?|#)", "", re.sub(r"\s", "", str(s).upper())) or Odd(s)


FORM = {"supplier": supplier, "invoice_number": number, "date": date, "net": money, "tax": money, "total": money}


def one(value, form):
    if value is None or (isinstance(value, str) and NOTHING.match(value.strip())):
        return None
    return form(value)


def read(answer):
    a = json.loads(answer)
    out = {k: one(a[k], FORM[k]) for k in HEAD}
    out["lines"] = [[one(x["quantity"], int), one(x["unit_price"], money), one(x["amount"], money)] for x in a["lines"]]
    out["confidence"] = a["confidence"]
    return out


def printed(p):
    out = {k: p[k] for k in HEAD}
    out["supplier"] = supplier(p["supplier"])
    out["invoice_number"] = None if p["invoice_number"] is None else number(p["invoice_number"])
    out["lines"] = [[x["quantity"], x["unit_price"], x["amount"]] for x in p["lines"]]
    return out


def values(v):
    """(name, value) for each value of a read or of a page."""
    for k in HEAD:
        yield k, v[k]
    for i, line in enumerate(v["lines"]):
        for k, x in zip(("quantity", "unit_price", "amount"), line):
            yield f"{k} {i + 1}", x


def wrong_values(read_, want):
    """The names of the values that do not say what the page says. A line that is missing or too much counts too."""
    got, page = dict(values(read_)), dict(values(want))
    return [k for k in {**page, **got} if got.get(k, "no line") != page.get(k, "no line")]


# ---- the signs of doubt ----

def whole(*xs):
    return all(isinstance(x, int) for x in xs)


def sums(v):
    """Which of the three checks fails: a line, the lines against the net, net and tax against the total."""
    amounts = [a for _, _, a in v["lines"]]
    return {
        "line": any(whole(q, p, a) and q * p != a for q, p, a in v["lines"]),
        "net": bool(amounts) and whole(*amounts, v["net"]) and sum(amounts) != v["net"],
        "total": whole(v["net"], v["tax"], v["total"]) and v["net"] + v["tax"] != v["total"],
    }


def sum_fails(v):
    return any(sums(v).values())


def has_null(v):
    return not v["lines"] or any(x is None or isinstance(x, Odd) for _, x in values(v))


def differ(a, b):
    return any(a[k] != b[k] for k in HEAD + ["lines"])


# ---- the counts ----

def same_day(answer):
    """True when a read with the look-alike fields has one day in both date fields."""
    day = read(answer)["date"]
    return day is not None and one(json.loads(answer)["due_date"], date) == day


def stops(block, booked="image"):
    """Which invoices of one set each check stops. The read named `booked` is booked."""
    rows = {r["id"]: r for r in block["invoices"]}
    mix = [i for i, r in rows.items() if r["main"]]
    reads = {name: {i: read(answer) for i, (answer, _, _) in block["runs"][name].items()} for name in (booked, "text") if name in block["runs"]}
    first = reads[booked]
    bad = {i for i in mix if wrong_values(first[i], printed(rows[i]["printed"]))}

    failed = [i for i in mix if sum_fails(first[i])]
    null = [i for i in mix if has_null(first[i])]
    stopped = [i for i in mix if i in failed or i in null]
    after_sums = [i for i in mix if i not in stopped]

    # The shop's own data: its suppliers with the start of their invoice numbers, and its order numbers.
    letters = {supplier(r["supplier"]): r["right"]["invoice_number"][:2] for r in rows.values()}
    orders = {r["shown"]["order"] for r in rows.values()}
    signs = {
        "supplier": lambda v: v["supplier"] not in letters,
        "order": lambda v: v["invoice_number"] in orders,
        "form": lambda v: v["supplier"] not in letters or not re.fullmatch(letters[v["supplier"]] + r"-\d{5}", str(v["invoice_number"])),
    }
    own = [i for i in after_sums if any(sign(first[i]) for sign in signs.values())]
    accepted = [i for i in after_sums if i not in own]
    second = [i for i in after_sums if differ(first[i], reads["text"][i])] if booked == "image" and "text" in reads else None
    return {"rows": rows, "mix": mix, "first": first, "bad": bad, "failed": failed, "null": null, "stopped": stopped,
            "afterSums": after_sums, "signs": signs, "own": own, "accepted": accepted, "second": second}


def checks(block):
    """What each check stops on the 100 invoices of one set."""
    s = stops(block)
    rows, mix, first, bad = s["rows"], s["mix"], s["first"], s["bad"]
    stopped, after_sums, own, accepted, second = s["stopped"], s["afterSums"], s["own"], s["accepted"], s["second"]
    faulty = {i for i in mix if rows[i]["set"] in ("missing", "wrong")}
    count = lambda ids: {"n": len(ids), "wrong": len(bad & set(ids)), "right": len(set(ids) - bad)}
    left = [i for i in accepted if i in bad]

    out = {
        "allRight": len(mix) - len(bad),
        "sums": {**count(stopped), "faultyPage": len(set(stopped) - bad & faulty), "bySum": len(s["failed"]), "byNull": len(s["null"])},
        "afterSums": count(after_sums), "own": count(own), "accepted": count(accepted),
        # What each of the three questions stops on its own, among those that passed the sums.
        "parts": {name: count([i for i in after_sums if sign(first[i])]) for name, sign in s["signs"].items()},
        "leftDueDate": sum(rows[i]["set"] == "missing" and first[i]["date"] == date(rows[i]["shown"]["due"]) for i in left),
    }
    if second is not None:
        out["second"] = {**count(second), "byChance": round(len(second) * len(bad & set(after_sums)) / len(after_sums)),
                         "sent": count(stopped + second), "accepted": count([i for i in after_sums if i not in second])}
    if "twin" in block["runs"]:
        out["twin"] = twin(block)[1]
    return out


def twin(block):
    """The read with the look-alike fields, and then one check more: the same day in both date fields."""
    s = stops(block, "twin")
    bad = s["bad"]
    count = lambda ids: {"n": len(ids), "wrong": len(bad & set(ids)), "right": len(set(ids) - bad)}
    same = [i for i in s["accepted"] if same_day(block["runs"]["twin"][i][0])]
    left = [i for i in s["accepted"] if i not in same]
    return {**s, "same": same, "left": left}, {"sums": count(s["stopped"]), "own": count(s["own"]), "accepted": count(s["accepted"]), "sameDay": count(same), "left": count(left)}


# The seed of the draw of the sample that a picture shows. Fixed before the draw was seen.
SAMPLE_SEED = 1
PICKED = 10


def pictures(data):
    """One mark for each invoice and check, in the order of the files, and the few reads that a picture shows."""
    flags = lambda ids, chosen: "".join("1" if i in chosen else "0" for i in ids)
    out = {"boxes": {}}
    for name, block in data["sets"].items():
        s = stops(block)
        mix = s["mix"]
        box = {"set": "".join(s["rows"][i]["set"][0] for i in mix), "wrong": flags(mix, s["bad"]),
               "sums": flags(mix, set(s["stopped"])), "own": flags(mix, set(s["own"]))}
        if s["second"] is not None:
            box["second"] = flags(mix, set(s["second"]))
        out["boxes"][name] = box
    # The new invoices once more, read with the look-alike fields. The sample comes from those that every check accepts.
    s = twin(data["sets"]["new"])[0]
    mix = s["mix"]
    out["boxes"]["twin"] = {"set": out["boxes"]["new"]["set"], "wrong": flags(mix, s["bad"]), "sums": flags(mix, set(s["stopped"])),
                            "own": flags(mix, set(s["own"])), "same": flags(mix, set(s["same"])),
                            "sample": flags(mix, set(random.Random(SAMPLE_SEED).sample(s["left"], PICKED)))}

    first, new = stops(data["sets"]["first"]), stops(data["sets"]["new"])
    rows = first["rows"]
    out["perInvoice"] = sorted((len(wrong_values(first["first"][i], printed(rows[i]["printed"]))) for i in first["mix"] if i in first["bad"]), reverse=True)

    # The new invoices with no date of their own that our data let pass.
    raw = lambda s, run, i, block: json.loads(data["sets"][block]["runs"][run][i][0])
    out["noDate"] = [{"supplier": new["rows"][i]["supplier"], "due": new["rows"][i]["shown"]["due"], "date": raw(new, "image", i, "new")["date"]}
                     for i in new["accepted"] if new["rows"][i]["set"] == "missing" and new["first"][i]["date"] == date(new["rows"][i]["shown"]["due"])]

    gone = [i for i, r in rows.items() if r["set"] == "missing"]
    out["leftEmpty"] = flags(gone, {i for i in gone if first["first"][i][rows[i]["note"]["missing"]] is None})

    like = data["sets"]["first"]["runs"]["like"]
    no_date = next(i for i in gone if rows[i]["note"]["missing"] == "date" and json.loads(like[i][0])["due_date"] == json.loads(like[i][0])["date"])
    no_order = next(i for i in like if rows[i]["layout"] in NO_ORDER and json.loads(like[i][0])["order_number"] == EXAMPLE_ORDER)
    out["like"] = {"noDate": {k: json.loads(like[no_date][0])[k] for k in ("invoice_number", "order_number", "date", "due_date")},
                   "noOrder": {k: json.loads(like[no_order][0])[k] for k in ("invoice_number", "order_number", "date", "due_date")}}

    # The shop's lists, as far as a picture needs them.
    names = {r["supplier"]: r["right"]["invoice_number"][:2] for r in rows.values()}
    nt = next(i for i, r in rows.items() if r["right"]["invoice_number"].startswith("NT-"))
    letters = rows[nt]["right"]["invoice_number"][:2]
    out["shop"] = {"suppliers": [{"name": k, "letters": v} for k, v in names.items()],
                   "orders": [rows[i]["shown"]["order"] for i in ("c01", "m01", "c02")],
                   "earlier": [r["right"]["invoice_number"] for r in rows.values() if r["right"]["invoice_number"].startswith(letters + "-")][:3]}

    out["chances"] = chances(first)

    broken = [i for i, r in rows.items() if r["set"] == "wrong"]
    out["repaired"] = flags(broken, {i for i in broken if first["first"][i][rows[i]["note"]["wrong"]] == rows[i]["right"][rows[i]["note"]["wrong"]]})
    return out


def chances(s):
    """How many wrong ones a pick by chance holds, when it takes as many as the second read did. Exact, in percent."""
    total, wrong, taken = len(s["afterSums"]), len(s["bad"] & set(s["afterSums"])), len(s["second"])
    share = {k: 100 * math.comb(wrong, k) * math.comb(total - wrong, taken - k) / math.comb(total, taken) for k in range(wrong + 1)}
    # The rare counts at both ends stand together.
    low = next(k for k in share if share[k] >= 5)
    high = max(k for k in share if share[k] >= 5)
    groups = [(0, low - 1)] + [(k, k) for k in range(low, high + 1)] + [(high + 1, wrong)]
    return [{"from": a, "to": b, "percent": round(sum(share[k] for k in range(a, b + 1)), 1)} for a, b in groups]


def counts(data):
    block = data["sets"]["first"]
    rows = {r["id"]: r for r in block["invoices"]}
    mix = [i for i, r in rows.items() if r["main"]]
    runs = block["runs"]
    reads = {name: {i: read(answer) for i, (answer, _, _) in run.items()} for name, run in runs.items()}
    want = {i: printed(r["printed"]) for i, r in rows.items()}
    wrong = {name: {i: wrong_values(v, want[i]) for i, v in run.items()} for name, run in reads.items()}

    out = {"invoices": len(mix), "sets": {s: sum(rows[i]["set"] == s for i in mix) for s in ("clean", "scan", "missing", "wrong")},
           "layouts": len({r["layout"] for r in rows.values()}), "values": sum(len(dict(values(want[i]))) for i in mix)}

    for name in ("image", "text"):
        bad = [i for i in mix if wrong[name][i]]
        per_invoice = sorted((len(wrong[name][i]) for i in bad), reverse=True)
        out[name] = {
            "allRight": len(mix) - len(bad), "wrongInvoices": len(bad), "wrongValues": sum(per_invoice), "worstTwo": sum(per_invoice[:2]),
            "valuesRight": out["values"] - sum(k in dict(values(want[i])) for i in mix for k in wrong[name][i]),
            "scansWrong": sum(i in bad for i in mix if rows[i]["set"] == "scan"),
        }
    out["text"]["buyer"] = sum(reads["text"][i]["supplier"] == "deskly" for i in mix)

    # The layout that the image read gets right least often, and how often it wrote more than the number there.
    by_layout = {}
    for i in mix:
        by_layout.setdefault(rows[i]["layout"], []).append(i)
    worst = min(by_layout, key=lambda name: sum(not wrong["image"][i] for i in by_layout[name]) / len(by_layout[name]))
    doubled = [i for i in by_layout[worst] if str(reads["image"][i]["invoice_number"]).startswith(f"{want[i]['invoice_number']}OF")]
    out["worstLayout"] = {
        "name": worst, "n": len(by_layout[worst]), "allRight": sum(not wrong["image"][i] for i in by_layout[worst]),
        "dateInNumber": len(doubled), "example": json.loads(runs["image"][doubled[0]][0])["invoice_number"],
    }

    # The wrong reads that each of the three sums finds while the other two pass. A sum that fails only because the
    # page itself is wrong finds no mistake of the read, so it does not count.
    failed = {i: sums(reads["image"][i]) for i in mix}
    out["alone"] = {k: [i for i in mix if failed[i][k] and sum(failed[i].values()) == 1 and wrong["image"][i] and not sums(want[i])[k]]
                    for k in ("line", "net", "total")}

    out["checks"] = {name: checks(data["sets"][name]) for name in SETS}

    # The pages on which one value is not printed, and what two changes to the instructions do there.
    gone = [i for i, r in rows.items() if r["set"] == "missing"]
    field = lambda i: rows[i]["note"]["missing"]
    empty = lambda name: sum(reads[name][i][field(i)] is None for i in gone)
    orders = {r["shown"]["order"] for r in rows.values()}
    due = lambda name, i: reads[name][i]["date"] == date(rows[i]["shown"]["due"])
    no_number = [i for i in gone if field(i) == "invoice_number"]
    no_date = [i for i in gone if field(i) == "date"]
    out["missing"] = {"n": len(gone), "leftEmpty": empty("image"), "numbers": len(no_number), "dates": len(no_date),
                      "orderAsNumber": sum(reads["image"][i]["invoice_number"] in orders for i in no_number),
                      "dueAsDate": sum(due("image", i) for i in no_date)}
    out["named"] = {"rule": NAMED, "leftEmpty": empty("named"), "orderAsNumber": sum(reads["named"][i]["invoice_number"] in orders for i in no_number),
                    "dueAsDate": sum(due("named", i) for i in no_date)}

    raw = {i: json.loads(answer) for i, (answer, _, _) in runs["like"].items()}
    both = lambda i: same_day(runs["like"][i][0])
    no_order = [i for i in raw if rows[i]["layout"] in NO_ORDER]
    out["like"] = {
        "leftEmpty": empty("like"), "dueAsDate": sum(due("like", i) for i in no_date), "sameDay": sum(both(i) for i in no_date),
        "clean": len(AGAIN), "sameDayClean": sum(both(i) for i in AGAIN),
        "cleanBefore": sum(not wrong["image"][i] for i in AGAIN), "cleanAfter": sum(not wrong["like"][i] for i in AGAIN),
        "noOrder": len(no_order), "exampleAsOrder": sum(raw[i]["order_number"] == EXAMPLE_ORDER for i in no_order),
    }

    broken = [i for i, r in rows.items() if r["set"] == "wrong"]
    key = lambda i: rows[i]["note"]["wrong"]
    copied = lambda name: [i for i in broken if reads[name][i][key(i)] == rows[i]["printed"][key(i)]]
    repaired = [i for i in broken if reads["image"][i][key(i)] == rows[i]["right"][key(i)]]
    out["wrongSum"] = {
        "n": len(broken), "copied": len(copied("image")), "copiedFlagged": sum(sum_fails(reads["image"][i]) for i in copied("image")),
        "repaired": repaired, "repairedFlagged": sum(sum_fails(reads["image"][i]) for i in repaired),
        "copiedWithoutSentence": len(copied("bare")),
    }

    bad = [i for i in mix if wrong["image"][i]]
    out["confidence"] = {"high": sum(reads["image"][i]["confidence"] == "high" for i in mix),
                         "highOnWrong": sum(reads["image"][i]["confidence"] == "high" for i in bad)}

    # The same text read once more: how many of its wrong values come again.
    bad_values = [(i, k) for i in mix for k in wrong["text"][i] if k in dict(values(want[i]))]
    out["again"] = {"wrongValues": len(bad_values),
                    "same": sum(dict(values(reads["text"][i])).get(k) == dict(values(reads["sampled"][i])).get(k) for i, k in bad_values)}

    # From the lesson on structured output: how often one sentence brought `null` for a missing order number.
    other = json.loads((ROOT / "src/data/json.json").read_text())["counts"]
    out["otherJob"] = {"null": other["told"]["order"]["null"], "of": other["sets"]["no_order"]}

    # A net as a sum of decimals, on values that are all right.
    right = [rows[i]["right"] for i in mix]
    out["decimals"] = {"netWrong": sum(sum(x["amount"] / 100 for x in v["lines"]) != v["net"] / 100 for v in right)}

    out["tokens"] = {"id": "c15", "text": runs["text"]["c15"][2], "image": runs["image"]["c15"][2]}

    # The invoices that the lesson shows, as printed and as the model wrote them.
    shown = lambda i: {"printed": rows[i]["printed"], "right": rows[i]["right"], "shown": rows[i]["shown"],
                       **{name: json.loads(runs[name][i][0]) for name in ("image", "text")}}
    # c01 is read right and passes every check, so a picture can show it on its way into the books.
    out["examples"] = {i: shown(i) for i in ("c15", "m01", "w05")}
    out["examples"]["c01"] = {**shown("c01"), "image": json.loads(runs["like"]["c01"][0])}
    # Without the schema, which the lesson shows in a form of its own.
    out["prompt"] = PROMPT + "\n" + LAST
    out["pictures"] = pictures(data)
    return out


def for_build(data):
    """Both reads of each invoice of the mix, and what is printed, with money as text."""
    text = lambda cents: None if cents is None else f"{cents // 100}.{cents % 100:02d}"

    def shape(answer):
        a = json.loads(answer)
        return {"supplier": a["supplier"], "number": a["invoice_number"], "date": a["date"],
                "lines": [[x["quantity"], x["unit_price"], x["amount"]] for x in a["lines"]],
                "net": a["net"], "tax": a["tax"], "total": a["total"]}

    block = data["sets"]["first"]
    out = []
    for row in block["invoices"]:
        if row["main"]:
            p = row["printed"]
            paper = {"supplier": p["supplier"], "number": p["invoice_number"], "date": p["date"],
                     "lines": [[x["quantity"], text(x["unit_price"]), text(x["amount"])] for x in p["lines"]],
                     "net": text(p["net"]), "tax": text(p["tax"]), "total": text(p["total"])}
            out.append({"id": row["id"], "image": shape(block["runs"]["image"][row["id"]][0]),
                        "text": shape(block["runs"]["text"][row["id"]][0]), "paper": paper})
    return out


def main():
    data = json.loads(KEPT.read_text())
    if "--ask" in sys.argv:
        ask(data)
        KEPT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
    OUT.write_text(json.dumps(counts(data), indent=1, ensure_ascii=False) + "\n")
    BUILD_DATA.write_text(json.dumps(for_build(data), ensure_ascii=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
