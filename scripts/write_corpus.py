"""Writes the example help centre and the test questions. Run once: python3 scripts/write_corpus.py"""
import json, pathlib, random, shutil, zipfile
root = pathlib.Path(__file__).resolve().parent.parent / "public" / "takehome"
P = {
"refund-policy": ("Refund policy", """
## How long you have
You can ask for your money back within 30 days of delivery. We count from the day the courier marks the order as delivered.

## Opened items
Opened headphones and earbuds have a shorter window of 14 days, because we cannot resell them. All other opened items follow the normal 30 days.

## How the money comes back
We send the money to the card or account you paid with. Banks need 3 to 7 working days to show it. We do not pay refunds in cash.

## What we cannot refund
Gift cards, personalised items and final-sale items are not refundable.
"""),
"rx7-orders": ("RX-7 orders", """
## What an RX-7 order is
RX-7 marks a business order that we build after you confirm it. You see the code on the invoice.

## Changes and returns
You can change an RX-7 order within 48 hours. After that the build starts, and we accept it back only if it arrives damaged.
"""),
"lost-deliveries": ("Lost deliveries", """
## When an order does not arrive
Wait two working days after the expected date, because couriers often scan late. Then tell us from the Orders page. We open a search with the courier, and it takes up to five working days.

## What you get
If the courier cannot find it, you choose between a free replacement and your money back.
"""),
"parcel-size": ("Parcel size limits", """
## The largest parcel we ship
One parcel can weigh up to 30 kg and measure up to 150 cm on its longest side. A larger parcel goes by freight.

## Parcel pickup points
A parcel for a pickup point can weigh up to 10 kg. If your parcel is too large, we show only home delivery.
"""),
"sku-4471": ("SKU-4471 desk lamp, brass", """
## Stock
SKU-4471 is in stock in two warehouses. We restock on the first Monday of each month.

## Details
Brass desk lamp with a 2 m cable and a warm bulb. It has a two-year guarantee.
"""),
"sku-4417": ("SKU-4417 desk lamp, black", """
## Stock
SKU-4417 is sold out. We expect the next stock in six weeks.

## Details
Black desk lamp with a 2 m cable and a warm bulb. It has a two-year guarantee.
"""),
"sku-4741": ("SKU-4741 floor lamp, black", """
## Stock
SKU-4741 is in stock in one warehouse.

## Details
Black floor lamp with a foot switch and a cool bulb. It has a two-year guarantee.
"""),
"instalments": ("Instalment plans", """
## Split the price
Orders above 200 euros can be split into 3 or 6 monthly payments with no interest. Choose the plan at checkout.

## If a payment fails
We try again after three days. After two failures we pause the plan and email you.
"""),
"spare-parts": ("Spare parts", """
## Order spare parts
We sell parts for lamps, chairs and desks. Search the parts list by product name. Small parts ship in a letter.

## Parts under guarantee
Parts that break within the guarantee are free. Send us a photo of the broken part.
"""),
"warranty": ("Two-year guarantee", """
## What it covers
Every product has a two-year guarantee against faults. Normal wear and accidents are not covered.

## How to claim
Send a photo and your order number. We repair the product, replace it, or give you store credit.
"""),
"signed-out": ("Session problems", """
## Why you need to sign in again
For safety we end a session after 30 minutes without activity. Private browsing and blocked cookies also end it at once.

## How to stay signed in
Tick "Remember this device" on the sign-in page and allow cookies for our site.
"""),
"app-release": ("App release log", """
## Version 8.2
The app now keeps your basket between devices. We fixed a log error in the app that stopped photos from loading.

## Version 8.1
The app opens faster. The app log is now smaller.
"""),
"countries": ("Countries we deliver to", """
## Europe
We deliver to every EU country, Norway, Switzerland and the UK.

## Asia
We deliver to India, Nepal, Japan and Singapore. Delivery takes 8 to 12 working days.

## Customs
Outside the EU you pay import tax to the courier.
"""),
"shipping-costs": ("Shipping costs", """
## Standard shipping
Shipping is free above 50 euros. Below that you pay 4.90 euros.

## Fast shipping
Fast shipping costs 9.90 euros and takes one working day inside the EU.
"""),
"cancel-order": ("Cancel an order", """
## Before it ships
Open the order and press Cancel. You pay nothing.

## After it ships
You cannot cancel. Refuse the delivery, or send the order back when it arrives.
"""),
"gift-cards": ("Gift cards", """
## Buy and use
Gift cards are sent by email and last three years. Enter the code at checkout. You can use one card for several orders.
"""),
}
rnd = random.Random(7)
AREAS = ["checkout", "sign-in", "tracking", "returns form", "gift cards", "invoices", "app sync", "address book"]
WHY = ["the bank did not answer", "the page timed out", "a field is empty", "the address is not complete", "the session ended",
       "the file is too large", "the code was used before", "the service is busy", "the date is in the past", "the card has expired"]
