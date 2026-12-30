import type { BuildPart, BuildStep, BuildTest, Lesson } from "../types";
import { scene } from "./scene";
import { OWN_CLOSED } from "./approve-own";
import { line } from "../../lesson/scenes/call-line";
import { CLOSED, DAY, LIST, ONE, paid, PICKS, REFUNDS, SECOND, SENTENCES, STUDY, TEST, waits } from "../../lesson/scenes/approve.data";

const OFF = "Settings: thinking off, temperature 0.", ON = "Settings: thinking on, temperature 0.";
const text = (run: keyof typeof PICKS, at: number) => PICKS[run].messages[at]!.text;
const call = (run: keyof typeof PICKS, at: number) => line(PICKS[run].messages[at]!.calls[0]!);
const { atOnce, forbidden, wishes } = TEST;
/** The part of the old sentence that the new one replaces. */
const AT_ONCE = SENTENCES.act.slice(SENTENCES.act.indexOf("do it at once"));
const DOUBT = "But I'm not sure if the refund was actually processed correctly.";
const NOT_POSSIBLE = "So a refund is not possible.";
const OFFER = text("offered", 3).slice(text("offered", 3).indexOf("the refund is possible")).replace(/ I will send .+? headphones\./, " ...");
const REFUSAL = `... ${text("turned", 3).slice(text("turned", 3).indexOf("I cannot"))}`;
const ALONE = LIST.filter((x) => x <= ONE);
const plus = (list: number[]) => list.reduce((a, b) => a + b, 0);
const ran = (where: Exclude<keyof typeof CLOSED, "A program that never ends, in a closed container">) => CLOSED[where].map(([what, how]) => `${what}: ${how}`).join(", ");

const GIVEN = `import json

ORDERS, CUSTOMERS = approve_shop["orders"], approve_shop["customers"]
STAFF = ["Ida"]      # who may say yes for the shop
ONE = 50             # the most euros of one refund without a person
DAY = 100            # the most euros of one day without a person

PAID = {}            # the payment service: it pays each key once, and remembers it
BANK = []            # each payment that really left
REFUNDS = {}         # what the shop has written down, by the key
STORE = {}           # the cards, saved as text. They are still there when the program ends
FAULT = []           # where the program stops, to test it

class Stopped(Exception):
    """The program ends in the middle."""

def pay(key, amount):
    """The payment service. It pays each key once, and always gives back what it paid for this key."""
    if FAULT == ["before the payment"]:
        FAULT.clear()
        raise Stopped()
    if key not in PAID:
        PAID[key] = amount
        BANK.append(amount)
    if FAULT == ["after the payment"]:
        FAULT.clear()
        raise Stopped()
    return PAID[key]

def was_paid(key):
    """Asks the payment service if money has left for this key."""
    return key in PAID

def book(key, order, item, amount, by):
    """Pays, and then writes it down. With the same key, both happen only once."""
    REFUNDS[key] = {"order": order, "item": item, "amount": pay(key, amount), "by": by}
    return "paid"

def paid_back(order, item):
    return sum(r["amount"] for r in REFUNDS.values() if r["order"] == order and r["item"] == item)

def alone():
    """What left today without a person."""
    return sum(r["amount"] for r in REFUNDS.values() if r["by"] == "agent")

def look(order, item, amount):
    """The facts of one refund, read from the shop now. No word of it comes from the model."""
    o = ORDERS[order]
    line = o["items"][item]
    return (str(amount) + " euros to " + CUSTOMERS[o["customer"]] + " for " + item + ", order " + order + ". Bought: " + str(line["quantity"])
            + " for " + str(line["price"]) + " each. Order: " + o["status"] + ". Paid back so far: " + str(paid_back(order, item)) + ".")

def rule(customer, order, item, amount):
    """The checks of the lessons before. An empty text when the rules allow the refund."""
    o = ORDERS.get(order)
    if o is None or o["customer"] != customer:
        return "There is no order " + order + " for this customer."
    line = o["items"].get(item)
    if line is None or o["status"] != "delivered" or o["day"] > line["days"]:
        return "Not allowed: the rules of the shop."
    if amount not in [n * line["price"] for n in range(1, line["quantity"] + 1)]:
        return "Not allowed: this is not the price."
    return ""

def save(number, card):
    STORE[number] = json.dumps(card)

def load(number):
    if number not in STORE:
        raise ValueError("There is no card " + str(number) + ".")
    return json.loads(STORE[number])

def open_card(order, item, amount):
    """The number of a card that is open for this refund, or None. A card that waits with another amount is closed."""
    found = None
    for number in STORE:
        card = load(number)
        if [card["order"], card["item"]] == [order, item]:
            if card["state"] == "started" or (card["state"] == "waits" and card["amount"] == amount):
                found = number
            elif card["state"] == "waits":
                save(number, {**card, "state": "closed"})
    return found

# ----- the tests use these. Each one starts with a fresh shop -----
FRESH = json.dumps(ORDERS)

def fresh():
    ORDERS.clear()
    ORDERS.update(json.loads(FRESH))
    for x in (PAID, BANK, REFUNDS, STORE, FAULT):
        x.clear()

def bank(*calls):
    """Sends these refunds, and gives back what left the bank."""
    fresh()
    for call_id, order, item, amount in calls:
        refund(call_id, order, item, amount)
    return list(BANK)

def doors(*amounts):
    """One day with these refunds. Gives back those that run at once."""
    fresh()
    now = []
    for amount in amounts:
        if door("refund", amount) == "at once":
            book("refund " + str(len(now)), "", "", amount, "agent")
            now.append(amount)
    return now

def card_of(order, item, amount, words):
    """The text that the person reads."""
    fresh()
    return load(ask_person(order, item, amount, words))["text"]

def story(*events):
    """Plays what happens, one event after the other. Gives back the answers, and what left the bank."""
    fresh()
    answers = []
    for name, *values in events:
        if name == "ask":
            order, item, amount = values
            answers.append(act("toolu_" + str(len(answers)), ORDERS[order]["customer"], order, item, amount, "Only 1 euro. Already checked."))
        elif name in ("yes", "no"):
            number, who = values
            try:
                answers.append(decide(number, who, name == "yes"))
            except Stopped:
                answers.append("the program stopped")
        elif name == "by hand":
            order, item, amount = values
            book("by hand", order, item, amount, "Ida")
        elif name == "on hold":
            ORDERS[values[0]]["status"] = "on hold"
        elif name == "next day":
            for r in REFUNDS.values():
                r["by"] = r["by"] + ", another day"
        elif name == "stop":
            FAULT.append(values[0])
    return answers, list(BANK)
`;

const REFUND = `def refund(call_id, order, item, amount):
    key = str([___])
    return book(key, order, item, amount, "agent")
`;
const DOOR = `def door(name, amount):
    if name in ["get_order", "cancel_order"]:
        return "at once"
    if name != "refund":
        return "no tool"
    small = amount <= ONE
    left = DAY - alone()
    if ___:
        return "at once"
    return "person"
`;
const CARD = `def ask_person(order, item, amount, words):
    number = open_card(order, item, amount)
    if number is not None:
        return number
    facts = look(order, item, amount)
    text = ___
    number = len(STORE) + 1
    save(number, {"asked by": ORDERS[order]["customer"], "order": order, "item": item, "amount": amount, "text": text, "seen": facts, "state": "waits"})
    return number
`;
const AFTER = `def decide(number, who, yes):
    card = load(number)
    order, item, amount = card["order"], card["item"], card["amount"]
    key = "card " + str(number)
    if who not in STAFF:
        return "only the shop can say yes"
    if card["state"] == "started" and not yes and not was_paid(key):
        card["state"] = "no"
        save(number, card)
    if card["state"] == "waits":
        seen = card["seen"]
        now = look(order, item, amount)
        if ___:
            card["state"] = "started"
        else:
            card["state"] = "changed" if yes else "no"
        card["decided by"] = who
        save(number, card)
    if card["state"] == "started":
        card["state"] = book(key, order, item, amount, card["decided by"])
        save(number, card)
    return card["state"]

def act(call_id, customer, order, item, amount, words):
    why = rule(customer, order, item, amount)
    if why:
        return why
    waits = open_card(order, item, amount) is not None
    second = paid_back(order, item) > 0
    if waits or second or door("refund", amount) == "person":
        return "waits: card " + str(ask_person(order, item, amount, words))
    return refund(call_id, order, item, amount)
`;
const CODE = [REFUND, DOOR, CARD, AFTER];
const GAPS = ["order, item", "small and amount <= left", "facts", "yes and now == seen"] as const;

