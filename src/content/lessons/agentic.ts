import type { Lesson } from "../types";
import { scene } from "./scene";
import { line } from "../../lesson/scenes/call-line";
import { ALWAYS, CHECKS, COST, EARLY, HAND, MORE, NORD, PAGES, RUNS, SHOP, SINGLE, SUM, TABLE } from "../../lesson/scenes/agentic.data";

const n = (x: number) => x.toLocaleString("en-US");
const word = (x: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][x] ?? String(x);
const { nord, fjord, wren, shipping, failed, session, late, ember } = RUNS;
type Run = typeof nord;
const call = (run: Run, step: number) => { const { name, input } = run.replies[step - 1]!.calls[0]!; return line({ tool: name, input }); };
const said = (run: Run, step: number) => run.replies[step - 1]!.text;
const last = (run: Run) => run.replies.at(-1)!.text;
/** What our code sent back, without its first words. */
const note = (run: Run) => run.replies.find((r) => r.note)!.note!;
const text = (page: keyof typeof PAGES) => PAGES[page].split("\n").at(-1)!;
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const OFF = "Settings: thinking off, temperature 0.";
const SENTENCE = "When a page names a part, read the page of that part too.";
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

def said(reply):
    return {"role": "assistant", "content": reply["content"]}

def result_message(calls):
    """Runs the calls. Gives back the message with the results, and the lines for the trace. Each line now also holds the text of the result."""
    parts, lines = [], []
    for call in calls:
        text, state = run_tool(call["name"], call["input"], TOOLS)
        parts.append({"type": "tool_result", "tool_use_id": call["id"], "content": text, "is_error": state != "done"})
        lines.append((call["name"], call["input"], state, text))
    return {"role": "user", "content": parts}, lines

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
    """The harness of the last lesson, with a limit of 10 steps. It goes on from these messages, and gives back the answer. A run without an answer gives NOT_FOUND."""
    for step in range(10):
        reply = model(messages)
        messages.append(said(reply))
        if reply["stop_reason"] == "end_turn" and answer_text(reply):
            return answer_text(reply)
        if reply["stop_reason"] != "tool_use":
            return NOT_FOUND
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

def names_in(text):
    """All part names in a text, such as G-72."""
    return set(re.findall("[A-Z]+-[0-9]+", text))

def note_of(names, finding):
    """What the checks found, as a message for the model. It is empty when they found nothing."""
    if names:
        name = ", ".join(names)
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
const NAMES = `def not_read(opened):
    named, read = set(), set()
    for text in opened:
        title = title_of(text)
        named = named | names_in(text)
        read = read | names_in(___)
    return sorted(named - read)
`;
const ANSWER = `def answer(question):
    messages, trace = [{"role": "user", "content": question}], []
    for sent_back in [0, 1]:
        text = run(messages, trace)
        opened = opened_pages(trace)
        note = note_of(not_read(opened), not_grounded(text, opened, question))
        if not note:
            return text
        messages.append({"role": "user", "content": note})
    return ___
`;
const GAPS = ["text", "number not in known", "title", "NOT_FOUND"] as const;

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
  luck: { why: "156 is right, but the page with it was never opened", call: `not_grounded("It carries up to 156 kg.", [${chair}], ${py(nord.question)})`, want: "'no page that you opened has these numbers: 156'" },
  ask: { why: "30 comes from the customer, and 4.90 from the page", call: `not_grounded("For 30 euros, you pay 4.90 euros.", [PAGES['shipping-costs']], "I order for 30 euros. What do I pay for standard shipping?")`, want: "''" },
  none: { why: "No page is open, and the answer has no number", call: `not_grounded("Yes, that is possible.", [], ${py(nord.question)})`, want: "'you opened no page'" },
  words: { why: "One page is open, and the answer has no number", call: `not_grounded("Please look at the product page.", [${chair}], ${py(nord.question)})`, want: "''" },
  named: { why: "Ben’s run: only the page of the Nord chair is open, and it names G-72", call: `not_read([${chair}])`, want: "['G-72']" },
  looked: { why: "The page about G-72 is open too", call: `not_read([${chair}, ${spring}])`, want: "[]" },
  other: { why: "The page of another gas spring was opened", call: `not_read([${chair}, PAGES['spring-g-14']])`, want: "['G-72']" },
  plain: { why: "A page that names no part", call: "not_read([PAGES['shipping-costs']])", want: "[]" },
  empty: { why: "No page is open", call: "not_read([])", want: "[]" },
  nord: { why: "Ben: the run stopped after the first page, and the check sent it back", call: `answer(${py(nord.question)})`, want: py(last(nord)) },
  fjord: { why: "Ana: the model searched twice by itself", call: `answer(${py(fjord.question)})`, want: py(last(fjord)) },
  session: { why: "Eva read 15 minutes, and no page was open", call: `answer(${py(session.question)})`, want: py(last(session)) },
  failed: { why: "No page was opened, and after the second answer there is still none", call: `answer(${py(failed.question)})`, want: py(NOT_FOUND) },
};

