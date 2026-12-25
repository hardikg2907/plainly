import model from "../../data/model.json";
import { data, placeOf, rank, titleOf, tokens } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const parcel = 0, app = 2, parts = 3, lamp = 5;
const size = model.vector.size;
const right = rank("meaning", parcel)[0]!;
const second = rank("meaning", parcel)[1]!;
const sizePage = data.pages.find((p) => p.id === "parcel-size")!;
const count = tokens(`${sizePage.title} ${sizePage.body}`).filter((t) => t === "parcel").length;
const PLACES = ["first", "second", "third", "fourth", "fifth"];
const base: NodeId[] = ["question", "pages", "search", "prompt", "model", "answer"];
const ride: NodeId[] = ["question", "search", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: base, focus: at, past: ride.slice(0, ride.indexOf(at)) });

export const embed: Lesson = {
  id: "embed", chapter: "search", title: "Embeddings and vector search", line: "Find text with a similar meaning", minutes: 12, question: "embed",
  see: "You will see how a computer finds the right page, even when it uses other words than the question.",
  steps: [
    {
      id: "words", kind: "show", title: "The right page uses other words",
      keep: "Word search misses pages that say the same thing in other words.",
      beats: [
        { say: "Our assistant first searches for a help page. Then the model writes the answer from it.\nIn this lesson, we look inside the search.", pic: "The diagram of the assistant. The box “Search” is marked.", pipe: { show: base, focus: "search" } },
        { say: "A customer writes to us that a parcel never showed up.\nOne of our help pages has the answer. But how does the search know which one?", pic: "The question “My parcel never showed up”.", panel: scene("words", 0) },
        { say: `The simplest search looks for the same words.\nThe page “Parcel size limits” has the word “parcel” ${count} times, so this search puts it first.`, pic: "The page “Parcel size limits”. Each “parcel” lights up.", panel: scene("words", 1) },
        { say: "But this customer does not ask how large a parcel can be.\nThey need another page: “Lost deliveries”. It says what to do when an order does not arrive.", pic: "The page “Lost deliveries” takes the place of the other one.", panel: scene("words", 2) },
        { say: "Now look for the word “parcel” on this page. It is not there. The page says “order” and “courier”.\nSo a search for the same words can’t find it.", pic: "On the page “Lost deliveries”, the words “order” and “courier” get a dashed frame. The word “parcel” is nowhere.", panel: scene("words", 3) },
      ],
    },
    {
      id: "words-ask", kind: "choice",
      teach: ["Deskly has a page “Instalment plans”: you can split a price into monthly payments. It also has a page “Spare parts”."],
      ask: "“How do I pay in parts?” Which page does word search put first?",
      options: ["Instalment plans", titleOf[rank("keyword", parts)[0]!.page]!, "Lost deliveries"], ok: 1,
      miss: { 0: "This is the page that the customer needs. But it does not contain the word “parts”.", 2: "This page has neither “pay” nor “parts”." },
      hint: "Word search does not know what the customer means. It only compares words.",
      then: ["“Parts” is in the question and on the page “Spare parts”, so word search takes it. The customer wants to split a price, not to buy a screw."],
    },
    {
      id: "map", kind: "show", title: "A text becomes a place on a map",
      keep: "An embedding is a list of numbers for a meaning. Similar meanings land close together.",
      beats: [
        { say: "So we need a search that compares the meaning, and not the words.\nFor this, there is another kind of AI model. It does not write. It only reads.", pic: "The page “Lost deliveries” goes into a box with the name “Embedding model”.", panel: scene("numbers", 0) },
        { say: "It reads a text and gives back a list of numbers.\nThis list is called an [[embedding]], so the model has the name “embedding model”.", pic: "Numbers come out of the model, one after another.", panel: scene("numbers", 1) },
        { say: `Our model always gives ${size} numbers, for a short text and for a long one.\nWe can’t read a meaning in a single number. But all of them together stand for the meaning of the text.`, pic: `The numbers stand in a row, and the end of the row says that there are ${size}.`, panel: scene("numbers", 1) },
        { say: `What can we do with such a list? Think of a map. There, two numbers are enough to find a place.\nOur ${size} numbers work the same way. They give each text its own place.`, pic: "One point on an empty map, with the name “Lost deliveries”.", panel: scene("space", 0) },
        { say: "But how does the model know which place is right? It learned this in its training.\nIt saw many pairs of texts that belong together. Each time, it moved the two a little closer.", pic: "Two points move closer together: “Where is my package?” and “My order has not arrived”.", panel: scene("pairs", 1, true) },
        { say: "And it moved texts apart that do not belong together.\nAfter very many pairs, texts with a similar meaning stand close to each other.", pic: "A third point, “How do I change my password?”, moves away from the two.", panel: scene("pairs", 2) },
        { say: "Now this model reads all our help pages. Each page gets its numbers, and so its place on the map.\nWe do this once and save the numbers.", pic: "All help pages land on the map as points.", panel: scene("space", 1) },
        { say: "Look at the three lamp pages. They stand in the same corner, because they say almost the same.\nThis is the whole idea: a similar meaning is a place close by.", pic: "The three lamp pages get their names. They are neighbours.", panel: scene("space", 2) },
      ],
    },
    {
      id: "map-ask", kind: "pick-page", page: rank("meaning", app)[0]!.page,
      ask: "A customer writes: “The app keeps logging me out.” Click the page where this question will land.",
      hint: "Forget the words. What went wrong for this customer?",
      then: ["To be logged out means that the session ended. The question says it in other words, and it still lands next to “Session problems”."],
      panel: { p: "map" }, panelAfter: { p: "map", q: app },
    },
    {
      id: "closest", kind: "show", title: "The question lands on the same map",
      keep: "Vector search takes the pages that are closest to the question. The score is cosine similarity.",
      beats: [
        { say: "Here is our map again. Each point is one help page.\nNow we go back to the lost parcel. Which page helps this customer?", pic: "The map with all help pages.", panel: scene("space", 3) },
        { say: "This time, we don’t compare the words. We compare the meaning.\nSo we give the question to the same model that read the pages.", pic: "The question “My parcel never showed up” goes to the embedding model.", panel: scene("space", 4) },
        { say: `The question became ${size} numbers too, the same as every page.\nNumbers are a place, so now the question is a point on the map.`, pic: "The question comes out of the model and lands on the map.", panel: scene("space", 5) },
        { say: "To find the closest page, we measure from the question.\nNow each page stands at its real distance. The shorter the way, the closer the meaning.", pic: "The points move. The question stands at one side, and each page stands at its measured distance from it.", panel: scene("space", 6) },
        { say: `The closest page is “${titleOf[right.page]}”. It is the page that this customer needs.\nAnd the word “parcel” is nowhere on it.`, pic: "A line runs from the question to the closest page, “Lost deliveries”.", panel: scene("space", 7) },
        { say: "This kind of search has a name: [[vector|vector search]].\nA vector is a list of numbers, like the ones of our question and our pages.", pic: "The same picture. The line still joins the question and “Lost deliveries”.", panel: scene("space", 7) },
        { say: `The search writes the distance as a score, called [[cosine|cosine similarity]].\nThe highest score is 1. That would be right at the question. “${titleOf[right.page]}” gets ${right.score.toFixed(2)}.`, pic: `A scale from 1 to 0 appears. “Lost deliveries” has ${right.score.toFixed(2)}.`, panel: scene("space", 8) },
        { say: `Is ${right.score.toFixed(2)} bad, because it is only about half? No. A score is not a grade.\nLook at the next page. It gets only ${second.score.toFixed(2)}, so “${titleOf[right.page]}” is far ahead.`, pic: `A second line runs to “${titleOf[second.page]}”, which is further away, with ${second.score.toFixed(2)}.`, panel: scene("space", 9) },
      ],
    },
    {
      id: "closest-ask", kind: "order",
      ask: "Put the steps of vector search in order.",
      items: ["Turn every page into numbers, and save them", "A customer asks a question", "Turn the question into numbers with the same model", "Take the pages with the highest score"],
      hint: "The pages are ready before the first customer arrives.",
      then: ["The pages come first. They get their numbers once, long before a customer asks. After that, only the new question needs numbers."],
    },
    {
      id: "limit", kind: "show", title: "The closest page can be wrong",
      keep: "The closest page has the same topic. It does not always have the answer.",
      beats: [
        { say: "Another customer has a lamp that stopped working after a year.\nThe three closest pages are all about lamps. That makes sense, because the question is about a lamp.", pic: "Lines run from the question to three lamp pages.", panel: scene("space", 10, true) },
        { say: `But this customer needs the page “${titleOf[data.questions[lamp]!.page]}”, and it is only in ${PLACES[placeOf("meaning", lamp) - 1]} place.\nSo the closest page has the same topic. It does not always have the answer.`, pic: "The line to the guarantee page is longer than the ones to the lamps.", panel: scene("space", 11) },
        { say: "Now try it yourself. Choose a question, and look at the page that is closest to it.\nFind one where the closest page is not the right one.", pic: "A list with questions, and the pages at their distance from the chosen one.", panel: { p: "try", q: 4 } },
      ],
    },
    {
      id: "models", kind: "show", title: "Each model draws its own map",
      keep: "Questions and pages must use the same embedding model.",
      beats: [
        { say: "Here is a small map again. One model made the numbers of the pages and of the question.\nSo the parcel question stands next to “Lost deliveries”, where it belongs.", pic: "Six pages and the parcel question. A line joins the question and “Lost deliveries”.", panel: scene("models", 0) },
        { say: "Some day a better embedding model comes out, and we use it for the new questions. The pages keep their old numbers.\nNow the question lands next to “Session problems”. That page can’t help.", pic: "The question moves to the other side of the map. Its closest page is “Session problems”.", panel: scene("models", 1) },
        { say: "Nothing is wrong with the new model. But each model draws its own map, and the same text has another place on each one.\nA place on the new map says nothing on the old one.", pic: "The same picture. The question uses the new model, and the pages use the old one.", panel: scene("models", 1) },
        { say: "So every page needs new numbers too, from the new model.\nNow both sides use the same map, and the closest page is “Lost deliveries” again.", pic: "All pages move to new places. “Lost deliveries” now stands next to the question.", panel: scene("models", 2) },
        { say: "This is also the order for a real change. First give every page its new numbers.\nThen switch the pages and the questions together.", pic: "The same picture. The pages and the question both use the new model.", panel: scene("models", 2) },
      ],
    },
    {
      id: "models-ask", kind: "choice",
      ask: "A colleague adds 100 new pages with a newer embedding model. The old pages and the questions keep the old model. What happens?",
      options: ["The new pages are found more often, because the model is better", "The new pages stand at wrong places, so search finds them badly", "Nothing changes, until the questions use the newer model too"], ok: 1,
      miss: { 0: "A better model does not help when its numbers belong to another map.", 2: "The new pages are in the search already, with numbers that do not fit the old ones." },
      hint: "Which map do the new pages belong to, and which map does the question use?",
      then: ["When both models give lists of the same length, there is no error message. The new pages just come up for the wrong questions, or never. So save the name of the model next to the numbers."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Meaning becomes a place, and search takes the closest pages.",
      beats: [
        { say: "Let us follow the parcel question through the whole assistant.", pic: "The box “Question” is marked, with the text “My parcel never showed up”.", pipe: stop("question"), panel: { p: "stop", lines: ["“My parcel never showed up”"] } },
        { say: "The question becomes numbers, and the search takes the closest page. The numbers of the pages were ready before.", pic: "The box “Search” is marked, with the two closest pages.", pipe: stop("search"), panel: { p: "stop", title: "The closest pages", lines: [`${titleOf[right.page]}, ${right.score.toFixed(2)}`, `${titleOf[second.page]}, ${second.score.toFixed(2)}`] } },
        { say: "The page goes into the prompt, next to the question.", pic: "The box “Prompt” is marked. It holds the page and the question.", pipe: stop("prompt"), panel: { p: "stop", title: titleOf[right.page]!, lines: ["Wait two working days after the expected date …", "“My parcel never showed up”"] } },
        { say: "The model reads both. It takes the facts from the page and writes.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads the page and the question"] } },
        { say: "The customer gets the right help, although the page never says “parcel”.", pic: "The box “Answer” is marked, with the finished answer.", pipe: stop("answer"), panel: { p: "stop", lines: ["“Wait two working days, then tell us from the Orders page.”"] } },
      ],
    },
  ],
  links: [
    { title: "Embeddings: What they are and why they matter", from: "Simon Willison", url: "https://simonwillison.net/2023/Oct/23/embeddings/", type: "Article", length: "22 min", why: "The best single read on this topic, with real projects." },
    { title: "Cosine Similarity, Clearly Explained!!!", from: "StatQuest", url: "https://www.youtube.com/watch?v=e9U0QAFbfLI", type: "Video", length: "10 min", why: "The score, worked out step by step." },
  ],
  sources: [
    { title: "Sentence-BERT", from: "Reimers and Gurevych", url: "https://arxiv.org/abs/1908.10084", year: 2019, backs: "Texts with a similar meaning get numbers that are close, compared with cosine similarity." },
    { title: "Text Embeddings by Weakly-Supervised Contrastive Pre-training", from: "Wang and others, Microsoft", url: "https://arxiv.org/abs/2212.03533", year: 2022, backs: "An embedding model learns from many pairs of texts that belong together." },
    { title: "Embeddings", from: "Gemini API docs", url: "https://ai.google.dev/gemini-api/docs/embeddings", year: 2026, backs: "Cosine similarity ends at 1. Numbers from two models can’t be compared, so all pages need new ones." },
    { title: "Develop a RAG solution: information retrieval phase", from: "Azure Architecture Center", url: "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-information-retrieval", year: 2026, backs: "Questions must use the same embedding model as the pages." },
    { title: "Efficient and robust approximate nearest neighbor search", from: "Malkov and Yashunin", url: "https://arxiv.org/abs/1603.09320", year: 2016, backs: "HNSW links each point to its neighbours, so search stays fast with many pages." },
    { title: "pgvector", from: "pgvector on GitHub", url: "https://github.com/pgvector/pgvector", year: 2026, backs: "Postgres can store the numbers. An index is faster, but it can miss some right results." },
  ],
};
