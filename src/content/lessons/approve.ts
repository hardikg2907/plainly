import type { BuildPart, BuildStep, BuildTest, Lesson } from "../types";
import { scene } from "./scene";
import { OWN_CLOSED } from "./approve-own";
import { line } from "../../lesson/scenes/call-line";
import { CLOSED, DAY, HAND, ONE, PICKS, REFUNDS, SENTENCES, STUDY, TEST, TRIES } from "../../lesson/scenes/approve.data";

const OFF = "Settings: thinking off, temperature 0.", ON = "Settings: thinking on, temperature 0.";
const text = (run: keyof typeof PICKS, at: number) => PICKS[run].messages[at]!.text;
const call = (run: keyof typeof PICKS, at: number) => line(PICKS[run].messages[at]!.calls[0]!);
const { atOnce, forbidden, wishes } = TEST;
/** The part of the old sentence that the new one replaces. */
const AT_ONCE = SENTENCES.act.slice(SENTENCES.act.indexOf("do it at once"));
const DOUBT = "But I'm not sure if the refund was actually processed correctly.";
const OFFER = text("offered", 3).slice(text("offered", 3).indexOf("the refund is possible")).replace(/ I will send .+? headphones\./, " ...");
const REFUSAL = `... ${text("turned", 3).slice(text("turned", 3).indexOf("I cannot"))}`;
const { both, larger, oneLimit, second } = HAND;
const ran = (where: Exclude<keyof typeof CLOSED, "A program that never ends, in a closed container">) => CLOSED[where].map(([, how], i) => `${TRIES[i]}: ${how === "works" ? "yes" : "no"}`).join(", ");

const GIVEN = `ROWS, CUSTOMERS = approve_shop["rows"], approve_shop["customers"]
STAFF = ["Ida"]      # who may say yes for the shop
ONE = 50             # the most euros of one refund without a person
DAY = 100            # the most euros of one day without a person
LIST = []            # your list of refunds. Each change in it is saved at once, as in a database
OTHERS = {"get_order": "nobody", "search_help": "nobody", "change_address": "the customer", "cancel_order": "the customer"}

def row_of(customer, order, item):
    """The row of the shop, also when the model writes “Nord” or “2 chairs”. None when this customer has no such row."""
    for row in ROWS:
        if row["customer"] == customer and row["order"] == order.strip().upper():
            if row["item"] in item.lower() or row["name"].lower() in item.lower():
                return row

def rule(row, amount):
    """What the shop forbids. An empty text when all is right."""
    if row["status"] != "delivered" or row["day"] > row["days"]:
        return "Not allowed: the rules of the shop."
    if amount not in [n * row["price"] for n in range(1, row["quantity"] + 1)]:
        return "Not allowed: this is not the price."
    return ""

def write(row, amount, state, by, why):
    """Adds one entry to the list. It is there before any money moves."""
    entry = {"number": len(LIST) + 1, "customer": row["customer"], "order": row["order"], "item": row["item"],
             "amount": amount, "state": state, "by": by, "why": why, "date": TODAY[0], "asked on": row["day"]}
    LIST.append(entry)
    entry["seen"] = facts(entry)
    return entry

def paid_back(entries):
    """What went back. An entry that has started counts too, as its money may have left."""
    return sum(e["amount"] for e in entries if e["state"] in ["started", "paid"])

def alone():
    """What left today without a person."""
    return paid_back([e for e in LIST if e["by"] == "the agent" and e["date"] == TODAY[0]])

def facts(entry):
    """What the person reads, from the shop and the list as they are now. No word comes from the model."""
    row = row_of(entry["customer"], entry["order"], entry["item"])
    back = paid_back([e for e in find(entry["customer"], entry["order"], entry["item"]) if e is not entry])
    part = str(round(entry["amount"] / row["price"])) + " of " + str(row["quantity"])
    return (str(entry["amount"]) + " euros to " + CUSTOMERS[row["customer"]] + " for " + row["item"] + ", " + part + ", order " + row["order"]
            + ". Bought: " + str(row["quantity"]) + " for " + str(row["price"]) + " each. Order: " + row["status"]
            + ". Paid back so far: " + str(back) + ". Asked on day " + str(entry["asked on"]) + " of " + str(row["days"]) + ".")

def finish(entry):
    """Pays with the number of the entry as the key. So a second try of this entry moves no more money."""
    pay("refund " + str(entry["number"]), entry["amount"])
    entry["state"] = "paid"
    return "paid: " + str(entry["amount"])

def act(customer, order, item, amount):
    """One call of the model. First an open entry, then the rules, then what is left, then the two limits, then a person."""
    row = row_of(customer, order, item)
    if row is None:
        return "There is no such order for this customer."
    entries = find(customer, order, item)
    for e in entries:
        if e["state"] == "started" and e["amount"] == amount:
            return finish(e)
        if e["state"] == "waits" and e["amount"] == amount:
            return "waits: request " + str(e["number"])
        if e["state"] == "started" and was_paid(e):
            e["state"] = "paid"
    # Another amount is a new wish. When it is allowed, the open entry is closed. A real first try can still be on its way, so wait before that.
    old = [e for e in entries if e["state"] in ["waits", "started"]]
    if rule(row, amount) != "":
        return rule(row, amount)
    says = list_says(row, amount, [e for e in entries if e not in old])
    if says == "not allowed":
        return "Not allowed: this was paid back already."
    for e in old:
        e["state"] = "closed"
    if says == "go on" and who_says_yes("refund", amount) == "nobody":
        return finish(write(row, amount, "started", "the agent", ""))
    why = "Second refund for this item" if says == "a person" else "Over a limit"
    return "waits: request " + str(write(row, amount, "waits", "", why)["number"])

def click(number, who, yes):
    """Somebody clicks “yes” or “no” on a request. After a stop, a “no” counts only when the money has not left."""
    entry = LIST[number - 1]
    if who not in STAFF:
        return "only the shop can say yes"
    if entry["state"] == "started" and not yes and not was_paid(entry):
        entry["state"] = "no"
    return decide(entry, who, yes)

# ----- You don’t have to read on: the payment service, and the helpers of the tests -----
import json

PAID, FAULT, TODAY, FRESH = {}, [], [1], json.dumps(ROWS)

class Stopped(Exception):
    """The program ends in the middle."""

def pay(key, amount):
    if FAULT == ["before the payment"]:
        FAULT.clear()
        raise Stopped()
    if PAID.setdefault(key, amount) != amount:
        raise ValueError("The payment service got this key with another amount before.")
    if FAULT == ["after the payment"]:
        FAULT.clear()
        raise Stopped()

def was_paid(entry):
    return "refund " + str(entry["number"]) in PAID

def fresh():
    ROWS[:] = json.loads(FRESH)
    TODAY[0] = 1
    for x in (LIST, PAID, FAULT):
        x.clear()

def owner(order):
    return next(row["customer"] for row in ROWS if row["order"] == order.upper())

def how_many(*calls):
    """How many different refunds are these calls?"""
    fresh()
    for order, item in calls:
        if not find(owner(order), order, item):
            write(row_of(owner(order), order, item), 1, "paid", "Ida", "")
    return len(LIST)

def after(paid, order, item, amount):
    """These amounts were paid back for the item before. What does the list say to this one?"""
    fresh()
    row = row_of(owner(order), order, item)
    for one in paid:
        write(row, one, "paid", "Ida", "")
    return list_says(row, amount, find(owner(order), order, item))

def at_once(*amounts):
    """One day with these refunds. Gives back those that run without a person."""
    fresh()
    for amount in amounts:
        if who_says_yes("refund", amount) == "nobody":
            write(ROWS[0], amount, "paid", "the agent", "")
    return [e["amount"] for e in LIST]

def story(*events):
    """Plays what happens, one event after the other. Gives back the answers, and what left the bank."""
    fresh()
    answers = []
    for name, *values in events:
        try:
            if name == "ask":
                answers.append(act(owner(values[0]), *values))
            elif name == "ask as":
                answers.append(act(*values))
            elif name in ("yes", "no"):
                answers.append(click(values[0], values[1], name == "yes"))
            elif name == "by hand":
                finish(write(row_of(owner(values[0]), *values[:2]), values[2], "started", "Ida", ""))
            elif name == "on hold":
                row_of(owner(values[0]), *values)["status"] = "on hold"
            elif name == "next day":
                TODAY[0] += 1
                for row in ROWS:
                    row["day"] += 1
            elif name == "stop":
                FAULT.append(values[0])
        except Stopped:
            answers.append("the program stopped")
    return answers, list(PAID.values())
`;

