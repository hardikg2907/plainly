import data from "../../data/model.json";
import type { Lesson } from "../types";
import { scene } from "./scene";

const base = ["question", "model", "answer"] as const;
const full = ["question", "prompt", "model", "answer"] as const;
const years = Object.keys(data.year).filter((y) => /^\d+$/.test(y)).length;
const runs = data.runs;

export const model: Lesson = {
  id: "model", chapter: "search", title: "What a language model does", minutes: 8, question: "model",
  see: `You will see a real model choose its words, and answer the same question ${runs} times.`,
  steps: [
    {
      id: "next", kind: "show", title: "One word at a time",
      keep: "A language model writes one likely word after another.",
      pipe: { show: [...base], focus: "model" },
      beats: [
        { say: "Here is the start of a message from a shop. You can probably guess the next word.", pic: "The text “Thank you for your order. Your lamp will”, and then a gap.", panel: scene("grow", 0) },
        { say: "A [[model|language model]] does the same. It has read a huge amount of text, so it can give every possible next word a chance.", pic: `Likely next words with their chances. “be” is first with ${data.next[0]!.words[0]!.p}%.`, panel: scene("grow", 1) },
        { say: "It picks one word and adds it. Then it reads the longer text and does the same again.", pic: `“be” moves into the sentence. New words come up, and “shipped” is first with ${data.next[1]!.words[0]!.p}%.`, panel: scene("grow", 2) },
        { say: "Word by word, the whole answer grows. ChatGPT and Claude also write in this way.", pic: "The sentence is now “Your lamp will be shipped within 24 hours”. Under it is the list for each of the four words.", panel: scene("grow", 3) },
      ],
    },
    {
      id: "next-ask", kind: "choice",
      ask: "A model has written “You can pay by credit”. What does it do next?",
      options: ["It looks up how this shop takes payments", "It picks a likely next word, such as “card”", "It plans the whole answer, and then writes it down"], ok: 1,
      miss: { 0: "It has nothing to look things up in. It only reads the text so far.", 2: "A model may plan a little ahead, but no finished answer is waiting. Each word is picked when the model gets there." },
      hint: "Think of what happened after “Your lamp will”.",
      then: [`In our model, “card” has a chance of ${data.card[0]!.p}%. Then it reads the longer text and picks the word after that.`],
      panel: scene("grow", 3), panelAfter: scene("grow", 4),
    },
    {
      id: "luck", kind: "show", title: "Same question, different answers",
      keep: "The pick has some luck in it, so the same question can get different answers.",
      beats: [
        { say: "Often many next words are possible. The model does not always take the first one. It picks by luck, and likely words win more often.", pic: "After “shipped within”, five times are possible, and each has a small chance.", panel: scene("pile", 0) },
        { say: `So we let it finish this sentence ${runs} times. Each dot is one answer.`, pic: `${runs} dots fall into five groups, from one day to more than a week.`, panel: scene("pile", 1) },
        { say: "The same text went in, and very different promises came out. Nothing is broken. The luck gives variety, and for ideas or stories you want that.", pic: "Two of the answers: “within 24 hours” and “within 3 to 10 business days”.", panel: scene("pile", 2) },
        { say: "You can turn the luck down with a setting called [[temperature]]. At 0, the model takes the most likely word each time. Some newer models no longer let you change it.", pic: `All ${runs} dots move to “1 day or less”.`, panel: scene("pile", 3) },
      ],
    },
    {
      id: "luck-ask", kind: "choice",
      ask: "A customer asks your assistant for a gift idea and gets “a lamp”. A friend asks the same and gets “a chair”. Why?",
      options: ["The model learned something from the first customer", "Both words were likely, and the model picked by luck", "One of the two answers comes from an error"], ok: 1,
      miss: { 0: "A model does not learn while it answers. Both questions met the same model.", 2: "Two different answers are normal. Nothing went wrong." },
      hint: `Think of the ${runs} dots.`,
      then: ["When several next words are likely, the luck decides. A lower temperature makes the answers more alike."],
      panel: scene("pile", 2),
    },
    {
      id: "true", kind: "show", title: "Likely is not the same as true",
      keep: "A model says likely things. They are not always true.",
      beats: [
        { say: `We asked ${runs} times for the capital of Nepal. All ${data.capital.Kathmandu} answers are right.`, pic: `${data.capital.Kathmandu} dots in one group, “Kathmandu”.`, panel: scene("facts", 0) },
        { say: "The model read “Kathmandu” again and again in its [[training]] text. So here the likely word is also the true one.", pic: "Lines of text with the word “Kathmandu” marked in each.", panel: scene("facts", 1) },
        { say: "Now a question about Deskly, a shop that we made up for this course. The model never read a word about it.", pic: "Lines of text about shops and years, but nothing about Deskly.", panel: scene("facts", 2) },
        { say: `It answers anyway, with ${years} different years. Each one sounds normal, and each one is made up.`, pic: `${runs} dots spread over ${years} years, from ${Object.keys(data.year).filter((y) => /^\d+$/.test(y)).sort()[0]} to ${Object.keys(data.year).filter((y) => /^\d+$/.test(y)).sort().at(-1)}.`, panel: scene("facts", 3) },
      ],
    },
    {
      id: "true-ask", kind: "choice",
      ask: "A model wrote these three sentences for your team. Which one do you check first?",
      options: ["“Water boils at 100 °C at sea level.”", "“Our support team answers the phone until 18:00.”", "“Paris is the capital of France.”"], ok: 1,
      miss: { 0: "The model read this in many texts, so the likely words are also true.", 2: "The model read this in many texts, so the likely words are also true." },
      hint: "Which of these facts could not be in its training text?",
      then: ["The training text does not contain your team’s phone hours. So “18:00” is only a time that sounds normal."],
      panel: scene("facts", 3),
    },
    {
      id: "sees", kind: "show", title: "Everything that the model can see",
      keep: "The model knows its training and the prompt, and nothing else.",
      beats: [
        { say: "Your app sends one text to the model for each answer. This text is called the [[prompt]].", pic: "A box with the name Prompt holds the question. Next to it is the model.", pipe: { show: [...full], focus: "prompt" }, panel: scene("memory", 0) },
        { say: "The model knows its training and this prompt. It can’t see your files, your database or yesterday’s chat.", pic: "Files, database and yesterday’s chat stand outside, each with a cross.", panel: scene("memory", 1) },
        { say: `On Monday you say which lamp you ordered. On Tuesday you ask about it in a new chat. ${data.lampAlone.other === runs ? `None of ${runs} answers knows` : "Most answers don’t know"} the lamp.`, pic: `The message from Monday is outside the prompt. All ${data.lampAlone.other} dots are under “something else”.`, panel: scene("memory", 2) },
        { say: `Now the app puts Monday’s message into the prompt too. ${data.lampAgain.brass} of ${runs} answers say “brass”. The others still miss it, so the prompt helps but does not guarantee.`, pic: `The message moves into the prompt, and ${data.lampAgain.brass} dots move to “brass”.`, panel: scene("memory", 3) },
      ],
    },
    {
      id: "sees-ask", kind: "choice",
      ask: "A chat app greets you by the name that you typed last week. How does it know your name?",
      options: ["The model learned your name last week", "The app saved it and puts it into the prompt", "The model looked it up in the app’s database"], ok: 1,
      miss: { 0: "The model keeps nothing between two answers.", 2: "The model can’t open a database. It only reads the prompt." },
      hint: "What had to happen before the model could say “brass”?",
      then: ["A model has no memory. When an app seems to remember, it sends the old text again in the prompt."],
      panel: scene("memory", 3),
    },
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "Question, prompt, model, answer: this is the core of an AI assistant.",
      beats: [
        {
          say: "Follow one question from start to end. This is the core of an AI assistant. The next lessons add parts around it.", pic: "A dot moves from the question to the prompt, the model and the answer.",
          pipe: { show: [...full], ride: [...full] },
          panel: { p: "walk", stops: [
            { at: "question", text: "Someone types a question." },
            { at: "prompt", text: "The app puts it into one text, with everything that the model needs to know." },
            { at: "model", text: "The model picks one likely word after another, with some luck." },
            { at: "answer", text: "The answer sounds good. It can still be wrong." },
          ] },
        },
      ],
    },
  ],
  links: [
    { title: "Large Language Models explained briefly", from: "3Blue1Brown", url: "https://www.youtube.com/watch?v=LPZh9BOjkQs", type: "Video", length: "8 min", why: "The same idea with beautiful pictures, and a look inside the model." },
  ],
  sources: [
    { title: "Glossary", from: "Claude docs", url: "https://platform.claude.com/docs/en/about-claude/glossary", year: 2026, backs: "A model predicts the next word, and temperature changes how random the choice is." },
    { title: "Tracing the thoughts of a large language model", from: "Anthropic", url: "https://www.anthropic.com/research/tracing-thoughts-language-model", year: 2025, backs: "Claude writes one word at a time, and it can plan some words ahead." },
    { title: "Prompt design strategies", from: "Gemini API docs", url: "https://ai.google.dev/gemini-api/docs/prompting-strategies", year: 2026, backs: "Temperature 0 takes the most likely choice, and newer Gemini models ignore the setting." },
    { title: "When Not to Trust Language Models", from: "Mallen and others", url: "https://arxiv.org/abs/2212.10511", year: 2022, backs: "Models remember well-known facts well, and rare facts badly." },
    { title: "Why Language Models Hallucinate", from: "OpenAI and Georgia Tech", url: "https://arxiv.org/abs/2509.04664", year: 2025, backs: "A model often guesses when it does not know, and the guess sounds sure." },
    { title: "Using the Messages API", from: "Claude docs", url: "https://platform.claude.com/docs/en/build-with-claude/working-with-messages", year: 2026, backs: "The model keeps nothing between two calls, so the app sends the old messages again." },
  ],
};
