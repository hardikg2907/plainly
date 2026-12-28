import data from "../../data/fields.json";
import type { Lesson } from "../types";
import { scene } from "./scene";

const { invoices: N, sets, image, text, checks, missing, named, like, worstLayout, again, wrongSum, confidence, tokens, decimals, examples } = data;
/** The 100 invoices on which the checks were chosen, and 100 more that came after the checks were written. */
const A = checks.first, B = checks.new;

const count = (x: number) => x.toLocaleString("en-US");
/** Cents as the invoices of our one example print them: a space for thousands, and a comma before the cents. */
const money = (cents: number) => (cents / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+,)/g, "\u00a0");
const cents = (written: string) => Math.round(Number(written.replace(/\s/g, "").replace(",", ".")) * 100);

/** Of every 100 values, how many the image read got right. */
const PER100 = Math.round((100 * image.valuesRight) / data.values);
const VALUES = Math.round(data.values / N);
/** The share of invoices that is all right, if each value went wrong on its own. */
const IF_ALONE = Math.round(100 * (PER100 / 100) ** VALUES);
/** The exact count of sums that decimals get wrong depends on the Python version, so the text rounds it down. */
const MORE_THAN = Math.floor((decimals.netWrong - 1) / 10) * 10;

/** The invoice of the idea part. */
const ONE = examples.c15;
const NUMBER = ONE.printed.invoice_number;
const LINE = ONE.printed.lines[0]!, WROTE = ONE.image.lines[0]!, READ_AGAIN = ONE.text.lines[0]!;
const MODEL_SUM = money(ONE.image.lines.reduce((sum, l) => sum + cents(l.amount), 0));
const NET = money(ONE.printed.net);
const ORDER = examples.m01.image.invoice_number;
const REPAIRED = examples.w05;
const PRINTED_TOTAL = money(REPAIRED.printed.total), RIGHT_TOTAL = money(REPAIRED.right.total);

/** The system prompt as the script sent it. The schema followed it. */
const PROMPT = data.prompt;

/** One read of a small invoice as a Python value: 2 × 12.50 and 1 × 5.00, net 30.00, tax 5.70, total 35.70. */
function invoice(change: { number?: string | null; date?: string; total?: string } = {}) {
  const read = { number: "PH-40517", date: "23.11.2026", total: "35.70", ...change };
  const number = read.number === null ? "None" : `'${read.number}'`;
  return `{'supplier': 'Packhaus Olm', 'number': ${number}, 'date': '${read.date}', 'lines': [[2, '12.50', '25.00'], [1, '5.00', '5.00']], 'net': '30.00', 'tax': '5.70', 'total': '${read.total}'}`;
}

const GIVEN = String.raw`import datetime
import random
import re

NOTHING = ("", "-", "null", "none", "n/a", "unknown", "not shown", "not printed", "not given",
           "not provided", "not found", "not available")
MONTHS = "january february march april may june july august september october november december".split()
# the shop's list: each supplier, and the two letters of its invoice numbers
SUPPLIERS = {"nordholmtimber": "NT", "harbourloomtextiles": "HL", "atelierverreclair": "AV", "kupferwerkhausner": "KH",
             "packhausolm": "PH", "lumenfoldsupplies": "LF", "brightwellfixings": "BF", "inkwellyardprint": "IY"}

def cents(text):
    # “1.234,50”, “1,234.50” and “1 234,50” are all 123450 cents. A minus or brackets make it negative.
    digits = re.sub(r"[^0-9]", "", text)
    if digits == "":
        return None
    decimals = re.search(r"(?:\.|,)([0-9][0-9]?)[^0-9]*$", text)
    amount = int(digits) * 10 ** (2 - (len(decimals.group(1)) if decimals else 0))
    if re.search(r"-\s*[0-9]|[0-9]\s*-\s*$|\(", text):
        return -amount
    return amount

def day(text):
    # “23.11.2026”, “23 Nov 2026” and “Nov 23, 2026” are all the same day. None for what it can't read.
    text = text.strip()
    for pattern, order in [(r"(\d{4})-(\d\d?)-(\d\d?)", "ymd"), (r"(\d\d?)(?:\.|/)(\d\d?)(?:\.|/)(\d{4})", "dmy"),
                           (r"(\d\d?) ([A-Za-z]+)\.? (\d{4})", "dmy"), (r"([A-Za-z]+)\.? (\d\d?), ?(\d{4})", "mdy")]:
        found = re.fullmatch(pattern, text)
        if found:
            part = dict(zip(order, found.groups()))
            month = part["m"]
            if not month.isdigit():
                short = [name[:3] for name in MONTHS]
                month = short.index(month[:3].lower()) + 1 if month[:3].lower() in short else 0
            try:
                return datetime.date(int(part["y"]), int(month), int(part["d"])).isoformat()
            except ValueError:
                return None
    return None

def plain(name, value):
    # one form for a value, so that two ways to write it are equal
    if value is None or str(value).strip().lower() in NOTHING:
        return None
    if name == "lines":
        return [(quantity, plain("net", price), plain("net", amount)) for quantity, price, amount in value]
    if name in ("net", "tax", "total"):
        return cents(value)
    if name == "date":
        return day(value)
    if name == "supplier":
        words = re.findall(r"[^\W_]+", value.lower())
        return "".join(word for word in words if word not in ("ltd", "limited", "gmbh", "bv"))
    return value.replace(" ", "").upper()

def formed(read):
    return {name: plain(name, value) for name, value in read.items()}

def has_null(invoice):
    values = [invoice[name] for name in invoice if name != "lines"]
    for line in invoice["lines"] or []:
        values.extend(line)
    return not invoice["lines"] or None in values

def has_form(number, letters):
    # the two letters of the supplier, a hyphen and five digits, such as BF-65192
    start, digits = number[:3], number[3:]
    return start == letters + "-" and len(digits) == 5 and digits.isdigit()

def differ(first, second):
    # the names of the fields in which two reads differ
    return [name for name in first if plain(name, first[name]) != plain(name, second[name])]

def second_read(first, second):
    # the other idea: the sums of the first read, and any difference from a second read
    one = formed(first)
    if has_null(one) or not adds_up(one["lines"], one["net"], one["tax"], one["total"]) or differ(first, second):
        return "person"
    return "accept"

def report(name, decisions):
    # one decision, “person” or “accept”, for each invoice of invoice_reads
    wrong = [differ(row["image"], row["paper"]) != [] for row in invoice_reads]
    sent = sum(one == "person" for one in decisions)
    caught = sum(one == "person" and bad for one, bad in zip(decisions, wrong))
    left = sum(one == "accept" and bad for one, bad in zip(decisions, wrong))
    print(f"{name}: {sent} to a person ({caught} wrong, {sent - caught} right), {len(decisions) - sent} accepted, {left} of them wrong")

def upper(wrong, checked):
    # the largest share of wrong ones that the sample still allows (95%, Wilson)
    share, z = wrong / checked, 1.96
    middle = share + z * z / (2 * checked)
    half = z * (share * (1 - share) / checked + z * z / (4 * checked * checked)) ** 0.5
    return (middle + half) / (1 + z * z / checked)
`;

