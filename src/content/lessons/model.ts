import deep from "../../data/model-deep.json";
import data from "../../data/model.json";
import logits from "../../../public/data/model_logits.json";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";
import { DOUBLE_LOGITS, SOFT_SQUARES, TOP_K, TRUST, WARM_MISSES } from "../../lesson/scenes/model-deep.data";

const years = Object.keys(data.year).filter((y) => /^\d+$/.test(y)).sort();
const runs = data.runs;
const [first, second] = data.next;
const ride: NodeId[] = ["question", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: ride, focus: at, past: ride.slice(0, ride.indexOf(at)) });

/** Each number as its share of the total, in percent. */
const shares = (list: number[]) => list.map((x) => (100 * x) / list.reduce((a, b) => a + b, 0));
const one = (x: number) => x.toFixed(1);
const num = (x: number) => x.toLocaleString("en-US", { maximumFractionDigits: 2 });

// The three likeliest words of the first gap, without the other words.
const [be, arrive, ship] = first!.words.slice(0, 3).map((w) => w.p) as [number, number, number];
const squares = [be * be, arrive * arrive, ship * ship], roots = [be, arrive, ship].map(Math.sqrt);
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
// Made-up scores, small enough to work out by hand.
const MADE = [2, 1, 0], raised = MADE.map(Math.exp);
const [, softArrive] = shares(raised) as [number, number, number];
// The shares of the rounded results, which are the numbers that the reader has.
const shown = raised.map((x) => +one(x));
const [soft] = shares(shown) as [number];

const right = (filters: string, T: number) => deep.sweep.totals.find((r) => r.filters === filters && r.T === T)!;
const hot = right("pure", 2), cut = right("cut", 2);
const picks = deep.first.picks, double = deep.first.samples["2"];
const listed = Object.values(logits);
const listedBe = shares(listed.map((x) => Math.exp(x / 2)))[0]!;
const judged = deep.sure.filter((r) => r.right !== null);
const sureOf = (answer: string) => Math.round(100 * judged.find((r) => r.answer === answer)!.chance);
/** How many times likelier a word with 70% is than a made-up one with 0.01%, after the square root. */
const RARE = 0.01, ratio = be / RARE;

