import type { Lesson } from "../types";
import { withNote } from "../../data/agent-answers.json";
import { scene } from "./scene";
import { line } from "../../lesson/scenes/call-line";
import { ALWAYS, BOTH, CHECKS, COST, EARLY, HAND, NORD, PAGES, RULED, RUNS, SHOP, SINGLE, SUM, TABLE } from "../../lesson/scenes/agentic.data";

const n = (x: number) => x.toLocaleString("en-US");
const word = (x: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][x] ?? String(x);
const { nord, fjord, wren, brio, shipping, failed, session, late, ember } = RUNS;
type Run = typeof nord;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const call = (run: Run, step: number) => { const { name, input } = run.replies[step - 1]!.calls[0]!; return line({ tool: name, input }); };
const said = (run: Run, step: number) => run.replies[step - 1]!.text;
const last = (run: Run) => run.replies.at(-1)!.text;
/** What our code sent back, without its first words. */
const note = (run: Run) => run.replies.find((r) => r.note)!.note!;
const text = (page: keyof typeof PAGES) => PAGES[page].split("\n").at(-1)!;
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
// Good runs in which our code sent a note after the first answer.
const NOTED = Object.values(withNote).reduce((a, b) => ({ runs: a.runs + b.runs, stopped: a.stopped + b.stopped, third: a.third + b.third }));
const OFF = "Thinking off, temperature 0.";
const WAYS = [
  ...([["One search with 3 pages in the prompt", "fixed3"], ["One search with 20 pages in the prompt", "fixed20"], ["The agent", "agent"], ["The agent with thinking", "thinking"], ["The agent with the rule", "sentence"]] as const).map(([name, way]) => [name, TABLE[way].one.right, TABLE[way].two.right, TABLE[way].two.seconds]),
  ["Asking every time", ALWAYS.one, ALWAYS.two, ALWAYS.secondsTwo], ["The agent with our checks", CHECKS.one, CHECKS.two, CHECKS.secondsTwo],
];
const RULE = "When a page names a part, read the page of that part too.";
const FURTHER = "Search further, or say that you could not find the answer.";
const NOT_FOUND = "I could not find this on our pages. A colleague will write to you.";
const { two: HARD, one: EASY } = EARLY;
const ASKED = TABLE.agent.two.runs, TOLD = CHECKS.before + CHECKS.falseBefore;
const TWICE = "The five titles: “Fjord standing desk”, “Motor M-18”, “Brio standing desk”, “Ember standing desk”, “Isle standing desk”.";

const GIVEN = `import json, math, re

PAGES, RUNS = agentic_pages["pages"], agentic_pages["runs"]
NOT_FOUND = "I could not find this on our pages. A colleague will write to you."
# The number of times that the model was called.
CALLED = []

def title_of(text):
    """The first line of a page."""
    return text.split("\\n")[0].lstrip("# ")

# Keyword search over all pages: BM25, as in the lesson on hybrid search.
def words_of(text):
    return re.findall("[a-z]+-[0-9]+|[a-z0-9]+", text.lower())

WORDS = {page: words_of(text) for page, text in PAGES.items()}
MEAN = sum(len(words) for words in WORDS.values()) / len(WORDS)

def titles(query):
    """The five best pages for a query: name and title, and no text."""
    scores = {}
    for word in sorted(set(words_of(query))):
        have = [page for page in WORDS if word in WORDS[page]]
        rare = math.log(1 + (len(WORDS) - len(have) + 0.5) / (len(have) + 0.5))
        for page in have:
            times = WORDS[page].count(word)
            scores[page] = scores.get(page, 0) + rare * times * 2.2 / (times + 1.2 * (0.25 + 0.75 * len(WORDS[page]) / MEAN))
    best = sorted(scores, key=lambda page: (-round(scores[page], 9), page))[:5]
    return json.dumps([{"page": page, "title": title_of(PAGES[page])} for page in best]) if best else "No page found."

# The two tools. Each one gives a text for the model, and a state for your code, as in the last lesson.
def search_help(values):
    return titles(values["query"]), "done"

def read_page(values):
    name = values["page"]
    return (PAGES[name], "done") if name in PAGES else ("There is no page " + name + ".", "no")

TOOLS = {"search_help": search_help, "read_page": read_page}
NEEDS = {"search_help": ["query"], "read_page": ["page"]}

def run_tool(name, values, tools):
    if name not in tools:
        return "There is no tool " + str(name) + ". The tools are: " + ", ".join(tools), "no"
    if type(values) is not dict or sorted(values) != NEEDS[name] or not all(type(value) is str for value in values.values()):
        return name + " needs these values: " + json.dumps(NEEDS[name]), "no"
    try:
        tool = tools[name]
        return tool(values)
    except Exception:
        return "This tool does not work now.", "no answer"

def tool_calls(reply):
    return [part for part in reply["content"] if part["type"] == "tool_use"]

def answer_text(reply):
    return "".join(part["text"] for part in reply["content"] if part["type"] == "text")

def user(content):
    return {"role": "user", "content": content}

def said(reply):
    return {"role": "assistant", "content": reply["content"]}

def result_message(calls):
    """Runs the calls. Gives back the message with the results, and the lines for the trace. Each line now also holds the text of the result."""
    parts, lines = [], []
    for call in calls:
        text, state = run_tool(call["name"], call["input"], TOOLS)
        parts.append({"type": "tool_result", "tool_use_id": call["id"], "content": text, "is_error": state != "done"})
        lines.append((call["name"], call["input"], state, text))
    return user(parts), lines

def trace_of(*calls):
    """The trace of some calls, for the tests."""
    return result_message([{"id": "toolu_0", "name": name, "input": values} for name, values in calls])[1]

def reply_of(stored, step):
    parts = [{"type": "text", "text": stored["text"]}] if stored["text"] else []
    parts += [{"type": "tool_use", "id": "toolu_" + str(step) + "_" + str(i), "name": call["name"], "input": call["input"]} for i, call in enumerate(stored["calls"])]
    return {"content": parts, "stop_reason": "tool_use" if stored["calls"] else "end_turn"}

def model(messages):
    """Stands in for the model. It checks the messages, and gives back the next reply of a stored run."""
    question, place = messages[0]["content"], 1
    if question not in RUNS:
        raise ValueError("The stand-in has no stored reply to this question.")
    for step, stored in enumerate(RUNS[question]):
        reply = reply_of(stored, step)
        if place == len(messages):
            CALLED.append(step)
            return reply
        if messages[place] != said(reply):
            raise ValueError("400: message " + str(place + 1) + " must be the last reply of the model.")
        after = messages[place + 1]["content"] if place + 1 < len(messages) else None
        if stored["calls"] and [part["tool_use_id"] for part in after or []] != [call["id"] for call in tool_calls(reply)]:
            raise ValueError("400: there is no result for the tool call " + stored["calls"][0]["name"] + ".")
        if not stored["calls"] and after != stored.get("note"):
            raise ValueError("The stand-in has no stored reply to this message: " + str(after))
        place = place + 2
    raise ValueError("The stand-in has no more stored replies to this question.")

def run(messages, trace):
    """The harness of the last lesson, with a limit of 10 steps. It goes on from these messages, and gives back the answer.
    At the limit, it gives back NOT_FOUND. A reply that was cut is not kept, and then it gives back an empty text."""
    for step in range(10):
        reply = model(messages)
        if reply["stop_reason"] not in ["tool_use", "end_turn"]:
            return ""
        messages.append(said(reply))
        if reply["stop_reason"] == "end_turn":
            return answer_text(reply)
        results, lines = result_message(tool_calls(reply))
        messages.append(results)
        trace.extend(lines)
    return NOT_FOUND

NUMBER_WORDS = {"two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10, "twelve": 12, "fourteen": 14, "thirty": 30, "fifty": 50}

def numbers(text):
    """All numbers in a text. “9.90” and “9.9” are one number, “1,620” is 1620, and “two” is 2."""
    found = set()
    for n in re.findall("[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+[.,][0-9]+|[0-9]+", text):
        found.add(float(n.replace(",", "") if re.fullmatch("[0-9]{1,3}(,[0-9]{3})+", n) else n.replace(",", ".")))
    found |= {float(NUMBER_WORDS[word]) for word in words_of(text) if word in NUMBER_WORDS}
    return {int(n) if n == int(n) else n for n in found}

def part_numbers(text):
    """All part numbers in a text, such as G-72. An error code such as E-205 has the same form."""
    return set(re.findall("[A-Z]+-[0-9]+", text))

# The part numbers that have a page of their own, with the number in its title.
TITLED = set().union(*(part_numbers(title_of(text)) for text in PAGES.values()))

def note_of(parts, finding):
    """What the checks found, as a message for the model. It is empty when they found nothing."""
    if parts:
        name = ", ".join(parts)
        finding = "a page that you read names " + name + ", and you opened no page about " + name
    return "A check of your answer: " + finding + ". Search further, or say that you could not find the answer." if finding else ""
`;