export const lesson: Lesson = {
  id: "agentic", chapter: "agents", title: "Agentic search", line: "Let the model search again with what it found", minutes: 35, question: "agentic",
  see: "When one search is enough, how a model searches step by step, and how your code sees that it stopped too early.",
  builds: "The checks for a search agent in Python: what it opened, numbers without a place, names that nobody looked up, and one more try.",
  steps: [
    /* ---------- 1. the problem ---------- */
    {
      id: "problem", kind: "show", title: "A run that ends without an answer",
      keep: "When only the first page names the second one, a search with the words of the question can’t look for the second.",
      beats: [
        { say: `Your harness now ends every run. But does every run that ends have an answer?\nBen asks: “${nord.question}”`, pic: `Ben’s chat, with the line “logged in: Ben”: “${nord.question}”`, panel: scene("agenticProblem", 0) },
        { say: "Our small model searched the pages of the shop, opened the page of the Nord chair, and answered.\nThat took three steps. No limit was reached, and no call came twice.", pic: `Ben’s run. 1: ${call(nord, 1)} → 5 titles. 2: ${call(nord, 2)} → the page “Nord office chair”. 3: the answer. Under it two ticks from the harness: step 3 of 10, no equal call. ${OFF}`, panel: scene("agenticProblem", 1) },
        { say: "Ben reads: “The Nord chair uses a G-72 gas spring. For the exact weight capacity, I recommend checking the product page ...”\nHe still **does not know the kilos**, although our pages have them.", pic: `Ben’s chat with the answer: “The Nord chair uses a G-72 gas spring. For the exact weight capacity, I recommend checking the product page ...” Next to it a page in a dashed frame, never opened: “Gas spring G-72. ${text("spring-g-72")}”`, panel: scene("agenticProblem", 2) },
        { say: "Why is this question so hard? Try it first with the app that you know: your code searches once, puts the best pages into the prompt, and calls the model once.\nThis is **one fixed search**.", pic: "The diagram from the lessons on search: Ben’s question, the search, the prompt with 3 pages, the model. Each arrow goes one way, and once.", panel: scene("agenticProblem", 3) },
        { say: "It finds the chairs Nord, Opal and Sol. The first page is the right one, and it names the gas spring: G-72.\nBut it does not say how much a G-72 can carry.", pic: `The three pages in the prompt. The first one in full: “Nord office chair. ${text("chair-nord")}” G-72 is marked. The other two only with their titles: “Opal office chair”, “Sol office chair”.`, panel: scene("agenticProblem", 4) },
        { say: `That stands on the page “Gas spring G-72”: 156 kg. But this page does not say “Nord”.\nThe shop sells ${SHOP.springs} gas springs, and for Ben’s question, our keyword search puts the right one at **rank ${NORD.rank}**.`, pic: `The page “Gas spring G-72”: “${text("spring-g-72")}” 156 kg is marked. Next to it the list of the search: 1 Nord office chair, 2 Opal office chair, 3 Sol office chair, ..., ${NORD.rank} Gas spring G-72. A line under rank 3: these go into the prompt.`, panel: scene("agenticProblem", 5) },
        { say: `So the model filled the gap itself: “... rated to carry up to 150 kilograms.”\nWe asked ${ASKED} questions of this kind. With one fixed search and 3 pages, ${TABLE.fixed3.two.right} of ${ASKED} answers was right.`, pic: `The answer of our small model: “${NORD.fixed3}” 150 has a cross, as it stands on none of the 3 pages. Under it ${ASKED} squares, ${TABLE.fixed3.two.right} filled. ${OFF}`, panel: scene("agenticProblem", 6) },
        { say: `Do more pages help? With 10 pages, ${TABLE.fixed10.two.right} of ${ASKED} answers were right, and with 20 pages, ${TABLE.fixed20.two.right}.\nBen now reads 154 kg. This is the number of another gas spring, and the right page stood one rank too low.`, pic: `Three bars out of ${ASKED}: 3 pages ${TABLE.fixed3.two.right}, 10 pages ${TABLE.fixed10.two.right}, 20 pages ${TABLE.fixed20.two.right}. Under them the answer with 20 pages: “... can carry a person of up to 154 kg.” 154 has a cross, and a line leads to the page “Gas spring G-14”. The list of the search: line under rank 20, Gas spring G-72 at rank ${NORD.rank}. ${OFF}`, panel: scene("agenticProblem", 7) },
        { say: "The cause is the name. G-72 stands on the first page, and **not in the question**, so no first search can look for it.\n[[rewrite|Query rewriting]] does not help, as it happens before anybody has read a page.", pic: "Ben’s question at the left. In the middle the page “Nord office chair”, with G-72 marked. At the right the page “Gas spring G-72”. An arrow goes from the question to the first page, and one from G-72 to the second page. The straight way from the question to the second page has a cross.", panel: scene("agenticProblem", 8) },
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
      then: [`Then the one page that the search can find has the whole answer. With only a few rooms, more pages in the prompt could be enough too. Our shop has ${SHOP.springs} gas springs, and we chose that number.`],
    },
    /* ---------- 2. search as a tool ---------- */
    {
      id: "search", kind: "show", title: "Search again with a new word",
      keep: "In agentic search, the model decides what to search for, and when it has enough. The next query can hold a word from the last page.",
      beats: [
        { say: "You can’t always change the pages. Then somebody must read the first page, and search again with what it says.\nThe model can do that, because our agent has the search as a tool.", pic: "The agent loop of the last lesson, with two tools under your code. search_help(query: ...) gives back titles. read_page(page: ...) gives back the text of one page.", panel: scene("agenticSearch", 0) },
        { say: `Ana asks: “${fjord.question}” This time, our agent did well.\nFirst it wrote a query of its own, and got five titles back.`, pic: `Ana’s chat: “${fjord.question}” Step 1: ${call(fjord, 1)} → “Fjord standing desk”, “Brio standing desk”, “Ember standing desk”, “Isle standing desk”, “Cove standing desk”. ${OFF}`, panel: scene("agenticSearch", 1) },
        { say: "It opened the first page. There stands the motor, and no kilos: “It works with motor M-18.”\nOne fixed search ends here.", pic: `Step 2: ${call(fjord, 2)} → “Fjord standing desk. ${text("desk-fjord")}” M-18 is marked.`, panel: scene("agenticSearch", 2) },
        { say: "But the agent goes on. It writes a new query: “Fjord desk lift motor M-18 weight capacity”.\n**M-18 comes from the page** that it has just read. Ana did not write it.", pic: `Step 3: ${call(fjord, 3)}. M-18 is marked in the page of step 2 and in the new query, and an arrow joins the two. ${TWICE}`, panel: scene("agenticSearch", 3) },
        { say: `Now “Motor M-18” is among the titles. The model opens this page, and answers: “${last(fjord)}”\nThat is right.`, pic: `Step 4: ${call(fjord, 4)} → “Motor M-18. ${text("motor-m-18")}” Step 5: the answer: “${last(fjord)}” 282 is marked on the page and in the answer.`, panel: scene("agenticSearch", 4) },
        { say: "This is **[[agentic-search|agentic search]]**. Agentic means: like an agent. The model decides what to search for, and when it has enough.\nIn a RAG app, it is also called agentic RAG.", pic: "Two ways, one above the other. One fixed search: question, search, prompt, model, answer, in one line. Agentic search: the model stands in a circle with search_help and read_page. Its way out has the words “I have enough”.", panel: scene("agenticSearch", 5) },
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
      keep: "Does the question hold a word of each page that is needed? Then one fixed search is enough. If not, let the model search again.",
      beats: [
        { say: `Should every question go this way now? Eva asks: “${shipping.question}”\nThe agent needs three steps for that: it searches, reads one page, and answers.`, pic: `Eva’s chat: “${shipping.question}” 1: ${call(shipping, 1)} → 5 titles. 2: ${call(shipping, 2)} → “Shipping is free above 50 euros. ...” 3: “${last(shipping)}” ${OFF}`, panel: scene("agenticSort", 0) },
        { say: `One fixed search needs one call. Eva wrote “shipping” and “free”, and the page has both words.\nWe asked ${TABLE.fixed3.one.runs} questions with the answer on one page, and one fixed search got **all ${TABLE.fixed3.one.right} right**.`, pic: `Eva’s question and the page “Shipping costs”: “Shipping is free above 50 euros. ...” The words “shipping” and “free” are marked in both. Under them ${TABLE.fixed3.one.runs} squares, all filled: one fixed search with 3 pages. ${OFF}`, panel: scene("agenticSort", 1) },
        { say: "An agent can’t do better than that, and it costs more. So one fixed search stays your first choice.\nWhich questions need the agent, then?", pic: "Two ways start at a question. One fixed search: 1 call. Agentic search: 3 calls or more. A question mark stands where they part.", panel: scene("agenticSort", 2) },
        { say: "Ask: does the question hold **a word of each page** that is needed? Take “Which gas spring is in the Opal chair?”.\nOne page is needed, and the question says “Opal chair”. So one search is enough.", pic: "The question where the ways part: “a word of each page that is needed?” The question about the Opal chair goes to one fixed search. “Opal” is marked in it and on the page “Opal office chair”.", panel: scene("agenticSort", 3) },
        { say: "And Ben’s question about the Nord chair? It needs two pages. The word for the second one is G-72, and Ben did not write it.\nSo here, the model must search again.", pic: "Ben’s question goes to agentic search. Under it two pages: “Nord office chair”, with a tick, as Ben wrote “Nord”. “Gas spring G-72”, with a dashed frame, as “G-72” is not in the question.", panel: scene("agenticSort", 4) },
        { say: "Even then, look for a fixed way first. Here, the path is always chair, gas spring, kilos. So your code can take the name from the first page, and open the second.\nAgentic search is for **paths that you can’t list**.", pic: "A third way in your code: open the page of the chair, take the name G-72, open the page of G-72. It has the label “the path is always the same”. Agentic search keeps the label “each question can need another path”.", panel: scene("agenticSort", 5) },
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
      hint: "For each question, write down the pages that it needs. Which name is not in the question?",
      then: ["Only the page of the band says which stage it is. The number of facts does not matter. It matters if the question can name the page."],
    },
    /* ---------- 4. it stops too early ---------- */
    {
      id: "stops", kind: "show", title: "Does the agent go on?",
      keep: "Agentic search helps only when the model goes on after the first page.",
      beats: [
        { say: "Back to Ben. His question needs two searches, and the agent has the tools for them. But it stopped after the first page.\nWas that one unlucky run?", pic: "Two runs next to each other. Ana’s has five steps, and the last one is the answer with 282 kg. Ben’s has three steps, and then two empty places with dashed frames: search G-72, open its page.", panel: scene("agenticEarly", 0) },
        { say: `So we gave our agent the same ${ASKED} questions as before: 10 about chairs, 10 about desks, 10 about lamps.\nAll have one form: a page names a part, and only the page of the part has the number.`, pic: `Three rows of 10 small squares, all empty: chair → gas spring → kilos, desk → motor → kilos, lamp → bulb → lumens. Under them: one fixed search with 3 pages, ${TABLE.fixed3.two.right} of ${ASKED}. The agent: a question mark. ${OFF}`, panel: scene("agenticEarly", 1) },
      ],
    },
    {
      id: "guess", kind: "choice", guess: true,
      ask: `One fixed search got ${TABLE.fixed3.two.right} of these ${ASKED} questions right. How many did our agent get right?`,
      options: ["4", String(TABLE.agent.two.right), "27"], ok: 1, miss: {},
      hint: "It can search again. Does it always do so?",
      then: [`${TABLE.agent.two.right} of ${ASKED}. That is more than with one search, and ${HARD.wrong} customers still got no right answer.`],
    },
    {
      id: "early", kind: "show", title: "It stopped too early",
      keep: "An agent can stop before it has read enough. It leaves out the second page, or it opens no page at all. A step limit does not see this.",
      beats: [
        { say: `In all ${HARD.wrong} wrong runs, the model opened the first page, and **never the second**.\n${HARD.noNumber} of them gave no number, like Ben’s. One made up a number, and ${word(HARD.limit)} had no answer after 10 steps.`, pic: `The ${ASKED} squares: ${TABLE.agent.two.right} filled, right. ${HARD.noNumber} with a dashed frame, an answer without a number. ${HARD.invented} with a cross, an invented number. ${HARD.limit} with a clock, no answer after 10 steps. ${OFF}`, panel: scene("agenticEarly", 2) },
        { say: "Your harness catches only those last two. A step limit ends a run that goes on for too long.\nBen’s run **ended too soon**, and no limit sees that.", pic: "Two runs over the steps 1 to 10. A long one reaches the line of the step limit at 10, and is stopped there. Ben’s ends at step 3, far before the line, and nothing stops it.", panel: scene("agenticEarly", 3) },
        { say: `Then we asked our agent the ${TABLE.agent.one.runs} questions with the answer on one page. It got ${TABLE.agent.one.right} right, and one fixed search had got all ${TABLE.fixed3.one.right}.\nIn ${EASY.noPage} runs, it **opened no page at all**, and ${EASY.noPageWrong} of these answers were wrong.`, pic: `Two rows of ${TABLE.agent.one.runs} squares. One fixed search: all filled. The agent: ${TABLE.agent.one.right} filled. ${EASY.noPage} squares have the mark “no page opened”, ${EASY.noPageWrong} of them empty and ${EASY.noPage - EASY.noPageWrong} filled. ${OFF}`, panel: scene("agenticEarly", 4) },
        { say: `Eva asked when she has to sign in again. The model did not search, and wrote: “${said(session, 1)}”\nThe page says 30. A fixed search always looks, and an agent can leave it out.`, pic: `Eva’s chat: “${session.question}” One step: “${said(session, 1)}” 15 has a cross. Next to it a page in a dashed frame, never opened: “Session problems. For safety we end a session after 30 minutes without activity. ...”`, panel: scene("agenticEarly", 5) },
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
      keep: "Before an answer goes out, your code asks: was a page opened, does each number stand on one, and was each name looked up?",
      beats: [
        { say: "Can your code notice an early stop? It runs every tool, so its trace holds each page that the model opened.\nBefore an answer goes out, **compare it with these pages**.", pic: "Your code between the model and the customer. At the left the answer of the model. At the right the trace, with the text of each opened page. A sign for “compare” stands between them, before the arrow to the customer.", panel: scene("agenticCheck", 0) },
        { say: "Start with the numbers. Eva asked about the Wren chair, and the model wrote: “... the maximum weight capacity is 120 kg.”\nIt had opened one page, and 120 does not stand there. So this answer is not [[grounded|grounded]].", pic: `Eva’s question: “${wren.question}” The answer: “${said(wren, 3)}” The one opened page: “Wren office chair. ${text("chair-wren")}” A line from 120 to the page ends with a cross. ${OFF}`, panel: scene("agenticCheck", 1) },
        { say: `But this check alone is too weak. It finds only ${SINGLE.numbers.flags} of the ${HARD.wrong} wrong runs, because most of the others have no number.\nBen’s answer passes: “... I recommend checking the product page ...”`, pic: `The ${HARD.wrong} wrong runs as squares. ${SINGLE.numbers.flags} is marked: found by the check for numbers. Under them Ben’s answer, with a tick from this check: “... For the exact weight capacity, I recommend checking the product page ...”`, panel: scene("agenticCheck", 2) },
        { say: "So look at the opened pages too. The page of the Nord chair names G-72. Did the model open a page with G-72 in its title?\nIt did not. **Nobody looked up this name.**", pic: "Ben’s one opened page. Its title is “Nord office chair”, and its text has G-72, which is marked. Next to it a dashed frame for a page with G-72 in its title.", panel: scene("agenticCheck", 3) },
        { say: `This check finds all ${SINGLE.lead.flags} wrong runs, and none of the ${TABLE.agent.two.right} right ones.\nOne case is left: the model opened no page at all. Then its answer stands on nothing, and your code needs no other check.`, pic: `The ${ASKED} squares. ${SINGLE.lead.flags} wrong runs are marked: found by the check for names. ${TABLE.agent.two.right} right ones have no mark. Under them the three questions of your code: 1 was a page opened? 2 does each number stand on one? 3 was each name looked up?`, panel: scene("agenticCheck", 4) },
      ],
    },
    {
      id: "askcheck", kind: "choice",
      ask: "An insurance agent opened one page: “Water damage is covered. The limit stands in table T-9.” It answers: “Water damage is covered, up to a limit.” Which of the three checks sends this answer back?",
      options: ["The one for names, as nobody opened T-9", "The one for numbers, as the limit is missing", "None of them, as the page says the same"], ok: 0,
      miss: {
        1: "This check looks at the numbers that stand in the answer. Here, there is none that could be wrong.",
        2: "Each word is on the page, that is true. But the page also names a table that the model never opened.",
      },
      hint: "Go through the three checks one by one. What does each one look at?",
      then: ["The customer wants to know the limit, and T-9 is the way to it. The check sees the open name, although the answer says nothing false."],
    },
    {
      id: "back", kind: "show", title: "Send it back once",
      keep: "When a check finds something, the answer goes back to the model once. If the next one fails too, the customer reads “I could not find this”.",
      beats: [
        { say: `A check found something. So your code does not show the answer, and **sends it back** to the model:\n“... a page that you read names G-72, and you opened no page about G-72. ${FURTHER}”`, pic: `The answer of the model stops at your code, and does not reach Ben. An arrow goes back to the model, with a message from your code: “${note(nord)}”`, panel: scene("agenticBack", 0) },
        { say: `For Ben, that was enough. The model searched for G-72, opened its page, and wrote: “The Nord chair uses a G-72 gas spring, which can carry a person of up to **156 kg**.”\nThe checks find nothing, so Ben gets it.`, pic: `Ben’s run goes on. 4: ${call(nord, 4)}. 5: ${call(nord, 5)} → “${text("spring-g-72")}” 6: the answer: “${last(nord)}” Three ticks from the checks, and an arrow to Ben. ${OFF}`, panel: scene("agenticBack", 1) },
        { say: "The second answer can fail too. Eva asked when we try a failed payment again. The model opened no page, was sent back, and wrote: “... I will search the help pages for more information.”\nIt did not, and the run was over.", pic: `Eva’s chat: “${failed.question}” 1: “${said(failed, 1)}” It goes back: “A check of your answer: you opened no page. ...” 2: “... I will search the help pages for more information.” Again, no page was opened. ${OFF}`, panel: scene("agenticBack", 2) },
        { say: "Should it go back again and again? No. Each time costs calls, and Eva waits.\nSo it goes back **only once**. Then your code writes: “I could not find this on our pages. A colleague will write to you.”", pic: `The way of an answer. First answer, checks, back to the model. Second answer, checks. Now the way back is closed, and the text of your code goes to Eva: “${NOT_FOUND}”`, panel: scene("agenticBack", 3) },
        { say: `We ran this on all 60 questions. ${CHECKS.right} right answers went out, and without the checks ${CHECKS.before}. False ones fell from ${CHECKS.falseBefore} to ${CHECKS.wrong.length}.\n${CHECKS.notFound} customers read that we could not find it. For ${word(CHECKS.lostRight.length)} of them, the first answer had been right.`, pic: `Two bars of 60. Without the checks: ${CHECKS.before} right, ${CHECKS.falseBefore} false, ${60 - TOLD} without an answer to the question. With them: ${CHECKS.right} right, ${CHECKS.wrong.length} false, ${CHECKS.notFound} “I could not find this”. ${OFF}`, panel: scene("agenticBack", 4) },
        { say: `There is a simpler way: send every answer back, with only “${FURTHER}”\nThat gave ${ALWAYS.right} right answers. It took ${ALWAYS.calls} more calls, and the checks took ${CHECKS.calls}.`, pic: `A table with two rows. The checks: ${CHECKS.right} of 60 right, ${CHECKS.calls} more calls, ${CHECKS.seconds} more seconds for each question. One sentence after every answer: ${ALWAYS.right} of 60 right, ${ALWAYS.calls} more calls, ${ALWAYS.seconds} more seconds. ${OFF}`, panel: scene("agenticBack", 5) },
        { say: `Which one is better? On ${ALWAYS.onlyHere} questions, only the sentence was right, and on ${word(ALWAYS.onlyChecks)}, only the checks. That is too few to say. It let no false answer out either.\nBut **nobody looks at its second answer**. With the checks, your code does.`, pic: `The same table with one more column, “who looks at the second answer?”. The checks: your code. One sentence after every answer: nobody. Under it: only the sentence right ${ALWAYS.onlyHere}, only the checks right ${ALWAYS.onlyChecks}.`, panel: scene("agenticBack", 6) },
      ],
    },
    {
      id: "askback", kind: "choice",
      ask: "A hotel’s agent answers “Breakfast ends at 10”, and opened no page. Your code sends it back. Again it opens no page, and writes: “I have checked it: breakfast ends at 10.” What does the guest read?",
      options: ["“I could not find this. Please ask at the front desk.”", "“Breakfast ends at 10”, as the model has now said it twice", "“Breakfast probably ends at 10”, to be careful"], ok: 0,
      miss: {
        1: "It repeats itself, and that is no source. The trace shows that nothing was checked.",
        2: "Nobody knows how likely it is. The guest still plans the morning with a number from nowhere.",
      },
      hint: "What does the second answer stand on?",
      then: ["The model writes “I have checked it” like any other text. Your code knows from the trace that no page was opened."],
    },
    /* ---------- the whole picture ---------- */
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "The model decides what to search for. Your code decides if the answer stands on what was opened.",
      beats: [
        { say: "Back to Eva and the Wren chair: “How much weight can its gas spring carry, in kilos?”\nOnly the page of the chair names the gas spring. So this question goes to the agent, and not to one fixed search.", pic: `At the left Eva’s chat: “${wren.question}” At the right two ways: one fixed search, and agentic search, which is marked. Under them the way between your code and the model starts, from top to bottom.`, panel: scene("agenticWhole", 0) },
        { say: "Steps 1 and 2: the model searches, and opens “Wren office chair”. There it reads: “It works with gas spring G-57.”\nYour code writes the call and the text of the page into the trace.", pic: `1: ${call(wren, 1)} → 5 titles. 2: ${call(wren, 2)} → “... It works with gas spring G-57.” The trace in your code has two rows. The second one holds the text of the page.`, panel: scene("agenticWhole", 1) },
        { say: "Step 3: the model answers, and says 120 kg.\nThe harness sees nothing wrong. It was only the third step, and no call came twice.", pic: `3: the answer comes back: “${said(wren, 3)}” Two ticks from the harness: step 3 of 10, no equal call. The answer stands at your code.`, panel: scene("agenticWhole", 2) },
        { say: "Now the checks. A page was opened. But 120 does not stand on it, and nobody looked up G-57.\nSo the answer goes back to the model.", pic: `The three checks in your code. A page was opened: a tick. Each number stands on one: a cross at 120. Each name was looked up: a cross at G-57. An arrow goes back to the model: “${note(wren)}”`, panel: scene("agenticWhole", 3) },
        { say: "Steps 4 and 5: the model searches for “G-57 gas spring”, and opens the page.\nIt says: “It can carry a person of up to 102 kg.”", pic: `4: ${call(wren, 4)} → 5 titles. 5: ${call(wren, 5)} → “${text("spring-g-57")}” The trace has four rows now.`, panel: scene("agenticWhole", 4) },
        { say: "Step 6: a new answer, with 102 kg. This number stands on a page, and G-57 was looked up. So Eva gets it.\nWith the first answer, she could have bought a chair that is too weak.", pic: `6: “${last(wren)}” Three ticks from the checks. The answer goes to Eva’s chat. The first answer, with 120 kg, stands crossed out in your code. ${OFF}`, panel: scene("agenticWhole", 5) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know when one search is enough, how a model searches step by step, and how your code sees that it stopped too early.\nNext, you count what each way costs, find an answer that passes every check, and build the checks." },
    /* ---------- why ---------- */
    {
      id: "why", kind: "show", title: "What do others do?",
      keep: "Let a good search find the pages, and let the agent read them. Simple questions stay with one search.",
      beats: [
        { say: "Microsoft’s search service has both ways. It calls one fixed search classic RAG, and names it for apps where “simplicity and speed” matter most.\nFor new apps, it advises the agentic way, which it also sells.", pic: "Two boxes for one service. Classic RAG: “Simplicity and speed are priorities”. Agentic retrieval: “For new RAG implementations, start with agentic retrieval.”", panel: scene("agenticWhy", 0) },
        { say: "Its agentic search also tries again only once: “There’s only one retry. Each iteration adds latency and cost”.\nIn another Microsoft team, simple questions go to one search, and only the others to the agent.", pic: "The way of a question in the second team: something sorts first. Simple questions go to one search, and the others to the agent. In the first service, one arrow leads back to the search, with the label “only one retry”.", panel: scene("agenticWhy", 1) },
        { say: "Does an agent still need your search? It could also open one file after the other. In a study from 2026, that went well with about 1,000 documents.\nWith 500,000, this agent did **worse than one search**.", pic: "A chart of points, from 0 to 100, for 150 questions. With about 1,000 documents: the agent that browses files 87.1, one keyword search 81.3. With about 500,000: 36.9 and 54.8.", panel: scene("agenticWhy", 2) },
        { say: "With the search as its tool, the agent did best: 69.4 points, and one search had 54.8.\nIt read about 17 times as many tokens for that. So the search finds, and **the agent reads after it**.", pic: "The bars for about 500,000 documents, with a third one: the agent with keyword search 69.4. Next to it the tokens for one question: one search 5,800, the agent with the search 101,000.", panel: scene("agenticWhy", 3) },
      ],
    },
    /* ---------- inside, by hand ---------- */
    {
      id: "hand", kind: "show", title: "What each way reads",
      keep: "Sort the questions first. The easy ones go to one fixed search, and only the others to the agent.",
      beats: [
        { say: `What did Eva’s question about free shipping cost? One fixed search read ${sum(HAND.one[0]!)} input tokens. The agent had three steps, and each one reads everything before it again:\n${HAND.one[1]!.map(n).join(" + ")} = ${n(sum(HAND.one[1]!))}`, pic: `Bars on one scale. One fixed search: ${sum(HAND.one[0]!)}. The agent: ${HAND.one[1]!.map(n).join(", ")}, together ${n(sum(HAND.one[1]!))}. Both answers say 50 euros. ${OFF}`, panel: scene("agenticHand", 0) },
        { say: `That is about ${Math.round(sum(HAND.one[1]!) / sum(HAND.one[0]!))} times as much, for the same answer. For Ana’s desk, the agent read ${n(sum(HAND.two[1]!))} tokens, and one fixed search ${sum(HAND.two[0]!)}.\nBut there, only the agent was right.`, pic: `Two more bars on the same scale, for Ana’s desk. One fixed search: ${sum(HAND.two[0]!)}, with the answer “... up to 100 kg.” and a cross. The agent: ${n(sum(HAND.two[1]!))}, with 282 kg and a tick. ${OFF}`, panel: scene("agenticHand", 1) },
        { say: `Take round numbers: ${COST.fixed} tokens for a fixed search. For the agent, ${n(COST.easy)} for an easy question, and ${n(COST.hard)} for one that needs two searches.\nSay 80 of 100 questions are easy. The agent answers all:\n80 × ${n(COST.easy)} + 20 × ${n(COST.hard)} = ${n(SUM.all80)}`, pic: `Say 100 questions: 80 easy, 20 that need two searches. All go to the agent: 80 × ${n(COST.easy)} + 20 × ${n(COST.hard)} = ${n(SUM.all80)} tokens, as one bar.`, panel: scene("agenticHand", 2) },
        { say: `Now sort first. The easy questions go to one fixed search:\n80 × ${COST.fixed} + 20 × ${n(COST.hard)} = ${n(SUM.sorted80)}\nThat is less than half.`, pic: `The same 100 questions, sorted. 80 × ${COST.fixed} + 20 × ${n(COST.hard)} = ${n(SUM.sorted80)} tokens, as a second bar on the same scale.`, panel: scene("agenticHand", 3) },
        { say: "Who sorts them? A short call with two labels, as in the lesson on prompts. It costs a few tokens too.\nIt can also be wrong: a hard question then goes to one fixed search, and gets a wrong answer. So test it.", pic: "A label stands before the two ways: “one page” or “more pages”. Ben’s question with the wrong label “one page” goes to one fixed search, and comes out with 150 kg and a cross.", panel: scene("agenticHand", 4) },
      ],
    },
    {
      id: "handask", kind: "number",
      ask: `Another app has more easy questions: 90 of 100. You sort first, with the same round numbers: ${COST.fixed} tokens for a fixed search, and ${n(COST.hard)} for a question that needs the agent. How many input tokens do all 100 read together?`,
      value: SUM.sorted90, tolerance: 0, unit: "tokens",
      hint: `90 questions read ${COST.fixed} tokens each. How many are left for the agent?`,
      then: [`90 × ${COST.fixed} + 10 × ${n(COST.hard)} = ${n(SUM.sorted90)}. Without sorting, it is 90 × ${n(COST.easy)} + 10 × ${n(COST.hard)} = ${n(SUM.all90)}, about 3 times as much.`],
    },
    /* ---------- cheaper repairs ---------- */
    {
      id: "prompt", kind: "show", title: "Can’t you just ask it to go on?",
      keep: "A sentence in the prompt and thinking can both make an early stop rarer. Neither one promises it, so test them, and keep the checks.",
      beats: [
        { say: `Why not just tell the model? We added one sentence to the system prompt: “${SENTENCE}”\nWith two pages, it now got **${TABLE.sentence.two.right} of ${ASKED} right**, and not ${TABLE.agent.two.right}.`, pic: `The system prompt, short, with the new sentence marked: “... Answer in a few short sentences. ${SENTENCE} ...” Under it two bars out of ${ASKED}: ${TABLE.agent.two.right} without it, ${TABLE.sentence.two.right} with it. ${OFF}`, panel: scene("agenticPrompt", 0) },
        { say: `With one page, it got ${TABLE.sentence.one.right} right, and not ${TABLE.agent.one.right}. This sentence repaired **at least as much as our checks**, and it costs almost nothing.\nTry such a sentence first.`, pic: `A table, right answers with one page and with two pages, of ${ASKED} each. The agent: ${TABLE.agent.one.right} and ${TABLE.agent.two.right}. With the sentence: ${TABLE.sentence.one.right} and ${TABLE.sentence.two.right}. With the checks: ${CHECKS.one} and ${CHECKS.two}. ${OFF}`, panel: scene("agenticPrompt", 1) },
        { say: `Thinking helped too: ${TABLE.thinking.one.right} and ${TABLE.thinking.two.right} right. But with two pages, an answer now took about ${Math.round(TABLE.thinking.two.seconds)} seconds, and not ${Math.round(TABLE.agent.two.seconds)}.\nAnd with one page, one fixed search has all ${TABLE.fixed3.one.right} right already.`, pic: "The same table with all ways, and the seconds for one question with two pages.", panel: { p: "table", title: "Right answers, of 30 each. Thinking off, except in the row that names it. Temperature 0", head: ["Way", "One page", "Two pages", "Seconds, two pages"], rows: ([["One fixed search, 3 pages", "fixed3"], ["One fixed search, 10 pages", "fixed10"], ["One fixed search, 20 pages", "fixed20"], ["Agent", "agent"], ["Agent, one more sentence", "sentence"], ["Agent, with thinking", "thinking"]] as const).map(([name, way]) => [name, String(TABLE[way].one.right), String(TABLE[way].two.right), String(TABLE[way].two.seconds)]).concat([["Agent, with our checks", String(CHECKS.one), String(CHECKS.two), String(CHECKS.secondsTwo)]]) } },
        { say: "Is the problem solved? We wrote this sentence for our own shop, and we knew the questions.\nIn a study from 2026, a similar sentence helped on one of three sets of questions. It changed nothing on the second, and **did harm on the third**.", pic: "A chart with three sets of questions, and the change in right answers after a sentence in the prompt, in points: +3.2, 0.0, −2.8. The model there was gpt-5-mini.", panel: scene("agenticPrompt", 2) },
        { say: "In the same study, another model opened fewer pages with thinking on.\nA check in code, “did you open a page?”, helped on all three sets. But it gave nothing when the model read enough by itself.", pic: "The same three sets, with a second bar for each: a check in code, +3.2, +5.3 and +9.4. Under them the other model, Gemini 2.5 Flash: with thinking on, more answers without an opened page, in all three sets.", panel: scene("agenticPrompt", 3) },
        { say: "And our own checks? We made them after we had seen these failures, and tried them on the same 60 questions. So they may find less in new ones.\nFor your app, **keep some questions apart** that you have not looked at.", pic: "Two piles of questions. The first: seen, used to find the checks. The second: not looked at, used once at the end. An arrow goes from the first pile to the checks, and from the checks to the second pile.", panel: scene("agenticPrompt", 4) },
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
      options: ["They find nothing", "The numbers have no place", "A name was not looked up"], ok: 0, miss: {},
      hint: "Go through the three checks with the page “Refund policy”.",
      then: ["They find nothing, so it goes out. This is the one false answer of the 60 that still reached a customer."],
    },
    {
      id: "blind", kind: "show", title: "What the checks can’t see",
      keep: "The checks compare an answer with the opened pages, and not with the question. They can also stop a right answer. Count both.",
      beats: [
        { say: "A page was opened. 30 and 14 both stand on it, and it names no part.\nThe checks compare the answer with the page, and **not with the question**.", pic: "The answer in the middle. A line to the page “Refund policy”, with a tick: 30 and 14 stand there. A line to Eva’s question about the late parcel, with a question mark: nobody compares these two.", panel: scene("agenticBlind", 0) },
        { say: `It was the same with 20 pages in one prompt. Ben’s 154 kg stood on a page, but for another gas spring.\nOf the ${MORE.fixed20.wrong} wrong answers there, only ${word(MORE.fixed20.noPlace)} had a number that stood nowhere. So a number with a place **can be wrong**.`, pic: `The page “Gas spring G-14” with 154 kg, and Ben’s answer with 154 kg: a tick for “stands on a page”, and a cross for “the right gas spring”. Under them ${MORE.fixed20.wrong} squares, ${MORE.fixed20.noPlace} marked. ${OFF}`, panel: scene("agenticBlind", 1) },
        { say: "For this, somebody must read the question, the page and the answer together.\nA person can do that for a sample, and an [[llm-judge|LLM judge]] for more of them. You know both from the chapter on evaluation.", pic: "The question, the page and the answer stand next to each other, and one frame goes around all three. Two readers under it: a person, for a sample. An LLM judge, for more answers.", panel: scene("agenticBlind", 2) },
        { say: `The checks also make the opposite mistake. Eva asked: “${ember.question}” The model wrote M-79, and that is right.\nBut nobody had opened the page about M-79, so the answer went back.`, pic: `Eva’s chat: “${ember.question}” The opened page: “Ember standing desk. ... ${text("desk-ember").split(". ").at(-1)}” The answer: “${said(ember, 3)}” The check for names has a cross at M-79. ${OFF}`, panel: scene("agenticBlind", 3) },
        { say: "The model wrote: “... I did not need to search further.” It was right again, and Eva read “I could not find this”.\nSo **count both errors**: false answers that go out, and right ones that you stop.", pic: `The second answer: “${last(ember)}” It is held back, and Eva reads: “${NOT_FOUND}” Under it a small table for the 60 questions: false answers that went out ${CHECKS.wrong.length}, right at first and not sent ${CHECKS.lostRight.length}.`, panel: scene("agenticBlind", 4) },
      ],
    },
    {
      id: "askblind", kind: "choice",
      ask: "A museum’s agent gets the question “What does a child pay?”. It opens the page “Tickets”: “Adults 18 euros. Children 7 euros.” Then it answers: “A ticket costs 18 euros.” What finds this mistake?",
      options: ["An LLM judge that also reads the question", "The check for numbers, as 18 is for adults", "The check that a page was opened"], ok: 0,
      miss: {
        1: "18 stands on the opened page, so it has a place. This check does not know who the 18 euros are for.",
        2: "A page was opened, and even the right one. The model only took the wrong line.",
      },
      hint: "What does each check compare the answer with?",
      then: ["The number is on the page, and it answers another question. Only a reader who sees question, page and answer together can find that."],
    },
    /* ---------- the build ---------- */
    {
      id: "build", kind: "build", title: "Build the checks", keep: "You keep what the model opened, look for a place for each number and for names that nobody looked up, and send an answer back once.",
      task: [
        "`opened_pages(trace)` gives back the texts of the pages that `read_page` opened, in their order. `trace` holds the name, the values, the state and the text of each call.",
        "`not_grounded(answer, opened, question)` gives back `\"you opened no page\"`, or `\"no page that you opened has these numbers: 90, 120\"`, or an empty text. A number of the question is allowed. `numbers` is there.",
        "`not_read(opened)` gives back the part names on the opened pages that no opened page has in its title, in order. `names_in` and `title_of` are there.",
        "`answer(question)` calls `run(messages, trace)`, and then the checks. `note_of` makes the message for the model. An answer goes back once. If the checks find something again, it gives back `NOT_FOUND`.",
      ],
      given: GIVEN,
      data: ["agentic_pages"],
      parts: [
        {
          title: "What did the model open?",
          say: "`trace` holds each call of the run: the tool, its values, its state, and now also the text of its result. This code collects the pages that the model opened. A search gives only titles, so it opens nothing. Later, you look for the numbers of the answer in `opened`. What do you keep of each page?",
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
          say: "When no page was opened, the answer stands on nothing. This case is there already. Then come the numbers. `known` starts with the numbers of the question, as the model may repeat them, and then takes in the numbers of each opened page. The last loop goes through the numbers of the answer. When does a number have no place?",
          code: GROUNDED,
          fill: [GAPS[1]],
          python: [
            { code: "if not opened:", means: "An empty list counts as false, so this is true when no page was opened." },
            { code: "known | numbers(text)", means: "This joins two sets of numbers into one." },
          ],
          tests: [TEST.wren, TEST.right, TEST.order, TEST.luck, TEST.ask, TEST.none, TEST.words],
          hint: "`x not in y` is true when `y` does not hold `x`. The number of the answer is `number`. Which name holds all numbers that are allowed?",
        },
        {
          title: "A name that nobody looked up",
          say: "The page of the Nord chair has G-72 in its text, but it is a page about a chair. `named` collects each part name that stands anywhere on an opened page. `read` collects the parts that an opened page is about. What is left over was never looked up. Where does a page show what it is about?",
          code: NAMES,
          fill: [GAPS[2]],
          python: [{ code: "named - read", means: "This takes everything out of the first set that is also in the second." }],
          tests: [TEST.named, TEST.looked, TEST.other, TEST.plain, TEST.empty],
          hint: "“Gas spring G-72” is a page about G-72. Which line of this page tells you so?",
        },
        {
          title: "Send it back once",
          say: "Now one question goes through everything. `run` is the harness, and it fills `trace`. `note` holds what the checks found. When it is empty, the answer goes out. If not, the note goes to the model, and the run goes on. After the second answer, the loop is over. `text` still holds this answer, and `NOT_FOUND` is a fixed text of the shop. What does the customer get now?",
          code: ANSWER,
          fill: [GAPS[3]],
          python: [{ code: "for sent_back in [0, 1]:", means: "This runs the lines below it at most two times: for the first answer, and for the one after it was sent back." }],
          tests: [TEST.nord, TEST.fjord, TEST.session, TEST.failed],
          hint: "The checks found something in the second answer too. Would you show it to a customer?",
        },
      ],
      play: `def show(question):
    before = len(CALLED)
    text = answer(question)
    print(question)
    print("  ", len(CALLED) - before, "calls of the model:", text)

show(${py(shipping.question)})
show(${py(fjord.question)})
show(${py(nord.question)})
show(${py(wren.question)})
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
    # "" when all is fine. "you opened no page", or "no page that you opened has these numbers: 90, 120"
    return ""

def not_read(opened):
    # the part names on opened pages that no opened page has in its title, in order
    return []

def answer(question):
    # run, then the checks. An answer goes back once, and then comes NOT_FOUND
    return ""
`,
      tests: Object.values(TEST),
      hints: [
        "The trace holds the text of each page. Keep it only for `read_page`, and only when the state is `\"done\"`.",
        "A number needs a place on an opened page or in the question. A name was looked up when an opened page has it in its title.",
        "`text`, `number not in known`, `title` and `NOT_FOUND`.",
      ],
      solution: [KEEP, GROUNDED, NAMES, ANSWER].map((code, i) => code.replace("___", GAPS[i]!)).join("\n"),
      then: [
        "The last question, about the late parcel, gets an answer about refunds. Which of your checks could have seen that?",
        "None of them, as they never look at what the question asks for. The numbers stand on the page that was opened.",
        "Before you use this in your own app, change two things. This harness has only a step limit, so add your check for equal calls and your token budget. And here every question needs a page. When your agent also answers “Thank you”, or reads orders with another tool, “no page was opened” is no longer a fault by itself.",
      ],
    },
  ],
  links: [
    { title: "Retrieval-augmented generation in Azure AI Search", from: "Microsoft Learn", url: "https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview", type: "Docs", level: "Easy", length: "5 min", why: "Two lists that say when to use which way. Microsoft sells one of the two.", part: "“Choose between agentic retrieval and classic RAG”", ask: "Which points of the two lists fit your own app?" },
    { title: "Effective context engineering for AI agents", from: "Anthropic", url: "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", type: "Article", level: "Medium", length: "5 min", why: "Why an agent can load pages when it needs them, and what that costs.", part: "“Context retrieval and agentic search”", ask: "When is it better to load some pages before the agent starts?" },
    { title: "Agentic RAG", from: "Hugging Face cookbook", url: "https://huggingface.co/learn/cookbook/en/agent_rag", type: "Course", level: "Hard", length: "20 min", why: "The same idea with a real library, as code that you can run.", part: "The whole page", ask: "What does the prompt of the agent say about how to write a query?" },
    { title: "BM25 Wins at Scale", from: "Wang and others", url: "https://arxiv.org/html/2607.26497v3", type: "Paper", level: "Hard", length: "15 min", why: "One search, an agent that browses files, and an agent with a search, with more and more documents.", part: "5.1 “Retrieval Before Agency” and 6.5 “Practical Guidance”", ask: "For which kind of question do the authors take the agent?" },
  ],
  sources: [
    { title: "Retrieval-augmented generation in Azure AI Search", from: "Microsoft Learn", url: "https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview", year: 2026, backs: "Classic RAG when “simplicity and speed are priorities”, and agentic retrieval for new apps." },
    { title: "Set the retrieval reasoning effort", from: "Microsoft Learn", url: "https://learn.microsoft.com/en-us/azure/search/agentic-retrieval-how-to-set-retrieval-reasoning-effort", year: 2026, backs: "Only one retry, as each one adds latency and cost." },
    { title: "AgenticRAG", from: "Suresh and others, Microsoft", url: "https://arxiv.org/html/2605.05538v1", year: 2026, backs: "Simple questions go to one search, for faster answers. A preprint." },
    { title: "BM25 Wins at Scale", from: "Wang and others", url: "https://arxiv.org/html/2607.26497v3", year: 2026, backs: "With about 500,000 documents, an agent with a keyword search did best, one search came second, and an agent that browses files last. A preprint." },
    { title: "Before Reasoning Fails", from: "Roh and Han", url: "https://arxiv.org/html/2608.02011v1", year: 2026, backs: "A check in code helped where the agent often did not read. A sentence in the prompt and thinking were no sure help. A preprint." },
  ],
};
