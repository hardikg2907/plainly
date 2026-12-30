import type { Lesson, NodeId, Pipe } from "../types";
import { OWN_CALL } from "./call-own";
import { scene } from "./scene";
import { INSTRUCTION, PAGE_TITLE, PAGE_START, QUESTION, LIMITS, CUT, FULL, IN_TOKENS, CUT_TOKENS, FULL_TOKENS, THOUGHT_TOKENS, SHORT_SYSTEM, FIRST_TURN, HISTORY, ALONE, HISTORY_SUM, ALONE_SUM, ADDED_LOW, ADDED_HIGH, PAGED, PAGED_SUM, PAGED_ALONE_SUM, PAGE_COUNT, PRICE_IN, PRICE_OUT, BUILD_REPLIES, CUT_COUNT, CUT_STOPS } from "../../lesson/scenes/call.data";

const base: NodeId[] = ["question", "pages", "search", "prompt", "model", "answer"];
const stop = (at: NodeId): Pipe => ({ show: base, focus: at, past: base.slice(0, base.indexOf(at)) });

const n = (x: number) => x.toLocaleString("en-US");
const times = (x: number) => (Math.round(x * 10) / 10).toString();
const TURNS = HISTORY.length;
/** What the answer with room says after the cut one ends. */
const REST = FULL.slice(CUT.length).trim().replace(/\n+/g, " ");
const euros = (tokensIn: number, tokensOut: number) => (tokensIn * PRICE_IN + tokensOut * PRICE_OUT) / 1_000_000;

const GIVEN = `user = "user"
assistant = "assistant"
wanted = "text"
finished = "end_turn"
limit = "max_tokens"
refused = "refusal"
million = 1_000_000
price_in = ${PRICE_IN}    # euros for a million input tokens
price_out = ${PRICE_OUT}   # euros for a million output tokens


def message(role, text):
    return {"role": role, "content": text}

# stored replies of our small model
${Object.entries(BUILD_REPLIES).map(([name, value]) => `${name} = ${JSON.stringify(value)}`).join("\n")}
`;

