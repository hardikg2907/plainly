# Makes the invoices of the lesson `fields`: one page each, from eight invented suppliers to Deskly, in six layouts.
# Kinds: c clean PDFs, s bad scans, m with one field not printed, w with one printed sum off.
# Two sets. "first": the mix of 100 is c, s, m01 to m10 and w01 to w10, and 40 more are only for the two special cases.
# "new": 100 other invoices, made to try the checks that were written down before a model read them.
# The same set and id give the same invoice on each run. No file of an invoice stands in this repository.
# Run: uv run --python 3.13 --with reportlab==4.4.4 --with pypdfium2 --with pillow python scripts/fields_invoices.py first
# One set for each run: the noise of the scans comes from one hidden random state of the process, so a second set
# in the same run would get other scans.
# Writes the pages and the truth of each set into ~/.cache/plainly-measure/fields/.
import datetime, io, json, pathlib, random, sys

import pypdfium2 as pdfium
from PIL import Image, ImageFilter
from reportlab.lib.colors import HexColor, black, white
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas

OUT = pathlib.Path.home() / ".cache/plainly-measure/fields"
# name: (start of each seed, how many of each kind, the folder of the pages)
SETS = {
    "first": ("fields", {"clean": 60, "scan": 20, "missing": 30, "wrong": 30}, "invoices"),
    "new": ("fields-new", {"clean": 60, "scan": 20, "missing": 10, "wrong": 10}, "invoices-new"),
}

BUYER = ["Deskly", "4 Pennyfold Lane", "Wexmouth"]
# name, layout, street, town, number prefix, items
SUPPLIERS = [
    ("Nordholm Timber Ltd", "classic", "12 Saw Mill Row", "Elverby", "NT",
     ["Oak board 120 cm", "Birch plywood sheet", "Desk leg, ash", "Shelf panel", "Wood oil 1 l"]),
    ("Harbour Loom Textiles Ltd", "classic", "3 Quay Steps", "Portmellin", "HL",
     ["Chair fabric, grey", "Seat foam pad", "Felt glide set", "Cushion cover", "Sewing thread cone"]),
    ("Atelier Verre Clair", "letter", "18 rue des Tanneurs", "Valmorel", "AV",
     ["Glass lamp shade", "Frosted glass disc", "Desk top glass 140 cm", "Mirror tile", "Glass cleaner"]),
    ("Kupferwerk Hausner GmbH", "sidebar", "Werkstrasse 7", "Lindenau", "KH",
     ["Copper lamp arm", "Brass hinge", "Cable, 2 m", "Lamp socket E27", "Metal foot ring"]),
    ("Packhaus Olm", "receipt", "Am Kanal 22", "Olmfurt", "PH",
     ["Box, medium", "Box, large", "Packing paper roll", "Tape, 6 rolls", "Corner guard set"]),
    ("Lumenfold Supplies BV", "totalsfirst", "Molenkade 41", "Veerdorp", "LF",
     ["LED bulb warm", "Dimmer switch", "Power adapter 12 V", "USB hub", "Keyboard tray"]),
    ("Brightwell Fixings", "totalsfirst", "Unit 9 Kiln Park", "Harrowgate Vale", "BF",
     ["Screw pack M6", "Wall anchor set", "Allen key set", "Steel bracket", "Washer pack"]),
    ("Inkwell Yard Print", "landscape", "55 Press Court", "Stanbury", "IY",
     ["Care leaflet, 500 pcs", "Shipping label roll", "Price card set", "Catalogue print run", "Sticker sheet"]),
]
# money style, date style, tax percent
STYLE = {
    "Nordholm Timber Ltd": ("en", "long", 20), "Harbour Loom Textiles Ltd": ("en", "long", 20),
    "Atelier Verre Clair": ("en", "iso", 21), "Kupferwerk Hausner GmbH": ("de", "dot", 19),
    "Packhaus Olm": ("en", "slash", 19), "Lumenfold Supplies BV": ("sp", "us", 21),
    "Brightwell Fixings": ("sp", "us", 20), "Inkwell Yard Print": ("en", "short", 20),
}
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
          "October", "November", "December"]