FIX = ["Try again in five minutes.", "Fill in the empty field.", "Sign in again.", "Use a smaller file.", "Contact support.", "Use another card.", "Check the date."]
codes = rnd.sample([c for c in range(110, 990) if c != 209], 192)
codes[3] = 209
CODE_Q = []
for i in range(24):
    part = codes[i * 8 : i * 8 + 8]
    area = AREAS[i % 8]
    key = f"errors-{i + 1:02d}"
    P[key] = (f"Error codes, {area}, list {i // 8 + 1}", "\n" + "\n".join(f"- E-{c}: {rnd.choice(WHY)}. {rnd.choice(FIX)}" for c in part) + "\n")
    CODE_Q.append((f"What does E-{part[3]} mean?", key, "code", f"E-{part[3]}"))

# question, right page, kind, words that the right piece must contain
Q = [
 ("My parcel never showed up", "lost-deliveries", "plain", "opens a search|open a search"),
 ("Can I get my cash back?", "refund-policy", "plain", "within 30 days"),
 ("The app keeps logging me out", "signed-out", "plain", "30 minutes|Remember this device"),
 ("How do I pay in parts?", "instalments", "plain", "monthly payments"),
 ("I opened the earbuds. How many days do I have to return them?", "refund-policy", "plain", "14 days"),
 ("My lamp stopped working after a year", "warranty", "plain", "guarantee against faults|Send a photo and"),
 ("I bought the wrong thing and it has not left yet", "cancel-order", "plain", "press Cancel"),
 ("How much is delivery for a small order?", "shipping-costs", "plain", "4.90"),
 ("Do you ship to Nepal?", "countries", "plain", "Nepal"),
 ("How heavy can one parcel be?", "parcel-size", "plain", "30 kg"),
 ("Can I change an RX-7?", "rx7-orders", "plain", "48 hours"),
 ("Is SKU-4471 in stock?", "sku-4471", "plain", "SKU-4471 is in stock"),
 ("When do you get SKU-4417 again?", "sku-4417", "plain", "six weeks"),
 ("Is the 4741 lamp available?", "sku-4741", "plain", "in one warehouse"),
] + CODE_Q
shutil.rmtree(root / "help-centre", ignore_errors=True)
(root / "help-centre").mkdir(parents=True)
for k, (t, b) in P.items():
    (root / "help-centre" / f"{k}.md").write_text(f"# {t}\n{b}", encoding="utf-8")
rows = [{"id": i + 1, "question": q, "page": p, "kind": k} for i, (q, p, k, _) in enumerate(Q)]
(root / "questions.json").write_text(json.dumps(rows, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
(root.parent.parent / "src" / "data" / "must.json").write_text(json.dumps([m.split("|") for *_, m in Q]) + "\n")
with zipfile.ZipFile(root / "help-centre-pack.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted((root / "help-centre").glob("*.md")) + [root / "questions.json", root / "check.py", root / "README.md"]:
        z.write(f, f"help-centre-pack/{f.relative_to(root)}")
print(len(P), "pages", len(Q), "questions")
