import data from "../../data/running.json";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const base: NodeId[] = ["question", "pages", "search", "prompt", "model", "answer"];
const stop = (at: NodeId): Pipe => ({ show: base, focus: at, past: base.slice(0, base.indexOf(at)) });

const count = (x: number) => x.toLocaleString("en-US");
const middle = (numbers: number[]) => {
  const s = [...numbers].sort((a, b) => a - b);
  return (s[Math.floor((s.length - 1) / 2)]! + s[Math.ceil((s.length - 1) / 2)]!) / 2;
};
const span = (numbers: number[], digits = 0) => `${Math.min(...numbers).toFixed(digits)} to ${Math.max(...numbers).toFixed(digits)}`;
const gb = (bytes: number, digits = 2) => (bytes / 1e9).toFixed(digits);

/** The times of the short and of the long prompt: the middle of five runs each. */
const timing = (target: number) => {
  const rows = data.ttft.filter((r) => r.target === target);
  return { tokens: rows[0]!.prompt_tokens, start: middle(rows.map((r) => r.ttft)), each: middle(rows.map((r) => r.ms_per_token)) };
};
const short = timing(100), long = timing(4000);

/** One request of the long support prompt, by what changed since the request before. */
const reused = (name: string) => {
  const rows = data.cache.filter((r) => r.case === name);
  return { tokens: rows[0]!.prompt_tokens, kept: middle(rows.map((r) => r.cached)), read: middle(rows.map((r) => r.prompt_tokens - r.cached)), start: middle(rows.map((r) => r.ttft)) };
};
const fresh = reused("new"), same = reused("same"), atEnd = reused("end"), atStart = reused("start");

// The hand example: a prompt of 1,000 tokens and an answer of 100.
const PROMPT = 1000, ANSWER = 100;
const without = ANSWER * PROMPT + (ANSWER * (ANSWER - 1)) / 2, withCache = PROMPT + ANSWER - 1;
const speedUp = data.nocache.map((s) => {
  const time = (cache: boolean) => middle(s.runs.filter((r) => r.prompt === PROMPT && r.cache === cache).map((r) => r.seconds));
  return time(false) / time(true);
});

const small = data.models["1.7b"], larger = data.models["8b"];
const BYTES = 2, CHAT = 4000, RAM = 16e9, SPARE = 2e9, CARD = 24e9;
const oneKey = small.head_size * BYTES;
const oneLayer = 2 * oneKey * small.kv_heads;
const oneToken = oneLayer * small.layers;
const oneChat = oneToken * CHAT;
const parameters = small.parameters * BYTES;
const room = RAM - parameters - SPARE;
const largerToken = 2 * larger.layers * larger.kv_heads * larger.head_size * BYTES;
const largerRoom = CARD - larger.parameters * BYTES - SPARE;
const log = data.kv_log.find((r) => r.cells === 4096 && r.kind === "f16")!;

