import { recall } from "../lib/search";
import type { Drill } from "./types";

const router = recall("router"), joined = recall("position"), plain = { r: recall("router", "plain"), j: recall("position", "plain") };

export const KINDS: Record<Drill["kind"], { name: string; text: string }> = {
  bug: { name: "Find the bug", text: "Read code that an AI wrote and find the line that breaks it." },
  log: { name: "Read the log", text: "Follow one request and find where it went wrong first." },
  numbers: { name: "Do the numbers", text: "Work out storage and cost before you build." },
  choose: { name: "Pick and defend", text: "Choose between two good options and say why." },
  talk: { name: "60-second answer", text: "Explain one idea out loud, against a timer." },
  design: { name: "Mini design", text: "Sketch a whole system in ten minutes." },
  code: { name: "Write by hand", text: "Write one short function in Python, without AI." },
};

/** The one idea that each drill builds on, so a reader can tell whether to open the lesson first. */
export const NEEDS: Record<string, string> = {
  "two-models": "An [[embedding|embedding model]] turns text into a list of numbers. Search compares the numbers of the question with the numbers of each piece.",
  "earbuds-log": "Search works with the text that it receives. Only its first few [[chunk|pieces]] go into the [[prompt]].",
  "size-and-cost": "An [[embedding]] is a list of numbers that stands for the meaning of a text. A [[token]] is a small piece of text, and you pay for each one.",
  "router-or-rrf": "Vector search matches meaning, and keyword search matches exact words such as error codes. [[rrf|RRF]] joins two result lists by place.",
  "explain-rag": "With [[rag|RAG]], you search your own text before the model answers.",
  "contracts": "An assistant cuts documents into [[chunk|pieces]], finds the pieces that fit a question, and sends them to a model.",
  "write-recall": "[[recall|Recall@k]] says how often the right page is in the first k results.",
  "write-rrf": "[[rrf|Reciprocal rank fusion]] joins result lists by the place of each page, not by its score.",
};