const KEEP = `def opened_pages(trace):
    opened = []
    for name, values, state, text in trace:
        if name == "read_page" and state == "done":
            opened.append(___)
    return opened
`;
const GROUNDED = `def not_grounded(answer, opened, question):
    if not opened:
        return "you opened no page"
    known = numbers(question)
    for text in opened:
        known = known | numbers(text)
    missing = []
    for number in sorted(numbers(answer)):
        if ___:
            missing.append(str(number))
    if missing:
        return "no page that you opened has these numbers: " + ", ".join(missing)
    return ""
`;
const PARTS = `def not_read(opened):
    named, read = set(), set()
    for text in opened:
        named = named | part_numbers(text)
        read = read | part_numbers(title_of(text))
    return sorted(TITLED & (___))
`;
const ANSWER = `def answer(question):
    messages, trace = [user(question)], []
    for sent_back in [0, 1]:
        text = run(messages, trace)
        if text == "": return NOT_FOUND
        opened = opened_pages(trace)
        note = note_of(not_read(opened), not_grounded(text, opened, question))
        if ___:
            return text
        messages.append(user(note))
    return NOT_FOUND
`;
const GAPS = ["text", "number not in known", "named - read", "not note"] as const;

const py = (x: unknown) => JSON.stringify(x);
const read = (page: string) => `('read_page', {'page': '${page}'})`;
const find = (query: string) => `('search_help', {'query': '${query}'})`;
const chair = "PAGES['chair-nord']", spring = "PAGES['spring-g-72']";
const TEST = {
  one: { why: "One page was opened: its text is kept", call: `opened_pages(trace_of(${read("spring-g-72")}))`, want: py([PAGES["spring-g-72"]]) },
  search: { why: "A search gives titles, and opens nothing", call: `opened_pages(trace_of(${find("Nord chair")}))`, want: "[]" },
  both: { why: "Search, read, search, read: two pages, in this order", call: `opened_pages(trace_of(${find("Nord chair")}, ${read("chair-nord")}, ${find("G-72")}, ${read("spring-g-72")})) == [${chair}, ${spring}]`, want: "True" },
  gone: { why: "A page that does not exist", call: `opened_pages(trace_of(${read("spring-g-999")}))`, want: "[]" },
  wren: { why: "The Wren chair: 120 stands on no opened page", call: `not_grounded(${py(said(wren, 3))}, [PAGES['chair-wren']], ${py(wren.question)})`, want: "'no page that you opened has these numbers: 120'" },
  right: { why: "Both pages are open, and 156 stands on one of them", call: `not_grounded(${py(last(nord))}, [${chair}, ${spring}], ${py(nord.question)})`, want: "''" },
  order: { why: "The same two pages, opened in the other order", call: `not_grounded("It carries up to 156 kg.", [${spring}, ${chair}], ${py(nord.question)})`, want: "''" },
  part: { why: "15 stands on no page. It is only a part of 156", call: `not_grounded("It carries up to 15 kg.", [${chair}, ${spring}], ${py(nord.question)})`, want: "'no page that you opened has these numbers: 15'" },
  luck: { why: "156 is right, but the page with it was never opened", call: `not_grounded("It carries up to 156 kg.", [${chair}], ${py(nord.question)})`, want: "'no page that you opened has these numbers: 156'" },
  ask: { why: "30 comes from the customer, and 4.90 from the page", call: `not_grounded("For 30 euros, you pay 4.90 euros.", [PAGES['shipping-costs']], "I order for 30 euros. What do I pay for standard shipping?")`, want: "''" },
  none: { why: "No page is open, and the answer has no number", call: `not_grounded("Yes, that is possible.", [], ${py(nord.question)})`, want: "'you opened no page'" },
  words: { why: "One page is open, and the answer has no number", call: `not_grounded("Please look at the product page.", [${chair}], ${py(nord.question)})`, want: "''" },
  named: { why: "Ben’s run: only the page of the Nord chair is open, and it names G-72", call: `not_read([${chair}])`, want: "['G-72']" },
  looked: { why: "The page about G-72 is open too", call: `not_read([${chair}, ${spring}])`, want: "[]" },
  other: { why: "The page of another gas spring was opened", call: `not_read([${chair}, PAGES['spring-g-14']])`, want: "['G-72']" },
  plain: { why: "A page that names no part", call: "not_read([PAGES['shipping-costs']])", want: "[]" },
  codes: { why: "A list of eight error codes, and none has a page of its own", call: "not_read([PAGES['errors-15']])", want: "[]" },
  empty: { why: "No page is open", call: "not_read([])", want: "[]" },
  nord: { why: "Ben: the run stopped after the first page, and the check sent it back", call: `answer(${py(nord.question)})`, want: py(last(nord)) },
  fjord: { why: "Ana: the model searched twice by itself", call: `answer(${py(fjord.question)})`, want: py(last(fjord)) },
  session: { why: "Eva read 15 minutes, and no page was open", call: `answer(${py(session.question)})`, want: py(last(session)) },
  failed: { why: "No page was opened, and after the second answer there is still none", call: `answer(${py(failed.question)})`, want: py(NOT_FOUND) },
  brio: { why: "The page of the desk is open, and M-45 was never looked up, also not after the note", call: `answer(${py(brio.question)})`, want: py(NOT_FOUND) },
};

