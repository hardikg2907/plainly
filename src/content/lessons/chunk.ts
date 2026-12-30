import blind from "../../data/chunk-cuts.json";
import deep from "../../data/chunk-deep.json";
import { answered, data, rightScore, wordsSent } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const tiny = answered("tiny"), section = answered("section"), page = answered("page"), five = answered("section", 5);
const longer = blind.cuts.find((c) => c.cut === "48 words" && !c.title)!.found;
const pieces = data.sets.tiny.chunks.filter((c) => c.page === "refund-policy").length;
const normal = data.pages.filter((p) => !p.id.startsWith("errors-")).length;
const opened = data.sets.section.chunks.find((c) => c.page === "refund-policy" && c.head === "Opened items")!;
const lonely = data.sets.tiny.chunks.find((c) => c.page === "instalments" && c.text.startsWith("failures"))!.text;
/** The cuts of the small chunks that happen to fall at the end of a sentence. */
const clean = data.sets.tiny.chunks.filter((c) => c.page === "refund-policy").slice(0, -1).filter((c) => c.text.endsWith(".")).length;
const cut: NodeId[] = ["question", "pages", "cut", "search", "prompt", "model", "answer"];
const ride: NodeId[] = ["pages", "cut", "question", "search", "prompt", "model", "answer"];
/** The question of the test set that goes through the diagram. */
const asked = data.questions.find((q) => q.question.includes("opened the earbuds"))!.question;
const alone = deep.sections[0]!, mixed = deep.sections.at(-1)!;
const short = deep.long.find((r) => r.filler_words === 1000)!, long = deep.long.at(-1)!;
/** The most that the embedding model read of any text. */
const limit = long.tokens.toLocaleString("en-US");
/** The pages are ready first, and then the question comes. */
const stop = (at: NodeId): Pipe => ({ show: cut, focus: at, past: ride.slice(0, ride.indexOf(at)) });