export const lesson: Lesson = {
  id: "fields", chapter: "basics", title: "Document extraction", line: "Turn files into rows, and find the doubtful ones", minutes: 31, question: "fields",
  see: "How a model reads invoices into fields, which checks find its mistakes, and which mistakes no check finds.",
  builds: "The checks of an invoice in Python: the sums, your own data, the decision and the sample.",
  steps: [
    {
      id: "task", kind: "show", title: "10,000 invoices",
      keep: "Document extraction turns a file into fields that code can check. A multimodal model can read a picture of the page.",
      beats: [
        { say: "Say Deskly gets 10,000 invoices from its suppliers.\nToday a person types each one into the books, as one row.", pic: "A large pile of invoices. Next to it, a person types one invoice into one row of a table.", panel: scene("fieldsTask", 0) },
        { say: "A row holds the supplier, invoice number, date, lines of goods, net, tax and total.\nTurning a document into such a row is [[document-extraction|document extraction]].", pic: "One invoice as a sheet of paper. Its supplier, number, date, lines, net, tax and total go into one row.", panel: scene("fieldsTask", 1) },
        { say: "An invoice arrives as a PDF or a scan. Code can take out its text by [[parsing|parsing]] or [[ocr|OCR]].\nThen a model reads the text, and fills a [[json-schema|schema]] with the fields.", pic: "A file goes into parsing or OCR, which gives text. The text goes to a model, which fills a schema with the fields.", panel: scene("fieldsTask", 2) },
        { say: "There is a shorter way. Some models take a picture of the page as input.\nSuch a model is a [[multimodal|multimodal model]].", pic: "A picture of the page goes straight into the model, which fills the same schema.", panel: scene("fieldsTask", 3) },
        { say: "So each invoice goes one way: the model, and then checks in code.\nWhat passes is booked. What fails goes to [[human-review|human review]]: a person looks.", pic: "A line: file, model, fields, checks. From the checks, one way goes to the books and one to a person.", panel: scene("fieldsTask", 4) },
        { say: `In our test, we made ${N} invoices with a program, in ${data.layouts === 6 ? "six" : data.layouts} layouts.\n${sets.clean} are clean, ${sets.scan} are bad scans, and on ${sets.missing + sets.wrong} a value is missing or a sum is wrong.`, pic: `The ${N} pages in three groups: ${sets.clean} clean, ${sets.scan} bad scans, and ${sets.missing + sets.wrong} with a fault on the page. Small pages show the six layouts.`, panel: scene("fieldsTask", 5) },
        { say: `A small model got each page as a picture, with these instructions and the schema.\nIt got ${PER100} of every 100 values right, and one invoice holds about ${VALUES} values.`, pic: `The system prompt in full: “${PROMPT.replace(/\s*\n\s*/g, " ")}” Under it: the schema of the fields follows it. Temperature 0, and thinking off.`, panel: scene("fieldsTask", 6) },
      ],
    },
    {
      id: "guesswhole", kind: "choice", guess: true,
      ask: `The model got ${PER100} of every 100 values right. Of the ${N} invoices, how many have every value right?`,
      options: [`About ${PER100}`, `About ${image.allRight}`, "About 30"], ok: 1,
      miss: {},
      hint: `One invoice holds about ${VALUES} values, and one wrong value is enough.`,
      then: [`${image.allRight} of ${N}. The other ${image.wrongInvoices} hold a wrong value. Booked as they are, they make wrong bookings.`],
    },
    {
      id: "sums", kind: "show", title: "An invoice checks itself",
      keep: "Quantity × price, the lines against the net, and net plus tax against the total: code checks all three without a model.",
      beats: [
        { say: `Nobody has told your code which ${image.wrongInvoices} are wrong. How could it find them?\nTake one of them, invoice ${NUMBER}.`, pic: `The invoice ${NUMBER} of ${ONE.printed.supplier} as a sheet: five lines of goods, then net, tax and total.`, panel: scene("fieldsSums", 0) },
        { say: "An invoice brings its own check: sums. On each line, quantity × price must give the amount.\nThe amounts must give the net, before tax. Net plus tax must give the total.", pic: `The sheet with its three sums marked: each line, the five amounts against the net ${NET}, and net plus tax against the total ${money(ONE.printed.total)}.`, panel: scene("fieldsSums", 1) },
        { say: `On line 1, the page says ${LINE.quantity} × ${money(LINE.unit_price)} = ${money(LINE.amount)}.\nThe model wrote ${WROTE.quantity} × ${WROTE.unit_price} = ${WROTE.amount}.`, pic: `Line 1 of the sheet, and under it the line of the model. The ${WROTE.quantity} and the ${WROTE.amount} are marked as wrong.`, panel: scene("fieldsSums", 2) },
        { say: `But ${WROTE.quantity} × ${WROTE.unit_price} is ${WROTE.amount}, so the model’s line passes its check.\nIt wrote amounts that fit its own wrong quantities, on all five lines.`, pic: "All five lines of the model. Each is marked as wrong on the page, and each has a check mark for quantity × price.", panel: scene("fieldsSums", 3) },
        { say: `It read the net right: ${NET}. Its five amounts add up to only ${MODEL_SUM}.\nThe second check fails, so code knows that something is wrong.`, pic: `The five amounts of the model add up to ${MODEL_SUM}. Next to it, the net ${NET}, and a cross.`, panel: scene("fieldsSums", 4) },
        { say: "So keep all three checks. In our test, each one caught an invoice that the other two let pass.\nThis is [[validation|validation]] again, with sums.", pic: "The three checks, one under the other: each line, the lines against the net, and net plus tax against the total.", panel: scene("fieldsSums", 5) },
      ],
    },
    {
      id: "asksums", kind: "choice",
      ask: "Which of these wrong reads passes all three checks?",
      options: ["One line has a wrong quantity and the right amount", "The supplier is the name of another company", "The total has two of its digits swapped"], ok: 1,
      miss: {
        0: "Quantity × price then no longer gives the amount, so the first check fails.",
        2: "Net plus tax no longer gives the total, so the third check fails.",
      },
      hint: "Which value takes part in no sum?",
      then: ["No sum uses a name, an invoice number or a date. A read can get them wrong, and all three checks still pass."],
    },
    {
      id: "nosum", kind: "show", title: "What no sum sees",
      keep: "A sum sees only numbers that take part in it. Each cost, such as a discount, needs a field of its own.",
      beats: [
        { say: "A discount or a delivery cost changes the total.\nGive each a field of its own, or a right invoice fails the check.", pic: "An invoice with a line for delivery between net and total. Without a field for it, net plus tax does not give the total, and a cross stands there.", panel: scene("fieldsNosum", 0) },
        { say: `Let a failed sum or a \`null\` send an invoice to a person. On our ${N}, ${A.sums.n} went, all for a failed sum.\nOf the ${A.afterSums.n} that passed, ${A.afterSums.wrong} were still wrong.`, pic: `${N} invoices split: ${A.sums.n} to a person, ${A.afterSums.n} pass. Of those that pass, ${A.afterSums.wrong} are marked as wrong.`, panel: scene("fieldsNosum", 1) },
        { say: `Here is another invoice. It prints no invoice number. Near the top stands “Your order ${ORDER}”.\nThe instructions ask for \`null\` here.`, pic: `A sheet with no invoice number. Near the top stands “Your order ${ORDER}”.`, panel: scene("fieldsNosum", 2) },
      ],
    },
    {
      id: "guessnumber", kind: "choice", guess: true,
      ask: "What does the model write as the invoice number?",
      options: ["`null`, as the instructions ask", `${ORDER}, our order number`, "A number that it makes up"], ok: 1,
      miss: {},
      hint: "The model must fill the field with `null` or with text. What can it see on the page?",
      then: [`It wrote ${ORDER}, the number of Deskly’s own order. All three sums fit, so code accepts this invoice.`],
    },
    {
      id: "own", kind: "show", title: "Ask your own data",
      keep: "Compare each read with your own data: your suppliers, your order numbers and the form of their invoice numbers.",
      beats: [
        { say: "No sum can see this. But the shop knows things that the model does not.\nCode can ask the shop’s own data, as you did with the price of a returned item.", pic: "The read of an invoice next to the shop’s own lists: suppliers, order numbers, and earlier invoice numbers.", panel: scene("fieldsOwn", 0) },
        { say: `Ask three things. Is the supplier on our list? Is the number one of our own order numbers?\nDoes it look like this supplier’s earlier numbers, such as ${NUMBER}?`, pic: `Three questions, each with its list: the supplier in the list of suppliers, the number in the list of our orders, and the form of ${NUMBER}: two letters, a hyphen and five digits.`, panel: scene("fieldsOwn", 1) },
        { say: `On our ${N}, these questions send ${A.own.n} more to a person, and all ${A.own.wrong} are wrong.\nNow ${A.accepted.wrong} of the ${A.accepted.n} accepted are wrong, not ${A.afterSums.wrong} of ${A.afterSums.n}.`, pic: `Of the ${A.afterSums.n} that passed the sums, ${A.own.n} go to a person, all marked wrong. ${A.accepted.n} stay accepted, ${A.accepted.wrong} of them wrong.`, panel: scene("fieldsOwn", 2) },
        { say: "But we chose these questions after we saw the mistakes, so they may fit only those pages.\nSo, like the limits for a model, we wrote them down before the model read 100 new invoices.", pic: "First a sheet with the three questions written down. Then a new pile of 100 invoices goes to the model.", panel: scene("fieldsOwn", 3) },
        { say: `Of the new ones, ${B.afterSums.n} passed the sums, and ${B.afterSums.wrong} of these were wrong.\nOur data stopped ${B.own.n}, all wrong. Then ${B.accepted.wrong} of the ${B.accepted.n} accepted were wrong.`, pic: `The new invoices: of ${B.afterSums.n} that passed the sums, ${B.afterSums.wrong} wrong. Our data stops ${B.own.n}, all wrong. ${B.accepted.n} accepted, ${B.accepted.wrong} of them wrong.`, panel: scene("fieldsOwn", 4) },
        { say: `${B.leftDueDate === B.accepted.wrong ? `All ${B.leftDueDate}` : B.leftDueDate} have no invoice date printed. The model wrote the date to pay by.\nNo name or number on a list can show that.`, pic: "Three invoices with no date of the invoice. In each read, the date to pay by stands in the date field.", panel: scene("fieldsOwn", 5) },
        { say: `The questions stopped no right invoice, since each of our suppliers is listed and keeps one form. A new supplier goes to a person.\nIn our test, the form alone found all ${A.own.n} wrong ones, and all ${B.own.n} on the new 100.`, pic: `A known supplier with its form passes. A new one goes to a person. A table: the wrong invoices that each question found, first ${N} and new 100. The form alone found ${A.parts.form.n} and ${B.parts.form.n}.`, panel: scene("fieldsOwn", 6) },
        { say: "No sum and no list of suppliers sees the same invoice sent twice.\nLook up its supplier and number in your books before you book it.", pic: "Two copies of one invoice. The books already hold its supplier and number, so the second copy is stopped.", panel: scene("fieldsOwn", 7) },
      ],
    },
    {
      id: "missing", kind: "show", title: "What still gets through",
      keep: "A value that is not printed often gets filled. A field for each look-alike lets code see it.",
      beats: [
        { say: `The hard case is a value that is not printed. We had ${missing.n} such pages: ${sets.missing} of the ${N}, and ${missing.n - sets.missing} more.\nThe model left only ${missing.leftEmpty} of those fields empty.`, pic: `${missing.n} pages, each with one value not printed. ${missing.leftEmpty} fields are empty, the others are filled.`, panel: scene("fieldsMissing", 0) },
        { say: `We added three sentences to the instructions that name the mistake.\nThen no page got an order number as invoice number. Before, ${missing.orderAsNumber} did.`, pic: `The three sentences: “${named.rule}” Order numbers written as invoice numbers: ${missing.orderAsNumber} before, ${named.orderAsNumber} after.`, panel: scene("fieldsMissing", 1) },
        { say: `But all ${named.dueAsDate} dates to pay by were still written as the date.\nA sentence can fix one mistake, and not the next.`, pic: `${missing.dates} pages with no date of the invoice. With the three sentences, ${named.dueAsDate} still have the date to pay by as the date.`, panel: scene("fieldsMissing", 2) },
        { say: `So we gave each look-alike a field of its own: \`order_number\` and \`due_date\`.\nThe model still wrote the date to pay by into \`date\`, on all ${like.dueAsDate} pages.`, pic: "The schema with two more fields, order_number next to invoice_number, and due_date next to date. The read has the date to pay by in date.", panel: scene("fieldsMissing", 3) },
        { say: `But now both fields hold the same day, and code can see that: on ${like.sameDay} of ${missing.dates}.\nOn ${like.clean} clean pages, it never happened.`, pic: `date and due_date side by side with the same day, and a mark. ${like.sameDay} of ${missing.dates} pages with no date, ${like.sameDayClean} of ${like.clean} clean pages.`, panel: scene("fieldsMissing", 4) },
        { say: `One surprise: with no order number on the page, it wrote \`PO-1234\`, on all ${like.noOrder} such pages.\nThat came from our instructions. So use no example that could pass as a value.`, pic: `A read with PO-1234 in order_number. Next to it, the line of the instructions with PO-1234 as the example, and a page with no order number.`, panel: scene("fieldsMissing", 5) },
      ],
    },
    {
      id: "sample", kind: "show", title: "Check some of the accepted",
      keep: "A person checks a random part of the accepted invoices. 0 wrong of 100 still allows up to about 3 in 100.",
      beats: [
        { say: "So some accepted invoices are wrong, and no check says which.\nTo know how many, a person must also look at some that passed.", pic: "The pile of accepted invoices, and a person next to it.", panel: scene("fieldsSample", 0) },
        { say: "Take a random part of the accepted ones: let chance pick them, not you.\nThen they are like the rest. This part is your sample.", pic: "Some invoices are picked from all over the accepted pile, and go to the person.", panel: scene("fieldsSample", 1) },
        { say: "Say a person checks 100 and finds none wrong. Is every other one right?\nNo. With 95% confidence, up to about 3 in 100 can still be wrong.", pic: "100 checked invoices, none wrong. Next to them, the rest of the pile, with: up to about 3 in 100 wrong.", panel: scene("fieldsSample", 2) },
        { say: "This is the [[rule-of-three|rule of three]]. When none of n checked is wrong, up to about 3 ÷ n can still be.\nHere that is 3 ÷ 100.", pic: "None wrong of n checked, so up to about 3 ÷ n can still be wrong. With n = 100, that is 3 in 100.", panel: scene("fieldsSample", 3) },
        { say: "When the sample shows more wrong ones than you can accept, make the checks stricter.\nAlso check the first few invoices of each new supplier.", pic: "A sample with several wrong ones, and an arrow back to the checks. A new supplier’s first invoices go to a person.", panel: scene("fieldsSample", 4) },
      ],
    },
    {
      id: "asksample", kind: "choice",
      ask: "A person checks 30 accepted invoices and finds none wrong. A teammate writes “no errors” in the report. What do you write?",
      options: ["None wrong, as the 30 were picked by chance", "Up to about 10 in 100 may still be wrong", "Up to about 3 in 100 may still be wrong"], ok: 1,
      miss: {
        0: "A random pick makes the sample fair. It does not show the invoices that nobody saw.",
        2: "That is the limit after 100 checks. With 30, you know less.",
      },
      hint: "Put the number that was checked into 3 ÷ n.",
      then: ["3 ÷ 30 is 10 in 100, with 95% confidence. To promise less, check more."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Read, check the sums, ask your own data, and send the doubtful ones to a person. Check a random part of the rest.",
      beats: [
        { say: "A supplier’s invoice comes in.\nThe model reads a picture of the page, and fills the schema.", pic: "One box: the invoice goes to the model, which gives a row of fields.", panel: scene("fieldsWhole", 0) },
        { say: "Code checks the sums.\nNo model is needed for that.", pic: "A second box after the fields: the three sums.", panel: scene("fieldsWhole", 1) },
        { say: "Then code asks your own data.\nIs the supplier known, and does the number fit?", pic: "A third box: your suppliers, your orders and the form of their numbers.", panel: scene("fieldsWhole", 2) },
        { say: "When all pass, the invoice is booked.\nWhen one fails, a person looks at the page.", pic: "Two ways out of the checks: to the books, and to a person.", panel: scene("fieldsWhole", 3) },
        { say: "A person also checks a sample of the booked ones.\nSo you know how many wrong ones can still be inside.", pic: "From the books, a random sample goes to a person.", panel: scene("fieldsWhole", 4) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can turn invoices into fields, find doubtful ones, and say what the checks miss.\nNext, you look at templates, work by hand, test a second read, and build the checks." },
    {
      id: "why", kind: "show", title: "Why not a template?",
      keep: "A template needs work for each layout. A model needs none, and the page still changes what it reads.",
      beats: [
        { say: "Why ask a model at all? The older way is a template for each supplier: where each value stands, or which pattern finds it.\nA new layout needs a new template.", pic: "A page with frames where the number, date and total stand. On a page with another layout, each frame is in the wrong place.", panel: scene("fieldsWhy", 0) },
        { say: "Services read invoices too: Amazon Textract, Azure Document Intelligence and Google Document AI.\nDocling is a free tool that runs on your own machine.", pic: "Four names in two groups. Services: Amazon Textract, Azure Document Intelligence, Google Document AI. On your machine: Docling.", panel: scene("fieldsWhy", 1) },
        { say: `A model needs no template. The page still matters:\non one of our layouts, it got only ${worstLayout.allRight} of ${worstLayout.n} invoices right.`, pic: `Six layouts, one of them marked: ${worstLayout.allRight} of ${worstLayout.n} invoices all right.`, panel: scene("fieldsWhy", 2) },
        { say: `That layout writes number and date in one heading, as in “Invoice ${worstLayout.example}”.\nOn ${worstLayout.dateInNumber} of the ${worstLayout.n}, the model wrote all of it as the number. Your form question catches this.`, pic: `The heading “Invoice ${worstLayout.example}”, and the read with “${worstLayout.example}” as invoice number. A cross from the form question.`, panel: scene("fieldsWhy", 3) },
      ],
    },
    {
      id: "form", kind: "show", title: "One form first",
      keep: "Before you compare or add, bring each value into one form, and count money in whole cents.",
      beats: [
        { say: "Before code can compare two values, it must bring both into one form.\nOne page writes `2.337,84`, and another `2,337.84`.", pic: "Two values side by side, 2.337,84 and 2,337.84, with the question: the same?", panel: scene("fieldsForm", 0) },
        { say: "Those are one amount.\nSo code turns money into whole cents: both become 233784.", pic: "Both values lead to 233784.", panel: scene("fieldsForm", 1) },
        { say: "Dates need this too: `Mar 15, 2026` and `2026-03-15` are one day.\nAnd an empty text, or the word `null` in quotes, becomes no value.", pic: "Two dates lead to 2026-03-15. An empty text and the text \"null\" lead to no value.", panel: scene("fieldsForm", 2) },
        { say: "Why cents, and not 2337.84? In Python, `232.64 + 7.76 == 240.40` is `False`.\nA computer stores most decimals a tiny bit off.", pic: "The line 232.64 + 7.76 gives 240.39999999999998, which is not equal to 240.40.", panel: scene("fieldsForm", 3) },
        { say: `We added the right amounts of our ${N} invoices as decimals. On more than ${MORE_THAN}, the sum did not equal the net.\nWhole cents have no such error.`, pic: `${N} invoices with right values. With decimals, more than ${MORE_THAN} nets are called wrong. With cents, none.`, panel: scene("fieldsForm", 4) },
      ],
    },
    {
      id: "askform", kind: "number",
      ask: "Line 1 of an invoice has the amount `1,204.35`, and line 2 has `96,8`. What is the net in whole cents?",
      value: 130115, tolerance: 0, unit: "cents",
      hint: "Which mark stands before the cents? Write each amount as cents first.",
      then: ["`1,204.35` is 120435 cents. `96,8` is 96.80, so 9680. Together they are 130115."],
    },
    {
      id: "groups", kind: "show", title: "Errors come in groups",
      keep: "Errors come in groups, so count right invoices in your test set. Don’t work them out from right values.",
      beats: [
        { say: `The model got ${PER100} of every 100 values right, and only ${image.allRight} of ${N} invoices.\nCan you work out the second number from the first?`, pic: `Two counts: ${PER100} of 100 values, and ${image.allRight} of ${N} invoices, with an arrow and a question mark between them.`, panel: scene("fieldsGroups", 0) },
        { say: `You have multiplied like this before. An invoice is right when all ${VALUES} of its values are.\nSo multiply ${PER100 / 100} by itself ${VALUES} times, which gives about ${IF_ALONE / 100}.`, pic: `${VALUES} boxes for the values of one invoice, each with ${PER100 / 100}, and under them ${PER100 / 100} to the power ${VALUES} ≈ ${IF_ALONE / 100}.`, panel: scene("fieldsGroups", 1) },
        { say: `That gives ${IF_ALONE} of 100 invoices, if the errors are independent: one wrong value says nothing about the others.\nWe counted ${image.allRight}.`, pic: `Two bars of 100 invoices: ${IF_ALONE} right if the errors are independent, and ${image.allRight} counted.`, panel: scene("fieldsGroups", 2) },
        { say: `So the errors come in groups. The model has ${image.wrongValues} wrong values on ${image.wrongInvoices} invoices.\nOn just two invoices sit ${image.worstTwo} of them, and ${NUMBER} is one.`, pic: `The ${image.wrongValues} wrong values as marks on ${image.wrongInvoices} invoices. Two invoices hold ${image.worstTwo} of them, the others mostly one.`, panel: scene("fieldsGroups", 3) },
        { say: "So don’t work out the share of right invoices from the share of right values.\nCount whole invoices in your own test set.", pic: "A test set of invoices, each marked as right or wrong as a whole, and one count.", panel: scene("fieldsGroups", 4) },
      ],
    },
    {
      id: "askgroups", kind: "choice",
      ask: "A new model gets 99 of 100 values right, and your old one 97. On your 100 test invoices, the new one has one wrong value on each of 16, and the old one four on each of 12. Your checks find each. Which lets more be booked with no person?",
      options: ["The new one, as it gets more values right", "The old one, as fewer of its invoices are wrong", "Both, as your checks find each wrong one"], ok: 1,
      miss: {
        0: "A value is not booked alone. An invoice is, and the new one has 16 wrong ones.",
        2: "The checks find them all, and then 16 or 12 invoices wait for a person.",
      },
      hint: "Count the invoices that wait for a person.",
      then: ["The old one: 12 invoices wait for a person, and not 16, although it gets fewer values right."],
    },
    {
      id: "page", kind: "show", title: "When the page is wrong",
      keep: "A model should copy a wrong sum, so that a sum check can find it.",
      beats: [
        { say: `One more kind of trouble: the page itself can be wrong.\nWe printed a wrong total or net on ${sets.wrong} of our ${N} invoices, and on ${wrongSum.n - sets.wrong} more.`, pic: `A sheet with a total that does not fit its lines. ${wrongSum.n} invoices like this: ${sets.wrong} of the ${N}, and ${wrongSum.n - sets.wrong} more.`, panel: scene("fieldsPage", 0) },
        { say: "For a check, you want what stands on the page, and not what should stand there.\nSo the instructions say: copy it, also when a sum looks wrong.", pic: "The last sentence of the instructions: Copy a value as it is printed, also when a sum looks wrong.", panel: scene("fieldsPage", 1) },
      ],
    },
    {
      id: "guesscopy", kind: "choice", guess: true,
      ask: `Of these ${wrongSum.n} invoices, on how many did the model write the right sum, and not the printed one?`,
      options: ["On none, as it was told to copy", `On ${wrongSum.repaired.length} of the ${wrongSum.n}`, `On 20 of the ${wrongSum.n}`], ok: 1,
      miss: {},
      hint: "The model reads the lines too, and a model can add.",
      then: [`On ${wrongSum.repaired.length}. On the other ${wrongSum.copied}, it copied the wrong sum.`],
    },
    {
      id: "repair", kind: "show", title: "A repair that hides the fault",
      keep: "A model mostly copies a wrong sum, and a sum check finds it. Sometimes it writes the right sum, and hides the fault.",
      beats: [
        { say: `Copying is what you want here. The page’s sums do not fit, so a sum check fails.\nIt did on all ${wrongSum.copiedFlagged}, and a person sees the bad invoice.`, pic: `${wrongSum.copied} invoices with a copied wrong sum, each with a cross from the sum check, on the way to a person.`, panel: scene("fieldsPage", 2) },
        { say: `Here is one of the other ${wrongSum.repaired.length}. The page says EUR ${PRINTED_TOTAL}.\nIts lines and tax give ${RIGHT_TOTAL}.`, pic: `A sheet with the printed total ${PRINTED_TOTAL}. Next to it, the sum of its lines and tax: ${RIGHT_TOTAL}.`, panel: scene("fieldsPage", 3) },
        { say: `The model wrote ${RIGHT_TOTAL}. Now every sum in its read fits.\nIt “repaired” the supplier’s mistake, and the check passes.`, pic: `The read of the model has the total ${RIGHT_TOTAL}, with a check mark for each sum. The page still says ${PRINTED_TOTAL}.`, panel: scene("fieldsPage", 4) },
        { say: "Then nobody learns that the invoice is wrong.\nYour books hold an amount that the page does not show.", pic: `The books hold ${RIGHT_TOTAL}, and the page shows ${PRINTED_TOTAL}. A mark shows that the two differ.`, panel: scene("fieldsPage", 5) },
      ],
    },
    {
      id: "second", kind: "show", title: "Does a second read help?",
      keep: "A second read sounds like a strong check: stop the invoice when the two reads differ. Count what it stops.",
      beats: [
        { say: "One more check sounds good: read each invoice a second time, by another way.\nWhen the two reads differ, send the invoice to a person.", pic: "One invoice, two ways to a row of fields. Where the two rows differ, an arrow goes to a person.", panel: scene("fieldsSecond", 0) },
        { say: "The other way: take out the text with parsing or OCR, and give the text to the same model.\nThis is the text read. The one from the picture is the image read.", pic: "Image read: the picture of the page goes to the model. Text read: parsing or OCR makes text, and the text goes to the model.", panel: scene("fieldsSecond", 1) },
        { say: `On ${NUMBER}, you can see it work: line 1 has quantity ${WROTE.quantity} in the image read, and ${READ_AGAIN.quantity} in the text read.\nThe sums stop this one already.`, pic: `Line 1 twice. Image read: quantity ${WROTE.quantity}, marked as wrong. Text read: quantity ${READ_AGAIN.quantity}. The two differ.`, panel: scene("fieldsSecond", 2) },
      ],
    },
    {
      id: "guesssecond", kind: "choice", guess: true,
      ask: `${A.afterSums.n} invoices passed the sums, and ${A.afterSums.wrong} of them are wrong. The second read stops ${A.second.n} of the ${A.afterSums.n}. How many of the ${A.afterSums.wrong} are among them?`,
      options: [`All ${A.afterSums.wrong} of them`, `${A.second.wrong} of the ${A.afterSums.wrong}`, `Only 4 of the ${A.afterSums.wrong}`], ok: 1,
      miss: {},
      hint: "The text read comes from the same model, and it can be wrong too.",
      then: [`${A.second.wrong}. It stops ${A.second.n} invoices, and finds ${A.second.wrong} of the ${A.afterSums.wrong} wrong ones.`],
    },
    {
      id: "chance", kind: "show", title: "Is that good?",
      keep: "For each new check, count the wrong ones and the right ones that it stops. Compare with a pick by chance.",
      beats: [
        { say: `It sounds good. But pick ${A.second.n} of the ${A.afterSums.n} by chance.\nThat pick holds about ${A.second.n} × ${A.afterSums.wrong} ÷ ${A.afterSums.n}, or ${A.second.byChance}, wrong ones too.`, pic: `Two picks of ${A.second.n} from the ${A.afterSums.n}: the second read finds ${A.second.wrong} wrong ones, and a pick by chance about ${A.second.byChance}.`, panel: scene("fieldsSecond", 3) },
        { say: `So the second read found no more than chance would. And it stopped ${A.second.right} of the ${A.afterSums.right} right invoices.\nOn the 100 new invoices, it stopped ${B.second.n} again: ${B.second.wrong} wrong ones, and chance gives about ${B.second.byChance}.`, pic: `Of the ${A.afterSums.right} right invoices, ${A.second.right} are stopped. New invoices: ${B.second.n} stopped, ${B.second.wrong} wrong, by chance about ${B.second.byChance}, and ${B.second.right} of ${B.afterSums.right} right ones.`, panel: scene("fieldsSecond", 4) },
        { say: `Why? The text read got only ${text.allRight} of the ${N} invoices right, so it differs almost everywhere.\nTo help, it must be right where the first read is wrong, and agree where that one is right.`, pic: `Two counts of invoices all right: ${image.allRight} of ${N} for the image read, and ${text.allRight} for the text read.`, panel: scene("fieldsSecond", 5) },
        { say: `The same read once more is weak too.\nRun again at temperature 1, the text read repeated ${again.same} of its ${again.wrongValues} wrong values.`, pic: `The text read, once at temperature 0 and once at temperature 1. ${again.same} of the ${again.wrongValues} wrong values of the first run appear in the second too.`, panel: scene("fieldsSecond", 6) },
        { say: "So count, for each new check, the wrong ones that it stops, and the right ones.\nLike the sign test, this asks whether chance could do the same.", pic: "A small table for one check: wrong ones stopped, right ones stopped, and the same count for a pick by chance.", panel: scene("fieldsSecond", 7) },
      ],
    },
    {
      id: "askchance", kind: "number",
      ask: "A new check stops 40 of 100 accepted invoices. 20 of the 100 are wrong. How many wrong ones would a pick of 40 by chance hold?",
      value: 8, tolerance: 0,
      hint: "The pick takes 40 of every 100, and it does the same with the wrong ones.",
      then: ["40 of 100 is 4 in 10, and 4 in 10 of 20 is 8. A check must stop clearly more wrong ones than 8."],
    },
    {
      id: "score", kind: "show", title: "The model says “high”",
      keep: "In our test, the model’s “high” was no sign. Test a score on your own invoices before you set a threshold.",
      beats: [
        { say: `Can the model say which reads to doubt? Our schema asks it for \`confidence\`, “high” or “low”.\nIt said “high” on all ${confidence.high}, also on the ${confidence.highOnWrong} with a wrong value.`, pic: `${N} reads, each marked high. ${confidence.highOnWrong} of them are wrong.`, panel: scene("fieldsScore", 0) },
        { say: "A document service gives a number instead. Textract’s runs from 0 to 100.\nCode accepts what scores above a limit, the [[threshold|threshold]].", pic: "Values on a line from 0 to 100, with a mark for the threshold. Values above it are accepted, the others go to a person.", panel: scene("fieldsScore", 1) },
        { say: "AWS itself writes that a high score does not prove that a value is right.\nSo test it on invoices that you know, and count the wrong ones above your threshold.", pic: "Scores of values whose truth is known. Some wrong values stand above the threshold, and are marked.", panel: scene("fieldsScore", 2) },
      ],
    },
    {
      id: "askscore", kind: "number",
      ask: "You test a service on 200 invoices that you know. 150 pass your threshold, and 6 of these are wrong. Of 10,000 invoices like these, how many wrong ones do you book?",
      value: 300, tolerance: 0,
      hint: "First find how many of the 10,000 pass.",
      then: ["150 of 200 pass, so 7,500 of 10,000. Of these, 6 in 150 are wrong, which is 300. A high score still lets wrong ones through."],
    },
    {
      id: "cost", kind: "show", title: "What it costs",
      keep: "A picture costs more tokens than its text. A batch API costs less for work that can wait.",
      beats: [
        { say: `A picture is input too, counted in [[input-output-tokens|tokens]].\nFor ${NUMBER}, the request is ${count(tokens.image)} tokens with the picture, and ${count(tokens.text)} with the text.`, pic: `Two bars of input tokens for the invoice ${NUMBER}: ${count(tokens.image)} with the picture, and ${count(tokens.text)} with the text.`, panel: scene("fieldsCost", 0) },
        { say: "An invoice need not be booked at once. For work that can wait, there is the [[batch-api|batch API]].\nYou send all requests together, and pay half.", pic: "Many requests go in one batch. Its price is half the price of single calls.", panel: scene("fieldsCost", 1) },
        { say: "In December 2026, Anthropic and OpenAI give a batch up to 24 hours, and answers come in any order.\nSo give each request the invoice’s own id.", pic: "Requests with ids in one order, and their answers in another order. Each answer finds its invoice by the id.", panel: scene("fieldsCost", 2) },
      ],
    },
    {
      id: "people", kind: "show", title: "How many must people check?",
      keep: "Choose checks by what a wrong booking and a check by a person cost. Show people the page before the model’s value.",
      beats: [
        { say: `Each check sends more to people. Here the sums sent ${A.sums.n} of ${N}, and your data ${A.own.n} more.\nA check pays when the wrong bookings that it stops cost more than the people’s time.`, pic: `Two steps of work for people: ${A.sums.n} invoices for the sums, ${A.own.n} more for your data. Next to each, the wrong bookings that it stops.`, panel: scene("fieldsPeople", 0) },
        { say: "People follow what a machine suggests, also when it is wrong. This is automation bias.\nTeaching people about it does not stop it.", pic: "A person looks at a value that the model filled in, and accepts it. The page shows another value.", panel: scene("fieldsPeople", 1) },
        { say: "So show the page first, and let the person read the value there.\nOnly then show the model’s value.", pic: "Two screens in order. First the page, with a box for the value. Then the value of the model next to what the person read.", panel: scene("fieldsPeople", 2) },
      ],
    },
    {
      id: "askrule", kind: "number",
      ask: "Say a check by a person costs 1 euro, and a wrong booking 5 euros. With setup A, people check 200 invoices and 60 wrong ones get booked. With setup B, they check 600 and 10 get booked. What does the cheaper setup cost?",
      value: 500, tolerance: 0, unit: "euros",
      hint: "For each setup, add what the checks cost and what the wrong bookings cost.",
      then: ["A costs 200 + 60 × 5 = 500 euros, and B costs 600 + 10 × 5 = 650. Here, the setup that books more wrong ones is cheaper."],
    },
    {
      id: "build", kind: "build", title: "Build the checks of an invoice", keep: "You wrote the sum check, the check against your own data, the decision and the limit of a sample.",
      task: [
        "`adds_up(lines, net, tax, total)` is true when each line, the net and the total fit. `known(supplier, number)` is true when your own data fits them.",
        "`decide(read)` gives `\"accept\"` or `\"person\"`. `at_most(wrong, checked)` gives the largest share that can still be wrong.",
      ],
      given: GIVEN,
      data: ["invoice_reads"],
      parts: [
        {
          title: "Does it add up",
          say: "All money is in whole cents, so 12.50 euros is 1250. Each line holds a quantity, a unit price and an amount. The loop checks each line, and adds up the amounts. Two checks are left: the lines against `net`, and `net` plus `tax` against `total`. When does the invoice add up?",
          code: "def adds_up(lines, net, tax, total):\n    lines_sum = 0\n    for quantity, price, amount in lines:\n        if quantity * price != amount:\n            return False\n        lines_sum = lines_sum + amount\n    return ___\n",
          fill: ["lines_sum == net and net + tax == total"],
          python: [
            { code: "for quantity, price, amount in lines:", means: "This runs the lines below once for each line of the invoice, and names its three numbers." },
            { code: "!=", means: "`!=` asks whether two things differ, and `==` asks whether they are equal." },
          ],
          tests: [
            { why: "Two lines, 25 and 5 euros: net 30, tax 5.70, total 35.70", call: "adds_up([(2, 1250, 2500), (1, 500, 500)], 3000, 570, 3570)", want: "True" },
            { why: "The total is off", call: "adds_up([(2, 1250, 2500), (1, 500, 500)], 3000, 570, 3750)", want: "False" },
            { why: "The net does not fit the lines, and the total fits the net", call: "adds_up([(2, 1250, 2500), (1, 500, 500)], 3100, 589, 3689)", want: "False" },
            { why: "The net is wrong, and the total fits the lines", call: "adds_up([(2, 1250, 2500), (1, 500, 500)], 3100, 570, 3570)", want: "False" },
            { why: "One line is wrong", call: "adds_up([(2, 1250, 2600)], 2600, 494, 3094)", want: "False" },
          ],
          hint: "Two checks must both hold. `and` is true only when both sides are true.",
        },
        {
          title: "Ask your own data",
          say: "`SUPPLIERS` is the shop’s list: each supplier with the two letters of its invoice numbers. Both values come in their plain form. `has_form(number, letters)` is ready. It is true for those letters, a hyphen and five digits. An order number, such as PO-9102, has no supplier’s letters. When does the number of a listed supplier fit?",
          code: "def known(supplier, number):\n    if supplier not in SUPPLIERS:\n        return False\n    return ___\n",
          fill: ["has_form(number, SUPPLIERS[supplier])"],
          python: [
            { code: "supplier not in SUPPLIERS", means: "This is true when the list has no such supplier." },
            { code: "SUPPLIERS[supplier]", means: "This gives the two letters of this supplier." },
          ],
          tests: [
            { why: "A number in the supplier’s form", call: "known('brightwellfixings', 'BF-65192')", want: "True" },
            { why: "Another supplier in its own form", call: "known('nordholmtimber', 'NT-83747')", want: "True" },
            { why: "One of our order numbers", call: "known('brightwellfixings', 'PO-9102')", want: "False" },
            { why: "The letters of another supplier", call: "known('nordholmtimber', 'BF-65192')", want: "False" },
            { why: "The buyer is no supplier", call: "known('deskly', 'BF-65192')", want: "False" },
            { why: "The number with the date behind it", call: "known('atelierverreclair', 'AV-97764OF2026-02-16')", want: "False" },
          ],
          hint: "`has_form` needs two things: the number, and the letters of this supplier from the list.",
        },
        {
          title: "Accept, or a person",
          say: "Now the signs come together. `formed` puts a read into one form. With a value that is `null`, the invoice goes to a person at once. `broken` is true when a check of the sums fails. `strange` is true when your own data does not fit. When does a person look?",
          code: "def decide(read):\n    one = formed(read)\n    if has_null(one):\n        return \"person\"\n    broken = not adds_up(one[\"lines\"], one[\"net\"], one[\"tax\"], one[\"total\"])\n    strange = not known(one[\"supplier\"], one[\"number\"])\n    if ___:\n        return \"person\"\n    return \"accept\"\n",
          fill: ["broken or strange"],
          python: [{ code: "not known(one[\"supplier\"], one[\"number\"])", means: "`not` turns True into False, and False into True." }],
          tests: [
            { why: "The sums fit, and the number fits the supplier", call: `decide(${invoice()})`, want: "'accept'" },
            { why: "A total that does not fit", call: `decide(${invoice({ total: "37.50" })})`, want: "'person'" },
            { why: "The sums fit, and the number is one of our order numbers", call: `decide(${invoice({ number: "PO-9102" })})`, want: "'person'" },
            { why: "Both signs at once", call: `decide(${invoice({ number: "PO-9102", total: "37.50" })})`, want: "'person'" },
            { why: "No invoice number", call: `decide(${invoice({ number: null })})`, want: "'person'" },
          ],
          hint: "One sign is enough. `or` is true when one side or both are true.",
        },
        {
          title: "What the sample allows",
          say: "A person checks `checked` accepted invoices, picked by chance, and finds `wrong` wrong ones. With none checked, you know nothing, so the answer is `None`. With some wrong ones, a ready function, `upper`, calculates the limit with a longer formula. With none wrong, you use the rule of three. What share can still be wrong?",
          code: "def at_most(wrong, checked):\n    if checked == 0:\n        return None\n    if wrong == 0:\n        share = ___\n    else:\n        share = upper(wrong, checked)\n    return min(1, share)\n",
          fill: ["3 / checked"],
          python: [
            { code: "return None", means: "`None` is Python’s word for no value. The function stops here." },
            { code: "min(1, share)", means: "`min` takes the smaller of the two, as a share can’t pass 1." },
          ],
          tests: [
            { why: "None wrong of 100: up to 3 in 100", call: "at_most(0, 100)", want: "0.03" },
            { why: "None wrong of 30: up to 10 in 100", call: "at_most(0, 30)", want: "0.1" },
            { why: "3 wrong of 100 allow about 8 in 100", call: "round(at_most(3, 100), 3)", want: "0.085" },
            { why: "Nobody checked anything", call: "at_most(0, 0)", want: "None" },
            { why: "One check says almost nothing", call: "at_most(0, 1)", want: "1" },
          ],
          hint: "The rule of three: 3 divided by the number that you checked.",
        },
      ],
      play: `report("your checks", [decide(row["image"]) for row in invoice_reads])
report("sums and a second read", [second_read(row["image"], row["text"]) for row in invoice_reads])

accepted = [row for row in invoice_reads if decide(row["image"]) == "accept"]
sample = random.Random(1).sample(accepted, min(20, len(accepted)))
found = sum(differ(row["image"], row["paper"]) != [] for row in sample)
print("a person checks", len(sample), "accepted ones and finds", found, "wrong")
limit = at_most(found, len(sample))
if limit is not None:
    print("of accepted invoices like these, up to", round(100 * limit), "in 100 can be wrong")`,
      tries: {
        say: "Try a line of your own. A press puts the line last and runs it.",
        lines: [
          { name: "three payments as decimals", code: "print(0.1 + 0.2, 0.1 + 0.2 == 0.3)" },
          { name: "the same in cents", code: "print(10 + 20, 10 + 20 == 30)" },
          { name: "the order number", code: "row = [r for r in invoice_reads if r[\"id\"] == \"m01\"][0]\nprint(row[\"image\"][\"number\"], decide(row[\"image\"]))" },
          { name: "one that still gets through", code: "row = [r for r in invoice_reads if r[\"id\"] == \"m02\"][0]\nprint(row[\"image\"][\"date\"], row[\"paper\"][\"date\"], decide(row[\"image\"]))" },
        ],
      },
      starter: "def adds_up(lines, net, tax, total):\n    # True when each line, the net and the total fit\n    return True\n\ndef known(supplier, number):\n    # True when the number fits a supplier on the list\n    return True\n\ndef decide(read):\n    # \"accept\" or \"person\"\n    return \"accept\"\n\ndef at_most(wrong, checked):\n    # the largest share that can still be wrong\n    return 0\n",
      tests: [
        { why: "Two lines, net, tax and total all fit", call: "adds_up([(2, 1250, 2500), (1, 500, 500)], 3000, 570, 3570)", want: "True" },
        { why: "The net does not fit the lines", call: "adds_up([(2, 1250, 2500), (1, 500, 500)], 3100, 589, 3689)", want: "False" },
        { why: "A number in the supplier’s form", call: "known('brightwellfixings', 'BF-65192')", want: "True" },
        { why: "The letters of another supplier", call: "known('nordholmtimber', 'BF-65192')", want: "False" },
        { why: "All fits", call: `decide(${invoice()})`, want: "'accept'" },
        { why: "A total that does not fit", call: `decide(${invoice({ total: "37.50" })})`, want: "'person'" },
        { why: "One of our order numbers", call: `decide(${invoice({ number: "PO-9102" })})`, want: "'person'" },
        { why: "None wrong of 100: up to 3 in 100", call: "at_most(0, 100)", want: "0.03" },
        { why: "One check says almost nothing", call: "at_most(0, 1)", want: "1" },
      ],
      hints: [
        "An invoice adds up when the net and the total both fit. A person looks when one sign is there.",
        "Ask `has_form` with the letters of the supplier. With none wrong, divide 3 by the number checked.",
        "`lines_sum == net and net + tax == total`, `has_form(number, SUPPLIERS[supplier])`, `broken or strange` and `3 / checked`.",
      ],
      solution: "def adds_up(lines, net, tax, total):\n    lines_sum = 0\n    for quantity, price, amount in lines:\n        if quantity * price != amount:\n            return False\n        lines_sum = lines_sum + amount\n    return lines_sum == net and net + tax == total\n\ndef known(supplier, number):\n    if supplier not in SUPPLIERS:\n        return False\n    return has_form(number, SUPPLIERS[supplier])\n\ndef decide(read):\n    one = formed(read)\n    if has_null(one):\n        return \"person\"\n    broken = not adds_up(one[\"lines\"], one[\"net\"], one[\"tax\"], one[\"total\"])\n    strange = not known(one[\"supplier\"], one[\"number\"])\n    if broken or strange:\n        return \"person\"\n    return \"accept\"\n\ndef at_most(wrong, checked):\n    if checked == 0:\n        return None\n    if wrong == 0:\n        share = 3 / checked\n    else:\n        share = upper(wrong, checked)\n    return min(1, share)\n",
      then: [
        `Your checks send ${A.sums.n + A.own.n} of the ${N} to a person, and ${A.accepted.wrong} of the ${A.accepted.n} accepted are wrong. Of those sent, ${A.sums.faultyPage} were read right, from a page with a wrong sum.`,
        `The sums and a second read send ${A.second.sent.n}, and leave ${A.second.accepted.wrong} wrong. That is ${A.second.sent.n - A.sums.n - A.own.n} more invoices for people, for ${A.accepted.wrong - A.second.accepted.wrong} wrong booking fewer.`,
      ],
    },
  ],
  links: [
    { title: "Interpret and improve accuracy and confidence scores", from: "Microsoft Learn", url: "https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/concept/accuracy-confidence", type: "Docs", level: "Easy", length: "10 min", why: "What a confidence score of a service says, next to its accuracy.", part: "“Confidence scores”, and the table under “Interpret accuracy and confidence scores for custom models”", ask: "What can it mean when accuracy is high and confidence is low?" },
    { title: "Confidence score best practice", from: "AWS docs", url: "https://docs.aws.amazon.com/textract/latest/dg/insights-confidence-score-best-practice.html", type: "Docs", level: "Easy", length: "5 min", why: "What a score means, and how to choose a threshold.", part: "“What the score means” and “Choosing a confidence threshold”", ask: "Who decides the threshold?" },
    { title: "Batch processing", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing", type: "Docs", level: "Medium", length: "10 min", why: "A batch API in full, with its limits.", part: "The start and “Retrieving batch results”", ask: "Why do you need a `custom_id`?" },
    { title: "invoice2data", from: "invoice-x", url: "https://github.com/invoice-x/invoice2data", type: "Docs", level: "Easy", length: "5 min", why: "The older way, with templates, as a tool that you can run.", part: "In the README, the list after “With the flexible template system you can”", ask: "What do you change when a supplier moves the total?" },
  ],
  sources: [
    { title: "Confidence scores in Amazon Textract", from: "AWS docs", url: "https://docs.aws.amazon.com/textract/latest/dg/textract-best-practices.html", year: 2026, backs: "A score from 0 to 100 says how likely a value is correct. Below a threshold, a person looks." },
    { title: "Confidence score best practice", from: "AWS docs", url: "https://docs.aws.amazon.com/textract/latest/dg/insights-confidence-score-best-practice.html", year: 2026, backs: "A high score does not prove that a value is correct." },
    { title: "Custom template models", from: "Microsoft Learn", url: "https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/train/custom-template", year: 2026, backs: "A template model loses accuracy when the layout changes." },
    { title: "Batch processing", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing", year: 2026, backs: "Half the price, up to 24 hours, answers in any order, matched by your own id." },
    { title: "Complacency and bias in human use of automation", from: "Parasuraman and Manzey", url: "https://pubmed.ncbi.nlm.nih.gov/21077562/", year: 2010, backs: "People follow a wrong suggestion of a machine, and training does not prevent it." },
  ],
};