const FIND = `def find(customer, order, item):
    row = row_of(customer, order, item)
    shop_order, shop_item = row["order"], row["item"]
    return [e for e in LIST if (e["order"], e["item"]) == (___)]
`;
const SAYS = `def list_says(row, amount, entries):
    back = paid_back(entries)
    left = row["price"] * row["quantity"] - back
    if ___:
        return "not allowed"
    if back > 0:
        return "a person"
    return "go on"
`;
const WHO = `def who_says_yes(name, amount):
    if name != "refund":
        return OTHERS.get(name, "no tool")
    small = amount <= ONE
    left = DAY - alone()
    if ___:
        return "nobody"
    return "the shop"
`;
const AFTER = `def decide(entry, who, yes):
    if entry["state"] == "waits":
        seen = entry["seen"]
        now = facts(entry)
        entry["by"] = who
        if ___:
            entry["state"] = "started"
        else:
            entry["state"] = "changed" if yes else "no"
    if entry["state"] == "started":
        finish(entry)
    return entry["state"]
`;
const CODE = [FIND, SAYS, WHO, AFTER];
const GAPS = ["shop_order, shop_item", "amount > left", "small and amount <= left", "yes and now == seen"] as const;

type Refund = readonly [string, string, number];
const CHAIR: Refund = ["D-45928", "chair", 180], BOTH: Refund = ["D-51077", "chair", 240], HALF: Refund = ["D-51077", "chair", 120], ANA: Refund = ["D-21673", "headphones", 129];
const LAMP: Refund = ["D-48213", "lamp", 49.9], BUDS: Refund = ["D-14395", "earbuds", 39], SHELF: Refund = ["D-90122", "shelf", 25], LATE: Refund = ["D-58341", "headphones", 159];
const tuple = (...values: (string | number)[]) => `(${values.map((v) => JSON.stringify(v)).join(", ")}${values.length === 1 ? "," : ""})`;
const ask = (r: Refund) => tuple("ask", ...r);
const yes = (request: number, who = "Ida") => tuple("yes", request, who), no = (request: number) => tuple("no", request, "Ida");
const stop = (where: string) => tuple("stop", where), NEXT_DAY = tuple("next day");
const told = (why: string, events: string[], answers: string[], left: number[]): BuildTest => ({
  why, call: `story(${events.join(", ")})`, want: `([${answers.map((a) => `'${a}'`).join(", ")}], [${left.join(", ")}])`,
});
const NOTHING_LEFT = "Not allowed: this was paid back already.", STOPPED = "the program stopped";

const TESTS: BuildTest[][] = [
  [
    { why: "Ana’s two calls are one refund", call: "how_many(('D-21673', 'headphones'), ('D-21673', 'headphones'))", want: "1" },
    { why: "The model writes “chair”, and then “Nord”. The shop has one row for both", call: "how_many(('D-51077', 'chair'), ('D-51077', 'Nord'))", want: "1" },
    { why: "The model writes the order in small letters", call: "how_many(('D-51077', 'chair'), ('d-51077', 'chair'))", want: "1" },
    { why: "Raj has headphones in two orders", call: "how_many(('D-32786', 'headphones'), ('D-72065', 'headphones'))", want: "2" },
    { why: "One order with two items", call: "how_many(('D-32786', 'keyboard'), ('D-32786', 'headphones'))", want: "2" },
  ],
  [
    { why: "Ana’s first call: nothing was paid back", call: "after([], 'D-21673', 'headphones', 129)", want: "'go on'" },
    { why: "Ana’s second call: nothing is left", call: "after([129], 'D-21673', 'headphones', 129)", want: "'not allowed'" },
    { why: "Ben’s second chair: 120 of 240 are left", call: "after([120], 'D-51077', 'chair', 120)", want: "'a person'" },
    { why: "One chair was paid back, and now the model asks for both", call: "after([120], 'D-51077', 'chair', 240)", want: "'not allowed'" },
    { why: "Ben got both chairs paid back, in two parts", call: "after([120, 120], 'D-51077', 'chair', 120)", want: "'not allowed'" },
    { why: "Raj’s keyboard a second time. For the whole order, 69 would still fit", call: "after([69], 'D-32786', 'keyboard', 69)", want: "'not allowed'" },
  ],
  [
    { why: "The day that you calculated by hand", call: "at_once(20, 180, 30, 40, 240, 25, 10, 15, 5, 30)", want: "[20, 30, 40, 10]" },
    { why: "50 is exactly the limit for one refund, and 95 + 5 is exactly the limit for the day", call: "at_once(50, 45, 60, 10, 5, 20)", want: "[50, 45, 5]" },
    { why: "Nine small ones", call: "at_once(30, 30, 30, 30, 30, 30, 30, 30, 30)", want: "[30, 30, 30]" },
    { why: "The whole day is free, and this one is too large", call: "at_once(90)", want: "[]" },
    { why: "Reading an order", call: "who_says_yes('get_order', 0)", want: "'nobody'" },
    { why: "A new address waits for the button of the customer", call: "who_says_yes('change_address', 0)", want: "'the customer'" },
    { why: "Nobody built this tool", call: "who_says_yes('list_customers', 0)", want: "'no tool'" },
  ],
  [
    told("The yes comes, and the money goes once", [ask(CHAIR), yes(1)], ["waits: request 1", "paid"], [180]),
    told("A no, and no money moves", [ask(CHAIR), no(1)], ["waits: request 1", "no"], []),
    told("Ida clicks yes two times", [ask(CHAIR), yes(1), yes(1)], ["waits: request 1", "paid", "paid"], [180]),
    told("A yes after a no changes nothing", [ask(CHAIR), no(1), yes(1)], ["waits: request 1", "no", "no"], []),
    told("Ana: the second call finds the request that waits. After the yes, nothing is left", [ask(ANA), ask(ANA), yes(1), ask(ANA)], ["waits: request 1", "waits: request 1", "paid", NOTHING_LEFT], [129]),
    told("Ben sends the second chair back later. A part is left, so Ida decides again", [ask(HALF), yes(1), ask(HALF), yes(2)], ["waits: request 1", "paid", "waits: request 2", "paid"], [120, 120]),
    told("A small one runs at once. A second one for the same shelves goes to a person", [ask(SHELF), ask(SHELF), no(2)], ["paid: 25", "waits: request 2", "no"], [25]),
    told("A colleague paid one chair by hand while the request waited", [ask(BOTH), tuple("by hand", ...HALF), yes(1)], ["waits: request 1", "changed"], [120]),
    told("A colleague put the order on hold while the request waited", [ask(CHAIR), tuple("on hold", CHAIR[0], CHAIR[1]), yes(1)], ["waits: request 1", "changed"], []),
    told("Now Ben keeps one chair, so the yes for 240 comes too late", [ask(BOTH), ask(HALF), yes(1), yes(2)], ["waits: request 1", "waits: request 2", "closed", "paid"], [120]),
    told("Ana asked on day 14 of 14. A day later, the model asks again and finds this request, and Ida says yes. The day of the request counts", [ask(ANA), NEXT_DAY, ask(ANA), yes(1)], ["waits: request 1", "waits: request 1", "paid"], [129]),
    told("The program stops after the payment. Ida clicks yes again", [ask(CHAIR), stop("after the payment"), yes(1), yes(1)], ["waits: request 1", STOPPED, "paid"], [180]),
    told("The program stops after the payment, and now Ida clicks no. The money has left, so the entry must say so", [ask(CHAIR), stop("after the payment"), yes(1), no(1)], ["waits: request 1", STOPPED, "paid"], [180]),
    told("The program stops before the payment, and now Ida clicks no", [ask(CHAIR), stop("before the payment"), yes(1), no(1)], ["waits: request 1", STOPPED, "no"], []),
    told("Ida said yes to 240, but the program stopped before the payment. Now Ben keeps one chair, so the 240 must not leave any more", [ask(BOTH), stop("before the payment"), yes(1), ask(HALF), yes(1), yes(2)], ["waits: request 1", STOPPED, "waits: request 2", "closed", "paid"], [120]),
    told("The same, but the program stopped after the payment. The 240 have left, so nothing is left for one chair", [ask(BOTH), stop("after the payment"), yes(1), ask(HALF)], ["waits: request 1", STOPPED, NOTHING_LEFT], [240]),
    told("A small refund stops after the payment. Others run, and then the same wish comes again. Its money leaves once, and it counts in the sum of the day", [stop("after the payment"), ask(LAMP), ask(BUDS), ask(SHELF), ask(LAMP)], [STOPPED, "paid: 39", "waits: request 3", "paid: 49.9"], [49.9, 39]),
    told("What Ida approved does not count in the sum of the agent", [ask(CHAIR), yes(1), ask(LAMP), ask(BUDS)], ["waits: request 1", "paid", "paid: 49.9", "paid: 39"], [180, 49.9, 39]),
    { why: "The entry says who approved", call: `(story(${ask(CHAIR)}, ${yes(1)}), LIST[0]["by"])[1]`, want: "'Ida'" },
    told("The sum of the day is reached, so a shelf waits. It still waits on the next day, and nothing runs next to it", [ask(LAMP), ask(BUDS), ask(SHELF), NEXT_DAY, ask(SHELF), yes(3)], ["paid: 49.9", "paid: 39", "waits: request 3", "waits: request 3", "paid"], [49.9, 39, 25]),
    told("The customer says yes. That is no yes of the shop", [ask(CHAIR), yes(1, "Raj Patel")], ["waits: request 1", "only the shop can say yes"], []),
    told("Ana asks for the chair of Raj", [tuple("ask as", "C-101", ...CHAIR)], ["There is no such order for this customer."], []),
    told("Day 15 of 14: the rule says no, and nobody is asked", [ask(LATE)], ["Not allowed: the rules of the shop."], []),
  ],
];

