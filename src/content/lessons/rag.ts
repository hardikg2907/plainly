import alone from "../../data/rag-alone.json";
import counted from "../../data/rag-tokens.json";
import model from "../../data/model.json";
import { data } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const start: NodeId[] = ["question", "prompt", "model", "answer"];
const full: NodeId[] = ["question", "pages", "search", "prompt", "model", "answer"];
const ride: NodeId[] = ["question", "search", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: full, focus: at, past: ride.slice(0, ride.indexOf(at)) });
const runs = model.runs;
const invented = (c: Record<string, number>) => runs - (c["no number"] ?? 0);
const NUMBERS = ["no", "one", "two", "three", "four", "five"];
const perPage = Math.round(counted.all.tokens / counted.all.pages / 10) * 10;
const num = (n: number) => n.toLocaleString("en-US");
const byRule = (words: number) => num(say100(words * 1.35));
const say100 = (n: number) => Math.round(n / 100) * 100;
const codes = alone.rows.filter((r) => r.kind === "code"), everyday = alone.rows.filter((r) => r.kind === "plain");
const asModel = codes.filter((r) => r.alone.includes("model number")).length;
const e781 = codes.find((r) => r.question.includes("E-781"))!;
const parcel = everyday.find((r) => r.question.startsWith("How heavy"))!;
/** The window that the reader fills by hand. All of it is made up. */
const WINDOW = 1000, RULES = 60, QUESTION = 20, ANSWER = 200, ROOM = WINDOW - RULES - QUESTION - ANSWER;
const [A, B, C] = [300, 500, 200];

