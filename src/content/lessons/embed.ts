import { OWN_SEARCH } from "./embed-own";
import model from "../../data/model.json";
import opposites from "../../data/opposites.json";
import { data, placeOf, rank, titleOf, tokens } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const parcel = 0, app = 2, parts = 3, lamp = 5;
const size = model.vector.size;
const right = rank("meaning", parcel)[0]!;
const second = rank("meaning", parcel)[1]!;
const sizePage = data.pages.find((p) => p.id === "parcel-size")!;
const count = tokens(`${sizePage.title} ${sizePage.body}`).filter((t) => t === "parcel").length;
const lampSet = opposites.sets.find((s) => s.text.startsWith("The lamp"))!;
const closer = opposites.sets.filter((s) => s.toOpposite > s.toSame).length, tried = opposites.sets.length;
const PLACES = ["first", "second", "third", "fourth", "fifth"];
const base: NodeId[] = ["question", "pages", "search", "prompt", "model", "answer"];
const ride: NodeId[] = ["question", "search", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: base, focus: at, past: ride.slice(0, ride.indexOf(at)) });

/** Questions with numbers in public/data/vectors.json. */
const STORED = ["My lamp stopped working after a year", "My parcel never showed up", "Can I get my cash back?", "The app keeps logging me out", "How do I pay in parts?", "Do you ship to Nepal?", "Can I change an RX-7?", "Is SKU-4471 in stock?"];
const ask = (question: string) => `print(search(${JSON.stringify(question)}, 5))`;