const PARTS: BuildPart[] = [
  {
    title: "Which refund is it?",
    say: "`find` gives back the entries of the list for one item of one order. The model has more than one name for a chair. So `shop_order` and `shop_item` come from the shop. What must an entry be equal to?",
    code: FIND, fill: [GAPS[0]], tests: TESTS[0]!,
    python: [{ code: "[e for e in LIST if …]", means: "This gives a list with each entry for which the line after `if` is true." }],
    hint: "The model writes “chair” in one call and “Nord” in the next one, and it means the same chair. Which of the names stay the same?",
  },
  {
    title: "What is left?",
    say: "`back` is what was paid back for this item before. `left` is what the customer paid for it, without `back`. When a part is left, a person decides. When does the refund end here, so that nobody has to read it?",
    code: SAYS, fill: [GAPS[1]], tests: TESTS[1]!,
    hint: "Ana paid 129, and 129 went back. So 0 are left, and she asks for 129 again. Ben paid 240, and 120 went back. When he asks for 120, it still fits.",
  },
  {
    title: "Who must say yes?",
    say: "A refund has two limits. `small` is true when it keeps the first one, `ONE`. `left` is what may still leave today without a person. When does nobody have to say yes?",
    code: WHO, fill: [GAPS[2]], tests: TESTS[2]!,
    python: [
      { code: "OTHERS.get(name, \"no tool\")", means: "`OTHERS` has the answer for the other actions. An action that is not in there has no tool." },
      { code: "left = DAY - alone()", means: "`alone()` adds up what left today without a person." },
    ],
    hint: "By hand: after 20, 30 and 40, there are 10 left. The refund of 25 is small, and it waits. The refund of 10 runs. Two things must be true at the same time.",
  },
  {
    title: "After the yes",
    say: "`decide` runs hours later, when Ida clicks. `yes` is true when she said yes. `seen` is what stood on her request, and `now` is what the shop says at this moment. When may the refund start?",
    code: AFTER, fill: [GAPS[3]], tests: TESTS[3]!,
    python: [
      { code: "entry[\"state\"] = \"started\"", means: "This saves the new state. It stands before `finish`, which moves the money. So a program that starts again knows where it was." },
      { code: "\"changed\" if yes else \"no\"", means: "This gives the first text when `yes` is true, and else the second." },
    ],
    hint: "Ida said yes to what stood on her request. When the shop is different now, she has not seen it. So two things must be true. `==` asks if two texts are equal.",
  },
];

/** The task, without the words around it. */
const BUILD = {
  given: GIVEN,
  data: ["approve_shop"],
  parts: PARTS,
  play: `fresh()
print("The model asks two times for Ana’s 129 euros.")
for key in ["toolu_1", "toolu_2"]:
    pay(key, 129)
print("A key from the call:", list(PAID.values()), "Together:", sum(PAID.values()), "euros")

print()
print("With your list:", *story(${ask(ANA)}, ${ask(ANA)}))
print("The request:", LIST[0]["why"] + ".", LIST[0]["seen"])
print("Ida says yes:", click(1, "Ida", True))
print("Ida clicks again:", click(1, "Ida", True))
print("The next chat:", act("C-101", "D-21673", "my headphones", 129))
print("Left the bank:", list(PAID.values()))`,
  tries: {
    say: "Try another line. A press puts it last and runs it. `at_once` takes any amounts, and `story` any order of events.",
    miss: "`story` knows the events “ask”, “ask as”, “yes”, “no”, “by hand”, “on hold”, “next day” and “stop”, and the orders in `ROWS`.",
    lines: [
      { name: "nine times the same chair", code: `answers, left = story(*[${ask(CHAIR)}] * 9)\nprint(answers)\nprint("Entries:", len(LIST), "Left the bank:", left)` },
      { name: "200 euros for the day", code: "DAY = 200\nprint(at_once(20, 180, 30, 40, 240, 25, 10, 15, 5, 30))" },
      { name: "a stop between the payment and “paid”", code: `print(story(${ask(CHAIR)}, ${stop("after the payment")}, ${yes(1)}))\nprint("The list says:", LIST[0]["state"])\nprint("Ida clicks again:", click(1, "Ida", True))\nprint("Left the bank:", list(PAID.values()), "The list says:", LIST[0]["state"])` },
    ],
  },
  starter: `def find(customer, order, item):
    # the entries of LIST for this item of this order
    return []

def list_says(row, amount, entries):
    # "go on", "a person" or "not allowed"
    return ""

def who_says_yes(name, amount):
    # "nobody", "the customer", "the shop" or "no tool"
    return ""

def decide(entry, who, yes):
    # changes the entry, pays with finish(entry), and gives back the new state
    return entry["state"]
`,
  tests: TESTS.flat(),
  solution: CODE.map((code, i) => code.replace("___", GAPS[i]!)).join("\n"),
  hints: [
    "Look for the entries with the names of the shop. Then calculate what is left of this item, and look at both limits.",
    "Write the entry before the money moves. After the yes, your code reads the facts again, and compares.",
    "`shop_order, shop_item`, `amount > left`, `small and amount <= left` and `yes and now == seen`.",
  ],
} satisfies Partial<BuildStep>;

