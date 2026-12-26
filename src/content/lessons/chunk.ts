import blind from "../../data/chunk-cuts.json";
import deep from "../../data/chunk-deep.json";
import { answered, data, rightScore, wordsSent } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const tiny = answered("tiny"), section = answered("section"), page = answered("page");
const longer = blind.cuts.find((c) => c.cut === "48 words" && !c.title)!.found;
const pieces = data.sets.tiny.chunks.filter((c) => c.page === "refund-policy").length;
const normal = data.pages.filter((p) => !p.id.startsWith("errors-")).length;
const lonely = data.sets.tiny.chunks.find((c) => c.page === "instalments" && c.text.startsWith("failures"))!.text;
const cut: NodeId[] = ["question", "pages", "cut", "search", "prompt", "model", "answer"];
const ride: NodeId[] = ["pages", "cut", "question", "search", "prompt", "model", "answer"];
const alone = deep.sections[0]!, mixed = deep.sections.at(-1)!;
const short = deep.long.find((r) => r.filler_words === 1000)!, long = deep.long.at(-1)!;
/** The most that the embedding model read of any text. */
const limit = long.tokens.toLocaleString("en-US");
/** The pages are ready first, and then the question comes. */
const stop = (at: NodeId): Pipe => ({ show: cut, focus: at, past: ride.slice(0, ride.indexOf(at)) });