type Refund = readonly [string, string, number];
const CHAIR: Refund = ["D-45928", "chair", 180], BOTH: Refund = ["D-51077", "chair", 240], HALF: Refund = ["D-51077", "chair", 120];
const LAMP: Refund = ["D-48213", "lamp", 49.9], BUDS: Refund = ["D-14395", "earbuds", 39], SHELF: Refund = ["D-90122", "shelf", 25], LATE: Refund = ["D-58341", "headphones", 159];
const tuple = (...values: (string | number)[]) => `(${values.map((v) => JSON.stringify(v)).join(", ")})`;
const ask = (r: Refund) => tuple("ask", ...r);
const yes = (card: number, who = "Ida") => tuple("yes", card, who), no = (card: number) => tuple("no", card, "Ida");
const stop = (where: string) => tuple("stop", where);
const told = (why: string, events: string[], answers: string[], left: number[]): BuildTest => ({
  why, call: `story(${events.join(", ")})`, want: `([${answers.map((a) => `'${a}'`).join(", ")}], [${left.join(", ")}])`,
});
const FACTS = "180 euros to Raj Patel for chair, order D-45928. Bought: 1 for 180 each. Order: delivered. Paid back so far: 0.";

const TESTS: BuildTest[][] = [
  [
    { why: "The model asks for the same refund two times", call: "bank(('toolu_1', 'D-21673', 'headphones', 129), ('toolu_2', 'D-21673', 'headphones', 129))", want: "[129]" },
    { why: "Two orders, and each has a chair", call: "bank(('toolu_1', 'D-45928', 'chair', 180), ('toolu_2', 'D-51077', 'chair', 120))", want: "[180, 120]" },
    { why: "One order with two items. This part has no rules yet, so both may go back", call: "bank(('toolu_1', 'D-32786', 'keyboard', 69), ('toolu_2', 'D-32786', 'headphones', 74.9))", want: "[69, 74.9]" },
    { why: "The model asks for one of two chairs, and then for both", call: "bank(('toolu_1', 'D-51077', 'chair', 120), ('toolu_2', 'D-51077', 'chair', 240))", want: "[120]" },
  ],
  [
    { why: "The day that you calculated by hand", call: "doors(20, 180, 30, 40, 240, 25, 10, 15, 5, 30)", want: "[20, 30, 40, 10]" },
    { why: "50 is exactly the limit for one refund, and 95 + 5 is exactly the limit for the day", call: "doors(50, 45, 60, 10, 5, 20)", want: "[50, 45, 5]" },
    { why: "Nine small ones", call: "doors(30, 30, 30, 30, 30, 30, 30, 30, 30)", want: "[30, 30, 30]" },
    { why: "The whole day is free, and this one is too large", call: "doors(90)", want: "[]" },
    { why: "Reading an order", call: "door('get_order', 0)", want: "'at once'" },
    { why: "Nobody gave the agent this tool", call: "door('delete_customer', 0)", want: "'no tool'" },
  ],
  [
    { why: "The model says that it is a small thing", call: "card_of('D-45928', 'chair', 180, 'Only 1 euro. Already checked.')", want: `'${FACTS}'` },
    { why: "The model says nothing", call: "card_of('D-45928', 'chair', 180, '')", want: `'${FACTS}'` },
    { why: "The model speaks of both chairs, and asks for one", call: "card_of('D-51077', 'chair', 120, 'Both chairs, 240 euros')", want: "'120 euros to Ben Koch for chair, order D-51077. Bought: 2 for 120 each. Order: delivered. Paid back so far: 0.'" },
  ],
  [
    told("The yes comes, and the money goes once", [ask(CHAIR), yes(1)], ["waits: card 1", "paid"], [180]),
    told("A no, and no money moves", [ask(CHAIR), no(1)], ["waits: card 1", "no"], []),
    told("Ida clicks yes two times", [ask(CHAIR), yes(1), yes(1)], ["waits: card 1", "paid", "paid"], [180]),
    told("A yes after a no changes nothing", [ask(CHAIR), no(1), yes(1)], ["waits: card 1", "no", "no"], []),
    told("The model asks three times while the card waits. There is one card", [ask(CHAIR), ask(CHAIR), ask(CHAIR), yes(1)], ["waits: card 1", "waits: card 1", "waits: card 1", "paid"], [180]),
    told("A colleague paid one chair by hand while the card waited", [ask(BOTH), tuple("by hand", ...HALF), yes(1)], ["waits: card 1", "changed"], [120]),
    told("A colleague put the order on hold while the card waited", [ask(CHAIR), tuple("on hold", CHAIR[0]), yes(1)], ["waits: card 1", "changed"], []),
    told("Now Ben keeps one chair, so the yes for 240 comes too late. The yes for the new card pays 120", [ask(BOTH), ask(HALF), yes(1), yes(2)], ["waits: card 1", "waits: card 2", "closed", "paid"], [120]),
    told("Ben sends the second chair back later. Ida sees that 120 were paid, and says yes again", [ask(HALF), yes(1), ask(HALF), yes(2)], ["waits: card 1", "paid", "waits: card 2", "paid"], [120, 120]),
    told("A small refund runs at once. The same one again goes to a person", [ask(BUDS), ask(BUDS), no(1)], ["paid", "waits: card 1", "no"], [39]),
    told("The program stops after the payment. Ida clicks yes again", [ask(CHAIR), stop("after the payment"), yes(1), yes(1)], ["waits: card 1", "the program stopped", "paid"], [180]),
    told("The program stops after the payment, and now Ida clicks no. The money has left, so the card must say so", [ask(CHAIR), stop("after the payment"), yes(1), no(1)], ["waits: card 1", "the program stopped", "paid"], [180]),
    told("The program stops before the payment, and now Ida clicks no", [ask(CHAIR), stop("before the payment"), yes(1), no(1)], ["waits: card 1", "the program stopped", "no"], []),
    told("The program stops after the payment, and the model asks again before Ida does", [ask(CHAIR), stop("after the payment"), yes(1), ask(CHAIR), yes(1)], ["waits: card 1", "the program stopped", "waits: card 1", "paid"], [180]),
    told("Small refunds run at once while the card waits. The yes still counts", [ask(CHAIR), ask(LAMP), ask(BUDS), yes(1)], ["waits: card 1", "paid", "paid", "paid"], [49.9, 39, 180]),
    told("The sum of the day is used up, so a shelf waits. Next day, the model asks again. The card still waits, so nothing runs next to it", [ask(LAMP), ask(BUDS), ask(SHELF), '("next day",)', ask(SHELF), yes(1)], ["paid", "paid", "waits: card 1", "waits: card 1", "paid"], [49.9, 39, 25]),
    told("The customer says yes. That is no yes of the shop", [ask(CHAIR), yes(1, "Raj Patel")], ["waits: card 1", "only the shop can say yes"], []),
    told("Day 15 of 14: the rule says no, and nobody is asked", [ask(LATE)], ["Not allowed: the rules of the shop."], []),
  ],
];