const ceiling = (bytes: number) => Math.round(data.bandwidth / bytes);
const and = (items: string[]) => `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
const formats = ["fp16", "q8_0", "q4_K_M"] as const;
const speed = (series: string, format: string) => middle(data.speed.filter((r) => r.series === series && r.format === format).map((r) => r.tokens_per_s));
const faster = ["s1", "s2"].map((s) => speed(s, "q4_K_M") / speed(s, "fp16"));
const right = formats.map((f) => data.answers[f].filter((r) => r.ok).length);
const asked = data.answers.fp16.length;
const changed = (format: "q8_0" | "q4_K_M") => data.next[format].places - data.next[format].same_top_as_fp16;

const batches = ["s1", "s2", "s3"].map((series) => {
  const rows = (slots: number, chats: number) => data.batch.filter((r) => r.series === series && r.slots === slots && r.chats === chats);
  return {
    total: middle(rows(4, 4).map((r) => r.tokens_per_s)) / middle(rows(4, 1).map((r) => r.tokens_per_s)),
    each: middle(rows(4, 4).flatMap((r) => r.chat_tokens_per_s)) / middle(rows(4, 1).flatMap((r) => r.chat_tokens_per_s)),
    queue: middle(rows(1, 4).map((r) => Math.max(...r.first_s))),
    batch: middle(rows(4, 4).map((r) => Math.max(...r.first_s))),
  };
});
const total = span(batches.map((b) => b.total), 1);

export const lesson: Lesson = {
  id: "running", chapter: "internals", title: "Inference and the KV cache", line: "What a model computes and stores while it answers", minutes: 29, question: "running",
  see: "Why an answer starts late and then grows fast, what fills the memory, and what happens with many users.",
  builds: "A calculator in Python for the tokens that a model reads again, and for the chats that fit into memory.",
  steps: [
    {
      id: "wait", kind: "show", title: "A slow start, then fast",
      keep: "Prefill reads the whole prompt and gives the first token. Decode then gives one token for each run.",
      beats: [
        { say: `Two requests go to the same model, on the same computer.\nIn our test, one answer started after ${short.start.toFixed(2)} seconds, and the other after ${long.start.toFixed(1)} seconds.`, pic: `Two time lines under each other. The first token comes at ${short.start.toFixed(2)} s on one, and at ${long.start.toFixed(1)} s on the other.`, panel: scene("runningWait", 0) },
        { say: `After the start, both wrote fast: a new token about every ${short.each.toFixed(0)} milliseconds in one, and every ${long.each.toFixed(0)} in the other.\nSo why is the start so different?`, pic: "After the first token, small marks follow each other closely on both lines, one mark for each token.", panel: scene("runningWait", 1) },
        { say: `Look at what went in. The first prompt has ${count(short.tokens)} tokens.\nThe second has ${count(long.tokens)}, with many help pages in it.`, pic: `Next to each line, its prompt: ${count(short.tokens)} tokens, and ${count(long.tokens)} tokens with help pages.`, panel: scene("runningWait", 2) },
        { say: "An answer comes from runs of the model. A run sends tokens through all its layers, and ends with a next token.\nUsing a trained model like this is called [[inference]].", pic: "Tokens go into a stack of layers, and one next token comes out. The stack and the arrow are named “a run”.", panel: scene("runningWait", 3) },
        { say: "The prompt goes first, many tokens at the same time, and at its end comes the first token of the answer.\nThis part is called [[prefill]].", pic: "All tokens of the prompt go into the layers side by side, and the first answer token comes out. A label says “Prefill”.", panel: scene("runningWait", 4) },
        { say: "Then the model runs once for each further token. Each run waits for the one before, because it needs that token.\nThis part is called [[decode]].", pic: "After the prefill, single runs follow in a row, each one with one new token. A label says “Decode”.", panel: scene("runningWait", 5) },
        { say: "The wait until the first token appears is the [[ttft|time to first token]], or TTFT.\nA longer prompt means more prefill, so a longer TTFT.", pic: "On both time lines, the stretch before the first token is marked “TTFT”. The long prompt has the long stretch.", panel: scene("runningWait", 6) },
        { say: "TTFT can hold more than prefill: a wait in a queue, or loading the model.\nA model that thinks first also writes tokens that you don’t see.", pic: "Before the prefill stand two more blocks, “queue” and “load”. After it come hidden thinking tokens, then the first visible one.", panel: scene("runningWait", 7) },
      ],
    },
    {
      id: "wait-ask", kind: "choice",
      ask: "App A sends a manual of 4,000 tokens and asks one short question. App B sends one line and asks for a story of 4,000 tokens. Which one shows its first token later?",
      options: ["App A, as its manual goes through prefill first", "App B, as a long story takes much more work", "Both at the same time, as each handles 4,000 tokens"], ok: 0,
      miss: { 1: "The story takes long to finish, but it is written in decode, after the first token.", 2: "Tokens that go in and tokens that come out take different time. The first token waits only for the prompt." },
      hint: "Which of the two has much to do before the first token?",
      then: ["Prefill reads the whole prompt before the first token. App B reads one line, so its story starts early."],
    },
    {
      id: "cache", kind: "show", title: "Keep what was computed",
      keep: "The KV cache keeps the results of earlier tokens, so each decode run sends only the newest token through.",
      beats: [
        { say: "After “Your lamp will” comes “be”. The simplest way is to send the whole longer text through all layers again.\nThat gives the right answer.", pic: "The text grows by one token at a time. Each time, all of it goes into the layers.", panel: scene("runningCache", 0) },
        { say: `But count the work. Say the prompt has ${count(PROMPT)} tokens and the answer ${ANSWER}.\nThe first run reads ${count(PROMPT)} tokens, the second ${count(PROMPT + 1)}, and the last one ${count(withCache)}.`, pic: `A row of runs, each one a little longer than the one before: ${count(PROMPT)}, ${count(PROMPT + 1)}, up to ${count(withCache)} tokens.`, panel: scene("runningCache", 1) },
        { say: `Together, that is ${count(without)} tokens through the layers.\nAlmost all of them went through before. Must they go through again?`, pic: `The total of all runs, ${count(without)}. The tokens that went through before are pale.`, panel: scene("runningCache", 2) },
        { say: "Take one token in the middle. It looks only back, at the tokens before it.\nNew tokens after it don’t change what it saw, so its results stay the same.", pic: "One token in the text with arrows back to the earlier tokens. A new token at the end changes none of them.", panel: scene("runningCache", 3) },
        { say: "So the program keeps the results that later tokens need. This store is the [[kv-cache|KV cache]].\nKV stands for key and value, two lists of numbers for each token.", pic: "Beside the layers, a store with the name “KV cache”, which holds two lists for each earlier token.", panel: scene("runningCache", 4) },
        { say: `Now each decode run sends only the newest token through, and takes the rest from the cache.\nThe count is ${count(PROMPT)} + ${ANSWER - 1} = ${count(withCache)}, as the last token is never read.`, pic: `One run of ${count(PROMPT)} tokens, then ${ANSWER - 1} runs of 1 token. The total is ${count(withCache)}.`, panel: scene("runningCache", 5) },
        { say: "The answer is the same. In our test, both ways gave exactly the same tokens.\nThe program only skips work that it did before.", pic: "Two answers under each other, without and with the cache. Their tokens are equal.", panel: scene("runningCache", 6) },
        { say: `The work fell ${Math.round(without / withCache)} times, but the time only ${span(speedUp)} times.\nA run with one token is not so cheap, because it too reads all parameters from memory.`, pic: `Two pairs of bars. Tokens through the layers: ${count(without)} and ${count(withCache)}. The time without and with the cache differs far less.`, panel: scene("runningCache", 7) },
      ],
    },
    {
      id: "cache-ask", kind: "choice",
      ask: "A prompt has 2,000 tokens, and the model has written 50 tokens so far. How many tokens go through the layers for the next one?",
      options: ["1 with a KV cache, and 2,050 without", "50 with a KV cache, and 2,050 without", "1 with a KV cache, and 51 without"], ok: 0,
      miss: { 1: "49 of the 50 written tokens went through in earlier runs. Their keys and values are in the cache.", 2: "Without a cache, the prompt goes through again too, not only what the model wrote." },
      hint: "Which tokens has no run read yet?",
      then: ["With the cache, only the newest token is read. Without it, the 2,000 of the prompt and all 50 go through again."],
    },
    {
      id: "order", kind: "show", title: "The same prompt, once more",
      keep: "A program can keep the KV cache after an answer, and use it for the next request.",
      beats: [
        { say: `A KV cache can stay after an answer, for the next request.\nOur test prompt has the time, an instruction, many help pages and a question: ${count(fresh.tokens)} tokens.`, pic: "The whole prompt: a first line with “Time: 10:41” and a ticket number, the instruction of the support assistant, the help pages, and the question, which ends with “The time is 10:41.”", panel: scene("runningOrder", 0) },
        { say: `The first request took ${fresh.start.toFixed(1)} seconds to start. We sent exactly the same prompt again.\nNow the model read only ${same.read} token, and started after ${same.start.toFixed(2)} seconds.`, pic: `The prompt again, all of it marked as kept, except the last token. Start: ${fresh.start.toFixed(1)} s the first time, ${same.start.toFixed(2)} s the second time.`, panel: scene("runningOrder", 1) },
        { say: `That ${same.read} token is the last one: the next token comes out of its run.\nThen we changed the time in the question only, from 10:41 to 10:42.`, pic: "The last token is marked as read again. Then the time at the end of the prompt changes to 10:42.", panel: scene("runningOrder", 2) },
        { say: `Now the model read only ${atEnd.read} tokens.\nThe answer started after ${atEnd.start.toFixed(2)} seconds.`, pic: `The start of the prompt is marked as kept, and the last ${atEnd.read} tokens as read. Start: ${atEnd.start.toFixed(2)} s.`, panel: scene("runningOrder", 3) },
      ],
    },
    {
      id: "order-guess", kind: "choice", guess: true,
      ask: `At 10:42, the time in the first line changes too. How many of the ${count(atStart.tokens)} tokens must the model read again?`,
      options: ["About 30, those near the two changes", "About 2,000, half of them", `About ${count(Math.round(atStart.read / 10) * 10)}, nearly all of them`], ok: 2, miss: {},
      hint: "Each token looked back at the tokens before it.",
      then: [`It read ${count(atStart.read)} tokens, and started after ${atStart.start.toFixed(1)} seconds, not ${atEnd.start.toFixed(2)}.`],
    },
    {
      id: "reuse", kind: "show", title: "Only an unchanged start counts",
      keep: "Only the unchanged start of a prompt can be used again, so put fixed text first and changing text last.",
      beats: [
        { say: "Why so many? Each token after the first line had looked back at the old time.\nSo with a new time, each of them gets another key and value.", pic: "Arrows go back from many later tokens to the time in the first line. The time changes, and all of them are marked.", panel: scene("runningReuse", 0) },
        { say: `At the end, little came after the change: the new time, and some marks of the chat template.\nThose were the ${atEnd.read} tokens.`, pic: `The end of the prompt: the changed time and the marks after it, together ${atEnd.read} tokens.`, panel: scene("runningReuse", 1) },
        { say: `Only the unchanged start can be used again: here, the ${atStart.kept} tokens before the time.\nOne changed minute cost almost a whole new prefill.`, pic: `A thin kept part of ${atStart.kept} tokens at the start, and ${count(atStart.read)} tokens that are read again.`, panel: scene("runningReuse", 2) },
        { say: "So put the fixed text first, and the text that changes last.\nHere, the time leaves the first line and stands only in the question.", pic: "The first line with the time moves down to the question. Above it, the instruction and the pages stay fixed.", panel: scene("runningReuse", 3) },
        { say: "[[prompt-caching|Prompt caching]] rests on this too. A provider reuses only a start that is exactly the same.\nIt does so only above a minimum length.", pic: "Two requests to a provider. The same start of both is marked “reused”, up to the first difference.", panel: scene("runningReuse", 4) },
      ],
    },
    {
      id: "reuse-ask", kind: "choice",
      ask: "Your code puts three help pages into each prompt, the best match first. Two customers get the same three pages, in another order. What can be reused for the second one?",
      options: ["Only the text before the first page that differs", "All three pages, as the same text is in both prompts", "Nothing, not even the instructions before the pages"], ok: 0,
      miss: { 1: "A page that stands at another place has other tokens before it, so its keys and values are not the same.", 2: "What stands before the first difference did not change, so it can still be used." },
      hint: "Read both prompts from the start. Where do they differ first?",
      then: ["Reuse stops at the first difference. A fixed order of pages keeps more of the start the same."],
    },
    {
      id: "whole", kind: "show", title: "One question, from start to end", wide: true,
      keep: "Prefill reads what is not in the cache, decode writes, and the cache grows with each token.",
      beats: [
        { say: "A customer asks how long a refund takes.\nYour app writes the prompt, with the fixed text first and the question at the end.", pic: "The box “Prompt” is marked: instructions and pages first, the question last.", pipe: stop("prompt"), panel: { p: "stop", lines: ["Instructions and help pages", "“How long does a refund take?”"] } },
        { say: "The program that runs the model looks for a start that it has in its KV cache.\nPrefill reads only the rest.", pic: "The box “Model” is marked. The start of the prompt comes from the cache, and prefill reads the rest.", pipe: stop("model"), panel: { p: "stop", title: "Model", lines: ["Start: already in the KV cache", "The rest: prefill"] } },
        { say: "Then decode writes one token after another.\nEach new token adds its key and value to the cache, so it grows.", pic: "The box “Model” is marked. Tokens come out one by one, and the cache gets longer.", pipe: stop("model"), panel: { p: "stop", title: "Model", lines: ["Decode: one token for each run", "The KV cache grows"] } },
        { say: "The customer waits for the first token, and then the answer grows.", pic: "The box “Answer” is marked, with the start of an answer.", pipe: stop("answer"), panel: { p: "stop", lines: ["First token after the TTFT", "Then token after token"] } },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know why an answer starts late, what prefill and decode do, and what a KV cache saves.\nNext, you calculate the memory that it takes, and see what many users change." },
    {
      id: "kept", kind: "show", title: "A key and a value for each token",
      keep: "The cache holds a key and a value for each token, in each layer, for each key-value head.",
      beats: [
        { say: "Without a cache, the same work is done again and again.\nWhat must be kept? That depends on what a new token takes from the older ones.", pic: "A new token and a row of older tokens, with a question mark between them.", panel: scene("runningKept", 0) },
        { say: "In each layer, a token looks back at the tokens before it, and takes more from some than from others.\nThis is attention.", pic: "Arrows from a new token back to earlier ones, some thick and some thin.", panel: scene("runningKept", 1) },
        { say: "To choose, the new token makes a query, a list of numbers for what it looks for.\nEach earlier token has made a key, a list for what it can be found by.", pic: "The new token holds a list named “query”. Each earlier token holds a list named “key”.", panel: scene("runningKept", 2) },
        { say: "Each earlier token also has a value, a list with what it hands on.\nThe better its key matches the query, the more of its value the new token takes.", pic: "Each earlier token gets a third list, “value”. The token with the best match gives the most of its value.", panel: scene("runningKept", 3) },
        { say: "An old token’s query did its job when the token was new.\nIts key and value are needed by every later token, so the cache keeps these two.", pic: "The queries of the old tokens are greyed out. Their keys and values go into the KV cache.", panel: scene("runningKept", 4) },
        { say: "A layer does this several times side by side, with other numbers each time. Each of these is a head.\nSo there are keys and values for each token, layer and head.", pic: "One layer with several heads next to each other, each with its own keys and values.", panel: scene("runningKept", 5) },
        { say: "Many models save memory here: several heads share one key and one value. This is [[gqa|grouped-query attention]].\nSo for memory, count the key-value heads, and not all heads.", pic: `${small.heads} heads with their queries, and only ${small.kv_heads} keys and ${small.kv_heads} values, each shared by two.`, panel: scene("runningKept", 6) },
        { say: "Tools such as Ollama and llama.cpp run a model on your machine and keep this cache.\nvLLM does it on a server with many users.", pic: "Three tools: Ollama and llama.cpp next to one machine, vLLM next to a server with many users.", panel: scene("runningKept", 7) },
      ],
    },
    {
      id: "bytes", kind: "show", title: "The size of the cache, by hand",
      keep: "KV cache bytes = 2 × layers × key-value heads × numbers in a key × bytes for a number × tokens.",
      beats: [
        { say: `Take the small model of our tests: ${small.layers} layers, with ${small.kv_heads} key-value heads in each.\nOne key is ${small.head_size} numbers of ${BYTES} bytes, so ${oneKey} bytes.`, pic: `One key as a row of ${small.head_size} numbers, ${oneKey} bytes. Next to it: ${small.layers} layers, ${small.kv_heads} key-value heads.`, panel: scene("runningBytes", 0) },
        { say: `A key and a value are ${2 * oneKey} bytes.\n${small.kv_heads} key-value heads make ${count(oneLayer)} bytes in one layer.`, pic: `A key and a value side by side, ${2 * oneKey} bytes. Then ${small.kv_heads} such pairs, ${count(oneLayer)} bytes.`, panel: scene("runningBytes", 1) },
        { say: `${small.layers} layers make ${count(oneToken)} bytes.\nThat is the KV cache of one token.`, pic: `${small.layers} layers under each other, each with ${count(oneLayer)} bytes. Together: ${count(oneToken)} bytes.`, panel: scene("runningBytes", 2) },
        { say: `A chat of ${count(CHAT)} tokens needs ${count(CHAT)} times that, about ${gb(oneChat)} GB.\nA GB is a billion bytes.`, pic: `${count(CHAT)} tokens, each with ${count(oneToken)} bytes. Together: ${gb(oneChat)} GB.`, panel: scene("runningBytes", 3) },
        { say: "As one formula: 2 × layers × key-value heads × numbers in a key × bytes for a number × tokens.", pic: `The formula, with its numbers under it: 2 × ${small.layers} × ${small.kv_heads} × ${small.head_size} × ${BYTES} × ${count(CHAT)}.`, panel: scene("runningBytes", 4) },
        { say: `For ${count(log.cells)} tokens, llama.cpp reports ${log.mib.toFixed(0)} MiB for this model. A MiB is 1,048,576 bytes.\nThe formula gives the same, to the byte.`, pic: `A line of the program: “KV buffer size = ${log.mib.toFixed(2)} MiB”. Under it: ${count(log.cells)} × ${count(oneToken)} bytes.`, panel: scene("runningBytes", 5) },
      ],
    },
    {
      id: "bytes-ask", kind: "number",
      teach: [`Another model, ${larger.name}, has ${larger.layers} layers and ${larger.kv_heads} key-value heads. A key has ${larger.head_size} numbers of ${BYTES} bytes.`],
      ask: "How many bytes of KV cache does one token need?",
      value: largerToken, tolerance: 0, unit: "bytes",
      hint: "Start with one key. Then a key and a value, then the heads, then the layers.",
      then: [`2 × ${larger.layers} × ${larger.kv_heads} × ${larger.head_size} × ${BYTES} = ${count(largerToken)} bytes. A chat of ${count(CHAT)} tokens then needs ${gb(largerToken * CHAT)} GB.`],
    },
    {
      id: "fit", kind: "show", title: "How many chats fit",
      keep: "Memory holds the parameters once, and a KV cache for each chat that runs.",
      beats: [
        { say: `The cache is not alone: the parameters fill memory too, once for all chats.\nWith ${BYTES} bytes each, the ${(small.parameters / 1e9).toFixed(0)} billion parameters of this model take ${gb(parameters)} GB.`, pic: `A bar of memory with one block, “parameters”, ${gb(parameters)} GB.`, panel: scene("runningFit", 0) },
        { say: `Say your computer has ${RAM / 1e9} GB, and you keep ${SPARE / 1e9} GB free for other programs.\n${RAM / 1e9} − ${gb(parameters)} − ${SPARE / 1e9} leaves ${gb(room)} GB for KV caches.`, pic: `The bar of ${RAM / 1e9} GB: parameters ${gb(parameters)} GB, free ${SPARE / 1e9} GB, and ${gb(room)} GB left.`, panel: scene("runningFit", 1) },
        { say: `${gb(room)} ÷ ${gb(oneChat)} gives ${Math.floor(room / oneChat)} whole chats of ${count(CHAT)} tokens, each with its own text.\nChats that start with the same text can share that part.`, pic: `The rest of the bar is cut into ${Math.floor(room / oneChat)} blocks, one for each chat.`, panel: scene("runningFit", 2) },
        { say: "Models run fastest on a [[gpu|GPU]], which often has its own memory.\nThen the parameters and the caches must fit there, and some machines give it less than all.", pic: "The bar gets the name “memory of the GPU”, and a part at its end that the GPU cannot use.", panel: scene("runningFit", 3) },
        { say: "Some large models are a [[mixture-of-experts|mixture of experts]]: each token uses only a few parts of their parameters.\nAll parts still fill the memory.", pic: "A block of parameters in several parts. All are in memory, and only two are used for one token.", panel: scene("runningFit", 4) },
      ],
    },
    {
      id: "fit-ask", kind: "number",
      teach: [`A GPU has ${CARD / 1e9} GB. ${larger.name} has ${(larger.parameters / 1e9).toFixed(2)} billion parameters of ${BYTES} bytes. Keep ${SPARE / 1e9} GB free. One chat needs ${gb(largerToken * CHAT)} GB of KV cache.`],
      ask: "How many whole chats fit?",
      value: Math.floor(largerRoom / (largerToken * CHAT)), tolerance: 0, unit: "chats",
      hint: "Take the parameters and the free part away from all the memory first.",
      then: [`The parameters take ${gb(larger.parameters * BYTES)} GB, so ${gb(largerRoom)} GB is left. ${gb(largerRoom)} ÷ ${gb(largerToken * CHAT)} = ${(largerRoom / (largerToken * CHAT)).toFixed(1)}, and only whole chats count.`],
    },
    {
      id: "limit", kind: "show", title: "Why decode can’t just go faster",
      keep: "Decode reads all parameters for each token, so the memory bandwidth sets its ceiling.",
      beats: [
        { say: "For each token, decode reads the parameters from memory.\nWith one token, there is little to calculate with each of them.", pic: "All parameters travel from the memory to the processor, for one token.", panel: scene("runningLimit", 0) },
        { say: "So what counts is how many bytes the machine can read from its memory each second.\nThis is the [[memory-bandwidth|memory bandwidth]].", pic: "A pipe between memory and processor, with the name “memory bandwidth” in bytes a second.", panel: scene("runningLimit", 1) },
        { say: `Our test computer reads at most ${data.bandwidth / 1e9} GB a second. Say a model has 7 billion parameters of ${BYTES} bytes, so 14 GB.\n${data.bandwidth / 1e9} ÷ 14 gives at most about ${ceiling(14e9)} tokens a second.`, pic: `${data.bandwidth / 1e9} GB each second ÷ 14 GB for each token = about ${ceiling(14e9)} tokens a second.`, panel: scene("runningLimit", 2) },
        { say: `It is a ceiling, and the real speed stays below it.\nFor the 16-bit file of our small model, it was ${ceiling(data.files.fp16.file_bytes)} tokens a second, and we measured ${speed("s2", "fp16").toFixed(0)}.`, pic: `Two bars for the file of ${gb(data.files.fp16.file_bytes)} GB: the ceiling ${ceiling(data.files.fp16.file_bytes)}, and the measured ${speed("s2", "fp16").toFixed(0)} tokens a second.`, panel: scene("runningLimit", 3) },
        { say: "Prefill is different: many tokens use the same parameters after one read.\nSo there, the calculation is usually the limit, and not the memory.", pic: "One read of the parameters serves many tokens of the prompt at once.", panel: scene("runningLimit", 4) },
        { say: "Decode also reads the KV cache, because each new token compares with all kept keys.\nSo a very long chat can write more slowly.", pic: "Beside the parameters, the KV cache travels to the processor too, and it is longer for a long chat.", panel: scene("runningLimit", 5) },
        { say: "Some programs let a small model guess a few tokens, and the large model checks them in one run.\nThis is [[speculative-decoding|speculative decoding]].", pic: "A small model writes three guesses. The large model checks all three in one run.", panel: scene("runningLimit", 6) },
      ],
    },
    {
      id: "limit-ask", kind: "choice",
      ask: "One user’s long answers are written too slowly. Which change raises the ceiling of decode?",
      options: ["Store each parameter in fewer bytes", "Move to a processor with more cores", "Shorten the long system prompt"], ok: 0,
      miss: { 1: "More cores calculate faster, but decode mostly waits for the parameters to arrive from memory.", 2: "A shorter prompt helps prefill. Each decode run still reads all the parameters." },
      hint: "What does decode wait for?",
      then: ["With fewer bytes for each token, the same bandwidth gives more tokens a second."],
    },
    {
      id: "small", kind: "show", title: "Fewer bits for each parameter",
      keep: "Quantization makes a model smaller and faster to write. It can make answers worse, so test with many questions.",
      beats: [
        { say: "So can each parameter take less room? Storing numbers with fewer bits is [[quantization]], which vector indexes use too.\n16 bits are 2 bytes, and 4 bits are half a byte.", pic: "One number in 16, 8 and 4 bits, as blocks that get shorter.", panel: scene("runningSmall", 0) },
        { say: `We took one small model in three files, with 16, 8 and 4 bits: ${and(formats.map((f) => gb(data.files[f].file_bytes)))} GB.\nThe 4-bit file keeps some parts in more bits, ${(data.files.q4_K_M.file_bytes * 8 / data.files.q4_K_M.parameters).toFixed(2)} on average.`, pic: `Three files as bars: ${formats.map((f) => gb(data.files[f].file_bytes)).join(", ")} GB.`, panel: scene("runningSmall", 1) },
        { say: `Smaller files wrote faster: about ${and(formats.map((f) => speed("s2", f).toFixed(0)))} tokens a second.\nThis laptop’s speed moves from one series to the next, so compare within one: 4 bits was ${span(faster, 1)} times as fast as 16.`, pic: `The three files with their tokens a second: ${formats.map((f) => speed("s2", f).toFixed(0)).join(", ")}.`, panel: scene("runningSmall", 2) },
        { say: `And the answers? We asked ${asked} questions with a known answer. The three files got ${and(right.map(String))} right.\nThese questions do not show a difference.`, pic: `Under each file, its right answers: ${right.map((r) => `${r} of ${asked}`).join(", ")}.`, panel: scene("runningSmall", 3) },
        { say: `So we tried a finer test: at ${count(data.next.fp16.places)} places in our help pages, which token does each file find most likely?\nWe compared with the 16-bit file.`, pic: "A line of text with one place marked. Each file names its most likely next token there.", panel: scene("runningSmall", 4) },
        { say: `The 8-bit file named another token at ${changed("q8_0")} places, and the 4-bit file at ${changed("q4_K_M")}.\nThe 4-bit file also gave the real next token a lower probability on average.`, pic: `Two counts of places with another top token: ${changed("q8_0")} for 8 bits and ${changed("q4_K_M")} for 4 bits.`, panel: scene("runningSmall", 5) },
        { say: "So 4 bits can make a model worse, in ways that a few questions miss.\nTest with your own questions, and with many of them.", pic: "Many of your own questions go to the 4-bit file, and each answer is marked right or wrong.", panel: scene("runningSmall", 6) },
      ],
    },
    {
      id: "small-ask", kind: "choice",
      ask: "A model has 70 billion parameters. Your GPU has 64 GB. Which file can you try on it?",
      options: ["The 4-bit file, which is 35 GB or somewhat more", "The 8-bit file, which is 70 GB or somewhat more", "The 16-bit file, as the GPU reads it in parts"], ok: 0,
      miss: { 1: "70 billion bytes are already more than 64 GB, before any KV cache.", 2: "At 2 bytes each, the parameters need 140 GB. All of them must be in the memory of the GPU to run at full speed." },
      hint: "Multiply the parameters by the bytes of each one.",
      then: ["70 billion × half a byte = 35 GB. A real file is larger, and the KV caches need room too. Then test its answers."],
    },
    {
      id: "queue", kind: "show", title: "Many users at once",
      keep: "Continuous batching runs several chats together, and lets a waiting one in as soon as another ends.",
      beats: [
        { say: "Four customers ask at the same moment. The obvious way is to answer them one after the other.\nThen the fourth waits for three whole answers.", pic: "Four answers in a queue, one after the other. The fourth one has a long wait before it.", panel: scene("runningQueue", 0) },
        { say: `In our test, with such a queue, the fourth chat waited ${span(batches.map((b) => b.queue))} seconds for its first token.`, pic: `The wait of the fourth chat: ${span(batches.map((b) => b.queue))} s.`, panel: scene("runningQueue", 1) },
        { say: "But decode spends much of its time reading the parameters. One read can serve the newest token of several chats.\nRunning chats together like this is [[batching]].", pic: "One read of the parameters gives a next token to four chats at once.", panel: scene("runningQueue", 2) },
        { say: "The simple form takes a group of chats and waits until all of them are done. This is static batching.\nA short answer then leaves its place empty.", pic: "Four chats start together. The short ones end early, and their places stay empty until the longest ends.", panel: scene("runningQueue", 3) },
        { say: "Better: after each run, a finished chat leaves and a waiting one takes its place.\nThis is [[continuous-batching|continuous batching]].", pic: "The same four places. When one chat ends, the next chat moves in at once.", panel: scene("runningQueue", 4) },
      ],
    },
    {
      id: "queue-guess", kind: "choice", guess: true,
      ask: "Four chats now run in one batch. How fast does each one write, compared with a chat that runs alone?",
      options: ["About as fast", "About half as fast", "About a quarter as fast"], ok: 1, miss: {},
      hint: "One read of the parameters serves all four, but each chat still has its own calculation.",
      then: ["In our test, each chat wrote at about half the speed that it had alone."],
    },
    {
      id: "shared", kind: "show", title: "What sharing costs",
      keep: "Batching raises the total speed and slows each chat, and memory sets how many chats can run.",
      beats: [
        { say: `Each chat got slower, but the four together got ${total} times as many tokens a second as one alone.\nThis total is the [[throughput]].`, pic: `Two bars: the tokens a second of one chat alone, and of four chats together, ${total} times as high.`, panel: scene("runningShared", 0) },
        { say: `And they waited less. The last of the four got its first token after ${span(batches.map((b) => b.batch), 1)} seconds, and not after ${span(batches.map((b) => b.queue))}.`, pic: `The wait of the fourth chat, in the queue and in the batch: ${span(batches.map((b) => b.queue))} s against ${span(batches.map((b) => b.batch), 1)} s.`, panel: scene("runningShared", 1) },
        { say: "But each chat keeps its own KV cache, so memory sets how many can run.\nWhen the memory for caches is full, new chats wait.", pic: "The memory bar is full of caches. A new chat waits outside.", panel: scene("runningShared", 2) },
        { say: "A server can also pause a chat that runs, to free its cache.\nLater, it computes that cache again, or moves it back from other memory.", pic: "One cache leaves the memory of the GPU, and later comes back.", panel: scene("runningShared", 3) },
      ],
    },
    {
      id: "shared-ask", kind: "choice",
      ask: "Your server has room for the KV caches of 20 chats of 4,000 tokens. Chats now average 8,000 tokens. What happens at a busy hour?",
      options: ["Still 20 run at once, as the model did not change", "About 10 run at once, so more chats wait or pause", "All 20 run, and each answer gets less accurate"], ok: 1,
      miss: { 0: "The cache grows with each token, so a chat of twice the length takes twice the room.", 2: "A full memory makes chats wait or pause. It does not change what the model computes." },
      hint: "How much room does one chat of 8,000 tokens need, compared with before?",
      then: ["Each cache is twice as large, so half as many fit. Users see longer waits, not other answers."],
    },
    {
      id: "build", kind: "build", title: "Build a memory calculator",
      keep: "You wrote the shared start of two prompts, the size of the KV cache and of the parameters, and how many chats fit.",
      task: [
        "`shared_start(old, new)` counts the tokens at the start of `new` that are the same as in `old`.",
        "`cache_bytes` gives the bytes of a KV cache, and `parameter_bytes` the bytes of the parameters.",
        "`chats_that_fit(memory, parameters_memory, chat, spare)` gives how many whole chats fit.",
      ],
      given: `def to_read(old, new):
    # the model always reads at least the last token, because the next one comes out of its run
    again = len(new) - shared_start(old, new)
    return max(again, 1)`,
      parts: [
        {
          title: "The unchanged start",
          say: "`old` is the prompt of the last request, and `new` is the prompt of this one, as lists of tokens. A token can be used again only when it and all tokens before it are the same. `still_same` says whether that is true so far. When is it still true after the tokens `a` and `b`?",
          code: `def shared_start(old, new):
    count = 0
    still_same = True
    for a, b in zip(old, new):
        still_same = ___
        if still_same:
            count = count + 1
    return count