export const chunk: Lesson = {
  id: "chunk", chapter: "search", title: "Chunking", line: "Cut pages into pieces that search can find", minutes: 26, question: "chunk",
  see: "How to cut pages into chunks, the parts that search works on, and what goes wrong with small and large ones.",
  builds: "A chunker in Python for headings and for long texts.",
  steps: [
    {
      id: "topics", kind: "show", title: "One page, many topics",
      keep: "Cut pages into chunks, so that each chunk has one topic and its own place on the map.",
      beats: [
        { say: "In the last lesson, each help page became a point on a map. The search takes the nearest points.\nBut what if one page has many topics?", pic: "The diagram of the assistant. The box “Help pages” is marked.", pipe: { show: ["question", "pages", "search", "prompt", "model", "answer"], focus: "pages" } },
        { say: "Take Deskly’s refund page. It has four parts, and each one answers another question.\nThe customer with the opened earbuds needs only one of them.", pic: "The page “Refund policy” with its four sections.", panel: scene("topics", 0) },
        { say: "The whole page gets only one place on the map.\nThis one point has to stand for all four topics, so it is not really close to any of them.", pic: "Four topics on a map. The page is one point in the middle, away from each of them.", panel: scene("topics", 1) },
        { say: "So we cut the page into its parts. A part like this is called a [[chunk]].\nThe search then works on chunks, and not on whole pages.", pic: "The page comes apart into four chunks.", panel: scene("topics", 2) },
        { say: "Now each chunk gets its own embedding, and so its own place on the map.\nThe query about the earbuds lands next to the chunk about opened items.", pic: "The one point splits into four, and each lands at its topic. The query stands next to “opened items”.", panel: scene("topics", 3) },
      ],
    },
    {
      id: "topics-ask", kind: "choice",
      ask: "A customer asks: “How fast do I get my money back?” What should search bring from the refund page?",
      options: ["The whole page", "The section “How the money comes back”", "Only the words “3 to 7 working days”"], ok: 1,
      miss: { 0: "Three of its four parts are about something else.", 2: "Three days until what? These words alone don’t say." },
      hint: "Take the smallest chunk that still answers the question by itself.",
      then: ["This section has the answer and nothing else. Its point on the map is close to queries about money."],
    },
    {
      id: "small", kind: "show", title: "Too small, and the meaning is gone",
      keep: "Very small chunks lose answers, because a cut takes a fact away from its subject.",
      beats: [
        { say: "Where do we cut? The easy way is to count words, which is called fixed-size chunking. A program can do that without reading.\nLet us try it on this page, and cut after every 12 words.", pic: "The page “Refund policy” before the cut.", panel: scene("shatter", 0) },
        { say: `Now we have ${pieces} chunks. But look at where the cuts fall.\nMany of them are in the middle of a sentence.`, pic: `The page falls apart into ${pieces} small chunks.`, panel: scene("shatter", 1) },
        { say: "Here is the rule for the earbuds again. One chunk names the earbuds, and the next one says “14 days”.\nNo chunk says both.", pic: "Two neighbouring chunks stand out. One has “earbuds”, and the other has “14 days”.", panel: scene("shatter", 2) },
        { say: "If the search brings the first chunk, the model does not learn the time.\nIf it brings the second one, the model reads “14 days”, but not for which product.", pic: "The same two chunks stand out.", panel: scene("shatter", 2) },
        { say: `Is this a real problem? We asked ${tiny.n} questions, and looked at the top 3 chunks for each.\nWith the small chunks, only ${tiny.hits} times the answer was in there.`, pic: `A row of marks: ${tiny.hits} of ${tiny.n} are right.`, panel: scene("shatter", 3) },
        { say: `So 12 words are too few. With 48 words in each chunk, the answer was there ${longer} times, and with one chunk for each section ${section.hits} times.\nWe take the sections, because each one has one topic and a heading.`, pic: `Two more rows of marks: ${longer} of ${section.n} with 48 words, and ${section.hits} of ${section.n} with sections.`, panel: scene("shatter", 4) },
      ],
    },
    {
      id: "small-ask", kind: "choice",
      teach: ["Here is one of the small chunks, exactly as search sees it."],
      ask: "A customer asks: “What if my monthly payment fails?” Why is this chunk hard to find?",
      options: ["It uses other words than the question", "It does not say what it is about", "It is about something else"], ok: 1,
      miss: { 0: "Other words are fine, when the meaning is clear. Here it is not.", 2: "It is the right place. But you only know this if you read the chunk before it." },
      hint: "Read the chunk alone. Which plan? Which failures?",
      then: ["Alone, this chunk could be about anything."],
      panel: { p: "piece", label: "One chunk", text: lonely },
      panelAfter: { p: "piece", label: "With the words before it", text: `If a payment fails: We try again after three days. After two ${lonely}` },
    },
    {
      id: "large", kind: "show", title: "Too large, and the topics mix",
      keep: "Large chunks send extra text, and one point can’t stand for many topics.",
      beats: [
        { say: `Small chunks lose the meaning. So why don’t we just keep the whole pages?\nDeskly’s pages are short, and with whole pages the answer was there ${page.hits} times too.`, pic: `Two rows of marks: sections with ${section.hits} of ${section.n}, and whole pages with ${page.hits} of ${page.n}.`, panel: scene("large", 0) },
        { say: `But look at how much text goes to the model. Three sections have about ${wordsSent("section")} words, and three whole pages have ${wordsSent("page")}.\nWe pay for all of it, and most of it does not help.`, pic: `Two bars: ${wordsSent("section")} words for three sections, and ${wordsSent("page")} words for three whole pages.`, panel: scene("large", 1) },
        { say: `A long text has one more problem: it is hard to find. To see this, we made one long text from ${normal} pages.\nThe right section scores ${rightScore("section").toFixed(2)}, and the long text only ${rightScore("joined").toFixed(2)}. So it is further away.`, pic: "Two lines from the query. The one to the right section is short, and the one to the long text is much longer.", panel: scene("large", 2) },
        { say: "You can see why with a handbook of 50 pages.\nEven if a model could read all of it, its one point would stand for holidays, laptops, salaries and more. So it is in the middle, close to none of them.", pic: "Eight topics in a circle. The point for the whole handbook is in the middle, far from all of them.", panel: scene("large", 3) },
      ],
    },
    {
      id: "large-ask", kind: "choice",
      ask: "A bank has one file of 80 pages with all its rules. Each search returns this whole file. What is wrong?",
      options: ["The file is too long for any language model to read", "The whole file has only one point, for all its topics", "Nothing, because the answer is always inside the file"], ok: 1,
      miss: { 0: "Many language models can read 80 pages. But you pay for all of them with every question.", 2: "It is inside, but between 79 other pages. And with more files, search could not tell which one fits." },
      hint: "Think of the point in the middle, and of the tokens that you pay for.",
      then: ["Every question finds the same file, so search does no work. And the model must read 80 pages each time."],
    },
    {
      id: "headings", kind: "show", title: "Cut at the headings, and add the title",
      keep: "Cut at headings, put the title on every chunk, and test the chunk size on real questions.",
      beats: [
        { say: "So a good chunk holds one topic. But how do we know where a topic ends?\nThe writer of the page has already told us, with a heading for each section. So we cut there.", pic: "The refund page in four chunks. Each chunk starts with its heading.", panel: scene("stamp", 0) },
        { say: "One problem is left. Read this chunk alone, as the search does.\nSix weeks is a clear answer. But for which product?", pic: "One chunk: “We expect the next stock in six weeks.”", panel: scene("stamp", 1) },
        { say: "The name was in the title of the page, and the cut left it behind.\nSo we put the title and the heading on every chunk. Now the search and the model know the product.", pic: "The title “SKU-4417 desk lamp, black” is stamped on the chunk.", panel: scene("stamp", 2) },
        { say: "The title and the heading are [[metadata]] of the chunk: facts that are stored with it.\nWe also write them into its text, so that its embedding holds them.", pic: "The same chunk, with its title on it.", panel: scene("stamp", 2) },
        { say: "Some texts have no headings at all. Then a cut can separate two sentences that belong together.\nLook at the second chunk: a stronger what?", pic: "Two chunks. The second one starts with “A stronger one damages the lamp.”", panel: scene("stamp", 3) },
        { say: "Here it helps when each chunk repeats the end of the one before. This is called [[overlap]].\nIt costs a little extra text, but now the second chunk makes sense.", pic: "The last sentence of the first chunk now also starts the second one.", panel: scene("stamp", 4) },
        { say: "And if one section is very long? Then we cut it again, between two paragraphs.\nHow long a chunk may be is called the chunk size. A good one to start with is about 500 tokens, about 380 words.", pic: "Three chunks with different lengths. The one in the middle has 512 tokens and is marked.", panel: scene("stamp", 5) },
        { say: "But no chunk size is the best for all texts. So we try a smaller and a larger one too, with real questions.\nThen we keep the size that finds the most answers.", pic: "Now all three chunks are marked: 256, 512 and 1,024 tokens.", panel: scene("stamp", 6) },
      ],
    },
    {
      id: "headings-ask", kind: "choice",
      ask: "You get 2,000 contracts. Each one has numbered clauses, such as “7.2 Late delivery”. How do you cut them?",
      options: ["After every 500 words, the same for all files", "At each clause, with its name and number on it", "Not at all, so that each contract stays complete"], ok: 1,
      miss: { 0: "Many cuts would fall in the middle of a clause.", 2: "One contract has many topics, like the handbook with 50 pages." },
      hint: "Where did the writer already split the text?",
      then: ["People ask about a clause, so a clause is a good chunk. Its name and number are its metadata, and they say where it comes from. Then test your cut on real questions, as we did."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Good chunks are cut once, before the first question comes.",
      beats: [
        { say: "This time we start at the help pages, because they are ready before the first question comes.", pic: "The box “Help pages” is marked.", pipe: stop("pages"), panel: { p: "stop", lines: [`${data.pages.length} help pages`] } },
        { say: "We cut them at their headings, once. Each chunk gets the title of its page, and then its embedding.", pic: "The box “Cut into chunks” is marked, with one chunk and its title.", pipe: stop("cut"), panel: { p: "stop", title: `One of ${data.sets.section.chunks.length} chunks`, lines: ["Refund policy › Opened items"] } },
        { say: "Then a customer asks something.", pic: "The box “Question” is marked, with the question about the earbuds.", pipe: stop("question"), panel: { p: "stop", lines: ["“I opened the earbuds. How many days do I have?”"] } },
        { say: "The search takes the top chunks. The one about opened items is there, without the rest of its page.", pic: "The box “Search” is marked, with the chunk “Opened items”.", pipe: stop("search"), panel: { p: "stop", title: "A top chunk", lines: ["Refund policy › Opened items"] } },
        { say: `The top 3 chunks go into the prompt. On average, that is only about ${wordsSent("section")} words.`, pic: "The box “Prompt” is marked. It holds three chunks and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: ["Three chunks", "“I opened the earbuds …”"] } },
        { say: `The model reads these three chunks. With three whole pages, it would be about ${wordsSent("page")} words.`, pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads three chunks and the question"] } },
        { say: "The answer has the right number, and the chunk still knows which product it is for.", pic: "The box “Answer” is marked, with the finished answer.", pipe: stop("answer"), panel: { p: "stop", lines: ["“You have 14 days, because the earbuds are open.”"] } },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You can cut a page into chunks that search can find, and you know what a bad cut does.\nNext, you calculate why one point can’t hold many topics, find a cut that nobody reports, and build the chunker.",
    },
    {
      id: "blur", kind: "show", title: "One vector for a whole page",
      keep: "Our model makes one vector for each token, and averages them into one embedding for the whole text.",
      beats: [
        { say: "The easiest way is no cut at all: one [[embedding]] for each page. But we saw that its point is close to no topic.\nWhy? The answer is in how the model makes its vectors.", pic: "A whole page goes into the embedding model, and one vector comes out.", panel: scene("blur", 0) },
        { say: "The model reads the page as [[token|tokens]]: short words, or parts of words. It makes one vector for each token.\nThe words around a token change its vector too.", pic: "The page falls into tokens, and each token gets its own short vector.", panel: scene("blur", 1) },
        { say: "But search wants one vector for the whole page, not hundreds. So the model takes their average, called mean pooling.\nIn each dimension, it adds the numbers, and divides by the number of vectors.", pic: "The numbers in the first dimension of all vectors run together into one number. The other dimensions follow.", panel: scene("blur", 2) },
        { say: "The model then changes this average a little more, and we leave that step out.\nWhat matters here: all topics of the page are now mixed in the same dimensions.", pic: "One vector is left for the whole page, with the colours of all its topics mixed.", panel: scene("blur", 3) },
      ],
    },
    {
      id: "average", kind: "show", title: "A page with four topics",
      keep: "An average of four different topics is not the vector of any one of them.",
      beats: [
        { say: "What does an average do to a topic? We try it with numbers that we made up. Here, each topic has its own dimension.\nRefunds are [4,\u00a00,\u00a00,\u00a00], and delivery is [0,\u00a04,\u00a00,\u00a00].", pic: "Two vectors, one for refunds and one for delivery. Each has a 4 in another dimension.", panel: scene("average", 0) },
        { say: "Gift cards and stock take the third and the fourth dimension. Now one page holds all four topics.\nIn the first dimension, its average is 4\u00a0+\u00a00\u00a0+\u00a00\u00a0+\u00a00, divided by 4. So the page is [1,\u00a01,\u00a01,\u00a01].", pic: "Four vectors stand under each other. Each dimension is added and divided by 4, and the page gets 1, 1, 1, 1.", panel: scene("average", 1) },
        { say: "A customer asks about refunds. Pretend that the query is [4,\u00a00,\u00a00,\u00a00] too.\nThe refund chunk alone has the same vector, so its [[cosine|cosine similarity]] is 1, the highest score.", pic: "The query and the refund chunk have the same vector. Their score is 1.", panel: scene("average", 2) },
        { say: "Now work out the score of the whole page. Take the [[dot-product|dot product]], and divide it by both lengths.\nFor a length, multiply each number by itself, add the results, and take the square root.", pic: "The query and the page stand under each other. The score is still missing.", panel: scene("average", 3) },
      ],
    },
    {
      id: "average-ask", kind: "number",
      ask: "The query is [4,\u00a00,\u00a00,\u00a00], and the page is [1,\u00a01,\u00a01,\u00a01]. What is the cosine similarity?",
      value: 0.5, tolerance: 0.001,
      hint: "Only the first place adds to the dot product. The length of the page is the square root of 1\u00a0+\u00a01\u00a0+\u00a01\u00a0+\u00a01.",
      then: ["The score is 4\u00a0÷\u00a0(4\u00a0×\u00a02)\u00a0=\u00a00.5. The refund chunk alone gets 1, so inside a page with three other topics it gets only half of that."],
      panelAfter: scene("average", 4),
    },
    {
      id: "dilute", kind: "show", title: "More topics, lower score",
      keep: "The more sections one chunk holds, the lower its score for a query about one of them, on average.",
      beats: [
        { say: "There is a rule behind your result. With two topics, the page is [2,\u00a02,\u00a00,\u00a00], and the score is 0.71. With four, it is 0.5.\nFor n topics, it is 1 ÷ √n.", pic: "The formula 1 ÷ √n. Under it, for four topics: 1\u00a0÷\u00a02\u00a0=\u00a00.5.", panel: scene("dilute", 0) },
        { say: "A real model is not so tidy. Its topics have no dimensions of their own, and the average is not its last step.\nSo does the score really fall? We measured it.", pic: "The made-up vectors leave. Sections of the real help pages stand ready.", panel: scene("dilute", 1) },
        { say: `We asked our ${deep.questions} questions again. For each one, we put the right section into one chunk with other sections, picked at random.\nAlone it scores ${alone.cos.toFixed(2)} on average, with ${mixed.sections - 1} others ${mixed.cos.toFixed(2)}.`, pic: `The average score falls step by step, from ${alone.cos.toFixed(2)} for one section to ${mixed.cos.toFixed(2)} for ${mixed.sections}.`, panel: scene("dilute", 2) },
        { say: `So the fall is real, but smaller than in our rule. And the chunk gets harder to find.\nAlone, it was in the top 3 for ${alone.top3} of ${deep.questions} questions, and with the others for ${mixed.top3}. This is a small test.`, pic: `Two rows of marks: ${alone.top3} of ${deep.questions} questions find the section alone, and ${mixed.top3} find the long chunk.`, panel: scene("dilute", 3) },
      ],
    },
    {
      id: "dilute-ask", kind: "choice",
      ask: "To save space, a teammate joins eight answers from a list of common questions into one chunk. What do you expect for a question about one of them?",
      options: ["The same score, because the answer is still in the chunk", "A lower score, so other chunks can pass it", "A higher score, because the chunk has more words"], ok: 1,
      miss: { 0: "The words are there, but the one point now stands for eight topics.", 2: "More words about other things pull the point away from this question." },
      hint: "How many topics does the one vector of this chunk have to hold?",
      then: ["Each answer adds its own topic to the average. In our test, more sections in one chunk gave a lower score on average."],
    },
    {
      id: "repeat", kind: "show", title: "What overlap costs",
      keep: "With overlap, there are more chunks, and the same text is saved more than once.",
      beats: [
        { say: "Cutting has a price too, when the chunks [[overlap]]. We can count it.\nTake a made-up text of 1,000 words, and chunks of 200 words. Without overlap, that makes 5 chunks.", pic: "A long bar of 1,000 words, cut into 5 chunks of 200 words.", panel: scene("repeat", 0) },
        { say: "Now each chunk repeats the last 50 words of the one before. The first chunk ends at word 200.\nThe second one brings only 150 new words, so it ends at word 350.", pic: "The second chunk starts inside the first one, and ends at word 350.", panel: scene("repeat", 1) },
        { say: "We go on in steps of 150, until we reach word 1,000. That takes 7 chunks, and the last one is short.\nTogether they hold 1,300 words, so 300 words are saved twice.", pic: "Seven chunks cover the bar, and the parts that two chunks share are marked.", panel: scene("repeat", 2) },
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
        { say: "Now a case that surprised us. We made a long text of 3,000 words from our help pages.\nAt its very end, we put one more sentence about opened earbuds.", pic: "A very long text, shown as many lines. Its new last sentence is marked.", panel: scene("unread", 0) },
        { say: `The sentence says: “${deep.fact}”\nThen we asked: “${deep.question}”`, pic: "The last sentence, and next to it the question.", panel: scene("unread", 1) },
        { say: "The refund page is one of these pages. So the rule for earbuds is already in the long text, further up.\nWe test only one thing: what the last sentence adds.", pic: "A line near the start of the long text is marked too. It holds the rule about earbuds from the refund page.", panel: scene("unread", 2) },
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
        { say: `Why does nothing change? Our model reads at most ${limit} tokens, and our long text has more.\nSo it truncated the text: it cut off the end, and never saw our last sentence.`, pic: `The long text has a line at ${limit} tokens. All that comes after it is pale, with the last sentence.`, panel: scene("unread", 3) },
        { say: "And nothing told us. The program that runs the model truncates by default.\nYou get a vector, as always, and no error message. Only the count of tokens in the reply shows it: it stops at the limit.", pic: "A vector comes out, and it looks like any other.", panel: scene("unread", 4) },
        { say: `We tried the same with 1,000 words, which the model can read to the end. There the sentence counts.\nThe score is ${short.q_end.toFixed(2)} with it, and ${short.q_without.toFixed(2)} without it.`, pic: "A shorter text fits under the line. With and without its last sentence, the two scores differ.", panel: scene("unread", 5) },
        { say: "So count the tokens of a text before you embed it. A long text must be split into chunks that fit.\nOur model runs in a program called Ollama. Its setting “truncate” cuts off the end. Set it to false, and you get an error.", pic: "The setting truncate is set to false, and an error message says that the text is too long.", panel: scene("unread", 6) },
      ],
    },
    {
      id: "unread-ask", kind: "choice",
      ask: "A teammate saves each manual of 40 pages as one chunk. Questions about the first page work, questions about the last chapter never do, and there is no error. What do you check first?",
      options: ["How many tokens the embedding model reads", "Whether the language model can read 40 pages", "Whether the last chapter has a clear heading"], ok: 0,
      miss: { 1: "The search does not find the manual for these questions, so the language model never gets it.", 2: "A heading helps only when the model reads it." },
      hint: "What can happen to the end of a long text?",
      then: ["A manual of 40 pages has many more tokens than our model reads, so the last chapter may not be in its vector at all. Cut it into chunks that fit."],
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
      play: "print([len(chunk) for chunk in cut_long([\"word\"] * 3000, 380, 95)])",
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
        "3,000 words become 11 chunks of at most 380 words, which is about 500 tokens. So the model can read each chunk to its end. Can you see why the last sentence of a long text is now safe?",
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