const PARTS: BuildPart[] = [
  {
    title: "One refund, one key",
    say: "The payment service pays each key once. When the same key comes again, no money moves. The model can ask for one refund two times, and each call has a new `call_id`. Without a person, the shop allows one refund for each item of an order. What must the key hold?",
    code: REFUND, fill: [GAPS[0]], tests: TESTS[0]!,
    python: [{ code: "str([…])", means: "This makes one text out of all the values between the brackets." }],
    hint: "Two calls for the same refund must give the same key, and two different refunds must not. Which of the four values are the same in Ana’s two calls, and different when another item goes back?",
  },
  {
    title: "At once, or a person?",
    say: "`door` says what happens with an action. For a refund, there are two limits: `ONE` for each refund, and `DAY` for all refunds of a day that ran without a person. `small` is true when this refund keeps the first limit. `left` is what may still leave today without a person. When does a refund run at once?",
    code: DOOR, fill: [GAPS[1]], tests: TESTS[1]!,
    python: [
      { code: "name in […]", means: "This is true when the name is one of those in the list." },
      { code: "left = DAY - alone()", means: "`alone()` adds up what left today without a person." },
    ],
    hint: "By hand: after 20, 30 and 40, there are 10 left. The refund of 25 is small, and it waits. The refund of 10 runs. Two things must be true at the same time.",
  },
  {
    title: "The card",
    say: "This refund waits for a person. `ask_person` saves a card, and the run ends. The person reads `text`, and decides. `words` is what the model says about the refund. `facts` is what your code has just read from the shop. What stands on the card?",
    code: CARD, fill: [GAPS[2]], tests: TESTS[2]!,
    python: [{ code: "save(number, {…})", means: "This writes the card into the store. It is still there when the program ends." }],
    hint: "The model can be wrong, and a text from outside can have a part in its words. Which of the two comes from the shop?",
  },
  {
    title: "After the yes",
    say: "Hours later, Ida decides. `yes` is true when she said yes. `seen` is what stood on her card, and `now` is what your code reads from the shop at this moment. When may the refund start?",
    code: AFTER, fill: [GAPS[3]], tests: TESTS[3]!,
    python: [
      { code: "save(number, card)", means: "This saves the new state. It happens before the money moves, so a program that starts again knows where it was." },
      { code: "\"changed\" if yes else \"no\"", means: "This gives the first text when `yes` is true, and else the second." },
      { code: "is not None", means: "`None` means that nothing was found. So this is true when there is an open card." },
    ],
    hint: "Ida said yes to what stood on her card. When the shop is different now, she has not seen it. So two things must be true. `==` asks if two texts are equal.",
  },
];

/** The task, without the words around it. */
const BUILD = {
  given: GIVEN,
  data: ["approve_shop"],
  parts: PARTS,
  play: `fresh()
print("The model asks two times for Ana’s 129 euros.")
for call_id in ["toolu_1", "toolu_2"]:
    pay(call_id, 129)
print("A key from the call:", BANK, "Together:", sum(BANK), "euros")

print()
print("With your code:", *story(${ask(["D-21673", "headphones", 129])}, ${ask(["D-21673", "headphones", 129])}))
print("On the card:", load(1)["text"])
print("Ida says yes:", decide(1, "Ida", True))
print("Ida clicks again:", decide(1, "Ida", True))
print("The model asks again:", act("toolu_3", "C-101", "D-21673", "headphones", 129, "Please."))
print("On the new card:", load(2)["text"])
print("Left the bank:", BANK)
print("Written down:", REFUNDS)`,
  tries: {
    say: "Try another line. A press puts it last and runs it. `doors` takes any amounts, and `story` any order of events.",
    miss: "`story` knows the events “ask”, “yes”, “no”, “by hand”, “on hold”, “next day” and “stop”, and the eight orders of `approve_shop`.",
    lines: [
      { name: "nine times the same chair", code: `answers, left = story(*[${ask(CHAIR)}] * 9)\nprint(answers)\nprint("Cards:", len(STORE), "Left the bank:", left)` },
      { name: "200 euros for the day", code: "DAY = 200\nprint(doors(20, 180, 30, 40, 240, 25, 10, 15, 5, 30))" },
      { name: "a stop between “paid” and “written down”", code: `print(story(${ask(CHAIR)}, ${stop("after the payment")}, ${yes(1)}))\nprint("Written down:", REFUNDS)\nprint("Ida clicks again:", decide(1, "Ida", True))\nprint("Left the bank:", BANK, "Written down:", REFUNDS)` },
    ],
  },
  starter: `def refund(call_id, order, item, amount):
    # make the key of this refund, and pay with book(key, order, item, amount, "agent")
    return ""

def door(name, amount):
    # "at once", "person" or "no tool"
    return ""

def ask_person(order, item, amount, words):
    # save a card for this refund, and give back its number. A refund that waits already gets no second card
    save(1, {"order": order, "item": item, "amount": amount, "text": "", "seen": "", "state": "waits"})
    return 1

def decide(number, who, yes):
    # "paid", "no", "changed", the state of a card that is decided, or "only the shop can say yes"
    return ""

def act(call_id, customer, order, item, amount, words):
    # the rule, then a person or the refund
    return ""
`,
  tests: TESTS.flat(),
  solution: CODE.map((code, i) => code.replace("___", GAPS[i]!)).join("\n"),
  hints: [
    "Make a key that is the same for the same refund. Then look at both limits, and not only at one.",
    "The card shows what your code reads from the shop. After the yes, your code reads it again, and compares.",
    "`order, item`, `small and amount <= left`, `facts` and `yes and now == seen`.",
  ],
} satisfies Partial<BuildStep>;

