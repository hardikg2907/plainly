import model from "../../data/model.json";
import { data, placeOf, rank, titleOf, tokens } from "../../lib/search";
import type { Lesson } from "../types";
import { scene } from "./scene";

const parcel = 0, app = 2, parts = 3, lamp = 5;
const size = model.vector.size;
const right = rank("meaning", parcel)[0]!;
const second = rank("meaning", parcel)[1]!;
const sizePage = data.pages.find((p) => p.id === "parcel-size")!;
const count = tokens(`${sizePage.title} ${sizePage.body}`).filter((t) => t === "parcel").length;
const base = ["question", "pages", "search", "prompt", "model", "answer"] as const;

export const embed: Lesson = {
  id: "embed", chapter: "search", title: "Text as points", minutes: 9, question: "embed",
  see: "You will see how a computer finds the right page, even when it uses other words than the question.",
  steps: [
    {
      kind: "show", title: "The right page uses other words",
      keep: "Word search misses pages that say the same thing in other words.",
      pipe: { show: [...base], focus: "search" },
      beats: [
        { say: "A customer writes: “My parcel never showed up.” Search must find the help page that fits.", pic: "The question, and two help pages: “Parcel size limits” and “Lost deliveries”.", panel: scene("words", 0) },
        { say: `The simplest search looks for the same words. The page about sizes has the word “parcel” ${count} times, so it wins.`, pic: "Each “parcel” on the page “Parcel size limits” lights up.", panel: scene("words", 1) },
        { say: "But the customer needs the page “Lost deliveries”. It never says “parcel”, so word search can’t find it.", pic: "The page “Lost deliveries” has no marked word. It is the right page.", panel: scene("words", 2) },
      ],
    },
    {
      kind: "choice",
      teach: ["Deskly has a page “Instalment plans”: you can split a price into monthly payments. It also has a page “Spare parts”."],
      ask: "“How do I pay in parts?” Which page does word search put first?",
      options: ["Instalment plans", titleOf[rank("keyword", parts)[0]!.page]!, "Lost deliveries"], ok: 1,
      miss: { 0: "This is the page that the customer needs. But it does not contain the word “parts”.", 2: "This page has neither “pay” nor “parts”." },
      hint: "Word search does not know what the customer means. It only compares words.",
      then: ["“Parts” is in the question and on the page “Spare parts”, so word search takes it. The customer wants to split a price, not to buy a screw."],
      panelAfter: { p: "results", q: parts, methods: ["keyword"], simple: true },
    },
    {
      kind: "show", title: "A text becomes a place on a map",
      keep: "An embedding is a list of numbers for a meaning. Similar meanings land close together.",
      beats: [
        { say: `We need a search that compares meaning. An [[embedding]] model helps: it reads a text and gives back a list of numbers.`, pic: `The page “Lost deliveries” goes in, and ${size} numbers come out.`, panel: scene("numbers", 0) },
        { say: `Our model gives ${size} numbers for every text. Think of them as an address: they say where the text belongs on a map.`, pic: "One point on an empty map, with the name “Lost deliveries”.", panel: scene("numbers", 1) },
        { say: "How does it know which texts are similar? In its training, it saw many pairs of texts that belong together. It learned to give them similar numbers.", pic: "Two texts about a missing package are joined by a short line. A text about a password is far away.", panel: scene("numbers", 6) },
        { say: "We do this once for every page. Pages with a similar meaning get similar numbers, so they land close together.", pic: "All help pages land on the map. The three lamp pages are neighbours.", panel: scene("numbers", 2) },
      ],
    },
    {
      kind: "pick-page", page: rank("meaning", app)[0]!.page,
      ask: "A customer writes: “The app keeps logging me out.” Click the page where this question will land.",
      hint: "Forget the words. What went wrong for this customer?",
      then: ["To be logged out means that the session ended. The question says it in other words, and it still lands next to “Session problems”."],
      panel: { p: "map" }, panelAfter: { p: "map", q: app },
    },
    {
      kind: "show", title: "The question lands on the same map",
      keep: "Vector search takes the pages that are closest to the question. The score is cosine similarity.",
      beats: [
        { say: "Back to the parcel. When the question comes in, the same model turns it into numbers too. So it gets its own place on the map.", pic: "The question lands on the map.", panel: scene("numbers", 3) },
        { say: "It lands next to “Lost deliveries”, and they share no word that helps. The search takes the closest pages. This is [[vector|vector search]], because such a list of numbers is called a vector.", pic: "Lines run from the question to the closest pages.", panel: scene("numbers", 4) },
        { say: `The score for “close” is called [[cosine|cosine similarity]]. It can’t go above 1. Look at the distance to the others: here ${right.score.toFixed(2)} wins clearly, because the next page has only ${second.score.toFixed(2)}.`, pic: `“Lost deliveries” is first with ${right.score.toFixed(2)}, and “Parcel size limits” is second with ${second.score.toFixed(2)}.`, panel: scene("numbers", 5) },
        { say: `It is not always right. The question about a broken lamp lands next to the lamps. The guarantee page, which has the answer, is only at place ${placeOf("meaning", lamp)}.`, pic: "Lines run to three lamp pages. The guarantee page is in fourth place.", panel: scene("numbers", 7) },
      ],
    },
    {
      kind: "order",
      ask: "Put the steps of vector search in order.",
      items: ["Turn every page into numbers, and save them", "A customer asks a question", "Turn the question into numbers with the same model", "Take the pages with the highest score"],
      hint: "The pages are ready before the first customer arrives.",
      then: ["The pages need this work only once, until their text changes. After that, only the new question needs numbers, and then it is compared with the saved pages.", "Now try other questions on the map."],
      panel: scene("numbers", 5), panelAfter: { p: "map", q: 4, free: true },
    },
    {
      kind: "show", title: "Each model draws its own map",
      keep: "Questions and pages must use the same embedding model.",
      pipe: { show: [...base], focus: "search" },
      beats: [
        { say: "A better embedding model comes out. It gives other numbers, so the same pages stand at other places.", pic: "Two maps with the same six pages. The places are different.", panel: scene("models", 0) },
        { say: "If only the questions use the new model, they land at the wrong place on the old map.", pic: "The parcel question lands next to “Session problems” on the old map.", pipe: { show: [...base], focus: "search", notes: { question: { t: "new model" }, pages: { t: "old model", tone: "bad" } } }, panel: scene("models", 1) },
        { say: "So first give every page new numbers from the new model. Then switch pages and questions together.", pic: "On the new map, the question lands next to “Lost deliveries” again.", pipe: { show: [...base], focus: "search", notes: { question: { t: "new model" }, pages: { t: "new model", tone: "ok" } } }, panel: scene("models", 2) },
      ],
    },
    {
      kind: "choice",
      ask: "A colleague adds 100 new pages with a newer embedding model. The old pages and the questions keep the old model. What happens?",
      options: ["The new pages are found more often, because the model is better", "The new pages stand at wrong places, so search finds them badly", "Nothing changes, until the questions use the newer model too"], ok: 1,
      miss: { 0: "A better model does not help when its numbers belong to another map.", 2: "The new pages are in the search already, with numbers that do not fit the old ones." },
      hint: "Which map do the new pages belong to, and which map does the question use?",
      then: ["When both models give lists of the same length, there is no error message. The new pages just come up for the wrong questions, or never. So save the name of the model next to the numbers."],
      pipe: { show: [...base], focus: "search" },
      panel: scene("models", 0), panelAfter: scene("models", 3),
    },
    {
      kind: "show", title: "The whole picture",
      keep: "Meaning becomes a place, and search takes the closest pages.",
      beats: [
        {
          say: "Follow the parcel question to its answer. This search compares meaning, not words.", pic: "A dot moves from the question through search, prompt and model to the answer.",
          pipe: { show: [...base], ride: ["question", "search", "prompt", "model", "answer"] },
          panel: { p: "walk", stops: [
            { at: "question", text: "“My parcel never showed up.”" },
            { at: "search", text: "The question becomes numbers. “Lost deliveries” is the closest page." },
            { at: "prompt", text: "The page goes in, next to the question." },
            { at: "model", text: "It reads the page and writes." },
            { at: "answer", text: "“Wait two working days, then tell us from the Orders page.”" },
          ] },
        },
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