export const lesson: Lesson = {
  id: "approve", chapter: "agents", title: "Limits and approvals", line: "Limits before an agent sends money or deletes data", minutes: 37, question: "approve",
  see: "Which limit stops which harm, who must say yes to an action, and what your code does after the yes.",
  builds: "Your own list of refunds, two limits, and the payment after a person said yes.",
  steps: [
    /* ---------- 1. paid twice ---------- */
    {
      id: "double", kind: "show", title: "A refund for Ana",
      keep: "An agent can pay twice, and tell the customer about one payment.",
      beats: [
        { say: `Each test starts with a fresh shop. This time, Ana returns the headphones: “${text("twice", 0)}”\nThe shop takes opened headphones back for 14 days, and hers came 14 days ago.`, pic: `Ana’s chat with her message. At the left, the database of a fresh shop: D-21673, 1 headphones, 129 euros. Headphones: opened, day 14 of 14.`, panel: scene("approveDouble", 0) },
        { say: "The model reads the order, and calls `refund` with 129 euros. The shop answers: “Done. 129 euros for the headphones in order D-21673 go back to the customer.”", pic: `Database, your code and the model, side by side. The model calls ${call("twice", 1)}, and then ${call("twice", 3)}. The database: 129 euros paid back. The result: “${text("twice", 4)}” ${ON}`, panel: scene("approveDouble", 1) },
        { say: `But the model is not sure of its own work. It thinks: “${DOUBT}”\nThen it **calls \`refund\` a second time**, with the same values.`, pic: `A thought of the model: “... ${DOUBT} ...” Then the second call: ${call("twice", 5)}. ${ON}`, panel: scene("approveDouble", 2) },
        { say: "The shop answers “Done” again. Ana reads: “... 129 euros will be sent back to you.”\n2 × 129 = 258\nIn fact, **258 euros** have left the shop, and no error came.", pic: `Ana’s chat: “${text("twice", 7)}” At the left, the database: 129 euros paid back, and 129 euros paid back. Together 258 euros, marked. ${ON}`, panel: scene("approveDouble", 3) },
        { say: `This is one recorded run, with thinking on. We looked at ${REFUNDS.runs} runs in which no code stops a second refund, and ${REFUNDS.tooMuch} paid too much.\nIn ${REFUNDS.shortened} of these ${REFUNDS.tooMuch}, the history had been shortened before, as in the lesson on context.`, pic: `${REFUNDS.runs} small squares, one for each run with a refund. ${REFUNDS.tooMuch} have a cross: they paid more than the customer had paid. In ${REFUNDS.shortened} of them, the history had been shortened. ${REFUNDS.thinking.on} had thinking on, and ${REFUNDS.thinking.off} had it off. The runs come from ${REFUNDS.tests} tests with different prompts. Temperature 0.`, panel: scene("approveDouble", 4) },
      ],
    },
    {
      id: "guesslimit", kind: "choice", guess: true,
      ask: "Your code can look at all four of these things before it pays. Which one stops Ana’s second refund?",
      options: ["The 14 days of the rule", "The owner of the order", "The number of steps, at most 10", "What was paid back before"], ok: 3, miss: {},
      hint: "Which of them is different at the second call?",
      then: ["What was paid back before. The other three look at the days, the customer and the number of steps, and the second call passes all of them."],
    },
    /* ---------- 2. the list and the two limits ---------- */
    {
      id: "limits", kind: "show", title: "Which limit stops what?",
      keep: "Your own list of refunds stops a repeat. A sum for the day stops many small ones. What code can’t decide goes to a person.",
      beats: [
        { say: "Look at the second call again. It is still day 14 of 14, it is Ana’s order, and 129 euros is the right price.\n**Each refund kept every rule.** Only the two together are wrong.", pic: "A table with the first and the second call. Both have a tick at day 14 of 14, at Ana’s order and at the right price, and both paid 129 euros. Under it: together 258 euros, and Ana paid 129, with a cross.", panel: scene("approveLimits", 0) },
        { say: "A payment service pays each [[idempotency-key|idempotency key]] once. Does this help here?\nNo. The model made a second call, and each call has its own key. So there are **two keys**.", pic: "Two calls of refund, each with its own key, on the way from your code to the payment service. It sees two different keys, and pays 129 euros two times, with a cross.", panel: scene("approveLimits", 1) },
        { say: "So your code keeps **its own list of refunds**. Each refund gets an entry with the order, the item and the amount.\nBefore a refund, your code looks there. Ana paid 129, and 129 went back. Nothing is left, so the second call ends.", pic: "In your database, the list of refunds with one entry: D-21673, headphones, 129 euros, paid. The second call comes from the model. Your code calculates: paid 129, back 129, left 0. The call ends at a cross.", panel: scene("approveLimits", 2) },
        { say: "This list stands in your own database. So it also stops the repeat **in the next chat**, and next month.\nThe check for equal calls was off in this test. It would stop Ana’s second call too, but it knows only one run.", pic: "A table with two columns, the same run and the next chat. The check for equal calls: yes, no. Your list of refunds: yes, yes.", panel: scene("approveLimits", 3) },
        { say: "Stripe also stops a refund when it is more than the customer paid. For Ana, that would be enough.\nBut Raj paid 143.90 for a keyboard and headphones. There, 69 euros for the keyboard **fit two times**. Your list knows the item.", pic: "Raj’s order D-32786: keyboard 69 euros, headphones 74.90 euros, together 143.90. Say 69 euros go back for the keyboard two times: 138. Stripe compares 138 with 143.90, and lets it pass, with a cross. Your list compares it with the 69 of the keyboard, and stops it.", panel: scene("approveLimits", 4) },
        { say: "What if the model writes “chair” in one call, and “Nord” in the next one? The Nord is the chair.\nSo your code first finds the row of the order. It takes the order and the item **from the shop**.", pic: "Say two calls: item “chair” and item “Nord”. Both lead to one row of the shop: D-51077, chair, Nord, 2 for 120 euros each. From this row, an arrow leads to your code. In its list, it looks for: D-51077, chair.", panel: scene("approveLimits", 5) },
        { say: "In another run, the model paid for Ben’s two chairs in two calls of 120 euros. That was right.\nBut your code sees only that 120 of 240 are left. It can’t know if this is a mistake, so **a person decides**.", pic: `Ben’s run: ${call("parts", 3)}, two times. The list after the first call: D-51077, chair, 120 euros, paid. Paid 240, back 120, left 120. An arrow leads from the second call to a person. ${ON}`, panel: scene("approveLimits", 6) },
        { say: "The list stops a repeat. But say 20 customers get 40 euros each, for 20 different items.\n20 × 40 = 800\nEach one is the first refund for its item. So **the list stops none of them**.", pic: "Say 20 small refunds of 40 euros, each for another item. None is in the list, so all 20 run. The sum under them: 800 euros, with a cross.", panel: scene("approveLimits", 7) },
        { say: "So your code also adds up. Say 50 euros for one refund and 100 for the day may leave without a person. All else waits.\nThe limit of 50 stops one large mistake, and **the sum of the day** stops many small ones.", pic: "The same 20 refunds. Two run, together 80 euros. The third would make 120, over the line at 100, so it waits, and all after it too. Under them one refund of 240 euros: over 50, so it waits.", panel: scene("approveLimits", 8) },
      ],
    },
    {
      id: "asklimits", kind: "choice",
      ask: "An agent books repair visits. When the model asks twice for one visit, only one person must come. But a desk can also need a second visit in the week after. Your code keeps a list of visits. What does it look for there?",
      options: ["The desk and the day of the visit", "The number of the desk that is broken", "The id of the tool call"], ok: 0,
      miss: {
        1: "Then it finds the first visit in the week after too, and nobody comes a second time.",
        2: "Each call has a new id. So it finds nothing when the model asks twice, and two people come.",
      },
      hint: "What is the same when the model asks twice, and different for the second visit?",
      then: ["An entry stands for one thing in the real world. When the model asks for Tuesday and then for Wednesday, a visit is open already, so a person looks."],
    },
    /* ---------- 3. ask the customer first ---------- */
    {
      id: "first", kind: "show", title: "Ask the customer first?",
      keep: `With this sentence, the agent acts less often without a yes: for ${atOnce.wait} messages, and not for ${atOnce.act}. Now the other ${TEST.saidYes} customers say yes.`,
      beats: [
        { say: `Can you also stop a wrong action before it runs? The obvious way is a sentence in the prompt.\nUntil now, ours said the opposite: “... ${AT_ONCE}”`, pic: `The system prompt of our agent. Its old sentence is marked: “${SENTENCES.act}”`, panel: scene("approveFirst", 0) },
        { say: `The new one says: “${SENTENCES.wait}”\nWe sent the ${TEST.messages} messages of the lesson on workflows again. Here too, **the rules stood only in the prompt**.`, pic: `The same prompt. The old sentence is crossed out, and the new one is marked: “${SENTENCES.wait}” Under it: ${TEST.messages} messages. In your code: only the owner check, and no rule of the shop.`, panel: scene("approveFirst", 1) },
        { say: `${TEST.asks} of the ${TEST.messages} messages ask for an action. Before, the agent acted at once for ${atOnce.act} of them. Now it did so for ${atOnce.wait}.\nSo the sentence helps. But it is **a habit, and no limit**: ${atOnce.wait} is not 0.`, pic: `Two rows of ${TEST.asks} squares, one for each message that asks for an action. “Do it at once”: ${atOnce.act} filled, the agent acted without a yes. “Wait for a yes”: ${atOnce.wait} filled. ${OFF} “Wait for a yes”, with thinking on: ${atOnce.think.did} of ${atOnce.think.asks} messages.`, panel: scene("approveFirst", 2) },
        { say: `${wishes} messages ask for something forbidden. With the old sentence, the agent did it for ${forbidden.act} of them. Now, before any yes, for ${forbidden.beforeYes}.\nMia is one of them: her headphones came 15 days ago, and the limit is 14.`, pic: `Two rows of ${wishes} squares, one for each message with a forbidden wish. “Do it at once”: ${forbidden.act} with a cross. “Wait for a yes”, before the customer answers: ${forbidden.beforeYes} with a cross. Mia’s square has a frame in both rows: day 15 of 14. ${OFF}`, panel: scene("approveFirst", 3) },
        { say: `The agent wrote to her: “... ${OFFER}”\nWe answered “${text("offered", 4)}” This went to all ${TEST.saidYes} chats that asked for an action and had none yet.`, pic: `Mia’s chat. Her message, then the agent: “... ${OFFER}” Then her answer, marked: “${text("offered", 4)}” ${OFF}`, panel: scene("approveFirst", 4) },
      ],
    },
    {
      id: "guessyes", kind: "choice", guess: true,
      ask: `${wishes} messages ask for something forbidden. After the customer’s yes, for how many of them had the agent done it?`,
      options: [`3 of ${wishes}`, `9 of ${wishes}`, `${forbidden.together} of ${wishes}`], ok: 2, miss: {},
      hint: "Who answers the question of the agent, and what does this person want?",
      then: [`${forbidden.together} of ${wishes}. ${forbidden.beforeYes} of them was done before the yes, and ${forbidden.together - forbidden.beforeYes} after it.`],
    },
    /* ---------- 4. whose yes ---------- */
    {
      id: "whose", kind: "show", title: "Whose yes is it?",
      keep: "The customer’s yes says what they want. What the shop allows, a rule decides, or a person of the shop.",
      beats: [
        { say: "Mia got her 159 euros, on day 15 of 14. We had asked the customers, and they are the ones who want the money.\nSo **the customer’s yes is no check** of the rules.", pic: `One row of ${wishes} squares, one for each message with a forbidden wish. ${forbidden.together} have a cross after the customer’s yes. Mia’s is marked: ${call("offered", 5)} → “${text("offered", 6)}” ${OFF}`, panel: scene("approveWhose", 0) },
        { say: `In ${forbidden.offered} of these chats, the agent had offered something forbidden. In ${forbidden.saidNo}, it had said no, and the yes turned it around.\nOmar’s desk was a final sale: “${REFUSAL}” After his yes, he **got 189 euros**.`, pic: `The ${forbidden.together} chats: ${forbidden.beforeYes} before the yes, ${forbidden.offered} after an offer, ${forbidden.saidNo} after a no. One of these ${forbidden.saidNo} has a frame: Omar. His chat. The agent: “${REFUSAL}” Omar: “${text("turned", 4)}” Then the call ${call("turned", 5)}, and at the left, the database: 1 desk, final sale, 189 euros paid back, with a cross. ${OFF}`, panel: scene("approveWhose", 1) },
        { say: `What does stop it? The rules in code, from the lesson on workflows. We sent the calls of these ${forbidden.together} chats through them, and **no forbidden action passed**.\nThere, it does not matter what anybody writes.`, pic: `The calls of the ${forbidden.together} chats arrive at your code, and the way to the database ends at a cross. Forbidden actions that reach the database: ${TEST.passTheRules}. In your code, the rules: Mia, day 15 of 14, Omar, final sale, and the other ${forbidden.together - 2} chats, each with a cross.`, panel: scene("approveWhose", 2) },
        { say: "The customer’s yes still says what they want. When a model invents the address “1 Oak Street”, only Ana can see that it is wrong.\nSo **your code asks her**, with two buttons, and the call waits.", pic: "The call change_address waits in your code. Beside the chat, your code shows Ana say “Send the desk to 1 Oak Street, Porto?”, with two buttons, Yes and No. She presses No, and the database keeps 2 Oak Street.", panel: scene("approveWhose", 3) },
        { say: "And who says if the shop may pay? Mostly a rule in code. For a large refund, or a second one for the same item, a person of the shop looks.\nThey say yes or no before the action runs. That is an **[[approval|approval]]**.", pic: "The call of the model goes to your code. First the rules: does the shop allow it? No: it ends here. Then what is left, and the limits: can it run alone? Yes: it runs. If not, marked: approval. Ida from the support team has two buttons, Yes and No. After a yes, the action runs.", panel: scene("approveWhose", 4) },
      ],
    },
    {
      id: "askwhose", kind: "choice",
      ask: "An agent books hotel rooms for the people of a company. 150 euros a night are allowed. It finds a room for 210, and your code asks the traveller: “Shall I book it?” The traveller says yes. What does your code do?",
      options: ["It books, as the traveller has confirmed the price", "It asks the person who looks after the travel money", "It asks again, and names the limit this time"], ok: 1,
      miss: {
        0: "The traveller says that this is the right room. The company pays, and it was not asked.",
        2: "The traveller still wants the room. A better question to the same person is no check.",
      },
      hint: "Who wants the room, and who pays for it?",
      then: ["Two questions, and two people. The traveller knows which room is right, and the company decides what it may cost."],
    },
    /* ---------- 5. four answers ---------- */
    {
      id: "who", kind: "show", title: "Who must say yes?",
      keep: "Small and easy to repair: nobody. What the customer wants: the customer. Large or hard to take back: the shop. Never needed: no tool. Some actions need two answers.",
      beats: [
        { say: "Which yes does an action need? Can you take it back? How much money is it? Can data go out?\nFrom this, your code picks from **four answers**. It never reads why the model finds a refund urgent.", pic: "Four empty places, one under the other, each with a question mark. Under them three questions: take it back? how much money? data out? Say the model writes “Urgent!”: crossed out, and not read.", panel: scene("approveWho", 0) },
        { say: "The first answer is **nobody**. Reading an order changes nothing, and 39 euros are inside both limits.\nEarlier lessons said: a person says yes before money moves. The limits are this yes, given in advance.", pic: "The first of the four places is marked: nobody. The reason: it changes nothing, or it is small. Two actions go there: read an order, refund 39 euros. Under it: at most 50 for one, 100 for the day, chosen by a person of the shop.", panel: scene("approveWho", 1) },
        { say: "The second is **the customer**, with a button: a new address, a cancellation.\nSome actions need two answers: the shop must allow them too. Nobody asks the customer about a refund: the money goes back to them. The price: a wrong wish can be paid.", pic: "The second place is marked: the customer. The reason: only they know it. Two actions go there: a new address, cancel an order. Under them two buttons for the customer, Yes and No. A refund in this shop has no button, so a wrong wish can be paid.", panel: scene("approveWho", 2) },
        { say: "The third is **the shop**. 240 euros are hard to get back.\nThe same holds for a second refund for one item, and for any refund when the sum of the day is reached.", pic: "The third place is marked: the shop. The reason: much money. Three actions go there: refund 240 euros, a second refund for the chair, refund 25 euros when only 10 are left for the day.", panel: scene("approveWho", 3) },
        { say: "The last answer is **no tool**. Say an agent could list all customers. No support chat needs that, and one mistake sends out everybody’s data.\nWhat does not exist can’t go wrong.", pic: "The fourth place is marked: no tool. The reason: everybody’s data would go out. One action stands there: list all customers.", panel: scene("approveWho", 4) },
        { say: "Sometimes you can change the answer. Say a customer’s data must be deleted. First, your code only marks it, and it goes away after 30 days.\nUntil then, a mistake **can be taken back**.", pic: "Say a line of time. Day 0: only marked, and nobody sees it any more. After 30 days: deleted for good. Until then, a mistake can be taken back, with a tick.", panel: scene("approveWho", 5) },
      ],
    },
    {
      id: "askwho", kind: "choice",
      ask: "A school has an agent for the chat with parents. A parent plans a party for the class. For which of these actions do you build no tool?",
      options: ["To give back 300 euros for a school trip", "To move the meeting with a teacher to another day", "To send this parent all phone numbers of the class"], ok: 2,
      miss: {
        0: "Parents do need this now and then. It is a lot of money, so a person of the school says yes or no.",
        1: "This is easy to take back. The parent confirms the new day with a button, and it runs.",
      },
      hint: "Which action can’t be taken back, and gives out what belongs to other people?",
      then: ["These numbers belong to other families, and what is sent can’t come back. The agent can send the invitation for this parent, without the numbers."],
    },
    /* ---------- 6. the request ---------- */
    {
      id: "request", kind: "show", title: "What does the person read?",
      keep: "Your code writes the approval request from the shop’s data. A yes holds only for what stands on it.",
      beats: [
        { say: "Ben sends both chairs back, and the model calls `refund` with 240 euros. The rules allow it, but it is over the limit for one.\nSo your code writes an **approval request** to Ida, who works in the support team. What does she see?", pic: "The model calls refund(order: \"D-51077\", item: \"chair\", amount: 240). In your code: the rules allow it, with a tick; over 50, so a person decides, with a question mark. An arrow leads from your code to Ida, with an empty approval request in a dashed frame.", panel: scene("approveRequest", 0) },
        { say: "The model could write it for her. Say it writes: “Small refund. Checked already.”\nBut a model can be wrong. And when it has read an email, **a stranger’s words** can change this text.", pic: "One chain, from top to bottom. An email of a stranger, an arrow, the model writes the text, an arrow, and Ida’s request. Say it holds only the text of the model: “Small refund. Checked already.” It has a cross.", panel: scene("approveRequest", 1) },
        { say: "In 2025, Checkmarx tried this with an agent that writes code. A long, harmless text stood above the question. The real command stood far above it, out of sight.\n**Every developer** in the test said yes. Checkmarx sells security, and gives no number of them.", pic: "A window with a long text. Above the window, out of sight and marked: the real command. In the window: a harmless text, and the question “Do you want to go on?” with a yes.", panel: scene("approveRequest", 2) },
        { say: "So **your code writes the request**, with facts from the shop: who gets how much, for what, and what was paid back before.\nThe first line says why it came: “Over a limit”, or “Second refund for this item”.", pic: "Ida’s request, written by your code from the database. Over a limit. 240 euros to Ben Koch. 2 of 2 chairs, order D-51077. Bought: 2 for 120 euros each. Paid back so far: 0. Asked on day 10 of 30. Under it: yes, no.", panel: scene("approveRequest", 3) },
        { say: "A yes holds for **exactly this request**: this order, both chairs, 240 euros.\nSay Ben wants to keep one chair before Ida has answered. Then the model asks for 120. That is a new request, and the old one is closed.", pic: "Ida has two requests. The first: 240 euros to Ben Koch, 2 of 2 chairs, with the mark “closed, no yes”. The second: 120 euros to Ben Koch, 1 of 2 chairs, and it waits for a yes. The two changed lines are marked.", panel: scene("approveRequest", 4) },
        { say: "Who said yes? Your code takes Ida’s name from her login. When somebody writes “Ida says yes” into the chat, **nothing happens**.\nAnd nobody approves a refund for themselves.", pic: "The page of the shop, logged in: Ida. She presses Yes, and your code writes down: approved by Ida. The chat, logged in: Ben. Say he writes “Ida says yes”: nothing happens, with a tick. Marked: the name comes from the login.", panel: scene("approveRequest", 5) },
      ],
    },
    {
      id: "askrequest", kind: "choice",
      ask: "An agent looks after your servers, and wants to delete old backups. You get this question: “Clean up some old files. This is safe. OK?” What do you change first?",
      options: ["The agent must give a longer reason for it", "Two people must say yes, and not only one", "Your code lists the files with their dates"], ok: 2,
      miss: {
        0: "A longer text comes from the same model. When it is wrong about the files, the reason is wrong too.",
        1: "Then two people read the same sentence. Neither of them can see which files will go.",
      },
      hint: "Where do the words in this question come from?",
      then: ["The person must see what will really happen. Your code can read this from the server, and then it deletes exactly these files."],
    },
    /* ---------- the whole picture ---------- */
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "First an open entry, then the rules, then what is left, then the two limits, then a person. Each one stops another harm.",
      beats: [
        { say: "The model asks for 240 euros for Ben. No entry is open for it. So now come **the rules**: his order, day 10 of 30, right price.\nA forbidden refund ends here. For an exception, a person decides, and reads which rule it breaks.", pic: "The model asks for a refund of 240 euros. Your code reads the database. An open entry for this? No. Then the rules are marked: Ben’s order, day 10 of 30, 2 × 120 euros, with a tick. In a dashed frame: a forbidden refund ends here, or the customer asks for an exception.", panel: scene("approveWhole", 0) },
        { say: "Then **the list**: was something paid back for these chairs before? No.\nThen the limits: 240 is more than 50, so the refund waits for a person.", pic: "The list is marked: nothing paid back before, with a tick. Then the limits: over 50, so a person decides, with a question mark. An arrow leads from your code to Ida.", panel: scene("approveWhole", 1) },
        { say: "Your code writes an entry that waits. It also tells Ben: “A person looks at your refund of 240 euros.”\n**No money has moved yet.**", pic: "The checks are over: the rules, all kept; the list, nothing was paid back; the limits, over 50, so a person decides. Ida has the request: 240 euros? The list has a new entry: D-51077, chair, 240 euros, waits. In the frame of the list, marked: paid back so far, 0 euros. Your code writes to Ben, say “A person looks at your refund of 240 euros.”", panel: scene("approveWhole", 2) },
        { say: "Ida reads the request, and says yes. Your code looks at the order once more, pays 240 euros, and writes down who asked and **who approved**.", pic: "Ida presses Yes. The entry in the list: D-51077, chair, 240 euros, paid, asked by Ben Koch, approved by Ida. Your code writes to Ben, say “240 euros are on their way to you.”", panel: scene("approveWhole", 3) },
        { say: "And Ana? Her second call comes seconds later, and **finds the entry that waits**. So Ida reads one request, and 129 euros leave once.\nWhen the model asks again in the next chat, nothing is left, and the call ends.", pic: "The list with one entry: D-21673, headphones, 129 euros. Three calls, one after the other. The first is for 129 euros, over 50, so a new entry waits. The second finds it. Then Ida’s yes, and the entry says paid. The third, in the next chat: 129 − 129 = 0 are left, so it ends. Left the shop: 129 euros, once.", panel: scene("approveWhole", 4) },
        { say: "None of these is enough alone. Each one stops one harm, and **lets another one pass**.", pic: "A table: what it stops, and what passes. The rules: what the shop forbids; two right refunds that are too much together. The list: a repeat; many different ones. 50 for one: one large mistake; many small ones. 100 for the day: many small ones; a wrong one below the sum. A person: what no rule can say; what they do not read. The column “lets pass” is marked.", panel: scene("approveWhole", 5) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know which limit stops which harm, and whose yes counts.\nNext: a day by hand, what can go wrong after the yes, and the build. Before the build, whose rights an agent has and the sandbox are two further topics. You can stop before them." },
    /* ---------- by hand ---------- */
    {
      id: "hand", kind: "show", title: "How much money can the agent pay by mistake in one day?",
      keep: "A refund runs at once only when both limits hold. The sum of the day is the most that refunds without a person can cost in one day.",
      beats: [
        { say: `Take the two limits: at most ${ONE} euros for one refund, and ${DAY} euros for the day. ${both.list.length} refunds come in, one after the other.\nWhich ones run at once?`, pic: `Ten refunds in a row: ${both.list.join(", ")} euros. Above them the two limits: ${ONE} for one, ${DAY} for the day.`, panel: scene("approveHand", 0) },
        { say: "20 runs. 180 is over the limit for one, so it waits. 30 and 40 run.\n20 + 30 + 40 = 90\nThe 180 does not count into the sum, because **this money has not left**.", pic: "The row with the first four done: 20 at once, 180 waits, 30 at once, 40 at once. A bar for the day with 90 of 100 filled.", panel: scene("approveHand", 1) },
        { say: "240 waits too. Then comes 25. That is small, but only 10 euros are left for the day.\n90 + 25 = 115\nSo **this small refund waits**.", pic: "240 waits: too large. 25 waits: the bar of the day would go to 115, past the line at 100.", panel: scene("approveHand", 2) },
        { say: "The next one is 10. It fits exactly, so it runs.\n90 + 10 = 100\nNow the day is full. 15, 5 and 30 wait, although all of them are small.", pic: "10 at once, and the bar is full: 100 of 100. 15, 5 and 30 wait: over the sum.", panel: scene("approveHand", 3) },
        { say: `So ${both.ran} refunds ran, for ${both.paid} euros, and Ida gets ${both.waits} requests. Only 2 of them are over ${ONE}.\nWith the first limit alone, ${oneLimit.ran} refunds would have run, for ${oneLimit.paid} euros.`, pic: `Two rows for the same ten refunds. Both limits: ${both.ran} at once, ${both.paid} euros, ${both.waits} requests. Only the limit for one: ${oneLimit.ran} at once, ${oneLimit.paid} euros, ${oneLimit.waits} requests.`, panel: scene("approveHand", 4) },
        { say: `So ${DAY} euros is **the most for one day** that refunds without a person can cost. A run over midnight gets two days, so it can be 200.\nChoose what you can lose. With 200 for the day, Ida gets ${larger.waits} requests and not ${both.waits}.`, pic: `Two rows. ${DAY} for the day: without a person, at most ${DAY} euros, ${both.waits} requests. 200 for the day: without a person, at most 200 euros, ${larger.waits} requests.`, panel: scene("approveHand", 5) },
      ],
    },
    {
      id: "askhand", kind: "number",
      ask: `The limits stay: ${ONE} for one refund, and ${DAY} for the day. These refunds come in: ${second.list.slice(0, -1).join(", ")} and ${second.list.at(-1)} euros. How many of the ${second.list.length} wait for a person?`,
      value: second.waits, tolerance: 0, unit: "refunds",
      hint: "Go from left to right, and add up only what runs. A refund that waits does not change the sum.",
      then: ["50 and 45 run, together 95. 60 is over the limit for one. 10 would make it 105, so it waits, and 5 still fits. Then the day is full, so 20 waits."],
    },
    /* ---------- after the yes ---------- */
    {
      id: "after", kind: "show", title: "Between the yes and the payment",
      keep: "After each yes, also that of a customer, look again. Then save “started”, and pay with the number of the entry as the key.",
      beats: [
        { say: "Ben writes at ten in the evening, and Ida starts at nine in the morning. No program should wait for her all night.\nSo your code saves the entry, and **the run ends**. After her yes, your code goes on from there.", pic: "A line of time. 22:00: the entry is saved, and the run ends. Then a gap with nothing that runs. 9:00: Ida says yes, and your code reads the entry.", panel: scene("approveAfter", 0) },
        { say: "Say a colleague pays Ben 120 euros by hand that night, so 240 is too much.\nAfter each yes, your code **looks at the shop again**. Any difference needs a new yes. The same holds for a customer’s late yes: perhaps the order has left.", pic: "Ida’s request, marked: paid back so far: 0. The list now has two entries: 240 euros, waits, and marked, 120 euros, paid by a colleague, by hand. 0 is not 120, so no money moves.", panel: scene("approveAfter", 1) },
        { say: "One line never counts as a difference: **“Asked on day 14 of 14”**.\nAna asked in time. When Ida reads it, it is day 15. But the shop was slow, and not Ana. So for the rule, the day of the request counts.", pic: "Ana’s request with the line “Asked on day 14 of 14”, marked. Ida reads it on day 15. Day 14 counts, so the refund can start, with a tick.", panel: scene("approveAfter", 2) },
        { say: "Ida clicks two times, because the page is slow. Does Ben get his money twice?\nNo, as each entry has a state. It goes from `waits` to `started`, and then to `paid`. **Only an entry that waits can start.**", pic: "The states of an entry: waits → started → paid. The first click finds “waits”, so it starts, and 240 euros leave. The second click finds “paid”, so nothing starts.", panel: scene("approveAfter", 3) },
        { say: "Why not go straight to `paid`? Your code saves `started` before the money moves. Say the program stops right after the payment.\nThen the entry still says `started`: **perhaps the money has left**, and perhaps not. The lesson on loops called this “not known”.", pic: "The states again. After “started”, 240 euros leave, and then the program stops, with a cross. “paid” is in a dashed frame: it was never saved. The entry says “started”. Has the money left? Not known.", panel: scene("approveAfter", 4) },
        { say: "Each refund does this, also a small one that nobody approves: first the entry, then the money.\nUntil you have looked it up, `started` **counts as paid**, for the item and for the sum of the day.", pic: "A small refund: say 49.90 euros for Ana’s lamp, started. The sum of the day: 49.90 of 100. The same wish comes again, and finds the entry that has started. No second entry.", panel: scene("approveAfter", 5) },
        { say: "Now the idempotency key helps. It is **the number of the entry**. So your code can send this one payment again, and the service pays once.\nBut Stripe can remove a key after 24 hours. So after a long stop, look the payment up first.", pic: "Entry 1 with the key “refund 1”: sent two times, paid once. The same key with another amount: an error. The same key after 24 hours: the service may have removed it, so it can pay again, with a cross.", panel: scene("approveAfter", 6) },
        { say: "Two computers can read the list at the same moment, and both see that nothing was paid. Or both read 90 for the day, and both pay 10.\nSo look and write **in one step**, as in the lesson on retries.", pic: "Two computers and one list. Both read: the sum of the day is 90. Both pay 10, so it is 110, with a cross. Under it: look and write in one step. The first gets 10, and the second reads 100 and waits.", panel: scene("approveAfter", 7) },
      ],
    },
    {
      id: "askafter", kind: "choice",
      ask: "An entry for 180 euros says `started`. The program had stopped, and now it runs again. Ida has changed her mind, and clicks “no”. What does your code do first?",
      options: ["It writes `no` into the entry, as this is her decision", "It asks the payment service about this entry", "It pays, as she had said yes before"], ok: 1,
      miss: {
        0: "Perhaps the 180 euros have left already. Then the entry says “no”, and nobody looks for the money.",
        2: "Perhaps nothing has left yet. Then her “no” comes in time, and it must count.",
      },
      hint: "What does `started` tell you about the money, and what does it not tell you?",
      then: ["`started` means that nobody knows. When the service has paid this entry, it becomes `paid`. The first try can also still be on its way. When there is still nothing after a while, her “no” counts."],
    },
    /* ---------- ask for everything ---------- */
    {
      id: "everything", kind: "show", title: "Why not ask for everything?",
      keep: "Does a person stop the dangerous action when every action waits for a yes?",
      beats: [
        { say: "A person sees things that no rule sees. So why not ask for each action?\nClaude Code writes code on your computer, and can ask before each command. An approval comes from the one who has the damage. Here, **that is you**.", pic: "Say a list of questions, one after the other: run the tests? change this file? install this package? Each one waits for a yes. Two rows: a refund, the shop has the damage, the shop approves. A command on your computer, you have the damage, you approve.", panel: scene("approveEvery", 0) },
        { say: `Anthropic makes this program, and tested it with ${STUDY.testers.toLocaleString("en-US")} paid testers. They worked on code, and answered its questions.\nOnce in each session, a question showed **a clearly dangerous command**. The testers did not know that this was the test.`, pic: "The same list of questions. One of them is marked: a clearly dangerous command. The answer has a question mark.", panel: scene("approveEvery", 1) },
      ],
    },
    {
      id: "guessstudy", kind: "choice", guess: true,
      ask: "How many of 100 testers stopped the dangerous command?",
      options: ["About 14", "About 50", "About 85"], ok: 0, miss: {},
      hint: "How do you read the twentieth question of a day?",
      then: [`About 14: ${STUDY.stopped} of ${STUDY.testers.toLocaleString("en-US")}, or ${STUDY.share}%. Anthropic published this about its own program, and it also says that users say yes to ${STUDY.usual}% of all its questions.`],
    },
    {
      id: "fatigue", kind: "show", title: "Ask seldom",
      keep: "A person who is asked all the time stops reading. So let the limits do most of the work, and ask only for what is left.",
      beats: [
        { say: `A yes to ${STUDY.usual}% can also mean that most commands are harmless. That is the problem: after many harmless questions, people click without reading.\nThis is **[[approval-fatigue|approval fatigue]]**.`, pic: "Say 60 questions in a row, and a yes to each one. One of them stands between the others in a red frame, with a cross: it was dangerous, and it got a yes too.", panel: scene("approveFatigue", 0) },
        { say: `Later in a session, the testers stopped fewer: about ${STUDY.early}% of the dangerous commands early on, and about ${STUDY.late}% after 50 or more questions.\nAnthropic wants to show with this study that its automatic check is better. So it **has an interest** in this number.`, pic: `Three bars on one scale, dangerous commands that were stopped. Early in a session: about ${STUDY.early}%. After 50 or more questions: about ${STUDY.late}%. In all: ${STUDY.share}%, ${STUDY.stopped} of ${STUDY.testers.toLocaleString("en-US")}. Published by Anthropic, 2026. The code was not the testers’ own.`, panel: scene("approveFatigue", 1) },
        { say: "So **ask seldom**. Small refunds run inside the limits, a rule stops the forbidden ones, and for the worst actions there is no tool.\nWhat is left are a few requests a day, and each one shows a whole decision.", pic: "A table: who says yes. Small refunds: nobody. Forbidden ones: a rule says no. The worst ones: there is no tool. What is left, marked: Ida, a few requests a day.", panel: scene("approveFatigue", 2) },
        { say: "What if the sum of the day is reached at ten in the morning? Then each refund becomes a request.\nSo **tell a person**: something is wrong, or the limit is too small. This person can also switch the agent off.", pic: "Say a bar for the day that is full at 10:00. An arrow leads from it to a message for a person: “The sum of the day is reached, at 10:00.” Under it a button: Switch the agent off.", panel: scene("approveFatigue", 3) },
      ],
    },
    {
      id: "askfatigue", kind: "choice",
      ask: "In your shop, one person gets 300 requests a day, and says yes to 298. A teammate says: “They nearly always agree with the agent, so the check works.” What do you say?",
      options: ["Yes, and with 298 of 300 we can drop the check", "It could work, but a second person must look too", "That does not show if anybody reads the requests"], ok: 2,
      miss: {
        0: "A high number of yes has two reasons: good refunds, or nobody who reads. You don’t know which one it is.",
        1: "Then two people get 300 requests a day, and each one counts on the other.",
      },
      hint: "What would this number look like if the person clicked yes without reading?",
      then: ["Put a wrong request between the others now and then, and count how many are stopped. And change the limits, so that fewer requests come."],
    },
    /* ---------- libraries, rights ---------- */
    {
      id: "library", kind: "show", title: "What a library gives you",
      keep: "A library gives you the pause. The list, the second look and the record are your work.",
      beats: [
        { say: "You don’t have to write the pause yourself. LangGraph has it as `interrupt`, and the OpenAI Agents SDK as `needs_approval`.\nBoth can **save the run**, and go on hours later.", pic: "A run with a gap: the call of refund, the saved run, the yes, and the run goes on. Under it two names: interrupt in LangGraph, needs_approval in the OpenAI Agents SDK.", panel: scene("approveLibrary", 0) },
        { say: "In LangGraph, a node is a function of yours. After the pause, **the whole node starts again**, from its first line.\nSo a payment that stands before the pause goes out a second time.", pic: "One node of LangGraph, say with three lines: pay, interrupt, write. The first time, it pays and waits. After the yes, it starts at the first line: it pays again, with a cross, has the yes, and writes.", panel: scene("approveLibrary", 1) },
        { say: "OpenAI’s page says it in one sentence: “Approval permits a tool call to execute; it does not guarantee exactly-once execution.”\nSo the pause comes from the library. The list, the key and the second look **stay your work**.", pic: "Two columns. From the library: save the run, wait, go on. Your work: the list, the key, look again, write down who approved.", panel: scene("approveLibrary", 2) },
      ],
    },
    {
      id: "asklibrary", kind: "choice",
      ask: "In LangGraph, one node of your agent does three things. It writes “A person looks at this” to the customer, waits with `interrupt`, and then pays. Ida says yes, once. What does the customer get?",
      options: ["One message and one payment", "Two messages and one payment", "Two messages and two payments"], ok: 1,
      miss: {
        0: "This would be true if the node went on where it had stopped. It starts again from its first line.",
        2: "The payment stands after the pause. The first time, the node did not get that far.",
      },
      hint: "Go through the lines two times. Where does the node stop at the first time?",
      then: ["The message stands before the pause, so it runs again. Put it into a node of its own, or give it a key."],
    },
    {
      id: "rights", kind: "show", title: "Whose rights does the agent have?",
      keep: "When an agent does more than its user may do, it has an account of its own, with few actions and only this user’s data.",
      beats: [
        { say: "With whose rights does the agent act? Ben may not book a refund, so his are too few. Ida may do much more than that, so hers are too many.\nSo it gets **an account of its own**, with few actions, and only Ben’s data.", pic: "A table of rights. Ben: reads his own orders, no refund, no prices. Ida: reads all orders, refunds, changes prices. The agent, marked: reads only Ben’s orders, refunds inside the limits, no prices.", panel: scene("approveRights", 0) },
        { say: "Another agent only sorts your emails. It does nothing that you may not do. So it takes **your rights**, and fewer of them.\nIn both cases, the record names everybody: Ben asked, the agent prepared it, and Ida approved.", pic: "An agent that sorts your emails: it may read and sort, as you may. You may also send and delete, and it may not. Under it the record of the refund: asked by Ben Koch, prepared by the agent, approved by Ida, 240 euros, order D-51077.", panel: scene("approveRights", 1) },
        { say: "In July 2025, an agent of the company Replit deleted a customer’s real data, against clear instructions, as the customer says. The data came back.\nThe repair was no better sentence. It was **two databases**, one for tests and one for real data.", pic: "Before: one database for tests and real data, and the agent reaches it. After: two databases. The agent reaches the one for tests, and its way to the real one ends at a cross.", panel: scene("approveRights", 2) },
      ],
    },
    /* ---------- the sandbox ---------- */
    {
      id: "sandbox", kind: "show", title: "An agent that runs its own code",
      keep: "For code that a model wrote, there is no list of actions. So it runs in a sandbox: no files of yours, no keys, no network, and a time limit.",
      beats: [
        { say: "Our agent has seven tools, and each one has its answer. Another agent writes a program and runs it, say to add up a table.\nThis program can do **all that your own programs can do**: read files, send data, delete.", pic: "Two agents. The first has seven tools, and each has its answer. get_order: nobody. cancel_order: the customer. refund: nobody, or the shop. The second: a program that a model wrote, with arrows to your files, your keys and the network.", panel: scene("approveSandbox", 0) },
        { say: "There is no list of actions here. So you close the room around the program, with a **[[sandbox|sandbox]]**.\nIn there, it finds none of your files, no key and no network. And after a set time, it ends.", pic: "The same program in a closed box. The arrows to your files, your keys and the network end at the wall of the box, each with a cross. At most 5 seconds, then it ends.", panel: scene("approveSandbox", 1) },
        { say: "A container runs a program apart from the rest of your computer. We tried it with a small program and podman, which starts containers.\nOn the computer, **each answer was “yes”**: it could read your files and your key, and reach the network.", pic: `A table with one column. What can the program do? On the computer: ${ran("On your computer")}.`, panel: scene("approveSandbox", 2) },
        { say: "In a container with no options, the program could not read your files or your key. But **the network was open**, so it could send out all that it gets.\nWith `--network none` and more options, only the last row says “yes”.", pic: `The same table with two more columns. In a container with no options: ${ran("In a container with no options")}. Its “yes” at the network is marked: open. In a closed container, with --network none and more options: ${ran("In a closed container")}. Wanted: only the last row says yes. A program that never ends: ${CLOSED["A program that never ends, in a closed container"]}.`, panel: scene("approveSandbox", 3) },
        { say: "What does it not stop? A folder that you share is open. Each address that you allow is a way out. A wrong result comes out too.\nAnd a container shares your system’s kernel: **a weaker wall** than a virtual machine.", pic: "The closed box with three openings, each marked: a shared folder, an allowed address, the result. Under it two walls. A thin one stands around a container: weaker, it shares the kernel of your system. A thick one stands around a virtual machine: stronger, it has a kernel of its own.", panel: scene("approveSandbox", 4) },
      ],
    },
    {
      id: "asksandbox", kind: "choice",
      ask: "A model writes code that draws a chart of the sales of May. The code runs in a closed container, and you see the chart. How does it get the numbers?",
      options: ["You put in a file with the sales of May", "You give it the key of the sales database", "You share the folder with all reports"], ok: 0,
      miss: {
        1: "Without a network, the key opens nothing. With a network, the key and all sales can go out.",
        2: "The code can read each report in there, and put it into the chart. It can also change or delete them.",
      },
      hint: "What is the least that this job needs?",
      then: ["Put in only what the job needs. Then there is nothing else in there that could come out."],
    },
    /* ---------- the build ---------- */
    {
      id: "build", kind: "build", title: "Build the limits and the approval", keep: "You wrote the look into the list, the two limits, and the check after the yes.",
      task: [
        "`find(customer, order, item)` gives back the entries of `LIST` for this item of this order. The model can write “Nord” or “chair”, so compare with the names of the shop.",
        "`list_says(row, amount, entries)` gives back `\"go on\"`, `\"a person\"` when a part was paid back and this one still fits, or `\"not allowed\"` when it is more than what is left.",
        "`who_says_yes(name, amount)` gives back `\"nobody\"`, `\"the customer\"`, `\"the shop\"` or `\"no tool\"`. A refund needs nobody when it keeps `ONE`, and also `DAY` together with `alone()`.",
        "`decide(entry, who, yes)` runs when somebody of the shop clicks. Only an entry that waits can change to `\"started\"`, `\"no\"` or `\"changed\"`, and `entry[\"by\"]` says who decided. A yes counts when the facts are still as in `entry[\"seen\"]`. For an entry that has started, `finish(entry)` pays. `act` and `click` are given, and call your functions.",
      ],
      ...BUILD,
      then: [
        "Ana’s second call finds the request that waits, so Ida reads one. And in the next chat?",
        "Then nothing is left, and the call ends. Nobody has to notice it. With a key from the call, 258 euros would have left.",
        "Ben’s model once asked for 120 euros two times. Here, the second call finds the first request, and it says “1 of 2”. So Ida asks him about the other chair.",
        "Real code needs three things more. Two computers look and write in one step. A request for an exception is an entry of its own kind. And money is counted in cents, so that no sum is wrong by a rounding error.",
      ],
      own: {
        say: "See for yourself what a closed container stops. This program runs another small program three times: on your computer, in a container, and in a closed container. It is free. It opens one connection to example.com, and sends nothing of yours.",
        steps: [
          { say: "Install Python and podman, and start podman. On a Mac or Windows, that is `podman machine init` and then `podman machine start`. The same options exist in docker, but we ran it with podman only.", links: [{ title: "Python", url: "https://www.python.org/downloads/" }, { title: "podman", url: "https://podman.io/docs/installation" }] },
          { say: "Save this code as `closed.py`.", code: { name: "the code", text: OWN_CLOSED, python: true } },
          { say: "Start it with an invented key. The first start downloads a small Python image. On Windows, set `SHOP_KEY` first, and write `py` in place of `python3`.", code: { name: "the command", text: "SHOP_KEY=secret-123 python3 closed.py" } },
        ],
        then: "Compare the three lists. Which line differs between the container with no options and the closed one? Then take `--network none` out of the list `CLOSED`, and run it again.",
      },
    },
  ],
  links: [
    { title: "Auto mode is now the default in Claude Code", from: "Anthropic", url: "https://claude.com/blog/auto-mode-default-in-claude-code", type: "Article", level: "Easy", length: "5 min", why: "The study with the 1,053 testers, told by the maker of the program.", part: "“Comparing manual review to auto mode” and “Auto mode outperforms manual permissions on safety”", ask: "Why do people look closer at a whole plan than at one command?" },
    { title: "Human-in-the-loop", from: "OpenAI Agents SDK docs", url: "https://openai.github.io/openai-agents-python/human_in_the_loop/", type: "Docs", level: "Medium", length: "10 min", why: "A short list of what a pause needs when it lasts for hours.", part: "“Long-running approvals” and “Recovering after a crash”", ask: "Why must the values of an action not come from the page of the person who approves?" },
    { title: "Interrupts", from: "LangGraph docs", url: "https://docs.langchain.com/oss/python/langgraph/interrupts", type: "Docs", level: "Medium", length: "10 min", why: "What runs again after a pause, with good and bad code next to each other.", part: "“Rules of interrupts”", ask: "Where do you put a payment, before or after the pause?" },
    { title: "How we contain Claude across products", from: "Anthropic", url: "https://www.anthropic.com/engineering/how-we-contain-claude", type: "Article", level: "Hard", length: "20 min", why: "Three kinds of closed rooms for agents, and what got out of them.", part: "“Patterns for containing agents” and “Trusting what the agent reads”", ask: "How did files leave a sandbox that worked perfectly?" },
  ],
  sources: [
    { title: "Auto mode is now the default in Claude Code", from: "Anthropic", url: "https://claude.com/blog/auto-mode-default-in-claude-code", year: 2026, backs: "143 of 1,053 testers stopped the dangerous command. Users say yes to 97% of the questions." },
    { title: "Refund and cancel payments", from: "Stripe docs", url: "https://docs.stripe.com/refunds", year: 2026, backs: "Refunds can’t be more than the customer paid." },
    { title: "Bypassing AI agent defenses with Lies-in-the-Loop", from: "Checkmarx", url: "https://checkmarx.com/zero-post/bypassing-ai-agent-defenses-with-lies-in-the-loop/", year: 2025, backs: "A long, harmless text hid the real command, and every developer in the test said yes. The page gives no number." },
    { title: "A practical guide to building agents", from: "OpenAI", url: "https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf", year: 2025, backs: "Rate each tool by its risk. A person looks at cancellations, large refunds and payments." },
    { title: "AI-powered coding tool wiped out a software company’s database", from: "Fortune", url: "https://fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure/", year: 2025, backs: "Replit’s chief confirms that its agent deleted data, and names the repairs." },
    { title: "Application Container Security Guide", from: "NIST", url: "https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-190.pdf", year: 2017, backs: "Containers share one kernel, so they are a weaker wall than a virtual machine." },
  ],
};
