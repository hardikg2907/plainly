import { OWN_SEARCH } from "./embed-own";
import model from "../../data/model.json";
import opposites from "../../data/opposites.json";
import { data, placeOf, rank, titleOf, tokens } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const parcel = 0, app = 2, parts = 3, lamp = 5;
const size = model.vector.size;
// The earbuds question, whose score the last picture of a step shows.
const earbuds = rank("meaning", data.questions.findIndex((q) => q.question.startsWith("I opened the earbuds")), "page")[0]!.score;
const right = rank("meaning", parcel, "page")[0]!;
const second = rank("meaning", parcel, "page")[1]!;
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

export const lesson: Lesson = {
  id: "embed", chapter: "search", title: "Embeddings and vector search", line: "Find text with a similar meaning", minutes: 29, question: "embed",
  see: "How a computer compares the meaning of two texts, where its score comes from, and when this score misleads you.",
  builds: "A small search in Python that finds the closest help page with real embeddings.",
  steps: [
    {
      id: "words", kind: "show", title: "The right page uses other words",
      keep: "Keyword search misses pages that say the same thing in other words.",
      beats: [
        { say: "In your assistant, [[rag|retrieval]] picks a help page, and the model writes the answer from it.\nSo what happens when it picks the wrong page? Then the answer is wrong too.", pic: "The diagram of the assistant. The box “Search” is marked.", pipe: { show: base, focus: "search" }, panel: { p: "stop", lines: ["Picks a help page"] } },
        { say: "A customer writes: “My parcel never showed up.”\nOne of your help pages has the answer. How can a program find it?", pic: "The question “My parcel never showed up”.", panel: scene("words", 0) },
        { say: `What would you try first? Probably a page with the same words. This is **[[keyword|keyword search]]**.\n“${sizePage.title}” says “parcel” ${count} times, so it comes first.`, pic: "The page “Parcel size limits”. Each “parcel” lights up.", panel: scene("words", 1) },
        { say: "But does that page help? This customer does not ask how large a parcel can be.\nThey need “Lost deliveries”, which says what to do when an order does not arrive.", pic: "The page “Lost deliveries” takes the place of the other one.", panel: scene("words", 2) },
        { say: "Now look for “parcel” on this page. It is not there, because the page says **“order” and “courier”**.\nSo keyword search can’t find it.", pic: "On the page “Lost deliveries”, the words “order” and “courier” get a dashed frame. The word “parcel” is nowhere.", panel: scene("words", 3) },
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
      id: "map", kind: "show", title: "A text becomes a list of numbers",
      keep: "An embedding is a vector: a list of numbers that stands for the meaning of a text.",
      beats: [
        { say: "So you need a search that **compares the meaning**, and not the words.\nFor that, there is a second kind of AI model. It does not write. It only reads.", pic: "The page “Lost deliveries” goes into a box with the name “Embedding model”.", panel: scene("numbers", 0) },
        { say: "You give it a text, and it gives back a list of numbers.\nThis list is called an **[[embedding]]**, so the model is an “embedding model”.", pic: "Numbers come out of the model, one after another. Their name is “the embedding”.", panel: scene("numbers", 1) },
        { say: "A list of numbers in a fixed order has a shorter name: a **[[vector|vector]]**.\nSo each text that goes in comes out as one vector.", pic: "The same numbers, now with the name “one vector”.", panel: scene("numbers", 2) },
        { say: `Our model gives ${size} numbers for each text, short or long. So each vector has ${size} **[[dimension|dimensions]]**.\nYou can’t read a meaning in one of them. Only all of them together stand for the text.`, pic: `The vector stands in a row, and the end of the row says that it has ${size} dimensions.`, panel: scene("numbers", 3) },
      ],
    },
    {
      id: "map-size", kind: "choice",
      ask: "You make the page “Lost deliveries” twice as long, and embed it again. What is its new vector?",
      options: [`${(2 * size).toLocaleString("en")} numbers, because the text is twice as long`, `${size} numbers, but with other values`, `The old ${size} numbers, and new ones at the end`], ok: 1,
      miss: { 0: `The model gives ${size} numbers for each text, so a long page does not get more.`, 2: "The model reads the whole text again and makes one new vector." },
      hint: "The numbers stand for the meaning of the whole text. What changes when the text changes?",
      then: [`It has ${size} numbers again. But the text says more now, so the values change. Every text gets a vector of this size, so you can compare any two.`],
    },
    {
      id: "place", kind: "show", title: "A text becomes a place on a map",
      keep: "Each embedding is a place, and similar meanings land close together.",
      beats: [
        { say: "But what can you do with such a vector? Think of a map of a town.\nTwo numbers there are one exact place: say, 3 to the right and 2 up.", pic: "A grid with one point. It is 3 squares to the right and 2 squares up.", panel: scene("place", 0) },
        { say: `A vector works the same way, with ${size} numbers in place of two.\nSo each text gets **its own place**, and this page gets one too.`, pic: "The grid is gone. One point is left, “Lost deliveries”, with the first numbers of its vector.", panel: scene("place", 1) },
        { say: "Who decides where a text lands? The model learned that in training, from pairs of texts that belong together.\nEach time, training changed the model, so that such a pair moved closer.", pic: "Two points move closer together: “Where is my package?” and “My order has not arrived”.", panel: scene("pairs", 1, true) },
        { say: "Training also used texts that do not belong together, and moved them apart.\nAfter very many pairs, texts with a similar meaning **stand close to each other**.", pic: "A third point, “How do I change my password?”, moves away from the two.", panel: scene("pairs", 2) },
        { say: "Now the model embeds your help pages. Each point here is one page. The pages about delivery land close together.\nYou save the vectors, so **you do this once**. A page needs a new one only when its text changes.", pic: "16 of the 40 help pages land on the map as points. A few have their names.", panel: scene("space", 0) },
        { say: `But a map is flat, and each vector has ${size} dimensions. How does that fit?\nIt can’t fit exactly. This map only tries to keep similar pages close.`, pic: "The same map.", panel: scene("space", 0) },
        { say: "Look at the three lamp pages. They stand in the same corner, because they say almost the same.\nThis is the whole idea: a similar meaning is **a place close by**.", pic: "The three lamp pages get their names. They are neighbours.", panel: scene("space", 1) },
      ],
    },
    {
      id: "map-ask", kind: "pick-page", page: rank("meaning", app, "page")[0]!.page,
      ask: "A customer writes: “The app keeps logging me out.” Click the page where this question will land.",
      hint: "Forget the words. What went wrong for this customer?",
      then: ["To be logged out means that the session ended. The question says it with other words."],
      panel: { p: "map" }, panelAfter: { p: "map", q: app },
    },
    {
      id: "closest", kind: "show", title: "The question lands on the same map",
      keep: "Vector search takes the nearest neighbours of the query. The score is cosine similarity.",
      beats: [
        { say: "Back to the lost parcel. How can this map tell you which page helps?\nThe customer’s question needs a place on the map too.", pic: "The map with all help pages.", panel: scene("space", 2) },
        { say: "The text that a search looks for is called the **[[query]]**. Here, it is the customer’s question.\nYou give it to the same model that read the pages.", pic: "The query “My parcel never showed up” goes to the embedding model.", panel: scene("space", 3) },
        { say: `Out comes a vector with ${size} dimensions, the same as for every page.\nSo the query is a point on the map too.`, pic: "The query comes out of the model and lands on the map.", panel: scene("space", 4) },
        { say: `Which page is closest? The flat map is only rough, so measure with **all ${size} dimensions**.\nEach page now stands at its real distance from the query.`, pic: "The points move. The query stands at one side, and each page stands at its measured distance from it.", panel: scene("space", 5) },
        { say: `The closest page is “${titleOf[right.page]}”: the **[[nearest-neighbour|nearest neighbour]]** of your query.\nIt is the page that this customer needs, and it never says “parcel”.`, pic: "A line runs from the query to the closest page, “Lost deliveries”.", panel: scene("space", 6) },
        { say: `How close is close? The search gives a page a score, called **[[cosine|cosine similarity]]**.\nThe highest score is 1, right at the query. “${titleOf[right.page]}” gets ${right.score.toFixed(2)}. The rings mark the scores.`, pic: `Rings with the scores from 0.75 to 0 appear. “Lost deliveries” has ${right.score.toFixed(2)}.`, panel: scene("space", 7) },
        { say: `Is ${right.score.toFixed(2)} bad, because it is only about half? No. **A score is not a grade.**\nThe next page gets only ${second.score.toFixed(2)}, so “${titleOf[right.page]}” is far ahead.`, pic: `A second line runs to “${titleOf[second.page]}”, which is further away, with ${second.score.toFixed(2)}.`, panel: scene("space", 8) },
        { say: "This kind of search is [[vector|vector search]].\nIt embeds the query, and returns the nearest neighbours of the query.", pic: "The same picture, with both lines.", panel: scene("space", 8) },
        { say: "And where do the saved vectors live? For 40 pages, a list in memory is enough.\nFor far more, use a **[[vector-database|vector database]]**. It stores each vector with its text, and finds the nearest ones.", pic: "A table: each help page with its text and its vector. The row nearest to the query is marked.", panel: scene("store", 0) },
      ],
    },
    {
      id: "closest-ask", kind: "choice",
      ask: "A shopper types “chair for a sore back”. Your search runs. What does it embed now?",
      options: ["Only the words that the shopper typed", "Those words, and all 500 product pages again", "Those words, and each page that shares a word"], ok: 0,
      miss: { 1: "The pages did not change. Their vectors are saved already.", 2: "Vector search does not look for shared words. The pages have their vectors already." },
      hint: "Which texts are new at this moment?",
      then: ["The pages were embedded once, before. Only the query is new, so only the query needs an embedding."],
    },
    {
      id: "limit", kind: "show", title: "The nearest page can be wrong",
      keep: "The top result has the same topic. It does not always have the answer.",
      beats: [
        { say: "Another customer has a lamp that stopped working after a year. A search can return several pages.\nThe k best ones are its **[[top-results|top-k results]]**. Here, the top 3 are all lamp pages.", pic: "Lines run from the query to three lamp pages.", panel: scene("space", 9, true) },
        { say: `The lamp pages say that there is a guarantee, but not how to use it. That stands on “${titleOf[data.questions[lamp]!.page]}”, and it is only in ${PLACES[placeOf("meaning", lamp, "page") - 1]} place.\nSo the nearest page has the same topic. **It does not always have the answer.**`, pic: "Lines run to four points with the numbers 1 to 4: three lamps, and then the guarantee page, which is marked.", panel: scene("space", 10) },
        { say: "So what do you do? Do not give the model only the first result.\n**Give it the top 5.** Then the guarantee page is in the prompt, and the model can use it.", pic: "Lines run from the query to five points with the numbers 1 to 5: three lamps, the guarantee and the spare parts.", panel: scene("space", 11) },
        { say: "Say a customer asks about the weather. Search still returns as many pages as you ask for, because it only sorts.\nSo a result **does not prove that an answer exists**.", pic: "The question about the weather, and three help pages as its top 3. None of them is about the weather.", panel: scene("noanswer", 0) },
        { say: "Now try it yourself. Choose a query, and look at its top result.\nFind one where it is not the right page.", pic: "A list with queries, and the pages at their distance from the chosen one.", panel: { p: "try", q: 4 } },
      ],
    },
    {
      id: "models", kind: "show", title: "Each model draws its own map",
      keep: "Queries and pages must use the same embedding model.",
      beats: [
        { say: "Take a small map with six of your pages. One model made all the vectors, also the one of the query.\nSo the parcel query stands next to “Lost deliveries”.", pic: "Six pages and the parcel query. A line joins the query and “Lost deliveries”.", panel: scene("models", 0) },
        { say: "Later, a better embedding model comes out. You use it for new queries, and keep the old page vectors.\nNow the query lands next to “Session problems”.", pic: "The query moves to the other side of the map. Its nearest page is “Session problems”.", panel: scene("models", 1) },
        { say: "Nothing is wrong with the new model. But **each model draws its own map**.\nThe new one would put “Lost deliveries” over here, far from its old place.", pic: "A dashed point shows where the new model would put “Lost deliveries”: next to the query.", panel: scene("models", 3) },
        { say: "And **no error warns you**, if both models give vectors with the same number of dimensions.\nThe search just returns the wrong page.", pic: "The same picture.", panel: scene("models", 3) },
        { say: "So **every page needs a new vector** from the new model.\nNow both sides use one map again, and “Lost deliveries” is nearest.", pic: "All pages move to new places. “Lost deliveries” now stands next to the query.", panel: scene("models", 2) },
        { say: "In a real app, search can’t stop. So build the new vectors **next to the old ones**.\nWhen all are ready, switch the pages and the queries at the same moment.", pic: "Two sets of vectors: the old set answers the searches, and the new set is built next to it. Then both pages and queries switch.", panel: scene("newmodel", 0) },
      ],
    },
    {
      id: "models-ask", kind: "choice",
      ask: "A colleague adds 100 pages with a newer embedding model. Old pages and queries keep the old one. Both models give 768 dimensions. What happens?",
      options: ["The new pages are found more often, because the model is better", "The new pages stand at wrong places, and are hard to find", "Nothing changes, until the queries use the newer model too"], ok: 1,
      miss: { 0: "A better model does not help when its vectors belong to another map.", 2: "The new pages are in the search already, with vectors that do not fit the old ones." },
      hint: "Which map do the new pages belong to, and which map does the query use?",
      then: ["No error warns you here either. So save the model’s name with each vector."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Meaning becomes a place, and vector search takes the nearest neighbours.",
      beats: [
        { say: "Now follow the parcel question through your whole assistant.", pic: "The box “Question” is marked, with the text “My parcel never showed up”.", pipe: stop("question"), panel: { p: "stop", lines: ["“My parcel never showed up”"] } },
        { say: "The question is embedded, and the search takes the top 5 results. The page vectors were ready before.", pic: "The box “Search” is marked, with the first two of the top 5 results.", pipe: stop("search"), panel: { p: "stop", title: "The top 5 results", lines: [`${titleOf[right.page]}, ${right.score.toFixed(2)}`, `${titleOf[second.page]}, ${second.score.toFixed(2)}`, "and 3 more"] } },
        { say: "All 5 go into the prompt, next to the question.", pic: "The box “Prompt” is marked. It holds 5 pages, the first one with its text, and the question.", pipe: stop("prompt"), panel: { p: "stop", title: "The prompt", lines: [`${titleOf[right.page]}: wait two …`, "and 4 more pages", "“My parcel never showed up”"] } },
        { say: "The model reads it all. It takes the facts from the right page and writes.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads the pages and the question"] } },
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
        { say: "Do you really need these vectors? There is a simpler way.\nGive a model the query and one page together, and ask how well they match.", pic: "Two texts go into one model together. One score comes out.", panel: scene("together", 0) },
        { say: "This often works better, because the model sees both texts at the same time.\nBut you get one score for one pair, and **nothing that you can save**.", pic: "The same picture.", panel: scene("together", 0) },
        { say: "So for each new query, the model must read every page again.\nWith 40 pages that works. With many more, the customer waits.", pic: "A second query comes, and all pages go into the model again.", panel: scene("together", 1) },
        { say: "Now take a larger task. You have 10,000 sentences, and you want the two that are most alike.\nThe model must read every pair: the first with the second, the first with the third, and so on.", pic: "A few sentences as points. Lines join each one with all the others.", panel: scene("together", 2) },
      ],
    },
    {
      id: "together-ask", kind: "choice", guess: true,
      ask: "How many pairs can you make from 10,000 sentences?",
      options: ["About 20,000", "About 1 million", "About 50 million"], ok: 2, miss: {},
      hint: "Each sentence can stand with 9,999 others.",
      then: ["10,000\u00a0×\u00a09,999 is about 100 million. But this counts each pair twice, so you take half: 49,995,000."],
    },
    {
      id: "once", kind: "show", title: "Read each text only once",
      keep: "With embeddings, the slow part happens once for each text. Comparing vectors is fast.",
      beats: [
        { say: "In 2019, two researchers had this task. BERT, a model that reads two sentences together, needed about 65 hours.\nSo they changed BERT to read each sentence alone. They called it Sentence-BERT.", pic: "A long bar: BERT needs 65 hours for 50 million pairs.", panel: scene("once", 0) },
        { say: "Sentence-BERT gave each sentence its own embedding. That took about 5 seconds for all 10,000.\nThen a computer compared the vectors of all pairs, in about 0.01 seconds.", pic: "Under the long bar stand two very short ones: 5 seconds to embed 10,000 sentences, and 0.01 seconds to compare the vectors.", panel: scene("once", 1) },
        { say: "This is why you use embeddings. You read each page once and save its vector.\nWhen a query comes, **the model reads only the query**. The rest is arithmetic.", pic: "The pages with their saved vectors. Only the query goes into the model.", panel: scene("once", 2) },
        { say: "In real work, you take a ready model, such as embeddinggemma on your own machine, or one from OpenAI’s API.\nFor the vectors, there is pgvector for Postgres, or a vector database such as Qdrant.", pic: "Two groups of tools: models that make vectors, and places that store and search them.", panel: scene("once", 3) },
      ],
    },
    {
      id: "sum", kind: "show", title: "Compare two lists of numbers",
      keep: "The dot product: multiply the numbers at the same position, and add the results.",
      beats: [
        { say: `So how does this arithmetic work? Your real vectors have ${size} dimensions, too many to draw.\nTake two short vectors with only two dimensions: a query and a page.`, pic: "Two vectors: the query is 4 and 3, and a page is 3 and 4.", panel: scene("arrows", 0) },
        { say: "Two numbers are a place on a grid, so draw an arrow from the corner to each one.\nThe arrows point nearly the same way, so the texts should be alike. But how alike?", pic: "A grid with two arrows: the query to 4, 3 and the page to 3, 4.", panel: scene("arrows", 1) },
        { say: "Multiply the numbers that stand at the same position: 4\u00a0×\u00a03 and 3\u00a0×\u00a04.\nThen add the two results.", pic: "The numbers of the two vectors meet in pairs. 4 times 3 is 12, and 3 times 4 is 12. Together, they are 24.", panel: scene("arrows", 2) },
        { say: "The result is 24. It is called the **[[dot-product|dot product]]**.\nIt grows when both vectors have large numbers with the same sign at the same positions. Real vectors have negative numbers too.", pic: "The same sum, with its name.", panel: scene("arrows", 3) },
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
        { say: "But the dot product alone can mislead you. Take a page with [6,\u00a08].\nIts arrow points the same way as [3,\u00a04], but it is twice as long.", pic: "A third arrow lies on the arrow of the first page and goes twice as far.", panel: scene("arrows", 4) },
        { say: "Its dot product is 48, so this page looks twice as good.\nBut the model was trained to put the meaning into the direction, and **the direction is the same**.", pic: "The two dot products: 24 for the short arrow, and 48 for the long one.", panel: scene("arrows", 5) },
        { say: "So take the length out. How long is an arrow?\nMultiply each number by itself, add, and take the square root. For [4,\u00a03], this gives 5.", pic: "The arrow of the query with its length: the square root of 16 plus 9 is 5.", panel: scene("arrows", 6) },
        { say: "Now divide each dot product by the lengths of both arrows.\nFor the short page, that is 24\u00a0÷\u00a0(5\u00a0×\u00a05). For the long one, 48\u00a0÷\u00a0(5\u00a0×\u00a010). **Both give 0.96.**", pic: "Two lines of arithmetic. Both end with 0.96.", panel: scene("arrows", 7) },
        { say: "This is cosine similarity, the score that you saw on the map.\nHere it is as a formula, with the numbers of your two arrows.", pic: "The formula. Each part has the numbers from the example under it.", panel: scene("arrows", 8) },
        { say: "Many embedding models, also ours, give vectors of length 1, called **[[normalized|normalized vectors]]**.\nThen you divide by 1, so the dot product alone is already the score.", pic: "Two real vectors of our model, each with the length 1.00. The formula becomes the dot product.", panel: scene("arrows", 10) },
        { say: "Now turn the arrow of the page yourself, and watch the score.\nIt is 1 for the same way, 0 at a right angle, and −1 for the opposite way.", pic: "The arrow of the page can be turned with a slider, and the score changes with it.", panel: scene("arrows", 9) },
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
        { say: "You saw training move a pair closer on the map. Here is one such step with scores.\nThese two texts belong together, but their score is **only 0.60**.", pic: "Two arrows, for “My order has not arrived” and “Where is my package?”. Between them stands 0.60.", panel: scene("learn", 0) },
        { say: "So training makes a small change, and one arrow turns a little towards the other.\nNow the score is 0.73.", pic: "The second arrow turns towards the first. The score goes up to 0.73.", panel: scene("learn", 1) },
        { say: "Now take a text that does not belong to them: “How do I change my password?”\nIts score with “My order has not arrived” is 0.80. **That is much too high.**", pic: "A third arrow, for the password question. An arc between it and “My order has not arrived” has the score 0.80.", panel: scene("learn", 2) },
        { say: "So training makes another small change, and this arrow turns away from “My order has not arrived”. Their score falls to 0.67.\nA model needs a very large number of such steps, with many different texts.", pic: "The third arrow turns away from “My order has not arrived”. The score between them falls to 0.67.", panel: scene("learn", 3) },
        { say: "But training never moves an arrow directly. **It changes the model**, and the model makes the arrows.\nSo the model learns something general. It can embed a text that it never saw.", pic: "The model stands in front of the arrows. A change in the model moves all three.", panel: scene("learn", 4) },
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
        { say: `For a customer, **one “not” changes everything**. For the score, it changes little.\nThe opposite sentence gets ${lampSet.toOpposite.toFixed(2)}, and the same meaning in other words only ${lampSet.toSame.toFixed(2)}.`, pic: "The guarantee sentence, and under it the two others with their scores. The word “not” is marked.", panel: scene("opposite", 0) },
        { say: `Was this bad luck? We tried ${tried} sentences, each with its opposite and with the same meaning in other words.\nFor ${closer} of them, **the opposite had the higher score**.`, pic: `${tried} rows, each with two points on a line of scores. In ${closer} of them, the opposite is further to the right.`, panel: scene("opposite", 1) },
        { say: "Researchers saw the same with other models, so expect it in your search too.\nNever let a score decide if a page says yes or no.", pic: "The same rows.", panel: scene("opposite", 1) },
        { say: `A score only says that two texts are about the same thing. Here, a page scores ${earbuds.toFixed(2)} for a question about opened earbuds.\nIs it right? Does it answer? **Somebody, or a model, must read it.**`, pic: "A page with a high score, and two open questions next to it: is it right, and does it answer?", panel: scene("opposite", 2) },
      ],
    },
    {
      id: "opposite-ask", kind: "choice",
      ask: "“Can I return sale items?” An old page says yes, with a score of 0.71. The new page says no, with 0.69. What do you change?",
      options: ["Nothing, because the page with the higher score is the right one", "Take the old page out of the search, and keep the new one", "Use a better model, so the new page scores higher"], ok: 1,
      miss: { 0: "Both are about sale items. The score does not know which rule is valid today.", 2: "A better model still compares meanings. It does not know which page is valid today." },
      hint: "What does the score know about the date of a page?",
      then: ["The score only compares meanings. Which page is valid must come from you, for example from its date."],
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
          say: "This function gives the dot product. It goes through both vectors at the same time, and it adds one result for each position. What do you add each time?",
          code: "def dot(a, b):\n    total = 0\n    for x, y in zip(a, b):\n        total = total + ___\n    return total\n",
          fill: ["x * y"],
          python: [
            { code: "def dot(a, b):", means: "This starts a function with the name `dot`. It takes two vectors, `a` and `b`, as lists." },
            { code: "for x, y in zip(a, b):", means: "This repeats the line under it, once for each position in the vectors. `x` is the number from `a`, and `y` is the number from `b`." },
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
          say: "For the length, you multiply each number by itself, add the results, and take the square root. Your function `dot` can do the first two steps. Which vector does it need as the second one?",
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
          say: "Now you have both parts of cosine similarity. You divide the dot product by something. By what?",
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
          say: `Now you use the real embeddings, with ${size} dimensions for each page. The search gives every page a score, and puts the best ones first. How do you get the score of one page?`,
          code: "def search(query, k=3):\n    q = vectors[\"questions\"][query]\n    found = []\n    for name, vector in vectors[\"pages\"].items():\n        found.append((___, name))\n    found.sort(reverse=True)\n    return [name for score, name in found[:k]]\n",
          fill: ["cosine(q, vector)"], was: { numbers: "vector" },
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
        miss: "We have no stored vector for this query, so the search can’t compare it. Choose one from the list.",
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
        "`zip(a, b)` gives you the numbers at the same position, one pair at a time. The dot product is `sum(x * y for x, y in zip(a, b))`.",
        "The length of `a` is the square root of its dot product with itself.",
        "`sorted(names, key=..., reverse=True)` puts the highest score first. The key of a name is its `cosine` with `q`. Then take the first `k`.",
      ],
      solution: "from math import sqrt\n\ndef dot(a, b):\n    total = 0\n    for x, y in zip(a, b):\n        total = total + x * y\n    return total\n\ndef length(a):\n    return sqrt(dot(a, a))\n\ndef cosine(a, b):\n    return dot(a, b) / (length(a) * length(b))\n\ndef search(query, k=3):\n    q = vectors[\"questions\"][query]\n    found = []\n    for name, vector in vectors[\"pages\"].items():\n        found.append((cosine(q, vector), name))\n    found.sort(reverse=True)\n    return [name for score, name in found[:k]]\n",
      then: [
        "This is a real vector search. It compares the query with every page, which is fine for 40 pages. With millions of pages, you need a way to skip most of them.",
        "The customer with the lamp needs “Two-year guarantee”. Find it in this list. Would a top 3 have given it to the model?",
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
    { title: "Sentence-BERT", from: "Reimers and Gurevych", url: "https://arxiv.org/abs/1908.10084", year: 2019, backs: "Texts with a similar meaning get embeddings that are close, compared with cosine similarity. Finding the most similar pair of 10,000 sentences took about 65 hours with BERT, and about 5 seconds to embed with Sentence-BERT." },
    { title: "Cross-Encoders", from: "Sentence Transformers docs", url: "https://sbert.net/examples/cross_encoder/applications/README.html", year: 2026, backs: "A model that reads two texts together compares them better, but it gives no embeddings to save." },
    { title: "Semantic Adapter for Universal Text Embeddings", from: "Cao", url: "https://arxiv.org/abs/2504.00584", year: 2025, backs: "Other embedding models often see a sentence and its opposite as similar too." },
    { title: "Text Embeddings by Weakly-Supervised Contrastive Pre-training", from: "Wang and others, Microsoft", url: "https://arxiv.org/abs/2212.03533", year: 2022, backs: "An embedding model learns from many pairs of texts that belong together." },
    { title: "Embeddings", from: "Gemini API docs", url: "https://aistudio.google.com/docs/embeddings", year: 2026, backs: "Cosine similarity ends at 1. Vectors from two models can’t be compared, so all pages need new ones." },
    { title: "Develop a RAG solution: information retrieval phase", from: "Azure Architecture Center", url: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-information-retrieval", year: 2026, backs: "Queries must use the same embedding model as the pages." },
  ],
};
