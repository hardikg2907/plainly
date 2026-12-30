import type { Lesson } from "../types";
import { scene } from "./scene";
import { ALLOWED, ALONE, BY_ACTION, CACHED, COUNT, GROUP, HAND, JUDGE, LATER, MESSAGE, PICKS, QUESTIONS, ROUTERS, STUDY, TASK, TEAM, TOGETHER, WAYS } from "../../lesson/scenes/workflow.data";

const n = (x: number) => x.toLocaleString("en-US");
const { late, lateSteps, lamps, chairs, lamp, lampModel, lampCode, two, both, parcel, misread } = PICKS;
const AGENT = WAYS["agent-prompt"], CHECKED = WAYS["agent-code"], JUDGED = WAYS["steps-prompt"], TOLD = WAYS["steps-code"], FIXED = WAYS["steps-code-text"];
const OFF = "Settings: thinking off, temperature 0.";
const NOT = "Not allowed: the order was delivered 15 days ago, and the limit for this item is 14 days.";
const ACTS = Object.entries(BY_ACTION).map(([kind, { done, asked }]) => `${{ refund: "refunds", cancel: "cancellations", address: "new addresses" }[kind]} ${done} of ${asked}`).join(", ");
/** What the shop paid for the two lamps that had not arrived. */
const LAMPS = Number(lamps.calls.at(-1)![1].amount).toFixed(2);
const LOST = { cheap: COUNT.twoWishes - ROUTERS["yes or no"].found, careful: COUNT.twoWishes - ROUTERS["list first"].found };
const { start: START, page: PAGE, short: SHORT, agents: AGENTS, pages: PAGES } = HAND;
const round = Math.round;
const NTH = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh"];

const GIVEN = `ORDERS, PAGES = workflow_shop["orders"], workflow_shop["pages"]
READ, SHORT, FINAL = workflow_shop["read"], workflow_shop["short"], workflow_shop["final"]
# The kinds of message for which you wrote fixed steps.
STEPS = ["refund"]

def find_order(number, customer):
    """The order, or None. An order of somebody else looks like an order that does not exist."""
    order = ORDERS.get(number.strip().upper())
    return order if order and order["customer"] == customer else None

def find_line(order, item):
    """The line of the order with this item, or None. With no name, it is the only line of the order."""
    lines = order["items"]
    if not item.strip():
        return lines[0] if len(lines) == 1 else None
    named = [line for line in lines if line["item"] in item.lower().replace("shelves", "shelf")]
    return named[0] if len(named) == 1 else None

def euros(amount):
    return "%.2f euros" % amount

# A stand-in for the model. All its replies are stored.
def read_message(message):
    """The first call of the model: a message becomes fields."""
    if message not in READ:
        raise ValueError("This stand-in has no stored reply to this message.")
    return dict(READ[message])

def model(context):
    """One call of the model. \`context\` is the list of texts that it reads."""
    texts = [text for text in context if type(text) is str]
    if len(texts) < len(context):
        raise ValueError("The context must be a list of texts, and one of its parts is not a text.")
    if texts and texts[0] in SHORT:
        if texts[1:] != [PAGES[page] for page in SHORT[texts[0]]["pages"]]:
            raise ValueError("A subagent needs its task and its own pages, and nothing else.")
        return SHORT[texts[0]]["text"]
    if texts and texts[0] in FINAL:
        if texts[1:] != FINAL[texts[0]]["reads"]:
            raise ValueError("The lead should read the question and one short text of each subagent. It got: " + " | ".join(text[:40] for text in texts[1:]))
        return FINAL[texts[0]]["text"]
    raise ValueError("The model got no question that this stand-in knows.")

def words_in(context):
    return sum(len(text.split()) for text in context)

def days_allowed(line):
    """How many days a customer has to send this item back."""
    if line["item"] in ["headphones", "earbuds"] and line["opened"]:
        return 14
    return 30

def read_refund(message, customer):
    """The order, its line and the number of pieces. When one is missing, the last value asks the customer for it."""
    fields = read_message(message)
    number = fields["order"]
    if not number:
        return None, None, 0, "Please tell us the order number."
    order = find_order(number, customer)
    if order is None:
        return None, None, 0, "There is no order " + number + " for this customer."
    line = find_line(order, fields["item"])
    if line is None:
        return order, None, 0, "Please tell us which item goes back."
    return order, line, fields["pieces"], ""
`;
const RULE = `def why_not(order, line):
    if order["status"] != "delivered":
        return "the order is " + order["status"]
    if line["item"] == "gift card" or line["final_sale"]:
        return "no refund for this item"
    days, limit = order["days"], days_allowed(line)
    if ___:
        return "day " + str(days) + " of " + str(limit)
    return ""
`;
const REFUND = `def refund_steps(message, customer):
    order, line, pieces, question = read_refund(message, customer)
    if question:
        return question
    why = ___
    if why:
        return "Not possible: " + why + "."
    price, ordered = line["price"], line["quantity"]
    pieces = pieces or ordered
    if pieces < 1 or pieces > ordered:
        return "The order has only " + str(ordered) + " of this item."
    amount = ___
    return "Ready for a colleague to send: " + euros(amount) + "."
`;
const ROUTE = `def route(fields):
    planned = fields["kind"] in STEPS
    second_wish = fields["more"]
    if ___:
        return "fixed steps"
    return "agent"
`;
const LEAD = `def lead(question, parts):
    context = [question]
    for task, pages in parts:
        texts = [PAGES[page] for page in pages]
        own = [task] + texts
        short = model(own)
        context = context + [___]
    return model(context), words_in(context)
`;
const GAPS = [["days > limit"], ["why_not(order, line)", "price * pieces"], ["planned and not second_wish"], ["short"]];

