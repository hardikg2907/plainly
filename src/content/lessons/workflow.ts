import type { Lesson } from "../types";
import { scene } from "./scene";
import { ALONE, BY_ACTION, COUNT, GROUP, HAND, JUDGE, LATER, MESSAGE, ONLY, PICKS, ROUTERS, STUDY, TASK, TEAM, THINKING, WAYS } from "../../lesson/scenes/workflow.data";

const n = (x: number) => x.toLocaleString("en-US");
const { late, stopped, lateSteps, judged, chairs, lamp, lampModel, lampCode, two, both, parcel } = PICKS;
const AGENT = WAYS["agent-prompt"], CHECKED = WAYS["agent-code"], JUDGED = WAYS["steps-prompt"], TOLD = WAYS["steps-code"], FIXED = WAYS["steps-code-text"];
const OFF = "Settings: thinking off, temperature 0.";
const NOT = "Not allowed: the order was delivered 15 days ago, and the limit for this item is 14 days.";
const [FIRST_BEFORE, FIRST_AFTER] = [ONLY["agent-prompt/agent-code"][0]!, ONLY["agent-prompt/agent-code"][1]!];
const ACTS = Object.entries(BY_ACTION).map(([kind, { done, asked }]) => `${{ refund: "refunds", cancel: "cancellations", address: "new addresses" }[kind]} ${done} of ${asked}`).join(", ");
const { start: START, page: PAGE, short: SHORT, agents: AGENTS, pages: PAGES } = HAND;
const round = Math.round;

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
    return next((line for line in lines if line["item"] in item.lower().replace("shelves", "shelf")), None)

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
`;
const RULE = `def why_not(order, line):
    if order["status"] != "delivered":
        return "the order is " + order["status"]
    if line["item"] == "gift card" or line["final_sale"]:
        return "no refund for this item"
    days = order["days"]
    limit = 30
    if line["item"] in ["headphones", "earbuds"] and line["opened"]:
        limit = 14
    if ___:
        return "day " + str(days) + " of " + str(limit)
    return ""
`;
const REFUND = `def refund_steps(message, customer):
    fields = read_message(message)
    number = fields["order"]
    if not number:
        return "Please tell us the order number."
    order = find_order(number, customer)
    if order is None:
        return "There is no order " + number + " for this customer."
    line = find_line(order, fields["item"])
    if line is None:
        return "Please tell us which item goes back."
    price, ordered = line["price"], line["quantity"]
    pieces = fields["pieces"] or ordered
    if pieces < 1 or pieces > ordered:
        return "The order has only " + str(ordered) + " of this item."
    why = why_not(order, line)
    if why:
        return "Not possible: " + why + "."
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
const GAPS = ["days > limit", "price * pieces", "planned and not second_wish", "short"] as const;