def money(cents, style):
    units, part = divmod(cents, 100)
    s = f"{units:,}"
    if style == "en":
        return f"{s}.{part:02d}"
    if style == "de":
        return f"{s.replace(',', '.')},{part:02d}"
    return f"{s.replace(',', ' ')},{part:02d}"


def date_text(d, style):
    m = MONTHS[d.month - 1]
    return {"long": f"{d.day} {m} {d.year}", "iso": d.isoformat(), "dot": f"{d.day:02d}.{d.month:02d}.{d.year}",
            "slash": f"{d.day:02d}/{d.month:02d}/{d.year}", "us": f"{m[:3]} {d.day}, {d.year}",
            "short": f"{d.day} {m[:3]} {d.year}"}[style]


def make_values(rng, sup):
    name, layout, street, town, prefix, items = sup
    n = rng.randint(2, 5)
    lines = []
    for item in rng.sample(items, n):
        q = rng.choice([1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30, 40])
        price = rng.choice([rng.randint(80, 999), rng.randint(1000, 4999), rng.randint(5000, 24000)])
        lines.append({"description": item, "quantity": q, "unit_price": price, "amount": q * price})
    net = sum(x["amount"] for x in lines)
    rate = STYLE[name][2]
    tax = (net * rate + 50) // 100
    # Days above 12, so that a date with dots or slashes has only one reading.
    d = datetime.date(2026, rng.randint(1, 12), rng.randint(13, 28))
    return {"supplier": name, "invoice_number": f"{prefix}-{rng.randint(10000, 99999)}", "date": d.isoformat(),
            "lines": lines, "net": net, "tax": tax, "total": net + tax}


def break_value(rng, v, kind):
    """Returns the printed copy of a right invoice in which one printed sum is off."""
    p = json.loads(json.dumps(v))
    key = "total" if kind == "total" else "net"
    while True:
        step = rng.choice(["digit", "swap", "add"])
        s = str(p[key])
        if step == "digit":
            i = rng.randrange(0, len(s) - 2)
            new = int(s[:i] + str((int(s[i]) + rng.randint(1, 8)) % 10) + s[i + 1:])
        elif step == "swap":
            i = rng.randrange(0, len(s) - 3) if len(s) > 3 else 0
            new = int(s[:i] + s[i + 1] + s[i] + s[i + 2:])
        else:
            new = p[key] + rng.choice([-1, 1]) * rng.choice([100, 500, 1000])
        if new != p[key] and new > 0 and len(str(new)) == len(s):
            p[key] = new
            break
    if key == "net":  # tax and total follow the wrong net, so only the lines show it
        rate = STYLE[p["supplier"]][2]
        p["tax"] = (p["net"] * rate + 50) // 100
        p["total"] = p["net"] + p["tax"]
    return p


# ---- drawing ----

def page_of(c, size):
    c.setPageSize(size)
    return size


class Draw:
    def __init__(self, c, p, rng):
        self.c, self.p, self.rng = c, p, rng
        self.ms, self.ds, self.rate = STYLE[p["supplier"]]
        d = datetime.date.fromisoformat(p["date"]) if p["date"] else None
        base = d or datetime.date(2026, rng.randint(1, 12), rng.randint(13, 28))
        self.date = date_text(d, self.ds) if d else None
        due = base + datetime.timedelta(days=30)
        self.due = date_text(due, self.ds)
        self.order = f"PO-{rng.randint(1000, 9999)}"
        self.customer = f"C-{rng.randint(100, 999)}"

    def m(self, cents):
        return money(cents, self.ms)

    def text(self, x, y, s, size=10, font="Helvetica", right=False, mid=False, color=black):
        c = self.c
        c.setFont(font, size)
        c.setFillColor(color)
        (c.drawRightString if right else c.drawCentredString if mid else c.drawString)(x, y, s)
        c.setFillColor(black)