export const lesson: Lesson = {
  id: "rag", chapter: "search", title: "RAG basics", line: "Why assistants make things up, and how your pages help", minutes: 26, question: "rag",
  see: "Why a model gets the same customer question wrong again and again, and how one page fixes it.",
  builds: "The code that puts your instructions, the pages that fit and the question into one prompt.",
  steps: [
    {
      id: "wrong", kind: "show", title: "A wrong answer that sounds right",
      keep: "A hallucination: the model never saw your page, so it wrote what sounds likely.",
      beats: [
        { say: "You work at Deskly, a small online shop, and you built an assistant for its customers.\nIt has the four parts that you know. Can you trust what it tells them?", pic: "The diagram with four boxes: question, prompt, model, answer.", pipe: { show: start } },
        { say: "A customer has opened earbuds, and asks your assistant how many days they have to return them.\nYour app puts one sentence about the shop before each question.", pic: "The prompt: the sentence about the shop, and the question “I opened the earbuds. How many days do I have to return them?”", panel: scene("days", 0) },
        { say: "Before you read its answer, look up the right one. Deskly has a help page about it.\nOpened earbuds can go back for **14 days**.", pic: "The help page “Refund policy”, with “14 days” marked. It stands outside the prompt.", panel: scene("days", 1) },
        { say: `The model [[sampling|samples]] its tokens, so we ask a small real model ${runs} times. Each dot is one answer.\n**${model.none["30 days"]} answers say 30 days**, and only ${model.none["14 days"]} say 14.`, pic: `${runs} dots: ${model.none["14 days"]} at 14 days, ${model.none["30 days"]} at 30 days, and a few others.`, panel: scene("days", 2) },
        { say: "Why 30? **The model never saw your help page**, because nobody put it into the prompt.\nSo it wrote a time that sounds normal for a shop. Even the right answers were guesses.", pic: "The help page gets a stamp: not in the prompt.", panel: scene("days", 3) },
        { say: "An answer that sounds right but is false has a name: **[[hallucination]]**.\nThe model did not break. It did what it always does, and wrote likely words.", pic: "Under the dots stands: “30 days” is a hallucination.", panel: scene("days", 4) },
      ],
    },
    {
      id: "wrong-ask", kind: "choice",
      ask: "The assistant also promises free gift wrapping. Deskly has never offered that. Where does the promise come from?",
      options: ["Someone wrote it on a help page", "Many shops offer it, so it sounds likely", "The app sent it the page of another shop"], ok: 1,
      miss: { 0: "Deskly never offered it. And the model has not seen any help page yet.", 2: "The app sent no page of any shop. Its prompt had no help page at all." },
      hint: "Where did the 30 days come from?",
      then: ["The model has read about many shops, but not about yours. It fills the gap with what is common."],
    },
    {
      id: "page", kind: "show", title: "Put the page into the prompt",
      keep: "Put the right page into the prompt, next to the question.",
      beats: [
        { say: "How can you repair this? The model knows only two things: its [[training|training]] and the [[prompt|prompt]].\nYou could train it again on your pages, but that is slow and expensive.", pic: "Under the prompt and the help page stands a box: the model’s training, slow and expensive to change.", panel: scene("days", 5) },
        { say: "The prompt is easy to change, because your own app writes it.\nSo put the help page into the prompt, and add: “Use the page below.”", pic: "The help page moves into the prompt. Above it stands “Use the page below.”", panel: scene("days", 6) },
        { say: `Then ask the same model the same question, again ${runs} times.\nNow **${model.page["14 days"]} answers say 14 days**. The model did not change. It only got the right page.`, pic: `The dots move from 30 days to 14 days. ${model.page["30 days"]} stay at 30 days.`, panel: scene("days", 7) },
        { say: `But ${model.page["30 days"]} answers still say 30 days. The page names this number too, for other items, and these answers **mixed up the two**.\nSo the page helps a lot, but it is not a guarantee.`, pic: "On the page, “30 days” is marked too. It is the time for all other opened items.", panel: scene("days", 8) },
      ],
    },
    {
      id: "page-ask", kind: "choice",
      ask: "Tomorrow Deskly changes the rule to 21 days. How does the assistant learn about it?",
      options: ["You train the model again on the new rule", "You change the text of the help page", "It finds out by itself after a few customers"], ok: 1,
      miss: { 0: "Training is slow and expensive, and you would repeat it after each change.", 2: "A model does not learn from its answers. It knows its training and what the prompt says." },
      hint: "Which of the two things that the model knows can you change easily?",
      then: ["The next prompt has the new page, so the next answer can say 21 days. This is why teams keep facts in pages, and not in the model."],
    },
    {
      id: "all", kind: "show", title: "Why not send every page?",
      keep: "All pages may not fit into the context window, you pay for each token, and a model can miss facts in a very long prompt.",
      beats: [
        { say: `One page helped. But Deskly has ${data.pages.length} help pages, and the next customer asks something else.\nSo why not send all of them, every time?`, pic: `${data.pages.length} small pages, side by side.`, panel: scene("stack", 0) },
        { say: `To answer that, you must know how long ${data.pages.length} pages are.\nA model counts in [[token|tokens]], short words or parts of longer ones, like the ${NUMBERS[model.tokens.length]} parts of “earbuds”.`, pic: `The word “earbuds” falls into its tokens: ${model.tokens.map((t) => `“${t.trim()}”`).join(", ")}.`, panel: scene("stack", 1) },
        { say: `Now you can count. One Deskly page has about ${perPage} tokens.\nAll ${data.pages.length} pages together have about ${num(say100(counted.all.tokens))}. Is that a lot?`, pic: "Two bars: one page, and all pages.", panel: scene("stack", 2) },
        { say: "No. But each model has a limit on the text of one call, called the **[[context-window|context window]]**.\nFor some models it is 200,000 tokens. Your pages fit easily.", pic: "A line marks a limit of 200,000 tokens. Deskly’s bar is far below it.", panel: scene("stack", 3) },
        { say: "For other models it is a million tokens or more.\nSo a shop this small can send all its pages with every question.", pic: "A second line marks a limit of 1,000,000 tokens.", panel: scene("stack", 4) },
        { say: `But take a company with 5,000 pages like these. That is about ${num(5000 * perPage)} tokens.\nThey don’t fit into a limit of 200,000.`, pic: "A third bar for 5,000 pages crosses the first line.", panel: scene("stack", 5) },
        { say: "A limit of a million would take them.\nBut you usually pay for each token, and you send all of them again **with every question**.", pic: "Three questions, one under the other. Each one has the same full bar.", panel: scene("stack", 6) },
        { say: "Some providers charge less when a prompt starts with the same text as one just before. This is called **[[prompt-caching|prompt caching]]**.\nIt lowers the price, but you still pay.", pic: "The bars of the second and third question turn pale: the same tokens, at a lower price.", panel: scene("stack", 7) },
        { say: "There is one more problem. In tests, models got **less reliable as the prompt got longer**.\nSo even when the right page is there, the model can miss it among so many others.", pic: "A large field of small pages. One of them is marked as the right page.", panel: scene("stack", 8) },
      ],
    },
    {
      id: "all-ask", kind: "choice",
      ask: "You have 3,000 pages. A customer asks how long a gift card lasts. What do you send to the model?",
      options: ["All 3,000 pages, so that nothing is missing", "The question, and the page about gift cards", "Only the question, because it is short"], ok: 1,
      miss: { 0: "They may not fit, and you would pay for 3,000 pages to answer one small question.", 2: "Then the model has no facts and writes what sounds likely." },
      hint: "Which text does the model need for this one answer?",
      then: ["Send what this question needs, and leave the rest out. So something must find the right page first."],
    },
    {
      id: "find", kind: "show", title: "Find the page first",
      keep: "RAG: retrieval finds the page, the prompt carries it, and the model writes. A wrong page gives a wrong answer.",
      beats: [
        { say: "So **send only the page that fits** the question. But who finds this page?\nYour app does. Before it calls the model, it searches the help pages.", pic: "The diagram has two new boxes: the pages, and the search between the question and the prompt.", pipe: { show: full, focus: "search" } },
        { say: "Take the earbuds question again, with a few of the help pages. The search picks “Refund policy”.\nHow a search knows which page fits is the next lesson.", pic: "Six help pages under the prompt. “Refund policy” is marked.", panel: scene("find", 0) },
        { say: "Your app puts this page into the prompt, and the model writes its answer from it.\nNow **the answer says 14 days**.", pic: `The page “Refund policy” moves into the prompt. Under it stands the answer: “${model.samples.page}”`, panel: scene("find", 1) },
        { say: "This is called **[[rag|RAG]]**, short for retrieval-augmented generation.\nRetrieval finds the page, augmented means that you add it to the prompt, and generation writes the answer.", pic: "Three labels: retrieval at the found page, augmented at the prompt, generation at the answer.", panel: scene("find", 2) },
        { say: "But what if retrieval brings the wrong page? We tried the page about the guarantee.\nIt is about faults, and **it says nothing about returns**.", pic: "Now the page “Two-year guarantee” is in the prompt, with its text.", panel: scene("find", 3) },
        { say: `“I don’t know” is the honest answer now. But ${invented(model.wrong)} of ${runs} answers **still name a return time**.\nEven the ${model.wrong["14 days"]} that say 14 days are guesses, because this page does not say it.`, pic: `${invented(model.wrong)} dots stand at a return time, and ${runs - invented(model.wrong)} at “no time”.`, panel: scene("find", 4) },
        { say: `${model.wrong["2 years"]} answers say 2 years. That is how long the guarantee lasts.\nThese answers take it for the time to return an item.`, pic: `The ${model.wrong["2 years"]} dots at “2 years”.`, panel: scene("find", 5) },
        { say: "Can you ask the model to be honest? Add two sentences to the prompt:\n“Use only the page below. If the page does not answer the question, say that you don’t know.”", pic: "The two sentences stand in the prompt, above the page.", panel: scene("find", 6) },
        { say: `Ask ${runs} times again. Now **only ${invented(model.wrongRule)} answers name a time**.\nThese sentences are only words in the prompt, so they help, but they are not a guarantee.`, pic: `${invented(model.wrong) - invented(model.wrongRule)} dots move to “no time”.`, panel: scene("find", 7) },
        { say: "An app sends such sentences with every question, and keeps them in its **[[system-prompt|system prompt]]**.\nThe sentence about the shop belongs there too. Many model APIs have a separate place for it.", pic: "The sentence about the shop and the two new sentences are now named “System prompt”.", panel: scene("find", 8) },
      ],
    },
    {
      id: "find-ask", kind: "choice",
      ask: "Your assistant uses RAG. It tells a customer a wrong price, and it sounds sure. What do you check first?",
      options: ["Which page search put into the prompt", "Whether a larger model gives the right price", "Whether the temperature is too high"], ok: 0,
      miss: { 1: "A larger model can’t know your price either. It must be in the prompt.", 2: "A lower temperature makes the answers more alike, but not more true." },
      hint: "What did the model write when it had the guarantee page?",
      then: ["If the wrong page went in, the model had no right text to read. So good assistants show their source page, and good teams test their retrieval."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "An answer is only as good as the page that retrieval finds.",
      beats: [
        { say: "Now follow the earbuds question through the whole assistant.", pic: `The box “Question” is marked, with the text “${model.question}”`, pipe: stop("question"), panel: { p: "stop", lines: [`“${model.question}”`] } },
        { say: "The search looks through the help pages and picks the one that fits.", pic: "The box “Search” is marked, with the page “Refund policy”.", pipe: stop("search"), panel: { p: "stop", title: "The found page", lines: ["Refund policy"] } },
        { say: "Your app writes one text for the model: the system prompt, the found page and the question.", pic: "The box “Prompt” is marked. It holds the system prompt, the page and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: ["System prompt: Deskly’s assistant. Say if you don’t know.", "Refund policy: … 14 days …", "“I opened the earbuds …”"] } },
        { say: "The model reads all of it. This time the fact is there, so it does not have to guess.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: ["Reads the system prompt, the page and the question"] } },
        { say: "The customer gets the right answer.\nYour app adds the name of the page as its source.", pic: "The box “Answer” is marked, with the finished answer and its source page.", pipe: stop("answer"), panel: { p: "stop", lines: ["“You have 14 days to return them.”", "Source: Refund policy"] } },
        { say: "The answer is **only as good as the page**.\nSo retrieval comes next.", pic: "The box “Answer” is still marked, with its source page.", pipe: stop("answer"), panel: { p: "stop", lines: ["“You have 14 days to return them.”", "Source: Refund policy"] } },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You know why a model hallucinates, and how RAG puts the right page in front of it.\nNext, you see how much fits into the context window and where RAG still fails, and you build the prompt yourself.",
    },
    {
      id: "places", kind: "show", title: "Two places for a fact",
      keep: "A fact in the prompt can be read, shown and edited. A fact inside the model can’t.",
      beats: [
        { say: "So why did one page help so much? A model has two places for facts. One is inside it, from its training.\nThat is like a text that you read a month ago. Rare details get lost.", pic: "A box for the model. Inside it are faint lines of text, some of them with gaps.", panel: scene("places", 0) },
        { say: "The other place is the prompt. The model reads these words while it writes.\nThat is like a page that **lies open in front of you**. You don’t have to remember it.", pic: "Next to the box for the model, the prompt holds the page “Refund policy”, sharp and complete.", panel: scene("places", 1) },
        { say: "So why not train your pages into the model? Training it further on your own texts is called **[[fine-tuning|fine-tuning]]**.\nIn a study, models learned new facts slowly this way, and then hallucinated more often.", pic: "The help pages go into the box for the model and turn faint.", panel: scene("places", 2) },
        { say: "And a fact inside the model **has no source**, so you can’t open it and correct it.\nA page has a title, and you can edit it. So Deskly keeps its facts in pages.", pic: "The model holds bits of what it read about many shops, with a question mark as their source. The page in the prompt has the title “Refund policy”.", panel: scene("places", 3) },
      ],
    },
    {
      id: "budget", kind: "show", title: "Share the window",
      keep: "The system prompt, the question, the answer and the pages share one context window.",
      beats: [
        { say: "In real work, libraries such as LangChain or LlamaIndex can search, fill the prompt and call the model.\nTo see what they do, fill a prompt yourself.", pic: "The diagram of the assistant. The box “Prompt” is marked.", pipe: { show: full, focus: "prompt" } },
        { say: "Your app puts pages into the prompt. But how many fit? The [[context-window|context window]] is for the whole call.\nThe system prompt and the question use a part of it, and **the answer counts too**.", pic: "One long bar for the window. Parts of it are named: system prompt, question, answer.", panel: scene("room", 0) },
        { say: `Take a very small window of ${num(WINDOW)} tokens, so that the numbers are easy.\nThe system prompt takes ${RULES} tokens, and the question takes ${QUESTION}.`, pic: `A bar of ${num(WINDOW)} tokens. ${RULES} are filled by the system prompt and ${QUESTION} by the question.`, panel: scene("room", 1) },
        { say: `The answer is not written yet, so you limit its length with a setting: **[[max-tokens|max output tokens]]**.\nSet it to ${ANSWER}, and keep ${ANSWER} tokens free. The pages get what is left.`, pic: `${ANSWER} tokens at the end of the bar are kept for the answer. The rest has a question mark.`, panel: scene("room", 2) },
      ],
    },
    {
      id: "budget-ask", kind: "number",
      ask: `A window has ${num(WINDOW)} tokens. The system prompt takes ${RULES}, the question takes ${QUESTION}, and max output tokens is ${ANSWER}. How many tokens are left for pages?`,
      value: ROOM, tolerance: 0, unit: "tokens",
      hint: "Take the three other parts away from the window.",
      then: [`${num(WINDOW)} − ${RULES} − ${QUESTION} − ${ANSWER} = ${ROOM}. The pages get what the other three parts leave.`],
    },
    {
      id: "fill", kind: "show", title: "Fill the window with pages",
      keep: "Add the best pages first, and stop at the first one that does not fit. Count with the model’s own tokenizer.",
      beats: [
        { say: `You have just used this formula: pages = window − system prompt − question − answer.\nWith your numbers, that is:\n${num(WINDOW)} − ${RULES} − ${QUESTION} − ${ANSWER} = ${ROOM}`, pic: `The formula. Under each part stands its number: ${num(WINDOW)}, ${RULES}, ${QUESTION}, ${ANSWER} and ${ROOM}.`, panel: scene("room", 3) },
        { say: "Now fill this space. A search can list more than one page, the best one first.\nAdd the pages in this order, and add up their tokens.", pic: "A list of pages with 300, 350, 200 and 60 tokens, the best one on top, under an empty space for pages.", panel: scene("room", 4) },
        { say: "Here 300 and 350 fit, but 200 more do not. **Stop there**, because a page further down matched the question less.\nThis is a choice. Another app could skip it.", pic: "A page is too large for the space that is left. It and all pages under it stay outside.", panel: scene("room", 5) },
        { say: `But how large is a page? A rough rule for English is 1.35 tokens for each word.\nBy this rule, our ${counted.all.pages} pages have ${byRule(counted.all.words)} tokens. Our model counts ${num(counted.all.tokens)}.`, pic: `Two bars for all pages: ${byRule(counted.all.words)} tokens by the rule, and ${num(counted.all.tokens)} counted by the model.`, panel: scene("count", 0) },
        { say: `Why more? ${counted.codes.pages} of the pages are lists of error codes.\nA code such as E-781 takes more tokens than a usual word.`, pic: `Two rows. Plain pages: ${(counted.plain.tokens / counted.plain.words).toFixed(1)} tokens for each word. Pages with codes: ${(counted.codes.tokens / counted.codes.words).toFixed(1)}.`, panel: scene("count", 1) },
        { say: "So count with the model’s own **[[tokenizer|tokenizer]]**, the part that cuts text into tokens.\nOpenAI has the library tiktoken for this, and Claude has a token counting API.", pic: "Two rows: tiktoken for OpenAI models, and the token counting API for Claude models.", panel: scene("count", 2) },
      ],
    },
    {
      id: "fill-ask", kind: "choice",
      ask: `There are ${ROOM} tokens left for pages. The search lists three pages, best first, with ${A}, ${B} and ${C} tokens. The app stops at the first page that does not fit. Which pages go into the prompt?`,
      options: ["The first and the third", "Only the first one", "All three of them"], ok: 1,
      miss: { 0: `The third page is small, but the app stops at the second one and looks no further.`, 2: `All three have ${A + B + C} tokens, and only ${ROOM} are left.` },
      hint: `Add the pages one after the other, and compare each total with ${ROOM}.`,
      then: [`${A} + ${B} = ${A + B}, which is more than ${ROOM}. So the app stops at the second page, and the third is not added.`],
    },
    {
      id: "nopage", kind: "show", title: "When no page goes in",
      keep: "A question can reach the model with no page at all.",
      beats: [
        { say: "Now you can fill a prompt. But what if even the best page is too large?\nThen no page goes in, and the model has only the question and the sentence about the shop.", pic: "A prompt with the sentence about the shop, an empty place where the pages belong, and the question.", panel: scene("bare", 0) },
        { say: `We tried this with ${alone.rows.length} customer questions. ${codes.length} of them ask what an error code means, such as E-781.\nOnly Deskly’s pages explain these codes. And this prompt had no instruction to say “I don’t know”.`, pic: `${alone.rows.length} small questions. ${codes.length} of them are marked as questions about a code.`, panel: scene("marks", 0) },
      ],
    },
    {
      id: "blank-guess", kind: "choice", guess: true,
      ask: `How many of the ${alone.rows.length} answers said that the model does not know?`,
      options: ["None", "About 10", "About 25"], ok: 0, miss: {},
      hint: "Nothing in the prompt tells the model what to do when it has no page.",
      then: ["None of them. The model wrote an answer every time."],
      panelAfter: scene("marks", 1),
    },
    {
      id: "blank", kind: "show", title: "An answer for every code",
      keep: "Without the page, the model can hallucinate a meaning. Do not let it answer without one.",
      beats: [
        { say: "Here is one answer. The model called E-781 a model number for a desk accessory, such as a monitor arm.\nOn your help page, E-781 means that the bank did not answer.", pic: `The answer of the model: “${e781.alone}” Under it, the line of the help page: “E-781: the bank did not answer. Try again in five minutes.”`, panel: scene("bare", 1) },
        { say: `All ${codes.length} codes got a hallucination: ${asModel} times a model number, and once a cleaning agent.\nWith the right page in the prompt, **all ${codes.length} answers were right**.`, pic: `Two rows of ${codes.length} marks. Without the page, all are invented. With the page, all are right.`, panel: scene("marks", 2) },
        { say: `What about the other ${everyday.length} questions? Some answers are wrong, some are right, and some are too vague to judge.\nSo count the codes, where each answer is clearly right or wrong.`, pic: `${alone.rows.length} questions: ${everyday.length} in everyday words, and ${codes.length} about an error code.`, panel: scene("marks", 0) },
        { say: "Why not “I don’t know”? The model writes likely words, also about a code that it never read.\nFrom the first sentence, it knows only what the shop sells. So a model number for desk gear sounds likely.", pic: "The prompt holds the sentence about the shop and the question “What does E-781 mean?”. Under the model stands its sure answer.", panel: scene("bare", 2) },
        { say: "So do not let the model answer about your shop **without a page**.\nLet your own code answer then: “I don’t know.”", pic: "The question goes to a box for your code, not to the model. The code replies “I don’t know”.", panel: scene("bare", 3) },
        { say: "But a search nearly always brings some page, with a score for how well it fits.\nTry real questions, and set the lowest score that counts. **A wrong page can still score high.**", pic: "The best page of the search has a score under your limit. Your code replies “I don’t know”.", panel: scene("bare", 4) },
      ],
    },
    {
      id: "mixed", kind: "show", title: "The right page, and a wrong half",
      keep: "With the right page, an answer can still mix two rules. A check for key words can miss that.",
      beats: [
        { say: "So the page is needed. But is it enough? A customer asks how heavy one parcel can be.\nThis time the model has the right page, “Parcel size limits”.", pic: "The page “Parcel size limits” in the prompt. It has two rules: up to 30 kg for one parcel, with freight for a larger one, and up to 10 kg for a pickup point.", panel: scene("parcel", 0) },
        { say: "It answers that a parcel can weigh up to 30 kg, but above 10 kg it goes only by freight.\nThe first half is right. **The second half is false.**", pic: `The answer of the model: “${parcel.page}” The second half is marked as false.`, panel: scene("parcel", 1) },
        { say: "On the page, 10 kg is the limit for a pickup point. Freight is for parcels over 30 kg.\nThe model mixed two rules, as it did with the 30 days for the earbuds.", pic: "Under the false half stand two lines of the page. They join “10 kg” to the pickup points and “freight” to the larger parcel.", panel: scene("parcel", 2) },
        { say: `We first let a script check the answers. It looked for “30 kg”, found it, and said: right.\nThen we read the answers ourselves. One of ${everyday.length} everyday questions went wrong like this.`, pic: "The answer with “30 kg” marked, and a green check from the script. The false half has no mark.", panel: scene("parcel", 3) },
        { say: "So read a sample of answers **next to their pages**, sentence by sentence.\nAnd show the source page with each answer, so that your customers can check it.", pic: "An answer next to its page. Under the answer stands “Source: Parcel size limits”.", panel: scene("parcel", 4) },
      ],
    },
    {
      id: "mixed-ask", kind: "choice",
      ask: "A script marks an answer as right when it contains “14 days”. Which wrong answer does it let through?",
      options: ["Opened earbuds can go back for 30 days after delivery.", "You don’t get 14 days for earbuds, you get 30.", "Please ask our team, they know the rule for earbuds."], ok: 1,
      miss: { 0: "This answer is wrong, but it has no “14 days”, so the script stops it.", 2: "It has no “14 days”, so the script does not mark it as right. It also states nothing false." },
      hint: "Which answer has the words that the script looks for?",
      then: ["The script finds the words, and not what the sentence says about them. So a key-word check is only a first filter, and somebody still has to read the answers."],
    },
    {
      id: "build", kind: "build", title: "Build the prompt",
      keep: "You wrote the code that fills a prompt within a limit.",
      task: [
        "Now you write the part of the app that builds the prompt. `build_prompt(system_prompt, pages, question, limit, max_output)` gives back one text: the system prompt, then the pages that fit, then the question.",
        "`pages` is a list of page texts, the best one first. `limit` is the context window, and `max_output` is the max output tokens, which you keep free. `count_tokens(text)` is ready for you.",
      ],
      given: "def count_tokens(text):\n    # a rough rule for English\n    return round(len(text.split()) * 1.35)\n\ndef says_too_long(*call):\n    try:\n        build_prompt(*call)\n    except ValueError:\n        return True\n    return False\n",
      data: ["rag_pages"],
      parts: [
        {
          title: "The tokens for pages",
          say: "Here you write the code that builds a prompt. First come the tokens left for the pages, which you calculated by hand. `limit` is the context window, `max_output` is kept free for the answer, and `system_size` and `question_size` are the tokens of the system prompt and the question. What is left for the pages?",
          code: "def page_room(limit, system_size, question_size, max_output):\n    return ___\n",
          fill: ["limit - system_size - question_size - max_output"], was: { rules_size: "system_size", answer_room: "max_output" },
          python: [
            { code: "def page_room(…):", means: "This starts a function with the name `page_room`. The names in the brackets are what it takes." },
            { code: "return …", means: "This gives the result back." },
          ],
          tests: [
            { why: "The window that you calculated", call: `page_room(${WINDOW}, ${RULES}, ${QUESTION}, ${ANSWER})`, want: `${ROOM}` },
            { why: "A larger max output leaves less for pages", call: `page_room(${WINDOW}, ${RULES}, ${QUESTION}, 400)`, want: `${ROOM - 200}` },
          ],
          hint: `By hand: ${num(WINDOW)} − ${RULES} − ${QUESTION} − ${ANSWER}.`,
        },
        {
          title: "Take pages while they fit",
          say: "`pages` are page texts, the best first, and `room` is how many tokens they may take. `count_tokens` is ready: it gives the tokens of a text. `total` counts the pages taken so far, and `size` the next one. When must the code stop?",
          code: "def pick_pages(pages, room):\n    used = []\n    total = 0\n    for page in pages:\n        size = count_tokens(page)\n        if ___:\n            break\n        used.append(page)\n        total = total + size\n    return used\n",
          fill: ["total + size > room"],
          python: [
            { code: "used = []", means: "An empty list, for the pages that fit." },
            { code: "total = 0", means: "`=` puts a value into a name. Here, `total` starts at 0." },
            { code: "for page in pages:", means: "This repeats the lines under it, once for each page, in the order of the list." },
            { code: "if …:", means: "The line under it runs only when the condition is true. `>` means “is more than”." },
            { code: "break", means: "This stops the repeating. No later page is looked at." },
            { code: "used.append(page)", means: "This adds the page to the end of the list `used`." },
          ],
          tests: [
            { why: "Pages of 300, 350 and 200 tokens, made from one repeated word: two go in", call: `len(pick_pages(["word " * 222, "word " * 259, "word " * 148], ${ROOM}))`, want: "2" },
            { why: "A large second page ends the list, although the third one is small", call: `len(pick_pages(["word " * 222, "word " * 370, "word " * 74], ${ROOM}))`, want: "1" },
            { why: "Two pages that use all the tokens exactly both go in", call: "len(pick_pages([\"word \" * 222, \"word \" * 259], 650))", want: "2" },
          ],
          hint: "A page does not fit when the pages so far and this one are more than `room`.",
        },
        {
          title: "Put the prompt together",
          say: "A prompt has the system prompt first, then the pages that fit, then the question. The second line uses your `page_room`. If even the system prompt and the question do not fit, the code gives an error. What goes in the middle? You wrote a function for it in the part before.",
          code: "def build_prompt(system_prompt, pages, question, limit, max_output):\n    room = page_room(limit, count_tokens(system_prompt),\n                     count_tokens(question), max_output)\n    if room < 0:\n        raise ValueError(\n            \"The system prompt and the question are already too long.\")\n    parts = [system_prompt] + ___ + [question]\n    return \"\\n\\n\".join(parts)\n",
          fill: ["pick_pages(pages, room)"],
          python: [
            { code: "room = page_room(…)", means: "This runs your function from part 1, with the values in the brackets. `room` is what it gives back." },
            { code: "if room < 0:", means: "`<` means “is less than”." },
            { code: "raise ValueError(…)", means: "This stops the function with an error, so that nothing is cut without a word." },
            { code: "[system_prompt] + … + [question]", means: "`+` joins lists into one longer list." },
            { code: "\"\\n\\n\".join(parts)", means: "This makes one text from the list, with an empty line between the items." },
          ],
          tests: [
            { why: "Short texts, and everything fits", call: "build_prompt(\"Rules.\", [\"Page A.\", \"Page B.\"], \"Question?\", 1000, 100)", want: "'Rules.\\n\\nPage A.\\n\\nPage B.\\n\\nQuestion?'" },
            { why: "A page that does not fit stays out", call: "build_prompt(\"Rules.\", [\"word \" * 100], \"Why?\", 300, 200)", want: "'Rules.\\n\\nWhy?'" },
            { why: "A system prompt and a question that do not fit give an error", call: "says_too_long(\"word \" * 100, [], \"Why?\", 100, 50)", want: "True" },
          ],
          hint: "Call your function `pick_pages`. It needs the list of pages and the room for them.",
        },
      ],
      play: "print(build_prompt(\"Use only the pages below.\",\n    [rag_pages[\"Error codes, address book, list 3\"]],\n    \"What does E-781 mean?\", 300, 200))",
      starter: "def build_prompt(system_prompt, pages, question, limit, max_output):\n    # the system prompt, then the pages that fit, then the question, with an empty line between them\n    return \"\"\n",
      tests: [
        { why: "The system prompt first, then the pages in their order, then the question", call: "build_prompt(\"Rules.\", [\"Page A.\", \"Page B.\"], \"Question?\", 1000, 100)", want: "'Rules.\\n\\nPage A.\\n\\nPage B.\\n\\nQuestion?'" },
        { why: "The third page does not fit, so it stays out. The result counts the words of the prompt", call: "len(build_prompt(\"rule \" * 5, [\"alpha \" * 100, \"beta \" * 100, \"gamma \" * 100], \"ask \" * 6, 400, 100).split())", want: "211" },
        { why: "A larger max output leaves space for one page less", call: "len(build_prompt(\"rule \" * 5, [\"alpha \" * 100, \"beta \" * 100, \"gamma \" * 100], \"ask \" * 6, 400, 200).split())", want: "111" },
        { why: "Stop at the first page that does not fit, also before a small one", call: "len(build_prompt(\"rule \" * 5, [\"alpha \" * 100, \"big \" * 500, \"small \" * 10], \"ask \" * 6, 400, 100).split())", want: "111" },
        { why: "If even the system prompt and the question do not fit, raise a ValueError", call: "says_too_long(\"word \" * 100, [], \"Why?\", 100, 50)", want: "True" },
      ],
      hints: [
        "First count the system prompt and the question, and keep `max_output` free. The pages get what is left of `limit`.",
        "Go through `pages` in order and add up their tokens. `break` at the first page that makes the total larger than `room`.",
        "`raise ValueError(\"…\")` when `room` is below 0. `\"\\n\\n\".join([system_prompt, *used, question])` makes the text.",
      ],
      solution: "def page_room(limit, system_size, question_size, max_output):\n    return limit - system_size - question_size - max_output\n\ndef pick_pages(pages, room):\n    used = []\n    total = 0\n    for page in pages:\n        size = count_tokens(page)\n        if total + size > room:\n            break\n        used.append(page)\n        total = total + size\n    return used\n\ndef build_prompt(system_prompt, pages, question, limit, max_output):\n    room = page_room(limit, count_tokens(system_prompt),\n                     count_tokens(question), max_output)\n    if room < 0:\n        raise ValueError(\n            \"The system prompt and the question are already too long.\")\n    parts = [system_prompt] + pick_pages(pages, room) + [question]\n    return \"\\n\\n\".join(parts)\n",
      then: [
        "This is the core of the prompt step in a RAG app. A real app counts with the model’s own tokenizer, and not with the rough rule.",
        "Run the line below. It asks about E-781 with a limit of 300, and the page with this code does not fit. Your function gives no warning. So your app must check this, and answer “I don’t know” itself.",
      ],
    },
  ],
  links: [
    { title: "What is Retrieval-Augmented Generation (RAG)?", from: "IBM Technology", url: "https://www.youtube.com/watch?v=T-D1OfcDW1M", type: "Video", length: "7 min", why: "The same idea, drawn on a board." },
    { title: "Deep Dive into LLMs like ChatGPT", from: "Andrej Karpathy", url: "https://www.youtube.com/watch?v=7xTGNNLPyMI", type: "Video", length: "21 min", level: "Medium", why: "Why a model makes up a person who does not exist, and two ways to repair it.", part: "From 1:20:32 to 1:41:46, about hallucinations and working memory", ask: "Why does the model answer with a sure voice about a person that it does not know?" },
    { title: "Effective context engineering for AI agents", from: "Anthropic", url: "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents", type: "Article", length: "3 min", level: "Medium", why: "Why a longer prompt has a cost, also when it fits. The rest of the article is about agents.", part: "The section “Why context engineering is important to building capable agents”", ask: "What do the authors mean by an “attention budget”?" },
    { title: "When Not to Trust Language Models", from: "Mallen and others", url: "https://arxiv.org/abs/2212.10511", type: "Paper", length: "10 min", level: "Hard", why: "A measured answer to the question when a model needs pages.", part: "The summary at the start, section 1 and section 7", ask: "For which questions can a found text make the answer worse?" },
  ],
  sources: [
    { title: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks", from: "Lewis and others", url: "https://arxiv.org/abs/2005.11401", year: 2020, backs: "The first paper about RAG: search first, then write. New facts need new pages, not new training. Knowledge inside a model is hard to change and to check." },
    { title: "Reduce hallucinations", from: "Claude docs", url: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations", year: 2026, backs: "Let the model say “I don’t know”. This helps, but it does not stop every wrong answer." },
    { title: "Understanding and counting tokens", from: "OpenAI Help Center", url: "https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens", year: 2026, backs: "A token is a short word or a part of one. 100 tokens are about 75 English words." },
    { title: "Context windows", from: "Claude docs", url: "https://platform.claude.com/docs/en/build-with-claude/context-windows", year: 2026, backs: "Each model has a limit for one call, such as 200,000 or a million tokens. The answer counts in it too." },
    { title: "Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations?", from: "Gekhman and others", url: "https://arxiv.org/abs/2405.05904", year: 2024, backs: "In their study, models learned new facts slowly in more training, and then made more up." },
    { title: "Context Rot: How Increasing Input Tokens Impacts LLM Performance", from: "Chroma", url: "https://www.trychroma.com/research/context-rot", year: 2025, backs: "In tests with 18 models, answers got less reliable as the prompt got longer." },
  ],
};
