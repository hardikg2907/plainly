# What the lesson `fields` measures: how often a small model reads all values of an invoice right, from a picture
# of the page and from its text, what sums, nulls and a second read find, and what none of them finds.
# Writes the counts into src/data/fields.json, and the reads of 100 invoices into public/data/invoice_reads.json.
# Run: python3 scripts/measure_fields.py
# The answers of the model stay as they are in src/data/fields-answers.json. With --ask, it makes the invoices
# again (scripts/fields_invoices.py) and asks qwen3.5:2b in Ollama, which takes about an hour. That needs Tesseract:
# Run: uv run --python 3.13 --with reportlab==4.4.4 --with pypdfium2 --with pillow --with pdfplumber python scripts/measure_fields.py --ask
import base64, datetime, json, pathlib, re, subprocess, sys, urllib.request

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
# name: (kind of read, which invoices, the last paragraph of the prompt, extra settings)
RUNS = {
    "image": ("image", "all", LAST, {}),
    "text": ("text", "all", LAST, {}),
    "sampled": ("text", "mix", LAST, SAMPLED),
    "bare": ("image", "faults", "", {}),
    "named": ("image", "named", LAST + " " + NAMED, {}),
}


def request(kind, content, last=LAST, extra={}):
    """`content` is the text of the page, or the bytes of its picture."""
    system = PROMPT + ("\n" + last if last else "") + "\n\nAnswer as JSON with this schema:\n" + json.dumps(SCHEMA)
    if kind == "text":
        user = {"role": "user", "content": "The invoice:\n\n" + content}
    else:
        user = {"role": "user", "content": "The invoice is in the image.", "images": [base64.b64encode(content).decode()]}
    return {"model": MODEL, "stream": False, "think": False, "format": SCHEMA, "options": {**OPTIONS, **extra},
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
    folder = fields_invoices.OUT / "invoices"
    data["invoices"] = fields_invoices.main()
    for row in data["invoices"]:
        row["text"] = page_text(folder / row["file"])
    data["runs"] = {}
    for name, (kind, which, last, extra) in RUNS.items():
        data["runs"][name] = {}
        for row in chosen(data["invoices"], which):
            content = row["text"] if kind == "text" else (folder / row["image"]).read_bytes()
            data["runs"][name][row["id"]] = chat(request(kind, content, last, extra))
        print(name, len(data["runs"][name]), flush=True)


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


def on_page(v, text):
    """Whether each value of a read stands somewhere in the text of the page."""
    found_sums = set()
    for m in re.findall(r"(?<![\d.,])(\d{1,3}(?:(?:[.,]|  ?)\d{3})*[.,]\d\d)(?!\d)", text):
        parts = m.split()
        # "24 106,47" can be a count and a price, so each end of it counts.
        found_sums.update(money(" ".join(parts[i:])) for i in range(len(parts)))
    dates = {date(m) for m in re.findall(r"\d{4}-\d\d-\d\d|\d\d?[./]\d\d?[./]\d{4}|\d\d? [A-Za-z]{3,9} \d{4}|[A-Za-z]{3,9} \d\d?, ?\d{4}", text)}
    pool = {"supplier": supplier(text), "invoice_number": re.sub(r"\s", "", text.upper()), "date": dates,
            "quantity": {int(x) for x in re.findall(r"\d+", text)}}
    return all(x in pool.get(name.split()[0], found_sums) for name, x in values(v) if x is not None and not isinstance(x, Odd))


# ---- the counts ----

def counts(data):
    rows = {r["id"]: r for r in data["invoices"]}
    mix = [i for i, r in rows.items() if r["main"]]
    reads = {name: {i: read(answer) for i, (answer, _, _) in run.items()} for name, run in data["runs"].items()}
    want = {i: printed(r["printed"]) for i, r in rows.items()}
    wrong = {name: {i: wrong_values(v, want[i]) for i, v in run.items()} for name, run in reads.items()}

    out = {"invoices": len(mix), "sets": {s: sum(rows[i]["set"] == s for i in mix) for s in ("clean", "scan", "missing", "wrong")},
           "layouts": len({r["layout"] for r in rows.values()}), "values": sum(len(dict(values(want[i]))) for i in mix)}

    for name in ("image", "text", "sampled"):
        bad = [i for i in mix if wrong[name][i]]
        per_invoice = sorted((len(wrong[name][i]) for i in bad), reverse=True)
        out[name] = {
            "allRight": len(mix) - len(bad), "wrongInvoices": len(bad), "wrongValues": sum(per_invoice), "worstTwo": sum(per_invoice[:2]),
            "valuesRight": out["values"] - sum(k in dict(values(want[i])) for i in mix for k in wrong[name][i]),
            "buyer": sum(reads[name][i]["supplier"] == "deskly" for i in mix),
            "scansWrong": sum(i in bad for i in mix if rows[i]["set"] == "scan"),
        }
    layouts = {}
    for i in mix:
        row = layouts.setdefault(rows[i]["layout"], {"n": 0, "allRight": 0, "buyer": 0})
        row["n"] += 1
        row["allRight"] += not wrong["text"][i]
        row["buyer"] += reads["text"][i]["supplier"] == "deskly"
    out["text"]["layouts"] = layouts

    # Which invoices each of the three sums catches while the other two pass.
    failed = {i: sums(reads["image"][i]) for i in mix}
    out["alone"] = {k: [i for i in mix if failed[i][k] and sum(failed[i].values()) == 1 and wrong["image"][i]] for k in ("line", "net", "total")}

    first, second = reads["image"], reads["text"]
    signs = {i: {"sum": sum_fails(first[i]), "null": has_null(first[i]), "page": not on_page(first[i], rows[i]["text"]),
                 "differ": differ(first[i], second[i])} for i in mix}
    faulty = [i for i in mix if rows[i]["set"] in ("missing", "wrong")]
    out["rules"] = {}
    for rule, keys in [("loose", ["sum", "null"]), ("middle", ["sum", "null", "page"]), ("strict", ["sum", "null", "differ"])]:
        sent = [i for i in mix if any(signs[i][k] for k in keys)]
        kept = [i for i in mix if i not in sent]
        out["rules"][rule] = {
            "sent": len(sent), "sentWrong": sum(bool(wrong["image"][i]) for i in sent),
            "sentFaultyPage": sum(not wrong["image"][i] and i in faulty for i in sent),
            "sentFine": sum(not wrong["image"][i] and i not in faulty for i in sent),
            "accepted": len(kept), "acceptedWrong": [i for i in kept if wrong["image"][i]],
        }

    # The shop's own data: its order numbers, and the suppliers that it buys from.
    silent = out["rules"]["strict"]["acceptedWrong"]
    order = [i for i in mix if str(first[i]["invoice_number"]).startswith("PO-")]
    out["orderCheck"] = {"caught": [i for i in order if i in silent], "stopsRight": sum(not wrong["image"][i] for i in order)}
    known = {supplier(r["supplier"]) for r in rows.values()}
    unknown = [i for i in mix if second[i]["supplier"] not in known]
    out["supplierCheck"] = {"flagsWrong": sum(bool(wrong["text"][i]) for i in unknown), "flagsRight": sum(not wrong["text"][i] for i in unknown)}

    left = lambda name: [i for i, r in rows.items() if r["set"] == "missing" and reads[name][i][r["note"]["missing"]] is None]
    out["missing"] = {"n": sum(r["set"] == "missing" for r in rows.values()), "leftEmpty": len(left("image"))}

    gone = [i for i, r in rows.items() if r["set"] == "missing"]
    field = lambda i: rows[i]["note"]["missing"]
    named = reads["named"]
    # A page on which the read still has a value that is not printed.
    filled = [i for i in gone if any(named[i][k] is not None and want[i][k] is None for k in HEAD)]
    out["named"] = {
        "rule": NAMED, "leftEmpty": len(left("named")), "filled": len(filled), "filledHigh": sum(named[i]["confidence"] == "high" for i in filled),
        "filledAccepted": sum(not sum_fails(named[i]) and not has_null(named[i]) for i in filled),
        "dates": sum(field(i) == "date" for i in gone),
        "dueAsDate": sum(field(i) == "date" and named[i]["date"] == date(rows[i]["shown"]["due"]) for i in gone),
        "clean": len(AGAIN), "cleanBefore": sum(not wrong["image"][i] for i in AGAIN), "cleanAfter": sum(not wrong["named"][i] for i in AGAIN),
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
    out["confidence"] = {"high": sum(first[i]["confidence"] == "high" for i in mix),
                         "highOnWrong": sum(first[i]["confidence"] == "high" for i in bad)}

    # The second read, with the text read as the one that is booked.
    bad_values = [(i, k) for i in mix for k in wrong["text"][i] if k in dict(values(want[i]))]
    again = lambda name: sum(dict(values(reads["text"][i])).get(k) == dict(values(reads[name][i])).get(k) for i, k in bad_values)
    buyers = [i for i in mix if second[i]["supplier"] == "deskly"]
    out["second"] = {"wrongValues": len(bad_values), "buyerAgain": sum(reads["sampled"][i]["supplier"] == "deskly" for i in buyers)}
    for name in ("sampled", "image"):
        kept = [i for i in mix if not (sum_fails(second[i]) or has_null(second[i]) or differ(second[i], reads[name][i]))]
        out["second"][name] = {"again": again(name), "accepted": len(kept), "acceptedWrong": sum(bool(wrong["text"][i]) for i in kept)}

    # A net as a sum of decimals, on values that are all right.
    right = [rows[i]["right"] for i in mix]
    out["decimals"] = {"netWrong": sum(sum(x["amount"] / 100 for x in v["lines"]) != v["net"] / 100 for v in right)}

    out["tokens"] = {"id": "c15", "text": data["runs"]["text"]["c15"][2], "image": data["runs"]["image"]["c15"][2]}

    # The invoices that the lesson shows, as printed and as the model wrote them.
    shown = lambda i: {"printed": rows[i]["printed"], "right": rows[i]["right"], "shown": rows[i]["shown"],
                       **{name: json.loads(data["runs"][name][i][0]) for name in ("image", "text")}}
    out["examples"] = {i: shown(i) for i in ("c15", "m01", "w05")}
    # Without the schema, which the lesson shows in a form of its own.
    out["prompt"] = PROMPT + "\n" + LAST
    return out


def for_build(data):
    """Both reads of each invoice of the mix, and what is printed, with money as text."""
    text = lambda cents: None if cents is None else f"{cents // 100}.{cents % 100:02d}"

    def shape(answer):
        a = json.loads(answer)
        return {"supplier": a["supplier"], "number": a["invoice_number"], "date": a["date"],
                "lines": [[x["quantity"], x["unit_price"], x["amount"]] for x in a["lines"]],
                "net": a["net"], "tax": a["tax"], "total": a["total"]}

    out = []
    for row in data["invoices"]:
        if row["main"]:
            p = row["printed"]
            paper = {"supplier": p["supplier"], "number": p["invoice_number"], "date": p["date"],
                     "lines": [[x["quantity"], text(x["unit_price"]), text(x["amount"])] for x in p["lines"]],
                     "net": text(p["net"]), "tax": text(p["tax"]), "total": text(p["total"])}
            out.append({"id": row["id"], "image": shape(data["runs"]["image"][row["id"]][0]),
                        "text": shape(data["runs"]["text"][row["id"]][0]), "paper": paper})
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