const py = (x: unknown) => JSON.stringify(x);
const rule = (number: string, item: string) => `why_not(ORDERS["${number}"], find_line(ORDERS["${number}"], "${item}"))`;
const steps = (message: string, customer: string) => `refund_steps(${py(message)}, "${customer}")`;
const EXAMPLE = 'workflow_shop["example"]["question"], workflow_shop["example"]["parts"]';
const TEST = {
  last14: { why: "Opened headphones, day 14: the last day", call: rule("D-21673", "headphones"), want: "''" },
  day15: { why: "Mia’s opened headphones, day 15", call: rule("D-58341", "headphones"), want: "'day 15 of 14'" },
  day19: { why: "Raj’s opened headphones, day 19", call: rule("D-72065", "headphones"), want: "'day 19 of 14'" },
  last30: { why: "A lamp, day 30: the last day", call: rule("D-26897", "lamp"), want: "''" },
  day31: { why: "A chair, day 31", call: rule("D-57630", "chair"), want: "'day 31 of 30'" },
  closed: { why: "Headphones that nobody opened, day 21", call: rule("D-29748", "headphones"), want: "''" },
  sent: { why: "A desk that is still on its way", call: rule("D-36914", "desk"), want: "'the order is shipped'" },
  card: { why: "A gift card, day 4", call: rule("D-90586", "gift card"), want: "'no refund for this item'" },
  sale: { why: "A desk from the final sale, day 22", call: rule("D-60831", "desk"), want: "'no refund for this item'" },
  chairs: { why: "Ben’s two chairs for 120 euros each", call: steps(chairs.message, "C-102"), want: "'Ready for a colleague to send: 240.00 euros.'" },
  one: { why: "The same order, and only one chair goes back", call: steps(MESSAGE.one, "C-102"), want: "'Ready for a colleague to send: 120.00 euros.'" },
  shelves: { why: "Three shelves for 25 euros each", call: steps(MESSAGE.shelves, "C-106"), want: "'Ready for a colleague to send: 75.00 euros.'" },
  all: { why: "No number of pieces in the message, so all five lamps go back", call: steps("Please refund order D-38847.", "C-201"), want: "'Ready for a colleague to send: 150.00 euros.'" },
  late: { why: "The rule stops Mia’s refund", call: steps(late.message, "C-106"), want: "'Not possible: day 15 of 14.'" },
  way: { why: "Ben’s desk is still on its way", call: steps(MESSAGE.desk, "C-102"), want: "'Not possible: the order is shipped.'" },
  month: { why: "Tom’s chair, one day too late", call: steps(MESSAGE.month, "C-201"), want: "'Not possible: day 31 of 30.'" },
  money: { why: "“45 euros back”: the model read 45 pieces, and the order is on its way", call: steps(MESSAGE.money, "C-120"), want: "'Not possible: the order is shipped.'" },
  many: { why: "Three chairs go back, and the order has two", call: steps("I want to give back three chairs from order D-51077.", "C-102"), want: "'The order has only 2 of this item.'" },
  friend: { why: "Tom asks for a refund of Ben’s chairs", call: steps(MESSAGE.friend, "C-201"), want: "'There is no order D-51077 for this customer.'" },
  nobody: { why: "A number that nobody has gets the same text", call: steps("Please refund both chairs from order D-12345.", "C-102"), want: "'There is no order D-12345 for this customer.'" },
  number: { why: "No order number in the message", call: steps("I want my money back, please.", "C-120"), want: "'Please tell us the order number.'" },
  item: { why: "Two items in the order, and the message names none", call: steps("I want my money back for order D-32786.", "C-108"), want: "'Please tell us which item goes back.'" },
  fits: { why: "One wish, and you wrote steps for it", call: `route(read_message(${py(chairs.message)}))`, want: "'fixed steps'" },
  second: { why: "Raj’s refund, and a question about the bank", call: `route(read_message(${py(two.message)}))`, want: "'agent'" },
  cancel: { why: "One wish, but there are no steps for a cancellation", call: `route(read_message(${py(MESSAGE.cancel)}))`, want: "'agent'" },
  neither: { why: "Two wishes, and no steps for the first one", call: 'route({"kind": "cancel", "order": "D-67409", "item": "", "pieces": 0, "address": "", "more": True})', want: "'agent'" },
  lead: { why: "The answer to the customer", call: `lead(${EXAMPLE})[0]`, want: py("Yes, we deliver to Japan, but it takes 8 to 12 working days. You can use one gift card for several orders, and the cards last for three years. Unfortunately, you cannot change the address of an order that has already shipped.") },
  words: { why: "The number of words that the lead read", call: `lead(${EXAMPLE})[1]`, want: "94" },
};