export const lesson: Lesson = {
  id: "agentic", chapter: "agents", title: "Agentic search", line: "Let the model search again with what it found", minutes: 36, question: "agentic",
  see: "When one search is enough, how a model searches step by step, and how your code sees that it stopped too early.",
  builds: "The checks for a search agent in Python: what it opened, numbers without a place, part numbers that nobody looked up, and one more try.",
  steps: [
    /* ---------- 1. the problem ---------- */
    {
      id: "problem", kind: "show", title: "An answer that does not help",
      keep: "When only the first page names the second one, a search with the words of the question can’t look for the second.",
      beats: [
        { say: `Your harness now ends every run. But does every run tell the customer what they asked?\nBen asks: “${nord.question}” The gas spring is the part that holds the seat up.`, pic: `Ben’s chat, with the line “logged in: Ben”: “${nord.question}” Next to it a chair. The gas spring under its seat is marked.`, panel: scene("agenticProblem", 0) },
        { say: "Our small model searched the pages of the shop, opened the page of the Nord chair, and answered.\nThat took three steps. No limit was reached, and no call came twice.", pic: `Ben’s run. 1: ${call(nord, 1)} → 5 titles. 2: ${call(nord, 2)} → the page “Nord office chair”. 3: the answer. Under it two ticks from the harness: step 3 of 10, no equal call. ${OFF}`, panel: scene("agenticProblem", 1) },
        { say: "Our agent wrote: “The Nord chair uses a G-72 gas spring. For the exact weight capacity, I recommend checking the product page ...”\nBen still **does not know the kilos**, although our pages have them.", pic: `Ben’s chat with the answer of the agent: “The Nord chair uses a G-72 gas spring. For the exact weight capacity, I recommend checking the product page ...” Next to it a page in a dashed frame, never opened: “Gas spring G-72. ${text("spring-g-72")}”`, panel: scene("agenticProblem", 2) },
        { say: "Why is this question so hard? Try it first with the app that you know: your code searches once, puts the best pages into the prompt, and calls the model once.\nThis is **one fixed search**.", pic: "The way through a RAG app: Ben’s question, one search, a prompt with the best 3 pages, the model, the answer. Each step runs once.", panel: scene("agenticProblem", 3) },
        { say: "It finds the chairs Nord, Opal and Sol. The first page is the right one, and it names the gas spring: G-72.\nBut it does not say how much a G-72 can carry.", pic: `The three pages in the prompt. The first one in full: “Nord office chair. ${text("chair-nord")}” G-72 is marked. The other two only with their titles: “Opal office chair”, “Sol office chair”.`, panel: scene("agenticProblem", 4) },
        { say: `That stands on the page “Gas spring G-72”: 156 kg. But this page does not say “Nord”.\nThe shop sells ${SHOP.springs} gas springs, and for Ben’s question, our keyword search puts the right one at **rank ${NORD.rank}**.`, pic: `The list of the search for Ben’s question: 1 Nord office chair, 2 Opal office chair, 3 Sol office chair, then a line, as only these three go into the prompt, then ..., and ${NORD.rank} Gas spring G-72. Next to it the page “Gas spring G-72”: “${text("spring-g-72")}” 156 kg is marked.`, panel: scene("agenticProblem", 5) },
        { say: `So with one fixed search, our model made up a number: “... rated to carry up to **150 kilograms**.”\nWe asked ${ASKED} questions that need two pages. With the best 3 pages in the prompt, ${word(TABLE.fixed3.two.right)} answer was right.`, pic: `The answer after one fixed search: “${NORD.fixed3}” 150 has a cross, as it stands on none of the 3 pages. Under it ${ASKED} squares, ${TABLE.fixed3.two.right} filled, each with a tick. The others have a cross: not right. ${OFF}`, panel: scene("agenticProblem", 6) },
        { say: `Is the model too weak? No: with the two right pages in the prompt, it got all ${TABLE.given.two.right} right. The search did not bring them.\nWith the best 20 pages, ${TABLE.fixed20.two.right} answers were right. Ben’s said 154 kg, the number of **another gas spring**.`, pic: `Three bars, right answers of ${ASKED} questions that need two pages: the best 3 pages ${TABLE.fixed3.two.right}, the best 20 pages ${TABLE.fixed20.two.right}, only the two right pages ${TABLE.given.two.right}. Under them the answer with 20 pages: “... can carry a person of up to 154 kg.” 154 has a cross. Under it the page where 154 kg stands: “Gas spring G-14”. ${OFF}`, panel: scene("agenticProblem", 7) },
        { say: "The cause is the part number. G-72 stands on the first page, and **not in the question**, so no first search can look for it.\n[[rewrite|Query rewriting]] lets a model write a better question first. But then, nobody has read a page yet.", pic: "From top to bottom: Ben’s question, the page “Nord office chair” with G-72 marked, and the page “Gas spring G-72”. Two arrows with words: “Nord” stands in the question. “G-72” stands on page 1, not in the question. The straight way from the question to page 2 is dashed and has a cross.", panel: scene("agenticProblem", 8) },
      ],
    },
    {
      id: "askproblem", kind: "choice",
      ask: "A clinic has a page for each doctor, such as “Doctor Lind, room 214”, and a page for each of its 90 rooms, such as “Room 214, second floor”. The app searches once. It can’t answer “On which floor is Doctor Lind?”. Which change helps?",
      options: ["Write the floor on the page of each doctor", "Let a model rewrite the question before the search", "Use vector search, as it compares the meaning"], ok: 0,
      miss: {
        1: "The rewrite knows only the question. Nobody has read “room 214” yet, so it can’t put that into the query.",
        2: "The page of the room does not say “Lind”. By its meaning, it looks like the pages of 89 other rooms.",
      },
      hint: "Which page can the first search find, and what is missing there?",
      then: ["Then the one page that the search can find has the whole answer. With our 40 gas springs, more pages in the prompt were not enough."],
    },
    /* ---------- 2. search as a tool ---------- */
    {
      id: "search", kind: "show", title: "Search again with a new word",
      keep: "In agentic search, the model decides what to search for, and when it has enough. The next query can hold a word from the last page.",
      beats: [
        { say: "You can’t always change the pages. Then somebody must read the first page, and search again with what it says.\nThe model can do that, because our agent has the search as a tool.", pic: "The agent loop of the last lesson, with the tools of our agent under your code. search_help is marked, and gives back titles. read_page gives back the text of one page.", panel: scene("agenticSearch", 0) },
        { say: `Ana asks: “${fjord.question}” Our agent wrote a query, and got five titles. It opened the first page: “It works with motor M-18.”\nThere are no kilos on it. One fixed search ends here.`, pic: `Ana’s chat: “${fjord.question}” Step 1: ${call(fjord, 1)} → five titles, first “Fjord standing desk”. Step 2: ${call(fjord, 2)} → “Fjord standing desk. ${text("desk-fjord")}” M-18 is marked. ${OFF}`, panel: scene("agenticSearch", 1) },
        { say: "But the agent goes on. It writes a new query: “Fjord desk lift motor M-18 weight capacity”.\n**M-18 comes from the page** that it has just read. Ana did not write it.", pic: `Step 3: ${call(fjord, 3)}. M-18 is marked in the page of step 2 and in the new query, and an arrow joins the two. ${TWICE} “Motor M-18” is marked. ${OFF}`, panel: scene("agenticSearch", 2) },
        { say: `Now “Motor M-18” is among the titles. The model opens this page, and answers: “${last(fjord)}”\nThat is right.`, pic: `Steps 1 to 3 as before. Step 4: ${call(fjord, 4)} → “Motor M-18. ${text("motor-m-18")}” Step 5: the answer: “${last(fjord)}” 282 is marked on the page and in the answer.`, panel: scene("agenticSearch", 3) },
        { say: "This is **[[agentic-search|agentic search]]**. Agentic means: like an agent. The model decides what to search for, and when it has enough.\nIn a RAG app, it is also called agentic RAG.", pic: "Two ways, one above the other. One fixed search: question, search, prompt, model, answer, in one line. Agentic search: the question goes to the model. Under the model stands “search, or open a page”: an arrow with “I need more” goes down to it from the model, and one with “titles, a page” goes back up. The answer comes when the model has enough.", panel: scene("agenticSearch", 4) },
      ],
    },
    {
      id: "asksearch", kind: "choice",
      ask: "A garage’s agent gets the question “Which oil does my car need?”. It calls `my_car()` → “Fiat Panda, 2019”. Then it calls `search_pages(query: \"which oil for a car\")`, and gets 40 pages about oil. What went wrong?",
      options: ["The query leaves out what the first result said", "The search gives back too many pages at once", "It should have searched before it looked at the car"], ok: 0,
      miss: {
        1: "With 5 pages in place of 40, the right one is still not there for sure. Nothing in the query says which car it is.",
        2: "Then the search would know even less. The car had to come first, as its name is the word that the search needs.",
      },
      hint: "What does the agent know now that the customer did not write?",
      then: ["A second search helps only when it uses what the first step brought. “Fiat Panda 2019 oil” would look for the right page."],
    },
    /* ---------- 3. which question needs which way ---------- */
    {
      id: "sort", kind: "show", title: "When one search is enough",
      keep: "Does the question name each page that is needed? Then one fixed search is enough. To say that, you must know how your pages are built.",
      beats: [
        { say: `Should every question go this way now? Eva asks: “${shipping.question}”\nThe agent needs three steps for that: it searches, reads one page, and answers.`, pic: `Eva’s chat: “${shipping.question}” 1: ${call(shipping, 1)} → 5 titles. 2: ${call(shipping, 2)} → “Shipping is free above 50 euros. ...” 3: “${last(shipping)}” ${OFF}`, panel: scene("agenticSort", 0) },
        { say: `One fixed search needs one call. Eva wrote “shipping” and “free”, and the page has both words. We asked ${TABLE.fixed3.one.runs} questions with the answer on one page, and it got all ${TABLE.fixed3.one.right} right.\nSo one fixed search stays **your first choice**.`, pic: `Eva’s question and the page “Shipping costs”: “Shipping is free above 50 euros. ...” The words “shipping” and “free” are marked in both. Under them ${TABLE.fixed3.one.runs} squares, all filled: one fixed search with the best 3 pages. ${OFF}`, panel: scene("agenticSort", 1) },
        { say: `When do you need the agent? Ask: **does the question name each page** that is needed? “Which gas spring is in the Opal chair?” does: it says “Opal”.\nBen’s question needs two. “Gas spring” fits ${SHOP.springs} pages. Only “G-72” names the right one.`, pic: "Two questions, each with the pages that it needs. “Which gas spring is in the Opal chair?”: the page “Opal office chair”, with a tick, as “Opal” is in the question. Ben’s question: “Nord office chair”, with a tick, and “Gas spring G-72” in a dashed frame, as “G-72” is not in the question.", panel: scene("agenticSort", 2) },
        { say: "How do you know which pages a question needs? You must know **how the pages are built**.\nIn our shop, the kilos stand only on the page of the part. So a question about a part of a product needs two pages.", pic: "How our shop is built. The page of a chair, which names its part: “It works with gas spring G-72.” The page of a gas spring, with the line “It can carry a person of up to 156 kg.” An arrow goes from G-72 on the first page to the second one.", panel: scene("agenticSort", 3) },
        { say: "And in your own app? Read your pages. Or take real questions, answer them with one fixed search, and **count the right answers**.\nThen look at the others: which page was missing in the prompt?", pic: "Say 8 real questions, as rows. Each one went through one fixed search. Six have a tick. Two have a cross, with the title of the page that was missing in the prompt: “Gas spring G-72” and “Motor M-18”. Right answers: 6 of 8.", panel: scene("agenticSort", 4) },
        { say: "Even then, look for **a fixed way** first. Ben’s path is always chair, gas spring, kilos. So your code could take G-72 from the first page, and open the second.\nWe let the agent do it because these answers are easy to check.", pic: "Ben’s question, and a fixed way in your code: open the page “Nord office chair”, take its part number G-72, open the page “Gas spring G-72”. Under it: the path is the same for each chair, so no model decides.", panel: scene("agenticSort", 5) },
        { say: "Agentic search is for **paths that you can’t list**. Say Ben writes: “My desk stops halfway up. What can I do?”\nThe page may name the motor, a cable or an error code, and each one leads to another page.", pic: "Say Ben writes: “My desk stops halfway up. What can I do?” The page “Desk problems” names one of these: the motor, a cable, an error code. From each of the three, an arrow leads to a dashed box with a question mark: a page that nobody knows before.", panel: scene("agenticSort", 6) },
      ],
    },
    {
      id: "asksort", kind: "choice",
      ask: "A festival has a page for each band, with its day, its time and its stage. And it has a page for each stage, with its bus line. Which question needs a second search?",
      options: ["Which bus goes to the stage where Red Lamp plays?", "On which day and at what time does Red Lamp play?", "Which bus goes to the North Stage on Sunday?"], ok: 0,
      miss: {
        1: "These are two facts, but both stand on the page of the band. The question names this band.",
        2: "The question names the North Stage, and its page has the bus line. One search finds it.",
      },
      hint: "For each question, write down the pages that it needs. Which page does the question not name?",
      then: ["The word “stage” fits the page of every stage, and only the page of the band says which one it is. The number of facts does not matter. It matters if the question names each page."],
    },
    /* ---------- 4. it stops too early ---------- */
    {
      id: "stops", kind: "show", title: "Does the agent go on?",
      keep: "Agentic search helps only when the model goes on after the first page.",
      beats: [
        { say: "Back to Ben. His question needs two searches, and the agent has the tools for them. But it stopped after the first page.\nWas that one unlucky run?", pic: `Two runs over the same five steps: search, open a page, search again, open a page, answer. Ana’s run has all five, and ends with 282 kg. Ben’s run has three. “Search again” and the second “open a page” stand in dashed frames: never. His answer has no kilos. ${OFF}`, panel: scene("agenticEarly", 0) },
        { say: `So we gave our agent the same ${ASKED} questions as before: 10 about chairs, 10 about desks, 10 about lamps.\nAll have one form: a page names a part, and only the page of the part has the number.`, pic: "Three rows of 10 squares, each with a question mark: a chair → its gas spring → kilos, a desk → its motor → kilos, a lamp → its bulb → lumens. Under them: our agent, not known yet.", panel: scene("agenticEarly", 1) },
      ],
    },
    {
      id: "guess", kind: "choice", guess: true,
      ask: `One fixed search got ${TABLE.fixed3.two.right} of these ${ASKED} questions right with 3 pages in the prompt, and ${TABLE.fixed20.two.right} with 20 pages. How many did our agent get right?`,
      options: ["4", String(TABLE.agent.two.right), "27"], ok: 1, miss: {},
      hint: "It can search again. Does it always do so?",
      then: [`${TABLE.agent.two.right} of ${ASKED}. That is more than with one search. But ${HARD.wrong} customers still did not read what they had asked for. Our model is small, and it ran once for each question. A larger one may do better, and nobody has tried that here. So count it for your own model.`],
    },
    {
      id: "early", kind: "show", title: "It stopped too early",
      keep: "An agent can stop before it has read enough. It leaves out the second page, or it opens no page at all. A step limit does not see this.",
      beats: [
        { say: `The other ${HARD.wrong} runs all opened the first page, and **never the second**.\n${HARD.noNumber} of their answers had no number, like Ben’s. One had a false number, and ${word(HARD.limit)} runs had no answer after 10 steps.`, pic: `The ${ASKED} squares: ${TABLE.agent.two.right} filled, right. ${HARD.noNumber} with a dashed frame, no answer to the question. ${HARD.invented} with a cross, a false number. ${HARD.limit} with three dots in a dashed frame, no answer after 10 steps. ${OFF}`, panel: scene("agenticEarly", 2) },
        { say: "Your harness catches only those last two. A step limit ends a run that goes on for too long.\nBen’s run **ended too soon**, and no limit sees that.", pic: "Two runs over the steps 1 to 10. One line, the step limit, stands at 10 and goes through both. A long run reaches it, and is stopped there. Ben’s run ends by itself at step 3, far before the line. The steps that it did not use are dashed. Ben’s run: thinking off, temperature 0.", panel: scene("agenticEarly", 3) },
        { say: `Then we asked the agent the ${TABLE.agent.one.runs} questions with the answer on one page. It got ${TABLE.agent.one.right} right, and one fixed search had got all ${TABLE.fixed3.one.right}.\nIn ${EASY.noPage} runs, it **opened no page at all**. ${cap(word(EASY.noPageFalse))} of these answers were false, and ${word(EASY.noPage - EASY.noPageFalse - EASY.noPageRight)} said nothing.`, pic: `Two rows of ${TABLE.agent.one.runs} squares. One fixed search: all filled. The agent: ${TABLE.agent.one.right} filled. A frame goes around the ${EASY.noPage} runs without an opened page: ${EASY.noPageRight} right, ${EASY.noPageFalse} false with a cross, ${EASY.noPage - EASY.noPageFalse - EASY.noPageRight} without an answer to the question. ${OFF}`, panel: scene("agenticEarly", 4) },
        { say: `Eva asked when she has to sign in again. The model did not search, and wrote: “${said(session, 1)}”\nThe page says 30. A fixed search always looks, and an agent **can leave it out**.`, pic: `Eva’s chat: “${session.question}” One step: “${said(session, 1)}” 15 has a cross. Next to it a page in a dashed frame, never opened: “Session problems. For safety we end a session after 30 minutes without activity. ...”`, panel: scene("agenticEarly", 5) },
        { say: `How can ${word(EASY.noPageRight)} be right without a page? Our system prompt has two rules for returns: 30 days, and 14 for opened headphones.\nBut ${word(EASY.fromPrompt)} false answers took these numbers too: “A bank can take up to **30 working days** to show a refund ...”`, pic: `The two rules in the system prompt: “A refund is possible until 30 days after the delivery. For opened headphones and opened earbuds it is 14 days.” An arrow with the words “the numbers come from here, as no page was opened” leads to two answers. One is right: “${EASY.earbuds}” One is false, with a cross at 30: “A bank can take up to 30 working days to show a refund ...” ${OFF}`, panel: scene("agenticEarly", 6) },
      ],
    },
    {
      id: "askearly", kind: "choice",
      ask: "A travel agent has the tools `my_booking` and `flight_status`. Somebody asks: “Which gate does my flight leave from?” The trace: `my_booking()` → flight LH 2480. Then the answer: “You are on LH 2480. Please look at the screens for the gate.” It used 2 of 10 steps. What do you say?",
      options: ["The run stopped too early: nobody looked up LH 2480", "The run is fine: each sentence is true, and no tool failed", "The run had too few steps: the limit must be higher"], ok: 0,
      miss: {
        1: "The answer is honest, but the traveller still has no gate. And the agent had a tool that could find it.",
        2: "It had 8 steps left. A higher limit helps a run that was cut off, and this one ended by itself.",
      },
      hint: "What did the first result bring, and which tool could use it?",
      then: ["The first result gave the word for the next call, and the call never came. You see this only when you compare the answer with the trace."],
    },
    /* ---------- 5. compare the answer with what was opened ---------- */
    {
      id: "check", kind: "show", title: "What does the answer stand on?",
      keep: "Before an answer goes out, your code asks: was a page opened, does each number stand on an opened page, and was each part number looked up?",
      beats: [
        { say: "Can your code notice an early stop? It runs every tool, so its trace holds each page that the model opened.\nBefore an answer goes out, **compare it with these pages**.", pic: "Ben’s chat has no answer yet. The answer of the model comes to your code. There, a double arrow with the word “compare” stands between the answer and the opened page in the trace: “Nord office chair”.", panel: scene("agenticCheck", 0) },
        { say: "Start with the numbers. Eva asked about the Wren chair, and the model wrote: “... the maximum weight capacity is 120 kg.”\nIt had opened one page, and 120 does not stand there. So this answer is **not [[grounded|grounded]]**.", pic: `Eva’s question: “${wren.question}” The answer: “${said(wren, 3)}” The one opened page: “Wren office chair. ${text("chair-wren")}” 120 has a cross: it is not on this page. ${OFF}`, panel: scene("agenticCheck", 1) },
        { say: `But this check alone is too weak. It finds only ${SINGLE.numbers.flags} of the ${HARD.wrong} runs, because most of the others have no number.\nBen’s answer passes: “... I recommend checking the product page ...”`, pic: `The ${HARD.wrong} runs as squares. ${SINGLE.numbers.flags} is marked: found by the check for numbers. Under them Ben’s answer, with a tick from this check: “... For the exact weight capacity, I recommend checking the product page ...” ${OFF}`, panel: scene("agenticCheck", 2) },
        { say: "So look at the opened pages too. The page of the Nord chair has the part number G-72. Did the model open a page with G-72 in its title?\nIt did not. **Nobody looked up this part.**", pic: `Ben’s one opened page. Its title is “Nord office chair”, and its text has G-72, which is marked. Under it a dashed frame for an opened page with G-72 in its title: none. ${OFF}`, panel: scene("agenticCheck", 3) },
        { say: `This check looks only at the pages that a run opened. It finds all ${SINGLE.lead.flags} runs, and none of the ${TABLE.agent.two.right} right ones.\nNo wonder: we made it **after we had read them**. And with the easy questions, it stopped ${word(EASY.unreadRight)} right answers.`, pic: `Two rows of squares. The ${ASKED} questions that need two pages: ${SINGLE.lead.flags} runs are marked, found by the check for part numbers, and the ${TABLE.agent.two.right} right ones are not. The ${TABLE.agent.one.runs} questions with the answer on one page: ${EASY.unread} are marked, and these are ${EASY.unreadRight} right answers. ${OFF}`, panel: scene("agenticCheck", 4) },
        { say: "Our check knows **the form of our part numbers**, such as G-72. It counts one only when a page of the shop has it in its title.\nYour app needs its own way to see what a page points to.", pic: "Three lines from pages, and what our check does with each. “It works with gas spring G-72.”: it counts, as there is a page “Gas spring G-72”. “E-205: the file is too large.”: it does not count, as no page has E-205 in its title. Say “You find this in room 214.”: our check does not see it, as the number of a room has another form.", panel: scene("agenticCheck", 5) },
        { say: "One case is left: the model opened **no page at all**. Then there is nothing to compare, and the answer goes back.\nThat also stops a right answer from the rules in the prompt. In your app, let these rules count as a source.", pic: "The three checks, before an answer goes out. 1: a page was opened. It is marked and has a cross, as the trace has no opened page. 2: each number stands on an opened page. 3: each part number was looked up. Then the answer goes back, and checks 2 and 3 have nothing to compare.", panel: scene("agenticCheck", 6) },
      ],
    },
    {
      id: "askcheck", kind: "choice",
      ask: "An insurance company uses the same three checks. Its third one knows table numbers, such as T-9. The agent opened one page: “Water damage is covered. The limit stands in table T-9.” It answers: “Water damage is covered, up to a limit.” Which check sends this answer back?",
      options: ["The third one, as nobody opened T-9", "The one for numbers, as the limit is missing", "None, as the page says the same"], ok: 0,
      miss: {
        1: "This check looks at the numbers that stand in the answer. Here, there is none that could be wrong.",
        2: "Each word is on the page, that is true. But the page also names a table that the model never opened.",
      },
      hint: "Go through the three checks one by one. What does each one look at?",
      then: ["The customer wants the limit, and T-9 leads to it. The check sees this, although the answer says nothing false."],
    },
    {
      id: "back", kind: "show", title: "Send it back once",
      keep: "When a check finds something, the answer goes back to the model once. If the next one fails too, the customer reads “I could not find this”.",
      beats: [
        { say: `A check found something. So your code does not show the answer, and **sends it back** to the model:\n“... a page that you read names G-72, and you opened no page about G-72. ${FURTHER}”`, pic: `Ben’s chat has no answer yet. The third check in your code has a cross: G-72 was not looked up. An arrow goes from your code back to the model, with this message: “${note(nord)}” Ben’s run. ${OFF}`, panel: scene("agenticBack", 0) },
        { say: `For Ben, that was enough. The model searched for G-72, opened its page, and wrote: “The Nord chair uses a G-72 gas spring, which can carry a person of up to **156 kg**.”\nThe checks find nothing, so Ben gets it.`, pic: `Ben’s run goes on. Steps 1 to 3 as before. 4: ${call(nord, 4)}. 5: ${call(nord, 5)} → “${text("spring-g-72")}” 6: the answer: “${last(nord)}” The three checks find nothing: a tick. ${OFF}`, panel: scene("agenticBack", 1) },
        { say: "Should an answer go back again and again? No. Each time costs calls, and the customer waits.\nSo it goes back **only once**. If the second one fails, your code writes: “I could not find this on our pages. A colleague will write to you.”", pic: `The way of an answer. First answer, the checks with a cross, sent back once. Second answer, the checks with a cross again: it is over. Then the customer reads the text of your code: “${NOT_FOUND}”`, panel: scene("agenticBack", 2) },
        { say: `We ran this on all 60 questions. ${CHECKS.right} right answers went out, and without the checks ${CHECKS.before}. False ones fell from ${CHECKS.falseBefore} to ${CHECKS.wrong.length}.\n${CHECKS.notFound} customers read that we could not find it. For ${word(CHECKS.lostRight.length)} of them, the first answer had been right.`, pic: `Two bars of 60. Without the checks: ${CHECKS.before} right, ${CHECKS.falseBefore} false, ${60 - TOLD} without an answer to the question. With them: ${CHECKS.right} right, ${CHECKS.wrong.length} false, ${CHECKS.notFound} “I could not find this”, ${CHECKS.lostRight.length} of them right at first. ${OFF}`, panel: scene("agenticBack", 3) },
        { say: `There is a simpler way, **asking every time**: each answer goes back, with only “${FURTHER}” Nobody looks at the second one.\nThat gave ${ALWAYS.right} right answers, for ${ALWAYS.calls} more calls. The checks took ${CHECKS.calls}.`, pic: `Two ways of an answer. With the checks, ${60 - CHECKS.back} first answers pass and go straight to the customer, and ${CHECKS.back} are sent back. When the second answer passes the checks, it goes to the customer. When it fails, the customer reads “I could not find this”. Asking every time: all 60 first answers go back, and each second answer goes to the customer. Next to each way, for the 60 questions: ${CHECKS.right} right and ${CHECKS.calls} more calls, ${ALWAYS.right} right and ${ALWAYS.calls} more calls. ${OFF}`, panel: scene("agenticBack", 4) },
        { say: `Asking every time was right on ${word(ALWAYS.onlyHere)} questions where the checks were not, and the checks on ${word(ALWAYS.onlyChecks)}: **too few to say**. False answers sent: checks ${CHECKS.wrong.length}, asking every time 0.\nIn “How it works”, you also try a rule in the prompt.`, pic: `A table with two rows, for the 60 questions. The checks: ${CHECKS.right} right, ${ALWAYS.onlyChecks} of them only here, ${CHECKS.wrong.length} false answer sent. Asking every time: ${ALWAYS.right} right, ${ALWAYS.onlyHere} of them only here, 0 false answers sent. ${OFF}`, panel: scene("agenticBack", 5) },
      ],
    },
    {
      id: "askback", kind: "choice",
      ask: "A hotel’s agent answers “Breakfast ends at 10”, and opened no page. Your code sends it back. Now it opens only the page “Rooms”, which has no time on it, and writes again: “Breakfast ends at 10.” What does your code do?",
      options: ["It writes that it could not find this", "It sends the answer back a second time", "It lets the answer out, as a page is open now"], ok: 0,
      miss: {
        1: "It can bring the same answer again, and the guest waits. An answer goes back only once.",
        2: "A page is open, so the first check passes. But the 10 does not stand on this page, and the check for numbers finds that.",
      },
      hint: "Go through the checks with the page “Rooms”. How often did this answer go back already?",
      then: ["The 10 has no place on the page “Rooms”, so a check finds something again. The answer went back once already, and now your code writes to the guest."],
    },
    /* ---------- the whole picture ---------- */
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "The model decides what to search for. Your code decides if the answer stands on what was opened.",
      beats: [
        { say: "Back to Eva and the Wren chair: “How much weight can its gas spring carry, in kilos?”\nIn our shop, this number stands only on the page of the part. So the question goes to the agent.", pic: `Eva’s chat: “${wren.question}” Two ways lead on: one fixed search, and agentic search, which is marked.`, panel: scene("agenticWhole", 0) },
        { say: "Steps 1 and 2: the model searches, and opens “Wren office chair”. This page names G-57.\nYour code writes its text into the trace.", pic: `1: ${call(wren, 1)} → 5 titles. 2: ${call(wren, 2)} → “... gas spring G-57.” The trace in your code holds one opened page: “Wren office chair”.`, panel: scene("agenticWhole", 1) },
        { say: "Step 3: the model says 120 kg. The limits find nothing, but the checks do: 120 is not on the page, and nobody looked up G-57.\nSo the answer **goes back** to the model.", pic: `3: the answer comes back: “${said(wren, 3)}” The three checks in your code. A page was opened: a tick. A cross: 120 is on no opened page. A cross: G-57 was not looked up. Then step 4, an arrow back to the model: sent back, as G-57 was not looked up.`, panel: scene("agenticWhole", 2) },
        { say: "Steps 4 and 5: the model searches for “G-57 gas spring”, and opens the page.\nIt says: “It can carry a person of up to 102 kg.”", pic: `4: ${call(wren, 4)} → 5 titles. 5: ${call(wren, 5)} → “${text("spring-g-57")}” The trace holds two opened pages now: “Wren office chair” and “Gas spring G-57”.`, panel: scene("agenticWhole", 3) },
        { say: "Step 6 is a new answer: 102 kg. The checks find nothing now, so Eva gets it.\nWith the first answer, she could have bought a chair that is **too weak**.", pic: `6: “${last(wren)}” Three ticks from the checks. The answer goes to Eva’s chat. ${OFF}`, panel: scene("agenticWhole", 4) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know when one search is enough, how a model searches step by step, and how your code sees that it stopped too early.\nNext, you count what each way costs, try a rule in the prompt, find what the checks can’t see, and build them." },
    /* ---------- why ---------- */
    {
      id: "why", kind: "show", title: "Do you still need the search?",
      keep: "Let a good search find the pages, and let the agent read them.",
      beats: [
        { say: "An agent could also open one file after the other, without your search. In a study from 2026, that did about as well as one search with about 1,000 documents.\nWith 500,000, it did **worse than one search**.", pic: `Bars of points, from 0 to 100, for 150 questions. A wrong answer gets 0, and a right one gets points for its facts. With about 1,000 documents: the agent that opens files 87.1, one keyword search 81.3. With about 500,000: 36.9 and 54.8. A study from 2026, 150 questions. Not our agent.`, panel: scene("agenticWhy", 0) },
        { say: "With the search as its tool, the agent did best: 69 of 100 points, and one search had 55.\nIt read about 17 times as many tokens for that. So the search finds, and **the agent reads after it**.", pic: `The bars for about 500,000 documents, with a third one: the agent with keyword search 69.4. Under them the tokens for one question: one search 5,800, the agent with the search 101,000. A study from 2026, 150 questions. Not our agent.`, panel: scene("agenticWhy", 1) },
      ],
    },
    /* ---------- inside, by hand ---------- */
    {
      id: "hand", kind: "show", title: "What each way reads",
      keep: "Sort the questions first. The easy ones go to one fixed search, and only the others to the agent.",
      beats: [
        { say: `What did Eva’s question about free shipping cost? One fixed search read ${sum(HAND.one[0]!)} input tokens. The agent had three steps, and each one reads everything before it again:\n${HAND.one[1]!.map(n).join(" + ")} = ${n(sum(HAND.one[1]!))}`, pic: `Bars on one scale. One fixed search: ${sum(HAND.one[0]!)}. The agent: ${HAND.one[1]!.map(n).join(", ")}, together ${n(sum(HAND.one[1]!))}. Both answers say 50 euros. ${OFF}`, panel: scene("agenticHand", 0) },
        { say: `That is about ${Math.round(sum(HAND.one[1]!) / sum(HAND.one[0]!))} times as much, for the same answer. And on the ${TABLE.fixed3.one.runs} easy questions, the agent got only ${CHECKS.one} right, **even with our checks**. One fixed search got all ${TABLE.fixed3.one.right}, with one call.\nSo sort the questions first.`, pic: `Two rows of ${TABLE.fixed3.one.runs} squares, for the questions with the answer on one page. One fixed search: ${TABLE.fixed3.one.right} right. The agent with our checks: ${CHECKS.one} right answers went out, 1 false one went out, and ${29 - CHECKS.one} times the customer read “I could not find this”. ${OFF}`, panel: scene("agenticHand", 1) },
        { say: `Take round numbers: ${COST.fixed} tokens for a fixed search. For the agent, ${n(COST.easy)} for an easy question, and ${n(COST.hard)} for one that needs two searches.\nSay 80 of 100 questions are easy. The agent answers all:\n80 × ${n(COST.easy)} + 20 × ${n(COST.hard)} = ${n(SUM.all80)}`, pic: `Say 100 questions: 80 easy, 20 that need two searches. All go to the agent: 80 × ${n(COST.easy)} + 20 × ${n(COST.hard)} = ${n(SUM.all80)} tokens, as one bar.`, panel: scene("agenticHand", 2) },
        { say: `Now sort first. The easy questions go to one fixed search:\n80 × ${COST.fixed} + 20 × ${n(COST.hard)} = ${n(SUM.sorted80)}\nThat is less than half.`, pic: `The same 100 questions, sorted. 80 × ${COST.fixed} + 20 × ${n(COST.hard)} = ${n(SUM.sorted80)} tokens, as a second bar on the same scale.`, panel: scene("agenticHand", 3) },
        { say: "Who sorts them? A short call with two labels, as in the lesson on prompts. Its prompt must say **how your pages are built**.\nThese are 100 small calls more, and a wrong label can bring a wrong answer. So test the sorting too.", pic: `Ben’s question gets a label, and there are two cases. The label “two pages” leads to agentic search, which looks for G-72: a tick. The label “one page” leads to one fixed search, and comes out with 150 kilograms: a cross. The prompt of the sorting call has the line “The kilos of a part stand only on the page of the part.” ${OFF}`, panel: scene("agenticHand", 4) },
      ],
    },
    {
      id: "handask", kind: "number",
      ask: `Another app has more easy questions: 90 of 100. You sort first, with the same round numbers: ${COST.fixed} tokens for a fixed search, and ${n(COST.hard)} for a question that needs the agent. How many input tokens do all 100 read together, without the small calls for the labels?`,
      value: SUM.sorted90, tolerance: 0, unit: "tokens",
      hint: `90 questions read ${COST.fixed} tokens each. How many are left for the agent?`,
      then: [`90 × ${COST.fixed} + 10 × ${n(COST.hard)} = ${n(SUM.sorted90)}. Without sorting, it is 90 × ${n(COST.easy)} + 10 × ${n(COST.hard)} = ${n(SUM.all90)}, about 3 times as much.`],
    },
    /* ---------- cheaper repairs ---------- */
    {
      id: "prompt", kind: "show", title: "Can’t you just ask it to go on?",
      keep: "Try a rule in the system prompt first. It makes good answers more frequent. The checks look at each answer that goes out.",
      beats: [
        { say: `Why not just tell the model? We added one rule to the system prompt: “${RULE}”\nOn the questions that need two pages, it now got **${TABLE.sentence.two.right} of ${ASKED} right**, and not ${TABLE.agent.two.right}.`, pic: `The system prompt, short, with the new rule marked: “... Answer in a few short sentences. ${RULE} ...” Under it two rows of ${ASKED} squares. Without the rule: ${TABLE.agent.two.right} right, ${HARD.noNumber} without an answer to the question, ${HARD.invented} false, ${HARD.limit} without an answer after 10 steps. With the rule: ${TABLE.sentence.two.right} right, ${ASKED - TABLE.sentence.two.right} false. ${OFF}`, panel: scene("agenticPrompt", 0) },
        { say: `With the answer on one page, it got ${TABLE.sentence.one.right} right, and not ${TABLE.agent.one.right}. So the **rule in the system prompt** did at least as well as our checks, for almost nothing. Try it first.\nThinking helped too, but took ${Math.round(TABLE.thinking.two.seconds)} seconds, and not ${Math.round(TABLE.agent.two.seconds)}.`, pic: `Right answers that go out, of 30 with the answer on one page and of 30 that need two, and the seconds for one question that needs two pages. ${WAYS.map(([name, one, two, seconds]) => `${name}: answer on one page ${one}, answer needs two pages ${two}, ${Number(seconds).toFixed(1)} seconds`).join(". ")}. ${OFF.slice(0, -1)}, except in the row with thinking.`, panel: scene("agenticPrompt", 5) },
        { say: `Do you still need the checks, then? With the rule, ${word(RULED.false)} **false answers still went out**. One was: “A bank can take up to 30 working days to show a refund ...”\nNo page was opened for it. Our checks find both.`, pic: `The answer with the rule in the system prompt: “${RULED.bank}” Both numbers have a cross. So has the first check: a page was opened. Next to it a page in a dashed frame, never opened: “Refund policy. ... Banks need 3 to 7 working days to show it. ...” ${OFF}`, panel: scene("agenticPrompt", 1) },
        { say: `So put the checks behind the rule. ${BOTH.right} right answers went out, and ${RULED.right} with the rule alone: no real difference. But now, **no false one went out**. ${cap(word(BOTH.notFound))} customers read that we could not find it.\nOnly ${BOTH.back} answers went back, and not ${CHECKS.back}.`, pic: "A table with three ways next to each other: our checks, the rule, and both together. Its rows: right answers for each kind of question and for all 60, false answers sent, which is marked, without an answer, such as “I could not find this”, and went back.", panel: { p: "table", strong: 3, title: "30 questions of each kind. Thinking off, temperature 0", head: ["", "Checks", "Rule", "Both"], rows: [
          ["Right, answer on one page", String(CHECKS.one), String(TABLE.sentence.one.right), String(BOTH.one)],
          ["Right, answer needs two pages", String(CHECKS.two), String(TABLE.sentence.two.right), String(BOTH.two)],
          ["Right, of 60", String(CHECKS.right), String(RULED.right), String(BOTH.right)],
          ["False answers sent", String(CHECKS.wrong.length), String(RULED.false), String(BOTH.false)],
          ["Without an answer", String(60 - CHECKS.right - CHECKS.wrong.length), String(60 - RULED.right - RULED.false), String(60 - BOTH.right - BOTH.false)],
          ["Went back", String(CHECKS.back), "–", String(BOTH.back)],
        ] } },
        { say: "Does such a rule help everywhere? In a study from 2026, a stricter rule in the prompt was tried on **three sets of questions**. It did nothing on one, did harm on one, and helped on one.\nA check in code helped on all three.", pic: "Three sets of questions, and the change in right answers, in points. HotpotQA: the rule 0.0, the check +3.2. 2Wiki: the rule −2.8, the check +5.3. MuSiQue: the rule +3.2, the check +9.4. A study from 2026. The model there was gpt-5-mini, with little thinking.", panel: scene("agenticPrompt", 2) },
        { say: "But more thinking helped this model more than the check did. And when it read enough by itself, the check gave nothing, or made the answers worse.\nSo a check helps **where the model often does not read**.", pic: "A study from 2026: the same three sets, right answers of 100, for gpt-5-mini and 1,000 questions in each set. With little thinking: 80, 64 and 34. With little thinking and the check: 83, 70 and 44. With more thinking: 91, 89 and 67. Under them, the check with more thinking, on 100 questions of each set: 0, −7 and −4.", panel: scene("agenticPrompt", 3) },
        { say: "And our own rule and checks? We made them for these questions, and tried them on the same 60. So they may do less on new ones.\nFor your app, **keep some questions apart** that you have not looked at.", pic: "Two piles of questions. The first: seen, used to make the rule and the checks. The second: not looked at, used once at the end. An arrow goes from the first pile to the rule and the checks, and from there to the second pile.", panel: scene("agenticPrompt", 4) },
      ],
    },
    /* ---------- where it breaks ---------- */
    {
      id: "late", kind: "show", title: "A late parcel",
      keep: "Eva asked about a late parcel, and the second answer is about refunds.",
      beats: [
        { say: `Try the checks on one more question. Eva writes: “${late.question}”\nThe page “Lost deliveries” has the answer: two working days after the expected date.`, pic: `Eva’s chat: “${late.question}” Next to it the page “Lost deliveries”: “Wait two working days after the expected date, because couriers often scan late. ...”`, panel: scene("agenticLate", 0) },
        { say: "First, the model opened no page, and your code sent the answer back. Then it searched, and opened “Refund policy”.\nIt wrote: “You can request a refund within 30 days of delivery. If the headphones or earbuds were opened, the window is 14 days.”", pic: `1: “${said(late, 1)}” It goes back. 2: ${call(late, 2)}. 3: ${call(late, 3)} → “... within 30 days of delivery. ... Opened headphones and earbuds have a shorter window of 14 days ...” 4: “${last(late)}” ${OFF}`, panel: scene("agenticLate", 1) },
      ],
    },
    {
      id: "guesslate", kind: "choice", guess: true,
      ask: "This is no answer to Eva’s question. What do the three checks say about it?",
      options: ["They find nothing", "The numbers have no place", "A part was not looked up"], ok: 0, miss: {},
      hint: "Go through the three checks with the page “Refund policy”.",
      then: ["They find nothing, so it goes out. This is the one false answer of the 60 that still reached a customer."],
    },
    {
      id: "blind", kind: "show", title: "What the checks can’t see",
      keep: "The checks compare an answer with the opened pages, and not with the question. They can also stop a right answer. Count both.",
      beats: [
        { say: "A page was opened. 30 and 14 both stand on it, and it names no part.\nThe checks compare the answer with the page, and **not with the question**.", pic: `Three things, one under the other: Eva’s question about the late parcel, the answer, and the page “Refund policy”. Between the answer and the page stands a tick: 30 and 14 stand on the page. Between the question and the answer stands a question mark: nobody compares these two. ${OFF}`, panel: scene("agenticBlind", 0) },
        { say: "For this, somebody must read the question, the page and the answer together.\nA person can do that for a sample, and an [[llm-judge|LLM judge]] for more of them. You know both from the chapter on evaluation.", pic: `The question, the page and the answer stand next to each other, and one frame goes around all three. Two readers under it: a person, for a sample. An LLM judge, for more answers. ${OFF}`, panel: scene("agenticBlind", 1) },
        { say: "The checks also stop right answers. Say a customer sends two parcels for 4.90 euros each. The model writes 9.80 euros, and **9.80 stands on no page**.\nSo let a tool calculate, and count its result as a source.", pic: "Say a customer asks: “What do I pay for two parcels?” The page “Shipping costs”: “... you pay 4.90 euros.” The answer: “Two parcels cost 9.80 euros.” 9.80 has a tick, as the answer is right. The check for numbers has a cross: 9.80 is on no opened page. So it stops a right answer. Under them a tool, multiply(4.90, 2) → 9.80, which is a source.", panel: scene("agenticBlind", 2) },
        { say: `One comes from our test: “${ember.question}” The model wrote M-79. That is right, but nobody had opened the page about M-79.\nIt went back, stayed right, and Eva read “I could not find this”. So **count both errors**.`, pic: `Eva’s chat: “${ember.question}” The run, from step 2. The opened page: “Ember standing desk. ... ${text("desk-ember").split(". ").at(-1)}” First answer: “${said(ember, 3)}” The check for part numbers has a cross at M-79. Second answer: “${last(ember)}” Again a cross, and Eva reads: “${NOT_FOUND}” Two counts for the 60 questions: false answers sent ${CHECKS.wrong.length}, right at first and not sent ${CHECKS.lostRight.length}. ${OFF}`, panel: scene("agenticBlind", 3) },
      ],
    },
    {
      id: "askblind", kind: "choice",
      ask: "A cinema’s agent gets the question “What do two children pay?”. It opens the page “Tickets”: “Adults 12 euros. Children 8 euros.” Here are three answers that it could write. Which one do the three checks let out?",
      options: ["“Two children pay 12 euros.”", "“Two children pay 16 euros.”", "“Two children pay 20 euros.”"], ok: 0,
      miss: {
        1: "This one is right, but 16 stands on no page. So the check for numbers stops it.",
        2: "20 stands on no page, so the check for numbers stops it. It is false, and the check does its work.",
      },
      hint: "The checks do not know what is right. Look for each number on the page.",
      then: ["12 stands on the page, so this false answer goes out. The right one, 16, is stopped. Only a reader who sees question, page and answer together can tell them apart."],
    },
    /* ---------- the build ---------- */
    {
      id: "build", kind: "build", title: "Build the checks", keep: "You keep what the model opened, look for a place for each number and for part numbers that nobody looked up, and send an answer back once.",
      task: [
        "`opened_pages(trace)` gives back the texts of the pages that `read_page` opened, in their order. `trace` holds the name, the values, the state and the text of each call.",
        "`not_grounded(answer, opened, question)` gives back `\"you opened no page\"`, or `\"no page that you opened has these numbers: 90, 120\"`, or an empty text. A number of the question is allowed. `numbers` is there.",
        "`not_read(opened)` gives back the part numbers on the opened pages that no opened page has in its title, in order. Only the ones in `TITLED` count. `part_numbers` and `title_of` are there.",
        "`answer(question)` calls `run(messages, trace)`, and then the checks. `note_of` writes what the checks found, and `user` makes a message of it. An answer goes back once. If the checks find something again, or `run` gives back an empty text, it gives back `NOT_FOUND`.",
      ],
      given: GIVEN,
      data: ["agentic_pages"],
      parts: [
        {
          title: "What did the model open?",
          say: "`trace` holds each call: the tool, its values, its state, and now also the text of its result. A search gives only titles, so it opens nothing. Later, you look for the numbers of the answer in `opened`. What do you keep of each page?",
          code: KEEP,
          fill: [GAPS[0]],
          python: [
            { code: "for name, values, state, text in trace:", means: "This goes through the trace, and names the four parts of each entry." },
            { code: "opened.append(…)", means: "This adds one thing at the end of the list `opened`." },
          ],
          tests: [TEST.one, TEST.search, TEST.both, TEST.gone],
          hint: "156 kg stands in the text of the page. The name “spring-g-72” does not have it.",
        },
        {
          title: "A number without a place",
          say: "`known` has the numbers of the question and the pages. When has a number no place?",
          code: GROUNDED,
          fill: [GAPS[1]],
          python: [
            { code: "if not opened:", means: "An empty list counts as false, so this is true when no page was opened." },
            { code: "known = numbers(question)", means: "The model may repeat a number of the question, so these numbers are known from the start." },
            { code: "known | numbers(text)", means: "This joins two sets of numbers into one." },
          ],
          tests: [TEST.wren, TEST.right, TEST.order, TEST.part, TEST.luck, TEST.ask, TEST.none, TEST.words],
          hint: "`x not in y` is true when `y` does not hold `x`. The number of the answer is `number`. Which name holds all numbers that are allowed?",
        },
        {
          title: "A part that nobody looked up",
          say: "`named` collects each part number on an opened page. `read` collects the ones in a title: such a page is about this part. Which ones did nobody look up?",
          code: PARTS,
          fill: [GAPS[2]],
          python: [
            { code: "named | part_numbers(text)", means: "`a | b` holds all that is in one of the two sets." },
            { code: "TITLED & (…)", means: "`TITLED` holds all part numbers with a page of their own, so an error code does not count. `a & b` holds only what is in both, and `a - b` what is in `a` and not in `b`." },
          ],
          tests: [TEST.named, TEST.looked, TEST.other, TEST.plain, TEST.codes, TEST.empty],
          hint: "G-72 is in `named`. When its own page is open too, it is also in `read`, and then nothing is left to look up.",
        },
        {
          title: "Send it back once",
          say: "`note` holds what the checks found. When may `text` go out?",
          code: ANSWER,
          fill: [GAPS[3]],
          python: [
            { code: "for sent_back in [0, 1]:", means: "This runs the lines below it at most two times: for the first answer, and for the one after it was sent back." },
            { code: "text = run(messages, trace)", means: "This is the harness. It fills `trace`, and gives back an empty text when a reply was cut. Each time, it has 10 new steps, so one question can take 20." },
            { code: "if …:", means: "An empty text counts as false. `not` turns that around." },
          ],
          tests: [TEST.nord, TEST.fjord, TEST.session, TEST.failed, TEST.brio],
          hint: "Think of Ben’s first answer. It is a text, and a page is open. What tells you that it may not go out yet?",
        },
      ],
      play: `def show(question):
    before = len(CALLED)
    text = answer(question)
    print(question)
    print("  ", len(CALLED) - before, "calls to the model:", text)

show(${py(shipping.question)})
show(${py(nord.question)})
show(${py(failed.question)})
show(${py(late.question)})`,
      tries: {
        say: "Try another line. A press puts it last and runs it. `titles` takes any words, and the checks take any texts.",
        miss: "Here, a stand-in plays the model. It has stored replies to nine questions only, so `answer` works with these.",
        lines: [
          { name: "the first search for Ben", code: `print(titles(${py(nord.question)}))\nprint(titles("G-72"))` },
          { name: "the number of another gas spring", code: `both = [${chair}, PAGES["spring-g-14"]]\nprint(not_grounded("It carries up to 154 kg.", both, ${py(nord.question)}) or "no number is missing")\nprint(not_read(both))` },
          { name: "a right answer that is stopped", code: `print(answer(${py(ember.question)}))\nprint(PAGES["desk-ember"])` },
        ],
      },
      starter: `def opened_pages(trace):
    # the texts of the pages that read_page opened, in their order
    return []

def not_grounded(answer, opened, question):
    # "" when all is fine, "you opened no page",
    # or "no page that you opened has these numbers: 90, 120"
    return ""

def not_read(opened):
    # the part numbers in TITLED that stand on opened pages,
    # and that no opened page has in its title, in order
    return []

def answer(question):
    # run, then the checks. An answer goes back once, and then comes NOT_FOUND
    return ""
`,
      tests: Object.values(TEST),
      hints: [
        "The trace holds the text of each page. Keep it only for `read_page`, and only when the state is `\"done\"`.",
        "A number needs a place on an opened page or in the question. A part was looked up when an opened page has its number in the title.",
        "`text`, `number not in known`, `named - read` and `not note`.",
      ],
      solution: [KEEP, GROUNDED, PARTS, ANSWER].map((code, i) => code.replace("___", GAPS[i]!)).join("\n"),
      then: [
        "The last question, about the late parcel, gets an answer about refunds. Which of your checks could have seen that?",
        "None of them, as they never look at what the question asks for. The numbers stand on the page that was opened.",
        `Before you use this in your own app, change three things. The third check knows only the form of our part numbers, so tell it what your pages point to. This harness has only a step limit, so add your check for equal calls and your token budget. Take the third equal call for reading, and start to count again after your note. Of ${NOTED.runs} good runs of our small model with such a note, the second equal call would end ${NOTED.stopped}, and the third ${NOTED.third}. And here every question needs a page. When your agent also answers “Thank you”, or reads orders with another tool, “no page was opened” is no longer a fault by itself.`,
      ],
    },
  ],
  links: [
    { title: "Retrieval-augmented generation in Azure AI Search", from: "Microsoft Learn", url: "https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview", type: "Docs", level: "Easy", length: "5 min", why: "Two lists: when one search is enough, and when to use what Microsoft calls agentic retrieval. There, a model plans several searches before the first page is read, and they run at the same time. Microsoft sells it.", part: "“Choose between agentic retrieval and classic RAG”", ask: "Which points of the two lists fit your own app?" },
    { title: "Effective context engineering for AI agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", type: "Article", level: "Medium", length: "5 min", why: "Why an agent can load pages when it needs them, and what that costs.", part: "“Context retrieval and agentic search”", ask: "When is it better to load some pages before the agent starts?" },
    { title: "Agentic RAG", from: "Hugging Face cookbook", url: "https://huggingface.co/learn/cookbook/en/agent_rag", type: "Course", level: "Hard", length: "20 min", why: "The same idea with a real library, as code that you can run.", part: "The whole page", ask: "What does the prompt of the agent say about how to write a query?" },
    { title: "BM25 Wins at Scale", from: "Wang and others", url: "https://arxiv.org/html/2607.26497v3", type: "Paper", level: "Hard", length: "15 min", why: "One search, an agent that browses files, and an agent with a search, with more and more documents.", part: "5.1 “Retrieval Before Agency” and 6.5 “Practical Guidance”", ask: "For which kind of question do the authors take the agent?" },
  ],
  sources: [
    { title: "Building effective agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/building-effective-agents", year: 2024, backs: "Find the simplest solution first. An agent is for paths that you can’t write down." },
    { title: "AgenticRAG", from: "Suresh and others, Microsoft", url: "https://arxiv.org/html/2605.05538v1", year: 2026, backs: "The name agentic RAG, for a model that searches and reads step by step. A preprint." },
    { title: "BM25 Wins at Scale", from: "Wang and others", url: "https://arxiv.org/html/2607.26497v3", year: 2026, backs: "With about 500,000 documents, an agent with a keyword search did best, one search came second, and an agent that opens files last. A preprint." },
    { title: "Before Reasoning Fails", from: "Roh and Han", url: "https://arxiv.org/html/2608.02011v1", year: 2026, backs: "A check in code helped where the agent often did not read, and a stricter prompt was no sure help. More thinking helped one model more. A preprint." },
  ],
};