export const DRILLS: Drill[] = [
  {
    id: "two-models", kind: "bug", title: "Search broke overnight", minutes: 4, lesson: "embed",
    intro: ["Yesterday someone shipped a small change. Today search returns random pages. There is no error in the logs."],
    ask: "Click a line that causes the problem.",
    lines: ["# index.py: ran once, in March", "for piece in pieces:", "    vector = embed(piece.text, model=\"small-v1\")", "    db.save(piece.id, piece.text, vector)", "", "# search.py: changed yesterday", "def search(question):", "    vector = embed(question, model=\"small-v2\")", "    return db.nearest(vector, limit=3)"],
    bad: [2, 7],
    notes: { 1: "The loop is fine. It visits every piece.", 3: "Saving is fine. Look at how the vector was made.", 6: "The function itself is fine. Look inside it.", 8: "Three results is a normal choice. Look at what goes into this call." },
    hint: "Compare the two calls to `embed`.",
    then: ["The pages use `small-v1` and the question uses `small-v2`. Each model draws its own map, so the distances mean nothing.", "To fix it, go back to v1 now. Then embed all pages with v2 next to the old ones, test, and switch both sides together.", "To stop it from coming back, save the model name with each vector and refuse to compare two different ones."],
  },
  {
    id: "earbuds-log", kind: "log", title: "The 30-day answer is back", minutes: 5, lesson: "chunk",
    intro: ["The assistant has the right help page, and it still told a customer 30 days for opened earbuds. This is the log of that request. We made it up for this drill."],
    ask: "Click the line where it went wrong first.",
    lines: ["question   I opened the earbuds. How many days do I have to return them?", "rewrite    return policy days", "search     1  0.71  Refund policy, How long you have", "           2  0.66  Refund policy, How the money comes back", "           3  0.61  Cancel an order, After it ships", "           4  0.60  Refund policy, Opened items", "prompt     uses results 1 to 3", "answer     You have 30 days to return them."],
    bad: [1],
    notes: { 0: "The customer’s question is clear. It names the earbuds, and it says they are open.", 2: "This result fits the text that search received. What did search receive?", 3: "This result is weak, but search only did what it was asked.", 4: "This result is weak, but search only did what it was asked.", 5: "This is the right section, in place 4. Why is it so low?", 6: "This is part of the problem, because the right section is in place 4. But something earlier pushed it down.", 7: "The model answered from the text it got. The mistake happened before this." },
    hint: "Which important words disappear between one line and the next?",
    then: ["A step rewrote the question and dropped “opened” and “earbuds”. Search never knew about them, so the right section landed in place 4 and was cut off.", "Fix the rewrite step first. You could also send four pieces, but that only hides this case.", "This is the habit to learn: read the log from the top, and stop at the first line that is wrong."],
  },
  {
    id: "size-and-cost", kind: "numbers", title: "Will it fit, and what does it cost?", minutes: 6, lesson: "embed",
    intro: ["A small calculation before you build can save a lot of money. You don’t need to be exact. You need to know which number decides."],
    parts: [
      { ask: "You have 1 million pieces. Each has an embedding of 768 numbers, and each number takes 4 bytes. How many GB is that?", unit: "GB", value: 3.07, tolerance: 0.15, hint: "Multiply the three numbers. One GB is about 1,000,000,000 bytes.", work: "1,000,000 × 768 × 4 = 3,072,000,000 bytes, about 3.1 GB", then: "That fits in the memory of one normal server. So one million pieces is not a reason to buy a special database. The index and the text need extra space." },
      { ask: "10,000 users ask 5 questions a day. Each prompt has 1,100 tokens. How many million tokens is that in 30 days?", unit: "million tokens", value: 1650, tolerance: 20, hint: "First count the questions in 30 days.", work: "10,000 × 5 × 30 = 1,500,000 questions. 1,500,000 × 1,100 = 1,650 million tokens", then: "At an example price of $1 per million tokens, reading alone costs $1,650 a month. Real prices differ, so look them up." },
      { ask: "You send 3 pieces of 300 tokens and 200 tokens of rules. If you send only 2 pieces, by how many percent does the prompt get smaller?", unit: "%", value: 27, tolerance: 2, hint: "The prompt goes from 1,100 tokens to 800.", work: "300 ÷ 1,100 = 27%", then: "Fewer pieces are cheaper and faster, but recall@2 is lower than recall@3. So check the test set before you save the money." },
    ],
  },
  {
    id: "router-or-rrf", kind: "choose", title: "Two ways to keep the codes", minutes: 6, lesson: "hybrid",
    intro: ["Both options find all 24 error codes. You must choose one for Deskly.", `On our test set, the rule finds ${router.hits} of ${router.n} and RRF finds ${joined.hits} of ${joined.n}. The gap comes from plain questions: ${plain.r.hits} against ${plain.j.hits} of ${plain.j.n}. With so few questions, a gap of ${plain.r.hits - plain.j.hits} can be luck.`],
    ask: "Which one do you ship, and why? Start with “because”.",
    options: [
      { name: "A rule", text: "If the question contains something like E-339, use keyword search. If not, use vector search.", points: ["It scores best on our test set, and it leaves plain questions as they were.", "It is simple, fast and easy to explain.", "The cost: it can fail on mixed questions, such as “E-339 and my money is gone”, and on codes written another way, such as “error 339”.", "We wrote the rule after we saw the test questions, so its score is too kind. I would test it on new questions."] },
      { name: "RRF", text: "Always run both searches and join the lists by place.", points: ["It works for mixed questions, names and codes in any form, with no rule to maintain.", "It does not depend on what a code looks like.", "The cost: plain questions may get worse, because weak keyword results get points too. Our test is too small to be sure.", "I would test more plain questions first. A reranker is an option, but the two that we tried did not help both groups."] },
    ],
    closing: ["Both choices can be right. A strong answer names the cost of your own choice, and says what you would measure next."],
  },
  {
    id: "explain-rag", kind: "talk", title: "Explain RAG to a backend developer", minutes: 3, lesson: "rag", seconds: 60,
    intro: ["Say it out loud. A minute is about 130 words, so you have no time for a long start."],
    ask: "“I have never worked with AI models. What is RAG, and why does everyone use it?”",
    points: ["The problem: a model does not know our private or new information, and it guesses.", "The idea: search our own text first, and give the best pieces to the model with the question.", "A comparison that fits the listener, such as “it is a search query before the model call”.", "One honest limit: if search finds the wrong text, the answer is wrong."],
  },
  {
    id: "contracts", kind: "design", title: "Questions about 5,000 contracts", minutes: 10, lesson: "chunk", seconds: 600,
    intro: ["Draw boxes on paper or in any tool, and talk while you draw. Then compare your design part by part."],
    ask: "“Design an assistant that answers questions about our 5,000 PDF contracts. Not everyone may see every contract.”",
    parts: [
      { name: "Ask first", ask: "What do you ask before you design?", points: ["Who asks, and what are three real questions?", "How often do contracts change, and how fast must a new one appear?", "What happens if an answer is wrong? For contracts, that is serious."] },
      { name: "Get the text", ask: "How do the PDFs become pieces?", points: ["Extract the text and check it by eye. Scanned pages need text recognition.", "Cut by clause, and put the contract name, clause number and date on each piece."] },
      { name: "Search", ask: "How do you find the right clause?", points: ["Use hybrid search, because people ask by meaning and by contract number.", "Check access rights inside the search query. If you filter after the search, private text may leak, or the user may get too few results."] },
      { name: "Answer", ask: "What does the user see?", points: ["A short answer with a link to the exact clause.", "“I can’t find this” when no clause supports an answer."] },
      { name: "Prove it", ask: "How do you know it works?", points: ["Take 30 to 50 real questions from the legal team, with the right clause marked.", "Measure search and answers separately, and also test that a user can’t reach a private contract."] },
      { name: "What breaks", ask: "What fails first?", points: ["Bad text from scanned PDFs, and tables that lose their rows.", "Two versions of the same contract. Search should prefer the valid one."] },
    ],
  },
  {
    id: "write-recall", kind: "code", title: "Write recall@k", minutes: 8, lesson: "measure",
    intro: ["This function tells you if a search got better. It is short, so write it by hand and know each line."],
    task: ["`results` is a list of result lists, one for each question. `right` holds the right page for each question.", "Return how often the right page is in the first `k` results, as a number from 0 to 1. Return 0 when there are no questions."],
    starter: "def recall_at_k(results, right, k):\n    # your code here\n    pass\n",
    tests: [
      { call: "recall_at_k([['a','b','c'], ['x','y','z']], ['b','q'], 3)", want: "0.5" },
      { call: "recall_at_k([['a','b','c']], ['c'], 2)", want: "0" },
      { call: "recall_at_k([['a'], ['b'], ['c']], ['a','b','c'], 5)", want: "1" },
      { call: "recall_at_k([], [], 3)", want: "0" },
    ],
    hints: ["`zip(results, right)` gives you one result list and its right page at a time.", "`page in pages[:k]` is true when the page is in the first k.", "Handle the empty list before you divide."],
    solution: "def recall_at_k(results, right, k):\n    if not right:\n        return 0\n    hits = sum(page in pages[:k] for pages, page in zip(results, right))\n    return hits / len(right)\n",
    then: ["The empty list matters: with no questions, the division would crash. So the function returns 0."],
  },
  {
    id: "write-rrf", kind: "code", title: "Write RRF", minutes: 10, lesson: "hybrid",
    intro: ["You know what reciprocal rank fusion does. Now write it from memory."],
    task: ["`lists` holds several result lists, best page first. A page gets 1 / (60 + place) points from each list, and the first place is 1.", "Return all pages, with the highest total first."],
    starter: "def rrf(lists):\n    # your code here\n    pass\n",
    tests: [
      { call: "rrf([['a','b'], ['c','b']])", want: "['b', 'a', 'c']" },
      { call: "rrf([['a','b','c']])", want: "['a', 'b', 'c']" },
      { call: "rrf([['a'], ['b','a'], ['b','a']])", want: "['a', 'b']" },
      { call: "rrf([])", want: "[]" },
    ],
    hints: ["Keep the points in a dictionary, with the page as the key.", "`enumerate(pages, 1)` counts places from 1.", "`sorted(points, key=points.get, reverse=True)` puts the highest total first. Equal pages keep the order in which you added them."],
    solution: "def rrf(lists):\n    points = {}\n    for pages in lists:\n        for place, page in enumerate(pages, 1):\n            points[page] = points.get(page, 0) + 1 / (60 + place)\n    return sorted(points, key=points.get, reverse=True)\n",
    then: ["The usual follow-up is “Why 60?”. It keeps the first place from winning by too much. It comes from the first paper about RRF, which found that the exact number is not critical."],
  },
];
export const drillOf = (id: string) => DRILLS.find((d) => d.id === id);
