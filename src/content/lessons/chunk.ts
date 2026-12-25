import { answered, data, rightScore, wordsSent } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const tiny = answered("tiny"), section = answered("section"), page = answered("page");
const pieces = data.sets.tiny.chunks.filter((c) => c.page === "refund-policy").length;
const normal = data.pages.filter((p) => !p.id.startsWith("errors-")).length;
const lonely = data.sets.tiny.chunks.find((c) => c.page === "instalments" && c.text.startsWith("failures"))!.text;
const cut: NodeId[] = ["question", "pages", "cut", "search", "prompt", "model", "answer"];
const ride: NodeId[] = ["pages", "cut", "question", "search", "prompt", "model", "answer"];
/** The pages are ready first, and then the question comes. */
const stop = (at: NodeId): Pipe => ({ show: cut, focus: at, past: ride.slice(0, ride.indexOf(at)) });

export const chunk: Lesson = {
  id: "chunk", chapter: "search", title: "Cutting pages into pieces", minutes: 11, question: "chunk",
  see: "You will see one help page cut in a bad way and in a good way, and what each cut does to the answers.",
  steps: [
    {
      id: "topics", kind: "show", title: "One page, many topics",
      keep: "Cut pages into pieces, so that each piece has one topic and its own place on the map.",
      beats: [
        { say: "In the last lesson, each help page became a point on a map. The search takes the closest points.\nBut what if one page has many topics?", pic: "The diagram of the assistant. The box “Help pages” is marked.", pipe: { show: ["question", "pages", "search", "prompt", "model", "answer"], focus: "pages" } },
        { say: "Take Deskly’s refund page. It has four parts, and each one answers another question.\nThe customer with the opened earbuds needs only one of them.", pic: "The page “Refund policy” with its four sections.", panel: scene("topics", 0) },
        { say: "The whole page gets only one place on the map.\nThis one point has to stand for all four topics, so it is not really close to any of them.", pic: "Four topics on a map. The page is one point in the middle, away from each of them.", panel: scene("topics", 1) },
        { say: "So we cut the page into its parts.\nA part like this is called a [[chunk]]. We just say “piece”.", pic: "The page comes apart into four pieces.", panel: scene("topics", 2) },
        { say: "Now each piece gets its own numbers, and so its own place on the map.\nThe question about the earbuds lands next to the piece about opened items.", pic: "The one point splits into four, and each lands at its topic. The question stands next to “opened items”.", panel: scene("topics", 3) },
      ],
    },
    {
      id: "topics-ask", kind: "choice",
      ask: "A customer asks: “How fast do I get my money back?” What should search bring from the refund page?",
      options: ["The whole page", "The section “How the money comes back”", "Only the words “3 to 7 working days”"], ok: 1,
      miss: { 0: "Three of its four parts are about something else.", 2: "Three days until what? These words alone don’t say." },
      hint: "Take the smallest piece that still answers the question by itself.",
      then: ["This section has the answer and nothing else. Its point on the map is close to questions about money."],
    },
    {
      id: "small", kind: "show", title: "Too small, and the meaning is gone",
      keep: "Very small pieces lose answers, because a cut takes a fact away from its subject.",
      beats: [
        { say: "Where do we cut? The easy way is to count words, because a program can do that without reading.\nLet us try it on this page, and cut after every 12 words.", pic: "The page “Refund policy” before the cut.", panel: scene("shatter", 0) },
        { say: `Now we have ${pieces} pieces. But look at where the cuts fall.\nMany of them are in the middle of a sentence.`, pic: `The page falls apart into ${pieces} small pieces.`, panel: scene("shatter", 1) },
        { say: "Here is the rule for the earbuds again. One piece names the earbuds, and the next one says “14 days”.\nNo piece says both.", pic: "Two neighbouring pieces stand out. One has “earbuds”, and the other has “14 days”.", panel: scene("shatter", 2) },
        { say: "If the search brings the first piece, the model does not learn the time.\nIf it brings the second one, the model reads “14 days”, but not for which product.", pic: "The same two pieces stand out.", panel: scene("shatter", 2) },
        { say: `Is this a real problem? We asked ${tiny.n} questions, and looked at the best three pieces for each.\nWith the small pieces, only ${tiny.hits} times the answer was in there.`, pic: `A row of marks: ${tiny.hits} of ${tiny.n} are right.`, panel: scene("shatter", 3) },
        { say: `Then we cut the same pages in another way: one piece for each section.\nNow the answer was there ${section.hits} times. The place of the cut makes the difference.`, pic: `A second row of marks: ${section.hits} of ${section.n} are right.`, panel: scene("shatter", 4) },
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
      beats: [
        { say: `Small pieces lose the meaning. So why don’t we just keep the whole pages?\nDeskly’s pages are short, and with whole pages the answer was there ${page.hits} times too.`, pic: `Two rows of marks: sections with ${section.hits} of ${section.n}, and whole pages with ${page.hits} of ${page.n}.`, panel: scene("large", 0) },
        { say: `But look at how much text goes to the model. Three sections have about ${wordsSent("section")} words, and three whole pages have ${wordsSent("page")}.\nWe pay for all of it, and most of it does not help.`, pic: `Two bars: ${wordsSent("section")} words for three sections, and ${wordsSent("page")} words for three whole pages.`, panel: scene("large", 1) },
        { say: `A long text has one more problem: it is hard to find. To see this, we made one long text from ${normal} pages.\nThe right section scores ${rightScore("section").toFixed(2)}, and the long text only ${rightScore("joined").toFixed(2)}. So it is further away.`, pic: "Two lines from the question. The one to the right section is short, and the one to the long text is much longer.", panel: scene("large", 2) },
        { say: "You can see why with a company handbook of 50 pages.\nIts one point must stand for holidays, laptops, salaries and more. So it is in the middle, and close to none of them.", pic: "Eight topics in a circle. The point for the whole handbook is in the middle, far from all of them.", panel: scene("large", 3) },
      ],
    },
    {
      id: "large-ask", kind: "choice",
      ask: "A bank has one file of 80 pages with all its rules. Each search returns this whole file. What is wrong?",
      options: ["The file is too long for any language model to read", "Its one point stands for all topics", "Nothing, because the answer is always inside the file"], ok: 1,
      miss: { 0: "Many language models can read 80 pages. But you pay for all of them with every question.", 2: "It is inside, but between 79 other pages. And with more files, search could not tell which one fits." },
      hint: "Think of the point in the middle, and of the tokens that you pay for.",
      then: ["Every question finds the same file, so search does no work at all. And the model must read 80 pages to answer one question."],
    },
    {
      id: "headings", kind: "show", title: "Cut at the headings, and add the title",
      keep: "Cut at headings, put the title on every piece, and test the size on real questions.",
      beats: [
        { say: "So a good piece holds one topic. But how do we know where a topic ends?\nThe writer of the page has already told us, with a heading for each section. So we cut there.", pic: "The refund page in four pieces. Each piece starts with its heading.", panel: scene("stamp", 0) },
        { say: "One problem is left. Read this piece alone, as the search does.\nSix weeks is a clear answer. But for which product?", pic: "One piece: “We expect the next stock in six weeks.”", panel: scene("stamp", 1) },
        { say: "The name was in the title of the page, and the cut left it behind.\nSo we put the title and the heading on every piece. Now the search and the model know the product.", pic: "The title “SKU-4417 desk lamp, black” is stamped on the piece.", panel: scene("stamp", 2) },
        { say: "Some texts have no headings at all. Then a cut can part two sentences that belong together.\nLook at the second piece: a stronger what?", pic: "Two pieces. The second one starts with “A stronger one damages the lamp.”", panel: scene("stamp", 3) },
        { say: "Here it helps when each piece repeats the end of the one before. This is called [[overlap]].\nIt costs a little extra text, but now the second piece makes sense.", pic: "The last sentence of the first piece now also starts the second one.", panel: scene("stamp", 4) },
        { say: "And if one section is very long? Then we cut it again, between two paragraphs.\nA good size to start with is about 500 tokens. That is about 380 words.", pic: "Three pieces of text with different lengths. The one in the middle has 512 tokens and is marked.", panel: scene("stamp", 5) },
        { say: "But no size is the best for all texts. So we try a smaller and a larger one too, with real questions.\nThen we keep the size that finds the most answers.", pic: "Now all three pieces are marked: 256, 512 and 1,024 tokens.", panel: scene("stamp", 6) },
      ],
    },
    {
      id: "headings-ask", kind: "choice",
      ask: "You get 2,000 contracts. Each one has numbered clauses, such as “7.2 Late delivery”. How do you cut them?",
      options: ["After every 500 words, the same for all files", "At each clause, with its name and number on it", "Not at all, so that each contract stays complete"], ok: 1,
      miss: { 0: "Many cuts would fall in the middle of a clause.", 2: "One contract has many topics, like the handbook with 50 pages." },
      hint: "Where did the writer already split the text?",
      then: ["People ask about a clause, so a clause is a good piece. The name and the number say where it comes from. Then test your cut on real questions, as we did."],
      panelAfter: { p: "piece", label: "A made-up piece", text: "Paper supply, Norra Print › 7.2 Late delivery\n\nIf the goods arrive more than ten days late, the buyer may cancel the order without a fee." },
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Good pieces are cut once, before the first question comes.",
      beats: [
        { say: "This time we start at the help pages, because they are ready before the first question comes.", pic: "The box “Help pages” is marked.", pipe: stop("pages"), panel: { p: "stop", lines: [`${data.pages.length} help pages`] } },
        { say: "We cut them at their headings, once. Each piece gets the title of its page, and then its numbers.", pic: "The box “Cut into pieces” is marked, with one piece and its title.", pipe: stop("cut"), panel: { p: "stop", title: `One of ${data.sets.section.chunks.length} pieces`, lines: ["Refund policy › Opened items"] } },
        { say: "Then a customer asks something.", pic: "The box “Question” is marked, with the question about the earbuds.", pipe: stop("question"), panel: { p: "stop", lines: ["“I opened the earbuds. How many days do I have?”"] } },
        { say: "The search takes the closest pieces. The piece about opened items is there, without the rest of its page.", pic: "The box “Search” is marked, with the piece “Opened items”.", pipe: stop("search"), panel: { p: "stop", title: "A close piece", lines: ["Refund policy › Opened items"] } },
        { say: `The best three pieces go into the prompt. On average, that is only about ${wordsSent("section")} words.`, pic: "The box “Prompt” is marked. It holds three pieces and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: ["Three pieces", "“I opened the earbuds …”"] } },
        { say: "So the model reads little, and nearly all of it helps.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads three pieces and the question"] } },
        { say: "The answer has the right number, and the piece still knows which product it is for.", pic: "The box “Answer” is marked, with the finished answer.", pipe: stop("answer"), panel: { p: "stop", lines: ["“You have 14 days, because the earbuds are open.”"] } },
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