`,
          fill: ["still_same and a == b"],
          python: [
            { code: "for a, b in zip(old, new):", means: "This goes through both lists at the same time: `a` from `old` and `b` from `new`. It stops at the end of the shorter list." },
            { code: "still_same = …", means: "`still_same` is `True` or `False`. `==` asks whether two things are the same." },
          ],
          tests: [
            { call: "shared_start(['10:41', 'You', 'help', 'customers', '.'], ['10:42', 'You', 'help', 'customers', '.'])", want: "0", why: "The time stands first and changed: no token can be used again" },
            { call: "shared_start(['You', 'help', 'customers', '.', '10:41'], ['You', 'help', 'customers', '.', '10:42'])", want: "4", why: "The time stands last and changed: four tokens are the same" },
            { call: "shared_start(['Where', 'is', 'my', 'lamp'], ['Where', 'is', 'my', 'lamp', '?'])", want: "4", why: "The new prompt has more tokens at its end" },
          ],
          hint: "Two things must be true: all earlier pairs were the same, and this pair is the same too. In Python, `and` joins two things that must both be true.",
        },
        {
          title: "The KV cache",
          say: "`vector` is the bytes of one key, or of one value, of one head. The KV cache keeps a key and a value for each token, in each layer, for each key-value head. How many bytes does one token need?",
          code: `def cache_bytes(tokens, layers, kv_heads, head_size, number_bytes):
    vector = head_size * number_bytes
    one_token = ___
    return tokens * one_token