export const lesson: Lesson = {
  id: "call", chapter: "basics", title: "LLM API calls", line: "What you send to a model, what comes back, and what it costs", minutes: 29, question: "call",
  see: "What goes into one call to a model, what comes back, why an answer can be cut, and what a chat costs.",
  builds: "The code around one call in Python: the next request, the text of a reply, use it or not, and its price.",
  steps: [
    {
      id: "request", kind: "show", title: "One request goes out",
      keep: "A request names the model, and holds the system prompt, the messages with their roles and a limit for the answer.",
      beats: [
        { say: "You have seen a request to a model once, as JSON.\nNow we build one, field by field.", pic: "The app of Deskly on the left, with an empty request.", panel: scene("callRequest", 0) },
        { say: "Say the model of Deskly’s assistant runs on the computers of another company, the provider.", pic: "The app of Deskly on the left. On the right, the computers of a provider, with a model on them.", panel: scene("callRequest", 1) },
        { say: "So your code sends it an HTTP request, as to any other service.\nWhat the provider offers for this is its **[[model-api|model API]]**.", pic: "One arrow goes from the app to the model. It has the name “model API”.", panel: scene("callRequest", 2) },
        { say: `A customer writes: “${QUESTION}”\nThe model **knows nothing about your shop**. So what must your code send?`, pic: "The question of the customer, and next to it an empty request.", panel: scene("callRequest", 3) },
        { say: "Here is the request in the form of one provider, Anthropic.\nOther APIs use other names for the same things.", pic: "A request as JSON with five fields: model, system, messages, max_tokens and thinking.", panel: scene("callRequest", 4) },
        { say: "A provider offers several models.\nSo the first field, `model`, says **which one answers**.", pic: "The field model is marked.", panel: scene("callRequest", 5) },
        { say: "Then `system` holds the [[system-prompt|system prompt]]: who the model is, and the help page that it answers from.", pic: `The field system is marked: “${INSTRUCTION}” Below it stands the start of the help page “${PAGE_TITLE}”: “${PAGE_START.split(",")[0]} …”`, panel: scene("callRequest", 6) },
        { say: "`messages` holds the chat. Each message has a **[[role|role]]**, which says who wrote it.\nThis one is from the customer, so its role is `user`.", pic: `The field messages is marked: one message with the role user, “${QUESTION}”`, panel: scene("callRequest", 7) },
        { say: "Then `max_tokens` limits how long the answer can get.\nIts usual name is [[max-tokens|max output tokens]].", pic: `The field max_tokens is marked: ${LIMITS.cut}.`, panel: scene("callRequest", 8) },
        { say: `You pay for each token of the answer, so you set a highest number.\nHere it is very low: ${LIMITS.cut}.`, pic: `The field max_tokens stays marked: ${LIMITS.cut}.`, panel: scene("callRequest", 9) },
        { say: "Last, this model can think before it answers.\nWe **switched that off** here.", pic: "The field thinking is marked: type disabled.", panel: scene("callRequest", 10) },
      ],
    },
    {
      id: "askrequest", kind: "choice",
      ask: "Next, another customer asks how to return a chair. Your app builds a request in the same way. What in it is new?",
      options: ["Only the message of the customer", "The message and the help page", "The message, the help page and the role"], ok: 1,
      miss: {
        0: "The help page in the request is about lost deliveries. A question about a return needs another page.",
        2: "This message comes from a customer too, so its role is still `user`.",
      },
      hint: "Which parts of the request were about the lost desk?",
      then: ["The new question goes into `messages`. Your search finds another help page, and the request gets that one."],
    },
    {
      id: "reply", kind: "show", title: "An answer that sounds complete",
      keep: "An answer can sound complete and still lack its end.",
      beats: [
        { say: "The request goes out, and a reply comes back.\nIts status is 200, so **the call worked**.", pic: "An arrow back from the model to the app, with the status “200 OK”.", panel: scene("callReply", 0) },
        { say: "Here is its text, from `qwen3.5:2b`, our small model.\nIt asks the customer to wait two working days, and to be patient.", pic: `The answer in full: “${CUT}”`, panel: scene("callReply", 1) },
        { say: "It is friendly, it agrees with the page, and it ends with a full stop.\nWould you show it to the customer?", pic: "The same answer, with a question mark next to it.", panel: scene("callReply", 2) },
        { say: `Before you decide, change one thing in the request.\nRaise the limit from ${LIMITS.cut} to ${LIMITS.full} tokens.`, pic: `The field max_tokens changes from ${LIMITS.cut} to ${LIMITS.full}. Nothing else in the request changes.`, panel: scene("callReply", 3) },
        { say: "The answer starts in the same way, and goes on.\nAfter two working days, **the customer should report the order** on the Orders page.", pic: `Under the first answer stands the second one. Its new part is marked: “${REST}”`, panel: scene("callReply", 4) },
        { say: "The missing part held the next steps: a search by the courier, then a free replacement or the money back.", pic: "The last part of the second answer is marked: the search, the free replacement and the money back.", panel: scene("callReply", 5) },
        { say: `So no. **The first answer was cut**: at ${LIMITS.cut} tokens, the model had to stop.\nIts customer would wait, and not know what to do next.`, pic: `The first answer with a cross: the next steps are missing. Under it: limit ${LIMITS.cut} tokens.`, panel: scene("callReply", 6) },
      ],
    },
    {
      id: "stopfield", kind: "show", title: "The reply says why",
      keep: "An answer can be cut at the limit without any error, and the stop reason of the reply says so.",
      beats: [
        { say: "No error told you, and the status was 200.\nStill, the reply told you, in a field of its own: the **[[stop-reason|stop reason]]**.", pic: "The first reply as JSON. The field stop_reason is marked: \"max_tokens\".", panel: scene("callStop", 0) },
        { say: "In the reply, `max_tokens` is the reason: **the answer reached the limit.**\nThe longer reply says `end_turn`: the model ended its turn itself.", pic: "Two replies next to each other: the cut answer with stop_reason max_tokens, the longer one with end_turn.", panel: scene("callStop", 1) },
        { say: `Most cut answers stop inside a sentence.\nIn our test, ${CUT_STOPS} of ${CUT_COUNT} ended with a full stop, and this is the one that **nobody notices**.`, pic: `The ends of ${CUT_COUNT} cut answers. ${CUT_STOPS} of them ends with a full stop, and it is marked.`, panel: scene("callStop", 2) },
        { say: "The model **does not plan its answer** to fit the limit.\nFor short answers, ask for them in the system prompt.", pic: "The limit cuts a long answer. A line in the system prompt that asks for a short answer makes the answer end before the limit.", panel: scene("callStop", 3) },
        { say: "The text itself stands in the field `content`.\nThe content is a list of parts. Here it holds one text.", pic: "The reply as JSON. The field content is marked: a list with one part of the type text.", panel: scene("callStop", 4) },
      ],
    },
    {
      id: "askcut", kind: "choice",
      ask: "Your log shows two answers. One ends with a full stop, and its stop reason is `max_tokens`. The other stops in the middle of a list, with `end_turn`. Which one does your code hold back?",
      options: ["The second one, which stops in a list", "Neither, as both calls had status 200", "The first one, with `max_tokens`"], ok: 2,
      miss: {
        0: "The model ended that turn itself. The list may be bad, but the limit did not cut it.",
        1: "The status says that the call worked. The first answer was still cut at the limit.",
      },
      hint: "Which field says whether the limit cut an answer?",
      then: ["The stop reason says if the limit cut the answer. A full stop does not: a cut can fall right after one."],
    },
    {
      id: "reasons", kind: "show", title: "Read the reason before the text",
      keep: "Read the stop reason before you show the text. After `end_turn`, the text can still be empty or wrong.",
      beats: [
        { say: "So `end_turn` says only that the model ended its turn itself.\nThe text **can still be empty or wrong**.", pic: "The longer answer with the label “end_turn”, and next to it “right?” with a question mark.", panel: scene("callReasons", 0) },
        { say: "A model can also refuse a request, for example one that could help to attack a computer.\nThis is a **[[refusal|refusal]]**.", pic: "A request, and a reply that holds no text.", panel: scene("callReasons", 1) },
        { say: "The Anthropic API then sends the stop reason `refusal`, still with status 200.\nThe text can be empty.", pic: "A reply with status 200, content [] and stop_reason \"refusal\".", panel: scene("callReasons", 2) },
        { say: "A model can also say no in ordinary words, with the reason `end_turn`.\nYour code can’t see this from the stop reason. So always give the customer **a way to reach a person**.", pic: "The reply goes from the model to your code with the stop reason end_turn, and your code gives the answer to the customer. Say its text is “I can’t help with that.” Under it, the customer has a button that leads to a person.", panel: scene("callReasons", 3) },
        { say: "So your code has to decide what to do with each reply.\nAfter a cut, it can send the request once more with a higher limit, and then hand it on.", pic: "A box “your code” between the reply and the customer. A cut answer goes back to the model once more, with a higher limit. Then your code hands it on.", panel: scene("callReasons", 4) },
        { say: "After a refusal, it can hand the chat to a person.", pic: "A refusal goes from your code to a person.", panel: scene("callReasons", 5) },
        { say: "And the list of stop reasons **is not fixed**.\nProviders add new ones, so one day your code meets an unknown one.", pic: "The known stop reasons max_tokens, end_turn and refusal, and below them a new one with a question mark.", panel: scene("callReasons", 6) },
      ],
    },
    {
      id: "askunknown", kind: "choice",
      ask: "A teammate writes this rule: “Show the text to the customer, unless the stop reason is `max_tokens`.” What do you change?",
      options: ["Show it only when the reason is `end_turn`", "Also hold back every reply that says `refusal`", "Also check that the text is not empty"], ok: 0,
      miss: {
        1: "That closes one gap. The next new stop reason still gets through to the customer.",
        2: "A refusal can come with some text, and so can a reason that your code does not know.",
      },
      hint: "Which replies get through this rule that you have never seen?",
      then: ["Name the reason that you accept. Then a new value can’t slip through. Check for an empty text too, but that check alone is not enough."],
    },
    {
      id: "history", kind: "show", title: "The next message",
      keep: "The API keeps nothing by default, so each request holds the whole chat, with who wrote what.",
      beats: [
        { say: "The customer reads the whole answer, waits, and writes again: “I waited. What now?”", pic: "The chat so far: the question, the answer, and the new message “I waited. What now?”", panel: scene("callHistory", 0) },
        { say: "Send only this, and the model can’t know what the customer waited for.\nBy default the API **keeps nothing between calls**: like the model, it is [[stateless|stateless]].", pic: "A request with only the new message. Next to the model stands a question mark.", panel: scene("callHistory", 1) },
        { say: "So your code saves the chat and **sends it again**: the question, the answer and the new message.", pic: "The field messages with three entries: the question, the answer of the model and the new message.", panel: scene("callHistory", 2) },
        { say: "The answer goes back with the role `assistant`.\nBy the role, the model knows who said what.", pic: "The roles of the three messages are marked: user, assistant, user.", panel: scene("callHistory", 3) },
        { say: "Some APIs can keep the chat for you, on their servers.\nOpenAI and Anthropic still charge you for all of it.", pic: "The chat is kept at the provider. The count of input tokens still holds all of it.", panel: scene("callHistory", 4) },
      ],
    },
    {
      id: "askhistory", kind: "choice",
      ask: "Your app sends the first question and the new message, but not the first answer. The customer writes: “Do the second step that you named.” What happens?",
      options: ["The API adds its first answer from the last call", "The model doesn’t know what it named, and may guess", "The API returns an error, as two `user` messages follow"], ok: 1,
      miss: {
        0: "By default the API keeps nothing. The model reads only what this request holds.",
        2: "The request is valid. The API can’t know that an answer is missing.",
      },
      hint: "What is in this request, and what is not?",
      then: ["The model reads only this request. So send its answer too, with the role `assistant`."],
    },
    {
      id: "bill", kind: "show", title: "What one call costs",
      keep: "The usage of a reply counts the input tokens and the output tokens, and each kind has its own price.",
      beats: [
        { say: "What does one call cost? Each reply says what its call used.\nThis is its **[[usage|usage]]**.", pic: "The reply as JSON. The field usage is marked.", panel: scene("callBill", 0) },
        { say: `**[[input-output-tokens|Input tokens]]** are what the model read: the system prompt and the message.\nFor our first question, that is ${IN_TOKENS}.`, pic: `The request, with its count: ${IN_TOKENS} input tokens.`, panel: scene("callBill", 1) },
        { say: `Output tokens are what the model wrote.\nThe cut answer had ${CUT_TOKENS}, and the whole one ${FULL_TOKENS}.`, pic: `Under the two answers: ${CUT_TOKENS} and ${FULL_TOKENS} output tokens.`, panel: scene("callBill", 2) },
        { say: "Each kind has its own price for a million [[token|tokens]].\nAt three providers that we checked, an output token mostly costs **about five times an input token**.", pic: "Two price tags, one for input and one for output. The one for output is about five times as high.", panel: scene("callBill", 3) },
        { say: "A higher price for an output token fits what you know: the prompt goes through the model together, and each new token needs **a pass of its own**.", pic: "The whole prompt goes into the model in one pass. Each new token needs a pass of its own.", panel: scene("callBill", 4) },
        { say: `Say ${PRICE_IN} euro for a million input tokens, and ${PRICE_OUT} euros for a million output tokens.`, pic: `The two price tags: ${PRICE_IN} euro and ${PRICE_OUT} euros for a million tokens.`, panel: scene("callBill", 5) },
      ],
    },
    {
      id: "askbill", kind: "choice",
      ask: "At these prices, a call has 2,000 input tokens and 600 output tokens. Which part of its bill is larger?",
      options: ["The input, as 2,000 × 1 is more than 600 × 1", "The output, as 600 × 5 is more than 2,000 × 1", "The input, as 2,000 × 5 is more than 600 × 1"], ok: 1,
      miss: {
        0: "That uses one price for both. An output token has its own price, and it is higher.",
        2: "That swaps the prices. The price of 5 is for output tokens.",
      },
      hint: "How many input tokens cost as much as one output token?",
      then: ["600 × 5 is 3,000, and that is more than 2,000 × 1. So count each part with its own price."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Your code sends the request, reads the stop reason, shows only a whole answer, and records the usage.",
      beats: [
        { say: "A customer asks about the desk that has not arrived.", pic: "The diagram. The box “Question” is marked, with the question of the customer.", pipe: stop("question"), panel: { p: "stop", lines: [`“${QUESTION}”`] } },
        { say: "Your search finds the help page.\nYour code builds the request with the help page, the question and a limit.", pic: "The box “Prompt” is marked. It is the request, with the system prompt, the help page, the question and a limit.", pipe: stop("prompt"), panel: { p: "stop", title: "The request", lines: ["The system prompt and the help page", "The question", `A limit of ${LIMITS.full} tokens`] } },
        { say: "The model API sends back a reply: the content, the stop reason and the usage.", pic: "The box “Model” is marked. Its reply holds the content, the stop reason and the usage.", pipe: stop("model"), panel: { p: "stop", title: "The reply", lines: ["The content", "The stop reason", "The usage"] } },
        { say: "A call can also fail or take too long, like any other.\nThen there is no answer at all, and your code decides if it tries again.", pic: "The box “Model” is marked. No reply comes back from it, and the question is whether your code tries again.", pipe: stop("model"), panel: { p: "stop", title: "No reply came", lines: ["Does your code try again?"] } },
        { say: "Your code reads the stop reason first.\n**Only a whole answer** goes to the customer.", pic: "The box “Answer” is marked. The model ended its turn, so the customer gets the answer.", pipe: stop("answer"), panel: { p: "stop", title: "Your code reads the stop reason", lines: ["The model ended its turn", "So the customer gets the answer"] } },
        { say: "Last, your code records the usage, so you know what this chat costs.", pic: `Under the box “Answer”, the usage goes into a record: ${IN_TOKENS} input tokens and ${FULL_TOKENS} output tokens.`, pipe: stop("answer"), panel: { p: "stop", title: "The record", lines: [`${IN_TOKENS} input tokens`, `${FULL_TOKENS} output tokens`] } },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know what goes out, what comes back and what you pay for.\nNext, you calculate the bill of a chat, and write the code around a call." },
    {
      id: "why", kind: "show", title: "Why use an API?",
      keep: "An API saves you the machine. You pay for each token, your data leaves, and the provider can change the model.",
      beats: [
        { say: "Why not run your own model?\nYour machine would have to hold all its parameters, and large models have very many.", pic: "A model with very many parameters next to a machine that it does not fit into.", panel: scene("callWhy", 0) },
        { say: "With an API, you need no such machine.\nYou send HTTP, and you pay for each token.", pic: "The app sends a request to the provider, and a count of tokens goes up.", panel: scene("callWhy", 1) },
        { say: "You also give something up. Your customer’s words **go to the provider**.\nAnd the provider can change the model or its price.", pic: "The text of the customer crosses a line to the provider. There, the model and the price can change.", panel: scene("callWhy", 2) },
        { say: "You seldom write that HTTP request yourself: providers have libraries for common languages, and many services copy OpenAI’s request form.", pic: "Your code calls a library, and the library sends a request in OpenAI’s form to one of several services.", panel: scene("callWhy", 3) },
        { say: "Ollama, a free program, takes the request that you saw, and answers it with a model **on your own computer**.", pic: "A laptop with Ollama: the request and the reply stay on it.", panel: scene("callWhy", 4) },
      ],
    },
    {
      id: "hand", kind: "show", title: "The bill, by hand",
      keep: "Cost = (input tokens × input price + output tokens × output price) ÷ 1,000,000.",
      beats: [
        { say: `Take a call with 1,000 input tokens and 200 output tokens, at ${PRICE_IN} and ${PRICE_OUT} euros for a million.`, pic: `Two blocks of tokens: 1,000 input and 200 output. Above each, its price for a million: ${PRICE_IN} and ${PRICE_OUT} euros.`, panel: scene("callHand", 0) },
        { say: `The input costs, in euros:\n1,000 × ${PRICE_IN} ÷ 1,000,000 = ${euros(1000, 0)}`, pic: `Under the input: ${euros(1000, 0)} euros.`, panel: scene("callHand", 1) },
        { say: `The output costs, in euros:\n200 × ${PRICE_OUT} ÷ 1,000,000 = ${euros(0, 200)}\nSo 200 output tokens cost as much as 1,000 input tokens.`, pic: `Under the output: ${euros(0, 200)} euros. The two amounts are equal.`, panel: scene("callHand", 2) },
        { say: `Together that is **${euros(1000, 200)} euros for a call**.\nAt 1,000 calls a day, it is ${euros(1000, 200) * 1000} euros a day.`, pic: `The two amounts add up to ${euros(1000, 200)} euros. Times 1,000 calls: ${euros(1000, 200) * 1000} euros a day.`, panel: scene("callHand", 3) },
        { say: "As one formula: (input tokens × input price + output tokens × output price) ÷ 1,000,000.", pic: `The formula, with the numbers under it: (1,000 × ${PRICE_IN} + 200 × ${PRICE_OUT}) ÷ 1,000,000.`, panel: scene("callHand", 4) },
      ],
    },
    {
      id: "handask", kind: "number",
      ask: "A call has 3,000 input tokens and 500 output tokens, at the same prices. How much do 1,000 such calls cost?",
      value: euros(3000, 500) * 1000, tolerance: 0.01, unit: "euros",
      hint: "First find the cost of one call, as you did above. Then take it 1,000 times.",
      then: [`3,000 × ${PRICE_IN} + 500 × ${PRICE_OUT} is 5,500. Divided by 1,000,000, that is ${euros(3000, 500)} euros a call. So 1,000 calls cost ${euros(3000, 500) * 1000} euros.`],
    },
    {
      id: "grows", kind: "show", title: "A chat of ten messages",
      keep: "Each call of a chat sends all earlier turns again, so the input grows with each turn.",
      beats: [
        { say: "What does this mean for a whole chat? Say a customer writes ten short messages.\nEach call sends **all earlier turns again**. A turn of a chat is a message with its answer.", pic: "Three calls of a chat, one under the other. Call 1 sends message 1. Call 2 sends turn 1 again, and message 2. Call 3 sends turns 1 and 2 again, and message 3. The turns that are sent again are filled.", panel: scene("callGrows", 0) },
        { say: `In our test, ten such messages went to our small model.\nEach call also sends the system prompt.`, pic: `The system prompt “${SHORT_SYSTEM}” and the first of the ten messages, “${FIRST_TURN}”`, panel: scene("callGrows", 1) },
        { say: `First, each message went alone, with no chat before it.\nTogether these ten calls had ${n(ALONE_SUM)} input tokens.`, pic: `Ten single calls of about the same size. In all: ${n(ALONE_SUM)} input tokens.`, panel: scene("callGrows", 2) },
      ],
    },
    {
      id: "guess", kind: "choice", guess: true,
      ask: "Now they go in one chat, and each call holds all turns before it. How much input do the ten calls have together?",
      options: ["About 2 times as much, as the messages are short", `About ${Math.round(HISTORY_SUM / ALONE_SUM)} times as much`, "About 55 times as much"], ok: 1,
      miss: {},
      hint: "Each call holds the system prompt, and also every earlier message and answer.",
      then: [`The ten calls have ${n(HISTORY_SUM)} input tokens, about ${Math.round(HISTORY_SUM / ALONE_SUM)} times as much as ${n(ALONE_SUM)}.`],
    },
    {
      id: "added", kind: "show", title: "What each turn adds",
      keep: "Each turn adds its question and answer to every later call, so the old turns soon are most of the input.",
      beats: [
        { say: "Why that much? Start with a simple count.\nSay call 1 has 100 input tokens, and each call has 100 more than the one before.", pic: "Ten bars of 100, 200 and so on, up to 1,000 tokens.", panel: scene("callAdded", 0) },
        { say: "Ten calls of 100 would be 1,000 tokens, but **these have 5,500**.\nThat is 55 parts of 100, because 1 + 2 + … + 10 is 55.", pic: "The ten bars are cut into parts of 100 tokens: 55 parts.", panel: scene("callAdded", 1) },
        { say: `A real chat is not so even.\nIn our test, call 1 sent ${HISTORY[0]} input tokens, and call ${TURNS} sent ${HISTORY.at(-1)}.`, pic: `Ten bars of the chat, from ${HISTORY[0]} to ${HISTORY.at(-1)} tokens, next to ten single calls of about ${ALONE[0]} each.`, panel: scene("callAdded", 2) },
        { say: `Each call added the last answer, the new message and the marks of the [[chat-template|chat template]].\nThat was **${ADDED_LOW} to ${ADDED_HIGH} tokens each time**.`, pic: `One bar of the chat in its parts: the first call, and ${ADDED_LOW} to ${ADDED_HIGH} tokens for each later turn.`, panel: scene("callAdded", 3) },
        { say: "One turn adds about as much as the whole first call.\nSo **the old turns soon are most** of the input.", pic: "In the bar of the tenth call, the old turns are far larger than the fixed start.", panel: scene("callAdded", 4) },
      ],
    },
    {
      id: "paged", kind: "show", title: "A long system prompt",
      keep: "A large fixed part, such as help pages, can be most of the input. Prompt caching helps only with a start that stays the same.",
      beats: [
        { say: `Now put six help pages into the system prompt.\nThe first call has ${n(PAGED[0]!)} tokens, and the ten calls have ${n(PAGED_SUM)}.`, pic: `The same chat with ${PAGE_COUNT} pages in front of each call: from ${n(PAGED[0]!)} to ${n(PAGED.at(-1)!)} tokens, ${n(PAGED_SUM)} in all.`, panel: scene("callPaged", 0) },
        { say: `Sent alone, the messages have ${n(PAGED_ALONE_SUM)} tokens, as the pages go in each time.\nSo here the chat has **about ${times(PAGED_SUM / PAGED_ALONE_SUM)} times the input**.`, pic: `Two totals with the pages: ${n(PAGED_SUM)} in one chat, and ${n(PAGED_ALONE_SUM)} for the messages alone.`, panel: scene("callPaged", 1) },
        { say: "So look at what is sent again and again.\nSend **only the pages that a question needs**.", pic: "Call 10 in two parts: mostly pages, and old turns. The first is framed as the part to make smaller.", panel: scene("callPaged", 2) },
        { say: "Send fewer old turns when a chat gets long.\nBut then the model **does not know what stood in them**.", pic: "Call 10 with its oldest turns left out, framed. The model has a question mark where they stood.", panel: scene("callPaged", 3) },
        { say: "While the system prompt and the old turns stay the same, each call starts with the text of the call before.\nThen [[prompt-caching|prompt caching]] can lower the price of this start, if it is long enough.", pic: "Two calls, one under the other. Call 10 starts with the text of call 9, framed as “the same start”, and has a short new end.", panel: scene("callPaged", 4) },
        { say: "A new help page in `system` ends that.\nFrom the page on, the two texts differ, so **only the short start before it** can be reused.", pic: "Two calls, for question A and question B. Both start with the fixed text, framed. Then comes page A in one and page B in the other. A cross marks the place where the texts start to differ.", panel: scene("callPaged", 5) },
        { say: "So put a page that changes **next to the question**, after the fixed text.\nThen the long start is the same again.", pic: "In both calls, the page now stands next to the question, after the old turns. The framed start, with the fixed text and the old turns, is the same again.", panel: scene("callPaged", 6) },
      ],
    },
    {
      id: "parts", kind: "show", title: "The text is not always first",
      keep: "The content of a reply is a list of parts, so take the parts of the type text, wherever they stand.",
      beats: [
        { say: "You saw that `content` is a list of parts.\nEach part has a type, and ours was `text`.", pic: "The reply, with content as a list of one part of the type text.", panel: scene("callParts", 0) },
        { say: `A reasoning model writes thinking before its answer.\nWe took the line \`thinking\` out, raised the limit to ${n(LIMITS.thinking)} tokens, and asked again.`, pic: `The request with the line thinking taken out, and max_tokens ${LIMITS.thinking}.`, panel: scene("callParts", 1) },
        { say: "Now the first part has the type `thinking`, and **the answer comes second**.", pic: "The content with two parts: thinking, and then text.", panel: scene("callParts", 2) },
        { say: "So code that reads the first part as the text finds no answer.\nTake each part of the type `text`, wherever it stands.", pic: "The first part, of the type thinking, has the mark “not the answer”. The second part, of the type text, is marked as the answer: your code takes it by its type.", panel: scene("callParts", 3) },
        { say: `The thinking counts toward the limit, and **you pay for it**.\nThis call had ${n(THOUGHT_TOKENS)} output tokens, and not ${FULL_TOKENS}.`, pic: `Two bars: ${FULL_TOKENS} output tokens without thinking, and ${n(THOUGHT_TOKENS)} with it.`, panel: scene("callParts", 4) },
      ],
    },
    {
      id: "askparts", kind: "choice",
      ask: "A model that thinks gets a limit of 500 tokens. Its reply has one part, of the type `thinking`, and the stop reason `max_tokens`. What happened?",
      options: ["Your code took the wrong part out of the content", "The thinking used the whole limit", "The model refused, and wrote down only its reasons"], ok: 1,
      miss: {
        0: "The reply has no part of the type `text` at all, so no code could take one.",
        2: "A refusal has the stop reason `refusal`. This reason says that the limit was reached.",
      },
      hint: "Which tokens count toward the limit?",
      then: ["The limit came before the answer began. Set a higher limit for a model that thinks. Some models also let you switch thinking off."],
    },
    {
      id: "names", kind: "show", title: "Same things, other names",
      keep: "Each API has its own field names, values and settings, so read the pages of the one that you use.",
      beats: [
        { say: "Say Deskly adds a second provider, for the days when the first one fails.\nNow your code meets another API.", pic: "The app of Deskly with two providers, each with its own request form.", panel: scene("callNames", 0) },
        { say: "In OpenAI’s Chat Completions form, `stop_reason` is called `finish_reason`.", pic: "Two columns, one for each form: stop_reason next to finish_reason.", panel: scene("callNames", 1) },
        { say: "The values differ too.\nOur `max_tokens` is `length` there, and `end_turn` is `stop`.", pic: "Under the two fields, the pairs of values: max_tokens and length, end_turn and stop.", panel: scene("callNames", 2) },
        { say: "There, the system prompt is a message at the start, with the role `system`, or `developer` for newer models.", pic: "The two requests: a field system in one, a first message with the role system or developer in the other.", panel: scene("callNames", 3) },
        { say: "OpenAI also has a newer form, the Responses API, with other names again.", pic: "A table of three forms. The system prompt: system, a message, instructions. The chat: messages, messages, input. The answer: content, message, output. The stop reason: stop_reason, finish_reason, and status. With the status incomplete, the field incomplete_details says why.", panel: scene("callNames", 4) },
        { say: "Settings differ as well. Some newer models refuse a `temperature`, and **the call fails**.\nSo read the page of your model before you copy a request.", pic: "A copied request with a temperature, and an error with the status 400 as its reply.", panel: scene("callNames", 5) },
      ],
    },
    {
      id: "key", kind: "show", title: "The key",
      keep: "The API key stays on your server.",
      beats: [
        { say: "Whichever API you use, somebody pays for each call.\nSo a call needs an **[[api-key|API key]]**, a secret string that says who that is. Say Deskly’s first web page calls the model.", pic: "The box “Deskly’s web page” holds the header x-api-key with Deskly’s key, and calls the provider. A bill says: to pay, Deskly.", panel: scene("callKey", 0) },
        { say: "Everybody who opens a web page can read its code, and a key in it.\nSo **keep the key on your server**, and let the page call your server.", pic: "The web page, with no key, calls your server. The key now stands in the box of your server, and your server calls the provider.", panel: scene("callKey", 1) },
      ],
    },
    {
      id: "stream", kind: "show", title: "The stream",
      keep: "With streaming, the stop reason comes at the end. A stream without one counts as cut.",
      beats: [
        { say: "Now the page waits for your server, and your server for the model.\nSay that takes ten seconds. With **[[streaming|streaming]]**, the answer comes in small parts while the model writes.", pic: "The start of the longer answer arrives in the chat window in small parts, one after the other. It stops inside a sentence, as the rest is still to come.", panel: scene("callStream", 0) },
        { say: "The stop reason then comes at the end, after the text.\nWhen the stream breaks, none comes, so treat the text as cut.", pic: "Two rows of small parts of an answer. The first ends with the stop reason. The second breaks off, without one, and is marked as cut.", panel: scene("callStream", 1) },
      ],
    },
    {
      id: "askstream", kind: "choice",
      ask: "Your app streams each answer into the chat window. At the end of one, the stop reason is `max_tokens`. What should your app do?",
      options: ["Mark the answer as not complete, and offer a person", "Nothing, as the customer has read the text already", "Check the stop reason before it shows the first part"], ok: 0,
      miss: {
        1: "The customer may act on half an answer, such as a wait with no next step.",
        2: "The stop reason comes at the end. The first parts show before you can know it.",
      },
      hint: "What has the customer seen when the stop reason arrives?",
      then: ["With streaming, you learn late that an answer was cut. So your app must be able to mark or replace a text that already shows."],
    },
    {
      id: "build", kind: "build", title: "Build the code around a call", keep: "You wrote the next request, the text of a reply, the choice to use it, and the cost of a call.",
      task: [
        "`next_messages(pairs, question)` gets each earlier question of a chat with its answer, and the new question. It gives the messages of the next request.",
        "`answer_text(reply)` gives the text of all parts of the type `text`. `decide(reply)` gives `\"use\"`, `\"cut\"`, `\"refused\"` or `\"unknown\"`, by the stop reason.",
        "`call_cost(usage, price_in, price_out)` gives the cost of one call in euros. The prices are for a million tokens.",
      ],
      given: GIVEN,
      parts: [
        {
          title: "The next request",
          say: "The API keeps nothing, so each request holds the whole chat. `pairs` holds each earlier question, `asked`, with its answer, `answered`. `message(role, text)` makes one message. What goes into the list after each earlier question?",
          code: "def next_messages(pairs, question):\n    messages = []\n    for asked, answered in pairs:\n        messages.append(message(user, asked))\n        messages.append(___)\n    messages.append(message(user, question))\n    return messages\n",
          fill: ["message(assistant, answered)"],
          python: [
            { code: "for asked, answered in pairs:", means: "This goes through the list one pair at a time, and names the two texts of each pair." },
            { code: "messages.append(…)", means: "`append` adds one thing at the end of the list." },
          ],
          tests: [
            { why: "The second turn: question, answer, new question", call: "next_messages([('My desk has not arrived.', 'Wait two working days.')], 'I waited. What now?')", want: "[{'role': 'user', 'content': 'My desk has not arrived.'}, {'role': 'assistant', 'content': 'Wait two working days.'}, {'role': 'user', 'content': 'I waited. What now?'}]" },
            { why: "The first turn has nothing before it", call: "next_messages([], 'My desk has not arrived.')", want: "[{'role': 'user', 'content': 'My desk has not arrived.'}]" },
            { why: "The third turn has 5 messages", call: "len(next_messages([('a', 'b'), ('c', 'd')], 'e'))", want: "5" },
          ],
          hint: "The model wrote the answer, so its role is `assistant`. `message` takes the role and then the text.",
        },
        {
          title: "The text of the reply",
          say: "The content of a reply is a list of parts, and `kind` is the type of this part. `wanted` is the type `text`, which the customer may see. When does the text of a part belong to the answer?",
          code: "def answer_text(reply):\n    text = \"\"\n    for part in reply[\"content\"]:\n        kind = part[\"type\"]\n        if ___:\n            text = text + part[\"text\"]\n    return text\n",
          fill: ["kind == wanted"],
          python: [
            { code: "part[\"type\"]", means: "This reads the field `type` of the part, as `part.type` does in other languages." },
            { code: "if …:", means: "`if` runs the indented line only when its test is true. Two signs, `==`, ask whether two things are the same." },
          ],
          tests: [
            { why: "A thinking part stands first: take only the text", call: "answer_text({'content': [{'type': 'thinking', 'thinking': 'The page says two days.'}, {'type': 'text', 'text': 'Wait two working days.'}]})", want: "'Wait two working days.'" },
            { why: "One text part", call: "answer_text({'content': [{'type': 'text', 'text': 'Yes.'}]})", want: "'Yes.'" },
            { why: "Two text parts around a part of a type that you do not know", call: "answer_text({'content': [{'type': 'text', 'text': 'I check. '}, {'type': 'tool_use', 'name': 'find_order'}, {'type': 'text', 'text': 'It left today.'}]})", want: "'I check. It left today.'" },
            { why: "Only thinking, so there is no answer", call: "answer_text({'content': [{'type': 'thinking', 'thinking': 'Let me see.'}]})", want: "''" },
          ],
          hint: "Look for a part by its type, and never by its place. `==` asks whether two things are the same.",
        },
        {
          title: "Use it, or not",
          say: "`reason` is the stop reason. `limit` stands for `max_tokens`, `refused` for `refusal`, and `finished` for `end_turn`. Providers add new reasons over time. When may your code use the answer?",
          code: "def decide(reply):\n    reason = reply[\"stop_reason\"]\n    if reason == limit:\n        return \"cut\"\n    if reason == refused:\n        return \"refused\"\n    if ___:\n        return \"use\"\n    return \"unknown\"\n",
          fill: ["reason == finished"],
          tests: [
            { why: "The model ended its turn itself", call: "decide({'stop_reason': 'end_turn'})", want: "'use'" },
            { why: "The answer reached the limit", call: "decide({'stop_reason': 'max_tokens'})", want: "'cut'" },
            { why: "The model refused", call: "decide({'stop_reason': 'refusal'})", want: "'refused'" },
            { why: "A reason that your code does not know", call: "decide({'stop_reason': 'pause_turn'})", want: "'unknown'" },
          ],
          hint: "Accept only what you know. One stop reason means that the model ended its turn itself: `finished`.",
        },
        {
          title: "The cost of a call",
          say: "`usage` holds the two counts of a reply. Prices are for a `million` tokens. A real reply counts cached tokens in fields of their own, with their own prices. What does this call cost in euros?",
          code: "def call_cost(usage, price_in, price_out):\n    tokens_in = usage[\"input_tokens\"]\n    tokens_out = usage[\"output_tokens\"]\n    return ___\n",
          fill: ["(tokens_in * price_in + tokens_out * price_out) / million"],
          tests: [
            { why: "1,000 tokens in and 200 out, as you calculated", call: "call_cost({'input_tokens': 1000, 'output_tokens': 200}, 1, 5)", want: "0.002" },
            { why: "A million of each costs both prices", call: "call_cost({'input_tokens': 1_000_000, 'output_tokens': 1_000_000}, 1, 5)", want: "6" },
            { why: "Other prices", call: "call_cost({'input_tokens': 500, 'output_tokens': 100}, 2, 10)", want: "0.002" },
          ],
          hint: "Each kind of token has its own price. Add the two amounts, and then divide by `million`.",
        },
      ],
      play: `total = 0
for turn, reply in enumerate(chat, 1):
    usage = reply["usage"]
    total = total + call_cost(usage, price_in, price_out)
    print("call", turn, ":", usage["input_tokens"], "in,", usage["output_tokens"], "out")
print(round(total * 1000, 2), "euros for 1,000 such chats")

print()
print("limit ${LIMITS.cut}:", decide(cut_reply))
print(answer_text(cut_reply))
print()
print("limit ${LIMITS.full}:", decide(full_reply))`,
      tries: {
        say: "Try another line. A press puts it last and runs it.",
        lines: [
          { name: "twice the prices", code: "print(round(sum(call_cost(reply[\"usage\"], 2, 10) for reply in chat) * 1000, 2), \"euros for 1,000 such chats\")" },
          { name: "the reply of a model that thinks", code: "print([part[\"type\"] for part in thought_reply[\"content\"]])\nprint(decide(thought_reply))\nprint(answer_text(thought_reply))" },
          { name: "the input alone", code: "print(sum(reply[\"usage\"][\"input_tokens\"] for reply in chat), \"input tokens in the chat\")\nprint(10 * chat[0][\"usage\"][\"input_tokens\"], \"if each call were as large as the first\")" },
        ],
      },
      starter: "def next_messages(pairs, question):\n    # the messages of the next request: each earlier question and answer, then the new question\n    return []\n\ndef answer_text(reply):\n    # the text of all parts of the type \"text\"\n    return \"\"\n\ndef decide(reply):\n    # \"use\", \"cut\", \"refused\" or \"unknown\", by the stop reason\n    return \"use\"\n\ndef call_cost(usage, price_in, price_out):\n    # euros for one call: the prices are for a million tokens\n    return 0\n",
      tests: [
        { why: "The second turn: question, answer, new question", call: "next_messages([('a', 'b')], 'c')", want: "[{'role': 'user', 'content': 'a'}, {'role': 'assistant', 'content': 'b'}, {'role': 'user', 'content': 'c'}]" },
        { why: "A thinking part stands first: take only the text", call: "answer_text({'content': [{'type': 'thinking', 'thinking': 'Hm.'}, {'type': 'text', 'text': 'Yes.'}]})", want: "'Yes.'" },
        { why: "The model ended its turn itself", call: "decide({'stop_reason': 'end_turn'})", want: "'use'" },
        { why: "The answer reached the limit", call: "decide({'stop_reason': 'max_tokens'})", want: "'cut'" },
        { why: "The model refused", call: "decide({'stop_reason': 'refusal'})", want: "'refused'" },
        { why: "A reason that your code does not know", call: "decide({'stop_reason': 'pause_turn'})", want: "'unknown'" },
        { why: "1,000 tokens in and 200 out", call: "call_cost({'input_tokens': 1000, 'output_tokens': 200}, 1, 5)", want: "0.002" },
      ],
      hints: [
        "A message is made with `message(role, text)`, and the role of an answer is `assistant`. Take parts by their `type`.",
        "`decide` says `\"use\"` for one reason only: `finished`. Its last line returns `\"unknown\"`.",
        "`call_cost` is (input tokens × input price + output tokens × output price) ÷ `million`.",
      ],
      solution: "def next_messages(pairs, question):\n    messages = []\n    for asked, answered in pairs:\n        messages.append(message(user, asked))\n        messages.append(message(assistant, answered))\n    messages.append(message(user, question))\n    return messages\n\ndef answer_text(reply):\n    text = \"\"\n    for part in reply[\"content\"]:\n        kind = part[\"type\"]\n        if kind == wanted:\n            text = text + part[\"text\"]\n    return text\n\ndef decide(reply):\n    reason = reply[\"stop_reason\"]\n    if reason == limit:\n        return \"cut\"\n    if reason == refused:\n        return \"refused\"\n    if reason == finished:\n        return \"use\"\n    return \"unknown\"\n\ndef call_cost(usage, price_in, price_out):\n    tokens_in = usage[\"input_tokens\"]\n    tokens_out = usage[\"output_tokens\"]\n    return (tokens_in * price_in + tokens_out * price_out) / million\n",
      then: [
        `Call 1 sent ${HISTORY[0]} input tokens, and call ${TURNS} sent ${HISTORY.at(-1)}. Why?`,
        "Each call holds the chat so far, so you pay for the first message ten times.",
      ],
      own: {
        say: "Make the same call yourself. This program sends the question about the desk to a small model on your computer. It prints each part of the reply, the stop reason and the tokens. It is free, and nothing leaves your computer.",
        steps: [
          { say: "Install Python and Ollama. Ollama is a free program that runs AI models.", links: [{ title: "Python", url: "https://www.python.org/downloads/" }, { title: "Ollama", url: "https://ollama.com/download" }] },
          { say: "Open a terminal and get the model, about 3.1 GB.", code: { name: "the command", text: "ollama pull qwen3.5:2b" } },
          { say: "Save this code as `call.py`.", code: { name: "the code", text: OWN_CALL, python: true } },
          { say: "Start it with a limit of 40 tokens. On Windows, write `py` in place of `python3`.", code: { name: "the command", text: "python3 call.py" } },
          { say: "Then give the answer room.", code: { name: "the command", text: "python3 call.py 500" } },
        ],
        then: "Compare the two stop reasons and the two counts of output tokens. At 40 tokens, yours will probably stop inside a sentence. Your answers can differ a little from ours.",
      },
    },
  ],
  links: [
    { title: "Using the Messages API", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/build-with-claude/working-with-messages", type: "Docs", level: "Easy", length: "two parts", why: "The same request and reply in many programming languages.", part: "“Basic request and response” and “Multiple conversational turns”", ask: "How do you continue a chat?" },
    { title: "Stop reasons and fallback", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons", type: "Docs", level: "Medium", length: "two parts", why: "All stop reasons of this API, and what to do with each one.", part: "“Quick reference” and “Best practices for handling stop reasons”", ask: "What do you do when an answer is cut?" },
    { title: "Conversation state", from: "OpenAI docs", url: "https://developers.openai.com/api/docs/guides/conversation-state", type: "Docs", level: "Easy", length: "two parts", why: "The same idea in OpenAI’s newer form, the Responses API, and then how the server can keep the chat.", part: "“Manually manage conversation state” and “Passing context from the previous response”", ask: "Do you pay for old turns when the server keeps them?" },
    { title: "Anthropic compatibility", from: "Ollama docs", url: "https://docs.ollama.com/api/anthropic-compatibility", type: "Docs", level: "Easy", length: "one part", why: "These calls on your own computer. Its example takes the first part, so change that for a model that thinks.", part: "“Endpoints”", ask: "Which fields does this copy support?" },
  ],
  sources: [
    { title: "Using the Messages API", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/build-with-claude/working-with-messages", year: 2026, backs: "The API keeps nothing by default, so each request holds the chat. Thinking counts toward the limit. Newer models refuse a temperature." },
    { title: "Stop reasons and fallback", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons", year: 2026, backs: "Each reply says why the model stopped. A refusal comes with status 200." },
    { title: "Conversation state", from: "OpenAI docs", url: "https://developers.openai.com/api/docs/guides/conversation-state", year: 2026, backs: "When the server keeps the chat, the old turns are still paid as input tokens." },
    { title: "Message threads", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/build-with-claude/message-threads", year: 2026, backs: "A chat that the server keeps does not change the price." },
    { title: "Pricing", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/about-claude/pricing", year: 2026, backs: "Input and output tokens have their own price for a million tokens." },
    { title: "Authentication", from: "Anthropic docs", url: "https://platform.claude.com/docs/en/manage-claude/authentication", year: 2026, backs: "A key in the code of a web page can be read by anybody who uses it." },
  ],
};