export const embed: Lesson = {
  id: "embed", chapter: "search", title: "Embeddings and vector search", line: "Find text with a similar meaning", minutes: 27, question: "embed",
  see: "How a computer compares the meaning of two texts, where its score comes from, and when this score misleads you.",
  builds: "A small search in Python that finds the closest help page with real embeddings.",
  steps: [
    {
      id: "words", kind: "show", title: "The right page uses other words",
      keep: "Keyword search misses pages that say the same thing in other words.",
      beats: [
        { say: "Our assistant first searches for a help page. Then the model writes the answer from it.\nIn this lesson, we look inside the search.", pic: "The diagram of the assistant. The box “Search” is marked.", pipe: { show: base, focus: "search" } },
        { say: "A customer writes to us that a parcel never showed up.\nOne of our help pages has the answer. But how does the search know which one?", pic: "The question “My parcel never showed up”.", panel: scene("words", 0) },
        { say: `The simplest search looks for the same words: [[keyword|keyword search]].\nThe page “Parcel size limits” has the word “parcel” ${count} times, so this search puts it first.`, pic: "The page “Parcel size limits”. Each “parcel” lights up.", panel: scene("words", 1) },
        { say: "But this customer does not ask how large a parcel can be.\nThey need another page: “Lost deliveries”. It says what to do when an order does not arrive.", pic: "The page “Lost deliveries” takes the place of the other one.", panel: scene("words", 2) },
        { say: "Now look for the word “parcel” on this page. It is not there. The page says “order” and “courier”.\nSo keyword search can’t find it.", pic: "On the page “Lost deliveries”, the words “order” and “courier” get a dashed frame. The word “parcel” is nowhere.", panel: scene("words", 3) },
      ],
    },
    {
      id: "words-ask", kind: "choice",
      teach: ["Deskly has a page “Instalment plans”: you can split a price into monthly payments. It also has a page “Spare parts”."],
      ask: "“How do I pay in parts?” Which page does keyword search put first?",
      options: ["Instalment plans", titleOf[rank("keyword", parts)[0]!.page]!, "Lost deliveries"], ok: 1,
      miss: { 0: "This is the page that the customer needs. But it does not contain the word “parts”.", 2: "This page has neither “pay” nor “parts”." },
      hint: "Keyword search does not know what the customer means. It only compares words.",
      then: ["“Parts” is in the question and on the page “Spare parts”, so keyword search takes it. The customer wants to split a price, not to buy a screw."],
    },
    {
      id: "map", kind: "show", title: "A text becomes a place on a map",
      keep: "An embedding is a vector that stands for a meaning. Similar meanings land close together.",
      beats: [
        { say: "So we need a search that compares the meaning, and not the words.\nFor this, there is another kind of AI model. It does not write. It only reads.", pic: "The page “Lost deliveries” goes into a box with the name “Embedding model”.", panel: scene("numbers", 0) },
        { say: "It reads a text and gives back a list of numbers.\nThis list is called an [[embedding]], so the model has the name “embedding model”. As a list of numbers, it is a [[vector|vector]].", pic: "Numbers come out of the model, one after another.", panel: scene("numbers", 1) },
        { say: `Our model always gives ${size} numbers, for a short text and for a long one. Each number is one [[dimension]] of the vector.\nWe can’t read a meaning in a single one. But all of them together stand for the meaning of the text.`, pic: `The vector stands in a row, and the end of the row says that it has ${size} dimensions.`, panel: scene("numbers", 1) },
        { say: `What can we do with such a vector? Think of a map. There, two numbers are enough to find a place.\nOur ${size} dimensions work the same way. They give each text its own place.`, pic: "One point on an empty map, with the name “Lost deliveries”.", panel: scene("space", 0) },
        { say: "But how does the model know which place is right? It learned this in its training.\nIt saw many pairs of texts that belong together. Each time, it moved the two a little closer.", pic: "Two points move closer together: “Where is my package?” and “My order has not arrived”.", panel: scene("pairs", 1, true) },
        { say: "And it moved texts apart that do not belong together.\nAfter very many pairs, texts with a similar meaning stand close to each other.", pic: "A third point, “How do I change my password?”, moves away from the two.", panel: scene("pairs", 2) },
        { say: "Now this model embeds all our help pages: it gives each one its embedding, and so its place on the map.\nWe do this once and save the vectors.", pic: "All help pages land on the map as points.", panel: scene("space", 1) },
        { say: "Look at the three lamp pages. They stand in the same corner, because they say almost the same.\nThis is the whole idea: a similar meaning is a place close by.", pic: "The three lamp pages get their names. They are neighbours.", panel: scene("space", 2) },
      ],
    },
    {
      id: "map-ask", kind: "pick-page", page: rank("meaning", app)[0]!.page,
      ask: "A customer writes: “The app keeps logging me out.” Click the page where this question will land.",
      hint: "Forget the words. What went wrong for this customer?",
      then: ["To be logged out means that the session ended. The question says it with other words."],
      panel: { p: "map" }, panelAfter: { p: "map", q: app },
    },
    {
      id: "closest", kind: "show", title: "The question lands on the same map",
      keep: "Vector search takes the nearest neighbours of the query. The score is cosine similarity.",
      beats: [
        { say: "Here is our map again. Each point is one help page.\nNow we go back to the lost parcel. Which page helps this customer?", pic: "The map with all help pages.", panel: scene("space", 3) },
        { say: "This time, we don’t compare the words. We compare the meaning. The text that a search looks for is called the [[query]].\nHere, the query is the customer’s question. We give it to the same model that read the pages.", pic: "The query “My parcel never showed up” goes to the embedding model.", panel: scene("space", 4) },
        { say: `The query became a vector too, with ${size} dimensions, the same as every page.\nA vector is a place, so now the query is a point on the map.`, pic: "The query comes out of the model and lands on the map.", panel: scene("space", 5) },
        { say: "To find the closest page, we measure from the query.\nNow each page stands at its real distance. The shorter the way, the closer the meaning.", pic: "The points move. The query stands at one side, and each page stands at its measured distance from it.", panel: scene("space", 6) },
        { say: `The closest page is “${titleOf[right.page]}”: the [[nearest-neighbour|nearest neighbour]] of our query. It is the page that this customer needs.\nAnd the word “parcel” is nowhere on it.`, pic: "A line runs from the query to the closest page, “Lost deliveries”.", panel: scene("space", 7) },
        { say: "This kind of search has a name: [[vector|vector search]]. It finds the nearest neighbours of a query.\nA [[vector-database|vector database]] is made for this. It stores each vector with its text, and finds the nearest ones.", pic: "The same picture. The line still joins the query and “Lost deliveries”.", panel: scene("space", 7) },
        { say: `The search writes the distance as a score, called [[cosine|cosine similarity]].\nThe highest score is 1. That would be right at the query. “${titleOf[right.page]}” gets ${right.score.toFixed(2)}.`, pic: `A scale from 1 to 0 appears. “Lost deliveries” has ${right.score.toFixed(2)}.`, panel: scene("space", 8) },
        { say: `Is ${right.score.toFixed(2)} bad, because it is only about half? No. A score is not a grade.\nLook at the next page. It gets only ${second.score.toFixed(2)}, so “${titleOf[right.page]}” is far ahead.`, pic: `A second line runs to “${titleOf[second.page]}”, which is further away, with ${second.score.toFixed(2)}.`, panel: scene("space", 9) },
      ],
    },
    {
      id: "closest-ask", kind: "order",
      ask: "Put the steps of vector search in order.",
      items: ["Embed every page, and save the vectors", "A customer asks a question", "Embed that question, the query, with the same model", "Take the pages with the highest score"],
      hint: "The pages are ready before the first customer arrives.",
      then: ["The pages are embedded once, long before a customer asks. After that, only the new query needs an embedding."],
    },
    {
      id: "limit", kind: "show", title: "The nearest page can be wrong",
      keep: "The top result has the same topic. It does not always have the answer.",
      beats: [
        { say: "Another customer has a lamp that stopped working after a year. A search gives back the k best matches, its [[top-results|top-k results]].\nHere, the top 3 are all lamp pages. That makes sense, because the query is about a lamp.", pic: "Lines run from the query to three lamp pages.", panel: scene("space", 10, true) },
        { say: `But this customer needs the page “${titleOf[data.questions[lamp]!.page]}”, and it is only in ${PLACES[placeOf("meaning", lamp) - 1]} place.\nSo the top result has the same topic. It does not always have the answer.`, pic: "The line to the guarantee page is longer than the ones to the lamps.", panel: scene("space", 11) },
        { say: "Now try it yourself. Choose a query, and look at its nearest page.\nFind one where the top result is not the right page.", pic: "A list with queries, and the pages at their distance from the chosen one.", panel: { p: "try", q: 4 } },
      ],
    },
    {
      id: "models", kind: "show", title: "Each model draws its own map",
      keep: "Queries and pages must use the same embedding model.",
      beats: [
        { say: "Here is a small map again. One model made the vectors of the pages and of the query.\nSo the parcel query stands next to “Lost deliveries”, where it belongs.", pic: "Six pages and the parcel query. A line joins the query and “Lost deliveries”.", panel: scene("models", 0) },
        { say: "Some day a better embedding model comes out, and we use it for the new queries. The pages keep their old vectors.\nNow the query lands next to “Session problems”. That page can’t help.", pic: "The query moves to the other side of the map. Its nearest page is “Session problems”.", panel: scene("models", 1) },
        { say: "Nothing is wrong with the new model. But each model draws its own map, and the same text has another place on each one.\nA place on the new map says nothing on the old one.", pic: "The same picture. The query uses the new model, and the pages use the old one.", panel: scene("models", 1) },
        { say: "So every page needs a new embedding too, from the new model.\nNow both sides use the same map, and the nearest page is “Lost deliveries” again.", pic: "All pages move to new places. “Lost deliveries” now stands next to the query.", panel: scene("models", 2) },
        { say: "This is also the order for a real change. First embed every page with the new model.\nThen switch the pages and the queries together.", pic: "The same picture. The pages and the query both use the new model.", panel: scene("models", 2) },
      ],
    },
    {
      id: "models-ask", kind: "choice",
      ask: "A colleague adds 100 new pages with a newer embedding model. The old pages and the queries keep the old model. What happens?",
      options: ["The new pages are found more often, because the model is better", "The new pages stand at wrong places, and are hard to find", "Nothing changes, until the queries use the newer model too"], ok: 1,
      miss: { 0: "A better model does not help when its vectors belong to another map.", 2: "The new pages are in the search already, with vectors that do not fit the old ones." },
      hint: "Which map do the new pages belong to, and which map does the query use?",
      then: ["If both models give vectors with the same number of dimensions, no error message comes. So save the model’s name next to each vector."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Meaning becomes a place, and vector search takes the nearest neighbours.",
      beats: [
        { say: "Let us follow the parcel question through the whole assistant.", pic: "The box “Question” is marked, with the text “My parcel never showed up”.", pipe: stop("question"), panel: { p: "stop", lines: ["“My parcel never showed up”"] } },
        { say: "The question is embedded as the query, and the search takes the top results. The vectors of the pages were ready before.", pic: "The box “Search” is marked, with the two top results.", pipe: stop("search"), panel: { p: "stop", title: "The top results", lines: [`${titleOf[right.page]}, ${right.score.toFixed(2)}`, `${titleOf[second.page]}, ${second.score.toFixed(2)}`] } },
        { say: "The page goes into the prompt, next to the question.", pic: "The box “Prompt” is marked. It holds the page and the question.", pipe: stop("prompt"), panel: { p: "stop", title: titleOf[right.page]!, lines: ["Wait two working days after the expected date …", "“My parcel never showed up”"] } },
        { say: "The model reads both. It takes the facts from the page and writes.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads the page and the question"] } },
        { say: "The customer gets the right help, although the page never says “parcel”.", pic: "The box “Answer” is marked, with the finished answer.", pipe: stop("answer"), panel: { p: "stop", lines: ["“Wait two working days, then tell us from the Orders page.”"] } },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You know what an embedding is, and how search uses it.\nNext, you calculate the score by hand, see how the model learned its numbers, and build the search yourself.",
    },
    {
      id: "together", kind: "show", title: "Why not read both texts together?",
      keep: "A model that reads two texts together compares them well, but it must read every pair.",
      beats: [
        { say: "Why do we need these vectors at all? There is a way without them.\nWe could give a model two texts together, and ask how alike they are.", pic: "Two texts go into one model together. One score comes out.", panel: scene("together", 0) },
        { say: "This often works better, because the model sees both texts at the same time.\nBut it keeps nothing for later. For each new query, it must read every page again.", pic: "A second query comes, and all pages go into the model again.", panel: scene("together", 1) },
        { say: "Now think of a larger task. You have 10,000 sentences, and you want to find the two that are most alike.\nThe model must read every pair: the first with the second, the first with the third, and so on.", pic: "A few sentences as points. Lines join each one with all the others.", panel: scene("together", 2) },
      ],
    },
    {
      id: "together-ask", kind: "choice", guess: true,
      ask: "How many pairs can you make from 10,000 sentences?",
      options: ["About 20,000", "About 1 million", "About 50 million"], ok: 2, miss: {},
      hint: "Each sentence can stand with 9,999 others.",
      then: ["10,000\u00a0×\u00a09,999 is about 100 million. But this counts each pair twice, so we take half: 49,995,000."],
    },
    {
      id: "once", kind: "show", title: "Read each text only once",
      keep: "With embeddings, the slow part happens once for each text. Comparing vectors is fast.",
      beats: [
        { say: "In 2019, two researchers described this problem. With the model of that time, all these pairs took about 65 hours.\nSo they built a model that reads each sentence alone, and only once.", pic: "A long bar: 65 hours for 50 million pairs.", panel: scene("once", 0) },
        { say: "This model gives each sentence its own embedding. That took about 5 seconds for all 10,000.\nThen a computer compared the vectors of all pairs, in about a hundredth of a second.", pic: "Under the long bar stands a very short one: 5 seconds for 10,000 sentences.", panel: scene("once", 1) },
        { say: "This is why we use embeddings. Reading is slow, so we do it once for each page and save the result.\nWhen a query comes, only the query is read. The rest is arithmetic.", pic: "The pages with their saved vectors. Only the query goes into the model.", panel: scene("once", 2) },
      ],
    },
    {
      id: "sum", kind: "show", title: "Compare two lists of numbers",
      keep: "The dot product: multiply the numbers at the same place, and add the results.",
      beats: [
        { say: `So how does this arithmetic work? Our real vectors have ${size} dimensions, too many to look at.\nLet us make up two short vectors, with only two dimensions each.`, pic: "Two vectors: the query is 4 and 3, and a page is 3 and 4.", panel: scene("arrows", 0) },
        { say: "Two numbers are a place on a grid. We draw an arrow from the corner to each place.\nThese two arrows point nearly the same way, so the texts should be alike. But how alike?", pic: "A grid with two arrows: the query to 4, 3 and the page to 3, 4.", panel: scene("arrows", 1) },
        { say: "First, we multiply the numbers that stand at the same place: 4\u00a0×\u00a03 and 3\u00a0×\u00a04.\nThen we add the two results.", pic: "The numbers of the two vectors meet in pairs. 4 times 3 is 12, and 3 times 4 is 12. Together, they are 24.", panel: scene("arrows", 2) },
        { say: "The result is 24. It is called the [[dot-product|dot product]].\nIt gets large when both vectors have large numbers at the same places.", pic: "The same sum, with its name.", panel: scene("arrows", 3) },
      ],
    },
    {
      id: "sum-ask", kind: "number",
      ask: "Here is another page: [0,\u00a05]. What is its dot product with the query [4,\u00a03]?",
      value: 15, tolerance: 0,
      hint: "Multiply 4 by 0, and 3 by 5. Then add.",
      then: ["4\u00a0×\u00a00\u00a0=\u00a00, and 3\u00a0×\u00a05\u00a0=\u00a015. Together, that is 15. The first page had 24, so it fits the query better."],
    },
    {
      id: "length", kind: "show", title: "Only the direction counts",
      keep: "Cosine similarity is the dot product, divided by both lengths. So only the direction counts.",
      beats: [
        { say: "But the dot product alone can mislead us. Here is a page with the numbers [6,\u00a08].\nIts arrow points the same way as the one of [3,\u00a04], but it is twice as long.", pic: "A third arrow lies on the arrow of the first page and goes twice as far.", panel: scene("arrows", 4) },
        { say: "Its dot product is 48, twice as much. So this page looks twice as good.\nBut the direction stands for the meaning, and the direction is the same.", pic: "The two dot products: 24 for the short arrow, and 48 for the long one.", panel: scene("arrows", 5) },
        { say: "So we take the length out. How long is an arrow?\nMultiply each number by itself, add them, and take the square root. For [4,\u00a03], this gives 5.", pic: "The arrow of the query with its length: the square root of 16 plus 9 is 5.", panel: scene("arrows", 6) },
        { say: "Now we divide each dot product by the lengths of both arrows.\nFor the short page, that is 24\u00a0÷\u00a0(5\u00a0×\u00a05). For the long one, it is 48\u00a0÷\u00a0(5\u00a0×\u00a010). Both give 0.96.", pic: "Two lines of arithmetic. Both end with 0.96.", panel: scene("arrows", 7) },
        { say: "This is cosine similarity, the score that you know. Here it is as a formula.\nWith real embeddings, the steps are the same. Many models, also ours, give vectors of length 1, called normalized vectors. Then the dot product alone is already this score.", pic: "The formula. Each part has the numbers from the example under it.", panel: scene("arrows", 8) },
        { say: "Now turn the arrow of the page yourself, and watch the score.\nIt is 1 when both arrows point the same way, and 0 when they stand at a right angle.", pic: "The arrow of the page can be turned with a slider, and the score changes with it.", panel: scene("arrows", 9) },
      ],
    },
    {
      id: "length-ask", kind: "number",
      ask: "The page [0,\u00a05] had a dot product of 15 with the query. Both arrows have the length 5. What is the cosine similarity?",
      value: 0.6, tolerance: 0.001,
      hint: "Divide 15 by both lengths.",
      then: ["15\u00a0÷\u00a0(5\u00a0×\u00a05)\u00a0=\u00a00.6. The page [3,\u00a04] had 0.96, so its arrow points more in the direction of the query."],
    },
    {
      id: "learn", kind: "show", title: "How the model learned its numbers",
      keep: "Training turns pairs that belong together towards each other, and other texts away. Many small steps do this.",
      beats: [
        { say: "Where do good embeddings come from? From the training. Here is one step of it, with numbers that we made up.\nThese two texts belong together, but their score is only 0.60.", pic: "Two arrows, for “My order has not arrived” and “Where is my package?”. Between them stands 0.60.", panel: scene("learn", 0) },
        { say: "So the training makes a small change, and one arrow turns a little towards the other.\nNow the score is 0.73.", pic: "The second arrow turns towards the first. The score goes up to 0.73.", panel: scene("learn", 1) },
        { say: "The next text does not belong to them: “How do I change my password?”\nBut its score is 0.80. That is much too close.", pic: "A third arrow, for the password question, stands on the other side. Its score is 0.80.", panel: scene("learn", 2) },
        { say: "So the training makes another small change, and this arrow turns away. Its score falls to 0.67.\nThe model needs a very large number of such steps, with many different texts.", pic: "The third arrow turns away from the first one. Its score falls to 0.67.", panel: scene("learn", 3) },
        { say: "But the training never moves an arrow directly. It changes the model, and the model makes the arrows.\nSo it learns something general, and can also give a good vector to a text that it never saw.", pic: "The model stands in front of the arrows. A change in the model moves all three.", panel: scene("learn", 4) },
      ],
    },
    {
      id: "learn-ask", kind: "choice", guess: true,
      ask: `Which text gets the higher score with “${lampSet.text}”?`,
      options: [`“${lampSet.opposite}.”`, `“${lampSet.same}.”`], ok: 0, miss: {},
      hint: "One text has the same meaning. The other one has nearly the same words.",
      then: [`The opposite gets ${lampSet.toOpposite.toFixed(2)}. The text with the same meaning gets only ${lampSet.toSame.toFixed(2)}.`],
    },
    {
      id: "opposite", kind: "show", title: "Close does not mean true",
      keep: "A high score says that two texts are about the same thing. They can still say the opposite.",
      beats: [
        { say: "The two sentences about the guarantee have the same topic, and only one word is different.\nFor a customer, this “not” changes everything. For the score, it changes little.", pic: "The two sentences under each other. The word “not” is marked.", panel: scene("opposite", 0) },
        { say: `Was this bad luck? We tried ${tried} sentences, each with its opposite and with the same meaning in other words.\nFor ${closer} of them, the opposite had the higher score.`, pic: `${tried} rows, each with two points on a line of scores. In ${closer} of them, the opposite is further to the right.`, panel: scene("opposite", 1) },
        { say: `${tried} sentences are only a small test, and we wrote them ourselves. But researchers saw the same with other models.\nSo it can happen in your search too.`, pic: "The same rows.", panel: scene("opposite", 1) },
        { say: "This is what a score can tell you: these two texts are about the same thing.\nIt can’t tell you if the page is right, or if it answers the question. For that, somebody or a model must read the page.", pic: "A page with a high score, and two open questions next to it: is it right, and does it answer?", panel: scene("opposite", 2) },
      ],
    },
    {
      id: "opposite-ask", kind: "choice",
      ask: "“Can I return sale items?” An old page says yes, with a score of 0.71. The new page says no, with 0.69. (We made this up.) What do you change?",
      options: ["Nothing, because the page with the highest score is the right one", "Take old pages out of the search, because the score can’t see which one is valid", "Show only pages with a score above 0.70"], ok: 1,
      miss: { 0: "Both pages are about sale items, so both are close. The score does not know which rule is valid today.", 2: "Then only the old page is left, and it is wrong." },
      hint: "What does the score know about the date of a page?",
      then: ["The score compares meanings, and nothing else. Which page is valid must come from you, for example from its date."],
    },
    {
      id: "build", kind: "build", title: "Build a vector search",
      keep: "You wrote cosine similarity and a vector search with it.",
      task: [
        "Now you write the two parts of this search. `cosine(a, b)` compares two vectors. `search(query, k)` gives back the names of the top `k` pages, the best one first.",
        `\`vectors\` holds the real embeddings of our help pages, with ${size} dimensions each. \`vectors["pages"]\` has a vector for each page name, and \`vectors["questions"]\` has one for each stored question.`,
      ],
      data: ["vectors"],
      parts: [
        {
          title: "Multiply and add",
          say: "This function gives the dot product. It goes through both vectors at the same time, and it adds one result for each place. What do we add each time?",
          code: "def dot(a, b):\n    total = 0\n    for x, y in zip(a, b):\n        total = total + ___\n    return total\n",
          fill: ["x * y"],
          python: [
            { code: "def dot(a, b):", means: "This starts a function with the name `dot`. It takes two vectors, `a` and `b`, as lists." },
            { code: "for x, y in zip(a, b):", means: "This repeats the line under it, once for each place in the vectors. `x` is the number from `a`, and `y` is the number from `b`." },
            { code: "return total", means: "This gives the result back." },
          ],
          tests: [
            { why: "The example from this lesson", call: "dot([4, 3], [3, 4])", want: "24" },
            { why: "The page that you calculated", call: "dot([4, 3], [0, 5])", want: "15" },
          ],
          hint: "In the first round, `x` is 4 and `y` is 3. You multiplied them by hand. In Python, `*` multiplies.",
        },
        {
          title: "The length of an arrow",
          say: "For the length, we multiply each number by itself, add the results, and take the square root. Our function `dot` can do the first two steps. Which vector does it need as the second one?",
          code: "from math import sqrt\n\ndef length(a):\n    return sqrt(dot(a, ___))\n",
          fill: ["a"],
          python: [
            { code: "from math import sqrt", means: "This gets the function for the square root. It comes with Python." },
          ],
          tests: [
            { why: "The arrow of the question", call: "length([4, 3])", want: "5" },
            { why: "The long arrow", call: "length([6, 8])", want: "10" },
          ],
          hint: "“Each number by itself” means that both vectors are the same vector.",
        },
        {
          title: "The score",
          say: "Now you have both parts of cosine similarity. We divide the dot product by something. By what?",
          code: "def cosine(a, b):\n    return dot(a, b) / (___)\n",
          fill: ["length(a) * length(b)"],
          python: [{ code: "dot(a, b)", means: "This runs your function `dot` with the vectors `a` and `b`. You run your other function in the same way." }],
          tests: [
            { why: "The example from this lesson", call: "cosine([4, 3], [3, 4])", want: "0.96" },
            { why: "A longer arrow in the same direction gets the same score", call: "cosine([4, 3], [6, 8])", want: "0.96" },
            { why: "Two arrows at a right angle", call: "cosine([4, 3], [-3, 4])", want: "0" },
          ],
          hint: "By hand, you divided 24 by 5\u00a0×\u00a05. Each 5 was the length of one arrow.",
        },
        {
          title: "The search",
          say: `Now we use the real embeddings, with ${size} dimensions for each page. The search gives every page a score, and puts the best ones first. How do we get the score of one page?`,
          code: "def search(query, k=3):\n    q = vectors[\"questions\"][query]\n    found = []\n    for name, vector in vectors[\"pages\"].items():\n        found.append((___, name))\n    found.sort(reverse=True)\n    return [name for score, name in found[:k]]\n",
          fill: ["cosine(q, vector)"],
          python: [
            { code: "q = vectors[\"questions\"][query]", means: "`q` is now the saved vector of this query." },
            { code: "for name, vector in vectors[\"pages\"].items():", means: "This goes through all pages. Each time, you have the name of one page and its vector." },
            { code: "found.append((…, name))", means: "This adds the score and the name of the page to the end of the list `found`." },
            { code: "found.sort(reverse=True)", means: "This sorts the list, with the highest score first." },
            { code: "return [name for score, name in found[:k]]", means: "This takes the top `k` results and gives back only their names." },
          ],
          tests: [
            { why: "The lost parcel, without a common word", call: "search('My parcel never showed up', 1)", want: "['Lost deliveries']" },
            { why: "The top 3, in the right order", call: "search('The app keeps logging me out', 3)", want: "['Session problems', 'App release log', 'Error codes, app sync, list 1']" },
          ],
          hint: "You wrote a function that compares two vectors. Here, they are `q` and `vector`.",
        },
      ],
      play: ask(STORED[0]!),
      tries: {
        say: "A model makes the embedding of a query, and this page has no model. So we stored the vectors of these queries. Press one to search with it.",
        miss: "We have no stored vector for this query, so the search can't compare it. Choose one from the list.",
        lines: STORED.map((q) => ({ name: q, code: ask(q) })),
      },
      starter: "from math import sqrt\n\ndef cosine(a, b):\n    # multiply, add, and divide by both lengths\n    pass\n\ndef search(query, k=3):\n    q = vectors[\"questions\"][query]\n    # compare q with every page, and return the top k names\n    pass\n",
      tests: [
        { why: "The example from this lesson", call: "cosine([4, 3], [3, 4])", want: "0.96" },
        { why: "A longer arrow in the same direction gets the same score", call: "cosine([4, 3], [6, 8])", want: "0.96" },
        { why: "Two arrows at a right angle", call: "cosine([4, 3], [-3, 4])", want: "0" },
        { why: "The lost parcel, without a common word", call: "search('My parcel never showed up', 1)", want: "['Lost deliveries']" },
        { why: "The top 3, in the right order", call: "search('The app keeps logging me out', 3)", want: "['Session problems', 'App release log', 'Error codes, app sync, list 1']" },
      ],
      hints: [
        "`zip(a, b)` gives you the numbers at the same place, one pair at a time. The dot product is `sum(x * y for x, y in zip(a, b))`.",
        "The length of `a` is the square root of its dot product with itself.",
        "`sorted(names, key=..., reverse=True)` puts the highest score first. The key of a name is its `cosine` with `q`. Then take the first `k`.",
      ],
      solution: "from math import sqrt\n\ndef dot(a, b):\n    total = 0\n    for x, y in zip(a, b):\n        total = total + x * y\n    return total\n\ndef length(a):\n    return sqrt(dot(a, a))\n\ndef cosine(a, b):\n    return dot(a, b) / (length(a) * length(b))\n\ndef search(query, k=3):\n    q = vectors[\"questions\"][query]\n    found = []\n    for name, vector in vectors[\"pages\"].items():\n        found.append((cosine(q, vector), name))\n    found.sort(reverse=True)\n    return [name for score, name in found[:k]]\n",
      then: [
        "This is a real vector search. It compares the query with every page, which is fine for 40 pages. The last lesson of this chapter shows what to do with millions.",
        "The customer with the lamp needs the page “Two-year guarantee”. Where is it in this list, and why?",
      ],
      own: {
        say: "Here, only stored queries work. On your own computer, you can ask this search anything, with the same model and the same 40 pages. It is free, and your queries stay on your computer.",
        steps: [
          { say: "Install Python and Ollama. Ollama is a free program that runs AI models.", links: [{ title: "Python", url: "https://www.python.org/downloads/" }, { title: "Ollama", url: "https://ollama.com/download" }] },
          { say: "Open a terminal and get the embedding model. It is about 620 MB.", code: { name: "the command", text: "ollama pull embeddinggemma" } },
          { say: "Download the help pages and open the zip file. You need its folder `help-centre-pack`.", links: [{ title: "The help pages", url: "/takehome/help-centre-pack.zip" }] },
          { say: "Save this code in the folder `help-centre-pack`, as `search.py`. It has your three functions from this lesson, and two new things: it asks Ollama for the embeddings, and it reads the pages. It also writes “task: search result” before a query and “title:” before a page, because this model learned with these words. Other models want other words, or none.", code: { name: "the code", text: OWN_SEARCH, python: true } },
          { say: "In the terminal, go into that folder and start it. On Windows, write `py` in place of `python3`.", code: { name: "the command", text: "python3 search.py" } },
        ],
        then: "Ask “Where is my box?”. No help page has the word “box”. Then put your own texts into the folder `help-centre`, and search them.",
      },
    },
  ],
  links: [
    { title: "Cosine Similarity, Clearly Explained!!!", from: "StatQuest", url: "https://www.youtube.com/watch?v=e9U0QAFbfLI", type: "Video", length: "10 min", level: "Easy", why: "The same calculation with other examples, drawn step by step.", ask: "Why can a short text and a long text get a score of 1?" },
    { title: "Embeddings: What they are and why they matter", from: "Simon Willison", url: "https://simonwillison.net/2023/Oct/23/embeddings/", type: "Article", length: "22 min", level: "Easy", why: "What you can build with embeddings, with real projects.", ask: "What else can you do with them besides search?" },
    { title: "The Illustrated Word2vec", from: "Jay Alammar", url: "https://jalammar.github.io/illustrated-word2vec/", type: "Article", length: "15 min", level: "Medium", why: "One step of a training in pictures, for the numbers of single words.", part: "From “Language Modeling” to the end", ask: "Why does the training also need pairs that do not belong together?" },
    { title: "Sentence-BERT", from: "Reimers and Gurevych", url: "https://arxiv.org/abs/1908.10084", type: "Paper", length: "15 min", level: "Hard", why: "The paper with the 65 hours and the 5 seconds.", part: "The introduction and part 3, “Model”", ask: "How does one model learn from two sentences at a time?" },
  ],
  sources: [
    { title: "Sentence-BERT", from: "Reimers and Gurevych", url: "https://arxiv.org/abs/1908.10084", year: 2019, backs: "Texts with a similar meaning get embeddings that are close, compared with cosine similarity. Comparing 10,000 sentences took 65 hours in pairs, and 5 seconds with embeddings." },
    { title: "Cross-Encoders", from: "Sentence Transformers docs", url: "https://sbert.net/examples/cross_encoder/applications/README.html", year: 2026, backs: "A model that reads two texts together compares them better, but it gives no embeddings to save." },
    { title: "Semantic Adapter for Universal Text Embeddings", from: "Cao", url: "https://arxiv.org/abs/2504.00584", year: 2025, backs: "Other embedding models often see a sentence and its opposite as similar too." },
    { title: "Text Embeddings by Weakly-Supervised Contrastive Pre-training", from: "Wang and others, Microsoft", url: "https://arxiv.org/abs/2212.03533", year: 2022, backs: "An embedding model learns from many pairs of texts that belong together." },
    { title: "Embeddings", from: "Gemini API docs", url: "https://aistudio.google.com/docs/embeddings", year: 2026, backs: "Cosine similarity ends at 1. Vectors from two models can’t be compared, so all pages need new ones." },
    { title: "Develop a RAG solution: information retrieval phase", from: "Azure Architecture Center", url: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-information-retrieval", year: 2026, backs: "Queries must use the same embedding model as the pages." },
    { title: "Efficient and robust approximate nearest neighbor search", from: "Malkov and Yashunin", url: "https://arxiv.org/abs/1603.09320", year: 2016, backs: "HNSW links each point to its neighbours, so search stays fast with many pages." },
    { title: "pgvector", from: "pgvector on GitHub", url: "https://github.com/pgvector/pgvector", year: 2026, backs: "Postgres can store the vectors. An index is faster, but it can miss some right results." },
  ],
};