def classic(g, sup):
    p, c, t = g.p, g.c, g.text
    w, h = page_of(c, A4)
    t(50, h - 60, p["supplier"], 18, "Helvetica-Bold")
    t(50, h - 76, f"{sup[2]}, {sup[3]}", 9)
    t(w - 50, h - 60, "INVOICE", 22, "Helvetica-Bold", right=True)
    y = h - 90
    meta = [("Invoice no.", p["invoice_number"]), ("Invoice date", g.date), ("Your order", g.order), ("Due date", g.due)]
    for label, value in meta:
        if value is None:
            continue
        t(w - 200, y, label, 10, "Helvetica-Bold")
        t(w - 50, y, value, 10, right=True)
        y -= 14
    for i, s in enumerate(["Bill to:"] + BUYER):
        t(50, h - 130 - 13 * i, s)
    xs, top = [50, 290, 345, 445, w - 50], h - 220
    for x, s, r in [(56, "Description", False), (339, "Qty", True), (439, "Unit price", True), (w - 56, "Amount", True)]:
        t(x, top - 14, s, 10, "Helvetica-Bold", right=r)
    y = top - 20
    c.setLineWidth(0.8)
    c.line(50, top, w - 50, top)
    c.line(50, y, w - 50, y)
    for x in p["lines"]:
        t(56, y - 14, x["description"])
        t(339, y - 14, str(x["quantity"]), right=True)
        t(439, y - 14, g.m(x["unit_price"]), right=True)
        t(w - 56, y - 14, g.m(x["amount"]), right=True)
        y -= 20
        c.line(50, y, w - 50, y)
    for x in xs:
        c.line(x, top, x, y)
    y -= 24
    for label, key in [("Net", "net"), (f"VAT {g.rate}%", "tax"), ("Total EUR", "total")]:
        if p[key] is None:
            continue
        font = "Helvetica-Bold" if key == "total" else "Helvetica"
        t(360, y, label, 11, font)
        t(w - 56, y, g.m(p[key]), 11, font, right=True)
        y -= 17
    t(50, 80, "Please pay within 30 days.", 9)


def letter(g, sup):
    p, c, t = g.p, g.c, g.text
    w, h = page_of(c, A4)
    t(w / 2, h - 70, p["supplier"], 24, "Times-Italic", mid=True)
    t(w / 2, h - 90, f"{sup[2]} · {sup[3]}", 10, "Times-Roman", mid=True)
    c.line(w / 2 - 80, h - 102, w / 2 + 80, h - 102)
    for i, s in enumerate(BUYER):
        t(80, h - 150 - 15 * i, s, 12, "Times-Roman")
    head = "Invoice"
    if p["invoice_number"]:
        head += f" {p['invoice_number']}"
    if g.date:
        head += f" of {g.date}"
    t(80, h - 220, head, 14, "Times-Bold")
    t(80, h - 242, f"Customer {g.customer}. Thank you for your order. We delivered:", 11, "Times-Roman")
    y = h - 275
    for x, s, r in [(80, "Article", False), (330, "Quantity", True), (420, "Price", True), (515, "Amount", True)]:
        t(x, y, s, 11, "Times-Italic", right=r)
    y -= 20
    for x in p["lines"]:
        t(80, y, x["description"], 12, "Times-Roman")
        t(330, y, str(x["quantity"]), 12, "Times-Roman", right=True)
        t(420, y, g.m(x["unit_price"]), 12, "Times-Roman", right=True)
        t(515, y, g.m(x["amount"]), 12, "Times-Roman", right=True)
        y -= 19
    y -= 12
    for label, key in [("Subtotal", "net"), (f"VAT ({g.rate}%)", "tax"), ("Amount due, EUR", "total")]:
        if p[key] is None:
            continue
        t(300, y, label, 12, "Times-Bold" if key == "total" else "Times-Roman")
        t(515, y, g.m(p[key]), 12, "Times-Bold" if key == "total" else "Times-Roman", right=True)
        y -= 18
    t(80, y - 30, f"Please pay by {g.due}.", 11, "Times-Roman")


