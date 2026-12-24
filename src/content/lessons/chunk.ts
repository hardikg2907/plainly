import { answered, data, wordsSent } from "../../lib/search";
import type { Lesson } from "../types";

const tiny = answered("tiny"), section = answered("section"), page = answered("page");
const lost = data.sets.tiny.chunks.map((c, i) => ({ c, i })).filter(({ c }) => c.page === "refund-policy" && (c.text.includes("earbuds") || c.text.includes("14 days"))).map(({ i }) => i);
const base = ["question", "pages", "search", "prompt", "model", "answer"] as const;
const cut = ["question", "pages", "cut", "search", "prompt", "model", "answer"] as const;

export const chunk: Lesson = {
  id: "chunk", chapter: "search", title: "Cutting pages into pieces", minutes: 11, question: "chunk",
  steps: [
    {
      kind: "choice",
      teach: ["The refund page holds four different rules. The customer with the opened earbuds needs only one of them."],
      ask: "What would you like search to return?",
      options: ["The whole page", "Only the section about opened items", "Only the words “14 days”"], ok: 1,
      hint: "What is the smallest text that still answers the question by itself?",
      then: ["The section has the rule and the reason, and nothing else. The other three rules cost tokens, and they contain “30 days”, which can confuse the model.", "So we cut pages into pieces before we embed them. Most people call a piece a [[chunk]]."],
      keep: "Search works on pieces of a page, not on whole pages.",
      pipe: { show: [...base], focus: "pages" },
      panel: { p: "page", id: "refund-policy" },
      pipeAfter: { show: [...cut], focus: "cut" },
    },
    {
      kind: "choice",
      teach: [`We cut all pages in three ways: 12 words per piece, one piece per section, and no cut at all. Then we asked ${tiny.n} real questions each time.`],
      ask: "Which cut found the fewest answers?",
      options: ["12 words per piece", "One piece per section", "Whole pages"], ok: 0,
      hint: "Read one 12-word piece by itself. Can you tell what it is about?",
      then: [`With 12-word pieces, the answer was in the top three for only ${tiny.hits} of ${tiny.n} questions. Sections found ${section.hits}, and whole pages found ${page.hits}.`, "Now you can switch between the cuts and look at the pieces."],
      keep: "Very small pieces lose answers.",
      pipe: { show: [...cut], focus: "cut" },
      panel: { p: "cutter" }, panelAfter: { p: "cutter", open: true },
    },
    {
      kind: "choice",
      teach: ["These two pieces sit next to each other on the refund page. The cut fell in the middle of a sentence."],
      ask: "Why does search miss the piece with “14 days”?",
      options: ["The piece is too long", "It lost the word that says what it is about", "The number is wrong"], ok: 1,
      hint: "Search for “earbuds” in the second piece.",
      then: ["“Earbuds” is in one piece and “14 days” is in the next. Neither piece answers the question alone.", "One repair is [[overlap]]: each piece repeats the last words of the piece before it. It helps at the cuts, but you store and send some text twice."],
      keep: "A cut can separate a fact from its subject. Overlap repairs some of that.",
      pipe: { show: [...cut], focus: "cut", notes: { cut: { t: "12 words", tone: "bad" } } },
      panel: { p: "pieces", cut: "tiny", ids: lost, words: ["earbuds", "14 days"] },
    },
    {
      kind: "choice",
      teach: [`Sections found ${section.hits} of ${section.n} answers, and whole pages found ${page.hits}.`],
      ask: "They found the same number. Which one do you choose for a shop that keeps growing?",
      options: ["Whole pages, because there is no work", "Sections, because they send less text and stay on one topic"], ok: 1,
      hint: "Think of a 50-page manual instead of a short help page.",
      then: [`Three sections send about ${wordsSent("section")} words to the model. Three whole pages send about ${wordsSent("page")}. Deskly’s pages are short, so the gap is still small.`, "On a 50-page manual, one point on the map would have to stand for 50 pages of topics. It would be close to everything and near nothing."],
      keep: "Large pieces send extra text, and one point can’t stand for many topics.",
      pipe: { show: [...cut], focus: "cut" },
      panel: { p: "cutter", open: true },
    },
    {
      kind: "choice",
      teach: ["Here is one section by itself: “We expect the next stock in six weeks.”"],
      ask: "A search for SKU-4417 should find it. What do you add to the piece?",
      options: ["The page title and the section heading", "More sentences from another page", "Nothing, the model will work it out"], ok: 0,
      hint: "Which product is the sentence about? How would search know?",
      then: ["With the title, the piece says “SKU-4417 desk lamp, black. Stock.” first. Now both search and the model know what it is about.", "This small step helps a lot, and people often forget it. Our section pieces already have it."],
      keep: "Put the page title and heading on every piece.",
      pipe: { show: [...cut], focus: "cut", notes: { cut: { t: "by section" } } },
      panel: { p: "page", id: "sku-4417" },
    },
    {
      kind: "choice",
      ask: "You get 2,000 contracts as PDFs. They have numbered clauses and tables. How do you cut them?",
      options: ["Every 500 words, the same for all files", "By clause, with the contract name and clause number on each piece", "One piece per contract"], ok: 1,
      hint: "The author already split the text for you.",
      then: ["Follow the structure that the author made. A lawyer asks about a clause, so a clause is a good piece.", "PDFs make this hard. Headings disappear, tables break, and a scanned page is only a picture. So read the extracted text yourself before you build anything."],
      keep: "Follow the document’s own structure, and check the extracted text first.",
      pipe: { show: [...cut], focus: "cut" },
      panelAfter: { p: "code", mark: [0, 1], text: "Contract: Paper supply, Norra Print\nClause 7.2: Late delivery\n\nIf the goods arrive more than ten days late,\nthe buyer may cancel the order without a fee.", note: "A made-up piece. The first two lines say which contract and which clause it is." },
    },
  ],
  links: [
    { title: "Chunking Strategies to Improve LLM RAG Pipeline Performance", from: "Weaviate", url: "https://weaviate.io/blog/chunking-strategies-for-rag", type: "Article", length: "20 min", why: "All common ways to cut, with pictures." },
  ],
};
