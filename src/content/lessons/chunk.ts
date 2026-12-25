import { answered, data, rightScore, wordsSent } from "../../lib/search";
import type { Lesson } from "../types";
import { scene } from "./scene";

const tiny = answered("tiny"), section = answered("section"), page = answered("page");
const pieces = data.sets.tiny.chunks.filter((c) => c.page === "refund-policy").length;
const normal = data.pages.filter((p) => !p.id.startsWith("errors-")).length;
const lonely = data.sets.tiny.chunks.find((c) => c.page === "instalments" && c.text.startsWith("failures"))!.text;
const before = ["question", "pages", "search", "prompt", "model", "answer"] as const;
const cut = ["question", "pages", "cut", "search", "prompt", "model", "answer"] as const;

export const chunk: Lesson = {
  id: "chunk", chapter: "search", title: "Cutting pages into pieces", minutes: 9, question: "chunk",
  see: "You will see one help page cut in a bad way and in a good way, and what each cut does to the answers.",
  steps: [
    {
      id: "topics", kind: "show", title: "One page, many topics",
      keep: "Cut pages into pieces, so that each piece has one topic and its own place on the map.",
      pipe: { show: [...before], focus: "pages" },
      beats: [
        { say: "Deskly’s refund page has four parts. The customer with the opened earbuds needs only one of them.", pic: "The page “Refund policy” with its four sections.", panel: scene("topics", 0) },
        { say: "As one page, it gets one place on the map. That one point must stand for four topics.", pic: "Four topics on a map. The page is one point in the middle, close to none of them.", panel: scene("topics", 1) },
        { say: "So we cut the page into pieces, and each piece gets its own point. A piece is called a [[chunk]].", pic: "The page comes apart into four pieces. Each one lands at its own topic.", pipe: { show: [...cut], focus: "cut" }, panel: scene("topics", 2) },
      ],
    },
    {
      id: "topics-ask", kind: "choice",
      ask: "A customer asks: “How fast do I get my money back?” What should search bring from the refund page?",
      options: ["The whole page", "The section “How the money comes back”", "Only the words “3 to 7 working days”"], ok: 1,
      miss: { 0: "Three of its four parts are about something else.", 2: "Three days until what? These words alone don’t say." },
      hint: "Take the smallest piece that still answers the question by itself.",
      then: ["This section has the answer and nothing else. Its point on the map is close to questions about money."],
      panel: scene("topics", 2),
    },
    {
      id: "small", kind: "show", title: "Too small, and the meaning is gone",
      keep: "Very small pieces lose answers, because a cut takes a fact away from its subject.",
      pipe: { show: [...cut], focus: "cut" },
      beats: [
        { say: "How large should a piece be? The easy way is to count words. Let’s cut this page after every 12 words.", pic: "The page “Refund policy” before the cut.", panel: scene("shatter", 0) },
        { say: `Now we have ${pieces} pieces. The cuts fall anywhere, even in the middle of a sentence.`, pic: `The page falls apart into ${pieces} small pieces.`, panel: scene("shatter", 1) },
        { say: "Look at the rule for earbuds. One piece says “earbuds”, and the next one says “14 days”. No piece has the full answer.", pic: "Two neighbouring pieces stand out. One has “earbuds”, and the other has “14 days”.", panel: scene("shatter", 2) },
        { say: `We asked ${tiny.n} questions. With 12-word pieces, search found ${tiny.hits} answers. With one piece for each section, it found ${section.hits}.`, pic: `Two rows of marks: ${tiny.hits} of ${tiny.n}, and ${section.hits} of ${section.n}.`, panel: scene("shatter", 3) },
      ],
    },
    {
      id: "small-ask", kind: "choice",
      teach: ["Here is one of the small pieces, exactly as search sees it."],
      ask: "A customer asks: “What happens if my monthly payment fails?” Why will search have a problem with this piece?",
      options: ["It uses other words than the question", "It does not say what it is about", "It is about something else"], ok: 1,
      miss: { 0: "Other words are fine, when the meaning is clear. Here it is not.", 2: "It is the right place. But you only know this if you read the piece before it." },
      hint: "Read the piece alone. Which plan? Which failures?",
      then: ["The words “payment” and “instalment” are in other pieces. Alone, this one could be about anything."],
      panel: { p: "piece", label: "One piece", text: lonely },
      panelAfter: { p: "piece", label: "With the words before it", text: `If a payment fails: We try again after three days. After two ${lonely}`, note: "The page is “Instalment plans”." },
    },
    {
      id: "large", kind: "show", title: "Too large, and the topics mix",
      keep: "Large pieces send extra text, and one point can’t stand for many topics.",
      pipe: { show: [...cut], focus: "cut" },
      beats: [
        { say: `So why not keep whole pages? Deskly’s pages are short, so search finds ${page.hits} answers with them too. But whole pages send ${wordsSent("page")} words each time, and sections send only ${wordsSent("section")}.`, pic: `Two bars: ${wordsSent("section")} words for three sections, and ${wordsSent("page")} words for three whole pages.`, panel: scene("large", 0) },
        { say: `Long texts are a larger problem. We put all ${normal} normal pages into one piece. For the same questions, its score is only ${rightScore("joined").toFixed(2)}, and the right section has ${rightScore("section").toFixed(2)}.`, pic: "Two bars. The bar for the long text is much shorter.", panel: scene("large", 1) },
        { say: "Think of a handbook with 50 pages. One point must stand for holidays, laptops and salaries, so it is close to none of them.", pic: "Eight topics in a circle. The point for the whole handbook is in the middle, far from all of them.", panel: scene("large", 2) },
      ],
    },
    {
      id: "large-ask", kind: "choice",
      ask: "A bank has one file of 80 pages with all its rules. Each search returns this whole file. What is wrong?",
      options: ["The file is too long for any language model to read", "Its one point stands for all topics", "Nothing, because the answer is always inside the file"], ok: 1,
      miss: { 0: "Many language models can read 80 pages. But you pay for all of them with every question.", 2: "It is inside, but between 79 other pages. And with more files, search could not tell which one fits." },
      hint: "Think of the point in the middle, and of the tokens that you pay for.",
      then: ["Every question finds the same file, so search does no work at all. And the model must read 80 pages to answer one question."],
      panel: scene("large", 2),
    },
    {
      id: "headings", kind: "show", title: "Cut at the headings, and add the title",
      keep: "Cut at headings, put the title on every piece, and test the size on real questions.",
      pipe: { show: [...cut], focus: "cut" },
      beats: [
        { say: "The writer of the page already sorted it into sections, with a heading for each. So cut there.", pic: "The refund page in four pieces. Each piece starts with its heading.", panel: scene("stamp", 0) },
        { say: "One problem is left. Read this piece alone. Which product is it about?", pic: "One piece: “We expect the next stock in six weeks.”", panel: scene("stamp", 1) },
        { say: "So put the page title and the heading on each piece. Now search and the model both know the product.", pic: "The title “SKU-4417 desk lamp, black” is stamped on the piece.", panel: scene("stamp", 2) },
        { say: "Some texts have no headings. Then let each piece repeat the end of the one before. This is called [[overlap]], and it saves sentences at the cut.", pic: "Two pieces. The last sentence of the first one is also the first sentence of the second.", panel: scene("stamp", 3) },
        { say: "Very long sections need one more cut, between paragraphs. About 500 tokens is a good start. Then test a smaller and a larger size on your own questions.", pic: "Three bars for sizes: 256, 512 and 1,024 tokens. The one in the middle is the start.", panel: scene("stamp", 4) },
      ],
    },
    {
      id: "headings-ask", kind: "choice",
      ask: "You get 2,000 contracts. Each one has numbered clauses, such as “7.2 Late delivery”. How do you cut them?",
      options: ["After every 500 words, the same for all files", "At each clause, with its name and number on it", "Not at all, so that each contract stays complete"], ok: 1,
      miss: { 0: "Many cuts would fall in the middle of a clause.", 2: "One contract has many topics, like the handbook with 50 pages." },
      hint: "Where did the writer already split the text?",
      then: ["People ask about a clause, so a clause is a good piece. The name and the number say where it comes from. Then test your cut on real questions, as we did."],
      panel: scene("stamp", 2),
      panelAfter: { p: "piece", label: "A made-up piece", text: "Paper supply, Norra Print › 7.2 Late delivery\n\nIf the goods arrive more than ten days late, the buyer may cancel the order without a fee." },
    },
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "Good pieces are cut once, before the first question comes.",
      beats: [
        {
          say: "First the pages are cut, once. Then each question finds its piece. Follow both.", pic: "A dot moves from the help pages through the cut to search, and on to the answer.",
          pipe: { show: [...cut], ride: ["pages", "cut", "search", "prompt", "model", "answer"] },
          panel: { p: "walk", stops: [
            { at: "pages", text: `Deskly has ${data.pages.length} help pages.` },
            { at: "cut", text: `They become ${data.sets.section.chunks.length} pieces, one for each section, with the title on each.` },
            { at: "search", text: "A question comes in, and the closest pieces win." },
            { at: "prompt", text: "Only the best three pieces go in." },
            { at: "model", text: `It reads about ${wordsSent("section")} words, and not whole pages.` },
            { at: "answer", text: "“You have 14 days, because the earbuds are open.”" },
          ] },
        },
      ],
    },
  ],
  links: [
    { title: "Chunking Strategies to Improve LLM RAG Pipeline Performance", from: "Weaviate", url: "https://weaviate.io/blog/chunking-strategies-for-rag", type: "Article", length: "22 min", why: "All common ways to cut, with pictures." },
  ],
  sources: [
    { title: "Chunk documents", from: "Azure AI Search docs", url: "https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents", year: 2026, backs: "Start with 512 tokens and 25% overlap, cut at headings, and add the title to each piece." },
    { title: "Develop a RAG solution: chunking phase", from: "Azure Architecture Center", url: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-chunking-phase", year: 2026, backs: "Pieces that are too small lose the sense, and the best cut depends on the documents." },
    { title: "Contextual Retrieval in AI Systems", from: "Anthropic", url: "https://www.anthropic.com/research/contextual-retrieval", year: 2024, backs: "A piece alone may not say what it is about, so add that to the piece." },
    { title: "EmbeddingGemma model card", from: "Google", url: "https://ai.google.dev/gemma/docs/embeddinggemma/model_card", year: 2026, backs: "An embedding model has a limit too. The model in our tests reads about 2,000 tokens." },
  ],
};