def sidebar(g, sup):
    p, c, t = g.p, g.c, g.text
    w, h = page_of(c, A4)
    c.setFillColor(HexColor("#24445c"))
    c.rect(0, 0, 165, h, fill=1, stroke=0)
    c.setFillColor(black)
    a, b = p["supplier"].split(" ", 1)
    t(20, h - 60, a, 17, "Helvetica-Bold", color=white)
    t(20, h - 80, b, 14, "Helvetica", color=white)
    t(20, h - 100, sup[2], 9, color=white)
    t(20, h - 112, sup[3], 9, color=white)
    y = h - 180
    for label, value in [("Invoice number", p["invoice_number"]), ("Date", g.date), ("Customer number", g.customer),
                         ("Pay until", g.due)]:
        if value is None:
            continue
        t(20, y, label, 8, color=HexColor("#b9cbd9"))
        t(20, y - 15, value, 12, "Helvetica-Bold", color=white)
        y -= 42
    t(195, h - 60, "Invoice", 26)
    t(195, h - 100, "To: " + ", ".join(BUYER), 10)
    y = h - 160
    for x, s, r in [(195, "Qty", False), (235, "Item", False), (480, "Each", True), (560, "Sum", True)]:
        t(x, y, s, 10, "Helvetica-Bold", right=r)
    c.setLineWidth(2)
    c.line(195, y - 7, 560, y - 7)
    y -= 26
    for x in p["lines"]:
        t(195, y, str(x["quantity"]))
        t(235, y, x["description"])
        t(480, y, g.m(x["unit_price"]) + " €", right=True)
        t(560, y, g.m(x["amount"]) + " €", right=True)
        y -= 24
    c.setLineWidth(0.5)
    c.line(360, y + 8, 560, y + 8)
    y -= 12
    for label, key in [("Net amount", "net"), (f"Tax {g.rate}%", "tax"), ("Total", "total")]:
        if p[key] is None:
            continue
        size = 14 if key == "total" else 11
        t(360, y, label, size, "Helvetica-Bold" if key == "total" else "Helvetica")
        t(560, y, g.m(p[key]) + " €", size, "Helvetica-Bold" if key == "total" else "Helvetica", right=True)
        y -= 22


def receipt(g, sup):
    p, c, t = g.p, g.c, g.text
    w, h = page_of(c, (300, 520))
    f, b = "Courier", "Courier-Bold"
    t(w / 2, h - 36, p["supplier"].upper(), 16, b, mid=True)
    t(w / 2, h - 52, sup[2], 9, f, mid=True)
    t(w / 2, h - 63, sup[3], 9, f, mid=True)
    y = h - 92
    for label, value in [("INVOICE", p["invoice_number"]), ("DATE   ", g.date), ("FOR    ", "Deskly"), ("ORDER  ", g.order)]:
        if value is None:
            continue
        t(20, y, f"{label} {value}", 10, f)
        y -= 13
    t(20, y - 4, "-" * 43, 10, f)
    y -= 20
    for x in p["lines"]:
        t(20, y, x["description"], 10, f)
        y -= 13
        t(34, y, f"{x['quantity']} x {g.m(x['unit_price'])}", 10, f)
        t(w - 20, y, g.m(x["amount"]), 10, f, right=True)
        y -= 17
    t(20, y, "-" * 43, 10, f)
    y -= 16
    for label, key in [("NET", "net"), (f"VAT {g.rate}%", "tax"), ("TOTAL EUR", "total")]:
        if p[key] is None:
            continue
        t(20, y, label, 11, b if key == "total" else f)
        t(w - 20, y, g.m(p[key]), 11, b if key == "total" else f, right=True)
        y -= 15
    t(w / 2, y - 24, "Thank you", 10, f, mid=True)


