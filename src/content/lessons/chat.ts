import written from "../../data/chat-rewrite.json";
import found from "../../data/chat-search.json";
import { data, titleOf, tokens } from "../../lib/search";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const { pairs, topic } = found.groups;
const { P1a, P1b, T01, F01 } = found.examples;
const examples = written.examples;
const { second } = written.sets;
const [earbuds, , short] = P1a.messages as [string, string, string];
const [build] = P1b.messages as [string, string, string];
const nepal = T01.messages[2]!;
const pageOf = (id: string) => data.pages.find((p) => p.id === id)!;
/** The words of the chat that also stand on a page, each counted once, as our keyword search cuts them. */
const shared = (id: string) => {
  const page = new Set(tokens(`${titleOf[id]} ${pageOf(id).body}`));
  return [...new Set(tokens(T01.messages.join(" ")))].filter((w) => page.has(w));
};
const lamp = shared("sku-4417"), countries = shared("countries");
const hot = ["A 0.7 1", "A 0.7 2", "A 0.7 3"] as const;
const range = (set: typeof second) => `${Math.min(...hot.map((r) => set.runs[r].bad))} to ${Math.max(...hot.map((r) => set.runs[r].bad))}`;

const full: NodeId[] = ["question", "rewrite", "pages", "search", "prompt", "model", "answer"];
const ride: NodeId[] = ["question", "rewrite", "search", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: full, focus: at, past: ride.slice(0, ride.indexOf(at)) });

/** Code that runs before the reader's code. */
const GIVEN = String.raw`import re

INSTRUCTIONS = "Rewrite the last message of the customer as one question that can be understood without the chat."

CHAT = ["Customer: Is SKU-4417 in stock?", "Assistant: It is sold out.", "Customer: When is it back?"]

def codes(text):
    """The codes of the shop in a text, such as E-357 or SKU-4471."""
    return re.findall(r"\b(?:E|SKU|RX)-\d+\b", text)

def rewrite_prompt(messages, n):
    """The instructions and the last n messages."""
    chat = "\n".join(recent(messages, n))
    return INSTRUCTIONS + "\n\nChat:\n" + chat + "\n\nQuestion:"
`;
const RECENT = "def recent(messages, n):\n    count = len(messages)\n    start = count - n\n    if start < 0:\n        start = 0\n    return messages[start:]\n";
const LOST = "def lost_codes(message, rewrite):\n    after = codes(rewrite)\n    lost = []\n    for code in codes(message):\n        if code not in after:\n            lost.append(code)\n    return lost\n";
const CHOOSE = "def search_text(message, rewrite):\n    lost = lost_codes(message, rewrite)\n    if lost:\n        return message\n    return rewrite\n";
const call = (key: keyof typeof examples) => `search_text(${JSON.stringify(examples[key].message)}, ${JSON.stringify(examples[key].rewrite)})`;
const LINES = [
  { name: "A swapped code", code: `print(${call("K10 A 0.7 1")})` },
  { name: "A good rewrite", code: `print(${call("K01 A 0 1")})` },
  { name: "That error", code: `print(${call("K08 A 0 1")})` },
  { name: "Two lamps", code: `print(${call("P6a A 0 1")})` },
];
const TESTS = {
  recent: { why: "The last two of three messages", call: "recent(CHAT, 2)", want: "['Assistant: It is sold out.', 'Customer: When is it back?']" },
  short: { why: "A short chat stays whole", call: "recent(CHAT, 10)", want: "['Customer: Is SKU-4417 in stock?', 'Assistant: It is sold out.', 'Customer: When is it back?']" },
  swapped: { why: "The code that the model swapped", call: "lost_codes('What does E-357 mean?', 'What does SKU-4471 mean?')", want: "['E-357']" },
  one: { why: "Only the missing one of two codes", call: "lost_codes('E-209 or E-781?', 'What does E-209 mean?')", want: "['E-781']" },
  bad: { why: "A rewrite that lost a code is not used", call: "search_text('What does E-357 mean?', 'What does SKU-4471 mean?')", want: "'What does E-357 mean?'" },
  good: { why: "A good rewrite is used", call: "search_text('And E-781?', 'What does E-781 mean?')", want: "'What does E-781 mean?'" },
};

