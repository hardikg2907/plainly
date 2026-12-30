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
const { first } = written.sets;
const hotBad = hot.map((r) => first.runs[r].bad);

const full: NodeId[] = ["question", "rewrite", "pages", "search", "prompt", "model", "answer"];
const ride: NodeId[] = ["question", "rewrite", "search", "prompt", "model", "answer"];
/** The question has come to this box. */
const stop = (at: NodeId): Pipe => ({ show: full, focus: at, past: ride.slice(0, ride.indexOf(at)) });

/** Code that runs before the reader's code. */
const GIVEN = String.raw`import re

INSTRUCTIONS = "Rewrite the last message of the customer as one question that can be understood without the chat."

CHAT = ["Customer: Is SKU-4417 in stock?", "Assistant: It is sold out.", "Customer: When is it back?"]

def codes(text):
    """The codes of the shop in a text, in one form: e357 and E 357 become E-357."""
    found = re.findall(r"\b(E|SKU|RX)[- ]?(\d+)\b", text, re.I)
    return [name.upper() + "-" + number for name, number in found]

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
  typed: { why: "A code that is typed as e357", call: "search_text('What does e357 mean?', 'What does SKU-4471 mean?')", want: "'What does e357 mean?'" },
  good: { why: "A good rewrite is used", call: "search_text('And E-781?', 'What does E-781 mean?')", want: "'What does E-781 mean?'" },
};

export const lesson: Lesson = {
  id: "chat", chapter: "search", title: "Query rewriting", line: "Turn a chat message into a full search question", minutes: 20, question: "chat",
  see: "Why a follow-up message can get the wrong page, and how a model turns it into a question that makes sense alone.",
  builds: "The code around a rewrite in Python: which messages go in, and when to use the result.",
  steps: [
    {
      id: "alone", kind: "show", title: "The same words, two meanings",
      keep: "A search that gets only the last message can’t know what the chat was about.",
      beats: [
        { say: `Say a customer writes to your assistant: “${earbuds}” It answers.\nThen they ask: “${short}” This is a **[[follow-up|follow-up question]]**, because it needs the messages before it.`, pic: `A chat with three messages. The last one, “${short}”, is marked.`, panel: scene("twins", 0) },
        { say: `Another customer writes: “${build}” An RX-7 order is one that Deskly builds for a business.\nThen they ask the very same words: “${short}”`, pic: "A second chat next to the first one. Its last message is the same.", panel: scene("twins", 1) },
        { say: `Say your app sends only the last message as the [[query]]. Then **both searches get the same words**, and give the same list.\nBut one customer needs “${titleOf[P1a.page]}”, the other “${titleOf[P1b.page]}”. Only one can be at [[rank|rank 1]].`, pic: `Both messages go into the search. One list comes out, and next to it stand the two right pages.`, panel: scene("twins", 2) },
        { say: `How often does this go wrong? We wrote ${pairs.n / 2} such pairs, so ${pairs.n} chats.\nWith the last message as the query, [[vector|vector search]] put the right page at rank 1 **for only ${pairs.meaning.last.first}**.`, pic: `${pairs.n} boxes, one for each chat. ${pairs.meaning.last.first} have a tick for rank 1.`, panel: scene("twins", 3) },
        { say: `The model gets the [[top-results|top 3]] [[chunk|chunks]], so we also look at [[recall|recall@3]].\nIt was ${pairs.meaning.last.three} of ${pairs.n} with the last message alone. That is better, but far from all.`, pic: `${pairs.n} boxes. ${pairs.meaning.last.three} have a tick for the top 3.`, panel: scene("twins", 4) },
        { say: `Is the last message always bad? No. “${F01.messages[2]}” after a chat about lamps puts the right page at rank 1.\nOnly one page says “brass”. The trouble starts **when the words name no topic**.`, pic: `The message “${F01.messages[2]}” and the page “${titleOf[F01.page]}”. The word “brass” is marked in both.`, panel: scene("twins", 5) },
      ],
    },
    {
      id: "alone-ask", kind: "choice",
      ask: "A customer chatted about returning a jacket. Which next message most needs the chat?",
      options: ["“E-781?”", "“Does that also go for a present?”", "“Can I pay for a standing desk in three monthly parts?”"], ok: 1,
      miss: { 0: "It is very short, but it names a code, and the search can look for that.", 2: "This is a new topic, and the message names it, so the chat adds nothing." },
      hint: "Read each message as if there was no chat before it. Which one has no topic left?",
      then: ["“That” points to the return rules in the chat. A short message can stand alone, and a longer one can need the chat."],
    },
    {
      id: "all", kind: "show", title: "Send the whole chat",
      keep: "The whole chat brings the missing words back, and also the words of old topics.",
      beats: [
        { say: `The obvious repair is to make the whole chat the query. Then “earbuds” or “RX-7” is in it.\nThe right page was then at rank 1 in ${pairs.meaning.whole.first} of the ${pairs.n} chats, with no extra call to a model.`, pic: `All messages of a chat go into the search. ${pairs.meaning.whole.first} of ${pairs.n} boxes have a tick.`, panel: scene("history", 0) },
        { say: `So why not stop here? Because **customers change the topic**. Say a chat is about a black desk lamp that is sold out.\nThen the customer asks: “${nepal}” This message needs no help, but the query gets the lamp words too.`, pic: "A chat about a lamp, and then a question about Nepal. All of it goes into the search.", panel: scene("history", 1) },
        { say: `What can the lamp words do? [[keyword|Keyword search]] looks for words. So count them on each page.\nThe page “${titleOf.countries}” shares ${countries.length === 1 ? "one word" : `${countries.length} words`} with the chat: “${countries[0]!.replace(/^./, (c) => c.toUpperCase())}”.`, pic: `The pages “${titleOf.countries}” and “${titleOf["sku-4417"]}”. On the first one, one word is marked. The count for the second one is “?”.`, panel: scene("history", 2) },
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
        { say: `Vector search compares meaning, and most of this query means lamps. So **lamps won there too**.\nThe first three pages were lamps, and “${titleOf.countries}” was at rank ${T01.whole.meaning}.`, pic: `The list for the whole chat: three lamp pages first, and “${titleOf.countries}” at rank ${T01.whole.meaning}.`, panel: scene("standalone", 0) },
        { say: `We wrote ${topic.n} chats like this, with a change of topic.\nThe whole chat put the right page at rank 1 in ${topic.meaning.whole.first}. The last message alone did so in all ${topic.meaning.last.first}.`, pic: `Two rows of ${topic.n} boxes. The whole chat has ${topic.meaning.whole.first} ticks, and the last message has ${topic.meaning.last.first}.`, panel: scene("standalone", 1) },
        { say: "So we want words from earlier messages only when the last one needs them.\nA model can read the chat and write a **[[standalone|standalone question]]**: one that makes sense alone.", pic: "A chat goes into a model, and one question comes out.", panel: scene("standalone", 2) },
        { say: "This step is called **[[rewrite|query rewriting]]**. It is one more call to a [[model|language model]], before the search.\nThe standalone question is now the query.", pic: "The diagram has a new box, “Rewrite”, between the question and the search.", pipe: { show: full, focus: "rewrite", notes: { rewrite: { t: "a model call" } } } },
        { say: "With [[hybrid|hybrid search]], vector search and [[keyword|keyword search]] both get this query.\n[[rrf|Fusion]] then makes one list, as before. In the diagram, the box “Search” stands for all of it.", pic: "The diagram. The box “Search” is marked.", pipe: { show: full, focus: "search", notes: { rewrite: { t: "a model call" } } } },
        { say: `We tried a small model. For the earbuds chat, it wrote: “${examples["P1a A 0 1"].rewrite}”\nThe question about Nepal was already standalone, and **it stayed as it was**.`, pic: `The earbuds chat goes into the model, and “${examples["P1a A 0 1"].rewrite}” comes out.`, panel: scene("standalone", 3) },
        { say: `Now compare all three. In the paired chats, the rewrite got ${pairs.meaning.rewrite.first} of ${pairs.n}, and the whole chat ${pairs.meaning.whole.first}.\nWith a change of topic, the rewrite got ${topic.meaning.rewrite.first}, and the whole chat only ${topic.meaning.whole.first}.`, pic: `A table. Paired chats: last message ${pairs.meaning.last.first}, whole chat ${pairs.meaning.whole.first}, rewrite ${pairs.meaning.rewrite.first}. Change of topic: ${topic.meaning.last.first}, ${topic.meaning.whole.first} and ${topic.meaning.rewrite.first}.`, panel: scene("standalone", 4) },
        { say: `So why not send the whole chat, which got ${pairs.meaning.whole.first}? Because **it fails after a change of topic**.\nThe rewrite does well in both kinds. It missed ${pairs.n - pairs.meaning.rewrite.first} follow-up questions, and we look at why further on.`, pic: "The same table.", panel: scene("standalone", 4) },
        { say: `These are the results of vector search alone. With hybrid search, rank 1 stays the same for the whole chat and for the rewrite.\nOnly the last message does better: it gets ${pairs.joined.last.first} of ${pairs.n}, and not ${pairs.meaning.last.first}.`, pic: `The same table for hybrid search. Only the last message in the paired chats is different: ${pairs.joined.last.first}.`, panel: scene("standalone", 6) },
        { say: `But the model gets the top 3. There, the whole chat finds ${pairs.joined.whole.three} of ${pairs.n} and ${topic.joined.whole.three} of ${topic.n}, and the rewrite ${pairs.joined.rewrite.three} and ${topic.joined.rewrite.three}.\nSo the gain of a rewrite depends on your search, and on how many chunks you send.`, pic: `The table for the top 3 of hybrid search. Paired chats: last message ${pairs.joined.last.three}, whole chat ${pairs.joined.whole.three}, rewrite ${pairs.joined.rewrite.three}. Change of topic: ${topic.joined.last.three}, ${topic.joined.whole.three} and ${topic.joined.rewrite.three}.`, panel: scene("standalone", 7) },
        { say: "Can you add the two columns and take the winner? No, because we chose how many chats of each kind to write.\n**The mix of your real chats decides.** So test on them.", pic: "The same table. Under it: the share of follow-ups and topic changes in real chats is not known here.", panel: scene("standalone", 5) },
      ],
    },
    {
      id: "rewrite-ask", kind: "choice",
      ask: "You test the whole chat as the query on 30 real chats. It misses 6, and in all 6 the customer changed the topic. What do you try?",
      options: ["The last message alone, in every chat", "A rewrite, then the same test again", "A larger embedding model, then the same test"], ok: 1,
      miss: { 0: "It helps after a change of topic, but each follow-up question then loses its topic.", 2: "The query still holds the words of the old topic, whichever model reads it." },
      hint: "The query needs old words in some chats, and not in others.",
      then: ["A rewrite takes old words only when the message needs them. The same 30 chats show what got better, and what got worse."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Rewrite, search, prompt, answer. The query is a standalone question.",
      beats: [
        { say: `Let us follow the first customer. After the chat about earbuds, they ask: “${short}”`, pic: "The box “Question” is marked, with the message.", pipe: stop("question"), panel: { p: "stop", lines: [`“${short}”`] } },
        { say: "A model reads the last few messages and writes a standalone question.", pic: "The box “Rewrite” is marked, with the standalone question.", pipe: stop("rewrite"), panel: { p: "stop", title: "The standalone question", lines: [`“${examples["P1a A 0 1"].rewrite}”`] } },
        { say: "This question is the query. The search finds chunks of the page about refunds.", pic: `The box “Search” is marked, with the page “${titleOf[P1a.page]}”.`, pipe: stop("search"), panel: { p: "stop", title: "Rank 1", lines: [titleOf[P1a.page]!] } },
        { say: "The best chunks go into the prompt. The chat can go in too, so that the answer fits what was said.", pic: "The box “Prompt” is marked. It holds the chat and the chunks.", pipe: stop("prompt"), panel: { p: "stop", lines: ["The chat", `Chunks of ${titleOf[P1a.page]}`] } },
        { say: "The last call writes the answer. Say it answers: “You have 14 days.”", pic: "The box “Answer” is marked, with the finished answer.", pipe: stop("answer"), panel: { p: "stop", lines: ["“You have 14 days.”"] } },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You know why a follow-up question can get the wrong page, and how a rewrite repairs it.\nNext, you read the whole prompt for the rewrite, find where it fails, and build the code around it.",
    },
    {
      id: "rules", kind: "show", title: "What we tell the model",
      keep: "Send the first message as it is. For later ones, give the model the last few messages and clear instructions.",
      beats: [
        { say: "The first message of a chat has nothing before it, so it goes to the search as it is.\nFor a later one, your app puts the last few messages into a [[prompt]]. Older ones can bring old topics back.", pic: "A long chat. A frame holds only its last messages, and they go into a prompt.", panel: scene("prompts", 0) },
        { say: "How many is “a few”? Our test chats had three messages, and we sent all three.\nFor your number, try two sizes on real chats, and compare [[recall|recall@3]].", pic: "The same prompt with its three messages.", panel: scene("prompts", 7) },
        { say: "This is the whole prompt that we sent, with the earbuds chat in it.\nFirst it names the job: one question that can be understood without the chat.", pic: "The whole prompt. The sentence about the job is marked.", panel: scene("prompts", 1) },
        { say: "Then come four instructions. The first: **use only facts from the chat**, and add nothing.\nA made-up detail is a [[hallucination]], and it would go into the query.", pic: "The first instruction is marked.", panel: scene("prompts", 2) },
        { say: "Second: **keep every code, number and product name** exactly, because keyword search needs the exact code.\nOne changed code leads to another page.", pic: "The instruction about codes, numbers and names is marked.", panel: scene("prompts", 3) },
        { say: "Third: **copy a message that is already complete.**\nThe question about Nepal needs no new words, and a model that writes it again could change it.", pic: "The instruction to copy is marked.", panel: scene("prompts", 4) },
        { say: "Last: **answer with the question only.**\nYour code takes the whole reply as the query, so any other words would be searched too.", pic: "The last instruction is marked.", panel: scene("prompts", 5) },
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
        { say: "Why was the message copied? Our guess: the model took it for a complete one.\nSo we took out the instruction to copy, and asked again about the RX-7 chat.", pic: "The prompt with the RX-7 chat. The instruction to copy is struck out.", panel: scene("prompts", 6) },
        { say: `Now it wrote: “${examples["P1b B 0 1"].rewrite}”\nWith vector search, the paired chats now got ${pairs.meaning.noCopyRule.first} of ${pairs.n}, and not ${pairs.meaning.rewrite.first}. With hybrid search, they got only ${pairs.joined.noCopyRule.first}.`, pic: `The RX-7 chat, and the two results. Under them, rank 1 with and without the instruction.`, panel: scene("swap", 0) },
        { say: "So should the instruction go? Without it, other messages were still copied. And once, the model added words that the customer never said.\nThese tests are **too small to decide**. Test both prompts.", pic: `“${examples["P4a B 0 1"].message}” comes out unchanged. A question about import tax comes out with added words.`, panel: scene("swap", 1) },
        { say: `A setting matters too. At [[temperature]] 0.7, “${examples["K10 A 0.7 1"].message}” once became “${examples["K10 A 0.7 1"].rewrite}”\nThat code came from earlier in the chat.`, pic: "The message with E-357, and under it the rewrite with SKU-4471. Both codes are marked.", panel: scene("swap", 2) },
        { say: `A rewrite should keep the meaning, so there is nothing to vary. **Use temperature 0.**\nWe read ${first.rewrites} rewrites from mixed chats. The ${topic.n} changes of topic are among them.`, pic: "A short bar at temperature 0, and three longer bars for three runs at 0.7.", panel: scene("swap", 3) },
        { say: `A rewrite is bad when it still needs the chat, asks something else, or adds a detail. A changed code is bad too.\nAt 0, ${first.runs["A 0 1"].bad} were bad. At 0.7, ${Math.min(...hotBad)} to ${Math.max(...hotBad)}.`, pic: "The same bars, with what counts as bad.", panel: scene("swap", 6) },
        { say: "Code can check one thing after the call: is each code of the message still in the rewrite?\nIf one is gone, **use the message itself as the query**. This catches the E-357 case.", pic: "The rewrite goes through a check. The code E-357 is missing, so the message goes to the search.", panel: scene("swap", 4) },
        { say: `**It catches only that.** “${examples["K08 A 0 1"].message}” came back unchanged, after a chat about E-160.\nThe message has no code, so the check sees nothing wrong.`, pic: "The chat with E-160 early on. The rewrite has no code, and the check lets it pass.", panel: scene("swap", 5) },
      ],
    },
    {
      id: "breaks-ask", kind: "choice",
      ask: "A customer writes “How do I return the SKU-4741?”. The rewrite says “Is the SKU-4741 in stock?”. What does your check of the codes do?",
      options: ["It uses the message, as the question changed", "It uses the rewrite, as the code is still there", "It uses the message, as the rewrite adds “in stock”"], ok: 1,
      miss: { 0: "The check compares codes only. It can’t see that the question is now another one.", 2: "New words play no part. The check looks only for the codes of the message." },
      hint: "Which codes does the message have, and which does the rewrite have?",
      then: ["The rewrite goes to the search, although it asks about stock and not about a return. Only somebody who reads rewrites sees this."],
    },
    {
      id: "when", kind: "show", title: "Always, or only when needed?",
      keep: "A word rule misses follow-up questions that have no pointing word. Rewriting every later message is the simple choice.",
      beats: [
        { say: "A rewrite is one more call, so it adds [[latency]] and cost. Why not call only when a message needs it?\nFor example: it has four words or fewer, starts with “and”, or has a pointing word such as “it” or “one”.", pic: "A message goes to a sieve of words. Some go to the model, and others go straight to the search.", panel: scene("calls", 0) },
        { say: `We tried such a rule. But “${short}” has five words, and no pointing word.\nIn the paired chats, the rule **missed ${second.rule.missed} of ${second.followUps}** follow-up questions.`, pic: `“${short}” passes the sieve and goes to the search unchanged.`, panel: scene("calls", 1) },
        { say: `One rewrite here read about ${Math.round(written.tokens.in / 10) * 10} [[token|tokens]] and wrote about ${Math.round(written.tokens.out)}, so it costs little. The wait is still one more call, so measure it in your app.\nIf your customers can wait that long, rewrite every later message.`, pic: "A small bar for the tokens that go in, and a much smaller one for the tokens that come out.", panel: scene("calls", 2) },
      ],
    },
    {
      id: "when-ask", kind: "choice",
      ask: "A rule calls the model only for messages of up to four words. Which follow-up goes wrong?",
      options: ["“And E-781?”", "“Can I still pay later for it?”", "“Do you also ship to Norway?”"], ok: 1,
      miss: { 0: "It is short, so the rule calls the model.", 2: "It goes to the search unchanged, and that is fine, because it names its topic." },
      hint: "Which message is too long for the rule, and still needs the chat?",
      then: ["It has seven words, so the search gets it as it is. But only the chat says what “it” is."],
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
          say: "`codes` is ready: it gives the codes in a text, also when somebody types e357. `after` holds the codes of the rewrite. We look at each code of the message. When do we add it to `lost`?",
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
          tests: [TESTS.bad, TESTS.typed, TESTS.good],
          hint: "A rewrite that lost a code is not safe as a query. Which other text do you have?",
        },
      ],
      play: LINES[0]!.code,
      tries: {
        say: "These are real messages of our test chats, each with the rewrite of the small model. Press one, and see which query comes out. You can also type your own two texts in the last line.",
        lines: LINES,
      },
      starter: "def recent(messages, n):\n    # the last n messages, or all of a shorter chat\n    pass\n\ndef lost_codes(message, rewrite):\n    # the codes of the message that the rewrite does not have\n    pass\n\ndef search_text(message, rewrite):\n    # the rewrite, or the message when a code got lost\n    pass\n",
      tests: [TESTS.recent, TESTS.short, TESTS.swapped, TESTS.one, TESTS.bad, TESTS.typed, TESTS.good],
      hints: [
        "For `recent`, find the position of the first message that you keep. It can’t be below 0.",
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
    { title: "How tool use works", from: "Claude docs", url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works", year: 2026, backs: "A model can ask your code to run a tool, such as a search, and it writes the input itself." },
    { title: "Condense question chat engine", from: "LlamaIndex docs", url: "https://developers.llamaindex.ai/python/examples/chat_engine/chat_engine_condense_question/", year: 2026, backs: "A common library writes a question that stands alone first, and then searches with it." },
  ],
};