def totalsfirst(g, sup):
    p, c, t = g.p, g.c, g.text
    w, h = page_of(c, A4)
    t(50, h - 55, "Invoice", 28, "Helvetica-Bold")
    y = h - 80
    for label, value in [("Number", p["invoice_number"]), ("Issued", g.date), ("Order", g.order)]:
        if value is None:
            continue
        t(50, y, f"{label}: {value}", 10)
        y -= 14
    c.setFillColor(HexColor("#eeeeee"))
    c.rect(w - 260, h - 130, 210, 90, fill=1, stroke=0)
    c.setFillColor(black)
    if p["total"] is not None:
        t(w - 245, h - 62, "Amount due", 10)
        t(w - 245, h - 92, "EUR " + g.m(p["total"]), 20, "Helvetica-Bold")
    t(w - 245, h - 118, f"Due {g.due}", 10)
    t(50, h - 150, "Billed to " + ", ".join(BUYER), 10)
    y = h - 190
    for x, s, r in [(120, "Amount", True), (140, "Description", False), (450, "Price", True), (520, "Qty", True)]:
        t(x, y, s, 9, "Helvetica-Bold", right=r)
    y -= 8
    for x in p["lines"]:
        c.setFillColor(HexColor("#f5f5f5"))
        c.rect(50, y - 20, 480, 18, fill=1, stroke=0)
        c.setFillColor(black)
        t(120, y - 15, g.m(x["amount"]), right=True)
        t(140, y - 15, x["description"])
        t(450, y - 15, g.m(x["unit_price"]), right=True)
        t(520, y - 15, str(x["quantity"]), right=True)
        y -= 22
    y -= 24
    for label, key in [("Net", "net"), (f"VAT {g.rate}%", "tax")]:
        if p[key] is None:
            continue
        t(50, y, f"{label}: EUR {g.m(p[key])}", 11)
        y -= 16
    t(w / 2, 70, f"{p['supplier']}  |  {sup[2]}  |  {sup[3]}", 9, mid=True)


def landscape_layout(g, sup):
    p, c, t = g.p, g.c, g.text
    w, h = page_of(c, landscape(A4))
    c.setFillColor(HexColor("#d9480f"))
    c.rect(40, h - 62, 16, 26, fill=1, stroke=0)
    c.setFillColor(black)
    t(64, h - 56, p["supplier"], 19, "Helvetica-Bold")
    t(64, h - 72, f"{sup[2]}, {sup[3]}", 9)
    for i, s in enumerate(BUYER):
        t(450, h - 46 - 13 * i, s)
    y = h - 115
    x = 40
    for label, value in [("Document", "Invoice"), ("No.", p["invoice_number"]), ("Date", g.date),
                         ("Delivery note", g.order.replace("PO-", "DN-")), ("Due", g.due)]:
        if value is None:
            continue
        t(x, y, label, 8, color=HexColor("#666666"))
        t(x, y - 15, value, 11, "Helvetica-Bold")
        x += 140
    y = h - 170
    cols = [(40, "Pos", False), (80, "Article", False), (450, "Quantity", True), (475, "Unit", False),
            (640, "Unit price", True), (w - 40, "Line total", True)]
    for x, s, r in cols:
        t(x, y, s, 10, "Helvetica-Bold", right=r)
    c.line(40, y - 7, w - 40, y - 7)
    y -= 24
    for i, ln in enumerate(p["lines"], 1):
        t(40, y, str(i))
        t(80, y, ln["description"])
        t(450, y, str(ln["quantity"]), right=True)
        t(475, y, "pcs")
        t(640, y, g.m(ln["unit_price"]), right=True)
        t(w - 40, y, g.m(ln["amount"]), right=True)
        y -= 21
    c.line(40, y + 6, w - 40, y + 6)
    y -= 30
    x = 330
    for label, key in [("Net EUR", "net"), (f"Tax {g.rate}% EUR", "tax"), ("Total EUR", "total")]:
        if p[key] is None:
            continue
        t(x, y, label, 9, color=HexColor("#666666"))
        t(x, y - 18, g.m(p[key]), 14, "Helvetica-Bold")
        x += 160