export const chat: Lesson = {
  id: "chat", chapter: "search", title: "Query rewriting", line: "Turn a chat message into a full search question", minutes: 18, question: "chat",
  see: "Why a follow-up message can get the wrong page, and how a model turns it into a standalone question.",
  builds: "The code around a rewrite in Python: which messages go in, and when to use the result.",
  steps: [
    {
      id: "alone", kind: "show", title: "The same words, two meanings",
      keep: "A search that gets only the last message can't know what the chat was about.",
      beats: [
        { say: `A customer tells our assistant: “${earbuds}”\nThen they ask: “${short}” This is a [[follow-up|follow-up question]], because it needs the messages before it.`, pic: `A chat with three messages. The last one, “${short}”, is marked.`, panel: scene("twins", 0) },
        { say: `Another customer writes: “${build}” An RX-7 order is one that we build for a business.\nThen they ask the very same words: “${short}”`, pic: "A second chat next to the first one. Its last message is the same.", panel: scene("twins", 1) },
        { say: `The [[query]] is what the search gets. Here it is only the last message, so both searches give the same list.\nBut one needs “${titleOf[P1a.page]}”, and the other “${titleOf[P1b.page]}”. Only one can be at [[rank|rank 1]].`, pic: `Both messages go into the search. One list comes out, and next to it stand the two right pages.`, panel: scene("twins", 2) },
        { say: `To test this case, we made up ${pairs.n / 2} such pairs, so ${pairs.n} chats. We wrote them after a first test, only for this case.\nWith the last message as the query, [[vector|vector search]] put the right page at rank 1 for only ${pairs.meaning.last.first}.`, pic: `${pairs.n} boxes, one for each chat. ${pairs.meaning.last.first} have a tick for rank 1.`, panel: scene("twins", 3) },
        { say: `The model gets the [[top-results|top 3]] [[chunk|chunks]], so we also look at [[recall|recall@3]].\nIt was ${pairs.meaning.last.three} of ${pairs.n} with the last message alone. That is better, but far from all.`, pic: `${pairs.n} boxes. ${pairs.meaning.last.three} have a tick for the top 3.`, panel: scene("twins", 4) },
        { say: `Is the last message always bad? No. “${F01.messages[2]}” after a chat about lamps puts the right page at rank 1.\nOnly one page says “brass”. The trouble starts when the words name no topic.`, pic: `The message “${F01.messages[2]}” and the page “${titleOf[F01.page]}”. The word “brass” is marked in both.`, panel: scene("twins", 5) },
      ],
    },
    {
      id: "alone-ask", kind: "choice",
      ask: "A customer chatted about their gift card. Which next message will the search find hardest?",
      options: ["“Do you ship to Norway?”", "“And when does it end?”", "“Can I pay in instalments?”"], ok: 1,
      miss: { 0: "This message names its topic, so the search does not need the earlier ones.", 2: "“Instalments” says what the message is about, without the chat." },
      hint: "Read each message as if there was no chat before it.",
      then: ["“It” does not say that this is about a gift card. The customer knows, but the search does not."],
    },
    {
      id: "all", kind: "show", title: "Send the whole chat",
      keep: "The whole chat brings the missing words back, and also the words of old topics.",
      beats: [
        { say: `The simple repair is to make the whole chat the query, with “earbuds” or “RX-7” in it.\nThe right page was then at rank 1 in ${pairs.meaning.whole.first} of the ${pairs.n} chats, with no extra call to a model.`, pic: `All messages of a chat go into the search. ${pairs.meaning.whole.first} of ${pairs.n} boxes have a tick.`, panel: scene("history", 0) },
        { say: `But customers change the topic. A chat is about a black desk lamp that is sold out.\nThen the customer asks: “${nepal}” This message needs no help, but the query gets the lamp words too.`, pic: "A chat about a lamp, and then a question about Nepal. All of it goes into the search.", panel: scene("history", 1) },
        { say: `To see what these words do, we count which of them stand on each page, each word once.\nThe page “${titleOf.countries}” shares ${countries.length === 1 ? "one word" : `${countries.length} words`} with the chat: “${countries[0]!.replace(/^./, (c) => c.toUpperCase())}”.`, pic: `The pages “${titleOf.countries}” and “${titleOf["sku-4417"]}”. On the first one, one word is marked. The count for the second one is “?”.`, panel: scene("history", 2) },
      ],
    },
    {
      id: "all-ask", kind: "number", value: lamp.length, tolerance: 1, unit: "words",
      ask: "How many different words of the chat stand on the lamp page? Leave out small words such as “is”, “the” and “for”.",
      hint: "Go through the chat word by word, and look for each one on the page. “Black” counts once.",
      then: [`They are ${lamp.map((w) => `“${w}”`).join(", ")}. So it is ${lamp.length} words for the lamp page against ${countries.length} for the page about countries.`, "Small words can be counted differently, so one more or one less also counts."],
      panel: { p: "table", title: "The chat and the lamp page", head: ["Where", "Text"], rows: [["The chat", T01.messages.map((m) => `“${m}”`).join(" ")], ["The lamp page", `${titleOf["sku-4417"]}. ${pageOf("sku-4417").body.replace(/## /g, "").replace(/\s+/g, " ").trim()}`]] },
    },
    {
      id: "rewrite", kind: "show", title: "Write a standalone question first",
      keep: "Query rewriting: before the search, a model writes a standalone question from the chat.",
      beats: [
        { say: `So the old topic has more words than the new question, and it pulls the search.\nIn ${topic.n} chats like this, the whole chat put the right page at rank 1 in ${topic.meaning.whole.first}. The last message alone did so in all ${topic.meaning.last.first}.`, pic: `Two rows of ${topic.n} boxes. The whole chat has ${topic.meaning.whole.first} ticks, and the last message has ${topic.meaning.last.first}.`, panel: scene("standalone", 0) },
        { say: "So we want words from earlier messages only when the last one needs them.\nA model can read the chat and write a [[standalone|standalone question]]: one that makes sense alone.", pic: "A chat goes into a model, and one question comes out.", panel: scene("standalone", 1) },
        { say: "This step is called [[rewrite|query rewriting]]. It is a second call to a [[model|language model]], before the search.\nThe standalone question is now the query.", pic: "The diagram has a new box, “Rewrite”, between the question and the search.", pipe: { show: full, focus: "rewrite" } },
        { say: "Here the one box “Search” stands for the whole search. With [[hybrid|hybrid search]], vector search and [[keyword|keyword search]] get the same query.\n[[rrf|Fusion]] then makes one list of their two lists.", pic: "The diagram. The box “Search” is marked.", pipe: { show: full, focus: "search" } },
        { say: `We tried a small model. For the earbuds chat, it wrote: “${examples["P1a A 0 1"].rewrite}”\nThe question about Nepal was already standalone, and it stayed as it was.`, pic: `The earbuds chat goes into the model, and “${examples["P1a A 0 1"].rewrite}” comes out.`, panel: scene("standalone", 4) },
        { say: `In the paired chats, the right page was now at rank 1 in ${pairs.meaning.rewrite.first} of ${pairs.n}. With a change of topic, it was ${topic.meaning.rewrite.first} of ${topic.n}.\nSo it was good in both cases, but the whole chat was still better in the first one.`, pic: `A table. Paired chats: last message ${pairs.meaning.last.first}, whole chat ${pairs.meaning.whole.first}, rewrite ${pairs.meaning.rewrite.first}. Change of topic: ${topic.meaning.last.first}, ${topic.meaning.whole.first} and ${topic.meaning.rewrite.first}.`, panel: scene("standalone", 5) },
      ],
    },
    {
      id: "rewrite-ask", kind: "order",
      ask: "A customer writes a follow-up question. Put the steps of the assistant in order.",
      items: ["The customer sends a follow-up question", "A model turns it into a standalone question", "The search takes the closest chunks for that query", "A model writes the answer with these chunks"],
      hint: "The search needs its query before it can start.",
      then: ["A model is called two times: once before the search, and once after it."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Rewrite, search, prompt, answer. The query is a standalone question.",
      beats: [
        { say: `Let us follow the first customer. After the chat about earbuds, they ask: “${short}”`, pic: "The box “Question” is marked, with the message.", pipe: stop("question"), panel: { p: "stop", lines: [`“${short}”`] } },
        { say: "A model reads the last few messages and writes a standalone question.", pic: "The box “Rewrite” is marked, with the standalone question.", pipe: stop("rewrite"), panel: { p: "stop", title: "The standalone question", lines: [`“${examples["P1a A 0 1"].rewrite}”`] } },
        { say: "This question is the query. The search finds chunks of the page about refunds.", pic: `The box “Search” is marked, with the page “${titleOf[P1a.page]}”.`, pipe: stop("search"), panel: { p: "stop", title: "Rank 1", lines: [titleOf[P1a.page]!] } },
        { say: "The best chunks go into the prompt. The chat can go in too, so that the answer fits the talk. We did not test this part.", pic: "The box “Prompt” is marked. It holds the chat and the chunks.", pipe: stop("prompt"), panel: { p: "stop", lines: ["The chat", `Chunks of ${titleOf[P1a.page]}`] } },
        { say: "The second model call writes the answer. The customer learns the time for opened earbuds, which their last message never named.", pic: "The box “Answer” is marked, with the finished answer.", pipe: stop("answer"), panel: { p: "stop", lines: ["“You have 14 days to return opened earbuds.”"] } },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You know why a follow-up question can get the wrong page, and how a rewrite repairs it.\nNext, you see the prompt for the rewrite, find where it fails, and build the code around it.",
    },
    {
      id: "rules", kind: "show", title: "What we tell the model",
      keep: "Send the first message as it is. For later ones, give the model the last few messages and clear instructions.",
      beats: [
        { say: "The first message of a chat goes to the search as it is. For a later one, the app puts the last few messages into a [[prompt]].\nOlder ones can bring old topics back.", pic: "A long chat. A frame holds only its last messages, and they go into a prompt.", panel: scene("prompts", 0) },
        { say: "The prompt also has instructions. The first: use only facts from the chat, and add nothing.\nA made-up detail is a [[hallucination]], and it would go into the query.", pic: "The prompt, with its first instruction marked.", panel: scene("prompts", 1) },
        { say: "Second: keep every code, number and product name exactly. Keyword search needs the exact code.\nOne changed code leads to another page.", pic: "The instruction about codes, numbers and names is marked.", panel: scene("prompts", 2) },
        { say: "Third: a message that is already complete is copied. Last: answer with the question only.\nAny other words of the model would go into the query too.", pic: "The last two instructions are marked.", panel: scene("prompts", 3) },
      ],
    },
    {
      id: "copy", kind: "choice", guess: true,
      ask: `Back to the chat about the RX-7 order, where the customer asks “${short}”. With these instructions, what did our small model write?`,
      options: ["“How long do I have to change my RX-7 order?”", "“How long do I have to pay for my RX-7 order?”", `“${short}”`], ok: 2, miss: {},
      hint: "Think of what a small model can make of these five words.",
      then: [`It wrote “${examples["P1b A 0 1"].rewrite}”: the message, unchanged. So the query had no topic again.`],
    },
    {
      id: "breaks", kind: "show", title: "Where a rewrite breaks",
      keep: "A rewrite can copy a follow-up question, or change one that was complete. Use temperature 0, and check the codes.",
      beats: [
        { say: `We took out the instruction “copy a complete message” and asked again. It wrote: “${examples["P1b B 0 1"].rewrite}”\nOther messages were still copied, so this instruction was only one cause.`, pic: "The same chat, two times. With the instruction, the message comes out unchanged. Without it, a standalone question comes out.", panel: scene("swap", 0) },
        { say: `But without that instruction, the model once added words to a complete question:\n“${examples["C03 B 0 1"].rewrite}” The customer never said where they buy.`, pic: `The question “${examples["C03 B 0 1"].message}”, and under it the longer rewrite. The added words are marked.`, panel: scene("swap", 1) },
        { say: `A setting matters too. At [[temperature]] 0.7, “${examples["K10 A 0.7 1"].message}” once became “${examples["K10 A 0.7 1"].rewrite}”\nThe code came from earlier in the chat.`, pic: "The message with E-357, and under it the rewrite with SKU-4471. Both codes are marked.", panel: scene("swap", 2) },
        { say: `We read every rewrite. In the paired chats, ${second.runs["A 0 1"].bad} of ${second.rewrites} were bad by our reading at temperature 0, and ${range(second)} at 0.7.\nOur first [[test-set|test set]] showed the same direction, so use 0.`, pic: "A short bar at temperature 0, and three longer bars for three runs at 0.7.", panel: scene("swap", 3) },
        { say: "Code can check one thing after the call: is each code of the message still in the rewrite?\nIf one is gone, use the message itself as the query. This catches the E-357 case.", pic: "The rewrite goes through a check. The code E-357 is missing, so the message goes to the search.", panel: scene("swap", 4) },
        { say: `It catches only that. “${examples["K08 A 0 1"].message}” came back unchanged, after a chat about E-160.\nThe message has no code, so the check sees nothing wrong.`, pic: "The chat with E-160 early on. The rewrite has no code, and the check lets it pass.", panel: scene("swap", 5) },
      ],
    },
    {
      id: "breaks-ask", kind: "choice",
      ask: "The customer writes “And the SKU-4741?”. The rewrite says “Do you have the SKU-4471 lamp?”. What does your check of the codes do?",
      options: ["It searches with the rewrite", "It searches with the message", "It repairs the code in the rewrite"], ok: 1,
      miss: { 0: "The rewrite asks about another lamp, with another code.", 2: "The check only says that a code is missing. It does not know how to write the question." },
      hint: "Is SKU-4741 in the rewrite?",
      then: ["The query is “And the SKU-4741?”. It is short, but it has the right code."],
    },
    {
      id: "when", kind: "show", title: "Always, or only when needed?",
      keep: "A word rule misses follow-up questions that have no pointing word. Rewriting every later message is the simple choice.",
      beats: [
        { say: "A rewrite is one more call, so it adds [[latency]] and cost. Why not call only when a message needs it?\nFor example, when it is very short, or says “it” or “that”.", pic: "A message goes to a sieve of words. Some go to the model, and others go straight to the search.", panel: scene("calls", 0) },
        { say: `We wrote such a rule before the test. But “${short}” has five words, and no “it” or “that”.\nIn the paired chats, the rule missed ${second.rule.missed} of ${second.followUps} follow-up questions.`, pic: `“${short}” passes the sieve and goes to the search unchanged.`, panel: scene("calls", 1) },
        { say: `One rewrite here read about ${Math.round(written.tokens.in / 10) * 10} [[token|tokens]] and wrote about ${Math.round(written.tokens.out)}. That is a small call.\nSo we rewrite every message that has an earlier one. Test this on your own chats.`, pic: "A small bar for the tokens that go in, and a much smaller one for the tokens that come out.", panel: scene("calls", 2) },
      ],
    },
    {
      id: "when-ask", kind: "choice",
      ask: "A chat is about the guarantee of a chair. Then the customer writes “Is water damage also covered?”. A word rule calls the model only for messages of up to four words, or with “it” or “that”. What happens?",
      options: ["The rule calls the model, and it adds “chair”", "The search gets the whole chat, as a fallback", "The search gets the message without “chair”"], ok: 2,
      miss: { 0: "The message has five words, and no “it” or “that”. So the rule does not fire.", 1: "The rule only chooses between a rewrite and the message itself." },
      hint: "Count the words, and look for “it” or “that”.",
      then: ["The message needs the chat, but no word shows it. So the search does not know which product."],
    },
    {
      id: "build", kind: "build", title: "Build the code around the rewrite",
      keep: "You wrote which messages go into the prompt, and when to use the rewrite.",
      task: [
        "The model writes the rewrite. Your code decides what it reads, and whether to use what it wrote.",
        "`recent(messages, n)` gives the last `n` messages. `lost_codes(message, rewrite)` gives the codes of the message that the rewrite no longer has. `search_text(message, rewrite)` gives the query.",
      ],
      given: GIVEN,
      parts: [
        {
          title: "The last few messages",
          say: "`messages` is the chat, one text for each message. `count` is how many there are, and we keep the last `n`. Positions start at 0, and `start` is the position of the first one that we keep. Which position is it?",
          code: "def recent(messages, n):\n    count = len(messages)\n    start = ___\n    if start < 0:\n        start = 0\n    return messages[start:]\n",
          fill: ["count - n"],
          python: [
            { code: "def recent(messages, n):", means: "This starts a function with the name `recent`. It takes a list and a number." },
            { code: "count = len(messages)", means: "`len` gives the number of items in a list." },
            { code: "return messages[start:]", means: "This gives back the list from the position `start` to its end." },
          ],
          tests: [TESTS.recent, { why: "Only the last message", call: "recent(CHAT, 1)", want: "['Customer: When is it back?']" }, TESTS.short],
          hint: "With 3 messages, the positions are 0, 1 and 2. To keep the last 2, you start at position 1.",
        },
        {
          title: "The lost codes",
          say: "`codes` is ready: it gives the codes in a text. `after` holds the codes of the rewrite. We look at each code of the message. When do we add it to `lost`?",
          code: "def lost_codes(message, rewrite):\n    after = codes(rewrite)\n    lost = []\n    for code in codes(message):\n        if ___:\n            lost.append(code)\n    return lost\n",
          fill: ["code not in after"],
          python: [
            { code: "for code in codes(message):", means: "This repeats the lines under it, once for each code of the message." },
            { code: "if …:", means: "`x in after` is true when `x` is in the list `after`. `x not in after` is true when it is not." },
          ],
          tests: [TESTS.swapped, { why: "A code that is kept is not lost", call: "lost_codes('And E-781?', 'What does E-781 mean?')", want: "[]" }, TESTS.one],
          hint: "In the E-357 case, the code stands in the message, and the rewrite does not have it.",
        },
        {
          title: "The query",
          say: "This function chooses. `lost` holds the codes that the rewrite lost. A list with something in it counts as true. What is the query then?",
          code: "def search_text(message, rewrite):\n    lost = lost_codes(message, rewrite)\n    if lost:\n        return ___\n    return rewrite\n",
          fill: ["message"],
          tests: [TESTS.bad, TESTS.good],
          hint: "A rewrite that lost a code is not safe as a query. Which other text do you have?",
        },
      ],
      play: LINES[0]!.code,
      tries: {
        say: "These are real messages of our test chats, each with the rewrite of the small model. Press one, and see which query comes out. You can also type your own two texts in the last line.",
        lines: LINES,
      },
      starter: "def recent(messages, n):\n    # the last n messages, or all of a shorter chat\n    pass\n\ndef lost_codes(message, rewrite):\n    # the codes of the message that the rewrite does not have\n    pass\n\ndef search_text(message, rewrite):\n    # the rewrite, or the message when a code got lost\n    pass\n",
      tests: [TESTS.recent, TESTS.short, TESTS.swapped, TESTS.one, TESTS.bad, TESTS.good],
      hints: [
        "For `recent`, find the position of the first message that you keep. It can't be below 0.",
        "`codes(text)` gives a list. A code is lost when it is in the list of the message and not in the list of the rewrite.",
        "`search_text` uses `lost_codes`. With a lost code, give back the message.",
      ],
      solution: `${RECENT}\n${LOST}\n${CHOOSE}`,
      then: [
        "The first line gives back the customer’s own words as the query, because the rewrite lost E-357.",
        "Now press “That error”. The check lets the rewrite pass, and the search never learns about E-160. What else could you check?",
      ],
    },
  ],
  links: [
    { title: "LangChain: Chat with Your Data, lesson “Chat”", from: "DeepLearning.AI", url: "https://www.deeplearning.ai/courses/langchain-chat-with-your-data/lesson/c1ngd/chat", type: "Video", length: "9 min", level: "Easy", why: "The two calls of a real chain, with the prompt for the rewrite. Its code is older, and the site may ask you to log in before the video plays.", ask: "What goes to the search, the typed question or the new one?" },
    { title: "Query rewriting", from: "Cloudflare AI Search docs", url: "https://developers.cloudflare.com/ai-search/configuration/retrieval/query-rewriting/", type: "Docs", length: "2 min", level: "Easy", why: "A product that does this, with one example.", ask: "What happens to the first message of a chat?" },
    { title: "Can You Unpack That?", from: "Elgohary and others", url: "https://aclanthology.org/D19-1605.pdf", type: "Paper", length: "5 min", level: "Medium", why: "Thousands of chat questions that people wrote again by hand.", part: "Section 1 and Figure 1", ask: "Why can a system not answer “What was he like in that episode?” alone?" },
  ],
  sources: [
    { title: "Can You Unpack That? Learning to Rewrite Questions-in-Context", from: "Elgohary and others", url: "https://aclanthology.org/D19-1605.pdf", year: 2019, backs: "A question in a chat can need the earlier messages. The task is to write it as one that stands alone, with the same answer." },
    { title: "Learning to Relate to Previous Turns in Conversational Search", from: "Mo and others", url: "https://arxiv.org/abs/2306.02553", year: 2023, backs: "Using all earlier questions brings text that does not belong into the search." },
    { title: "Multi-turn conversations", from: "NVIDIA RAG Blueprint docs", url: "https://docs.nvidia.com/rag/2.6.0/multiturn.html", year: 2026, backs: "Joining earlier messages is a simple option. A rewrite is a second call to a model and adds latency." },
    { title: "Query rewriting", from: "Cloudflare AI Search docs", url: "https://developers.cloudflare.com/ai-search/configuration/retrieval/query-rewriting/", year: 2026, backs: "The first message is used as it is, and later ones are rewritten with the history of the chat." },
    { title: "Condense question chat engine", from: "LlamaIndex docs", url: "https://developers.llamaindex.ai/python/examples/chat_engine/chat_engine_condense_question/", year: 2026, backs: "A common library writes a question that stands alone first, and then searches with it." },
  ],
};