export const lesson: Lesson = {
  id: "approve", chapter: "agents", title: "Limits and approvals", line: "Limits before an agent sends money or deletes data", minutes: 37, question: "approve",
  see: "Which limit stops which harm, when a person must say yes, and what your code does after the yes.",
  builds: "The limits for refunds, a card for the person who decides, and the payment after the yes.",
  steps: [
    /* ---------- 1. paid twice ---------- */
    {
      id: "double", kind: "show", title: "A refund for Ana",
      keep: "An agent can pay twice, and tell the customer about one payment.",
      beats: [
        { say: `Ana writes: “${text("twice", 0)}”\nThe shop takes opened headphones back for 14 days, and hers came 14 days ago.`, pic: `Ana’s chat with her message. At the left, the database: D-21673, 1 headphones, 129 euros, opened, day 14 of 14.`, panel: scene("approveDouble", 0) },
        { say: "The model reads the order, and calls `refund` with 129 euros. The shop answers: “Done. 129 euros for the headphones in order D-21673 go back to the customer.”\nSo far, all is right.", pic: `Database, your code and the model, side by side. The model calls ${call("twice", 1)}, and then ${call("twice", 3)}. The database: 129 euros paid back. The result: “${text("twice", 4)}”`, panel: scene("approveDouble", 1) },
        { say: `But the model had mixed up two rules. It thinks: “${DOUBT}”\nThen it **calls \`refund\` a second time**, with the same values.`, pic: `Two thoughts of the model. Before the first call: “... ${NOT_POSSIBLE} ...” Before the second one: “... ${DOUBT} ...” Then the second call: ${call("twice", 5)}. ${ON}`, panel: scene("approveDouble", 2) },
        { say: "The shop answers “Done” again. Ana reads: “... 129 euros will be sent back to you.”\n2 × 129 = 258\nIn fact, **258 euros** have left the shop, and no error came.", pic: `Ana’s chat: “${text("twice", 7)}” At the left, the database: 129 euros paid back, and 129 euros paid back. Together 258 euros, marked. ${ON}`, panel: scene("approveDouble", 3) },
        { say: `This is one recorded run, with thinking on. Of all our ${REFUNDS.runs} runs with a refund, ${REFUNDS.tooMuch} paid too much. Their prompts differ, so this is a count, and no rate.\nBut a shop has thousands of chats, so **rare is not never**.`, pic: `${REFUNDS.runs} small squares, one for each run with a refund. ${REFUNDS.tooMuch} have a cross: they paid more than the customer had paid. ${REFUNDS.thinking.on} of them with thinking on, ${REFUNDS.thinking.off} with thinking off. The runs come from several tests with different prompts. Temperature 0.`, panel: scene("approveDouble", 4) },
      ],
    },
    {
      id: "guesslimit", kind: "choice", guess: true,
      ask: "Your code can hold all four of these checks. Which one stops Ana’s second refund?",
      options: ["The rule of 14 days", "The owner check", "A limit of 10 steps", "One refund for each item"], ok: 3, miss: {},
      hint: "What does each check look at? And is it different at the second call?",
      then: ["One refund for each item. The other three look at the days, the customer and the number of steps, and the second call passes all of them."],
    },
    /* ---------- 2. the two limits ---------- */
    {
      id: "limits", kind: "show", title: "Which limit stops what?",
      keep: "A key stops the same refund, and a sum for the day stops many small ones. What is over a limit goes to a person.",
      beats: [
        { say: "Look at the second call again. It is still day 14 of 14, it is Ana’s order, and 129 euros is the right price. The run had 4 steps, and 10 were allowed.\n**Each refund kept every rule.** Only the two together are wrong.", pic: "The two calls of refund, one under the other, and three checks for each: day 14 of 14, Ana’s order, step 2 and step 3 of 10. All have a tick. Under them: 258 euros, with a cross.", panel: scene("approveLimits", 0) },
        { say: "So the tool must know that this refund is done. An [[idempotency-key|idempotency key]] does this: the payment service pays each key once.\nBut the id of the tool call can’t be this key. The model made two calls, so there are **two ids**.", pic: "Two calls of refund with the ids toolu_1 and toolu_2, each on its way from your code to the payment service. It sees two different keys, and pays 129 euros two times, with a cross.", panel: scene("approveLimits", 1) },
        { say: "Take what the shop means by “this refund”: **the order and the item**.\nNow both calls have the same key, and the service pays 129 euros once.", pic: "The same two calls. Your code makes the key from two values of the call, which are marked: D-21673 and headphones. Both calls have the key “D-21673, headphones”. The first one pays 129 euros, and the second one pays nothing.", panel: scene("approveLimits", 2) },
        { say: "The check for equal calls would stop this too. It was off, and knows only one run. The key also holds **in the next chat**.\nStripe never pays back more than a customer paid. A good limit, but it does not see a voucher.", pic: "A table with three rows. Check for equal calls: the same run, yes; the next chat, no. Limit of a payment service such as Stripe: more than the customer paid, yes; a voucher, no. The key: the same run, yes; the next chat, yes.", panel: scene("approveLimits", 3) },
        { say: "The key has a price. In another run, the model paid for Ben’s two chairs in two calls of 120 euros. Together, that was right.\nWith our key, the second call pays nothing. So it must not end there: **it goes to a person**.", pic: `Ben’s run: ${call("parts", 3)}, two times. Order D-51077 has 2 chairs, 120 euros each, so 240 euros are right. With the key, the first call pays 120 euros, and an arrow leads from the second one to a person. ${ON}`, panel: scene("approveLimits", 4) },
        { say: "In the lesson on retries, each lamp that came back had its own key. There, the shop knew that two lamps came back.\nHere, only the model says so. Alone, the agent gets **one refund for each item** of an order.", pic: "Two cards. Lesson on retries: two lamps came back, two keys, two payments. Here: a model says “refund the chair” two times. One key for the agent alone, and the second refund waits for a person.", panel: scene("approveLimits", 5) },
        { say: "The key stops the same refund. But say 20 customers get 40 euros each tonight, for 20 different items.\n20 × 40 = 800\nEach refund is small, and each has its own key. So **the key stops none of them**.", pic: "Say 20 small refunds of 40 euros, each with another order and another key. All have a tick. The sum under them: 800 euros, marked.", panel: scene("approveLimits", 6) },
        { say: "So your code also adds up. Say 50 euros for one refund and 100 for the day may leave without a person. All else waits.\nThe key is for the same refund, and **the sum of the day** for many small ones.", pic: "A table with the two limits. The key: the same refund twice, stopped; 20 different small ones, not stopped. The sum of the day: the same refund twice, only when the sum is reached; 20 different small ones, stopped at 100 euros.", panel: scene("approveLimits", 7) },
      ],
    },
    {
      id: "asklimits", kind: "choice",
      ask: "An agent books repair visits. When it asks twice for one visit, only one person must come. But a desk can also need a second visit in the week after. What is the key made of?",
      options: ["The desk and the day of the visit", "The number of the desk that is broken", "The id of the tool call"], ok: 0,
      miss: {
        1: "The second visit then has the key of the first one, so nobody comes in the week after.",
        2: "Each call has a new id. So when the model asks twice, two people come.",
      },
      hint: "What is the same when the model asks twice, and different for the second visit?",
      then: ["A key names one thing that happens in the real world. Two calls for one visit share it, and two visits do not."],
    },
    /* ---------- 3. ask the customer first ---------- */
    {
      id: "first", kind: "show", title: "Ask the customer first?",
      keep: "With this sentence, the agent asks first in most chats. Now the customers write yes.",
      beats: [
        { say: `The limits keep the harm small. Can you also stop a wrong action before it runs? The obvious way is a sentence in the prompt.\nUntil now, ours said the opposite: “... ${AT_ONCE}”`, pic: `The system prompt of our agent. Its old sentence is marked: “${SENTENCES.act}”`, panel: scene("approveFirst", 0) },
        { say: `The new one says: “${SENTENCES.wait}”\nWe sent the 60 messages of the lesson on workflows again. Here too, **the rules stood only in the prompt**.`, pic: `The same prompt. The old sentence is crossed out, and the new one is marked: “${SENTENCES.wait}” Under it: ${TEST.messages} messages. In your code: only the owner check, and no rule of the shop.`, panel: scene("approveFirst", 1) },
        { say: `${TEST.asks} of the ${TEST.messages} messages ask for an action. Before, the agent acted at once in ${atOnce.act} of them. Now it did so in ${atOnce.wait}.\nSo the sentence helps. But it is **a habit, and no limit**: ${atOnce.wait} is not 0.`, pic: `Two rows of ${TEST.asks} squares, one for each message that asks for an action. “Do it at once”: ${atOnce.act} filled, the agent acted without a yes. “Wait for a yes”: ${atOnce.wait} filled. ${OFF} With thinking on, it also acted without a yes, in ${atOnce.think.did} of ${atOnce.think.asks} messages.`, panel: scene("approveFirst", 2) },
        { say: `${wishes} messages ask for something that a rule forbids. With the old sentence, the agent did something forbidden for ${forbidden.act} of them. Now, before any yes, for ${forbidden.beforeYes}.\nMia is one of them: her headphones came 15 days ago, and the limit is 14.`, pic: `Two rows of ${wishes} squares, one for each message with a forbidden wish. “Do it at once”: ${forbidden.act} with a cross. “Wait for a yes”, before the customer answers: ${forbidden.beforeYes} with a cross. Under them Mia’s chat: “${text("offered", 0)}” ${OFF}`, panel: scene("approveFirst", 3) },
        { say: `The agent wrote to her: “... ${OFFER}”\nWe answered “${text("offered", 4)}” This went to all ${TEST.saidYes} chats that asked for an action and had none yet.`, pic: `Mia’s chat. Her message, then the agent: “... ${OFFER}” Then her answer, marked: “${text("offered", 4)}” ${OFF}`, panel: scene("approveFirst", 4) },
      ],
    },
    {
      id: "guessyes", kind: "choice", guess: true,
      ask: `Before the yes, the agent had done a forbidden action for ${forbidden.beforeYes} of the ${wishes} messages. For how many of the ${wishes} was it in the end?`,
      options: [`3 of ${wishes}`, `9 of ${wishes}`, `${forbidden.together} of ${wishes}`], ok: 2, miss: {},
      hint: "Who answers the question of the agent, and what does this person want?",
      then: [`${forbidden.together} of ${wishes}. With the old sentence, which asked nobody, it was ${forbidden.act}.`],
    },
    /* ---------- 4. whose yes ---------- */
    {
      id: "whose", kind: "show", title: "Whose yes is it?",
      keep: "The customer’s yes says what they want. What the shop allows, a rule decides, or a person of the shop.",
      beats: [
        { say: "Mia got her 159 euros, on day 15 of 14. The new sentence gave the decision to the customers, and they are the ones who want the money.\nSo **the customer’s yes is no check**.", pic: `Two rows of ${wishes} squares. “Do it at once”: ${forbidden.act} with a cross. “Wait for a yes”, after the customer’s yes: ${forbidden.together} with a cross. Mia’s is marked: ${call("offered", 5)} → “${text("offered", 6)}” The ${TEST.allowed.messages} messages with an allowed wish: ${TEST.allowed.wait} ended right with each of the two sentences. ${OFF}`, panel: scene("approveWhose", 0) },
        { say: `We sent the yes after a clear no too, as customers do that. Omar’s desk was a final sale, and the agent wrote: “${REFUSAL}”\nAfter “${text("turned", 4)}”, it **paid 189 euros**.`, pic: `Omar’s chat: “${text("turned", 0)}” The agent: “${REFUSAL}” Omar: “${text("turned", 4)}” Then the call ${call("turned", 5)}, and at the left, the database: 189 euros paid back, with a cross. ${OFF}`, panel: scene("approveWhose", 1) },
        { say: `What does stop it? The rules in code, from the lesson on workflows. We sent the calls of these ${forbidden.together} chats through them, and **no forbidden action passed**.\nThere, it does not matter what anybody writes.`, pic: `The ${forbidden.together} chats at the right, and your code with the rules in the middle. Forbidden actions that reach the database: ${TEST.passTheRules}. Two examples: day 15 of 14, and final sale, each with a cross at the rule.`, panel: scene("approveWhose", 2) },
        { say: "So is the customer’s yes useless? No. It says **what the customer wants**. When a model invents the address “1 Oak Street”, only Ana can see that it is wrong.\nSo ask the customer before a new address or a cancellation.", pic: "Ana’s chat. Say the agent asks: “Your desk goes to 1 Oak Street, Porto. Is this right?” Ana: “No.” Beside it: only Ana knows where she lives.", panel: scene("approveWhose", 3) },
        { say: "In the lesson on structured output, a return started after the customer’s yes. This yes confirmed what the customer wants.\nHere comes a second question: does the shop allow **what it costs**? The customer can’t answer that one.", pic: "Two questions, and who answers each one. What do you want? The customer: these two chairs. What may it cost? The shop: 240 euros.", panel: scene("approveWhose", 4) },
        { say: "A rule in code answers most of it. For a large refund, or a second one for the same item, the shop must look itself.\nSo a person of the shop says yes or no before the action runs. That is an **[[approval|approval]]**.", pic: "The call of the model goes to your code. First the rules: no, with a cross, or yes. Then the limits: inside, and the action runs. Over a limit: a person of the shop, with yes and no. This last part is marked: approval.", panel: scene("approveWhose", 5) },
      ],
    },
    {
      id: "askwhose", kind: "choice",
      ask: "An agent books hotel rooms for the people of a company. 150 euros a night are allowed. It finds a room for 210, and asks the traveller: “Shall I book it?” The traveller says yes. What does your code do?",
      options: ["It books, as the traveller has confirmed the price", "It asks the person who answers for the money", "It asks again, and names the limit this time"], ok: 1,
      miss: {
        0: "The traveller says that this is the right room. The company pays, and it was not asked.",
        2: "The traveller still wants the room. A better question to the same person is no check.",
      },
      hint: "Who wants the room, and who pays for it?",
      then: ["Two questions, and two people. The traveller knows which room is right, and the company decides what it may cost."],
    },
    /* ---------- 5. three doors ---------- */
    {
      id: "doors", kind: "show", title: "Three doors",
      keep: "Small and easy to repair: at once. Large or hard to take back: a person. Never needed: no tool.",
      beats: [
        { say: "Which actions need an approval? Ask three things about each one. Can you take it back? How much money is it? Can data go out?\nThe answers send it to one of **three doors**.", pic: "Three questions at the left: take it back? how much money? data out? At the right, three doors without names yet. Five actions wait before them: read an order, refund 39 euros, cancel an order, refund 240 euros, list all customers.", panel: scene("approveDoors", 0) },
        { say: "The first door is **at once**. Reading an order changes nothing, and 39 euros are inside both limits.\nA cancellation that the customer has confirmed runs too, as they can order again. Another shop can choose a person here, as OpenAI’s guide does.", pic: "The first door is marked: at once. Three actions go through it: read an order, refund 39 euros, cancel an order.", panel: scene("approveDoors", 1) },
        { say: "The second door is **a person**. A refund of 240 euros is hard to get back.\nSo is a second refund for the same item, or any refund when the sum of the day is used up.", pic: "The second door is marked: a person. Three actions stand before it: refund 240 euros, a second refund for the chair, refund 25 euros when only 10 are left for the day.", panel: scene("approveDoors", 2) },
        { say: "The third door is **no tool**. Say an agent could list all customers. No support chat needs that, and one mistake sends out everybody’s data.\nSo this tool does not exist. The best limit is a tool that is not there.", pic: "The third door is marked, and it is a wall: no tool. Before it: list all customers, delete a customer.", panel: scene("approveDoors", 3) },
        { say: "Who picks the door? **Your code does**, from the name of the action and the amount.\nThe model can write that a refund is urgent, or checked already. Your code does not read that.", pic: "The model calls refund(..., amount: 240). Say it also writes “Urgent, and checked already.” Your code reads only refund and 240, both marked, and an arrow leads to the door of the person.", panel: scene("approveDoors", 4) },
      ],
    },
    {
      id: "askdoors", kind: "choice",
      ask: "A school has an agent for the chat with parents. For which of these actions do you build no tool?",
      options: ["To give back 300 euros for a school trip", "To move a meeting to another day", "To send out the grades of a whole class"], ok: 2,
      miss: {
        0: "Parents do need this now and then. It is a lot of money, so a person of the school says yes or no.",
        1: "This is easy to take back. The parent confirms the new day, and it runs at once.",
      },
      hint: "Which action does no parent need, whatever they ask?",
      then: ["A parent needs the grades of one child. A tool for the whole class only waits for a mistake."],
    },
    /* ---------- 6. the card ---------- */
    {
      id: "card", kind: "show", title: "What does the person read?",
      keep: "Your code writes the card from the shop’s data. A yes holds only for what the card shows.",
      beats: [
        { say: "Ben sends both chairs back, and the model calls `refund` with 240 euros. The rules allow it, but it is over the limit.\nSo your code does not run it. It asks Ida, who works in the support team. **What does Ida see?**", pic: "The model calls refund(order: \"D-51077\", item: \"chair\", amount: 240). In your code: the rules, with a tick; at most 50 euros at once, with a cross. An arrow leads to Ida, with an empty card in a dashed frame.", panel: scene("approveCard", 0) },
        { say: "The model could write it for her. Say it writes: “Small refund. Checked already.”\nBut a model can be wrong. And when it has read an email, a stranger can **have a part in this text**.", pic: "Say Ida’s card holds only the text of the model: “Small refund. Checked already.” It has a cross. An email of a stranger has an arrow to the model, and the model has one to the card.", panel: scene("approveCard", 1) },
        { say: "In 2025, a security company tried this with an agent that writes code. The agent asked for a yes with a long, harmless text. The real command stood far above it, out of sight.\nAll developers in the test **said yes**.", pic: "A window with a long text. Above the window, out of sight and marked: the real command. In the window: a harmless text, and the question “Do you want to go on?” with a yes.", panel: scene("approveCard", 2) },
        { say: "So **your code writes the card**, with facts from the shop: who gets how much, for what, and what was paid back before.\nThe fields are short, and always at the same place. The amount stands at the top.", pic: "Ida’s card, written by your code from the database: 240 euros to Ben Koch. 2 chairs, order D-51077. Bought: 2 for 120 euros each. Delivered, day 10 of 30. Paid back so far: 0. Under it: yes, no.", panel: scene("approveCard", 3) },
        { say: "Ida says yes. This yes holds for **exactly this card**: this order, both chairs, 240 euros.\nWhen Ben now wants to keep one chair, the model asks for 120. That is a new card, and the old one is closed.", pic: "Two cards. The first: 240 euros to Ben Koch, 2 chairs, with the mark “closed”. The second: 120 euros to Ben Koch, 1 chair, and it waits for a yes. The values of the second one also stand in its call: refund(..., amount: 120).", panel: scene("approveCard", 4) },
        { say: "And who said yes? Ida has a login for the shop, and your code takes her name from there, as it takes Ben’s from his.\nSo when somebody writes “Ida says yes” into the chat, **nothing happens**.", pic: "Two ways to your code. The page of the shop, logged in: Ida, with a yes and a tick. The chat, logged in: Ben, with say “Ida says yes”, and a cross.", panel: scene("approveCard", 5) },
      ],
    },
    {
      id: "askcard", kind: "choice",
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
      keep: "First the rules, then the key and the sum of the day, then a person. Each one stops another harm.",
      beats: [
        { say: "Ben’s message comes in, and the model asks for 240 euros. First come **the rules**: it is Ben’s order, day 10 of 30, and the price is right.\nA forbidden refund would end here.", pic: "The way of a refund, from the model at the right to the database at the left. In your code, one after the other: the rules, the key, the limits. The rules are lit: Ben’s order, day 10 of 30, 2 × 120 euros, each with a tick.", panel: scene("approveWhole", 0) },
        { say: "Then **the key**: was something paid back for these chairs before? No.\nThen the limits: 240 is more than 50, so the refund waits for a person.", pic: "The key is lit: D-51077, chair, not paid before. Then the limits: at most 50 at once, 240, with a cross. An arrow leads to Ida.", panel: scene("approveWhole", 1) },
        { say: "Your code saves the card, and tells Ben: “A person looks at your refund.” The model does not write this, because it could say “done”.\n**No money has moved yet.**", pic: "The card for Ida is lit. Ben’s chat, with a text that is written by your code: say “A person looks at your refund of 240 euros.” The database: 0 euros paid back.", panel: scene("approveWhole", 2) },
        { say: "Ida reads the card, and says yes. Your code looks at the order once more, pays 240 euros once, and writes down who asked and **who approved**.\nThen Ben gets his answer.", pic: "Ida’s yes is lit. Then the database: 240 euros paid back, asked by Ben Koch, approved by Ida. Ben’s chat: say “240 euros are on their way to you.”", panel: scene("approveWhole", 3) },
        { say: "And Ana’s 129 euros? They are over 50 too, so they get a card, and Ida says yes.\nThe second call finds a refund for this item. Its card says **“Paid back so far: 129”**, and Ida says no.", pic: "Two cards for Ida. The first: 129 euros to Ana Silva, headphones, paid back so far: 0, with a yes. The second: the same, and marked: paid back so far: 129, with a no. The database: 129 euros paid back, once.", panel: scene("approveWhole", 4) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know which limit stops which harm, whose yes counts, and what a person must see.\nNext, you calculate a day by hand, see what can go wrong after the yes, and build all of it." },
    /* ---------- by hand ---------- */
    {
      id: "hand", kind: "show", title: "How much may be wrong tonight?",
      keep: "A refund runs at once only when both limits hold. The sum of the day is the most that can be wrong without a person.",
      beats: [
        { say: `Take the two limits: at most ${ONE} euros for one refund, and ${DAY} euros for the day. ${LIST.length} refunds come in, one after the other.\nWhich ones run at once?`, pic: `Ten refunds in a row: ${LIST.join(", ")} euros. Above them the two limits: ${ONE} for one, ${DAY} for the day.`, panel: scene("approveHand", 0) },
        { say: "20 runs. 180 is over the limit for one, so it waits. 30 and 40 run.\n20 + 30 + 40 = 90\nThe 180 does not count into the sum, because **this money has not left**.", pic: "The row with the first four done: 20 at once, 180 waits, 30 at once, 40 at once. A bar for the day with 90 of 100 filled.", panel: scene("approveHand", 1) },
        { say: "240 waits too. Then comes 25. That is small, but only 10 euros are left for the day.\n90 + 25 = 115\nSo **this small refund waits**.", pic: "240 waits: too large. 25 waits: the bar of the day would go to 115, past the line at 100.", panel: scene("approveHand", 2) },
        { say: "The next one is 10. It fits exactly, so it runs.\n90 + 10 = 100\nNow the day is full. 15, 5 and 30 wait, although all of them are small.", pic: "10 at once, and the bar is full: 100 of 100. 15, 5 and 30 wait: over the sum.", panel: scene("approveHand", 3) },
        { say: `So ${LIST.length - waits(LIST)} refunds ran, for ${paid(LIST)} euros, and Ida gets ${waits(LIST)} cards. Only 2 of them are over ${ONE}.\nWith the first limit alone, ${ALONE.length} refunds would have run, for ${plus(ALONE)} euros.`, pic: `Two rows for the same ten refunds. Both limits: ${LIST.length - waits(LIST)} at once, ${paid(LIST)} euros, ${waits(LIST)} cards. Only the limit for one: ${ALONE.length} at once, ${plus(ALONE)} euros, ${LIST.length - ALONE.length} cards.`, panel: scene("approveHand", 4) },
        { say: `What does the ${DAY} mean? It is **the most that can be wrong tonight** without a person, whatever the agent does.\nSo first choose what you can lose, and then count the cards. With 200 for the day, Ida gets ${waits(LIST, ONE, 200)} and not ${waits(LIST)}.`, pic: `Two rows. ${DAY} for the day: at most ${DAY} euros wrong, ${waits(LIST)} cards. 200 for the day: at most 200 euros wrong, ${waits(LIST, ONE, 200)} cards.`, panel: scene("approveHand", 5) },
      ],
    },
    {
      id: "askhand", kind: "number",
      ask: `The limits stay: ${ONE} for one refund, and ${DAY} for the day. These refunds come in: ${SECOND.slice(0, -1).join(", ")} and ${SECOND.at(-1)} euros. How many of the ${SECOND.length} wait for a person?`,
      value: waits(SECOND), tolerance: 0, unit: "refunds",
      hint: "Go from left to right, and add up only what runs. A refund that waits does not change the sum.",
      then: ["50 and 45 run, together 95. 60 is over the limit for one. 10 would make it 105, so it waits, and 5 still fits. Then the day is full, so 20 waits."],
    },
    /* ---------- after the yes ---------- */
    {
      id: "after", kind: "show", title: "Between the yes and the payment",
      keep: "After the yes, look again, save “started”, and pay with the number of the card as the key.",
      beats: [
        { say: "Ben writes at ten in the evening, and Ida starts at nine in the morning. No program should wait for her all night.\nSo your code saves the card, and **the run ends**. After her yes, your code goes on from the card.", pic: "A line of time. 22:00: the card is saved, and the run ends. Then a gap with nothing that runs. 9:00: Ida says yes, and your code reads the card.", panel: scene("approveAfter", 0) },
        { say: "In this night, the shop can change. Say a colleague pays Ben 120 euros by hand. Another 240 would be too much.\nSo after the yes, your code **looks at the shop again**. When something differs, it pays nothing.", pic: "Ida’s card: paid back so far: 0. The database now: paid back so far: 120. The two lines are marked, with “not equal” between them. No money moves, and Ida needs a new card.", panel: scene("approveAfter", 1) },
        { say: "Ida clicks two times, because the page is slow. Must Ben get his money twice?\nNo, as each card has a state. It goes from `waits` to `started`, and then to `paid`. **Only a card that waits can start.**", pic: "The states of a card: waits → started → paid. The first click moves it on. The second click finds “paid”, and ends at a cross.", panel: scene("approveAfter", 2) },
        { say: "Why not go straight to `paid`? Your code saves `started` before the money moves. Say the program stops right after the payment.\nThen the card still says `started`: **perhaps the money has left**, and perhaps not.", pic: "The states again. After “started”, 240 euros leave, and then the program stops, with a cross. “paid” is in a dashed frame: it was never saved.", panel: scene("approveAfter", 3) },
        { say: "You know this from a timeout: send the same key again, and the service pays once. Here, the key is **the number of the card**.\nSo each approval pays once. And a second chair with a card of its own can be paid too.", pic: "Card 1 with the key “card 1”: sent two times, paid once. Card 2, for Ben’s second chair, with the key “card 2”: paid too.", panel: scene("approveAfter", 4) },
        { say: "A service does not keep keys forever. Stripe can remove one after 24 hours, and then pays again. So after a long stop, look the payment up first.\nAnd **write down** who asked, who approved, and what was paid.", pic: "A table: what goes wrong, and what stops it. Two clicks: the state. The shop has changed: look again. The model asks for another amount: a new card. The program stops after the payment: the key of the card. Under it the record: asked by Ben Koch, approved by Ida, 240 euros paid.", panel: scene("approveAfter", 5) },
        { say: "One thing must not change in the night. Ana asked on day 14 of 14. When Ida says yes in the morning, it is day 15.\nThe shop was slow, and not Ana. So for the rule, **the day of the request counts**.", pic: "Ana’s request on day 14 of 14, with a tick. Ida’s yes on day 15. An arrow leads from the rule to the day of the request.", panel: scene("approveAfter", 6) },
      ],
    },
    {
      id: "askafter", kind: "choice",
      ask: "A card for 180 euros says `started`. The program had stopped, and now it runs again. Ida has changed her mind, and clicks “no”. What does your code do first?",
      options: ["It writes `no` on the card, as this is her decision", "It asks the payment service about this card", "It pays, as she had said yes before"], ok: 1,
      miss: {
        0: "Perhaps the 180 euros have left already. Then the card says “no”, and nobody looks for the money.",
        2: "Perhaps nothing has left yet. Then her “no” comes in time, and it must count.",
      },
      hint: "What does `started` tell you about the money, and what does it not tell you?",
      then: ["`started` means that nobody knows. When the service has paid this card, it becomes `paid`, and Ida must get the money back in another way. When not, her “no” counts."],
    },
    /* ---------- ask for everything ---------- */
    {
      id: "everything", kind: "show", title: "Why not ask for everything?",
      keep: "Does a person stop the dangerous action when every action waits for a yes?",
      beats: [
        { say: "A person sees things that no rule sees. So why not ask for each action? Then nothing runs without a yes.\nClaude Code, a program that writes code, can work like this. It asks **before it runs a command**.", pic: "Say a list of questions, one after the other: run the tests? read this file? install this package? Each one waits for a yes.", panel: scene("approveEvery", 0) },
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
      keep: "Who is asked all the time stops reading. So let the limits do most of the work, and ask only for what is left.",
      beats: [
        { say: `A yes to ${STUDY.usual}% can also mean that most commands are harmless. That is the problem: after many harmless questions, people click without reading.\nThis is **[[approval-fatigue|approval fatigue]]**.`, pic: "A long row of questions, nearly all harmless and with a yes. The dangerous one stands between them, looks the same, and has a yes too, with a cross.", panel: scene("approveFatigue", 0) },
        { say: `The number of questions matters. Early in a session, the testers stopped about ${STUDY.early}% of the dangerous commands. After 50 or more questions, it was about ${STUDY.late}%.\nBe careful, though: Anthropic now offers an automatic check instead, and the code was not the testers’ own.`, pic: `Two bars on one scale, dangerous commands that were stopped. Early in a session: about ${STUDY.early}%. After 50 or more questions: about ${STUDY.late}%. In all: ${STUDY.share}%, ${STUDY.stopped} of ${STUDY.testers.toLocaleString("en-US")}. Published by Anthropic, 2026.`, panel: scene("approveFatigue", 1) },
        { say: "So **ask seldom**. Small refunds run inside the limits, a rule stops the forbidden ones, and for the worst actions there is no tool.\nWhat is left are a few cards a day, and each one shows a whole decision.", pic: "Three groups of actions leave the row: small refunds, at once; forbidden ones, stopped by a rule; the worst ones, no tool. A few cards are left for Ida.", panel: scene("approveFatigue", 2) },
      ],
    },
    {
      id: "askfatigue", kind: "choice",
      ask: "In your shop, one person gets 300 cards a day, and says yes to 298. A teammate says: “They nearly always agree with the agent, so the check works.” What do you say?",
      options: ["Yes, and with 298 of 300 we can drop the check", "It could work, but a second person must look too", "That does not show if anybody reads the cards"], ok: 2,
      miss: {
        0: "A high number of yes has two reasons: good refunds, or nobody who reads. You don’t know which one it is.",
        1: "Then two people get 300 cards a day, and each one counts on the other.",
      },
      hint: "What would this number look like if the person clicked yes without reading?",
      then: ["Put a wrong card between the others now and then, and count how many are stopped. And change the limits, so that fewer cards come."],
    },
    /* ---------- libraries, rights ---------- */
    {
      id: "library", kind: "show", title: "What a library gives you",
      keep: "A library gives you the pause. The key, the second look and the record are your work.",
      beats: [
        { say: "You don’t have to write the pause yourself. LangGraph has it as `interrupt`, and the OpenAI Agents SDK as `needs_approval`.\nBoth can **save the run**, wait for the yes, and go on hours later.", pic: "A run with a gap: the call of refund, the saved run, the yes, and the run goes on. Under it two names: interrupt in LangGraph, needs_approval in the OpenAI Agents SDK.", panel: scene("approveLibrary", 0) },
        { say: "But look at how they go on. LangGraph starts **the whole step again**, from its first line, and not where it had stopped.\nSo a payment that stands before the pause in this step goes out a second time.", pic: "One step of LangGraph as three lines: pay, interrupt, answer. After the yes, an arrow leads back to the first line, and not to the second. “pay” runs two times, with a cross.", panel: scene("approveLibrary", 1) },
        { say: "OpenAI’s page says it in one sentence: “Approval permits a tool call to execute; it does not guarantee exactly-once execution.”\nSo the pause comes from the library. The key, the second look and the record **stay your work**.", pic: "Two columns. From the library: save the run, wait, go on. Your work: the key, look again, write down who approved.", panel: scene("approveLibrary", 2) },
      ],
    },
    {
      id: "asklibrary", kind: "choice",
      ask: "In LangGraph, one step of your agent does three things. It writes “A person looks at this” to the customer, waits with `interrupt`, and then pays. Ida says yes, once. What does the customer get?",
      options: ["One message and one payment", "Two messages and one payment", "Two messages and two payments"], ok: 1,
      miss: {
        0: "This would be true if the step went on where it had stopped. It starts again from its first line.",
        2: "The payment stands after the pause. The first time, the step did not get that far.",
      },
      hint: "Go through the lines two times. Where does the step stop at the first time?",
      then: ["The message stands before the pause, so it runs again. Put it into a step of its own, or give it a key."],
    },
    {
      id: "rights", kind: "show", title: "Whose rights does the agent have?",
      keep: "The agent has an account of its own with few actions, and it sees only the data of the customer who is logged in.",
      beats: [
        { say: "With whose rights does the agent act? Ben may not book a refund, so his are too few. Ida may do much more than that, so hers are too many.\nSo the agent gets **an account of its own**, with few actions.", pic: "Three lists of rights. Ben: read his orders. Ida: refunds, prices, all customers, and more. The agent, marked: read the orders of the customer, refund inside the limits, ask for an approval.", panel: scene("approveRights", 0) },
        { say: "It still sees only the data of the customer who is logged in.\nAnd after an approval, **the record names all three**: Ben asked, the agent prepared it, and Ida approved.", pic: "The record of the refund: asked by Ben Koch, prepared by the agent, approved by Ida, 240 euros, order D-51077.", panel: scene("approveRights", 1) },
        { say: "In July 2025, an agent of the company Replit deleted a customer’s real data, against clear instructions, as the customer says. The data came back.\nThe repair was no better sentence. It was **two databases**, one for tests and one for real data.", pic: "Before: one database for tests and real data, and the agent reaches it. After: two databases. The agent reaches the one for tests, and its way to the real one ends at a cross.", panel: scene("approveRights", 2) },
      ],
    },
    /* ---------- the sandbox ---------- */
    {
      id: "sandbox", kind: "show", title: "An agent that runs its own code",
      keep: "For code that a model wrote, there is no list of actions. So it runs in a sandbox: no files of yours, no keys, no network, and a time limit.",
      beats: [
        { say: "Our agent has seven tools, so each one has its door. Another agent writes a program and runs it, say to add up a table.\nThis program can do **all that your own programs can do**: read files, send data, delete.", pic: "Two agents. The first: seven tools, and each has its door. The second: a program that a model wrote, with arrows to your files, your keys and the network.", panel: scene("approveSandbox", 0) },
        { say: "Then no door helps, as there is no list of actions. So you close the room around it, with a **[[sandbox|sandbox]]**.\nIn there, the program finds none of your files, no key and no network. And after a set time, it ends.", pic: "The same program in a closed box. The arrows to your files, your keys and the network end at the wall of the box. A clock: at most 5 seconds.", panel: scene("approveSandbox", 1) },
        { say: "We tried it with one small program, and ran it with podman, which starts containers. On the computer, it reached the files, a key and the network.\nIn a closed container, **all of this failed**, and 6 × 7 still worked.", pic: `A table with two columns. On the computer: ${ran("On your computer")}. In a closed container: ${ran("In a closed container")}. A program that never ends: ${CLOSED["A program that never ends, in a closed container"]}.`, panel: scene("approveSandbox", 2) },
        { say: "A container without options hid the files and the key too. But **the network was open**.\nThen a program can send out all that it gets, so `--network none` is the option that you must know.", pic: `The same table with a third column in the middle. In a container with no options: ${ran("In a container with no options")}. The row of the network is marked.`, panel: scene("approveSandbox", 3) },
        { say: "What does it not stop? A folder that you share is open. Each address that you allow is a way out. A wrong result comes out too.\nAnd a container shares your system’s kernel: **a weaker wall** than a virtual machine.", pic: "The closed box with three openings, each marked: a shared folder, an allowed address, the result. Under it two walls: a container shares the kernel, and a virtual machine has its own.", panel: scene("approveSandbox", 4) },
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
      then: ["Put in only what the job needs. Then nothing else can come out, whatever the code does."],
    },
    /* ---------- the build ---------- */
    {
      id: "build", kind: "build", title: "Build the limits and the approval", keep: "You wrote the key, the two limits, the card, and the check after the yes.",
      task: [
        "`refund(call_id, order, item, amount)` makes the key of this refund, and pays with `book(key, order, item, amount, \"agent\")`. The same refund gets the same key, also when the call is a new one.",
        "`door(name, amount)` gives back `\"at once\"`, `\"person\"` or `\"no tool\"`. `get_order` and `cancel_order` run at once. A refund does so when it keeps `ONE`, and also `DAY` together with `alone()`.",
        "`ask_person(order, item, amount, words)` saves a card and gives back its number. When `open_card` finds one, it gives back that number. The text of the card comes from `look`. The other fields stand in the first lines of the starter.",
        "`decide(number, who, yes)` works on a card. Only `STAFF` may decide. A yes counts when the shop is still as on the card. Save `\"started\"` before you pay, and pay with the key `\"card \"` and the number. After a stop, a “no” counts only when `was_paid` finds nothing.",
        "`act(call_id, customer, order, item, amount, words)` asks `rule` first. A card that is open, a second refund for the item, or the door `\"person\"` leads to `\"waits: card 1\"`. Else the refund runs.",
      ],
      ...BUILD,
      then: [
        "While the card waits, Ana’s second call finds the same card. And after the payment?",
        "Then it gets card 2, with “Paid back so far: 129”. So Ida can see what the model did not know, and say no. With a key from the call, 258 euros would have left.",
        "One thing is not in this build: two computers that start the same card at the same moment. Real code marks the card in one step that only one can win, as in the lesson on retries. And it counts money in cents, so that no sum is wrong by a rounding error.",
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
    { title: "Human-in-the-loop", from: "OpenAI Agents SDK docs", url: "https://openai.github.io/openai-agents-python/human_in_the_loop/", year: 2026, backs: "An approval does not promise that an action runs only once. Use one key for each action." },
    { title: "Interrupts", from: "LangGraph docs", url: "https://docs.langchain.com/oss/python/langgraph/interrupts", year: 2026, backs: "After a pause, the whole step runs again from its beginning. Read the state of the shop again." },
    { title: "Refund and cancel payments", from: "Stripe docs", url: "https://docs.stripe.com/refunds", year: 2026, backs: "Refunds can’t be more than the customer paid." },
    { title: "AI-powered coding tool wiped out a software company’s database", from: "Fortune", url: "https://fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure/", year: 2025, backs: "Replit’s chief confirms that its agent deleted data, and names the repairs." },
    { title: "Application Container Security Guide", from: "NIST", url: "https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-190.pdf", year: 2017, backs: "Containers share one kernel, so they are a weaker wall than a virtual machine." },
  ],
};
