import data from "../../data/fields.json";
import type { Lesson } from "../types";
import { scene } from "./scene";

const { invoices: N, sets, image, text, rules, second, wrongSum, missing, confidence, tokens, orderCheck, supplierCheck, decimals, named, examples } = data;
const { loose, middle, strict } = rules;

const count = (x: number) => x.toLocaleString("en-US");
/** Cents as the invoices of our one example print them: a space for thousands, and a comma before the cents. */
const money = (cents: number) => (cents / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+,)/g, "\u00a0");
const cents = (written: string) => Math.round(Number(written.replace(/\s/g, "").replace(",", ".")) * 100);

/** Of every 100 values, how many the image read got right. */
const PER100 = Math.round((100 * image.valuesRight) / data.values);
const VALUES = Math.round(data.values / N);
/** The share of invoices that is all right, if each value went wrong on its own. */
const IF_ALONE = Math.round(100 * (PER100 / 100) ** VALUES);

/** The invoice of the idea part. */
const ONE = examples.c15;
const NUMBER = ONE.printed.invoice_number;
const LINE = ONE.printed.lines[0]!, WROTE = ONE.image.lines[0]!;
const MODEL_SUM = money(ONE.image.lines.reduce((sum, l) => sum + cents(l.amount), 0));
const NET = money(ONE.printed.net);
const ORDER = examples.m01.image.invoice_number;
const REPAIRED = examples.w05;
const PRINTED_TOTAL = money(REPAIRED.printed.total), RIGHT_TOTAL = money(REPAIRED.right.total);
/** The three layouts in which the text read got no invoice right. */
const NONE_RIGHT = Object.values(text.layouts).filter((l) => l.allRight === 0);
const NONE_OF = NONE_RIGHT.reduce((sum, l) => sum + l.n, 0);

const SENT = strict.sent, WRONG_SENT = strict.sentWrong, FAULTY = strict.sentFaultyPage, FINE = strict.sentFine;
const SILENT = strict.acceptedWrong.length, CAUGHT = orderCheck.caught.length;
const ratio = (rule: typeof loose) => `${rule.acceptedWrong.length} of ${rule.accepted}`;

/** The system prompt as the script sent it. The schema followed it. */
const PROMPT = data.prompt;

/** One read of a small invoice as a Python value: 2 × 12.50 and 1 × 5.00, net 30.00, tax 5.70, total 35.70. */
function invoice(change: { number?: string | null; date?: string; total?: string } = {}) {
  const read = { number: "PH-1", date: "23.11.2026", total: "35.70", ...change };
  const number = read.number === null ? "None" : `'${read.number}'`;
  return `{'supplier': 'Packhaus Olm', 'number': ${number}, 'date': '${read.date}', 'lines': [[2, '12.50', '25.00'], [1, '5.00', '5.00']], 'net': '30.00', 'tax': '5.70', 'total': '${read.total}'}`;
}

const GIVEN = String.raw`import datetime
import random
import re

NOTHING = ("", "null", "none", "n/a")
MONTHS = "january february march april may june july august september october november december".split()

def cents(text):
    # “1.234,50”, “1,234.50” and “1 234,50” are all 123450 cents
    digits = re.sub(r"[^0-9]", "", text)
    if digits == "":
        return None
    decimals = re.search(r"(?:\.|,)([0-9][0-9]?)[^0-9]*$", text)
    return int(digits) * 10 ** (2 - (len(decimals.group(1)) if decimals else 0))

def day(text):
    # “23.11.2026”, “23 Nov 2026” and “Nov 23, 2026” are all the same day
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
                return text
    return text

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

def upper(wrong, checked):
    # the largest share of wrong ones that the sample still allows (95%, Wilson)
    share, z = wrong / checked, 1.96
    middle = share + z * z / (2 * checked)
    half = z * (share * (1 - share) / checked + z * z / (4 * checked * checked)) ** 0.5
    return (middle + half) / (1 + z * z / checked)
`;