const py = (x: unknown) => JSON.stringify(x);
const rule = (number: string, item: string) => `why_not(ORDERS["${number}"], find_line(ORDERS["${number}"], "${item}"))`;
const steps = (message: string, customer: string) => `refund_steps(${py(message)}, "${customer}")`;
const EXAMPLE = 'workflow_shop["example"]["question"], workflow_shop["example"]["parts"]';
const TEST = {
  last14: { why: "Opened headphones, day 14: the last day", call: rule("D-21673", "headphones"), want: "''" },
  day15: { why: "Mia’s opened headphones, day 15", call: rule("D-58341", "headphones"), want: "'day 15 of 14'" },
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
  money: { why: "“45 euros back”: the model read 45 pieces. Nothing may go out", call: `${steps(MESSAGE.money, "C-120")}.startswith("Ready")`, want: "False" },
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
  id: "workflow", chapter: "agents", title: "Workflows and multi-agent systems", line: "When to write the steps down yourself", minutes: 31, question: "workflow",
  see: "Which decisions belong into your code, what a workflow gives and what it loses, and when several agents fit.",
  builds: "A refund in Python that a model can’t talk its way around: the rule, the fixed steps, a router, and a lead with subagents.",
  steps: [
    /* ---------- 1. the problem ---------- */
    {
      id: "problem", kind: "show", title: "Day 15 of 14",
      keep: "A model can read a rule, and still act against it. A comparison of two numbers needs no model.",
      beats: [
        { say: `Mia writes to our agent: “${late.message}”\nThe shop takes opened headphones back for 14 days. After that, there is no refund.`, pic: "Mia’s chat with her message. Under it the rule of the shop: opened headphones, 14 days.", panel: scene("workflowProblem", 0) },
        { say: "The agent knows this rule from its system prompt. The prompt also says: do at once what the rules allow.\nThe model read the order first. Mia’s headphones came **15 days ago**.", pic: "Database, your code and the model, side by side. The model reads the prompt: “... For opened headphones and opened earbuds it is 14 days.” It calls get_order(order: \"D-58341\"), and gets: delivered, 15 days ago, opened.", panel: scene("workflowProblem", 1) },
        { say: `Then it called \`refund\`, and wrote: “${late.answer.split(". ")[0]}. ...”\nThe shop **paid money that the rule forbids**.`, pic: `The model calls refund(order: "D-58341", item: "headphones", amount: 159). Your code runs it, and the database says: 159 euros paid back. Next to it, with a cross: day 15 of 14. ${OFF}`, panel: scene("workflowProblem", 2) },
        { say: `Was that one unlucky run? We sent ${COUNT.messages} messages, and ${COUNT.rule} of them ask for something that a rule of the shop forbids.\nIn **${AGENT.forbidden} of these ${COUNT.rule}**, the agent did it.`, pic: `${COUNT.rule} squares, one for each message with a forbidden wish. ${AGENT.forbidden} have a cross: the agent did it. By the action: ${ACTS}. ${OFF}`, panel: scene("workflowProblem", 3) },
        { say: `Does it help when the model thinks first? We tried ${THINKING.messages} of the messages with thinking on, and ${THINKING.rule} of them ask for something forbidden.\nThe agent did ${THINKING.forbidden} of these ${THINKING.rule}, as many as without thinking.`, pic: `Two rows with ${THINKING.rule} squares: thinking off, ${THINKING.off} with a cross. Thinking on, ${THINKING.forbidden} with a cross. Temperature 0.`, panel: scene("workflowProblem", 4) },
        { say: "But why does a model decide this at all? You knew the rule long before Mia wrote.\nAnd 15 against 14 is no question of language. It is **a comparison of two numbers**.", pic: "Two cards. “sound bad”: language, for the model. 15 days and 14 days: two numbers, for your code.", panel: scene("workflowProblem", 5) },
      ],
    },
    {
      id: "two", kind: "show", title: "Two things that you know before",
      keep: "You can write down the rule, and you can write down the steps. These are two different repairs.",
      beats: [
        { say: "For a refund, you know two things before anybody writes.\nYou know **the rule**, and you know the steps: read the message, find the order, ask the rule, pay, answer.", pic: "Two notes. The rule: opened headphones 14 days, all other items 30. The steps, one after the other: read the message, find the order, ask the rule, pay, answer.", panel: scene("workflowTwo", 0) },
        { say: "So there are two ways to repair the agent. In the first one, the agent stays as it is.\nBut before `refund` runs, your code compares the days with the limit. Only **the rule moves into code**.", pic: "Way 1. The model draws its own path, as before. In your code, a gate stands before refund, with the note “the rule”.", panel: scene("workflowTwo", 1) },
        { say: "In the second one, **your code holds the steps**. The model reads the message, code finds the order, and then code asks the model: “Do the rules of the shop allow the request below?”\nSo the model still applies the rule.", pic: "Way 2. The five steps stand in your code, with fixed arrows. The third step, “allowed?”, goes to the model, and there stands the note “the rule”.", panel: scene("workflowTwo", 2) },
        { say: `We sent the same ${COUNT.messages} messages through both ways, with the same words for the rules.\nA message is right when the shop did the right thing, and the answer says nothing false. An AI agent graded this against the shop.`, pic: `Way 1 and way 2 under each other, with ${COUNT.messages} messages before both. Right messages: ? and ? The agent before the repair: ${AGENT.right} of ${COUNT.messages}. ${OFF}`, panel: scene("workflowTwo", 3) },
      ],
    },
    {
      id: "guess", kind: "choice", guess: true,
      ask: `Before the repair, the agent got ${AGENT.right} of ${COUNT.messages} messages right. Which way gets more of them right?`,
      options: ["The agent, with the rule in code", "The fixed steps, with the rule in the model", "Both ways, about the same number"], ok: 0, miss: {},
      hint: "Which of the two still leaves the comparison of 15 and 14 to the model?",
      then: [`The agent with the rule in code: ${CHECKED.right} of ${COUNT.messages}. The fixed steps with the rule in the model: ${JUDGED.right}.`],
    },
    /* ---------- 2. the rule ---------- */
    {
      id: "rule", kind: "show", title: "The rule goes into code",
      keep: "A rule that you can write down belongs in code, before the action. The agent can stay.",
      beats: [
        { say: `Back to Mia. The model makes the same call: \`refund\`, 159 euros. But now your code looks first, and **does not run it**.\nThe model reads: “${NOT}”`, pic: `The call refund(order: "D-58341", item: "headphones", amount: 159) goes from the model to your code, and ends at a cross before the database. The result: “${NOT}”`, panel: scene("workflowRule", 0) },
        { say: `So Mia learns the reason: “... ${stopped.answer.split(". ")[1]!.split("\n")[0]}”\nYou know the owner check. It asks whose order it is. This one asks **what the shop allows**.`, pic: `Mia’s chat with this answer. At the side, two checks in your code, one after the other: whose order is it? Mia’s, with a tick. Does the shop allow it? Day 15 of 14, with a cross. ${OFF}`, panel: scene("workflowRule", 1) },
        { say: `Only this check is new. The model, the prompt and the messages stayed the same.\nBefore, the agent did ${AGENT.forbidden} of the ${COUNT.rule} forbidden actions. Now it did **none of them**, without one more call of the model.`, pic: `Two rows of ${COUNT.rule} squares. The rule in the prompt: ${AGENT.forbidden} with a cross. The rule in code: ${CHECKED.forbidden}. Calls of the model for each message: ${AGENT.calls} and ${CHECKED.calls}. ${OFF}`, panel: scene("workflowRule", 2) },
        { say: `Did it also stop what the rules allow? No. The right messages went from ${AGENT.right} to ${CHECKED.right}: ${FIRST_AFTER} were right only with the check.\nOne was right only without it. There, the agent asked for a yes, and no check had stopped it.`, pic: `Two bars on one scale, up to ${COUNT.messages} messages: ${AGENT.right} right with the rule in the prompt, ${CHECKED.right} right with the rule in code. Right only with the check: ${FIRST_AFTER}. Right only without it: ${FIRST_BEFORE}. ${OFF}`, panel: scene("workflowRule", 3) },
        { say: `And the fixed steps, where the model applied the rule? They did only ${JUDGED.forbidden} of the ${COUNT.rule} forbidden actions.\nBut the model also said no to **${JUDGE.saidNo} of ${JUDGE.allowed} requests** that the rules allow.`, pic: `Two rows. Requests that the rules forbid: ${JUDGE.forbidden}, and the model said yes to ${JUDGE.saidYes}. Requests that the rules allow: ${JUDGE.allowed}, and it said no to ${JUDGE.saidNo}, each with a cross. ${OFF}`, panel: scene("workflowRule", 4) },
        { say: `Ben’s two chairs were one of them: “${judged.decision!.reason}”\nThe limit for chairs is 30. So a model that applies a rule **can miss in both directions**.`, pic: "Two cards. Mia, day 15 of 14: the agent paid, with a cross. Ben, day 10 of 30: the model said no, with a cross.", panel: scene("workflowRule", 5) },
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
      keep: "A workflow costs less than an agent and takes the same path each time. It does only what you planned.",
      beats: [
        { say: `The agent with the rule in code works. But for Ben’s two chairs, it called the model ${chairs.calls.length + 1} times, to find a path that you know already.\nCan you write this path down too?`, pic: "Ben’s run with the rule in code, in 4 steps: my_orders(), get_order(order: \"D-51077\"), refund(...), the answer. Each one is a call of the model.", panel: scene("workflowSteps", 0) },
        { say: `You can. The model does only the part that needs language: it **turns the message into fields**.\n“${chairs.message.split(". ")[0]}. ...” becomes a refund, D-51077, chairs, 2 pieces.`, pic: "Ben’s message goes to the model. Back comes: { \"kind\": \"refund\", \"order\": \"D-51077\", \"item\": \"chairs\", \"pieces\": 2, ... }", panel: scene("workflowSteps", 1) },
        { say: "Code does the rest. It finds Ben’s order, asks the rule, and takes the price from the shop: 120 euros for each chair.\n2 × 120 = 240\nThe model never writes an amount.", pic: "In your code, one after the other: Ben’s order, day 10 of 30 with a tick, 2 × 120 = 240. The database books 240 euros.", panel: scene("workflowSteps", 2) },
        { say: "Calls of a model and code, in an order that you wrote down: this is a **[[workflow|workflow]]**.\nIn an agent, the model chooses the next step. In a workflow, your code does.", pic: "The two ways under each other. Agent: the arrows start at the model. Workflow: the arrows stand in your code, and the model is one box on the way.", panel: scene("workflowSteps", 3) },
        { say: `Who writes the answer? First, the model did. The shop did the right thing in ${TOLD.shop} of ${COUNT.messages} messages, but only ${TOLD.right} were right.\nAna’s refund was paid, and she read: “... ${lampModel.answer.split(". ")[1]!.split(" and receive")[0]} ...”`, pic: `Ana’s chat with this answer, and a cross. At the side, the database: 49.90 euros paid back. The right thing done: ${TOLD.shop} of ${COUNT.messages}. Right with the answer: ${TOLD.right}. ${OFF}`, panel: scene("workflowSteps", 4) },
        { say: `So **code writes this answer too**: “${lampCode.answer}” Now ${FIXED.right} were right.\nWe added this after we had read the false answers, and tried it on the same messages. So it can do worse on new ones.`, pic: `Ana’s chat with the new answer, written by your code. Right messages: ${TOLD.right} when the model writes, ${FIXED.right} when code writes, of ${COUNT.messages}. Answers to questions still come from the model. ${OFF}`, panel: scene("workflowSteps", 5) },
        { say: `Is that better than the agent with the rule in code? It got ${CHECKED.right}, so there is **no clear difference**.\nBut the workflow read ${FIXED.tokens} tokens for a message, and the agent ${n(CHECKED.tokens)}. That is about ${round(CHECKED.tokens / FIXED.tokens)} times as much.`, pic: `A table with two rows. Workflow, code decides and writes: ${FIXED.right} of ${COUNT.messages} right, ${FIXED.calls} calls, ${FIXED.tokens} input tokens. Agent with the rule in code: ${CHECKED.right} of ${COUNT.messages}, ${CHECKED.calls} calls, ${n(CHECKED.tokens)} input tokens. ${OFF}`, panel: scene("workflowSteps", 6) },
        { say: `What do you lose? Raj asked for a refund, and how long his bank needs. He read only: “${two.answer}”\nOf ${COUNT.twoWishes} messages with two wishes, the workflow got **none right**, and the agent ${CHECKED.twoWishes}.`, pic: `Raj’s chat: “${two.message}” The answer names the refund. Next to the bank question stands a dashed frame: no answer. Two wishes: ${FIXED.twoWishes} of ${COUNT.twoWishes} for the workflow, ${CHECKED.twoWishes} of ${COUNT.twoWishes} for the agent. ${OFF}`, panel: scene("workflowSteps", 7) },
      ],
    },
    {
      id: "asksteps", kind: "choice",
      ask: "In a company, an agent books travel costs. The limits stand in code already, and each claim takes the same steps. A teammate wants to turn it into a workflow. What do you expect?",
      options: ["Fewer tokens, but a second wish in a claim can get lost", "More claims over the limit get stopped than before", "About the same tokens, but more claims with a right answer"], ok: 0,
      miss: {
        1: "The limits stand in code already, and they stop each claim that is over them. The steps change nothing about that.",
        2: "It is the other way round. In our test, the workflow read far fewer tokens, and there was no clear difference in right answers.",
      },
      hint: "What did the rule in code change, and what did the fixed steps change?",
      then: ["Two repairs, two effects. The rule in code stops forbidden actions, with an agent or without one. The fixed steps make the path short and always the same."],
    },
    /* ---------- 4. the shapes ---------- */
    {
      id: "shapes", kind: "show", title: "When a message does not fit",
      keep: "A chain, a router, calls side by side, a check that sends work back: in all four, your code knows the steps.",
      beats: [
        { say: `Code can’t write every answer. Tom asks: “${parcel.message}” So code finds the help page, and a second call of the model answers from it.\nCalls in a row, with your code between them, are [[prompt-chaining|prompt chaining]].`, pic: `A row from left to right: Tom’s question, the model with the label “kind: help question”, your code with the help page, the model again, the answer: “One parcel can weigh up to 30 kg, ...” ${OFF}`, panel: scene("workflowShapes", 0) },
        { say: "Raj’s two wishes fit into no row. Somebody must notice that before the steps start.\nSo a first call sorts. One planned wish goes to its steps, and everything else to the agent. This is a **[[router|router]]**.", pic: "Three messages come to a box “router”. Ben’s refund goes to the fixed steps, Raj’s two wishes go to the agent.", panel: scene("workflowShapes", 1) },
        { say: `Sorting can fail, and then all that follows is wrong. Our first router found ${ROUTERS["yes or no"].found} of the ${COUNT.twoWishes} messages with two wishes.\nThe second found all ${ROUTERS["list first"].found}, but sent ${ROUTERS["list first"].forNothing} of the other ${ROUTERS["list first"].others} to the agent for nothing. So **test the router alone**.`, pic: `A table. “Is there a second wish?”: ${ROUTERS["yes or no"].found} of ${COUNT.twoWishes} found, ${ROUTERS["yes or no"].forNothing} of ${ROUTERS["yes or no"].others} for nothing. “List all wishes first”: ${ROUTERS["list first"].found} of ${COUNT.twoWishes} found, ${ROUTERS["list first"].forNothing} of ${ROUTERS["list first"].others} for nothing. ${OFF}`, panel: scene("workflowShapes", 2) },
        { say: "A row is also slow. Say you want the end date of 40 supplier contracts. No contract needs another one.\nYour code sends 40 calls at the same time, and joins the results. This is **[[parallelization|parallelization]]**.", pic: "Say 40 contracts lie side by side. One call goes to the model for each of them, all at the same time. Your code joins the 40 dates into one table.", panel: scene("workflowShapes", 3) },
        { say: "And who notices a bad result? Say a model writes to an angry customer. A second call reads the text, and says what breaks your rules for the tone.\nThen it goes back, up to a limit. This is **[[evaluator-optimizer|a check that sends work back]]**.", pic: "Two calls of the model. The first one writes, the second one compares with the rules for the tone. An arrow leads back with the note, say “too cold”, and has a limit: 2 times.", panel: scene("workflowShapes", 4) },
        { say: "Four shapes, and one thing in common: **your code knows every step** before the run starts. So all of them are workflows.\nWhat do you do when nobody can know the steps?", pic: "The four shapes as small drawings: a row, a fork, calls side by side, a loop with a limit. A frame around them: the steps stand in your code.", panel: scene("workflowShapes", 5) },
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
      keep: "A subagent reads in a context of its own, and gives back a short text. Many may read, and only one writes.",
      beats: [
        { say: "Say your boss asks: “Why did so many desks come back in May?” The answer hides in reviews, repair reports and emails from suppliers.\nWhat to read next depends on what the last text said. So **nobody can list the steps**.", pic: "The question, and three heaps behind it: reviews, repair reports, emails from suppliers. From each, an arrow leads to a question mark.", panel: scene("workflowTeam", 0) },
        { say: "One agent can do it. But each text stays in its context, and each later step reads it again.\nSo a lead gives each part to a **[[subagent|subagent]]**: an agent with an empty context and its own task. It gives back only a short text.", pic: "The lead at the top, and three subagents under it, one for each heap. Long pages go into each subagent, and one short text comes back up from each.", panel: scene("workflowTeam", 1) },
        { say: `We tried it with one question and six help pages. One call read all six: ${TEAM.one} tokens. With three subagents, the last call of the lead read only ${TEAM.lead}.\nBut all calls together read ${TEAM.all}. The lead is also called the **[[orchestrator|orchestrator]]**.`, pic: `Bars on one scale. One call: ${TEAM.one} tokens. The lead: ${TEAM.lead}. The three subagents: ${TEAM.subs.join(", ")}. All together: ${TEAM.all}. We split the question by hand, and each subagent was one call. ${OFF}`, panel: scene("workflowTeam", 2) },
        { say: `A short text can also hide a mistake. The page says: “Outside the EU you pay import tax to the courier.” It names no amount.\nThe subagent wrote: “... **${TEAM.invented[0]} euros** (4.90 + 6.00) for customs import tax at the border.”`, pic: `The page “Countries we deliver to”, with this sentence and no number. Next to it the short text of the subagent, and ${TEAM.invented[0]} has a cross. ${OFF}`, panel: scene("workflowTeam", 3) },
        { say: `The lead never saw the page, so it told the customer ${TEAM.invented[0]} euros.\nYour code has the page. It can look if each number of a short text stands there, **before the lead reads it**. You know it from agentic search.`, pic: `The short text on its way to the lead. In your code: ${TEAM.invented[0]} stands on no page of this subagent, with a cross. So the text goes back, and not to the lead.`, panel: scene("workflowTeam", 4) },
        { say: "And when subagents also act? Say Ana writes that she moves on Friday. One subagent sends her desk to the new address. Another one cancels it, as it would come too late.\nEach choice makes sense alone, but together **they don’t fit**.", pic: "Two subagents and one order in the database. Say one calls change_address, and the other calls cancel_order. Both arrows end at the same order, with a cross.", panel: scene("workflowTeam", 5) },
        { say: "Neither of them knew what the other one had decided. So let the subagents bring facts, and let the lead alone act.\n**Many may read, and only one writes.**", pic: "The same picture, repaired. Both subagents only read, and send a short text to the lead. One arrow goes from the lead to the order, with a tick.", panel: scene("workflowTeam", 6) },
      ],
    },
    {
      id: "askteam", kind: "choice",
      ask: "Your team lets agents work on a large program. Which job do you give to three subagents at the same time?",
      options: ["Each one lists the places in its folder that use the old login", "Each one rewrites a third of the login in its own way", "Each one takes the next step of the search for one bug"], ok: 0,
      miss: {
        1: "All three write, and none knows what the others decided. The three parts may not fit together.",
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
        { say: `Mia sends the same message once more.\nThe router finds one wish, a refund. So her message takes the fixed steps.`, pic: "At the left Mia’s message. The router is lit. Two ways lead on: the fixed steps, and the agent. The message goes to the fixed steps. Behind both ways stands one box, “the rule”, and then the database.", panel: scene("workflowWhole", 0) },
        { say: "The same call has filled in the fields: refund, D-58341, headphones. Code finds Mia’s order, and asks the rule.\n15 is more than 14. So **no money moves**.", pic: "The fixed steps are lit, and then the box “the rule”: day 15 of 14, with a cross. Nothing reaches the database.", panel: scene("workflowWhole", 1) },
        { say: `Code also writes the answer: “${lateSteps.answer}”\nThe model was called once, and **only to read**.`, pic: "Mia’s chat with this answer, written by your code. Calls of the model: 1.", panel: scene("workflowWhole", 2) },
        { say: `Ana writes: “${both.message}” These are two wishes, so the router sends her message to the agent.\nIt calls \`cancel_order\`, searches the help pages, and answers both.`, pic: `Ana’s message takes the other way. The agent is lit: cancel_order(order: "D-67409"), search_help(...), read_page(...), and the answer: “Order D-67409 has been cancelled. ... Your gift card lasts for three years.” ${OFF}`, panel: scene("workflowWhole", 3) },
        { say: "Its call to cancel went **through a rule in code** too: the desk is still being packed, so it is allowed.\nWhichever way a message takes, the rules stand before the action.", pic: "The box “the rule” is lit, now on the way of the agent: being packed, with a tick. The database says: cancelled.", panel: scene("workflowWhole", 4) },
        { say: "So ask two questions before you build. Can I write down the rule? Then it goes into code.\nCan I write down the steps? Then it is a workflow. **What is left is for an agent.**", pic: "The whole diagram with two notes. At the box “the rule”: can I write down the rule? At the fixed steps: can I write down the steps? At the agent: what is left.", panel: scene("workflowWhole", 5) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know what belongs into code, what a workflow gives and loses, and when several agents fit.\nNext, you see which shape to try first, count what a team reads, find out when it does harm, and build all of it." },
    /* ---------- how it works: why ---------- */
    {
      id: "why", kind: "show", title: "Which shape first?",
      keep: "Take the simplest shape that passes your tests. A rule is for code, and a fair exception needs judgement.",
      beats: [
        { say: "**Start with one call** of the model. When that is not enough, take fixed steps, then one agent, and several agents last.\nAnthropic advises to add more only when needed, and OpenAI to get the most out of one agent first.", pic: "Four steps up a stair: one call, fixed steps, one agent, several agents. An arrow at the side: more calls, and harder to test.", panel: scene("workflowWhy", 0) },
        { say: "Why not start with the agent? Its next run can take another path, so you must test paths, and not only answers.\nA workflow takes the path that you wrote. When something breaks, you know which step it was.", pic: "Two rows of runs. The workflow: three times the same path, and a cross at step 3. The agent: three different paths.", panel: scene("workflowWhy", 1) },
        { say: "But is support not a good job for agents? Anthropic calls it a natural fit. The same list says that code can handle actions such as refunds.\nSo **both stand together**: the agent talks, and code holds the rules.", pic: "The agent and the customer talk. Between the agent and the database stands your code with the rules.", panel: scene("workflowWhy", 2) },
        { say: "OpenAI names the approval of refunds as a job for an agent, because it can need judgement. Say a customer is two days late, as they were in hospital.\nDays are for code. **A fair exception needs judgement**, so there a person decides.", pic: "Two cards. Day 32 of 30: code says no. Say “I was in hospital”: judgement, so it goes to a person, with the order next to it.", panel: scene("workflowWhy", 3) },
      ],
    },
    /* ---------- by hand ---------- */
    {
      id: "hand", kind: "show", title: "What a team reads",
      keep: "For one answer, a team reads more than one agent. It pays when the lead goes on, because its context stays small.",
      beats: [
        { say: `Does a team save tokens? Take ${PAGES} pages with ${n(PAGE)} tokens each. The start has ${n(START)}: the instructions, the tools and the question.\nThe short text of a subagent has ${SHORT}.`, pic: `Six pages with ${n(PAGE)} tokens each, one start with ${n(START)}, and one short text with ${SHORT}, drawn on one scale. Only what the model reads is counted.`, panel: scene("workflowHand", 0) },
        { say: `One agent asks for all ${PAGES} pages in its first reply. So its first call reads the start, and its second call reads the start and all pages.\n${n(START)} + ${n(ALONE.last)} = ${n(ALONE.all)}`, pic: `One agent, two bars: ${n(START)}, and ${n(ALONE.last)}, which is the start and six pages. Together ${n(ALONE.all)}.`, panel: scene("workflowHand", 1) },
        { say: `Now three subagents with two pages each. Each one reads the start, and then the start with its two pages.\n${AGENTS} × (${n(START)} + ${n(START + 2 * PAGE)}) = ${n(GROUP.subs)}`, pic: `Three subagents, each with two bars: ${n(START)}, and ${n(START + 2 * PAGE)}. All three together: ${n(GROUP.subs)}.`, panel: scene("workflowHand", 2) },
        { say: `The lead reads the start, and later the start with three short texts: ${n(START)} and ${n(GROUP.lead)}.\n${n(GROUP.subs)} + ${n(START)} + ${n(GROUP.lead)} = ${n(GROUP.all)}\nSo **the team reads more**, and not less.`, pic: `The lead joins: ${n(START)}, and ${n(GROUP.lead)}. The team in all: ${n(GROUP.all)}. One agent: ${n(ALONE.all)}.`, panel: scene("workflowHand", 3) },
        { say: `Then why a team? Look at the last call: ${n(GROUP.lead)} tokens for the lead, and ${n(ALONE.last)} for the agent alone. Each later step reads that again.\nAfter one more step with ${HAND.more} new tokens, the team is at ${n(LATER.group)}, and the agent at ${n(LATER.alone)}.`, pic: `The last call: ${n(GROUP.lead)} against ${n(ALONE.last)}. In all, after the answer: ${n(GROUP.all)} against ${n(ALONE.all)}. After one more step: ${n(LATER.group)} against ${n(LATER.alone)}.`, panel: scene("workflowHand", 4) },
        { say: `Be careful with one comparison. An agent that opens one page after the other reads ${n(ALONE.slow)} in all.\nThat is the price of going **page by page**, and not of being alone. So compare a team with the ${n(ALONE.all)}.`, pic: `Three bars on one scale. One agent, page by page, 7 calls: ${n(ALONE.slow)}. The team: ${n(GROUP.all)}. One agent, all pages in one reply: ${n(ALONE.all)}. The last two are compared.`, panel: scene("workflowHand", 5) },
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
      keep: "The same kind of team can be tried on two different jobs, with the same number of tokens as one agent.",
      beats: [
        { say: "A team reads more. Does it also answer better? A study tried one kind of team, a lead with subagents, against one agent.\nBoth had **the same budget of tokens**, so the team could not win by reading more.", pic: "At the left one agent, at the right a lead with subagents. Under both, a bar of the same length: the budget of tokens.", panel: scene("workflowStudy", 0) },
        { say: `The first job was questions about companies. One agent got ${round(STUDY.finance.alone)} of 100 right, and the team ${round(STUDY.finance.team)}.\nRevenue, cost and market can each be looked up alone. So the parts **do not need each other**.`, pic: `Two bars, right answers of 100: one agent ${round(STUDY.finance.alone)}, the team ${round(STUDY.finance.team)}. Under them three parts side by side: revenue, cost, market.`, panel: scene("workflowStudy", 1) },
        { say: `The second job was planning in a game: which thing to craft first, and what to make from it. Each step needs the one before.\nHere, one agent got ${round(STUDY.planning.alone)} of 100 right.`, pic: `The same two bars for planning: one agent ${round(STUDY.planning.alone)}, the team in a dashed frame with a question mark. Under them three parts in a row, each with an arrow to the next.`, panel: scene("workflowStudy", 2) },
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
      id: "split", kind: "show", title: "Can the parts be done apart?",
      keep: "Several agents fit when the parts do not need each other, and when there is too much to read for one.",
      beats: [
        { say: `So the same team shape gave ${STUDY.finance.change} on one job, and ${STUDY.planning.change} on the other.\nWith the same tokens for both, the difference is **the kind of job**. The planning team cut a row of steps into parts, and spent its tokens on messages.`, pic: `Two pairs of bars on one scale, right answers of 100. Questions about companies: ${round(STUDY.finance.alone)} and ${round(STUDY.finance.team)}, ${STUDY.finance.change}. Planning: ${round(STUDY.planning.alone)} and ${round(STUDY.planning.team)}, ${STUDY.planning.change}.`, panel: scene("workflowSplit", 0) },
        { say: "Before you build a team, ask: can the parts be done apart? And is there more to read than one context holds well?\nOnly with **two times yes**, try a team.", pic: "Two questions with a box each. The desks that came back in May: yes, yes. Planning in the game: no.", panel: scene("workflowSplit", 1) },
        { say: "And count what it costs. Anthropic wrote in 2026 that a team uses 3 to 10 times the tokens of one agent for the same job.\nSome teams built one for months, and then **a better prompt** for one agent did as well.", pic: "One bar for one agent, and a bar for a team that ends somewhere between 3 and 10 times its length.", panel: scene("workflowSplit", 2) },
      ],
    },
    {
      id: "frame", kind: "show", title: "Do you need a framework?",
      keep: "Write the steps once by hand. A framework then saves work, as long as you can see the messages that it sends.",
      beats: [
        { say: "You can write all these shapes in plain code. Frameworks such as LangGraph or the OpenAI Agents SDK have them ready.\nLangGraph also saves the state of a run, so it can **go on after a crash**, or wait for a person.", pic: "At the left your own code: a call, an if, a loop. At the right a framework with the same shapes, and with: saved state, go on after a crash, wait for a person.", panel: scene("workflowFrame", 0) },
        { say: "Some of them hide the prompt that really goes to the model. Then you can’t see why an answer is wrong. LangGraph says that it does not do this.\nSo **read the messages that it sends**, whatever you take.", pic: "A framework as a closed box between your code and the model. A window in it shows the messages: system prompt, tools, results.", panel: scene("workflowFrame", 1) },
        { say: "You will also meet the word **[[handoff|handoff]]**. A subagent works for the lead, and only gives a text back.\nAfter a handoff, the other agent takes over the chat, say the one for repairs. The customer now talks to it.", pic: "Two small drawings. Subagent: the customer talks to the lead, and a text comes back from the subagent. Handoff: the chat moves from the shop agent to the repair agent.", panel: scene("workflowFrame", 2) },
      ],
    },
    /* ---------- the build ---------- */
    {
      id: "build", kind: "build", title: "Build the workflow", keep: "You wrote the rule, the fixed steps of a refund, the router before them, and a lead that reads only short texts.",
      task: [
        "`why_not(order, line)` gives back why a refund is not possible, or an empty text. The order must be delivered. Gift cards and final-sale items never go back. The limit is 30 days, and 14 for opened headphones and earbuds. The last day still counts.",
        "`refund_steps(message, customer)` reads the message with `read_message`, finds the order and the item, asks the rule and calculates the money. It only prepares the refund, and each end has its own text, as in the tests.",
        "`route(fields)` gives back `\"fixed steps\"` for one wish with a kind in `STEPS`, and `\"agent\"` for all others.",
        "`lead(question, parts)` calls `model` once for each part, with the task and its pages, and then with the question and the short texts. It gives back the answer, and the number of words that the lead read.",
      ],
      given: GIVEN,
      data: ["workflow_shop"],
      parts: [
        {
          title: "The rule, in code",
          say: "`why_not` gives back the reason why a refund is not possible, or an empty text when it is. The first lines hold the simple cases. Then comes the time. `days` is the number of days since the delivery, and the last day still counts. When is it too late?",
          code: RULE,
          fill: [GAPS[0]],
          python: [
            { code: "line[\"item\"] in [\"headphones\", \"earbuds\"]", means: "This is true when the item is one of the two." },
            { code: "str(days)", means: "This turns a number into a text, so that `+` can join it to another text." },
          ],
          tests: [TEST.day15, TEST.last14, TEST.last30, TEST.day31, TEST.closed, TEST.sent, TEST.card, TEST.sale],
          hint: "Day 14 of 14 is the last day, so it is still possible. Mia’s day 15 of 14 is not. How do `days` and `limit` differ there?",
        },
        {
          title: "The fixed steps",
          say: "Now the steps of a refund, one after the other. The model reads the message, and code does the rest. `price` is what one piece costs in the shop, and `ordered` is how many the order has. `pieces` is how many go back. How much money does the customer get?",
          code: REFUND,
          fill: [GAPS[1]],
          python: [
            { code: "price, ordered = …", means: "This gives a name to two values in one line." },
            { code: "fields[\"pieces\"] or ordered", means: "This takes the number from the message. When it is 0, it takes `ordered`." },
            { code: "is None", means: "`None` means that nothing was found." },
          ],
          tests: [TEST.chairs, TEST.one, TEST.shelves, TEST.all, TEST.late, TEST.money, TEST.many, TEST.friend, TEST.nobody, TEST.number, TEST.item],
          hint: "Think of Ben’s two chairs. You have calculated what he gets when both go back. When only one goes back, it is 120 euros.",
        },
        {
          title: "The router",
          say: "Not every message fits these steps. The model has filled in the fields. `planned` is true when you wrote steps for this kind of wish. `second_wish` is true when the model found another wish or question. When can a message take the fixed steps, so that nothing in it gets lost?",
          code: ROUTE,
          fill: [GAPS[2]],
          python: [{ code: "fields[\"kind\"] in STEPS", means: "This is true when the kind stands in the list `STEPS`. So far, the list holds only the refund." }],
          tests: [TEST.fits, TEST.second, TEST.cancel, TEST.neither],
          hint: "Two things must hold at the same time. `and` joins two conditions, and `not` turns one around.",
        },
        {
          title: "A lead and its subagents",
          say: "A customer moves to Japan, and the question needs six help pages. Each subagent starts with a context of its own, `own`: its task and two pages. `context` is everything that the lead reads. What does the lead add to it after each subagent?",
          code: LEAD,
          fill: [GAPS[3]],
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
    # read the message, find the order and the item, ask the rule, calculate the money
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
        "Write the rule first, because the steps need it. Ask it before you calculate the money.",
        "The money is the price in the shop times the pieces that go back. The lead gets the question and the short texts, and no page.",
        "`days > limit`, `price * pieces`, `planned and not second_wish` and `short`.",
      ],
      solution: [RULE, REFUND, ROUTE, LEAD].map((code, i) => code.replace("___", GAPS[i]!)).join("\n"),
      then: [
        "Look at the last message. It holds two wishes, and it still took the fixed steps. Why?",
        `The model that sorts saw only one of them, so \`more\` was false. The question about the desk is lost, and your code can’t know that. This is the first router of our test, which found ${ROUTERS["yes or no"].found} of ${COUNT.twoWishes}. So ask it with messages that you have sorted by hand, before you trust it.`,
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
    { title: "Towards a Science of Scaling Agent Systems", from: "arXiv 2512.08296", url: "https://arxiv.org/html/2512.08296v3", year: 2026, backs: "The same kind of team against one agent with equal tokens: +80.8% on finance and −50.3% on planning." },
    { title: "Multi-Agents: What’s Actually Working", from: "Cognition", url: "https://cognition.com/blog/multi-agents-working", year: 2026, backs: "Many agents may read, and only one writes." },
    { title: "LangGraph overview", from: "LangGraph docs", url: "https://docs.langchain.com/oss/python/langgraph/overview", year: 2026, backs: "What a framework gives, and that this one does not hide the prompt." },
  ],
};