LAYOUTS = {"classic": classic, "letter": letter, "sidebar": sidebar, "receipt": receipt,
           "totalsfirst": totalsfirst, "landscape": landscape_layout}


def scan(png, rng):
    """A bad scan: grey, low resolution, turned a little, blurred, a little noise, JPEG."""
    dpi = rng.choice([90, 100, 110])
    angle = rng.choice([-1, 1]) * rng.uniform(0.7, 2.5)
    blur = rng.uniform(0.6, 0.8)
    im = png.convert("L")
    im = im.rotate(angle, resample=Image.BICUBIC, expand=True, fillcolor=238)
    im = im.resize((round(im.width * dpi / 150), round(im.height * dpi / 150)), Image.BILINEAR)
    im = im.filter(ImageFilter.GaussianBlur(blur))
    noise = Image.effect_noise(im.size, 14)
    im = Image.blend(im, noise.point(lambda v: min(255, v + 112)), 0.10)
    return im, {"dpi": dpi, "angle": round(angle, 2), "blur": round(blur, 2), "jpeg": 40}


def make(iid, kind, k, out, seed):
    rng = random.Random(f"{seed}-{iid}")
    sup = SUPPLIERS[k % len(SUPPLIERS)]
    right = make_values(rng, sup)
    printed = json.loads(json.dumps(right))
    note = {}
    if kind == "missing":
        field = ["invoice_number", "date", "net", "tax"][note_k(iid)]
        printed[field] = None
        note = {"missing": field}
    if kind == "wrong":
        what = "net" if (int(iid[1:]) - 1) % 10 >= 7 else "total"
        printed = break_value(rng, right, what)
        note = {"wrong": what}
    buf = io.BytesIO()
    c = canvas.Canvas(buf, invariant=1)
    g = Draw(c, printed, rng)
    LAYOUTS[sup[1]](g, sup)
    c.showPage()
    c.save()
    pdf = buf.getvalue()
    png = pdfium.PdfDocument(pdf)[0].render(scale=150 / 72).to_pil().convert("RGB")
    if kind == "scan":
        im, note = scan(png, rng)
        im.save(out / f"{iid}.jpg", quality=40)
        file = f"{iid}.jpg"
    else:
        (out / f"{iid}.pdf").write_bytes(pdf)
        png.save(out / f"{iid}.png")
        file = f"{iid}.pdf"
    return {"id": iid, "set": kind, "layout": sup[1], "supplier": sup[0], "file": file,
            "image": file if kind == "scan" else f"{iid}.png", "note": note,
            "main": kind in ("clean", "scan") or int(iid[1:]) <= 10,
            "printed": printed, "right": right,
            "shown": {"date": g.date, "due": g.due, "order": g.order}}


def note_k(iid):
    """Which field is missing. In the first 10: 3 numbers, 3 dates, 2 nets, 2 taxes. In the other 20: 5 of each."""
    n = int(iid[1:])
    first = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1]
    return first[n - 1] if n <= 10 else (n - 11) % 4


def main(name="first"):
    """Writes each invoice of a set, and gives back what is printed on it and what would be right."""
    seed, counts, folder = SETS[name]
    out = OUT / folder
    out.mkdir(parents=True, exist_ok=True)
    rows = []
    for kind, letter_, offset in [("clean", "c", 0), ("scan", "s", 4), ("missing", "m", 0), ("wrong", "w", 2)]:
        for i in range(counts[kind]):
            rows.append(make(f"{letter_}{i + 1:02d}", kind, i + offset, out, seed))
    (OUT / f"truth-{name}.json").write_text(json.dumps(rows, indent=1, ensure_ascii=False))
    return rows


if __name__ == "__main__":
    print(len(main(*sys.argv[1:2])), "invoices")