export const lesson: Lesson = {
  id: "fields", chapter: "basics", title: "Document extraction", line: "Turn files into rows, and find the doubtful ones", minutes: 33, question: "fields",
  see: "How a model reads invoices into fields, which checks find its mistakes, and which mistakes no check finds.",
  builds: "The checks of an invoice in Python: the sums, two reads, the decision and the sample.",
  steps: [
    {
      id: "task", kind: "show", title: "10,000 invoices",
      keep: "Document extraction turns a file into fields that code can check. A multimodal model can read a picture of the page.",
      beats: [
        { say: "Say Deskly gets 10,000 invoices from its suppliers.\nToday a person types each one into the books.", pic: "A large pile of invoices, and next to it a person who types one of them into a table.", panel: scene("fieldsTask", 0) },
        { say: "Each time, the books need the same fields: supplier, invoice number, date, the lines of goods, net, tax and total.\nTurning a document into such a row is [[document-extraction|document extraction]].", pic: "One invoice as a sheet of paper. Its supplier, number, date, lines, net, tax and total go into one row.", panel: scene("fieldsTask", 1) },
        { say: "An invoice arrives as a PDF or a scan.\nCode can take out its text by [[parsing|parsing]] or [[ocr|OCR]], and a model fills a [[json-schema|schema]] from it.", pic: "A file goes into parsing or OCR. The text goes to a model, which fills a schema with the fields.", panel: scene("fieldsTask", 2) },
        { say: "There is a shorter way. Some models also take a picture as input, here a picture of the page.\nSuch a model is a [[multimodal|multimodal model]].", pic: "A picture of the page goes straight into the model, which fills the same schema.", panel: scene("fieldsTask", 3) },
        { say: "So each invoice goes one way: file, model, fields, and then checks in code.\nWhen the checks pass, it is booked. When one fails, a person looks at it.", pic: "A line of steps: file, model, fields, checks. From the checks, one way goes to the books and one to a person.", panel: scene("fieldsTask", 4) },
        { say: `In our test, we made ${N} invoices with a program: one page each, in ${data.layouts === 6 ? "six" : data.layouts} layouts.\nA small model got each page as a picture, and filled the schema.`, pic: `Six small pages with different layouts, and the number ${N}.`, panel: scene("fieldsTask", 5) },
        { say: `Of these, ${sets.clean} are clean pages and ${sets.scan} are bad scans.\nThe other ${sets.missing + sets.wrong} have a fault on the page: a value is not printed, or a sum is wrong.`, pic: `The ${N} pages in three groups: ${sets.clean} clean, ${sets.scan} bad scans, and ${sets.missing + sets.wrong} with a fault on the page.`, panel: scene("fieldsTask", 6) },
        { say: "With each picture went these instructions and the schema.\nThey ask for a copy of each value, and for `null` when the page does not show one.", pic: `The system prompt in full: “${PROMPT.replace(/\s*\n\s*/g, " ")}” The schema of the fields follows it. Settings: temperature 0, and thinking off.`, panel: { p: "code", text: PROMPT, wrap: true } },
        { say: `Then we compared each value with its page. The model got ${PER100} of every 100 values right.\nOne invoice holds about ${VALUES} values.`, pic: `One invoice with each of its values marked, about ${VALUES}. Next to it, a bar: ${PER100} of every 100 values right.`, panel: scene("fieldsTask", 7) },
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
        { say: `An invoice brings its own check: sums. On each line, quantity × price must give the amount.\nLine 1 says ${LINE.quantity} × ${money(LINE.unit_price)} = ${money(LINE.amount)}.`, pic: `Line 1 of the sheet is marked: ${LINE.quantity} × ${money(LINE.unit_price)} = ${money(LINE.amount)}.`, panel: scene("fieldsSums", 1) },
        { say: "Then the amounts of all lines must give the net, the sum before tax.\nAnd net plus tax must give the total.", pic: `The five amounts add up to the net ${NET}. Net plus tax ${money(ONE.printed.tax)} gives the total ${money(ONE.printed.total)}.`, panel: scene("fieldsSums", 2) },
        { say: `Now, what did the model write? For line 1, it wrote ${WROTE.quantity} × ${WROTE.unit_price} = ${WROTE.amount}.\nThe page says ${LINE.quantity}, and not ${WROTE.quantity}.`, pic: `Next to line 1 of the sheet stands the line of the model: ${WROTE.quantity} × ${WROTE.unit_price} = ${WROTE.amount}. The ${WROTE.quantity} and the ${WROTE.amount} are marked as wrong.`, panel: scene("fieldsSums", 3) },
        { say: `Check the line of the model: ${WROTE.quantity} × ${WROTE.unit_price} is ${WROTE.amount}, so it fits.\nThe model wrote an amount that fits its own wrong quantity.`, pic: `The line of the model, ${WROTE.quantity} × ${WROTE.unit_price} = ${WROTE.amount}, with a check mark for this sum.`, panel: scene("fieldsSums", 4) },
        { say: "All five lines came out like this: each one wrong, and each one fits.\nSo the first check lets the whole table pass.", pic: "All five lines of the model. Each is marked as wrong on the page, and each has a check mark for quantity × price.", panel: scene("fieldsSums", 5) },
        { say: `But it read the net right: ${NET}. Its five amounts add up to only ${MODEL_SUM}.\nThe second check fails, so code knows that something is wrong.`, pic: `The five amounts of the model add up to ${MODEL_SUM}. Next to it, the net ${NET}, and a cross.`, panel: scene("fieldsSums", 6) },
        { say: "So keep all three checks. In our test, each one caught an invoice that the other two let pass.\nThis is [[validation|validation]] again, with sums.", pic: "The three checks, one under the other: each line, the lines against the net, and net plus tax against the total.", panel: scene("fieldsSums", 7) },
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
      id: "two", kind: "show", title: "Read it a second time",
      keep: "Compare with a second read made another way. Fewer wrong invoices get booked, and people check many more.",
      beats: [
        { say: "No sum can see a wrong name or date. What can?\nRead the invoice a second time, by another way, and compare.", pic: `The sheet ${NUMBER} with two ways out of it, both to the same model.`, panel: scene("fieldsTwo", 0) },
        { say: "First take out the text of the page, with parsing or OCR. Then give that text to the same model.\nThis is the text read. The one from the picture is the image read.", pic: "Two ways, with their names. Image read: the picture of the page goes to the model. Text read: parsing or OCR makes text, and the text goes to the model.", panel: scene("fieldsTwo", 1) },
        { say: "Deskly books what the image read says. The text read is only there to compare.\nWhere the two differ, at least one of them is wrong.", pic: "The row of the image read goes toward the books. The row of the text read stands next to it, and each pair of values is compared.", panel: scene("fieldsTwo", 2) },
        { say: `On invoice ${NUMBER}, line 1 has quantity ${WROTE.quantity} in the image read, and ${ONE.text.lines[0]!.quantity} in the text read.\nThe text read has all five lines right.`, pic: `Line 1 twice. Image read: quantity ${WROTE.quantity}, marked as wrong. Text read: quantity ${ONE.text.lines[0]!.quantity}. The two differ.`, panel: scene("fieldsTwo", 3) },
        { say: `But its supplier is ${ONE.text.supplier}, which is the buyer. The image read says ${ONE.image.supplier}, and that is right.\nNeither read is always right.`, pic: `The supplier twice. Image read: ${ONE.image.supplier}. Text read: ${ONE.text.supplier}, marked as wrong.`, panel: scene("fieldsTwo", 4) },
        { say: "So code now has two ways out: accept the invoice, or give it to a person.\nThe second is [[human-review|human review]], also called human in the loop.", pic: "Two piles after the checks: accepted, and human review.", panel: scene("fieldsTwo", 5) },
        { say: `Try two rules on our ${N}. Rule one sends an invoice to a person when a sum fails or a value is \`null\`.\n${loose.sent} go to a person, and ${ratio(loose)} accepted are wrong.`, pic: `Rule one, a sum or null: ${loose.sent} invoices to a person, ${loose.accepted} accepted. Of the accepted, ${loose.acceptedWrong.length} are marked as wrong.`, panel: scene("fieldsTwo", 6) },
        { say: `Rule two also sends it when the two reads differ.\nNow ${SENT} go to a person, and ${ratio(strict)} accepted are wrong.`, pic: `Under rule one, rule two: ${SENT} invoices to a person, ${strict.accepted} accepted. Of the accepted, ${SILENT} are marked as wrong.`, panel: scene("fieldsTwo", 7) },
        { say: `So ${loose.acceptedWrong.length - SILENT} fewer wrong invoices get booked.\nThe price is that people check ${SENT} of ${N}, and not ${loose.sent}.`, pic: `Two changes from rule one to rule two: wrong invoices booked from ${loose.acceptedWrong.length} to ${SILENT}, and invoices to a person from ${loose.sent} to ${SENT}.`, panel: scene("fieldsTwo", 8) },
        { say: `Of the ${SENT}, ${WRONG_SENT} had a wrong value. ${FAULTY} were read right, but their page has a wrong sum.\nThe other ${FINE} were fine: only the text read was wrong.`, pic: `The ${SENT} invoices of rule two in three groups: ${WRONG_SENT} with a wrong value, ${FAULTY} read right from a page with a wrong sum, and ${FINE} that were fine.`, panel: scene("fieldsTwo", 9) },
        { say: `Is the accepted pile cleaner now? We can’t say: ${ratio(loose)} and ${ratio(strict)} are each about 1 in 6.\nWith only ${strict.accepted}, a small difference can be chance.`, pic: `Two bars for the share of wrong ones among the accepted: ${ratio(loose)} under rule one, and ${ratio(strict)} under rule two.`, panel: scene("fieldsTwo", 10) },
      ],
    },
    {
      id: "guessnumber", kind: "choice", guess: true,
      teach: ["Here is another invoice. It prints no invoice number. Near the top stands “Your order " + ORDER + "”.", "The instructions say to write `null` for a value that the invoice does not show."],
      ask: "What do the two reads write as the invoice number?",
      options: ["Both write `null`", `Both write ${ORDER}`, "One writes `null`, so a person looks"], ok: 1,
      miss: {},
      hint: "The field is there in the schema, and the page shows one number that looks like it.",
      then: [`Both wrote ${ORDER}, which is the number of Deskly’s own order. The two reads agree, and all three sums fit.`],
    },
    {
      id: "silent", kind: "show", title: "What no check found",
      keep: "Two reads that agree are no proof. Check what you can against your own data.",
      beats: [
        { say: "So code accepts this invoice, and books a wrong number.\nTwo reads that agree are no proof, because both can make the same mistake.", pic: `The invoice with “Your order ${ORDER}”. Both reads have ${ORDER} as the invoice number, marked as wrong, and the invoice goes to accepted.`, panel: scene("fieldsSilent", 0) },
        { say: `Rule two accepted ${SILENT} wrong invoices, and all ${SILENT} are of this kind: a field is not printed.\nTwo got an order number as invoice number, and two got the date to pay by as the date.`, pic: `The ${SILENT} wrong invoices that were accepted. Two have an order number as the invoice number, and two have the date to pay by as the date of the invoice.`, panel: scene("fieldsSilent", 1) },
        { say: `The instructions asked for \`null\`, in general words. That was not enough.\nOn ${missing.n} invoices with a value not printed, the image read left it empty only ${missing.leftEmpty} times.`, pic: `A bar: ${missing.leftEmpty} of ${missing.n} missing values left empty in the image read. The other ${missing.n - missing.leftEmpty} were filled.`, panel: scene("fieldsSilent", 2) },
        { say: "What can help is your own data, as with a return.\nIs this invoice number one of our order numbers? Then it is not the supplier’s number.", pic: `The number ${ORDER} is looked up in Deskly’s list of orders, and found.`, panel: scene("fieldsSilent", 3) },
        { say: `We tried that check: it finds ${CAUGHT} of the ${SILENT}, and stops no right invoice.\nThe two dates still get through.`, pic: `Of the ${SILENT} accepted wrong invoices, the ${CAUGHT} with an order number are stopped. The two with a wrong date still pass.`, panel: scene("fieldsSilent", 4) },
        { say: `After we saw these mistakes, we wrote a rule that names them, such as “an order number is not the invoice number”.\nOn the same ${missing.n} pages, ${named.leftEmpty} were then left empty, not ${missing.leftEmpty}. So keep your check.`, pic: `The rule, written after we saw the mistakes: “${named.rule}” Left empty on the same ${missing.n} pages: ${missing.leftEmpty} before, ${named.leftEmpty} with the rule.`, panel: scene("fieldsSilent", 5) },
      ],
    },
    {
      id: "sample", kind: "show", title: "Check some of the accepted",
      keep: "A person checks a random part of the accepted invoices. 0 wrong of 100 still allows up to about 3 in 100.",
      beats: [
        { say: "So some accepted invoices are wrong, and no check says which.\nTo know how many, a person must also look at some that passed.", pic: "The pile of accepted invoices, and a person next to it.", panel: scene("fieldsSample", 0) },
        { say: "Take a random part of the accepted ones: let chance pick them, not you.\nThen they are like the rest.", pic: "Some invoices are picked from all over the accepted pile, and go to the person.", panel: scene("fieldsSample", 1) },
        { say: "Say a person checks 100 of them and finds none wrong. Is every other one right?\nNo. Up to about 3 in 100 of them can still be wrong.", pic: "100 checked invoices, none wrong. Next to them, the rest of the pile, with: up to about 3 in 100 wrong.", panel: scene("fieldsSample", 2) },
        { say: "This is the [[rule-of-three|rule of three]]. When none of n checked is wrong, up to about 3 ÷ n can still be.\nHere that is 3 ÷ 100, or 3 in 100.", pic: "The rule: none wrong of n checked, so up to about 3 ÷ n can still be wrong. With n = 100, that is 3 in 100.", panel: scene("fieldsSample", 3) },
        { say: "When the sample shows more wrong ones than you can accept, make the rule stricter.\nThen more invoices go to a person.", pic: "A sample with several wrong ones. An arrow leads back to the rule, which now sends more to a person.", panel: scene("fieldsSample", 4) },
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
      then: ["3 ÷ 30 is 10 in 100. To promise less, check more."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Read twice, check the sums, compare, send the doubtful invoices to a person, and check a sample of the rest.",
      beats: [
        { say: "A supplier’s invoice comes in.\nCode keeps the picture of the page, and also takes out its text.", pic: "One file at the left. From it come a picture of the page and its text.", panel: scene("fieldsWhole", 0) },
        { say: "The model fills the schema twice: once from the picture, and once from the text.", pic: "The model, with the image read and the text read, each as a row of fields.", panel: scene("fieldsWhole", 1) },
        { say: "Code makes the three checks on the image read, and compares the two reads.\nIt also looks up the numbers in your own data.", pic: "Under the two rows, three checks: the sums, the two reads, and your own orders.", panel: scene("fieldsWhole", 2) },
        { say: "When all checks pass, the invoice is booked.\nWhen one fails, a person looks at the page.", pic: "Two ways out of the checks: to the books, and to human review.", panel: scene("fieldsWhole", 3) },
        { say: "A person also checks a random part of the booked ones.\nSo you know how many wrong ones can still be inside.", pic: "From the books, a random sample goes to a person.", panel: scene("fieldsWhole", 4) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You can turn invoices into fields, find doubtful ones, and say what the checks miss.\nNext, you work through the numbers, see where it breaks, and build the checks." },
    {
      id: "why", kind: "show", title: "Why not a template?",
      keep: "A template needs work for each layout. A model needs none, and the page still changes what it reads.",
      beats: [
        { say: "Why ask a model at all? The older way is a template for each supplier.\nIt says where each value stands, or which pattern finds it.", pic: "A page with frames where the number, the date and the total stand, and the name of one supplier.", panel: scene("fieldsWhy", 0) },
        { say: "That works while the page stays the same.\nA new supplier, or a new layout, needs a new template.", pic: "The same frames on a page with another layout. Each frame is in the wrong place.", panel: scene("fieldsWhy", 1) },
        { say: "Services do this job too, such as Amazon Textract, Azure Document Intelligence and Google Document AI.\nDocling is a free tool that runs on your own machine.", pic: "Four names in two groups. Services: Amazon Textract, Azure Document Intelligence, Google Document AI. On your machine: Docling.", panel: scene("fieldsWhy", 2) },
        { say: `A model needs no template. The page still matters:\nin three of our six layouts, the text read got none of ${NONE_OF} invoices right.`, pic: `Six layouts, each with its count of invoices that the text read got all right. Three of them have 0, of ${NONE_OF} invoices together.`, panel: scene("fieldsWhy", 3) },
        { say: `On two of these three, it often took ${ONE.text.supplier}, the buyer, for the supplier.\nIn all, it did that on ${text.buyer} of the ${N} invoices.`, pic: `A page where “${ONE.text.supplier}” stands high up, and is marked as taken for the supplier. ${text.buyer} of ${N} invoices.`, panel: scene("fieldsWhy", 4) },
        { say: "On the third, a column at the side got mixed into the table of the text.\nThen the model took a quantity as the invoice number.", pic: "A page with a side column, and its text, where the lines of the side column stand between the lines of the table. A quantity is marked as the invoice number.", panel: scene("fieldsWhy", 5) },
        { say: `Your own data helps here too: a list of the suppliers that you buy from.\n${ONE.text.supplier} is not on it.`, pic: `A list of suppliers. The name ${ONE.text.supplier} is looked up, and not found.`, panel: scene("fieldsWhy", 6) },
        { say: `In our test, this list marks ${supplierCheck.flagsWrong} of the ${text.wrongInvoices} wrong invoices of the text read.\nIt marks no right one.`, pic: `The ${text.wrongInvoices} wrong invoices of the text read, ${supplierCheck.flagsWrong} of them marked by the list. No right invoice is marked.`, panel: scene("fieldsWhy", 7) },
      ],
    },
    {
      id: "form", kind: "show", title: "One form first",
      keep: "Before you compare or add, bring each value into one form, and count money in whole cents.",
      beats: [
        { say: "Before code can compare two reads, it must bring each value into one form.\nOne read can write `2.337,84`, and another `2,337.84`.", pic: "Two values side by side, 2.337,84 and 2,337.84, with the question: the same?", panel: scene("fieldsForm", 0) },
        { say: "Those are one amount.\nSo code turns money into whole cents: both become 233784.", pic: "Both values lead to 233784.", panel: scene("fieldsForm", 1) },
        { say: "Dates need this too: `Mar 15, 2026` and `2026-03-15` are one day.\nAnd an empty text, or the word `null` in quotes, becomes no value.", pic: "Two dates lead to 2026-03-15. An empty text and the text \"null\" lead to no value.", panel: scene("fieldsForm", 2) },
        { say: "Why cents, and not 2337.84? In Python, `232.64 + 7.76 == 240.40` is `False`.\nA computer stores most decimals a tiny bit off.", pic: "The line 232.64 + 7.76 gives 240.39999999999998, which is not equal to 240.40.", panel: scene("fieldsForm", 3) },
        { say: `We added the right amounts of our ${N} invoices as decimals. On ${decimals.netWrong}, the sum did not equal the net.\nWhole cents have no such error.`, pic: `${N} invoices with right values. With decimals, ${decimals.netWrong} nets are called wrong. With cents, none.`, panel: scene("fieldsForm", 4) },
      ],
    },
    {
      id: "askform", kind: "number",
      ask: "Two lines of an invoice have the amounts `1.204,35` and `96,80` euros. What is the net in whole cents?",
      value: 130115, tolerance: 0, unit: "cents",
      hint: "Write each amount as cents first, and then add.",
      then: ["`1.204,35` is 120435 cents, and `96,80` is 9680. Together they are 130115."],
    },
    {
      id: "groups", kind: "show", title: "Errors come in groups",
      keep: "Errors come in groups, so count right invoices in your test set. Don’t work them out from right values.",
      beats: [
        { say: `The image read got ${PER100} of every 100 values right, and only ${image.allRight} of ${N} invoices.\nCan you work out the second number from the first?`, pic: `Two counts: ${PER100} of 100 values, and ${image.allRight} of ${N} invoices, with an arrow and a question mark between them.`, panel: scene("fieldsGroups", 0) },
        { say: `You have multiplied like this before. An invoice is right when all ${VALUES} of its values are.\nSo multiply ${PER100 / 100} by itself ${VALUES} times, which gives about ${IF_ALONE / 100}.`, pic: `${VALUES} boxes for the values of one invoice, each with ${PER100 / 100}, and under them ${PER100 / 100} to the power ${VALUES} ≈ ${IF_ALONE / 100}.`, panel: scene("fieldsGroups", 1) },
        { say: `That gives ${IF_ALONE} of 100 invoices, if the errors are independent: one wrong value says nothing about the others.\nWe counted ${image.allRight}.`, pic: `Two bars of 100 invoices: ${IF_ALONE} right if the errors are independent, and ${image.allRight} counted.`, panel: scene("fieldsGroups", 2) },
        { say: `So the errors come in groups. The image read has ${image.wrongValues} wrong values on ${image.wrongInvoices} invoices.\nOn just two invoices sit ${image.worstTwo} of them, and ${NUMBER} is one.`, pic: `The ${image.wrongValues} wrong values as marks on ${image.wrongInvoices} invoices. Two invoices hold ${image.worstTwo} of them, the others mostly one.`, panel: scene("fieldsGroups", 3) },
        { say: `In the text read, all ${text.scansWrong} bad scans had a wrong value.\nA hard page spoils many values, and a hard kind of page spoils many invoices.`, pic: `The ${sets.scan} bad scans, each marked as wrong in the text read.`, panel: scene("fieldsGroups", 4) },
        { say: "So don’t work out the share of right invoices from the share of right values.\nCount whole invoices in your own test set.", pic: "A test set of invoices, each marked as right or wrong as a whole, and one count.", panel: scene("fieldsGroups", 5) },
      ],
    },
    {
      id: "askgroups", kind: "choice",
      ask: "A new reader gets 98 of 100 values right, and your old one 97. On your 100 test invoices, the new one reads 70 all right, and the old one 77. Your checks find each wrong invoice. Which gives people less work?",
      options: ["The new one, as it gets more values right", "The old one, as it gets more invoices right", "Either, as 98 and 97 are very close together"], ok: 1,
      miss: {
        0: "A person opens invoices, and not values. The new reader leaves more invoices wrong.",
        2: "The shares of values are close, and the invoices are not: 70 and 77 are all right.",
      },
      hint: "What does a person open: a value or an invoice?",
      then: ["The old one: 23 invoices go to a person, and not 30. Judge a reader on whole invoices."],
    },
    {
      id: "page", kind: "show", title: "When the page is wrong",
      keep: "A reader should copy a wrong sum, so that a sum check can find it.",
      beats: [
        { say: `One more kind of trouble: the page itself can be wrong.\nWe printed a wrong total or net on ${sets.wrong} of our ${N} invoices, and on ${wrongSum.n - sets.wrong} more.`, pic: `A sheet with a total that does not fit its lines. ${wrongSum.n} invoices like this: ${sets.wrong} of the ${N}, and ${wrongSum.n - sets.wrong} more.`, panel: scene("fieldsPage", 0) },
        { say: "For a check, you want what stands on the page, and not what should stand there.\nSo the instructions say: copy it, also when a sum looks wrong.", pic: "The last sentence of the instructions: Copy a value as it is printed, also when a sum looks wrong.", panel: scene("fieldsPage", 1) },
      ],
    },
    {
      id: "guesscopy", kind: "choice", guess: true,
      ask: `Of these ${wrongSum.n} invoices, on how many did the image read write the right sum, and not the printed one?`,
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
        { say: `The image read wrote ${RIGHT_TOTAL}. Now every sum in its read fits.\nThe model “repaired” the supplier’s mistake, and the check passes.`, pic: `The read of the model has the total ${RIGHT_TOTAL}, with a check mark for each sum. The page still says ${PRINTED_TOTAL}.`, panel: scene("fieldsPage", 4) },
        { say: "Then nobody learns that the invoice is wrong.\nYour books hold an amount that the page does not show.", pic: `The books hold ${RIGHT_TOTAL}, and the page shows ${PRINTED_TOTAL}. A mark shows that the two differ.`, panel: scene("fieldsPage", 5) },
        { say: `The text read wrote ${RIGHT_TOTAL} too, so the two totals agree.\nComparing the reads does not show this.`, pic: `Two reads, both with the total ${RIGHT_TOTAL}, and the page with ${PRINTED_TOTAL}.`, panel: scene("fieldsPage", 6) },
        { say: `Did the model copy only because we asked? Without the last three sentences of the instructions, it still copied.\nIt did so on ${wrongSum.copiedWithoutSentence} of the ${wrongSum.n}.`, pic: `The instructions without their last three sentences. Two counts of copied wrong sums: ${wrongSum.copied} of ${wrongSum.n} with them, and ${wrongSum.copiedWithoutSentence} without.`, panel: scene("fieldsPage", 7) },
      ],
    },
    {
      id: "score", kind: "show", title: "The model says “high”",
      keep: "In our test, the model’s “high” was no sign. Test a score on your own invoices before you set a threshold.",
      beats: [
        { say: "Can the model say which reads to doubt?\nOur schema has a field for that: `confidence`, “high” or “low”.", pic: "The schema of the fields, with one more field, confidence, with the values high and low.", panel: scene("fieldsScore", 0) },
        { say: `It said “high” on all ${confidence.high} invoices, also on the ${confidence.highOnWrong} with a wrong value.\nSo in our test, this word told us nothing.`, pic: `${N} reads, each marked high. ${confidence.highOnWrong} of them are wrong.`, panel: scene("fieldsScore", 1) },
        { say: "A document service gives a number instead.\nTextract’s runs from 0 to 100, for how likely a value is to be right.", pic: "Three values of an invoice, each with a number from 0 to 100 next to it.", panel: scene("fieldsScore", 2) },
        { say: "Your code accepts what scores above a limit that you set.\nThis limit is a [[threshold|threshold]].", pic: "Values on a line from 0 to 100, with a mark for the threshold. Values above it are accepted, the others go to a person.", panel: scene("fieldsScore", 3) },
        { say: "AWS itself writes that a high score does not prove that a value is right.\nSo test it on invoices that you know, and count the wrong ones above your threshold.", pic: "Scores of values whose truth is known. Some wrong values stand above the threshold, and are marked.", panel: scene("fieldsScore", 4) },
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
      id: "again", kind: "show", title: "Why another way?",
      keep: "The second read can be the same read once more, or a read made another way.",
      beats: [
        { say: "Why read the second time another way?\nThe easier idea is to run the same read again, with [[sampling|sampling]].", pic: "The same text goes to the same model twice.", panel: scene("fieldsAgain", 0) },
        { say: `We tried both, with the text read as the first one.\nIt had ${second.wrongValues} wrong values.`, pic: `The text read, with ${second.wrongValues} wrong values marked.`, panel: scene("fieldsAgain", 1) },
      ],
    },
    {
      id: "guessagain", kind: "choice", guess: true,
      ask: `The same text went to the model once more, at temperature 1. How many of the ${second.wrongValues} wrong values did it write again?`,
      options: ["About 10", `About ${second.sampled.again - 1}`, "About 210"], ok: 1,
      miss: {},
      hint: "At temperature 1 the model can take another token. How often does it?",
      then: [`It wrote ${second.sampled.again} of the ${second.wrongValues} again. The image read wrote ${second.image.again} of them again.`],
    },
    {
      id: "paths", kind: "show", title: "The same trap twice",
      keep: "A second sample often repeats the same mistake. In our test, a read made another way repeated far fewer.",
      beats: [
        { say: `A second sample reads the same text, so it often falls into the same trap.\nThe text read took ${ONE.text.supplier} for the supplier ${text.buyer} times. The sample did it again on ${second.buyerAgain}.`, pic: `${text.buyer} reads with ${ONE.text.supplier} as the supplier. ${second.buyerAgain} of them are marked: the sample wrote it again.`, panel: scene("fieldsAgain", 2) },
        { say: "The image read gets another input, so it mostly makes other mistakes.\nNow give both pairs one rule: a person looks when a sum fails, a value is `null`, or the reads differ.", pic: "Two pairs: the text read with its second sample, and the text read with the image read. Under both stands the same rule.", panel: scene("fieldsAgain", 3) },
        { say: `With the second sample, ${second.sampled.acceptedWrong} of ${second.sampled.accepted} accepted invoices were wrong.\nWith the image read, ${second.image.acceptedWrong} of ${second.image.accepted} were.`, pic: `Two counts of wrong ones among the accepted: ${second.sampled.acceptedWrong} of ${second.sampled.accepted} with the second sample, and ${second.image.acceptedWrong} of ${second.image.accepted} with the image read.`, panel: scene("fieldsAgain", 4) },
        { say: "One limit: the image read is also the better reader here.\nSo we can’t say how much of this comes from the other way.", pic: `Two counts of invoices all right: ${text.allRight} of ${N} for the text read, and ${image.allRight} for the image read.`, panel: scene("fieldsAgain", 5) },
      ],
    },
    {
      id: "cost", kind: "show", title: "What it costs",
      keep: "A picture costs more tokens than its text. A batch API costs less for work that can wait.",
      beats: [
        { say: `A second read is a second call. And a picture is input too, counted in [[input-output-tokens|tokens]].\nFor ${NUMBER}, the request is ${count(tokens.image)} tokens with the picture, and ${count(tokens.text)} with the text.`, pic: `Two bars of input tokens for the invoice ${NUMBER}: ${count(tokens.image)} with the picture, and ${count(tokens.text)} with the text.`, panel: scene("fieldsCost", 0) },
        { say: "An invoice need not be booked at once. For work that can wait, there is the [[batch-api|batch API]].\nYou send all requests together, and pay half.", pic: "Many requests go in one batch. Its price is half the price of single calls.", panel: scene("fieldsCost", 1) },
        { say: "In December 2026, Anthropic and OpenAI give a batch up to 24 hours, and answers come in any order.\nSo give each request the invoice’s own id.", pic: "Requests with ids in one order, and their answers in another order. Each answer finds its invoice by the id.", panel: scene("fieldsCost", 2) },
      ],
    },
    {
      id: "askcost", kind: "number",
      ask: "Say a request with a picture takes 2,600 input tokens, and one with text 700. You send both for each of 10,000 invoices, as a batch at half price. A million input tokens cost 4 euros at full price. What do you pay for the input?",
      value: 66, tolerance: 0, unit: "euros",
      hint: "Count the tokens of both requests for one invoice first.",
      then: ["(2,600 + 700) × 10,000 is 33 million tokens. That is 132 euros at full price, and 66 in a batch."],
    },
    {
      id: "people", kind: "show", title: "How many must people check?",
      keep: "Choose the rule by what a wrong booking and a check cost. People miss errors too, so let them read the page first.",
      beats: [
        { say: `So which rule should you run?\nHere are three, on our ${N}.`, pic: `A table of three rules. Loose: ${loose.sent} to a person, ${ratio(loose)} accepted wrong. Middle: ${middle.sent} to a person, ${ratio(middle)}. Strict: ${strict.sent} to a person, ${ratio(strict)}.`, panel: { p: "table", title: "", head: ["Rule", "To a person", "Wrong among accepted"], rows: [["Loose", `${loose.sent}`, ratio(loose)], ["Middle", `${middle.sent}`, ratio(middle)], ["Strict", `${strict.sent}`, ratio(strict)]] } },
        { say: "You know the loose one and the strict one: they are rules one and two.\nThe middle one also sends an invoice when a value of the image read is not in the page’s text.", pic: "The three rules as lists of signs. Loose: a sum fails, or a value is null. Middle: and a value is not in the text of the page. Strict: a sum fails, a value is null, or the two reads differ.", panel: scene("fieldsPeople", 0) },
        { say: "Each step sends more to people, and books fewer wrong ones.\nThe cost of a wrong booking and the cost of a check decide which one you run.", pic: "The three rules on a line: more work for people to the right, and fewer wrong bookings.", panel: scene("fieldsPeople", 1) },
        { say: "The person makes mistakes too. In a study of data entry, checking by eye left about 30 times as many errors as typing twice.\nIt was not clearly better than typing once.", pic: "Three ways to enter data: typing once, checking by eye, and typing twice. The first two have far more errors than the third.", panel: scene("fieldsPeople", 2) },
        { say: "People also tend to follow what a machine suggests, also when it is wrong.\nThis is called automation bias, and training does not stop it.", pic: "A person looks at a value that the model filled in, and accepts it. The page shows another value.", panel: scene("fieldsPeople", 3) },
        { say: "So show the page, and let the person read a value there before they see the model’s value.\nThis follows from the two findings. Neither study used invoices.", pic: "Two screens in order. First the page, with a box for the value. Then the value of the model next to what the person read.", panel: scene("fieldsPeople", 4) },
      ],
    },
    {
      id: "askrule", kind: "number",
      ask: "Say a check by a person costs 1 euro, and a wrong booking 5 euros. With rule A, people check 200 invoices and 60 wrong ones get booked. With rule B, they check 600 and 10 get booked. What does the cheaper rule cost?",
      value: 500, tolerance: 0, unit: "euros",
      hint: "For each rule, add what the checks cost and what the wrong bookings cost.",
      then: ["A costs 200 + 60 × 5 = 500 euros, and B costs 600 + 10 × 5 = 650. Here, the rule that books more wrong ones is cheaper."],
    },
    {
      id: "build", kind: "build", title: "Build the checks of an invoice", keep: "You wrote the sum check, the comparison of two reads, the decision and the limit of a sample.",
      task: [
        "`adds_up(lines, net, tax, total)` is true when each line, the net and the total fit. `differ(first, second)` lists the fields in which two reads differ.",
        "`decide(first, second)` gives `\"accept\"` or `\"person\"`. `at_most(wrong, checked)` gives the largest share that can still be wrong.",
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
          title: "Where two reads differ",
          say: "`first` and `second` are the two reads of one invoice: the image read and the text read. One can write “1.234,50”, and the other “1,234.50”. `plain` puts a value into one form, so both become 123450 cents. When does a field belong in the list?",
          code: "def differ(first, second):\n    names = []\n    for name in first:\n        one = plain(name, first[name])\n        two = plain(name, second[name])\n        if ___:\n            names.append(name)\n    return names\n",
          fill: ["one != two"],
          python: [{ code: "names.append(name)", means: "This adds the name to the list of names." }],
          tests: [
            { why: "The same amount, written in two ways", call: "differ({'total': '1.234,50'}, {'total': '1,234.50'})", want: "[]" },
            { why: "The same day, written in two ways", call: "differ({'date': '23.11.2026'}, {'date': 'Nov 23, 2026'})", want: "[]" },
            { why: "One digit differs", call: "differ({'net': '30.00', 'total': '35.70'}, {'net': '30.00', 'total': '35.10'})", want: "['total']" },
            { why: "One read has no number", call: "differ({'number': None}, {'number': 'PH-1'})", want: "['number']" },
          ],
          hint: "Compare the two values in their one form, and not as they were written.",
        },
        {
          title: "Accept, or a person",
          say: "Now the signs come together. `formed` puts the whole first read into one form. With a value that is `null`, the invoice goes to a person at once. `broken` is true when a check of the sums fails. `different` is true when the two reads differ. When does a person look?",
          code: "def decide(first, second):\n    one = formed(first)\n    if has_null(one):\n        return \"person\"\n    broken = not adds_up(one[\"lines\"], one[\"net\"], one[\"tax\"], one[\"total\"])\n    different = len(differ(first, second)) > 0\n    if ___:\n        return \"person\"\n    return \"accept\"\n",
          fill: ["broken or different"],
          python: [{ code: "len(differ(first, second)) > 0", means: "`len` counts the names in the list. More than 0 means that something differs." }],
          tests: [
            { why: "The sums fit and the reads agree", call: `decide(${invoice()}, ${invoice()})`, want: "'accept'" },
            { why: "Both reads copied a total that does not fit", call: `decide(${invoice({ total: "37.50" })}, ${invoice({ total: "37.50" })})`, want: "'person'" },
            { why: "The sums fit, and the reads have two dates", call: `decide(${invoice()}, ${invoice({ date: "28.11.2026" })})`, want: "'person'" },
            { why: "A value is missing in both", call: `decide(${invoice({ number: null })}, ${invoice({ number: null })})`, want: "'person'" },
          ],
          hint: "One sign is enough. `or` is true when one side is true.",
        },
        {
          title: "What the sample allows",
          say: "A person checks `checked` accepted invoices, picked by chance, and finds `wrong` wrong ones. With none checked, you know nothing, so the answer is `None`. With some wrong ones, `upper` does the sum. With none wrong, you use the rule of three. What share can still be wrong?",
          code: "def at_most(wrong, checked):\n    if checked == 0:\n        return None\n    if wrong == 0:\n        return ___\n    return upper(wrong, checked)\n",
          fill: ["3 / checked"],
          python: [{ code: "return None", means: "`None` is Python’s word for no value. The function stops here." }],
          tests: [
            { why: "None wrong of 100: up to 3 in 100", call: "at_most(0, 100)", want: "0.03" },
            { why: "None wrong of 30: up to 10 in 100", call: "at_most(0, 30)", want: "0.1" },
            { why: "3 wrong of 100 allow about 8 in 100", call: "round(at_most(3, 100), 3)", want: "0.085" },
            { why: "Nobody checked anything", call: "at_most(0, 0)", want: "None" },
          ],
          hint: "The rule of three: 3 divided by the number that you checked.",
        },
      ],
      play: `accepted = []
for row in invoice_reads:
    if decide(row["image"], row["text"]) == "accept":
        accepted.append(row)
print(len(invoice_reads), "invoices:", len(accepted), "accepted,", len(invoice_reads) - len(accepted), "to a person")

wrong = [row["id"] for row in accepted if differ(row["image"], row["paper"])]
print("accepted and wrong:", wrong)

sample = random.Random(1).sample(accepted, min(20, len(accepted)))
found = sum(row["id"] in wrong for row in sample)
print("a person checks", len(sample), "of them and finds", found, "wrong")
limit = at_most(found, len(sample))
if limit is not None:
    print("of invoices like these, up to", round(100 * limit), "in 100 can be wrong")`,
      tries: {
        say: "Try a line of your own. A press puts the line last and runs it.",
        lines: [
          { name: "three payments as decimals", code: "print(0.1 + 0.2, 0.1 + 0.2 == 0.3)" },
          { name: "the same in cents", code: "print(10 + 20, 10 + 20 == 30)" },
          { name: "one that went to a person", code: "row = [r for r in invoice_reads if decide(r[\"image\"], r[\"text\"]) == \"person\"][0]\nprint(row[\"id\"], differ(row[\"image\"], row[\"text\"]))" },
          { name: "the order number", code: "row = [r for r in invoice_reads if r[\"id\"] == \"m01\"][0]\nprint(row[\"image\"][\"number\"], row[\"paper\"][\"number\"], decide(row[\"image\"], row[\"text\"]))" },
        ],
      },
      starter: "def adds_up(lines, net, tax, total):\n    # True when each line, the net and the total fit\n    return True\n\ndef differ(first, second):\n    # the names of the fields in which the two reads differ\n    return []\n\ndef decide(first, second):\n    # \"accept\" or \"person\"\n    return \"accept\"\n\ndef at_most(wrong, checked):\n    # the largest share that can still be wrong\n    return 0\n",
      tests: [
        { why: "Two lines, net, tax and total all fit", call: "adds_up([(2, 1250, 2500), (1, 500, 500)], 3000, 570, 3570)", want: "True" },
        { why: "The net does not fit the lines", call: "adds_up([(2, 1250, 2500), (1, 500, 500)], 3100, 589, 3689)", want: "False" },
        { why: "The same amount, written in two ways", call: "differ({'total': '1.234,50'}, {'total': '1,234.50'})", want: "[]" },
        { why: "One digit differs", call: "differ({'net': '30.00', 'total': '35.70'}, {'net': '30.00', 'total': '35.10'})", want: "['total']" },
        { why: "The sums fit and the reads agree", call: `decide(${invoice()}, ${invoice()})`, want: "'accept'" },
        { why: "Both reads copied a total that does not fit", call: `decide(${invoice({ total: "37.50" })}, ${invoice({ total: "37.50" })})`, want: "'person'" },
        { why: "The sums fit, and the reads have two dates", call: `decide(${invoice()}, ${invoice({ date: "28.11.2026" })})`, want: "'person'" },
        { why: "None wrong of 100: up to 3 in 100", call: "at_most(0, 100)", want: "0.03" },
      ],
      hints: [
        "An invoice adds up when the net and the total both fit. A person looks when one sign is there.",
        "Compare the plain forms of two values. With none wrong, divide 3 by the number checked.",
        "`lines_sum == net and net + tax == total`, `one != two`, `broken or different` and `3 / checked`.",
      ],
      solution: "def adds_up(lines, net, tax, total):\n    lines_sum = 0\n    for quantity, price, amount in lines:\n        if quantity * price != amount:\n            return False\n        lines_sum = lines_sum + amount\n    return lines_sum == net and net + tax == total\n\ndef differ(first, second):\n    names = []\n    for name in first:\n        one = plain(name, first[name])\n        two = plain(name, second[name])\n        if one != two:\n            names.append(name)\n    return names\n\ndef decide(first, second):\n    one = formed(first)\n    if has_null(one):\n        return \"person\"\n    broken = not adds_up(one[\"lines\"], one[\"net\"], one[\"tax\"], one[\"total\"])\n    different = len(differ(first, second)) > 0\n    if broken or different:\n        return \"person\"\n    return \"accept\"\n\ndef at_most(wrong, checked):\n    if checked == 0:\n        return None\n    if wrong == 0:\n        return 3 / checked\n    return upper(wrong, checked)\n",
      then: [
        `The run accepts ${strict.accepted} of the ${N}, and ${SILENT} of these are wrong. All ${SILENT} fill a field that the page does not print. Which of your own data could catch them?`,
        `A list of your order numbers finds the ${CAUGHT} with an order number. The two with a wrong date pass, so a person must still check a sample.`,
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
    { title: "Preventing human error", from: "Barchard and Pace", url: "https://doi.org/10.1016/j.chb.2011.04.004", year: 2011, backs: "Checking by eye left far more errors than typing twice, and was not clearly better than typing once." },
    { title: "Complacency and bias in human use of automation", from: "Parasuraman and Manzey", url: "https://pubmed.ncbi.nlm.nih.gov/21077562/", year: 2010, backs: "People follow a wrong suggestion of a machine, and training does not prevent it." },
  ],
};
