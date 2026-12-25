import data from "../../data/model.json";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const years = Object.keys(data.year).filter((y) => /^\d+$/.test(y)).sort();
const runs = data.runs;
const [first, second] = data.next;
const ride: NodeId[] = ["question", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: ride, focus: at, past: ride.slice(0, ride.indexOf(at)) });

export const model: Lesson = {
  id: "model", chapter: "search", title: "How LLMs work", line: "It writes one likely word at a time", minutes: 11, question: "model",
  see: `How a real model chooses its words, and why it gives different answers when you ask the same question ${runs} times.`,
  steps: [
    {
      id: "next", kind: "show", title: "One word at a time",
      keep: "A language model writes one likely word after another.",
      beats: [
        { say: "Here is the start of a message from a shop. The last part is still missing.\nYou can probably guess the next word.", pic: "The text “Thank you for your order. Your lamp will”, and then a gap.", panel: scene("grow", 0) },
        { say: "A [[model|language model]] does the same. It has read a huge amount of text, so it can guess too.\nIt gives each possible next word a chance. Here, “be” has the highest one.", pic: `A list of next words with their chances. “be” is first with ${first!.words[0]!.p}%.`, panel: scene("grow", 1) },
        { say: "Then the model picks one word and adds it to the text.\nThis time it picks “be”.", pic: "“be” moves from the list into the sentence.", panel: scene("grow", 2) },
        { say: "Now the text is one word longer. So the model looks at the whole text again, and gives new chances.\n“Shipped” comes first now.", pic: `A new list of words. “shipped” is first with ${second!.words[0]!.p}%.`, panel: scene("grow", 3) },
        { say: "It goes on like this, one word after another, until the message is complete.\nClick on a word to see what else was possible at this place.", pic: "The sentence grows to “Your lamp will be shipped within 24 hours”. Each new word is a button that opens its list.", panel: scene("grow", 4) },
        { say: "ChatGPT and Claude write their answers in this way too.\nSo no finished answer is waiting somewhere. The answer grows, one word at a time.", pic: "The same sentence. Each new word is still a button.", panel: scene("grow", 4) },
      ],
    },
    {
      id: "next-ask", kind: "choice",
      ask: "A model has written “You can pay by credit”. What does it do next?",
      options: ["It looks up how this shop takes payments", "It picks a likely next word, such as “card”", "It plans the whole answer, and then writes it down"], ok: 1,
      miss: { 0: "It has nothing to look things up in. It only reads the text so far.", 2: "A model may plan a little ahead, but no finished answer is waiting. Each word is picked when the model gets there." },
      hint: "Think of what happened after “Your lamp will”.",
      then: [`We asked the model from the pictures. It gives “card” a chance of ${data.card[0]!.p}%. After that, it looks at the longer text and picks the next word.`],
    },
    {
      id: "luck", kind: "show", title: "Same question, different answers",
      keep: "The pick has some luck in it, so the same question can get different answers.",
      beats: [
        { say: `Let us go back to the first gap. There, “be” had a chance of ${first!.words[0]!.p}%, and other words had less.\nSo does the model always take “be”?`, pic: `One tall strip for the first gap. “be” fills ${first!.words[0]!.p}% of it, and “${first!.words[1]!.w}”, “${first!.words[2]!.w}” and the other words share the rest.`, panel: scene("pile", 0) },
        { say: "No. It picks with some luck, as if it throws a small ball at this strip without looking.\n“Be” has the most room, so it wins often. But now and then, another word wins.", pic: "Ten balls land on the strip: seven on “be”, two on “arrive” and one on “ship”.", panel: scene("pile", 1) },
        { say: `This happens at every word. So how different can the answers get?\nWe let the model finish the same sentence ${runs} times. Each dot is one answer.`, pic: `${runs} dots fall into five groups, from one day to more than a week.`, panel: scene("pile", 2) },
        { say: "The same text went in, and very different promises came out.\nThis is not an error. It comes from the luck in each pick.", pic: "Two of the answers: “within 24 hours” and “within 3 to 10 business days”.", panel: scene("pile", 3) },
        { say: "Is the luck good or bad? For ideas and stories it is good, because you want something new each time.\nBut a shop wants to promise the same delivery time to everybody.", pic: "The same two answers, and the five groups of dots.", panel: scene("pile", 3) },
        { say: `So there is a setting for the luck. It is called [[temperature]], and a lower value means less luck.\nAt 0, the model takes the most likely word each time. Now all ${data.shipZero["1 day"]} answers say 24 hours.`, pic: `All ${runs} dots move to “1 day or less”.`, panel: scene("pile", 4) },
      ],
    },
    {
      id: "luck-ask", kind: "choice",
      ask: "A customer asks your assistant for a gift idea and gets “a lamp”. A friend asks the same and gets “a chair”. Why?",
      options: ["The model learned something from the first customer", "Both words were likely, and the model picked by luck", "One of the two answers comes from an error"], ok: 1,
      miss: { 0: "A model does not learn while it answers. Both questions met the same model.", 2: "Two different answers are normal. Nothing went wrong." },
      hint: `Think of the ${runs} dots.`,
      then: ["When several next words are likely, the luck decides. A lower temperature makes the answers more alike."],
    },
    {
      id: "true", kind: "show", title: "Likely is not the same as true",
      keep: "A model says likely things. They are not always true.",
      beats: [
        { say: `The model takes likely words. But are they also true?\nLet us test it. We asked ${runs} times for the capital of Nepal, and all ${data.capital.Kathmandu} answers are right.`, pic: `${data.capital.Kathmandu} dots in one group, “Kathmandu”.`, panel: scene("facts", 0) },
        { say: "Before anybody used this model, it read a huge amount of text. This time is called its [[training]].\nMany of these texts name Kathmandu. So here, the likely word is also the true one.", pic: "Lines of text with the word “Kathmandu” marked in each.", panel: scene("facts", 1) },
        { say: "Now we ask about a shop: in which year did Deskly open?\nLook at the text from the training. Can you find Deskly in it?", pic: "The question about Deskly, and lines of text about shops and years.", panel: scene("facts", 2) },
        { say: "It is not there. It can’t be, because we made this shop up for the course.\nSo the model never read about it. Will it say “I don’t know”?", pic: "A line under the text: nothing about Deskly.", panel: scene("facts", 3) },
        { say: `No. It gives us a year each time, and we got ${years.length} different years.\nEach one sounds normal, and each one is made up.`, pic: `${runs} dots spread over ${years.length} years, from ${years[0]} to ${years.at(-1)}.`, panel: scene("facts", 4) },
        { say: "The model did the same both times: it wrote likely words.\nFor a well-known fact, they are mostly true. For a fact that it never read, they only sound true.", pic: `The same dots, spread over ${years.length} years.`, panel: scene("facts", 4) },
      ],
    },
    {
      id: "true-ask", kind: "choice",
      ask: "A model wrote these three sentences for your team. Which one do you check first?",
      options: ["“Water boils at 100 °C at sea level.”", "“Our support team answers the phone until 18:00.”", "“Paris is the capital of France.”"], ok: 1,
      miss: { 0: "The model read this in many texts, so the likely words are also true.", 2: "The model read this in many texts, so the likely words are also true." },
      hint: "Which of these facts could not be in its training text?",
      then: ["The training text does not contain your team’s phone hours. So “18:00” is only a time that sounds normal."],
    },
    {
      id: "sees", kind: "show", title: "Everything that the model can see",
      keep: "The model knows its training and the prompt, and nothing else.",
      beats: [
        { say: "The training is over, so how can a model learn something about us? We have to write it down.\nFor each answer, the app sends one text to the model. This text is called the [[prompt]].", pic: "A sheet with the name Prompt. A customer’s question stands on it.", panel: scene("memory", 0) },
        { say: "Think of it as one sheet of paper. The model knows its training and this sheet, and nothing else.\nIt can’t see your files, your database or yesterday’s chat.", pic: "Files, database and yesterday’s chat stand outside the sheet, each with a cross.", panel: scene("memory", 1) },
        { say: "Here is what this means. On Monday, you tell an assistant that you ordered the brass lamp.\nOn Tuesday, you open a new chat and ask which lamp it was.", pic: "Two sheets. Monday has the message “I ordered the brass lamp.” Tuesday has the question “Which lamp did I order?”", panel: scene("memory", 2) },
        { say: `We tried this ${runs} times. ${data.lampAlone.other === runs ? "Not one answer names the lamp" : `Only ${runs - data.lampAlone.other} answers name the lamp`}.\nMonday’s message is not on the new sheet, so the model does not know about it.`, pic: `All ${data.lampAlone.other} dots are under “something else”.`, panel: scene("memory", 3) },
        { say: "But the app can help. It saves Monday’s message, and now it puts it on the new sheet too, above the question.", pic: "The message moves from Monday’s sheet to Tuesday’s sheet.", panel: scene("memory", 4) },
        { say: `Now ${data.lampAgain.brass} of ${runs} answers say “brass”.\nThe other ${data.lampAgain.other} still miss it, although it is right there. So the prompt helps a lot, but it is not a guarantee.`, pic: `${data.lampAgain.brass} dots move to “brass”.`, panel: scene("memory", 5) },
      ],
    },
    {
      id: "sees-ask", kind: "choice",
      ask: "A chat app greets you by the name that you typed last week. How does it know your name?",
      options: ["The model learned your name last week", "The app saved it and puts it into the prompt", "The model looked it up in the app’s database"], ok: 1,
      miss: { 0: "The model keeps nothing between two answers.", 2: "The model can’t open a database. It only reads the prompt." },
      hint: "What had to happen before the model could say “brass”?",
      then: ["A model has no memory. When an app seems to remember, it sends the old text again in the prompt."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Question, prompt, model, answer: this is the core of an AI assistant.",
      beats: [
        { say: "These four boxes are the core of an AI assistant. Let us follow one question through them.", pic: "Four boxes in a row: question, prompt, model, answer. The box “Question” is marked, with the text “Which lamp did I order?”", pipe: stop("question"), panel: { p: "stop", lines: ["“Which lamp did I order?”"] } },
        { say: "The app writes the prompt. Everything that the model has to know for this answer must be in it.", pic: "The box “Prompt” is marked. It holds the old message and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: ["“I ordered the brass lamp.”", "“Which lamp did I order?”"] } },
        { say: "The model reads the prompt. Then it picks one likely word after another, with some luck.", pic: "The box “Model” is marked, with the start of a sentence.", pipe: stop("model"), panel: { p: "stop", lines: ["“You ordered the …”"] } },
        { say: "The answer sounds good, and here it is right. But likely is not the same as true, so we still check what matters.", pic: "The box “Answer” is marked, with the finished answer.", pipe: stop("answer"), panel: { p: "stop", lines: ["“You ordered the brass lamp.”"] } },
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