export const lesson: Lesson = {
  id: "model", chapter: "search", title: "How LLMs work", line: "It writes one likely word at a time", minutes: 31, question: "model",
  see: `How a real model chooses its words, and why it gives different answers when you ask the same question ${runs} times.`,
  builds: "A next-word picker in Python.",
  steps: [
    {
      id: "next", kind: "show", title: "One word at a time",
      keep: "A language model writes one likely token after another.",
      beats: [
        { say: "You have seen ChatGPT write an answer. How does it do that?\nTake a smaller job first. This message from Deskly, an online shop, stops early. Which word would you write next?", pic: "A message from the online shop Deskly: “Thank you for your order. Your lamp will”, and then a gap.", panel: scene("grow", 0) },
        { say: "A computer can guess it too, with a **[[model|large language model]]**, or LLM.\nThis is a program that has read a huge amount of text. So it knows which words often follow.", pic: "Under the message, lines of text go into a box, “Large language model (LLM)”.", panel: scene("grow", 1) },
        { say: `We asked a small LLM that runs on one computer. It gives each possible next word a **[[probability]]**: how likely it is, from 0% to 100%.\n“Be” is highest, with ${first!.words[0]!.p}%.`, pic: `A list of next words with their probabilities. “be” is first with ${first!.words[0]!.p}%.`, panel: scene("grow", 2) },
        { say: "Then the model picks one word and adds it to the text.\nThis time it picks “be”.", pic: "“be” moves from the list into the sentence.", panel: scene("grow", 3) },
        { say: "Now the text is one word longer. All of it counts for the next word, so the model gives new probabilities.\n“Shipped” comes first now.", pic: `A new list of words. “shipped” is first with ${second!.words[0]!.p}%.`, panel: scene("grow", 4) },
        { say: "It goes on like this, one word after another, until the message is complete.\nClick on a word to see what else was possible at this place.", pic: "The sentence grows to “Your lamp will be shipped within 24 hours”. Each new word is a button that opens its list.", panel: scene("grow", 5) },
        { say: "ChatGPT and Claude write their answers in this way too.\nSo no finished answer is waiting somewhere. **The answer grows while you watch.**", pic: "The same sentence. Each new word is still a button.", panel: scene("grow", 5) },
        { say: `The model does not always pick a whole word. Take “earbuds”, from a customer’s message to Deskly: our model writes it in ${data.tokens.length} parts.\nSuch a part, or a short whole word, is a **[[token]]**. The model picks tokens.`, pic: `The word “earbuds”, and under it its parts: ${data.tokens.map((t) => `“${t.trim()}”`).join(", ")}.`, panel: scene("grow", 6) },
      ],
    },
    {
      id: "next-ask", kind: "choice",
      ask: "A model has written “You can pay by credit”. What does it do next?",
      options: ["It looks up how this shop takes payments", "It picks a likely next token, such as “card”", "It plans the whole answer, and then writes it down"], ok: 1,
      miss: { 0: "It has nothing to look things up in. It only reads the text so far.", 2: "A model may plan a little ahead, but no finished answer is waiting. Each token is picked when the model gets there." },
      hint: "Think of what happened after “Your lamp will”.",
      then: [`We asked the same model. It gives “card” a probability of ${data.card[0]!.p}%. Then it reads the longer text and picks the next token.`],
    },
    {
      id: "luck", kind: "show", title: "Same question, different answers",
      keep: "The model samples each token by its probability, so the same question can get different answers.",
      beats: [
        { say: `Let us go back to the first gap. There, “be” had a probability of ${first!.words[0]!.p}%, and the other tokens had less.\nSo does the model always take “be”?`, pic: `One tall strip for the first gap. “be” fills ${first!.words[0]!.p}% of it, and “${first!.words[1]!.w}”, “${first!.words[2]!.w}” and the other words share the rest.`, panel: scene("pile", 0) },
        { say: "No. It picks at random by the probabilities, like a ball that lands on this strip. This is called **[[sampling]]**.\n“Be” has the largest part, so it wins often. But not always.", pic: "Ten balls land on the strip: seven on “be”, two on “arrive” and one on “ship”.", panel: scene("pile", 1) },
        { say: `This happens at every token. So how different can the answers get?\nWe let the model finish the message after “within” ${runs} times. **Each dot is one answer.**`, pic: `${runs} dots fall into five groups, from one day to more than a week.`, panel: scene("pile", 2) },
        { say: "The dots are grouped by delivery time. The same text went in, and **very different promises came out**.\nThis is not an error. It comes from sampling.", pic: "Two of the answers: “within 24 hours” and “within 3 to 10 business days”.", panel: scene("pile", 3) },
        { say: "Is it good that the model samples? For ideas and stories it is, because you want something new each time.\nBut Deskly wants to promise the same delivery time to everybody.", pic: "The same two answers, and the five groups of dots.", panel: scene("pile", 3) },
        { say: `So there is a sampling setting for this. It is called **[[temperature]]**, and a lower value makes the answers less random.\nAt 0, the model takes the most likely token each time. Now all ${data.shipZero["1 day"]} answers say 24 hours.`, pic: `All ${runs} dots move to “1 day or less”.`, panel: scene("pile", 4) },
        { say: "Now everybody gets the same promise. But **nobody told the model** how long Deskly needs to deliver.\nSo is “24 hours” true?", pic: "Under the dots: the model was never told the delivery time.", panel: scene("pile", 5) },
      ],
    },
    {
      id: "luck-ask", kind: "choice",
      ask: "A customer asks your assistant for a gift idea and gets “a lamp”. A friend asks the same and gets “a chair”. Why?",
      options: ["The model learned something new from the first customer", "Both were likely, and the model sampled one", "One of the two answers comes from an error"], ok: 1,
      miss: { 0: "A model does not learn while it answers. Both questions met the same model.", 2: "Two different answers are normal. Nothing went wrong." },
      hint: `Think of the ${runs} dots.`,
      then: ["When several next tokens are likely, sampling can pick any of them. A lower temperature makes the answers more alike."],
    },
    {
      id: "true", kind: "show", title: "Likely is not the same as true",
      keep: "A model says likely things. They are not always true.",
      beats: [
        { say: `The model takes likely tokens. When is a likely answer also true?\nTest it first with a known fact. We asked ${runs} times for the capital of Nepal, and **all ${data.capital.Kathmandu} answers are right**.`, pic: `${data.capital.Kathmandu} dots in one group, “Kathmandu”.`, panel: scene("facts", 0) },
        { say: "Why is it right each time? Before you ever use a model, it reads a huge amount of text. This is called its **[[training]]**.\nSay many of those texts name Kathmandu. Then the likely answer is also the true one.", pic: "Lines of training text with the word “Kathmandu” marked in each.", panel: scene("facts", 1) },
        { say: "Now ask about Deskly: in which year did it open?\nSay the model read lines like these. Can you find Deskly in them?", pic: "The question about Deskly, and lines of text about shops and years.", panel: scene("facts", 2) },
        { say: "You can’t. Nothing in these lines is about Deskly.\nBut the model still has to pick a likely next token. Will it say “I don’t know”?", pic: "A line under the text: nothing about Deskly.", panel: scene("facts", 3) },
        { say: `No. We asked for a year, and it gave a year each time: ${years.length} different years.\nEach one sounds normal, and **none comes from a fact**.`, pic: `${runs} dots spread over ${years.length} years, from ${years[0]} to ${years.at(-1)}.`, panel: scene("facts", 4) },
        { say: "The model did the same both times: it wrote likely tokens.\nFor a well-known fact, they are mostly true. For a fact that it never read, **they only sound true**.", pic: `The same dots, spread over ${years.length} years.`, panel: scene("facts", 4) },
      ],
    },
    {
      id: "true-ask", kind: "choice",
      ask: "A model wrote these three sentences for your team. Which one do you check first?",
      options: ["“Water boils at 100 degrees Celsius at sea level.”", "“Our support team answers the phone until 18:00.”", "“Paris is the capital of France, on the river Seine.”"], ok: 1,
      miss: { 0: "Many texts in its training say this, so here the likely words are also true.", 2: "Many texts in its training name this capital, so here the likely words are also true." },
      hint: "Which of these facts could not be in its training text?",
      then: ["The training text does not contain your team’s phone hours. So “18:00” is only a time that sounds normal."],
    },
    {
      id: "sees", kind: "show", title: "Everything that the model can see",
      keep: "The model knows its training and the prompt, and nothing else.",
      beats: [
        { say: "The training is over, and Deskly’s facts were not in it. How can the model get them?\nYou write them down. For each answer, your app sends one text to the model, called the **[[prompt]]**.", pic: "A sheet with the name Prompt. Say your app writes on it who the assistant is, and the delivery time. Under that stands a customer’s question.", panel: scene("memory", 0) },
        { say: "Think of it as one sheet of paper. The model knows **its training and this sheet**, and nothing else.\nBy itself, it can’t see your files, your database or yesterday’s chat.", pic: "Files, database and yesterday’s chat stand outside the sheet, each with a cross.", panel: scene("memory", 1) },
        { say: "Here is what this means. On Monday, you tell an assistant that you ordered the brass lamp.\nOn Tuesday, you open a new chat and ask which lamp it was.", pic: "Two sheets. Monday has the message “I ordered the brass lamp.” Tuesday has the question “Which lamp did I order?”", panel: scene("memory", 2) },
        { say: `We tried this ${runs} times. ${data.lampAlone.other === runs ? "Not one answer names the lamp" : `Only ${runs - data.lampAlone.other} answers name the lamp`}.\nMonday’s message is not on the new sheet, so the model does not know about it.`, pic: `All ${data.lampAlone.other} dots are under “something else”.`, panel: scene("memory", 3) },
        { say: "But your app can help. It saves Monday’s message, and now it puts it on the new sheet too, above the question.", pic: "A copy of the message moves from Monday’s sheet to Tuesday’s sheet.", panel: scene("memory", 4) },
        { say: `Now ${data.lampAgain.brass} of ${runs} answers say “brass”.\nThe other ${data.lampAgain.other} still miss it, although it is right there. So the prompt helps a lot, but **it is not a guarantee**.`, pic: `${data.lampAgain.brass} dots move to “brass”.`, panel: scene("memory", 5) },
        { say: "So the model keeps nothing from one call to the next. It is **[[stateless]]**.\nWhen a chat app seems to remember, it saved the old text and sends it again.", pic: "Monday’s message on Tuesday’s sheet has a label: saved by your app, and sent again.", panel: scene("memory", 6) },
      ],
    },
    {
      id: "sees-ask", kind: "choice",
      ask: "A user deletes last week’s messages in your chat app. Can the model still use them in its next answer?",
      options: ["Yes, because the model has read them once", "Only if your app still puts their text into the prompt", "No, because deleting them takes them out of its training"], ok: 1,
      miss: { 0: "The model is stateless. It keeps nothing from last week.", 2: "Your messages were not part of its training. The model saw them only in prompts." },
      hint: "What had to happen before the model could say “brass”?",
      then: ["The model has no memory of its own. When your app stops sending a text, the model no longer sees it."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Question, prompt, model, answer: this is the core of an AI assistant.",
      beats: [
        { say: "These four boxes are the core of an AI assistant. Let us follow one question through them.", pic: "Four boxes in a row: question, prompt, model, answer. The box “Question” is marked, with the text “Which lamp did I order?”", pipe: stop("question"), panel: { p: "stop", lines: ["“Which lamp did I order?”"] } },
        { say: "Your app writes the prompt. Everything that the model has to know for this answer **must be in it**.", pic: "The box “Prompt” is marked. It holds the old message and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: ["“I ordered the brass lamp.”", "“Which lamp did I order?”"] } },
        { say: "The model reads the prompt. Then it samples one likely token after another.", pic: "The box “Model” is marked, with the start of a sentence.", pipe: stop("model"), panel: { p: "stop", lines: ["“You ordered the …”"] } },
        { say: "The answer sounds good, and here it is right. But **likely is not the same as true**, so you still check what matters.", pic: "The box “Answer” is marked, with the finished answer.", pipe: stop("answer"), panel: { p: "stop", lines: ["“You ordered the brass lamp.”"] } },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You know that a model writes one likely token at a time, by sampling. It sees only its training and the prompt.\nNext, you calculate these probabilities yourself, see where a high temperature breaks, and build the sampling step in Python.",
    },
    {
      id: "why", kind: "show", title: "Why not always take the top token?",
      keep: "Greedy decoding always takes the likeliest token. Sampling gives variety, and temperature sets how much.",
      beats: [
        { say: "The simplest program takes the likeliest token each time. This is called **[[greedy-decoding|greedy decoding]]**.\nIt is what temperature 0 does. So why not always do that?", pic: "Three bars for the first gap. “be” is marked as taken every time.", panel: scene("why", 0) },
        { say: "Then every customer gets the same words. That is good for a delivery time, but not for a gift idea.\nAnd in long texts, such a program often **starts to repeat itself**.", pic: "Two customers get the same words. Under them, a long answer in which one sentence comes again and again.", panel: scene("why", 1) },
        { say: "So you often sample, and you set the temperature as a number in your call to the model.\nSome newer models ignore this number, and others refuse the call.", pic: "A call with a prompt and a temperature of 0.5.", panel: scene("why", 2) },
        { say: "A tool such as Ollama or Hugging Face Transformers runs the model and does the sampling for you.\nBut when answers turn bad, you must know what the number does.", pic: "The call goes to a tool, and the tool runs the model.", panel: scene("why", 3) },
      ],
    },
    {
      id: "sharp", kind: "show", title: "A low temperature, by hand",
      keep: "Temperature 0.5: square each probability, then divide by the new total.",
      beats: [
        { say: `So [[temperature]] changes how random sampling is. But what does it do to the probabilities?\nTake the first gap again, with only three tokens: “be” ${be}%, “arrive” ${arrive}% and “ship” ${ship}%. We leave all others out.`, pic: `Three bars: be ${be}, arrive ${arrive}, ship ${ship}.`, panel: scene("sharpen", 0) },
        { say: `Temperature 0.5 has a simple rule. First, **square each probability**, which means multiply it by itself.\nThat gives ${num(squares[0]!)}, ${num(squares[1]!)} and ${num(squares[2]!)}.`, pic: `Each number becomes its square: ${num(squares[0]!)}, ${num(squares[1]!)} and ${num(squares[2]!)}.`, panel: scene("sharpen", 1) },
        { say: `These are not probabilities yet, so we divide each one by their total, ${num(sum(squares))}. For “be”, that is:\n${num(squares[0]!)} ÷ ${num(sum(squares))} = ${one(shares(squares)[0]!)}%`, pic: `The bar of “be” grows to ${one(shares(squares)[0]!)}%.`, panel: scene("sharpen", 2) },
      ],
    },
    {
      id: "sharp-ask", kind: "number",
      ask: `At temperature 0.5, the squares are ${num(squares[0]!)} for “be”, ${num(squares[1]!)} for “arrive” and ${num(squares[2]!)} for “ship”. What probability does “arrive” get, in percent?`,
      value: +one(shares(squares)[1]!), tolerance: 0.15, unit: "%",
      hint: "Add the three squares. Then divide the square of “arrive” by this total.",
      then: [`${num(squares[1]!)} ÷ ${num(sum(squares))} = ${one(shares(squares)[1]!)}%. It was ${arrive}% before. A low temperature gives the top token more, and takes it from the others.`],
    },
    {
      id: "flat", kind: "show", title: "A high temperature, by hand",
      keep: "Temperature 2: take the square root of each probability, then divide by the new total.",
      beats: [
        { say: `Temperature 2 goes the other way: we take **the square root of each probability**. The square root of ${arrive} is ${num(roots[1]!)}, because ${num(roots[1]!)} × ${num(roots[1]!)} is ${arrive}.\nOur three become ${num(roots[0]!)}, ${num(roots[1]!)} and ${num(roots[2]!)}.`, pic: `Each number becomes its square root: ${num(roots[0]!)}, ${num(roots[1]!)} and ${num(roots[2]!)}.`, panel: scene("sharpen", 3) },
        { say: `Again we divide by the total. Now “be” has ${one(shares(roots)[0]!)}%, “arrive” ${one(shares(roots)[1]!)}% and “ship” ${one(shares(roots)[2]!)}%.\nThe three are closer together, so sampling takes the others more often.`, pic: "The three bars come closer to each other.", panel: scene("sharpen", 4) },
      ],
    },
    {
      id: "scores", kind: "show", title: "The model gives logits first",
      keep: "A model gives each token a logit. A logit is not a probability yet.",
      beats: [
        { say: "So far, we had probabilities. But where do they come from?\nThe model does not give them directly. First it gives each token a raw score, called a **[[logit]]**. A higher logit fits better.", pic: "Three tokens after “Your lamp will”, each with a logit that has no percent sign.", panel: scene("scores", 0) },
        { say: "Say the model gives the logits 3, 1 and −2. Can’t we just divide each by their total, 2?\nThat gives 150%, 50% and −100%. **No probability can be like that.**", pic: "The logits 3, 1 and −2, each divided by their total 2. The results 150% and −100% are crossed out.", panel: scene("scores", 1) },
      ],
    },
    {
      id: "softmax", kind: "show", title: "Softmax: from logits to probabilities",
      keep: "Softmax: raise e to each logit, then divide by the total.",
      beats: [
        { say: "The step from logits to probabilities is called **[[softmax]]**, and it has two moves.\nTake easier numbers: the logits 2 for “be”, 1 for “arrive” and 0 for “ship”.", pic: "The three tokens with the logits 2, 1 and 0.", panel: scene("softmax", 0) },
        { say: `The first move uses a fixed number, e, which is about 2.718. We raise it to each logit: “e to the 2” is e × e, and e to the 0 is 1.\nThat gives ${one(raised[0]!)}, ${one(raised[1]!)} and 1.`, pic: `Each logit becomes e to the logit: ${one(raised[0]!)}, ${one(raised[1]!)} and 1.`, panel: scene("softmax", 1) },
        { say: `Why this move? The result is **always above zero**, even for a logit below zero: e to the −2 is about ${Math.exp(-2).toFixed(2)}.\nAnd a higher logit still gives a larger result.`, pic: `A small line of results for the logits −2, 0 and 2. All are above zero.`, panel: scene("softmax", 2) },
        { say: `You know the second move: divide each result by the total, here ${one(sum(raised))}.\n“Arrive” gets ${one(raised[1]!)} ÷ ${one(sum(raised))}, which is about ${Math.round(softArrive)}%.`, pic: `The three results stand over their total ${one(sum(raised))}. The share of “arrive” appears.`, panel: scene("softmax", 3) },
      ],
    },
    {
      id: "softmax-ask", kind: "number",
      ask: `The first move of softmax gave ${one(raised[0]!)} for “be”, ${one(raised[1]!)} for “arrive” and 1 for “ship”. What probability does “be” get, in percent?`,
      value: +one(soft), tolerance: 0.35, unit: "%",
      hint: "Add the three results. Then divide the result of “be” by this total.",
      then: [`${one(shown[0]!)} ÷ ${one(sum(shown))} is about ${Math.round(soft)}%, or ${one(soft)}%. The other two tokens share the rest.`],
    },
    {
      id: "formula", kind: "show", title: "Where temperature goes",
      keep: "Temperature divides each logit before softmax.",
      beats: [
        { say: "And where is temperature in this? Before the first move, we divide each logit by it.\nAt 0.5, the logits 2, 1 and 0 become 4, 2 and 0. So the distance between them grows.", pic: "Each logit is divided by 0.5, and the gaps between the logits get larger.", panel: scene("softmax", 4) },
        { say: "Here is what you did for “be”, at temperature 1, as one formula.\nRaise e to the logit ÷ T. Then divide by the sum of this for all tokens.", pic: `The formula for the probability of one token, with ${one(raised[0]!)} ÷ (${one(raised[0]!)} + ${one(raised[1]!)} + 1) under it.`, panel: scene("softmax", 5) },
        { say: "What does 0.5 do to e to the logit? The logit doubles, and e to a doubled logit is the old result times itself.\nSo **each result is squared**.", pic: "Each logit doubles, and e to the new logit is the old result times itself.", panel: scene("softmax", 6) },
        { say: "By hand, you squared the probabilities, and not these results. Both end the same.\nEach squared probability is a squared result divided by 11.1². That divisor is the same for every token, so **the new total removes it**.", pic: "For each token, its probability squared is its result squared, divided by 11.1 squared.", panel: scene("softmax", 7) },
        { say: `Take “be” to the end. Its probability is ${SOFT_SQUARES.from}, and the square of it is ${SOFT_SQUARES.be}. All three squares add up to ${SOFT_SQUARES.total}, so “be” gets ${SOFT_SQUARES.share}.\nWith the results of logit ÷ 0.5: ${DOUBLE_LOGITS.be} ÷ ${DOUBLE_LOGITS.total}. That is ${DOUBLE_LOGITS.share} too.`, pic: `The two calculations for “be”, one under the other. Both end at ${SOFT_SQUARES.share}.`, panel: scene("softmax", 9) },
        { say: "And temperature 0? You can’t divide by zero.\nSo the program skips all this, and takes **the token with the top logit**: greedy decoding.", pic: "The three logits. “be” has the top logit and is marked as taken.", panel: scene("softmax", 8) },
      ],
    },
    {
      id: "strip", kind: "show", title: "One random number picks the token",
      keep: "The probabilities lie on a strip from 0 to 1. A random number picks the token at its place.",
      beats: [
        { say: "Now we have probabilities, so how does the program sample? It lays them side by side on a strip from 0 to 1.\nTake 0.7, which is 70%, then 0.2 and 0.1. “Be” reaches from 0 to 0.7, “arrive” up to 0.9.", pic: "A strip from 0 to 1: be up to 0.7, arrive up to 0.9, ship up to 1.", panel: scene("strip", 0) },
        { say: "Then the computer draws a random number from 0 up to 1. This number is the ball that you saw.\nThe token whose part holds the number wins.", pic: "A ball lands at 0.4 on the strip, inside “be”.", panel: scene("strip", 1) },
      ],
    },
    {
      id: "strip-ask", kind: "choice",
      ask: "On a strip, “be” has 0.7, “arrive” 0.2 and “ship” 0.1, in this order. The random number is 0.85. Which token wins?",
      options: ["“be”", "“arrive”", "“ship”"], ok: 1,
      miss: { 0: "“be” ends at 0.7, and 0.85 is behind that.", 2: "“ship” starts at 0.9, and 0.85 is before that." },
      hint: "Add the probabilities one by one, until the total is larger than 0.85.",
      then: ["“be” ends at 0.7 and “arrive” ends at 0.9. So 0.85 lies in the part of “arrive”."],
    },
    {
      id: "hot", kind: "show", title: "A test with facts",
      keep: "In our test, temperature 0 and 1 gave nearly all facts right.",
      beats: [
        { say: `Temperature changes how often other tokens win. What does that do to facts?\nWe asked our model five fact questions, ${right("pure", 0).of / deep.sweep.questions.length} times each, such as “What is the capital of Nepal?”`, pic: "Five fact questions, each with its answers as dots.", panel: scene("exam", 0) },
        { say: `A program can leave out very unlikely tokens, and here we left out none.\nAt temperature 0, **all ${right("pure", 0).of} answers were right**.`, pic: `Under each question, ${right("pure", 0).of / deep.sweep.questions.length} marks. All of them are ticks.`, panel: scene("exam", 1) },
        { say: `At temperature 1, ${right("pure", 1).right} answers were right.\nThe ${right("pure", 1).of - right("pure", 1).right} wrong ones are all answers to “${WARM_MISSES}”`, pic: `The same marks, with ${right("pure", 1).of - right("pure", 1).right} crosses in one row.`, panel: scene("exam", 2) },
      ],
    },
    {
      id: "hot-guess", kind: "choice", guess: true,
      ask: "We run the same questions at temperature 2, and any token can still win. How many of the 100 answers are right?",
      options: ["About 90", "About 50", "Fewer than 10"], ok: 2, miss: {},
      hint: "Temperature 2 brings the probabilities closer together.",
      then: [`Only ${hot.right} of ${hot.of} were right, all for one question, the chemical symbol for gold. For the capital of Nepal, we got 20 different answers in 20 tries.`],
    },
    {
      id: "rare", kind: "show", title: "Many rare tokens win together",
      keep: "At a high temperature, very many rare tokens together win more often than the good ones.",
      beats: [
        { say: "Here is how one of those answers about Nepal begins. The first letters are “Kath”, as in Kathmandu, a good start.\nAfter it, the answer falls apart into words from many languages, and pieces that mean nothing.", pic: "The first line of the answer: “Kath”, followed by words from many languages and pieces that mean nothing.", panel: scene("rare", 0) },
        { say: `Why? Take the first gap again, and say a strange token has ${RARE}% there. Then “be”, with ${be}%, is ${num(ratio)} times as likely.\nThe square root changes that: at temperature 2, “be” is only about ${Math.round(Math.sqrt(ratio))} times as likely.`, pic: `“be” against a strange token. The ratio falls from ${num(ratio)} to ${Math.round(Math.sqrt(ratio))}.`, panel: scene("rare", 1) },
        { say: "One strange token still wins very seldom. But a model knows very many tokens, and nearly all of them are strange here.\nTogether they get **a large part of the strip**.", pic: "The strip: the good words shrink, and very many thin slices fill most of it.", panel: scene("rare", 2) },
        { say: `We can see this after “Your lamp will”. With only the ${listed.length} likeliest tokens, temperature 2 gives “be” ${Math.round(listedBe)}%.\nThat looks fine. But this calculation **forgets all the other tokens**.`, pic: `A strip with ${listed.length} tokens. “be” fills ${Math.round(listedBe)}% of it.`, panel: scene("rare", 3) },
        { say: `With every token allowed, our model sampled “be” only ${double.be} times in ${picks}.\nAnd ${double.outside} of the ${picks} samples were not among those ${listed.length} tokens.`, pic: `${picks} samples: ${double.be} are “be”, and ${double.outside} fall outside the ${listed.length} tokens.`, panel: scene("rare", 4) },
      ],
    },
    {
      id: "cut", kind: "show", title: "Cut the list before sampling",
      keep: "top-k and top-p remove the unlikely tokens before the model samples.",
      beats: [
        { say: "So remove the strange tokens before you sample. The setting **[[top-k|top-k]]** does this.\nIt keeps only a fixed number of tokens, the likeliest ones.", pic: "“be”, “arrive” and “ship” with their probabilities. All other tokens are crossed out.", panel: scene("cut", 0) },
        { say: `With top-k 3, three tokens stay. Then divide each probability by their new total, ${TOP_K.total}. For “be”, that is:\n${TOP_K.rows[0]!.before} ÷ ${TOP_K.total} = ${TOP_K.rows[0]!.after}`, pic: `Under “top-k 3”, each probability before and after the division.`, panel: scene("cut", 1) },
        { say: "A second setting, **[[top-p|top-p]]**, keeps the likeliest tokens until their probabilities add up to a limit, such as 95%.\nSo the number of tokens changes from one place to the next.", pic: "Tokens are added from the top until their sum reaches 95%. The rest is greyed out.", panel: scene("cut", 2) },
        { say: `At temperature 2 again, but with top-k 20 and top-p 0.95, ${cut.right} answers were right. With every token, only ${hot.right}.\nTemperature 0 gave ${right("pure", 0).right}, so **for facts, start low**.`, pic: `Three bars: ${hot.right} right without the cut, ${cut.right} with it, and ${right("pure", 0).right} at temperature 0.`, panel: scene("cut", 3) },
      ],
    },
    {
      id: "cut-ask", kind: "choice",
      ask: "At temperature 0, your assistant always gives the same gift ideas. At temperature 2, with every token allowed, they turn into strange text. What do you set?",
      options: ["Temperature 0, and word the question differently each time", "Temperature near 1, with a top-p cut", "Temperature 2, with top-k 1, so nothing strange can come"], ok: 1,
      miss: { 0: "The ideas then change only when your words change. You would have to write new words for every customer.", 2: "top-k 1 keeps only the top token. That is greedy decoding again, so the ideas stay the same." },
      hint: "You want some randomness, but not every token on the strip.",
      then: ["A middle temperature keeps the ideas varied, and the cut removes the strange tokens."],
    },
    {
      id: "sure", kind: "show", title: "A high probability is not a proof",
      keep: "A high probability is a hint that an answer is right. It is not a proof.",
      beats: [
        { say: `What else can a probability tell you? A long word often comes as several tokens. The whole word needs every token, so we multiply their probabilities.\nDoes a high result mean that it is right?`, pic: "“Kathmandu” in four tokens, each with a probability. Their product is the probability of the answer.", panel: scene("sure", 0) },
        { say: `We asked ${judged.length} questions at temperature 0. We chose some of them to catch common wrong beliefs.\n“White”, for the skin of a polar bear, had ${sureOf("White")}%. It is wrong: **the skin is black.**`, pic: `The answer “White” with a bar at ${sureOf("White")}% and a cross.`, panel: scene("sure", 1) },
        { say: `And “Yamoussoukro”, the capital of Ivory Coast, was right with only ${sureOf("Yamoussoukro")}%.`, pic: `Under it, “Yamoussoukro” with a shorter bar at ${sureOf("Yamoussoukro")}% and a tick.`, panel: scene("sure", 2) },
        { say: `Above 50%, ${TRUST[0]!.right} of ${TRUST[0]!.of} answers were right. At 50% or less, only ${TRUST[1]!.right} of ${TRUST[1]!.of}.\nSo in our test, the probability was **a hint, and never a check**.`, pic: "Two bars: the share of right answers above 50%, and at 50% or less.", panel: scene("sure", 3) },
      ],
    },
    {
      id: "sure-ask", kind: "choice",
      ask: "A model tells a customer a return time, and gives the answer a probability of 90%. A teammate wants to send it without a check. What do you say?",
      options: ["Send it, because 90% is higher than the wrong answers that we saw", "Check it, because a likely answer can still be wrong", "Send it, as long as the temperature was 0"], ok: 1,
      miss: { 0: "Our test was small. It does not show that 90% is always right.", 2: "Temperature 0 takes the likeliest tokens. It does not make them true." },
      hint: "What does the probability measure?",
      then: ["The probability says how likely these tokens are for this model. It can’t say what your shop’s rule is."],
    },
    {
      id: "build", kind: "build", title: "Build the sampling",
      keep: "You wrote softmax with temperature, and sampling from the strip.",
      task: [
        "Now you write the two steps of sampling. `probabilities(logits, temperature)` turns logits into probabilities. `pick(probabilities, r)` gives the token at the place `r` of the strip.",
        `\`logits\` holds tokens, each with its logit. \`model_logits\` holds real ones: the ${listed.length} likeliest tokens after “Your lamp will”. We worked the logits back from the probabilities that our model reports.`,
      ],
      data: ["model_logits"],
      parts: [
        {
          title: "Raise e to each logit",
          say: "We write softmax with temperature. `logits` holds tokens, each with its logit, such as 2 for “be”. The first move raises e to a number for each token. Which number?",
          code: "from math import exp\n\ndef weights(logits, temperature):\n    result = {}\n    for token, logit in logits.items():\n        result[token] = exp(___)\n    return result\n",
          fill: ["logit / temperature"], was: { score: "logit" },
          python: [
            { code: "from math import exp", means: "Gets `exp`: `exp(x)` is e to the x." },
            { code: "def weights(logits, temperature):", means: "Starts a function: code with a name. It takes values, and gives back a result." },
            { code: "result = {}", means: "An empty dictionary. It holds pairs, such as `{'be': 2}`: a token and its number." },
            { code: "for token, logit in logits.items():", means: "Repeats what is under it for each pair: a `token` and its `logit`." },
            { code: "result[token] = exp(…)", means: "Saves the new number under the token." },
            { code: "return result", means: "Ends the function, and gives `result` back." },
          ],
          tests: [
            { why: "The logits from the lesson at temperature 1", call: "weights({'be': 2, 'arrive': 1, 'ship': 0}, 1)", want: "{'be': 7.389, 'arrive': 2.718, 'ship': 1}", near: 0.001 },
            { why: "Temperature 0.5 makes the gaps larger", call: "weights({'be': 2, 'arrive': 1, 'ship': 0}, 0.5)", want: "{'be': 54.598, 'arrive': 7.389, 'ship': 1}", near: 0.001 },
          ],
          hint: "Temperature divides each logit, before e is raised to it. In Python, `/` divides.",
        },
        {
          title: "Divide by the total",
          say: "The second move of softmax turns any numbers into probabilities. Each token gets its part of the total of all numbers. What is the probability of one token?",
          code: "def shares(numbers):\n    total = sum(numbers.values())\n    result = {}\n    for token, number in numbers.items():\n        result[token] = ___\n    return result\n",
          fill: ["number / total"],
          python: [{ code: "total = sum(numbers.values())", means: "This adds up all the numbers in the dictionary `numbers`." }],
          tests: [
            { why: "The squares of 70, 16 and 8", call: `shares({'be': ${squares[0]}, 'arrive': ${squares[1]}, 'ship': ${squares[2]}})`, want: "{'be': 0.939, 'arrive': 0.049, 'ship': 0.012}", near: 0.001 },
            { why: "The results of the first move", call: "shares({'be': 7.389, 'arrive': 2.718, 'ship': 1})", want: "{'be': 0.665, 'arrive': 0.245, 'ship': 0.09}", near: 0.001 },
          ],
          hint: "By hand, you divided the number of one token by the total. The two names for them stand in the lines above.",
        },
        {
          title: "Both moves together",
          say: "Now `probabilities` does all of softmax. But softmax can’t run at one temperature, and there we do greedy decoding instead. At which one, and what probability does the top token get?",
          code: "def probabilities(logits, temperature):\n    if ___:\n        result = {}\n        for token in logits:\n            result[token] = 0.0\n        best = max(logits, key=logits.get)\n        result[best] = ___\n        return result\n    numbers = weights(logits, temperature)\n    return shares(numbers)\n",
          fill: ["temperature == 0", "1.0"],
          python: [
            { code: "if …:", means: "The lines under it run only when this is true. `==` asks whether two things are equal." },
            { code: "for token in logits:", means: "This goes through the tokens, and gives each one the probability 0." },
            { code: "best = max(logits, key=logits.get)", means: "This takes the token with the highest logit." },
            { code: "numbers = weights(logits, temperature)", means: "This runs the first move, your function `weights`, and saves what it gives back under the name `numbers`." },
          ],
          tests: [
            { why: "The logits from the lesson", call: "probabilities({'be': 2, 'arrive': 1, 'ship': 0}, 1)", want: "{'be': 0.665, 'arrive': 0.245, 'ship': 0.09}", near: 0.001 },
            { why: "A logit below zero still gets a probability above zero", call: "probabilities({'a': -1, 'b': -3}, 1)", want: "{'a': 0.881, 'b': 0.119}", near: 0.001 },
            { why: "Temperature 0 takes the top token", call: "probabilities({'be': 2, 'arrive': 1, 'ship': 0}, 0)", want: "{'be': 1, 'arrive': 0, 'ship': 0}" },
            { why: "A low temperature gives the top token more", call: "probabilities({'be': 2, 'arrive': 1, 'ship': 0}, 0.5)", want: "{'be': 0.867, 'arrive': 0.117, 'ship': 0.016}", near: 0.001 },
          ],
          hint: "Softmax divides by the temperature, so ask whether the temperature is the one number that you can’t divide by. There, the top token gets all of the probability.",
        },
        {
          title: "Pick a token",
          say: "Now the strip. `probabilities` holds each token with its probability, and `r` is the random number from 0 to 1. We add the probabilities one by one, so `end` is where this token ends. When does it win?",
          code: "def pick(probabilities, r):\n    end = 0.0\n    for token, probability in probabilities.items():\n        end = end + probability\n        if ___:\n            return token\n    return token\n",
          fill: ["r < end"],
          python: [
            { code: "end = 0.0", means: "`end` starts at 0, the left side of the strip." },
            { code: "if …:", means: "The line under it runs only when this is true." },
            { code: "return token", means: "This gives the token back, and the function stops there. The last line is for a total that ends a tiny bit below 1." },
          ],
          tests: [
            { why: "The random number 0.85", call: "pick({'be': 0.7, 'arrive': 0.2, 'ship': 0.1}, 0.85)", want: "'arrive'" },
            { why: "A small number, a middle one and a large one", call: "[pick({'be': 0.7, 'arrive': 0.2, 'ship': 0.1}, r) for r in (0, 0.7, 0.95)]", want: "['be', 'arrive', 'ship']" },
          ],
          hint: "The token wins when the random number is left of the place where the token ends. In Python, `<` means “smaller than”.",
        },
      ],
      play: "print(probabilities(model_logits, 2)[\"be\"])",
      starter: "from math import exp\n\ndef probabilities(logits, temperature):\n    # token -> logit goes in, token -> probability comes out, and they add up to 1\n    return {}\n\ndef pick(probabilities, r):\n    # r is a random number from 0 up to 1: return the token whose part of the strip holds r\n    return None\n",
      tests: [
        { why: "Logits become probabilities: e to the logit, divided by the total", call: "probabilities({'be': 2, 'arrive': 1, 'ship': 0}, 1)", want: "{'be': 0.665, 'arrive': 0.245, 'ship': 0.09}", near: 0.001 },
        { why: "A logit below zero still gets a probability above zero", call: "probabilities({'a': -1, 'b': -3}, 1)", want: "{'a': 0.881, 'b': 0.119}", near: 0.001 },
        { why: "A low temperature gives the top token more", call: "probabilities({'be': 2, 'arrive': 1, 'ship': 0}, 0.5)", want: "{'be': 0.867, 'arrive': 0.117, 'ship': 0.016}", near: 0.001 },
        { why: "A high temperature gives it less", call: "probabilities({'be': 2, 'arrive': 1, 'ship': 0}, 2)", want: "{'be': 0.506, 'arrive': 0.307, 'ship': 0.186}", near: 0.001 },
        { why: "Temperature 0 can’t divide by zero: it takes the top token", call: "probabilities({'be': 2, 'arrive': 1, 'ship': 0}, 0)", want: "{'be': 1, 'arrive': 0, 'ship': 0}" },
        { why: "The random number picks the token at its place on the strip", call: "[pick({'be': 0.7, 'arrive': 0.2, 'ship': 0.1}, r) for r in (0, 0.69, 0.7, 0.95)]", want: "['be', 'be', 'arrive', 'ship']" },
      ],
      hints: [
        "Make one number for each token: `exp(logit / temperature)`. Then divide each number by the total of them.",
        "Temperature 0 needs its own lines: give the token with the highest logit all of the probability.",
        "In `pick`, add the probabilities one by one. Return the first token where the running total is larger than `r`.",
      ],
      solution: "from math import exp\n\ndef weights(logits, temperature):\n    result = {}\n    for token, logit in logits.items():\n        result[token] = exp(logit / temperature)\n    return result\n\ndef shares(numbers):\n    total = sum(numbers.values())\n    result = {}\n    for token, number in numbers.items():\n        result[token] = number / total\n    return result\n\ndef probabilities(logits, temperature):\n    if temperature == 0:\n        result = {}\n        for token in logits:\n            result[token] = 0.0\n        best = max(logits, key=logits.get)\n        result[best] = 1.0\n        return result\n    numbers = weights(logits, temperature)\n    return shares(numbers)\n\ndef pick(probabilities, r):\n    end = 0.0\n    for token, probability in probabilities.items():\n        end = end + probability\n        if r < end:\n            return token\n    return token\n",
      then: [
        `\`model_logits\` holds the ${listed.length} likeliest tokens after “Your lamp will”. This line prints about ${(listedBe / 100).toFixed(2)}, so ${Math.round(listedBe)}% for “be” at temperature 2. Our model sampled “be” in only ${double.be} of ${picks} tries.`,
        "With large logits and a very low temperature, `exp` gets too large for Python. Real code first takes the top logit away from every logit. The probabilities stay the same.",
        "Your function is right. So which tokens does `model_logits` not have, and what does that do to the strip?",
      ],
    },
  ],
  links: [
    { title: "Large Language Models explained briefly", from: "3Blue1Brown", url: "https://www.youtube.com/watch?v=LPZh9BOjkQs", type: "Video", length: "8 min", level: "Easy", why: "The same idea with beautiful pictures, and a look inside the model." },
    { title: "Speech and Language Processing, chapter 7", from: "Jurafsky and Martin", url: "https://web.stanford.edu/~jurafsky/slp3/7.pdf", type: "Article", length: "4 pages", level: "Medium", why: "The ways to sample: the top token, pure random sampling, temperature, top-k and top-p.", part: "Section 7.6, “Decoding”", ask: "Each strange token is very unlikely. Why do strange tokens still come often?" },
    { title: "The Curious Case of Neural Text Degeneration", from: "Holtzman and others", url: "https://arxiv.org/abs/1904.09751", type: "Paper", length: "2 pages", level: "Hard", why: "Both ways in which sampling goes wrong, and the idea of top-p.", part: "Section 1, “Introduction”", ask: "What do the authors call the “unreliable tail”?" },
  ],
  sources: [
    { title: "Glossary", from: "Claude docs", url: "https://platform.claude.com/docs/en/about-claude/glossary", year: 2026, backs: "A model predicts the next token, and temperature changes how random the choice is." },
    { title: "Tracing the thoughts of a large language model", from: "Anthropic", url: "https://www.anthropic.com/research/tracing-thoughts-language-model", year: 2025, backs: "Claude writes one word at a time, and it can plan some words ahead." },
    { title: "Prompt design strategies", from: "Gemini API docs", url: "https://aistudio.google.com/docs/prompting-strategies", year: 2026, backs: "Temperature 0 takes the most likely choice, and newer Gemini models ignore the setting." },
    { title: "When Not to Trust Language Models", from: "Mallen and others", url: "https://arxiv.org/abs/2212.10511", year: 2022, backs: "Models remember well-known facts well, and rare facts badly." },
    { title: "Why Language Models Hallucinate", from: "OpenAI and Georgia Tech", url: "https://arxiv.org/abs/2509.04664", year: 2025, backs: "A model often guesses when it does not know, and the guess sounds sure." },
    { title: "Using the Messages API", from: "Claude docs", url: "https://platform.claude.com/docs/en/build-with-claude/working-with-messages", year: 2026, backs: "The model keeps nothing between two calls, so the app sends the old messages again." },
  ],
};