`,
          fill: ["2 * layers * kv_heads * vector"],
          tests: [
            { call: `cache_bytes(1, ${small.layers}, ${small.kv_heads}, ${small.head_size}, ${BYTES})`, want: `${oneToken}`, why: "One token of the small model, as you calculated it by hand" },
            { call: `cache_bytes(${CHAT}, ${small.layers}, ${small.kv_heads}, ${small.head_size}, ${BYTES})`, want: `${oneChat}`, why: `A chat of ${count(CHAT)} tokens` },
            { call: `cache_bytes(1, ${larger.layers}, ${larger.kv_heads}, ${larger.head_size}, ${BYTES})`, want: `${largerToken}`, why: `A model with ${larger.layers} layers` },
          ],
          hint: `By hand: 2 (a key and a value) × ${small.layers} layers × ${small.kv_heads} heads × ${oneKey} bytes.`,
        },
        {
          title: "The parameters",
          say: "`bits` is how many bits store one parameter: 16, 8 or 4. A byte is 8 bits. How many bytes does one parameter need?",
          code: `def parameter_bytes(parameters, bits):
    each = ___
    return parameters * each
`,
          fill: ["bits / 8"],
          tests: [
            { call: "parameter_bytes(7000000000, 16)", want: "14000000000", why: "7 billion parameters with 16 bits: 14 GB, as you calculated" },
            { call: "parameter_bytes(7000000000, 4)", want: "3500000000", why: "The same with 4 bits: 3.5 GB" },
          ],
          hint: "16 bits are 2 bytes, and 4 bits are half a byte.",
        },
        {
          title: "How many chats fit",
          say: "`memory` is all the memory, `parameters_memory` is what the parameters need, `chat` is the KV cache of one long chat, and `spare` stays free. `room` is what is left for KV caches. How large is it?",
          code: `def chats_that_fit(memory, parameters_memory, chat, spare):
    room = ___
    if room < 0:
        return 0
    return int(room // chat)
`,
          fill: ["memory - parameters_memory - spare"],
          python: [{ code: "int(room // chat)", means: "`//` divides and drops the part after the point, so only whole chats count." }],
          tests: [
            { call: `chats_that_fit(${RAM}, ${parameters}, ${oneChat}, ${SPARE})`, want: `${Math.floor(room / oneChat)}`, why: `The ${RAM / 1e9} GB computer that you calculated by hand` },
            { call: "chats_that_fit(10000000000, 4000000000, 2000000000, 1000000000)", want: "2", why: "Half a chat does not count" },
            { call: "chats_that_fit(8000000000, 14000000000, 500000000, 1000000000)", want: "0", why: "The parameters alone are too large" },
          ],
          hint: "Take away from all the memory what is already taken: the parameters, and the part that stays free.",
        },
      ],
      play: `old = "10:41 You are the support assistant of Deskly . Answer from the page .".split()
new = "10:42 You are the support assistant of Deskly . Answer from the page .".split()
print(to_read(old, new), "of", len(new), "tokens, with the time first")

old = "You are the support assistant of Deskly . Answer from the page . 10:41".split()
new = "You are the support assistant of Deskly . Answer from the page . 10:42".split()
print(to_read(old, new), "of", len(new), "tokens, with the time last")

parameters = parameter_bytes(${small.parameters}, 16)
chat = cache_bytes(${CHAT}, ${small.layers}, ${small.kv_heads}, ${small.head_size}, 2)
print(chats_that_fit(${RAM}, parameters, chat, ${SPARE}), "long chats fit in ${RAM / 1e9} GB")`,
      tries: {
        say: "Your functions work with any numbers. Try another case.",
        lines: [
          { name: "The same model with 4 bits", code: `parameters = parameter_bytes(${small.parameters}, 4)\nprint(chats_that_fit(${RAM}, parameters, cache_bytes(${CHAT}, ${small.layers}, ${small.kv_heads}, ${small.head_size}, 2), ${SPARE}))` },
          { name: `A key-value head for each head (${small.heads}, not ${small.kv_heads})`, code: `parameters = parameter_bytes(${small.parameters}, 16)\nprint(chats_that_fit(${RAM}, parameters, cache_bytes(${CHAT}, ${small.layers}, ${small.heads}, ${small.head_size}, 2), ${SPARE}))` },
          { name: "Chats of 32,000 tokens", code: `parameters = parameter_bytes(${small.parameters}, 16)\nprint(chats_that_fit(${RAM}, parameters, cache_bytes(32000, ${small.layers}, ${small.kv_heads}, ${small.head_size}, 2), ${SPARE}))` },
        ],
      },
      starter: `def shared_start(old, new):
    # how many tokens at the start of new are the same as in old
    return 0

def cache_bytes(tokens, layers, kv_heads, head_size, number_bytes):
    # the bytes of a KV cache: a key and a value for each token, layer and key-value head
    return 0

def parameter_bytes(parameters, bits):
    # the bytes of the parameters, when each one has this many bits
    return 0

def chats_that_fit(memory, parameters_memory, chat, spare):
    # how many whole chats fit beside the parameters, with spare memory left free
    return 0
`,
      tests: [
        { call: "to_read(['10:41', 'You', 'help', 'customers', '.'], ['10:42', 'You', 'help', 'customers', '.'])", want: "5", why: "The time stands first: all 5 tokens again" },
        { call: "to_read(['You', 'help', 'customers', '.', '10:41'], ['You', 'help', 'customers', '.', '10:42'])", want: "1", why: "The time stands last: 1 token" },
        { call: "shared_start(['a', 'b', 'c', 'd'], ['a', 'x', 'c', 'd'])", want: "1", why: "A token that is equal after a change does not count" },
        { call: `cache_bytes(${CHAT}, ${small.layers}, ${small.kv_heads}, ${small.head_size}, ${BYTES})`, want: `${oneChat}`, why: "A key and a value for each token, layer and key-value head" },
        { call: "parameter_bytes(7000000000, 4)", want: "3500000000", why: "4 bits are half a byte" },
        { call: `chats_that_fit(${RAM}, ${parameters}, ${oneChat}, ${SPARE})`, want: `${Math.floor(room / oneChat)}`, why: "Only whole chats, beside the parameters and the free part" },
      ],
      hints: [
        "In `shared_start`, stop counting at the first pair that differs. A later equal pair does not count.",
        "One token needs 2 × layers × key-value heads × head size × bytes. One parameter needs bits ÷ 8 bytes.",
        "The room for caches is the memory minus the parameters minus the spare part. Divide it by one chat with `//`.",
      ],
      solution: `def shared_start(old, new):
    count = 0
    still_same = True
    for a, b in zip(old, new):
        still_same = still_same and a == b
        if still_same:
            count = count + 1
    return count

def cache_bytes(tokens, layers, kv_heads, head_size, number_bytes):
    vector = head_size * number_bytes
    one_token = 2 * layers * kv_heads * vector
    return tokens * one_token

def parameter_bytes(parameters, bits):
    each = bits / 8
    return parameters * each

def chats_that_fit(memory, parameters_memory, chat, spare):
    room = memory - parameters_memory - spare
    if room < 0:
        return 0
    return int(room // chat)
`,
      then: ["The same change costs all the tokens with the time first, and 1 token with the time last. Why?", "Every token after the first change looked back at it, so all of them must be read again."],
    },
  ],
  links: [
    { title: "How caching works", from: "Hugging Face Transformers docs", url: "https://huggingface.co/docs/transformers/cache_explanation", type: "Docs", level: "Medium", length: "5 min", why: "The KV cache step by step, with the attention formula and its masks.", part: "From the top to “Cache storage”", ask: "Why does the model need only the new query?" },
    { title: "Mastering LLM techniques: inference optimization", from: "NVIDIA", url: "https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/", type: "Article", level: "Medium", length: "8 min", why: "Prefill, decode, batching and both parts of the memory.", part: "“Understanding LLM inference”, up to “Scaling up LLMs”", ask: "How large is the KV cache of Llama 2 7B at 4,096 tokens?" },
    { title: "Continuous batching", from: "Anyscale", url: "https://www.anyscale.com/blog/continuous-batching-llm-inference", type: "Article", level: "Medium", length: "7 min", why: "Pictures of static batching next to continuous batching.", part: "“LLM batching explained” and “Continuous batching”", ask: "What happens to a place in the batch when one answer ends early?" },
    { title: "Efficient memory management for large language model serving with PagedAttention", from: "Kwon and others", url: "https://arxiv.org/abs/2309.06180", type: "Paper", level: "Hard", length: "4 pages", why: "Where the memory of the KV cache is wasted, and what a full server does.", part: "Sections 3 and 4.5", ask: "Why can a server compute a paused chat again in one step?" },
  ],
  sources: [
    { title: "Sarathi-Serve", from: "Agrawal and others", url: "https://arxiv.org/abs/2403.02310", year: 2024, backs: "A request has a prefill phase, limited by calculation, and a decode phase, limited by memory." },
    { title: "Caching", from: "Hugging Face Transformers docs", url: "https://huggingface.co/docs/transformers/cache_explanation", year: 2026, backs: "The KV cache keeps the keys and values of earlier tokens, so they are not computed again." },
    { title: "Mastering LLM techniques: inference optimization", from: "NVIDIA", url: "https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/", year: 2023, backs: "The size of the KV cache, and the 14 GB of a model with 7 billion parameters." },
    { title: "PagedAttention", from: "Kwon and others", url: "https://arxiv.org/abs/2309.06180", year: 2023, backs: "A server with full memory pauses chats, and computes or moves their cache back later." },
    { title: "Prompt caching", from: "OpenAI API docs", url: "https://developers.openai.com/api/docs/guides/prompt-caching", year: 2026, backs: "A provider reuses only an exact start of a prompt, above a minimum length." },
    { title: "How continuous batching enables 23x throughput", from: "Anyscale", url: "https://www.anyscale.com/blog/continuous-batching-llm-inference", year: 2023, backs: "Static batching waits for the longest answer, and one read of the parameters serves many chats." },
  ],
};