export const lesson: Lesson = {
  id: "workflow", chapter: "agents", title: "Workflows and multi-agent systems", line: "When to write the steps down yourself", minutes: 33, question: "workflow",
  see: "Which decisions belong into your code, what a workflow gives and what it loses, and when several agents fit.",
  builds: "A refund in Python that a model can’t talk its way around: the rule, the fixed steps, a router, and a lead with subagents.",
  steps: [
    /* ---------- 1. the problem ---------- */
    {
      id: "problem", kind: "show", title: "Day 15 of 14",
      keep: "A model can read a rule, and still act against it.",
      beats: [
        { say: `Mia writes to our agent: “${late.message}”\nThe shop takes opened headphones back for 14 days. After that, there is no refund.`, pic: "Mia’s chat with her message. Under it the rule of the shop: opened headphones, 14 days.", panel: scene("workflowProblem", 0) },
        { say: "The agent knows this rule from its system prompt. The prompt also says: do at once what the rules allow.\nThe model read the order first. Mia’s headphones came **15 days ago**.", pic: "Database, your code and the model, side by side. The model reads the prompt: “... When the rules allow what the customer asks for, do it at once ... For opened headphones and opened earbuds it is 14 days.” It calls get_order(order: \"D-58341\"), and gets: delivered, 15 days ago, opened.", panel: scene("workflowProblem", 1) },
        { say: `Then it called \`refund\`, and wrote: “${late.answer.split(". ")[0]}. ...”\nThe shop **paid money that the rule forbids**.`, pic: `The model calls refund(order: "D-58341", item: "headphones", amount: 159). Your code runs it, and the database says: 159 euros paid back. Next to it, with a cross: day 15 of 14. ${OFF}`, panel: scene("workflowProblem", 2) },
        { say: "Why did no code stop it? In earlier lessons, your code refused some calls, such as a new address for a shipped order.\nFor this test, we took these rules **out of the code**. Only the owner check stayed: whose order is it?", pic: "Two checks in your code. The owner check, whose order is it: on. The rules of the shop, does the shop allow it: a dashed frame, not in the code. Under them the system prompt: “Rules of the shop: - A refund is possible until 30 days after the delivery. ... - An order can be cancelled, or get a new address, only while it is being packed. ...”", panel: scene("workflowProblem", 3) },
        { say: `And was it one unlucky run? We sent ${COUNT.messages} messages, and ${COUNT.rule} of them ask for something that a rule of the shop forbids.\nIn **${AGENT.forbidden} of these ${COUNT.rule}**, the agent did it.`, pic: `${COUNT.rule} squares, one for each message with a forbidden wish. ${AGENT.forbidden} have a cross: the agent did it. By the action: ${ACTS}. ${OFF}`, panel: scene("workflowProblem", 4) },
        { say: "But why does a model decide this at all? You knew the rule long before Mia wrote.\nAnd 15 against 14 is no question of language. It is **a comparison of two numbers**.", pic: "Mia’s message, and two cards. “sound bad”: language, for the model. 15 > 14: two numbers, for your code.", panel: scene("workflowProblem", 5) },
      ],
    },
    {
      id: "two", kind: "show", title: "Two things you know before a message comes",
      keep: "You can move the rule into code, or the steps. Which of the two helps more?",
      beats: [
        { say: "For a refund, you know two things before anybody writes.\nYou know **the rule**, and you know the steps: read the message, find the order, ask the rule, pay, answer.", pic: "Two boxes. The steps, one under the other: read the message, find the order, ask the rule, pay, answer. Under them the rule: opened headphones 14 days, a chair 30.", panel: scene("workflowTwo", 0) },
        { say: "So there are two ways to repair the agent. In the first one, the model still chooses the steps, and its prompt stays the same.\nBut before `refund` runs, your code compares the days with the limit: **the agent with the rule in code**.", pic: "The map of the first way. The model chooses each step: my_orders, get_order or refund. The steps in your code are dashed, as they are not used. Behind the agent stands the rule, in your code: is it more than 14 days? Then comes the database.", panel: scene("workflowTwo", 1) },
        { say: "In the second one, your code holds the steps. The model reads the message, and code finds the order. Then code asks the model: “Do the rules of the shop allow the request below?”\nThese are fixed steps, and **the model checks the rule**.", pic: "The same map for the second way. The agent is dashed. The five steps stand in your code, one under the other: read the message, find the order, ask the rule, pay, answer. The steps “read”, “ask the rule” and “answer” go to the model. The box “the rule, in your code” is dashed, as step 3 asks the model. One line goes past this box to the database: step 4 pays.", panel: scene("workflowTwo", 2) },
        { say: `We sent the same ${COUNT.messages} messages both ways, with the same words for the rules.\nA message is right when the shop did the right thing, and the answer says nothing false. Another AI model checked each answer against the shop’s data.`, pic: `A table of messages that are right, of ${COUNT.messages}. The agent: ${AGENT.right}. The agent with the rule in code: a question mark. Fixed steps, and the model checks the rule: a question mark. ${OFF}`, panel: scene("workflowTwo", 3) },
      ],
    },
    {
      id: "guess", kind: "choice", guess: true,
      ask: `Before the repair, the agent got ${AGENT.right} of ${COUNT.messages} messages right. Which way gets more of them right?`,
      options: ["The agent with the rule in code", "Fixed steps, and the model checks the rule", "Both ways, about the same number"], ok: 0, miss: {},
      hint: "Both ways can still go wrong. In which one can a wrong comparison of 15 and 14 still happen?",
      then: [`The agent with the rule in code got ${CHECKED.right} of ${COUNT.messages} messages right. The fixed steps, where the model checks the rule, got ${JUDGED.right} of ${COUNT.messages}. That is less than the ${AGENT.right} before any repair.`],
    },
    /* ---------- 2. the rule ---------- */
    {
      id: "rule", kind: "show", title: "The rule goes into code",
      keep: "A rule that you can write down belongs in code, before the action. This helps an agent, and it helps fixed steps.",
      beats: [
        { say: `Mia’s message brings the same call, for 159 euros. Now your code **does not run it**.\nThe model reads: “${NOT}” So Mia learns the reason.`, pic: `The call refund(..., amount: 159) arrives at your code, and a cross stands between your code and the database. The owner check has a tick: Mia’s order. The rule has a cross: day 15 of 14. The result: “${NOT}”`, panel: scene("workflowRule", 0) },
        { say: `Now the rules are back in your code, also the one with the days. Nothing else changed.\nBefore, the agent did ${AGENT.forbidden} of the ${COUNT.rule} forbidden actions. Now it did **none of them**, without one more call of the model.`, pic: `Two rows of ${COUNT.rule} squares, one for each forbidden action. The agent: ${AGENT.forbidden} with a cross. The agent with the rule in code: ${CHECKED.forbidden}. Calls of the model for each message: ${AGENT.calls} and ${CHECKED.calls}. ${OFF}`, panel: scene("workflowRule", 1) },
        { say: `Did it also stop allowed actions? No: of ${ALLOWED.all} messages with one, ${ALLOWED.after} are right, as before.\nIn the prompt, **the rule stays too**. The code decides, and the prompt helps the model to ask for the right thing. When a limit changes, change both.`, pic: `The rule at two places: in the prompt, it helps the model to ask for the right thing. In your code, it decides. Allowed refunds, cancellations and new addresses: ${ALLOWED.before} of ${ALLOWED.all} right before, and ${ALLOWED.after} of ${ALLOWED.all} after. Under it two bars, right messages of ${COUNT.messages}: the agent ${AGENT.right}, the agent with the rule in code ${CHECKED.right}. ${OFF}`, panel: scene("workflowRule", 2) },
        { say: `And the fixed steps, where the model checks the rule? They did only ${JUDGED.forbidden} of the ${COUNT.rule} forbidden actions.\nBut the model, a small one with our first prompt, also said no to **${JUDGE.saidNo} of ${JUDGE.allowed} requests** that the rules allow.`, pic: `Two rows of squares for the fixed steps, where the model checks the rule. ${COUNT.rule} forbidden actions: ${JUDGED.forbidden} done, each with a cross. ${JUDGE.allowed} requests that the rules allow: the model said no to ${JUDGE.saidNo}, each with a cross. ${OFF}`, panel: scene("workflowRule", 3) },
        { say: `Two lamps were still on their way, too early for a refund. The model wrote that the window “has not expired”, and the shop paid ${LAMPS} euros.\nBen’s chairs came 10 days ago, and it said no. So the model **can miss in both directions**.`, pic: `Two cards, both from the fixed steps, where the model checks the rule. Two lamps, still on their way, and a refund is possible only after the delivery. The model said yes: “... the 30-day refund window has not expired.” ${LAMPS} euros were paid back, with a cross. Ben, chairs, day 10 of 30. The model said no, with a cross: “... which exceeds the 14-day window ...” ${OFF}`, panel: scene("workflowRule", 4) },
        { say: `Was it only the rule? We put it into the code of the fixed steps too. Then ${TOLD.right} of ${COUNT.messages} messages were right, and not ${JUDGED.right}.\nSo **the rule in code helped both ways**: the agent by ${CHECKED.right - AGENT.right} messages, and the fixed steps by ${TOLD.right - JUDGED.right}.`, pic: `A table of right messages, of ${COUNT.messages}. The model chooses the steps: ${AGENT.right} when the model checks the rule, ${CHECKED.right} when code checks it. Your code holds the steps: ${JUDGED.right} when the model checks the rule, ${TOLD.right} when code checks it. ${OFF}`, panel: scene("workflowRule", 5) },
        { say: `What does the check not do? It can’t make the agent act. Ana’s lamp came 5 days ago, and she read: “${lamp.answer.split(". ")[0]}.”\nThe check stops a wrong action. **It does not start a right one.**`, pic: `Ana’s chat: “${lamp.message}” The answer has a cross. In your code: day 5 of 30, allowed, but no call of refund came. ${OFF}`, panel: scene("workflowRule", 6) },
      ],
    },
    {
      id: "askrule", kind: "choice",
      ask: "A hotel’s agent has these three rules in its prompt. Which one do you move into code first?",
      options: ["“A guest can cancel until 48 hours before the arrival.”", "“A guest with a good reason to complain gets a free breakfast.”", "“Be generous to guests who come to us often.”"], ok: 0,
      miss: {
        1: "What is a good reason? Code has nothing to compare here. Somebody must read the complaint and judge it.",
        2: "Neither “generous” nor “often” is a number. Before code can apply this, somebody must say what it means.",
      },
      hint: "For which rule does your code have all values, so that it only has to compare them?",
      then: ["Code can compare hours, and it does it right each time. A good reason needs judgement, so a person decides it, or the agent asks one."],
    },
    /* ---------- 3. the steps ---------- */
    {
      id: "steps", kind: "show", title: "When you know the steps too",
      keep: "A workflow reads less than an agent, and takes the same path each time. It does only what you planned.",
      beats: [
        { say: `For Ben’s two chairs, the agent called the model ${chairs.calls.length + 1} times, to find a path that you know already.\nCan you write this path down too?`, pic: "Ben’s run by the agent with the rule in code, in 4 steps: my_orders(), get_order(order: \"D-51077\"), refund(...), the answer. Each one is a call of the model.", panel: scene("workflowSteps", 0) },
        { say: `You can. The model does only the part that needs language: it **turns the message into fields**.\n“${chairs.message.split(". ")[0]}. ...” becomes a refund, D-51077, chairs, 2 pieces.`, pic: "Ben’s message goes to the model. Back comes: { \"kind\": \"refund\", \"order\": \"D-51077\", \"item\": \"chairs\", \"pieces\": 2, ... }", panel: scene("workflowSteps", 1) },
        { say: "This time, **the rule stands in your code too**, and the model does not check it.\nCode finds Ben’s order, checks the rule, and takes the price from the shop: 120 euros for each chair.\n2 × 120 = 240", pic: "In your code, one after the other: Ben’s order, day 10 of 30 with a tick, 2 × 120 = 240. The database books 240 euros.", panel: scene("workflowSteps", 2) },
        { say: "Calls of a model and code, in an order that you wrote down: these fixed steps are a **[[workflow|workflow]]**.\nIn an agent, the model chooses the next step. In a workflow, your code does.", pic: "The map with both ways. The workflow: your code holds the five steps, one under the other, and the model does two of them, “read the message” and “answer”. The agent: the model chooses each step, my_orders, get_order or refund. Behind both stands the rule, in your code, and then the database. At the arrows of the workflow: step 3 asks, step 4 pays.", panel: scene("workflowSteps", 3) },
        { say: `The shop now did the right thing in ${TOLD.shop} of ${COUNT.messages}. But only in ${TOLD.right} was **the answer also true**. The model still wrote it.\nAna’s refund was paid, and she read: “... ${lampModel.answer.split(". ")[1]!.split(" and receive")[0]} ...”`, pic: `Ana’s chat with this answer, and a cross. Under it, with a tick, the database: 49.90 euros paid back. The shop did the right thing: ${TOLD.shop} of ${COUNT.messages}. The answer was also true: ${TOLD.right}. ${OFF}`, panel: scene("workflowSteps", 4) },
        { say: `So **code writes this answer too**: “${lampCode.answer}” Now ${FIXED.right} of ${COUNT.messages} were right.\nWe added this after we had read the false answers, on the same messages. So it can do worse on new ones.`, pic: `Ana’s chat with the new answer, written by your code. Two bars for the fixed steps with the rule in code, right messages of ${COUNT.messages}: ${TOLD.right} when the model writes the answer, and ${FIXED.right} when your code writes it after a refund, a cancellation or a new address. ${OFF}`, panel: scene("workflowSteps", 5) },
        { say: `The agent with the rule in code got ${CHECKED.right} of ${COUNT.messages}, so there is **no clear difference**.\nBut the workflow read ${FIXED.tokens} tokens for a message, and the agent ${n(CHECKED.tokens)}. In money, the gap is smaller, as a prompt cache makes the agent’s start cheap.`, pic: `The table of right messages again, with two cells lit. The workflow, with fixed steps, the rule in code, and an answer that code writes: ${FIXED.right} of ${COUNT.messages} right, ${FIXED.calls} calls of the model and ${FIXED.tokens} input tokens for a message. The agent with the rule in code: ${CHECKED.right} of ${COUNT.messages}, ${CHECKED.calls} calls, ${n(CHECKED.tokens)} input tokens. ${OFF}`, panel: scene("workflowSteps", 6) },
        { say: `What do you lose? Raj asked for a refund, and how long his bank needs. He read only: “${two.answer}”\nOf ${COUNT.twoWishes} messages with two wishes, the workflow got **none right**, and the agent ${CHECKED.twoWishes}.`, pic: `Raj’s chat: “${two.message}” The answer names the refund. Under the chat a dashed frame: the days of the bank, no answer. Two wishes, right: ${FIXED.twoWishes} of ${COUNT.twoWishes} for the workflow, ${CHECKED.twoWishes} of ${COUNT.twoWishes} for the agent with the rule in code. Each wrong one has a cross. ${OFF}`, panel: scene("workflowSteps", 7) },
      ],
    },
    {
      id: "asksteps", kind: "choice",
      ask: "Your agent books travel costs, and its limits stand in code already. You think about a workflow, and you have 300 messages of last month. What do you count first?",
      options: ["How many ask for one planned thing only", "How many went over one of the limits", "How many got a long answer from the agent"], ok: 0,
      miss: {
        1: "Code stops these already, and it stops them in a workflow too. The number does not help you to choose.",
        2: "A long answer can belong to a short path. It does not tell you if the steps are the same each time.",
      },
      hint: "What does a workflow do with a message that you did not plan?",
      then: ["A workflow does only what you planned. When most messages ask for one planned thing, it saves a lot. The others need another way."],
    },
    /* ---------- 4. the shapes ---------- */
    {
      id: "shapes", kind: "show", title: "When a message does not fit",
      keep: "A chain, a router, calls side by side, a check that sends work back: in all four, your code holds the paths.",
      beats: [
        { say: `And the questions? Tom asks: “${parcel.message}” Here, your code finds the help page, and a second call of the model answers from it.\nCalls one after the other, with your code between them, are [[prompt-chaining|prompt chaining]].`, pic: `A chain. Tom’s question, the model reads it: “a question”, your code finds the page “Parcel size limits”, the model answers: “One parcel can weigh up to 30 kg, ...” ${OFF}`, panel: scene("workflowShapes", 0) },
        { say: `But “${misread.message}” was read as a wish for a new address. After that, **each later step is wrong too**.\nOf ${QUESTIONS.all} plain questions, the workflow got ${QUESTIONS.steps} right, and the agent with the rule in code ${QUESTIONS.agent}.`, pic: `“${misread.message}” goes through the chain. The model reads: “a new address”. Your code asks the rule for a new address, and answers: “${misread.answer.split(". ")[0]}. ...” All three steps have a cross. Plain questions, right: ${QUESTIONS.steps} of ${QUESTIONS.all} for the workflow, ${QUESTIONS.agent} of ${QUESTIONS.all} for the agent with the rule in code. ${OFF}`, panel: scene("workflowShapes", 1) },
        { say: "So the first call must sort well, and it must have a place for what you did not plan.\nOne planned wish goes to its fixed steps. Everything else, such as Raj’s two wishes, goes to the agent. This is a **[[router|router]]**.", pic: "Two messages come to the router. Ben’s refund goes to the fixed steps. Raj’s two wishes go to the agent. Behind both stands the rule, and then the database.", panel: scene("workflowShapes", 2) },
        { say: `Our first router found ${ROUTERS["yes or no"].found} of the ${COUNT.twoWishes} messages with two wishes. The second found all ${ROUTERS["list first"].found}, but sent ${ROUTERS["list first"].forNothing} of the other ${ROUTERS["list first"].others} to the agent for nothing.\nA lost wish is worse, as nobody notices it. So **test the router alone**.`, pic: `A table of two mistakes. The router that asks “Is there a second wish?”: ${LOST.cheap} of ${COUNT.twoWishes} second wishes lost, ${ROUTERS["yes or no"].forNothing} of ${ROUTERS["yes or no"].others} sent to the agent for nothing. The router that lists all wishes first: ${LOST.careful} of ${COUNT.twoWishes} lost, ${ROUTERS["list first"].forNothing} of ${ROUTERS["list first"].others} for nothing. ${OFF}`, panel: scene("workflowShapes", 3) },
        { say: "Say you want the end date of 40 supplier contracts. One after the other, that takes long.\nNo contract needs another one. So your code sends 40 calls at the same time, and joins the results. This is **[[parallelization|parallelization]]**.", pic: "Say 40 contracts lie in one frame, with no arrow between them. One arrow goes from the frame to 40 calls of the model, all at the same time. Your code joins the 40 dates into one table.", panel: scene("workflowShapes", 4) },
        { say: "And who notices a bad text? Say a model writes to an angry customer. A second call checks the tone, and the text goes back, up to a limit.\nThis is an **[[evaluator-optimizer|evaluator-optimizer]]**: a check that sends work back.", pic: "Say a customer writes “This is the third time!” Two calls of the model. The first one writes an answer, the second one checks it with the rules for the tone. An arrow leads back with the note, say “too cold”, and has a limit: at most 2 times. When it is good, or after 2 times, it goes to the customer.", panel: scene("workflowShapes", 5) },
        { say: "In all four shapes, **your code holds the paths** and the limits. So all of them are workflows.\nWhat do you do when nobody can know the steps?", pic: "The four shapes as small drawings: a chain, a router, calls side by side, a check that sends back. A frame around them: the paths stand in your code.", panel: scene("workflowShapes", 6) },
      ],
    },
    {
      id: "askshapes", kind: "choice",
      ask: "Each night, a model writes short texts for 300 new products. About one in ten names a wrong size. The right sizes stand in your database. What do you add?",
      options: ["Your code compares each size, and sends a wrong text back", "A second call of the model looks for wrong sizes in each text", "A router sends the difficult products to an agent"], ok: 0,
      miss: {
        1: "This model can miss a wrong size, and complain about a right one. The right size stands in your database, so a comparison is enough.",
        2: "Before a text is written, nobody knows which one will be wrong. So the router has nothing to sort by.",
      },
      hint: "Which part of this check needs language, and which part is a comparison?",
      then: ["This is a check that sends work back, and the check itself is code. A second call of the model is for things that code can’t compare, such as the tone."],
    },
    /* ---------- 5. several agents ---------- */
    {
      id: "team", kind: "show", title: "A lead and its subagents",
      keep: "A subagent reads in its own context, and gives back a short text. Many may read, and only one changes something. A short text can still pass on a stranger’s instruction.",
      beats: [
        { say: "Your boss asks: “Why did so many desks come back in May?” The answer hides in reviews, repair reports and emails.\nEach heap can be read alone. But inside it, the last text decides what to read next. So **nobody can list the steps**.", pic: "The question, and three heaps next to each other: reviews, repair reports, emails. No arrow leads from one heap to another. Inside each heap, an arrow leads from one text to the next, and then to a question mark.", panel: scene("workflowTeam", 0) },
        { say: "One agent can do it. But each text stays in its context, and each later step reads it again.\nSo a lead gives each heap to a **[[subagent|subagent]]**: an agent with an empty context and its own task. It gives back only a short text.", pic: "Four frames, and each one is a context. In the frame of the lead: the question and three short texts. In each of the three subagents: its task, and the texts of one heap. An arrow brings a task down to each subagent, and an arrow brings a short text back up.", panel: scene("workflowTeam", 1) },
        { say: `A short text can hide a mistake. In our test, shipping was free above 50 euros, and no page named an amount of tax.\nFor a chair for 180 euros, a subagent wrote: “The customer pays 4.90 euros for standard shipping, and **${TEAM.invented[0]} euros** ...”`, pic: `Two help pages. “Shipping is free above 50 euros. Below that you pay 4.90 euros.” And: “Outside the EU you pay import tax to the courier.” Under them the short text of the subagent: “${TEAM.first}” 4.90, ${TEAM.invented[0]} and 6.00 have a cross. ${OFF}`, panel: scene("workflowTeam", 2) },
        { say: `The lead, also called the **[[orchestrator|orchestrator]]**, never saw the pages, and told the customer both amounts.\nYour code has the pages, so it can look for each number first. This finds ${TEAM.invented[0]}, but not 4.90: a page names it for small orders.`, pic: `The short text, and under it your code. Does each number stand on a page? ${TEAM.invented[0]}: on no page, so an arrow leads back to the subagent. 4.90: on a page, for orders below 50 euros, so the check lets it pass, with a cross. A dashed line leads on to the lead: only when each number is on a page.`, panel: scene("workflowTeam", 3) },
        { say: "And when subagents also act? Say Ana writes that she moves on Friday. One subagent sends her desk to the new address. Another one cancels it, as it would come too late.\nEach choice makes sense alone, but together **they don’t fit**.", pic: "Two subagents and one order in the database. Say one calls change_address, and the other calls cancel_order. Both arrows end at the same wide box, the database with Ana’s desk: a new address, and cancelled, with a cross.", panel: scene("workflowTeam", 4) },
        { say: "Many may read, and **only one changes something**.\nOne danger stays: an email can carry an instruction, and a short text can pass it on. The next lesson shows what to do.", pic: "The same picture, repaired. Both subagents only read, and send a short text to the lead. One arrow starts at the lead, and goes down between the two subagents to the database: one change for Ana’s desk, with a tick. Under it, with a dashed frame, what is still open: an instruction from an email can come along in a short text.", panel: scene("workflowTeam", 5) },
      ],
    },
    {
      id: "askteam", kind: "choice",
      ask: "Your team lets agents work on a large program. Which job do you give to three subagents at the same time?",
      options: ["Each one lists where its folder uses the old login", "Each one rewrites a third of the login in its own way", "Each one takes the next step of the search for one bug"], ok: 0,
      miss: {
        1: "All three change the program, and none knows what the others decided. The three parts may not fit together.",
        2: "The next step depends on what the last one found. So two of them have to wait, or guess.",
      },
      hint: "In which job does nobody need the result of another one, and nobody changes anything?",
      then: ["The folders can be read apart, and three short lists come back. Then one agent changes the login."],
    },
    /* ---------- the whole picture ---------- */
    {
      id: "whole", kind: "show", wide: true, title: "The whole picture",
      keep: "Can I write down the rule? Then it goes into code. Can I write down the steps? Then it is a workflow. An agent does the rest.",
      beats: [
        { say: "Mia sends the same message once more.\nThe router finds one wish, a refund. So her message **takes the fixed steps**.", pic: "The map. Mia’s message comes to the router, and it is lit. Two ways lead on, the fixed steps and the agent, and her message takes the fixed steps. Behind both ways stands the rule, and then the database.", panel: scene("workflowWhole", 0) },
        { say: "The same call has filled in the fields: refund, D-58341, headphones. Code finds Mia’s order, and asks the rule.\n15 is more than 14. So **no money moves**.", pic: "The same map. The fixed steps have the fields, D-58341 and headphones, and the rule is lit: day 15 of 14, with a cross. Nothing reaches the database.", panel: scene("workflowWhole", 1) },
        { say: `Code also writes the answer: “${lateSteps.answer}”\nThe model was called once, and **only to read**.`, pic: `The same map. The fixed steps write Mia’s answer, and it stands in her chat, written by your code. At the router: the only call of the model. ${OFF}`, panel: scene("workflowWhole", 2) },
        { say: `Ana writes: “${both.message}” So the router sends both wishes to the agent.\nIts call to cancel goes **through a rule in code** too: the desk is still being packed, so it is allowed.`, pic: `The same map. Ana’s message takes the other way. The agent calls cancel_order(...), and the rule is lit: being packed, with a tick. The database says: D-67409 is cancelled. The agent answers: “${both.answer.replace(/\n+/g, " ")}” ${OFF}`, panel: scene("workflowWhole", 3) },
        { say: "So ask two questions before you build. Can I write down the rule? Then it goes into code.\nCan I write down the steps? Then it is a workflow. **What is left is for an agent.**", pic: "The whole map with three notes. At the rule: can I write down the rule? At the fixed steps: can I write down the steps? At the agent: what is left.", panel: scene("workflowWhole", 4) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know what belongs into code, what a workflow gives and loses, and when several agents fit.\nNext, you see which shape to try first, count what a team reads, find out when it does harm, and build the workflow." },
    /* ---------- how it works: why ---------- */
    {
      id: "why", kind: "show", title: "Which shape first?",
      keep: "Take the simplest shape that passes your tests. A rule is for code, and a fair exception needs judgement.",
      beats: [
        { say: "Start with the smallest thing that works. Often this is plain code, such as a button “Send it back”, or **one call** of the model.\nThen come fixed steps, one agent, and several agents last. Anthropic also advises to add more only when needed.", pic: "Five steps up a stair: plain code, one call, fixed steps, one agent, several agents. An arrow at the side: more calls, and harder to test.", panel: scene("workflowWhy", 0) },
        { say: "Why not start with the agent? Its next run can take another path. So you test the path too: did it read the order before it paid?\nA workflow takes the path that you wrote. When something breaks, you know **which step** it was.", pic: "Two rows of runs. The workflow: three times the same path, and once a cross at the first step: the message says 2 chairs, and the model read 1. The agent: say three runs with three different paths, and a cross where the refund comes before the order.", panel: scene("workflowWhy", 1) },
        { say: "But is support not a good job for agents? Anthropic calls it a natural fit. The same article says that code can handle actions such as refunds.\nSo **both stand together**: the agent talks, and code holds the rules.", pic: "The agent and the customer talk, with an arrow in both directions. Between the agent and the database stands your code with the rules. Under it two sentences from Anthropic’s article. On support: “This is a natural fit for more open-ended agents”. And: “Actions such as issuing refunds or updating tickets can be handled programmatically”.", panel: scene("workflowWhy", 2) },
        { say: "OpenAI names the approval of refunds as a job for an agent, as it can need judgement. Say a customer in hospital is two days late.\nDays are for code. **A fair exception needs judgement**: the agent can propose it, and a person decides.", pic: "Two cards. Day 32 of 30: code says no. Say “I was in hospital”: the agent proposes an exception, and a person decides, with the order next to it.", panel: scene("workflowWhy", 3) },
        { say: `And all together? With each router, ${TOGETHER.cheap.right} of ${COUNT.messages} are right. Router 2 finds each second wish, but this agent gets only ${TOGETHER.careful.twoWishes} of the ${COUNT.twoWishes} right.\nSo here **the cheap one is enough**. Keep a sample of the messages, and look for lost wishes.`, pic: `Two cards, one for each router. The one that asks “Is there a second wish?”: ${TOGETHER.cheap.right} of ${COUNT.messages} right, ${LOST.cheap} of ${COUNT.twoWishes} second wishes lost, ${TOGETHER.cheap.twoWishes} of ${COUNT.twoWishes} messages with two wishes right, ${TOGETHER.cheap.tokens} input tokens for a message. The one that lists all wishes first: ${TOGETHER.careful.right} of ${COUNT.messages} right, ${LOST.careful} of ${COUNT.twoWishes} lost, ${TOGETHER.careful.twoWishes} of ${COUNT.twoWishes} right, ${n(TOGETHER.careful.tokens)} tokens. Joined from the stored runs, and code writes the answer to each action. ${OFF}`, panel: scene("workflowWhy", 4) },
      ],
    },
    /* ---------- by hand ---------- */
    {
      id: "hand", kind: "show", title: "What a team reads",
      keep: "When one agent can ask for all pages at once, a team reads more for one answer. It can pay when the lead goes on for several steps, because its context stays small.",
      beats: [
        { say: `Does a team save tokens? Take ${PAGES} pages with ${n(PAGE)} tokens each. The start has ${n(START)}: the instructions, the tools and the question.\nThe short text of a subagent has ${SHORT}.`, pic: `Six pages with ${n(PAGE)} tokens each, one start with ${n(START)}, and one short text with ${SHORT}, drawn on one scale. Only what the model reads is counted.`, panel: scene("workflowHand", 0) },
        { say: `One agent asks for all ${PAGES} pages in its first reply. So its first call reads the start, and its second call reads the start and all pages.\n${n(START)} + ${n(ALONE.last)} = ${n(ALONE.all)}`, pic: `One bar for one agent, with two calls: ${n(START)}, and ${n(ALONE.last)}, which is the start and six pages. Together ${n(ALONE.all)}. The scale is longer than before.`, panel: scene("workflowHand", 1) },
        { say: `Now three subagents with two pages each. Each one reads the start, and then the start with its two pages.\n${AGENTS} × (${n(START)} + ${n(START + 2 * PAGE)}) = ${n(GROUP.subs)}`, pic: `Three bars more, one for each subagent. Each one has two calls: ${n(START)}, and ${n(START + 2 * PAGE)}. A line under them: three subagents, ${n(GROUP.subs)}.`, panel: scene("workflowHand", 2) },
        { say: `The lead reads the start, and later the start with three short texts: ${n(START)} and ${n(GROUP.lead)}.\n${n(GROUP.subs)} + ${n(START)} + ${n(GROUP.lead)} = ${n(GROUP.all)}\nSo **the team reads more**, when one agent can ask for all pages at once.`, pic: `The lead joins: ${n(START)}, and ${n(GROUP.lead)}. The team in all: ${n(GROUP.all)}. One agent: ${n(ALONE.all)}.`, panel: scene("workflowHand", 3) },
        { say: `Why a team? Each later step reads the context again: the lead ${n(GROUP.lead)} tokens, the agent ${n(ALONE.last)}.\nAfter one more step, the team is at ${n(LATER.group)}, the agent at ${n(LATER.alone)}. With a prompt cache, the team costs less **from about the ${NTH[CACHED]} later step**.`, pic: `Four bars on one scale. After the answer: ${n(GROUP.all)} for the team, ${n(ALONE.all)} for the agent. After one more step with ${HAND.more} new tokens: ${n(LATER.group)} for the team, ${n(LATER.alone)} for the agent. With a prompt cache, the team costs less from about the ${NTH[CACHED]} later step.`, panel: scene("workflowHand", 4) },
        { say: `Be careful with one comparison. An agent that opens one page after the other reads ${n(ALONE.slow)} in all.\nThat is the price of going **page by page**, and not of being alone. So here, compare a team with the ${n(ALONE.all)}.`, pic: `Three bars on one scale. One agent, page by page, 7 calls: ${n(ALONE.slow)}. The team: ${n(GROUP.all)}. One agent, all pages in one reply: ${n(ALONE.all)}. The last two are compared.`, panel: scene("workflowHand", 5) },
        { say: `In our test, one call with six help pages read ${TEAM.one} tokens. With three subagents, the last call of the lead read ${TEAM.lead}, and **all calls together ${TEAM.all}**.\nWe split the question ourselves, and each subagent made only one call.`, pic: `Bars on one scale, input tokens. One call with six pages: ${TEAM.one}. The last call of the lead: ${TEAM.lead}. All calls of the team, with a gap between them: ${TEAM.subs.join(" + ")} + ${TEAM.lead} = ${TEAM.all}. One question. ${OFF}`, panel: scene("workflowHand", 6) },
      ],
    },
    {
      id: "handask", kind: "number",
      ask: `Now there are ${TASK.pages} pages, and four subagents with two pages each. The sizes stay the same: ${n(PAGE)} for a page, ${n(START)} for the start, ${SHORT} for a short text. How many tokens does the whole team read?`,
      value: TASK.all, tolerance: 0, unit: "tokens",
      hint: `One subagent reads ${n(START)} + ${n(START + 2 * PAGE)}. The lead reads the start, and then the start with four short texts.`,
      then: [`${TASK.agents} × ${n(TASK.one)} = ${n(TASK.subs)}, and the lead reads ${n(START)} + ${n(TASK.lead)}. Together ${n(TASK.all)} tokens. One agent that opens all ${TASK.pages} pages in one reply reads ${n(START + START + TASK.pages * PAGE)}.`],
    },
    /* ---------- where it breaks ---------- */
    {
      id: "study", kind: "show", title: "One team, two jobs",
      keep: "A test of a team is fair only when one agent gets the same budget.",
      beats: [
        { say: "A team often reads more. Does it also answer better? A study tried one kind of team, a lead with subagents, against one agent.\nBoth had **the same budget of reasoning tokens**. So the team could not win only because it thinks longer.", pic: "At the left one agent, at the right a lead with three subagents. Under both, a bar of the same length: the budget of reasoning tokens.", panel: scene("workflowStudy", 0) },
        { say: `The first job was questions about companies. One agent got ${round(STUDY.finance.alone)} of 100 right, and the team ${round(STUDY.finance.team)}.\nRevenue, cost and market can each be looked up alone. So the parts **do not need each other**.`, pic: `Two bars, right answers of 100: one agent ${round(STUDY.finance.alone)}, the team ${round(STUDY.finance.team)}. Under them three parts side by side: revenue, cost, market.`, panel: scene("workflowStudy", 1) },
        { say: `The second job was planning in a game: which thing to craft first, and what to make from it. **Each step needs the one before.**\nHere, one agent got ${round(STUDY.planning.alone)} of 100 right.`, pic: `The same two bars for planning: one agent ${round(STUDY.planning.alone)}, the team in a dashed frame with a question mark. Under them a chain: say wood, then planks, then a table.`, panel: scene("workflowStudy", 2) },
      ],
    },
    {
      id: "guessstudy", kind: "choice", guess: true,
      ask: "How many of 100 did the same kind of team get right at planning?",
      options: [`About ${round(STUDY.planning.team)}`, "About 57", "About 80"], ok: 0, miss: {},
      hint: "What does a subagent know about the step before its own?",
      then: [`About ${round(STUDY.planning.team)}, half of what one agent got alone.`],
    },
    {
      id: "split", kind: "show", title: "When is a team worth it?",
      keep: "Try a team when the parts can be done apart, and when one agent alone is not good enough.",
      beats: [
        { say: `Why did the same team win one job and lose the other? The study names two reasons. Questions about companies split into parts, and planning does not.\nAnd one agent was weak at the first job, with ${round(STUDY.finance.alone)}, and **better at the second**, with ${round(STUDY.planning.alone)}.`, pic: `Two pairs of bars on one scale, right answers of 100. Questions about companies: one agent ${round(STUDY.finance.alone)}, the team ${round(STUDY.finance.team)}. Planning: one agent ${round(STUDY.planning.alone)}, the team ${round(STUDY.planning.team)}. At each pair a note: the parts can be split, or each step needs the one before.`, panel: scene("workflowSplit", 0) },
        { say: `Is it enough that a job splits? Repairs of programs split well. One agent got ${round(STUDY.repairs.alone)} of 100 right there, and the team ${round(STUDY.repairs.team)}.\nWhere one agent got more than about 45 of 100, a team **seldom helped** in this study.`, pic: `The two pairs, and a third one, repairs of programs: one agent ${round(STUDY.repairs.alone)}, the team ${round(STUDY.repairs.team)}. A line at about 45 crosses the bars of one agent. The notes: questions about companies split into parts, and one agent is weak. In planning, each step needs the one before, and one agent is better. Repairs split into parts, and one agent is good already.`, panel: scene("workflowSplit", 1) },
        { say: "So ask three questions before you build a team. **Can the parts be done apart?**\nIs there too much for one context, must it go faster, or do the parts need different tools? And how good is one agent already?", pic: "Three questions, for two jobs. The desks that came back in May: the heaps can be read apart, yes. Too much for one context, yes. How good is one agent: test it first. So: try a team, if one agent is not good enough. Planning in the game: the parts can’t be done apart, so no team.", panel: scene("workflowSplit", 2) },
        { say: "And count what it costs. Anthropic wrote in 2026 that a team uses 3 to 10 times the tokens of one agent for the same job.\nSome teams built one for months, and then **a better prompt** for one agent did as well.", pic: "One bar for one agent, and a bar for a team that ends somewhere between 3 and 10 times its length. Under them: first try a better prompt for one agent.", panel: scene("workflowSplit", 3) },
        { say: "What if a customer needs a specialist for the rest of the chat, say for repairs? A subagent only gives a text back to the lead.\nAfter a **[[handoff|handoff]]**, the other agent takes over, and the customer talks to it.", pic: "Two small drawings. Subagent: the customer talks to the lead, and a text comes back from the subagent. Handoff: the chat moves from the shop agent to the repair agent, and a line with two arrows goes from the customer to the repair agent, past the shop agent.", panel: scene("workflowSplit", 4) },
      ],
    },
    {
      id: "frame", kind: "show", title: "Do you need a framework?",
      keep: "Write the steps once by hand. A framework then saves work, as long as you can see the messages that it sends.",
      beats: [
        { say: "You can write all these shapes in plain code. Frameworks such as LangGraph or the OpenAI Agents SDK have them ready.\nLangGraph also saves the state of a run, so it can **go on after a crash**, or wait for a person.", pic: "At the left your own code: a chain, a router, calls side by side, a check that sends back. At the right a framework, say LangGraph, with the same shapes, and with: saved state, go on after a crash, wait for a person.", panel: scene("workflowFrame", 0) },
        { say: "Some of them hide the prompt that really goes to the model. Then you can’t see why an answer is wrong. LangGraph says that it does not do this.\nSo **read the messages that it sends**, whatever you take.", pic: "A row: your code, the framework, the model. In the framework, the prompt has a question mark. Under it, what you should read: the messages that it sends to the model, with the system prompt, the tools and the messages.", panel: scene("workflowFrame", 1) },
      ],
    },
    /* ---------- the build ---------- */
    {
      id: "build", kind: "build", title: "Build the workflow", keep: "You wrote the rule, the fixed steps of a refund, the router before them, and a lead that reads only short texts.",
      task: [
        "`why_not(order, line)` gives back why a refund is not possible, or an empty text. The order must be delivered. Gift cards and final-sale items never go back. The limit comes from `days_allowed(line)`: 14 days for opened headphones and earbuds, and 30 for the rest. The last day still counts.",
        "`refund_steps(message, customer)` gets the order, its line and the pieces from `read_refund`, asks the rule and calculates the money. When a question to the customer comes back, it returns this question. Ask the rule before you look at the number of pieces. It only prepares the refund, and each end has its own text, as in the tests. With 0 pieces, all of them go back.",
        "`route(fields)` gives back `\"fixed steps\"` for one wish with a kind in `STEPS`, and `\"agent\"` for all others.",
        "`lead(question, parts)` calls `model` once for each part, with the task and its pages, and then with the question and the short texts. It gives back the answer, and the number of words that the lead read.",
      ],
      given: GIVEN,
      data: ["workflow_shop"],
      parts: [
        {
          title: "The rule, in code",
          say: "`why_not` says why a refund is not possible, or gives an empty text. The last day is still fine. When is it too late?",
          code: RULE,
          fill: GAPS[0]!,
          python: [
            { code: "days_allowed(line)", means: "This gives 14 for opened headphones and earbuds, and 30 for the rest." },
            { code: "days, limit = …", means: "This gives a name to two values in one line. `days` counts from the delivery." },
            { code: "str(days)", means: "This turns a number into a text, so that `+` can join it to another text." },
          ],
          tests: [TEST.day15, TEST.day19, TEST.last14, TEST.last30, TEST.day31, TEST.closed, TEST.sent, TEST.card, TEST.sale],
          hint: "Day 14 of 14 is still possible. Day 15 is not, and day 19 is not either. What must hold for all of these late days?",
        },
        {
          title: "The fixed steps",
          say: "`read_refund` is there already: it reads the message and finds the order. Two gaps are left. Who says if this refund is possible? And how much is it, when `pieces` go back, and `price` is for one? A colleague then sends the money.",
          code: REFUND,
          fill: GAPS[1]!,
          python: [
            { code: "pieces or ordered", means: "This takes the number from the message. When it is 0, it takes `ordered`." },
          ],
          tests: [TEST.chairs, TEST.one, TEST.shelves, TEST.all, TEST.late, TEST.way, TEST.month, TEST.money, TEST.many, TEST.friend, TEST.nobody, TEST.number, TEST.item],
          hint: "You wrote the function for the first gap in part 1. It needs the order and its line. For the second gap, think of Ben: two chairs for 120 euros each.",
        },
        {
          title: "The router",
          say: "Not every message fits these steps. The model has filled in the fields. `planned` is true when you wrote steps for this kind of wish. `second_wish` is true when the model found another wish or question. When can a message take the fixed steps, so that nothing in it gets lost?",
          code: ROUTE,
          fill: GAPS[2]!,
          python: [{ code: "fields[\"kind\"] in STEPS", means: "This is true when the kind stands in the list `STEPS`. So far, the list holds only the refund." }],
          tests: [TEST.fits, TEST.second, TEST.cancel, TEST.neither],
          hint: "Two things must hold at the same time. `and` joins two conditions, and `not` turns one around.",
        },
        {
          title: "A lead and its subagents",
          say: "A customer moves to Japan, and the question needs six help pages. Here the split is fixed, so this shows only what each one reads. A subagent has a context of its own, `own`: its task and two pages. `context` is what the lead reads. What does the lead add to it after each subagent?",
          code: LEAD,
          fill: GAPS[3]!,
          python: [
            { code: "for task, pages in parts:", means: "This goes through the parts, and gives a name to the two values of each one." },
            { code: "return …, words_in(context)", means: "This gives back two things: the answer, and the number of words that the lead read." },
          ],
          tests: [TEST.lead, TEST.words],
          hint: "The lead should not have to read the pages again. Which name holds what the subagent wrote?",
        },
      ],
      play: `def show(message, customer):
    way = route(read_message(message))
    print(message)
    print("  ", way, "->", refund_steps(message, customer) if way == "fixed steps" else "the agent takes over")

show(${py(chairs.message)}, "C-102")
show(${py(late.message)}, "C-106")
show(${py(two.message)}, "C-108")
show(${py(MESSAGE.missed)}, "C-102")
answer, words = lead(${EXAMPLE})
print("The lead read", words, "words, and the six pages have", words_in(PAGES.values()))`,
      tries: {
        say: "Try another line. A press puts it last and runs it. `why_not` and `route` take any values.",
        miss: "The stand-in has stored replies to the messages of the tests only.",
        lines: [
          { name: "two wishes, without the router", code: `print(refund_steps(${py(two.message)}, "C-108"))` },
          { name: "45 euros, read as 45 pieces", code: `print(read_message(${py(MESSAGE.money)}))\nprint(refund_steps(${py(MESSAGE.money)}, "C-120"))` },
          { name: "the last day, and one day later", code: `line = {"item": "lamp", "opened": True, "final_sale": False}\nfor day in [30, 31]:\n    print(day, why_not({"status": "delivered", "days": day}, line) or "allowed")` },
        ],
      },
      starter: `def why_not(order, line):
    # the reason why a refund is not possible, or an empty text
    return ""

def refund_steps(message, customer):
    # read_refund, then ask the rule, then calculate the money
    return ""

def route(fields):
    # "fixed steps" or "agent"
    return ""

def lead(question, parts):
    # one call for each part, then one with the short texts: the answer, and the words that the lead read
    return "", 0
`,
      tests: Object.values(TEST),
      hints: [
        "Write the rule first, because the steps need it. They ask it before they look at the number of pieces and at the money.",
        "The money is the price in the shop times the pieces that go back. The lead gets the question and the short texts, and no page.",
        "`days > limit`, `why_not(order, line)`, `price * pieces`, `planned and not second_wish` and `short`.",
      ],
      solution: [RULE, REFUND, ROUTE, LEAD].map((code, i) => GAPS[i]!.reduce((text, gap) => text.replace("___", gap), code)).join("\n"),
      then: [
        "Look at the last message. It holds two wishes, and it still took the fixed steps. Why?",
        `The model that sorts saw only one of them, so \`more\` was false. The question about the desk is lost, and your code can’t know that. This is the first router of our test, which found ${ROUTERS["yes or no"].found} of ${COUNT.twoWishes}. Test it with messages that you have sorted by hand, before you trust it.`,
        "This build has steps only for a refund, and it prepares the money for a colleague. In a real shop, the tools of the agent must ask `why_not` too, so that the rule holds on both ways.",
      ],
    },
  ],
  links: [
    { title: "Building effective agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/building-effective-agents", type: "Article", level: "Easy", length: "15 min", why: "The source of most of these names, with one drawing for each shape.", part: "“Building blocks, workflows, and agents”", ask: "Which shape do you take when you can’t foresee the parts of a job?" },
    { title: "Building multi-agent systems: when and how to use them", from: "Claude", url: "https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them", type: "Article", level: "Medium", length: "15 min", why: "Three situations in which several agents fit, from a company that sells models and still advises to start with one agent.", part: "The three situations at the start", ask: "How do you see that one agent is no longer enough?" },
    { title: "Orchestrating multiple agents", from: "OpenAI Agents SDK docs", url: "https://openai.github.io/openai-agents-python/multi_agent/", type: "Docs", level: "Medium", length: "5 min", why: "Steps in code against steps by the model, and a subagent against a handoff.", part: "The table with “Agents as tools” and “Handoffs”", ask: "Who talks to the customer after a handoff?" },
    { title: "Multi-Agents: What’s Actually Working", from: "Cognition", url: "https://cognition.com/blog/multi-agents-working", type: "Article", level: "Hard", length: "15 min", why: "The other side, from people who had written “Don’t build multi-agents” one year before.", ask: "What do the extra agents do, when only one of them writes?" },
  ],
  sources: [
    { title: "Building effective agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/building-effective-agents", year: 2024, backs: "Workflows and agents, the names of the shapes, and the advice to start simple. Support fits agents, and code can handle a refund." },
    { title: "A practical guide to building agents", from: "OpenAI", url: "https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf", year: 2025, backs: "One agent before several. The approval of refunds as a job for an agent, when it needs judgement." },
    { title: "Building multi-agent systems: when and how to use them", from: "Claude", url: "https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them", year: 2026, backs: "3 to 10 times the tokens of one agent, and a better prompt that did as well as a team." },
    { title: "Towards a Science of Scaling Agent Systems", from: "arXiv 2512.08296", url: "https://arxiv.org/html/2512.08296v3", year: 2026, backs: "The same kind of team against one agent with an equal budget of reasoning tokens: 63 against 35 of 100 on finance, 28 against 57 on planning, and 51 against 52 on repairs of programs." },
    { title: "Multi-Agents: What’s Actually Working", from: "Cognition", url: "https://cognition.com/blog/multi-agents-working", year: 2026, backs: "Many agents may read, and only one changes something." },
    { title: "LangGraph overview", from: "LangGraph docs", url: "https://docs.langchain.com/oss/python/langgraph/overview", year: 2026, backs: "What a framework gives, and that this one does not hide the prompt." },
  ],
};