export const lesson: Lesson = {
  id: "chunk", chapter: "search", title: "Chunking", line: "Cut pages into pieces that search can find", minutes: 31, question: "chunk",
  see: "How to cut pages into chunks, the parts that search works on, and what goes wrong with small and large ones.",
  builds: "A chunker in Python: a program that cuts texts into chunks, at headings or by length.",
  steps: [
    {
      id: "topics", kind: "show", title: "One page, many topics",
      keep: "Cut pages into chunks, so that each chunk has one topic and its own place on the map.",
      beats: [
        { say: "In the last lesson, each row of the price list got its own [[embedding]]. A help page got one too, for the whole page.\nBut what if one page has many topics?", pic: "One row of the price list and the whole page “Refund policy”. Each one gets one embedding.", panel: scene("topics", 0) },
        { say: "Take Deskly’s refund page. It has four sections, and each one answers another question.\nSay a customer asks about opened earbuds. **Only one section answers that.**", pic: "The page “Refund policy” with its four sections, and the question about opened earbuds. The section “Opened items” is marked.", panel: scene("topics", 1) },
        { say: "With one embedding, **the whole page gets only one place** on the map.\nThis one point stands for four sections, so it can’t be as close to each as a point of its own.", pic: "Four topics on a map, and one point in the middle for the whole page.", panel: scene("topics", 2) },
        { say: "So you cut the page into its sections before the embedding. Each part is called a **[[chunk]]**.\nThe search then works on chunks, and not on whole pages.", pic: "The page comes apart into four chunks.", panel: scene("topics", 3) },
        { say: "Now each chunk gets its own embedding, and so **its own place**.\nThe [[query]] about the earbuds lands next to the chunk “Opened items”.", pic: "The one point splits into four, and each lands at its topic. The query about the earbuds stands next to “Opened items”.", panel: scene("topics", 4) },
      ],
    },
    {
      id: "topics-ask", kind: "choice",
      ask: "Say Deskly saves one long page about delivery as one chunk. It covers costs, times and lost parcels. Searches about lost parcels often miss it. What do you change?",
      options: ["Use a larger language model to write the answer", "Give each section its own embedding", "Add the words “lost parcel” to the top of the page"], ok: 1,
      miss: { 0: "The search does not bring this page, so no language model can read it.", 2: "A few words may help a little, but the one point still stands for three topics." },
      hint: "How many topics does the one point of this page stand for?",
      then: ["Now the part about lost parcels has a point of its own, close to queries about lost parcels."],
    },
    {
      id: "small", kind: "show", title: "Too small, and the meaning is gone",
      keep: "Very small chunks lose answers, because a cut takes a fact away from its subject.",
      beats: [
        { say: "Where should the cuts go? The simplest program does not read at all, and only counts words.\nThis is called fixed-size chunking. Say it cuts after every 12 words.", pic: "The page “Refund policy” before the cut.", panel: scene("shatter", 0) },
        { say: `Now the page is ${pieces} chunks. Look at where each one ends.\nOf the ${pieces - 1} cuts, only ${clean} falls at the end of a sentence.`, pic: `The page falls apart into ${pieces} small chunks. A mark shows each one that does not stop at the end of a sentence.`, panel: scene("shatter", 1) },
        { say: "Here is the rule for the earbuds again. One chunk names the earbuds, and the next one says “14 days”.\n**No chunk says both.**", pic: "Two neighbouring chunks stand out. One has “earbuds”, and the other has “14 days”.", panel: scene("shatter", 2) },
        { say: "Say the search brings only the first one. The model learns no number of days.\nThe second one alone has the number, but not the product.", pic: "The two chunks, large. Under the first stands “No number of days”, and under the second “No product”.", panel: scene("shatter", 3) },
        { say: `Does this happen often? We took the ${tiny.n} questions in everyday words from “RAG basics”, and looked at the [[top-results|top 3]] chunks for each.\nWith chunks of 12 words, the answer was in them **only ${tiny.hits} times**.`, pic: `A row of marks: ${tiny.hits} of ${tiny.n} are right.`, panel: scene("shatter", 4) },
        { say: `So 12 words are too few. We also tried 48 words in each chunk, and one chunk for each section.\nWith 48 words the answer was there ${longer} times, and with sections ${section.hits} times.`, pic: `Two more rows of marks: ${longer} of ${section.n} with 48 words, and ${section.hits} of ${section.n} with one chunk for each section.`, panel: scene("shatter", 5) },
        { say: "So this test does not choose between the last two.\n**We take sections**: each has one topic and a whole rule, and its heading names it.", pic: "The row “One chunk for each section” is marked.", panel: scene("shatter", 6) },
      ],
    },
    {
      id: "small-ask", kind: "choice",
      teach: ["Here is one of the small chunks, exactly as search sees it."],
      ask: "A customer asks: “What if my monthly payment fails?” Why is this chunk hard to find?",
      options: ["It uses other words than the question", "It does not say what it is about", "It is about something else"], ok: 1,
      miss: { 0: "Other words are fine, when the meaning is clear. Here it is not.", 2: "It is the right place. But you only know this if you read the chunk before it." },
      hint: "Read the chunk alone. Which plan? Which failures?",
      then: ["Alone, it could be about anything."],
      panel: { p: "piece", label: "One chunk", text: lonely },
      panelAfter: { p: "piece", label: "With the words before it", text: `If a payment fails: We try again after three days. After two ${lonely}` },
    },
    {
      id: "large", kind: "show", title: "Too large, and the topics mix",
      keep: "Large chunks send extra text, and one point can’t stand for many topics.",
      beats: [
        { say: `Small chunks lose the meaning. So why not just keep whole pages?\nDeskly’s pages are short, and with whole pages the answer was there ${page.hits} times too.`, pic: `Two rows of marks: sections with ${section.hits} of ${section.n}, and whole pages with ${page.hits} of ${page.n}.`, panel: scene("large", 0) },
        { say: `But look at what goes to the model. Three sections have about ${wordsSent("section")} words, and three whole pages ${wordsSent("page")}.\nYou pay for every [[token]] of it, with each question.`, pic: `Two bars: ${wordsSent("section")} words for three sections, and ${wordsSent("page")} words for three whole pages.`, panel: scene("large", 1) },
        { say: `**Long texts are also harder to find.**\nTo test this, we made one long text from ${normal} of our help pages, and gave it one embedding.`, pic: `The titles of ${normal} help pages in one frame: one long text, with one embedding.`, panel: scene("large", 2) },
        { say: `For our questions, the right section has a [[cosine|cosine similarity]] of ${rightScore("section").toFixed(2)} on average.\nThe long text has only ${rightScore("joined").toFixed(2)}, so it **lies further from the query**.`, pic: "Two lines from the query. The one to the right section is short, and the one to the long text is much longer.", panel: scene("large", 3) },
        { say: "Why? The long text has one point for refunds, lamps, delivery and much more.\nThat one point can’t be as close to each topic as a point of its own.", pic: "Eight topics of the pages in a circle. The point for the long text is in the middle, away from all of them.", panel: scene("large", 4) },
      ],
    },
    {
      id: "large-ask", kind: "choice",
      ask: "Say a bank saves each of its 30 rule books as one chunk. Every book covers loans, cards and accounts. What do you expect for a question about lost cards?",
      options: ["The right book, because the words about lost cards are in it", "The wrong book more easily, because the points of the books look alike", "The same as with sections, because no text was thrown away"], ok: 1,
      miss: { 0: "The search compares meanings, and not words. These words are a small part of one point.", 2: "All the text is there, but one point now stands for every topic of the book." },
      hint: "What does the one point of each book stand for?",
      then: ["Each point stands for the same mix of topics, so expect the search to confuse the books more easily. And the model must read a whole book each time."],
    },
    {
      id: "headings", kind: "show", title: "Cut at the headings, and add the title",
      keep: "Cut at headings, and put the page title and the heading on every chunk.",
      beats: [
        { say: "So a good chunk holds one topic. How does a program know where a topic ends?\nThe writer of the page has already said it, with a heading for each section.", pic: "The refund page in four chunks. Each chunk starts with its marked heading.", panel: scene("stamp", 0) },
        { say: "So you cut at the headings, and each chunk starts with its own.\nNow read this chunk alone, as the search does.", pic: "One chunk: the heading “Stock”, and under it “We expect the next stock in six weeks.”", panel: scene("stamp", 1) },
        { say: "“Stock” and “six weeks” are clear. But the stock of which product?\nThe name was in the title of the page, and **the cut left it behind**.", pic: "The same chunk. Above it stands the question “Which product?”", panel: scene("stamp", 2) },
        { say: "So you put **the page title on every chunk**, before the heading. The section chunks of our tests already had it.\nNow search and model know the product.", pic: "The title “SKU-4417 desk lamp, black” is stamped on the chunk, before “Stock”.", panel: scene("stamp", 3) },
        { say: "The title and the heading are also **[[metadata]]** of the chunk: facts that are stored next to its text.\nKeep them as fields, so that an answer can name its source.", pic: "The chunk as it is saved: the text for the embedding, and two fields, “page” and “section”.", panel: scene("stamp", 4) },
      ],
    },
    {
      id: "headings-ask", kind: "choice",
      ask: "You get 2,000 contracts. Each one has numbered clauses, such as “7.2 Late delivery”. How do you cut them?",
      options: ["After every 500 words, in the same way for each of the contracts", "At each clause, with the contract’s name and the clause’s heading on it", "Not at all, so that each contract stays complete as one single chunk"], ok: 1,
      miss: { 0: "Many cuts would fall in the middle of a clause.", 2: "One contract has many topics, so its one point can’t be close to each of them." },
      hint: "Where did the writer already split the text?",
      then: ["People ask about a clause, so a clause is a good chunk. The name of the contract belongs on it too, like the page title. Its number is metadata, and it says where the answer comes from."],
    },
    {
      id: "sizes", kind: "show", title: "No heading, no safe cut",
      keep: "Where no heading gives a safe cut, let chunks repeat the end of the one before.",
      beats: [
        { say: "Some texts have no headings. Say a lamp manual is one long list of steps, and you count words again.\nLook at the second chunk. A stronger what?", pic: "Two chunks. The second one starts with “A stronger one damages the lamp.”", panel: scene("sizes", 0) },
        { say: "The cut took away the sentence that “one” points to.\nSo each chunk can repeat the end of the one before. This is called **[[overlap]]**.", pic: "The last sentence of the first chunk now also starts the second one.", panel: scene("sizes", 1) },
        { say: "Some facts belong together over a long way. In a price table, the column names stand only once, at the top.\nA row far below has only its values.", pic: "The top of a long price table with the column names. Far below, one row with values and no names.", panel: scene("sizes", 2) },
      ],
    },
    {
      id: "sizes-ask", kind: "choice",
      ask: "You cut a long report by a count of tokens, and each chunk repeats the last few sentences of the one before. Which problem can still happen?",
      options: ["A short sentence at a border is whole in no chunk", "A table row loses its column names", "“It” points to the sentence just before the chunk"], ok: 1,
      miss: { 0: "The next chunk repeats the last few sentences, so it has the whole one.", 2: "That sentence is one of the repeated ones, at the start of this chunk." },
      hint: "Overlap repeats only what came just before.",
      then: ["The column names can stand far above a row, and overlap does not reach them. Write them into each row, or repeat the header row in each chunk."],
    },
    {
      id: "length", kind: "show", title: "How long is a chunk?",
      keep: "Test chunk sizes on real questions. When two sizes find the same number of answers, the smaller one sends fewer tokens.",
      beats: [
        { say: "Headings can also leave a section that is very long.\nThen you cut it again, if you can **between two paragraphs**.", pic: "A long section with four paragraphs. A cut between the second and the third paragraph makes two chunks.", panel: scene("sizes", 3) },
        { say: "How long a chunk may be is called the **[[chunk-size|chunk size]]**.\nA good start is 512 tokens, which is about 380 words.", pic: "Three chunks with different lengths. The one in the middle has 512 tokens and is marked.", panel: scene("sizes", 4) },
        { say: "No size is best for all texts. So try a smaller and a larger one too, **on real questions**.\nThen keep the size that finds the most answers.", pic: "All three sizes, each with the open question how many answers it finds.", panel: scene("sizes", 5) },
        { say: `How many chunks do you send? More make the prompt longer.\nThe top 3 have the answer for ${section.hits} of our ${section.n} questions, and the top 5 for the same ${five.hits}. Only the broken lamp misses its page. So from here on, **we send 3**.`, pic: "A list of five chunks. The first three go into the prompt, and the other two stay out.", panel: scene("sizes", 6) },
      ],
    },
    {
      id: "length-ask", kind: "choice",
      ask: "Say you test three chunk sizes on your questions. 512 and 1,024 tokens find the same number of answers, and 256 finds fewer. Which size do you take?",
      options: ["256 tokens, because it makes the shortest prompts", "512 tokens, because it finds as many and sends less", "1,024 tokens, because each chunk holds more text"], ok: 1,
      miss: { 0: "It finds fewer answers. A short prompt does not help when the answer is not in it.", 2: "It finds no more answers, and you pay for the extra text with each question." },
      hint: "Two sizes find the same. What is different in the prompt?",
      then: ["Both find the same number, so take the smaller one. Each question then sends fewer tokens to the model."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Pages are cut before the first question, and a page is cut again when it changes.",
      beats: [
        { say: "Chunking is a new box in our diagram.\nIt runs before any question, so you start at the help pages.", pic: "The box “Help pages” is marked, next to the new box “Chunking”.", pipe: stop("pages"), panel: { p: "stop", lines: [`${data.pages.length} help pages`] } },
        { say: "Each page is cut at its headings.\nEvery chunk gets its page title, and then its embedding.", pic: "The box “Chunking” is marked, with one chunk and its title.", pipe: stop("cut"), panel: { p: "stop", title: `One of ${data.sets.section.chunks.length} chunks`, lines: ["Refund policy › Opened items"] } },
        { say: "Then a customer asks about their opened earbuds.", pic: "The box “Question” is marked, with the question about the earbuds.", pipe: stop("question"), panel: { p: "stop", lines: [`“${asked}”`] } },
        { say: "The search brings the top 3 chunks. “Opened items” is first, without the rest of its page.", pic: "The box “Search” is marked, with the chunk “Opened items”.", pipe: stop("search"), panel: { p: "stop", title: "The first of three chunks", lines: ["Refund policy › Opened items"] } },
        { say: `The chunks go into the prompt.\nOn average, they have ${wordsSent("section")} words.`, pic: "The box “Prompt” is marked. It holds three chunks and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: ["Three chunks", "“I opened the earbuds …”"] } },
        { say: "The model reads only these chunks, and not the whole page.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads three chunks and the question"] } },
        { say: "Say it answers: “You have 14 days.”\nIt can, because one chunk has **the number and names the product**.", pic: "The box “Answer” is marked, with the finished answer.", pipe: stop("answer"), panel: { p: "stop", lines: ["“You have 14 days.”"] } },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You can cut a page into chunks that search can find, and you know what a bad cut does.\nNext, you calculate with averages, see how a model drops text without an error, and build a chunker, which cuts texts into chunks.",
    },
    {
      id: "why", kind: "show", title: "Tools that cut for you",
      keep: "Ready splitters cut text for you. Check what their size counts, and whether the headings stay in the text.",
      beats: [
        { say: "Say your own code cuts every 1,000 characters. It is short, but it cuts inside sentences and rules.\nSo projects use a ready function for this, a **[[splitter]]**.", pic: "A list of four ways to cut. The first, your own code, is marked.", panel: scene("splitters", 0) },
        { say: "LangChain’s RecursiveCharacterTextSplitter cuts between paragraphs first.\nIf a part is still too long, it cuts between lines, then words, and at last inside a word.", pic: "The second way is marked: paragraphs, then lines, then words, then inside a word.", panel: scene("splitters", 1) },
        { say: "By default, its chunk size **counts characters, and not tokens**.\nSo a size of 512 gives much smaller chunks than 512 tokens.", pic: "The same splitter. Its size of 512 is marked: it counts characters.", panel: scene("splitters", 2) },
        { say: "For headings, LangChain has MarkdownHeaderTextSplitter. By default it moves each heading out of the text, into metadata.\nSet strip_headers to False, so that the embedding sees it.", pic: "The third way is marked, with the setting strip_headers = False.", panel: scene("splitters", 3) },
        { say: "LlamaIndex’s SentenceSplitter tries to keep sentences whole, and counts tokens, 1,024 by default.\nTo set any of them well, you must know what the embedding model does with a chunk.", pic: "The fourth way is marked: it keeps sentences whole, and its size counts tokens.", panel: scene("splitters", 4) },
      ],
    },
    {
      id: "blur", kind: "show", title: "One vector for a whole page",
      keep: "Our model makes one vector for each token, and averages them into one embedding for the whole text.",
      beats: [
        { say: "Take the whole refund page as one chunk. Its one point must stand for four sections.\nWhy can’t it be close to each? Look at how the model makes its vector.", pic: "A whole page goes into the embedding model, and one vector comes out.", panel: scene("blur", 0) },
        { say: "The model reads the page as [[token|tokens]]. Say these five, with three numbers each.\nIt makes one vector for each token, and the words around a token change it.", pic: "Five tokens, and each gets its own short vector.", panel: scene("blur", 1) },
        { say: "The search wants one vector for the page. So our model takes their average. This is mean pooling.\nIt adds the numbers in each dimension and divides by their count. Some models take one special token’s vector instead.", pic: "The numbers in the first dimension of all vectors run together into one number. The other dimensions follow.", panel: scene("blur", 2) },
        { say: "A real model then changes this average a little more.\nWhat matters here: all topics of the page are **now mixed in the same dimensions**.", pic: "The four sections of the page, and under them one vector for all of them.", panel: scene("blur", 3) },
      ],
    },
    {
      id: "blur-ask", kind: "number",
      ask: "Three tokens have 6, 0 and 3 in the first dimension. What number does their average have there?",
      value: 3, tolerance: 0.001,
      hint: "Add the three numbers, then divide by how many there are.",
      then: ["(6\u00a0+\u00a00\u00a0+\u00a03)\u00a0÷\u00a03\u00a0=\u00a03. The 6 of the first token is now only a 3."],
    },
    {
      id: "average", kind: "show", title: "A page with four topics",
      keep: "An average of four different topics is not the vector of any one of them.",
      beats: [
        { say: "What does an average do to a topic? Let us try it with small numbers. Here, each topic has its own dimension.\nRefunds are [4,\u00a00,\u00a00,\u00a00], and delivery is [0,\u00a04,\u00a00,\u00a00].", pic: "Two vectors, one for refunds and one for delivery. Each has a 4 in another dimension.", panel: scene("average", 0) },
        { say: "Gift cards and stock take the third and the fourth dimension. Now one page holds all four topics.\nIn the first dimension, its average is 4\u00a0+\u00a00\u00a0+\u00a00\u00a0+\u00a00, divided by 4. So the page is [1,\u00a01,\u00a01,\u00a01].", pic: "Four vectors stand under each other. Each dimension is added and divided by 4, and the page gets 1, 1, 1, 1.", panel: scene("average", 1) },
        { say: "A customer asks about refunds. Say the query is [4,\u00a00,\u00a00,\u00a00] too.\nThe refund chunk alone **has the same vector**, so its [[cosine|cosine similarity]] is 1, the highest score.", pic: "The query and the refund chunk have the same vector. Their score is 1.", panel: scene("average", 2) },
        { say: "Now work out the score of the whole page. For the [[dot-product|dot product]], multiply the two numbers in each dimension, and add the results.\nThen divide by both lengths. For a length, multiply each number by itself, add, and take the square root.", pic: "The query and the page stand under each other. The score is still missing.", panel: scene("average", 3) },
      ],
    },
    {
      id: "average-ask", kind: "number",
      ask: "The query is [4,\u00a00,\u00a00,\u00a00], and the page is [1,\u00a01,\u00a01,\u00a01]. What is the cosine similarity?",
      value: 0.5, tolerance: 0.001,
      hint: "Only the first dimension adds to the dot product. The length of the page is the square root of 1\u00a0+\u00a01\u00a0+\u00a01\u00a0+\u00a01.",
      then: ["The score is 4\u00a0÷\u00a0(4\u00a0×\u00a02)\u00a0=\u00a00.5. The refund chunk alone gets 1, so inside a page with three other topics it gets only half of that."],
      panelAfter: scene("average", 4),
    },
    {
      id: "dilute", kind: "show", title: "More topics, lower score",
      keep: "The more other topics one chunk holds, the lower its score for a query about one of them, on average.",
      beats: [
        { say: "In these small numbers, there is a rule. With two topics, the page is [2,\u00a02,\u00a00,\u00a00], and the score is 0.71. **With four, it is 0.5.**\nFor n topics, it is 1 ÷ √n.", pic: "The formula 1 ÷ √n. Under it, for four topics: 1\u00a0÷\u00a02\u00a0=\u00a00.5.", panel: scene("dilute", 0) },
        { say: "A real model is not so tidy. Its topics have no dimensions of their own, and the average is not its last step.\nSo does the score really fall? We measured it.", pic: "The small vectors leave. Sections of the real help pages stand ready.", panel: scene("dilute", 1) },
        { say: `We asked our ${deep.questions} questions again. For each one, we put the right section into one chunk with other sections, picked at random.\nAlone it scores ${alone.cos.toFixed(2)} on average, with ${mixed.sections - 1} others ${mixed.cos.toFixed(2)}.`, pic: `The average score falls step by step, from ${alone.cos.toFixed(2)} for one section to ${mixed.cos.toFixed(2)} for ${mixed.sections}.`, panel: scene("dilute", 2) },
        { say: `These chunks have one general title, and not their page title.\nSo the section alone scores ${alone.cos.toFixed(2)}. With its page title, it scores ${rightScore("section").toFixed(2)}. The ${rightScore("joined").toFixed(2)} from before was for 16 whole pages, and that is much more text.`, pic: `One more bar: the section with its page title, at ${rightScore("section").toFixed(2)}.`, panel: scene("dilute", 3) },
        { say: `So the fall is real, but smaller than in our rule. And **the chunk gets harder to find**.\nAlone, it was in the top 3 for ${alone.top3} of ${deep.questions} questions, and with the others for ${mixed.top3}.`, pic: `Two rows of marks: ${alone.top3} of ${deep.questions} questions find the section alone, and ${mixed.top3} find the long chunk.`, panel: scene("dilute", 4) },
        { say: `And a whole Deskly page? It has two to four sections, but all of them are about one subject.\nIt scores ${rightScore("page").toFixed(2)}, the same as its right section. So it is **the other topics that lower the score**, and not each further section.`, pic: `Two bars of the same length: the right section with ${rightScore("section").toFixed(2)}, and the whole page with ${rightScore("page").toFixed(2)}.`, panel: scene("dilute", 5) },
      ],
    },
    {
      id: "dilute-ask", kind: "choice",
      ask: "Say one page has 300 words about delivery and one sentence about gift wrapping, and one embedding. Which question do you expect to find it less easily?",
      options: ["A question about delivery times", "A question about gift wrapping", "Both the same, because both stand on the page"], ok: 1,
      miss: { 0: "Most tokens of the page are about delivery, so they make most of the average.", 2: "Both are on the page, but their shares of the average are very different." },
      hint: "Which topic has more tokens in the average?",
      then: ["Expect the gift wrapping to be harder to find. Its few tokens count for little in an average of all tokens."],
    },
    {
      id: "repeat", kind: "show", title: "What overlap costs",
      keep: "With overlap, there are more chunks, and the same text is saved more than once.",
      beats: [
        { say: "[[overlap|Overlap]] has a price, and you can count it.\nTake a text of 1,000 words, and chunks of 200 words. Without overlap, that makes 5 chunks.", pic: "A long bar of 1,000 words, cut into 5 chunks of 200 words.", panel: scene("repeat", 0) },
        { say: "Now each chunk repeats the last 50 words of the one before. The first chunk ends at word 200.\nThe second one brings only 150 new words, so it ends at word 350.", pic: "The second chunk starts inside the first one, and ends at word 350.", panel: scene("repeat", 1) },
        { say: "We go on in steps of 150, until we reach word 1,000. That takes 7 chunks, and the last one is short.\nTogether they hold 1,300 words, so **300 words are saved twice**. And 7 chunks need 7 embeddings, not 5.", pic: "Seven chunks cover the bar, and the parts that two chunks share are marked.", panel: scene("repeat", 2) },
      ],
    },
    {
      id: "repeat-ask", kind: "number",
      ask: "The same text of 1,000 words, in chunks of 200 words. Now each chunk repeats the last 100 words of the one before. How many chunks are there?",
      value: 9, tolerance: 0, unit: "chunks",
      hint: "The first chunk covers 200 words. How many new words does each further chunk bring?",
      then: ["Each further chunk brings 200\u00a0−\u00a0100\u00a0=\u00a0100 new words. 200\u00a0+\u00a08\u00a0×\u00a0100\u00a0=\u00a01,000, so there are 9 chunks. They hold 1,800 words, almost twice the text.", "As a formula: (words − overlap) ÷ (size − overlap), rounded up."],
    },
    {
      id: "long", kind: "show", title: "A fact at the very end",
      keep: "A test for the end of a text: make the embedding with the last sentence, and without it.",
      beats: [
        { say: "Now say your chunker lets one very long text through. Is that a problem?\nWe repeated our help pages until we had one text of 3,000 words.", pic: "A very long text, shown as many lines.", panel: scene("unread", 0) },
        { say: `At its very end, we put one more sentence: “${deep.fact}”\nThen we asked: “${deep.question}”`, pic: "The last sentence, and next to it the question.", panel: scene("unread", 1) },
        { say: "The refund page is in this text too. So the rule for earbuds is already in it, further up.\nWe test only one thing: what the last sentence adds.", pic: "A line near the start of the long text is marked too. It holds the rule about earbuds from the refund page.", panel: scene("unread", 2) },
      ],
    },
    {
      id: "long-guess", kind: "choice", guess: true,
      ask: "We take the last sentence away, and make the embedding of the long text again. What happens to the score for the query?",
      options: ["It falls a lot, because the last sentence answers the question so directly", "It falls a little, because it was one sentence of many", "It does not change at all"], ok: 2, miss: {},
      hint: "The model averages the vectors of all tokens that it reads.",
      then: [`The score is ${long.q_end.toFixed(2)} with the sentence, and ${long.q_without.toFixed(2)} without it.`],
    },
    {
      id: "unread", kind: "show", title: "The end was never read",
      keep: "An embedding model reads only so many tokens. The rest can be truncated without any error.",
      beats: [
        { say: `Why does nothing change? Our model reads at most ${limit} tokens, and our long text has more.\nSo it truncated the text: **it cut off the end**, and never saw our last sentence.`, pic: `The long text has a line at ${limit} tokens. All that comes after it is pale, with the last sentence.`, panel: scene("unread", 3) },
        { say: "And nothing told us. The program that runs the model truncates by default.\nYou get a vector, as always, and **no error message**. Only the count of tokens in the reply shows it: it stops at the limit.", pic: "A vector comes out, and it looks like any other.", panel: scene("unread", 4) },
        { say: `We tried the same with 1,000 words, which the model can read to the end. There the sentence counts.\nThe score is ${short.q_end.toFixed(2)} with it, and ${short.q_without.toFixed(2)} without it.`, pic: "A shorter text fits under the line. With and without its last sentence, the two scores differ.", panel: scene("unread", 5) },
        { say: "So count the tokens of each chunk before you embed it. We run our model in Ollama, a program that runs models on your own computer.\nSet its “truncate” to false, and a text that is too long **gives an error**.", pic: "The setting truncate is set to false, and an error message says that the text is too long.", panel: scene("unread", 6) },
      ],
    },
    {
      id: "unread-ask", kind: "choice",
      ask: "Each manual of 40 pages is one chunk, with about 500 tokens on a page. Your model reads 2,048, and your program truncates the rest. What does each embedding hold?",
      options: ["About the first 4 pages", "All 40 pages, in a shorter form", "About the last 4 pages"], ok: 0,
      miss: { 1: "The model does not sum up a long text. It reads up to its limit and stops.", 2: "The program cuts off the end of a text, so the start stays." },
      hint: "Divide the limit by the tokens of one page.",
      then: ["2,048\u00a0÷\u00a0500 is about 4. So a question about the last chapter still brings 3 chunks, but about other things. No error says why. Cut the manuals into chunks that fit."],
    },
    {
      id: "build", kind: "build", title: "Build a chunker",
      keep: "You wrote a chunker for headings, and one for long texts with overlap.",
      task: [
        "Now you write the chunker. `split_by_heading(title, body)` cuts one page at its headings, and puts the title and the heading on each chunk. In `body`, a line that starts with `## ` is a heading.",
        "`cut_long(words, size, overlap)` cuts a long list of words into chunks that overlap.",
      ],
      parts: [
        {
          title: "Save one chunk",
          say: "This function saves one chunk that we have collected, line by line. A chunk with no text is left out. A chunk alone may not say what it is about. What must stand above its text?",
          code: "def add_chunk(chunks, name, lines):\n    text = \"\\n\".join(lines).strip()\n    if text != \"\":\n        chunks.append(___ + \"\\n\" + text)\n    return chunks\n",
          fill: ["name"],
          python: [
            { code: "def add_chunk(chunks, name, lines):", means: "This starts a function with the name `add_chunk`. It gets the list of chunks, the name of the new chunk and its lines." },
            { code: "text = \"\\n\".join(lines).strip()", means: "This puts the lines together into one text, with a line break between them. `strip()` takes away empty space at both ends." },
            { code: "if text != \"\":", means: "The lines under it run only when the text is not empty." },
            { code: "chunks.append(…)", means: "This adds one more chunk to the end of the list. `+` puts two texts together, and `\\n` is a line break." },
          ],
          tests: [
            { why: "The chunk about the lamp gets its name", call: "add_chunk([], 'SKU-4417 desk lamp, black > Stock', ['We expect the next stock in six weeks.'])", want: "['SKU-4417 desk lamp, black > Stock\\nWe expect the next stock in six weeks.']" },
            { why: "No text, no chunk", call: "add_chunk([], 'Refund policy', [''])", want: "[]" },
          ],
          hint: "In the lesson, we put the title and the heading on every chunk. The function gets both as `name`.",
        },
        {
          title: "Cut at the headings",
          say: "A line that starts with `## ` is a heading. It ends one chunk and starts the next. A heading such as “Stock” does not say which product. What must the name of the new chunk have before the heading?",
          code: "def split_by_heading(title, body):\n    chunks = []\n    name = title\n    lines = []\n    for line in body.split(\"\\n\"):\n        if line.startswith(\"## \"):\n            add_chunk(chunks, name, lines)\n            name = ___ + \" > \" + line[3:]\n            lines = []\n        else:\n            lines.append(line)\n    add_chunk(chunks, name, lines)\n    return chunks\n",
          fill: ["title"],
          python: [
            { code: "for line in body.split(\"\\n\"):", means: "`split` cuts the text at each line break. The lines under it run once for each line." },
            { code: "line.startswith(\"## \")", means: "This is true when the line begins with `## `, the mark of a heading. A text in Python stands in quotes." },
            { code: "line[3:]", means: "This is the line without its first 3 characters, so the heading without its marks. `+` puts it after `\" > \"`." },
          ],
          tests: [
            { why: "Without the title, nobody knows which lamp is sold out", call: "split_by_heading('SKU-4417', '## Stock\\nSold out.\\n\\n## Details\\nBlack lamp.')", want: "['SKU-4417 > Stock\\nSold out.', 'SKU-4417 > Details\\nBlack lamp.']" },
            { why: "Pages without any heading must not disappear", call: "split_by_heading('Error codes', '- E-442: used.')", want: "['Error codes\\n- E-442: used.']" },
          ],
          hint: "Think of the lamp page. Its name stands on every chunk, and the function gets it as `title`.",
        },
        {
          title: "Cut a long text",
          say: "A long section needs a second cut. This function takes a chunk of `size` words, and then moves its start forward. The next chunk repeats `overlap` words. How many words forward does the start move?",
          code: "def cut_long(words, size, overlap):\n    chunks = []\n    for start in range(0, len(words), ___):\n        chunks.append(words[start:start + size])\n        if start + size >= len(words):\n            break\n    return chunks\n",
          fill: ["size - overlap"],
          python: [
            { code: "for start in range(0, len(words), …):", means: "`start` is first 0. Each time, it goes forward by the third number in the brackets, as long as there are words left." },
            { code: "words[start:start + size]", means: "This is the part of the list from place `start`, with `size` words or fewer at the end. The first word has the place 0." },
            { code: "break", means: "This leaves the loop, because the last chunk has reached the end." },
          ],
          tests: [
            { why: "The text that you counted: 7 chunks", call: "len(cut_long(['word'] * 1000, 200, 50))", want: "7" },
            { why: "With half as overlap: 9 chunks", call: "len(cut_long(['word'] * 1000, 200, 100))", want: "9" },
            { why: "Each chunk starts with the last word of the one before", call: "cut_long(['a', 'b', 'c', 'd', 'e', 'f', 'g'], 4, 1)", want: "[['a', 'b', 'c', 'd'], ['d', 'e', 'f', 'g']]" },
          ],
          hint: "You counted this: with 200 words and an overlap of 50, each further chunk brings 150 new words.",
        },
      ],
      play: [
        "print([len(chunk) for chunk in cut_long([\"word\"] * 3000, 380, 95)])",
        "",
        "def cut_section(name, text, size, overlap):",
        "    chunks = cut_long(text.split(), size, overlap)",
        "    return [name + \"\\n\" + \" \".join(chunk) for chunk in chunks]",
        "",
        `text = ${JSON.stringify(opened.text)}`,
        "for chunk in cut_section(\"Refund policy > Opened items\", text, 12, 4):",
        "    print(chunk)",
      ].join("\n"),
      starter: "def split_by_heading(title, body):\n    # one chunk for each \"## \" heading, with the title and the heading on it\n    return []\n\ndef cut_long(words, size, overlap):\n    # chunks of at most size words, and each one repeats the last overlap words\n    return []\n",
      tests: [
        { why: "One chunk for each heading, and each keeps the title", call: "split_by_heading('SKU-4417', '## Stock\\nSold out.\\n\\n## Details\\nBlack lamp.')", want: "['SKU-4417 > Stock\\nSold out.', 'SKU-4417 > Details\\nBlack lamp.']" },
        { why: "Pages without any heading must not disappear", call: "split_by_heading('Error codes', '- E-442: used.')", want: "['Error codes\\n- E-442: used.']" },
        { why: "Text before the first heading stays, and an empty section makes no chunk", call: "split_by_heading('T', 'Hello.\\n## Empty\\n## Full\\nText.')", want: "['T\\nHello.', 'T > Full\\nText.']" },
        { why: "The text that you counted: 7 chunks", call: "len(cut_long(['word'] * 1000, 200, 50))", want: "7" },
        { why: "Each chunk starts with the last word of the one before", call: "cut_long(['a', 'b', 'c', 'd', 'e', 'f', 'g'], 4, 1)", want: "[['a', 'b', 'c', 'd'], ['d', 'e', 'f', 'g']]" },
        { why: "Without overlap, the last chunk can be short", call: "cut_long(['a', 'b', 'c', 'd', 'e'], 2, 0)", want: "[['a', 'b'], ['c', 'd'], ['e']]" },
      ],
      hints: [
        "Go through `body.split(\"\\n\")`. A line that starts with `\"## \"` ends one chunk and starts the next.",
        "Write a small function that saves the chunk that you have, and call it also after the last line.",
        "In `cut_long`, move the start by `size - overlap`. Stop when a chunk reaches the end.",
      ],
      solution: "def add_chunk(chunks, name, lines):\n    text = \"\\n\".join(lines).strip()\n    if text != \"\":\n        chunks.append(name + \"\\n\" + text)\n    return chunks\n\ndef split_by_heading(title, body):\n    chunks = []\n    name = title\n    lines = []\n    for line in body.split(\"\\n\"):\n        if line.startswith(\"## \"):\n            add_chunk(chunks, name, lines)\n            name = title + \" > \" + line[3:]\n            lines = []\n        else:\n            lines.append(line)\n    add_chunk(chunks, name, lines)\n    return chunks\n\ndef cut_long(words, size, overlap):\n    chunks = []\n    for start in range(0, len(words), size - overlap):\n        chunks.append(words[start:start + size])\n        if start + size >= len(words):\n            break\n    return chunks\n",
      then: [
        "`cut_section` cuts a long section, and puts its name on each chunk again. So the title and the heading stay on every chunk after the second cut.",
        "3,000 words become 11 chunks of at most 380 words, which is about 512 tokens. Each one repeats 95 words, a quarter. So the model can read each chunk to its end. Can you see why the last sentence of a long text is now safe?",
        "Words are only a stand-in for tokens, and codes and numbers take more tokens. So count the tokens of your real chunks. And never let the overlap be as large as the size, because then the start can’t move forward.",
      ],
    },
  ],
  links: [
    { title: "ChunkViz", from: "Greg Kamradt", url: "https://chunkviz.up.railway.app/", type: "Docs", length: "5 min", level: "Easy", why: "A tool that colours each chunk of a text. It counts characters, not tokens, and the page uses Google Analytics.", part: "Paste a text, and move “Chunk Size” and “Chunk Overlap”", ask: "With size 25 and no overlap, how many cuts fall inside a word?" },
    { title: "Evaluating Chunking Strategies for Retrieval", from: "Chroma", url: "https://www.trychroma.com/research/evaluating-chunking", type: "Article", length: "10 min", level: "Medium", why: "Measured sizes and overlaps. Overlap helps in one setup and not in another.", part: "The results, with their two tables", ask: "With the small model, which of the two ways to cut needs the overlap?" },
    { title: "Late Chunking", from: "Günther and others", url: "https://arxiv.org/abs/2409.04701", type: "Paper", length: "10 min", level: "Hard", why: "A way to read the whole text first and cut after, so that a chunk keeps its context.", part: "Section 1, with Figure 1 and Table 1", ask: "What can a chunk’s embedding hold in late chunking that it can’t when you cut first?" },
  ],
  sources: [
    { title: "Chunk documents", from: "Azure AI Search docs", url: "https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents", year: 2026, backs: "Start with 512 tokens and 25% overlap, cut at headings, and add the title to each chunk." },
    { title: "Develop a RAG solution: chunking phase", from: "Azure Architecture Center", url: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-chunking-phase", year: 2026, backs: "Chunks that are too small lose the sense, and the best cut depends on the documents." },
    { title: "Contextual Retrieval in AI Systems", from: "Anthropic", url: "https://www.anthropic.com/research/contextual-retrieval", year: 2024, backs: "A chunk alone may not say what it is about, so add that to the chunk." },
    { title: "EmbeddingGemma model card", from: "Google", url: "https://gemma.ai/models/embeddinggemma/model-card-v1/", year: 2026, backs: "An embedding model has a limit too. The model in our tests reads about 2,000 tokens." },
    { title: "EmbeddingGemma: Powerful and Lightweight Text Representations", from: "Google", url: "https://arxiv.org/abs/2509.20354", year: 2025, backs: "The model averages the vectors of all tokens into one." },
    { title: "Ollama API", from: "Ollama", url: "https://github.com/ollama/ollama/blob/main/docs/api.md", year: 2026, backs: "By default, a text that is too long loses its end. With “truncate” set to false, there is an error." },
  ],
};
