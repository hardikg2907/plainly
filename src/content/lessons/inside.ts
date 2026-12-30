import data from "../../data/inside.json";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const base: NodeId[] = ["question", "pages", "search", "prompt", "model", "answer"];
const stop = (at: NodeId): Pipe => ({ show: base, focus: at, past: base.slice(0, base.indexOf(at)) });

const count = (x: number) => x.toLocaleString("en-US");
const asked = "Question: “Where is my lamp?”";
const list = (numbers: number[]) => `[${numbers.join(", ")}]`;
const two = (x: number) => x.toFixed(2);

const { toy, real } = data;
const { box, room } = toy;
const [boxWeight, isWeight, lightWeight] = box.percent as [number, number, number];
const [oneBox, oneRoom] = real.attention as [(typeof real.attention)[number], (typeof real.attention)[number]];
const hello = real.attention[2]!;
const heads = real.parameters.heads * real.parameters.layers;
const percent = (x: number) => Math.round(x);
const { total } = real.parameters;
const [short, long] = real.cost.rows as [(typeof real.cost.rows)[number], (typeof real.cost.rows)[number]];
const share = real.parameters.percent;
const growth = (long.for_pairs + long.for_rest) / (short.for_pairs + short.for_rest);
const sum = (place: number) => box.percent.map((p, i) => `${p / 100}×${box.values[i]![place]}`).join(" + ");
const few = 4;
/** The size of an image in pixels, and of the square that Claude counts as one token. */
const IMAGE = [1120, 840] as const, PATCH = 28;
const [across, down] = IMAGE.map((side) => Math.ceil(side / PATCH)) as [number, number];
const fewPairs = Array.from({ length: few }, (_, i) => i + 1);

export const lesson: Lesson = {
  id: "inside", chapter: "internals", title: "Attention and transformers", line: "How each word takes in the words before it", minutes: 39, question: "inside",
  see: "How a token takes in the tokens before it, why word order needs extra care, and why long prompts cost more work.",
  builds: "One layer of attention in Python, which gives “light” two different vectors.",
  steps: [
    {
      id: "same", kind: "show", title: "Same token, same vector",
      keep: "A token ID picks one row of a table, so at the start a token has the same vector in every text.",
      beats: [
        { say: "Say one customer writes “The box is light”, and another “The room is light”.\nIn the first, “light” is about weight. In the second, it is about brightness.", pic: "The two messages, one above the other. In both, “light” is marked.", panel: scene("inSame", 0) },
        { say: "The tokenizer does not see this. It gives “light” **the same token ID in both messages**.\nSo what does the model do with an ID?", pic: "Under both messages, “light” has one and the same ID.", panel: scene("inSame", 1) },
        { say: "The ID is a row number in a big table of the model.\nEach row is a vector, learned in training. It is the **[[token-embedding|token embedding]]** of one token.", pic: "A table of rows of numbers. The ID of “light” points at one row.", panel: scene("inSame", 2) },
        { say: "In chapter 1, an embedding stood for a whole text.\nThis one stands for one token.", pic: "A whole message gets one vector, an embedding. Below it, the token “light” gets one vector, its token embedding.", panel: scene("inSame", 4) },
        { say: "Same ID, same row. So at the start, “light” is **the same vector in both messages**.\nIn the end, it must mean two things. Where can the difference come from?", pic: "Two equal vectors for “light”, one for each message.", panel: scene("inSame", 3) },
      ],
    },
    {
      id: "same-ask", kind: "choice",
      ask: "Which two get the very same row of the table at the start?",
      options: ["“Light” at the start of a message, and “light” after a space", "“mouse” after a space, in “a computer mouse” and in “a grey mouse”", "“parcel” and “package”, which mean the same"], ok: 1,
      miss: { 0: "A capital and a space change the token. So the two have other IDs, and other rows.", 2: "They are two tokens with two IDs. So each has its own row, also when the meaning is the same." },
      hint: "What decides which row is picked?",
      then: ["The row depends on the ID only. The meaning of the message has no part in it yet."],
    },
    {
      id: "attention", kind: "show", title: "Take in what stands before",
      keep: "With attention, a token takes a weighted average of itself and the tokens before it, and adds that to its own vector.",
      beats: [
        { say: "Look at what stands before “light”: a “box” in one message, a “room” in the other.\nSo let “light” take in something from these tokens, and from itself. This is **[[attention]]**, or self-attention.", pic: "In “The box is light”, lines lead from the four tokens to “light”.", panel: scene("inSum", 0) },
        { say: "The obvious way: add the four vectors, and divide by four.\nThen each token counts 25%, and **“The” counts as much as “box”**.", pic: "Four equal lines, each with 25%.", panel: scene("inSum", 1) },
        { say: "But “box” tells much more about “light” than “The” does.\nSo “light” gives each of the four tokens a number, its **[[attention-weight|attention weight]]**.", pic: "The four lines, each with “?” in place of its number.", panel: scene("inSum", 2) },
        { say: "A large weight means that “light” takes much from that token.\nThe weights that “light” gives add up to 100%.", pic: "Four “?”, and under them their sum of 100%.", panel: scene("inSum", 3) },
        { say: "How does it know which weight to give?\nThe model works out each weight **from the two vectors**, with numbers that it learned.", pic: "The vectors of “light” and “box” go in, and one weight comes out.", panel: scene("inSum", 4) },
        { say: "Say “light” gives “box” a large weight, and “is” a small one.\nIn the other message, the large weight goes to “room”.", pic: "The line from “box” is thick, and the line from “is” is thin. Below, the line from “room” is thick.", panel: scene("inSum", 5) },
        { say: "Each vector counts as much as its weight says, also the vector of “light”.\nThis is a weighted average.", pic: "The four weighted vectors make one vector.", panel: scene("inSum", 6) },
        { say: "Then this average is added to the vector of “light”.\nIn the average, “light” can get a small weight. **The addition keeps it in full.**", pic: "The average is added to the vector of “light”.", panel: scene("inSum", 7) },
        { say: "Now “light” has one vector after “box”, and another after “room”.\nIt is the same token with the same start, but the tokens before it differ.", pic: "The two messages with two different vectors for “light”.", panel: scene("inSum", 8) },
      ],
    },
    {
      id: "attention-ask", kind: "choice",
      teach: ["Say in “my red lamp”, the word “lamp” gives “my” a weight of 0%. A customer writes “your red lamp”, and the weight of that first word is 0% too."],
      ask: "What happens to the new vector of “lamp”?",
      options: ["It changes completely, because every word before it counts", "It stays as it was, because nothing comes from that word", "It loses what “lamp” itself said, because one word is new"], ok: 1,
      miss: { 0: "A word counts only as much as its weight. With 0%, it counts not at all.", 2: "The own vector of “lamp” is added in full, whatever stands before it." },
      hint: "How much does a vector count when its weight is 0%?",
      then: ["Its weight says how much a token counts. At 0%, another word in that place changes nothing."],
    },
    {
      id: "back", kind: "show", title: "Only back, never ahead",
      keep: "In a model that writes, a token looks only at itself and at the tokens before it.",
      beats: [
        { say: "Why only the tokens before? Think of how a model writes: one token at a time.\nWhen it works on a token, **the next one is not written yet**.", pic: "A message that stops after “is”. After it stands an empty place.", panel: scene("inBack", 0) },
        { say: "In training, the model learns to guess the next token.\nIf it could look at that token, **it would only copy it**, and learn nothing.", pic: "The next token is covered, and a line from before it may not reach it.", panel: scene("inBack", 1) },
        { say: "So in such a model, a token looks back, and never ahead.\nThe rule that blocks all later tokens is the **[[causal-mask|causal mask]]**.", pic: "A grid of tokens against tokens. All places that look ahead are blocked.", panel: scene("inBack", 2) },
        { say: "In a prompt, all tokens are there from the start.\nStill **no token looks ahead**, because the model was trained like this.", pic: "A whole prompt. One token in the middle has lines to the left only.", panel: scene("inBack", 3) },
        { say: "An embedding model does not write. It gets the whole text at once.\nSo the one in our tests looks both ways.", pic: "Lines lead to one token from both sides.", panel: scene("inBack", 4) },
      ],
    },
    {
      id: "back-ask", kind: "choice",
      ask: "A model has written “Your parcel will arrive on”. Then it writes “Monday”. Does the vector that it worked out for “parcel” change?",
      options: ["It now also says on which day", "It stays as it was", "It changes a little, as the text is longer"], ok: 1,
      miss: { 0: "“Monday” comes after “parcel”, and the causal mask blocks it.", 2: "A longer text changes nothing for the tokens that were there before." },
      hint: "Where does “Monday” stand, seen from “parcel”?",
      then: ["For “parcel”, nothing new happened. A new token changes what comes after, and nothing before."],
    },
    {
      id: "layers", kind: "show", title: "One layer",
      keep: "A layer is attention, which collects, and a feed-forward network, which makes something new from it.",
      beats: [
        { say: "**Attention only collects**: it moves things from one token to another.\nSomething must then make something new from what was collected.", pic: "The vector of “light” after attention, with a question mark after it.", panel: scene("inLayer", 0) },
        { say: "That is the job of a **[[neural-network|neural network]]**: multiplications and additions, with numbers learned in training.", pic: "The vector goes into a small network.", panel: scene("inLayer", 1) },
        { say: "The numbers stand in tables. Between two tables is a simple rule, such as “make negative numbers zero”.\nWithout such a rule, two tables in a row could do no more than one.", pic: "Two tables with a small rule between them.", panel: scene("inLayer", 2) },
        { say: "In a model, this network works on each vector alone. It is the **[[feed-forward|feed-forward network]]**.\nIts result is added to the vector too.", pic: "Each of the four vectors goes into the same network, and the result is added.", panel: scene("inLayer", 3) },
        { say: "Attention and the feed-forward network together make one **[[layer]]**.", pic: "One box holds “attention” and “feed-forward”.", panel: scene("inLayer", 4) },
        { say: "A model has many layers, one after the other.\nSo a later layer can **build on what an earlier one found**.", pic: "The boxes stacked many times, with an arrow upwards.", panel: scene("inLayer", 5) },
      ],
    },
    {
      id: "layer-ask", kind: "choice",
      teach: ["You take the attention out of every layer, and keep only the feed-forward networks. “The box is light” and “The room is light” go in."],
      ask: "What can the model still tell about “light”?",
      options: ["Both meanings, as each layer makes something new from it", "Nothing about the message, as it ends the same in both", "A little of each meaning, as many layers add up"], ok: 1,
      miss: { 0: "The network works on one vector alone. From the same vector, it makes the same result.", 2: "Many layers of the same work on the same start still give the same result." },
      hint: "Can anything from “box” or “room” reach “light” now?",
      then: ["No layer brings in another token. So “light” starts the same and ends the same."],
    },
    {
      id: "transformer", kind: "show", title: "Layers make a transformer",
      keep: "A transformer is many layers. The last vector gives a logit for each token, and softmax turns these into probabilities.",
      beats: [
        { say: "Each layer has its own learned numbers, and the first table has them too.\nAll learned numbers of a model are its **[[parameters]]**.", pic: "The first table and each layer, filled with numbers, under the name “parameters”.", panel: scene("inModel", 0) },
        { say: "People also call them weights. A parameter is fixed when training ends.\nAn attention weight is different: the model works it out **new for each text**.", pic: "Left, numbers that stay the same for two messages. Right, weights that differ.", panel: scene("inModel", 1) },
        { say: "A model built from such layers is a **[[transformer]]**.\nModels such as Llama are built in this way.", pic: "The stack of layers with the name “Transformer”.", panel: scene("inModel", 2) },
        { say: "After the last layer, the model takes **the vector of the last token**.\nFrom it comes a [[logit]] for each token of the vocabulary: a raw score.", pic: "Only the last vector leads to a list of next tokens, each with a logit.", panel: scene("inModel", 3) },
        { say: "A step called softmax turns these logits into probabilities.\nThen the model picks one token.", pic: "The logits become probabilities, and one token is picked.", panel: scene("inModel", 4) },
      ],
    },
    {
      id: "layers-ask", kind: "choice",
      ask: "A teammate says: “The next token comes from one vector, so the model only uses the last token.” What do you say?",
      options: ["Yes: after the last layer, only that one vector goes on", "No: each token of the vocabulary gets a logit, so all count", "No: attention put the earlier tokens into that one vector"], ok: 2,
      miss: { 0: "Only that vector goes on, but attention in each layer has already brought the earlier tokens into it.", 1: "The logits score the tokens that could come next. They are not the tokens of the prompt." },
      hint: "What happened to the last vector in each layer before the end?",
      then: ["In each layer, the last token took in the tokens before it. So its one vector holds something of all of them."],
    },
    {
      id: "whole", kind: "show", title: "From “Your lamp will” to “be”", wide: true,
      keep: "Tokens get their rows, each layer mixes and changes the vectors, and the last vector gives the next token.",
      beats: [
        { say: "Follow one answer through. The model has written “Your lamp will”.\nThe tokenizer makes token IDs of the prompt and of these words. We follow these three.", pic: "The box “Model” is marked. The question was “Where is my lamp?”, and the model has written “Your lamp will” so far.", pipe: stop("model"), panel: { p: "stop", title: asked, lines: ["Model: “Your lamp will …”"] } },
        { say: "In the model, each ID picks its row of the table.\nSo these three tokens start as three vectors.", pic: "Three tokens, each with its ID, the row with that ID, and its vector. The tokens of the prompt go the same way.", panel: scene("inWhole", 0) },
        { say: "In each layer, attention runs first, and then the feed-forward network.\nOnce through all layers is a **[[forward-pass|forward pass]]**.", pic: "A stack of layers, with one arrow through all of them.", panel: scene("inWhole", 1) },
        { say: "The last vector, the one of “will”, gives the logits, and softmax gives the probabilities.\nSay the model picks “be”.", pic: "The vector of “will” gives logits, and softmax turns them into probabilities.", panel: scene("inWhole", 2) },
        { say: "Then “be” joins the text, and the next forward pass begins.\nAll of this is the box “Model” that you know.", pic: "Of all the boxes, only “Model” is marked.", pipe: stop("model"), panel: { p: "stop", title: asked, lines: ["Model: “Your lamp will be …”"] } },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know how one token gets another vector after other tokens, why it looks back, and what a transformer is.\nNext, you calculate attention by hand, see what one layer misses, and build it." },
    {
      id: "why", kind: "show", title: "Why transformers replaced the older way",
      keep: "Older networks read one token after the other. A transformer keeps attention, drops that loop, and can work on a whole prompt at once.",
      beats: [
        { say: "Before 2017, the usual model for text was a **[[rnn|recurrent neural network]]**, or RNN.\nIt read one token after the other, and kept one vector as its memory.", pic: "Tokens go one by one into a box, and one vector goes from step to step.", panel: scene("inOld", 0) },
        { say: "So the steps **can’t run at the same time**, because each needs the one before.\nAnd the memory stays one vector, however long the text is.", pic: "A long chain of steps, and a single small vector between them.", panel: scene("inOld", 1) },
        { say: "In translation, this hurt: such a program got **much worse on long sentences**.\nIn 2014, researchers added attention, so it could look back at each word.", pic: "A long sentence, with lines from the output back to each word.", panel: scene("inOld", 2) },
        { say: "It still read one token after the other. In 2017, a paper **kept attention and dropped that part**.\nIts title is “Attention Is All You Need”, and its model was the transformer.", pic: "The chain of steps is gone. The attention lines remain.", panel: scene("inOld", 3) },
        { say: "In that design, a token can look straight at any token before it.\nAnd all tokens of a prompt can be worked on at the same time.", pic: "One token with a line to each token before it, all drawn at once.", panel: scene("inOld", 4) },
        { say: "The authors report that their model took **much less time to train**.\nSo in the same time, such a model can learn from more text.", pic: "Above, the older kind: one step after the other. Below, the transformer: all tokens at once.", panel: scene("inOld", 5) },
      ],
    },
    {
      id: "qkv", kind: "show", title: "Query, key and value",
      keep: "The query says what a token looks for, the key is what others compare with it, and the value is what a token hands over.",
      beats: [
        { say: "How does “light” know that “box” should get a large weight?\nIt has only vectors. So each token makes three new ones from its own. We leave “The” out, so that the numbers stay small.", pic: "Under each of “box”, “is” and “light” stand three empty vectors.", panel: scene("inQkv", 0) },
        { say: "The first is its **[[attention-query|query]]**: what this token looks for.\nSay the query of “light” asks: “Which thing is this about?”", pic: "The query of “light”, with its question.", panel: scene("inQkv", 1) },
        { say: "In search, a query was the text that you looked with.\nHere it is a vector inside the model, and nobody types it.", pic: "A search box with a text, next to a vector inside the model.", panel: scene("inQkv", 2) },
        { say: "The second is its **[[attention-key|key]]**: what other tokens compare with their query.\nSay the key of “box” says: “I am a thing.”", pic: "The key of “box”, with its answer.", panel: scene("inQkv", 3) },
        { say: "**This query and this key fit well.**\nSo “light” gives “box” a large weight.", pic: "A thick line from the query of “light” to the key of “box”.", panel: scene("inQkv", 4) },
        { say: "The third is its **[[attention-value|value]]**: what the token hands over.\nSo the weighted average takes these values, and not the vectors of the tokens.", pic: "The values of the three tokens go into the weighted average.", panel: scene("inQkv", 5) },
        { say: "Why not one vector for all three? What makes “box” a good match is one thing.\n**What it should hand over is another.**", pic: "The key of “box” and its value, side by side, with other numbers.", panel: scene("inQkv", 6) },
      ],
    },
    {
      id: "qkv-ask", kind: "choice",
      ask: "A teammate changes how one of the three vectors is made. Afterwards every attention weight is as before, but the new vectors differ. Which one did they change?",
      options: ["The query", "The value", "The key"], ok: 1,
      miss: { 0: "A new query gives other scores, and with them other weights.", 2: "A new key changes the weight that its token gets. The other weights change too, as all add up to 100%." },
      hint: "Which of the three takes no part in the comparison?",
      then: ["Query and key decide the weights. Only the value goes into the average."],
    },
    {
      id: "hand", kind: "show", title: "Weights by hand",
      keep: "Take the dot product of query and key, divide it by the square root of how many numbers a key has, and use softmax.",
      beats: [
        { say: "Now calculate it for “light”. Take the tokens “box”, “is” and “light”.", pic: "“The” is grey, with the note “left out”. The three other tokens stay.", panel: scene("inHand", 0) },
        { say: `Say the query of “light” is ${list(box.query)}.\nThe keys are ${list(box.keys[0]!)} for “box”, ${list(box.keys[1]!)} for “is” and ${list(box.keys[2]!)} for “light”.`, pic: "A table with the query, and under it the three keys.", panel: scene("inHand", 1) },
        { say: `To compare them, take the [[dot-product|dot product]]: multiply the numbers at the same position, and add.\nFor “box”, it is ${box.query.map((q, i) => `${q}×${box.keys[0]![i]}`).join(" + ")} = ${box.products[0]}, for “is” ${box.products[1]}, and for “light” ${box.products[2]}.`, pic: "Each key has its dot product next to it.", panel: scene("inHand", 2) },
        { say: `Then divide by the **[[sqrt-d|square root of ${box.query.length}]]**, because each key has ${box.query.length} numbers.\nSo the scores are ${box.scores[0]}, ${box.scores[1]} and ${box.scores[2]}.`, pic: `Each dot product is divided by ${Math.sqrt(box.query.length)}, and the three scores stand in a column.`, panel: scene("inHand", 3) },
        { say: `The weights must add up to 100%. The step from scores to weights is [[softmax]].\nRaise e, about 2.718, to each score: ${two(box.raised[0]!)}, ${box.raised[1]} and ${two(box.raised[2]!)}.`, pic: "A column with e to each score.", panel: scene("inHand", 4) },
        { say: `Then divide each by their total, ${two(box.total)}.\nSo “box” gets ${boxWeight}%, “is” ${isWeight}% and “light” ${lightWeight}%.`, pic: "The three weights next to the three tokens, with their sum of 100%.", panel: scene("inHand", 5) },
        { say: `Why did we divide? With ${box.query.length} numbers and no division, “box” gets ${box.percent_without_division[0]}%, not ${boxWeight}%.\nWith many numbers, **one token gets nearly all the weight**.`, pic: "Two sets of weights: one spread over the tokens, and one with almost everything on a single token.", panel: scene("inHand", 6) },
      ],
    },
    {
      id: "hand-ask", kind: "number",
      teach: ["Now the other message, “The room is light”. Leave “The” out again. The query, and the keys of “is” and “light”, stay the same."],
      panel: { p: "table", title: `query of “light”: ${list(room.query)}`, head: ["Token", "Key"], rows: [["room", list(room.keys[0]!)], ["is", list(room.keys[1]!)], ["light", list(room.keys[2]!)]] },
      ask: "What is the weight of “room”, in percent?",
      value: room.percent[0]!, tolerance: 0.3, unit: "%",
      hint: `The query is ${list(room.query)}. Dot product, divide by ${Math.sqrt(room.query.length)}, raise e, then divide by the total.`,
      then: [`The dot products are ${room.products.join(", ")}, so the scores are ${room.scores.join(", ")}.`, `“room” gets ${two(room.raised[0]!)} ÷ ${two(room.total)} = ${room.percent[0]}%, and so does “light”.`],
    },
    {
      id: "values", kind: "show", title: "The new vector",
      keep: "Multiply each value by its weight, add them up, and add the result to the token’s own vector.",
      beats: [
        { say: `Now the values. Say “box” has ${list(box.values[0]!)}, “is” ${list(box.values[1]!)} and “light” ${list(box.values[2]!)}.`, pic: "The three values in a table, each next to its weight.", panel: scene("inNew", 0) },
        { say: `Take the weighted average: multiply each value by its weight, and add.\n${sum(0)} = ${box.average[0]}\n${sum(1)} = ${box.average[1]}`, pic: "The first two numbers of the average are calculated.", panel: scene("inNew", 1) },
        { say: `So “light” takes in ${list(box.average)}.\nIts own vector was ${list(toy.vector)}.`, pic: "The average stands under the old vector of “light”.", panel: scene("inNew", 2) },
        { say: `Add the two, and the new vector is ${list(box.new)}.\nThis adding is called a **[[residual-connection|residual connection]]**.`, pic: "The sum of the two vectors is marked.", panel: scene("inNew", 3) },
        { say: `In “The room is light”, “room” has the value ${list(room.values[0]!)}.\nIts weight is ${room.percent[0]}%, and the weight of “light” is ${room.percent[2]}% too.`, pic: "The values and weights of the second message, in a table.", panel: scene("inNew", 4) },
        { say: `So the average is ${list(room.average)}.\nWith the own vector, “light” ends as ${list(room.new)}: **another vector from the same start.**`, pic: "The two new vectors of “light”, side by side.", panel: scene("inNew", 5) },
        { say: "As a formula: new = x + the sum of weight × value.\nHere x is the old vector, and the sum runs over the tokens that “light” may see.", pic: "The formula, with the numbers of “box” under it.", panel: scene("inNew", 6) },
        { say: "In papers, you see softmax(Q·Kᵀ ÷ √d) · V.\nIt is what you did, for all tokens at once.", pic: "The long formula.", panel: scene("inNew", 7) },
        { say: `Q, K and V hold all queries, keys and values.\nAnd d is how many numbers a key has, ${box.query.length} here.`, pic: "The formula with Q, K, V and d named.", panel: scene("inNew", 8) },
        { say: "The small T turns K on its side, so that each query meets each key.\nThe causal mask is not written here, but it still comes before softmax.", pic: "A grid of queries against keys, for “box”, “is” and “light”. The row of “light” has its scores, and the other places have “…”. Under it the same grid with the later places blocked.", panel: scene("inNew", 9) },
        { say: "And where do query, key and value come from?\nEach is the token’s vector times a table of parameters.", pic: "Three tables, each between the vector of “light” and one of its three new vectors.", panel: scene("inNew", 10) },
        { say: `One number of the query is the dot product of one table row with the vector.\nRow ${list(toy.query_rows[0]!)} and “light” ${list(toy.vector)}:\n1 + 1 + 0 + 0 = ${box.query[0]}`, pic: `The first row of the query table and the vector of “light”. The result ${box.query[0]} is the first number of the query.`, panel: scene("inNew", 11) },
      ],
    },
    {
      id: "values-ask", kind: "number",
      teach: ["Say a customer writes “Soup cold again”, and “cold” has the vector [1, 2]. It gives “soup” a weight of 75%, and itself 25%."],
      panel: { p: "table", title: "", head: ["Token", "Weight", "Value"], rows: [["soup", "75%", "[0, 4]"], ["cold", "25%", "[4, 0]"]] },
      ask: "What is the second number of the new vector of “cold”?",
      value: 5, tolerance: 0,
      hint: "First take the weighted average of the second numbers. Then remember what “cold” already had.",
      then: ["The average is 0.75 × 4 + 0.25 × 0 = 3.", "Then add the own number, 2, and the result is 5."],
    },
    {
      id: "order", kind: "show", title: "Does the order count?",
      keep: "The order of words can decide who pays, so a model must see it.",
      beats: [
        { say: `Now order decides who pays: “${toy.sentences[0]}” and “${toy.sentences[1]}”.\nTwo words change places.`, pic: "The two messages, with “customer” and “shop” marked.", panel: scene("inOrder", 0) },
        { say: "Take one layer with only attention, and small vectors as before.\nWe read the new vector of the last token, “money”.", pic: "In both messages, “money” is marked, with “?” for its new vector.", panel: scene("inOrder", 1) },
      ],
    },
    {
      id: "order-guess", kind: "choice", guess: true,
      ask: "Is the new vector of “money” the same for both messages?",
      options: ["Different, as “customer” and “shop” changed places", "The same, number for number", "Different, as the second one means the opposite"], ok: 1, miss: {},
      hint: "Which tokens does “money” see in each message?",
      then: [`It is the same: ${list(toy.one_layer[0]!)} for both.`, "This is one layer without positions. A real model has many layers and gets the place of each token, so the two messages give different numbers."],
    },
    {
      id: "positions", kind: "show", title: "The order of the words",
      keep: "Attention alone does not know the order. So the model gets the place of each token by positional encoding, such as RoPE.",
      beats: [
        { say: "Why the same? In both messages, “money” looks at the same tokens: the five before it, and itself.\nA weighted average **does not care in which order** you add.", pic: "The same six tokens in two orders, each with its line to “money”.", panel: scene("inPlace", 0) },
        { say: "The weights are the same too. Each one comes from a query and a key.\nNeither of them says where its token stands.", pic: "The same six weights under both messages.", panel: scene("inPlace", 1) },
        { say: "The mask helps a little. An early “shop” sees fewer tokens than a late one.\nSo after one layer, **its two vectors differ**, and the next layer reads that.", pic: "“shop” in both messages, with other lines behind it, and other vectors.", panel: scene("inPlace", 2) },
        { say: "But most models also get the place directly. The simplest way adds a number for the place to each vector.\nThis is **[[positional-encoding|positional encoding]]**.", pic: "Each token gets the number of its place.", panel: scene("inPlace", 3) },
        { say: `Say each place adds a tenth to the first number: 0, 0.1 and so on.\nNow “money” gets ${list(toy.positions[0]!)} or ${list(toy.positions[1]!)}. The tables mix the first number into the others.`, pic: "The two new vectors of “money”, which differ now.", panel: scene("inPlace", 4) },
        { say: "The 2017 paper adds a whole vector for each place.\nMany open models use another kind, **[[rope|RoPE]]**, short for rotary position embedding.", pic: "A vector for each place, and next to it the name RoPE.", panel: scene("inPlace", 5) },
        { say: "RoPE turns each query and key by **an angle that grows with the place**.", pic: "A query arrow, turned more for a later place.", panel: scene("inPlace", 6) },
      ],
    },
    {
      id: "positions-ask", kind: "choice",
      ask: "Take one layer of attention without positions. Which two messages give the last token the very same new vector?",
      options: ["“Tell Ann to call Bob” and “Tell Bob to call Ann”", "“Tell Ann to call Bob now” and “Tell Bob to call Ann now”", "“Tell Ann to call Bob now” and “Tell Ann to text Bob now”"], ok: 1,
      miss: { 0: "The last token is another one here: “Bob” in one, “Ann” in the other. So it starts from another vector.", 2: "“text” is another token than “call”, so the last token takes in other values." },
      hint: "The last token must be the same, and so must the set of tokens before it.",
      then: ["Both end in “now”, after the same tokens in another order. The weighted average does not see the order."],
    },
    {
      id: "heads", kind: "show", title: "Heads, and all parameters",
      keep: "A layer runs several heads side by side, each can look for something else, and one table joins their results.",
      beats: [
        { say: "A real layer runs attention several times side by side.\nEach run is an **[[attention-head|attention head]]**, with its own query table, so it can look for another thing.", pic: "Four small copies of attention next to each other, with different thick lines.", panel: scene("inHeads", 0) },
        { say: "Together they are called multi-head attention. The results of all heads are joined.\nOne more table brings them to the size of a vector, and this is added.", pic: "The results of the heads go through one table, and are added to the vector.", panel: scene("inHeads", 1) },
        { say: `Now a real model, Qwen3-0.6B: small, and everybody can download it.\nThis model has ${real.parameters.heads} heads in each of ${real.parameters.layers} layers, so ${heads} heads.`, pic: `A grid of ${real.parameters.layers} rows with ${real.parameters.heads} heads each.`, panel: scene("inHeads", 2) },
        { say: `All its tables hold ${Math.round(total / 1e6)} million parameters.\nOf these, **${percent(share.feed_forward)}% are in the feed-forward networks**, ${percent(share.attention)}% in attention and ${percent(share.embedding)}% in the token embedding table.`, pic: "A bar cut in three parts, with their names and percentages.", panel: scene("inHeads", 3) },
        { say: "That table is **used a second time, for the logits**: the last vector takes a dot product with each row.\nEach result is the logit of one token.", pic: "The last vector next to the table, and one logit beside each row.", panel: scene("inHeads", 4) },
      ],
    },
    {
      id: "heads-seen", kind: "show", title: "What the heads look at",
      keep: "In this model, most heads give most weight to the first token, and few do what you calculated.",
      beats: [
        { say: `Here is one of the ${heads} heads, the one that gives “box” the most weight from “light”: ${percent(oneBox.one_head[1]!)}%.\nIn “The room is light”, it gives “room” ${percent(oneRoom.one_head[1]!)}%.`, pic: `One head for both messages, with ${percent(oneBox.one_head[1]!)}% on “box” and ${percent(oneRoom.one_head[1]!)}% on “room”.`, panel: scene("inSeen", 0) },
        { say: `Most heads look different. From “light” in “The box is light”, ${oneBox.heads_with_most_on[0]} of the ${heads} put **their largest weight on “The”**.\nIn one middle layer, the average of its heads is ${oneBox.mean_of_heads[0]}% on “The”, and ${oneBox.mean_of_heads[1]}% on “box”.`, pic: `The average weights: “The” ${oneBox.mean_of_heads[0]}%, “box” ${oneBox.mean_of_heads[1]}%.`, panel: scene("inSeen", 1) },
        { say: `Is “The” so important? With “Hello.” in front, that layer gives ${percent(hello.mean_of_heads[0]!)}% to “Hello” instead.\n**The first token often takes much weight**, whatever it is.`, pic: "The message with “Hello.” in front. The thick line has moved to “Hello”.", panel: scene("inSeen", 2) },
        { say: "Why? The weights must add up to 100%, so a head that finds nothing for a token still puts them somewhere.\nThe first token is seen by all later ones.", pic: "A grid of tokens against tokens. All of them can see the first one.", panel: scene("inSeen", 3) },
        { say: "So a model learns to use it for this. Such a token is an **[[attention-sink|attention sink]]**.", pic: "The first token, with the name “attention sink”.", panel: scene("inSeen", 4) },
        { say: `From “light”, only ${oneBox.heads_with_most_on[1]} of the ${heads} heads put their largest weight on “box”.\nSo what you learned, “light” taking much from “box”, **happens in a few heads**.`, pic: `A grid of all heads, with the ${oneBox.heads_with_most_on[1]} on “box” lit.`, panel: scene("inSeen", 5) },
      ],
    },
    {
      id: "heads-ask", kind: "choice",
      ask: "A teammate sees that the first word of a prompt gets 70% of the attention. So they want to put the most important word first. What do you say?",
      options: ["Good idea, as the model then reads that word with more care", "It proves little: the first place gets such weight anyway", "Good idea, but only if every head gives that word 70% too"], ok: 1,
      miss: { 0: "A large weight on the first token is often an attention sink. It says little about how the word is used.", 2: "Even then, the weight would follow the place, and not the word." },
      hint: "What happens to the weight when another word stands first?",
      then: ["The first token is often an attention sink, whatever it says. And even a large weight does not prove what caused an answer."],
    },
    {
      id: "light", kind: "show", title: "Does the vector really change?",
      keep: "In our test, sentences of the same kind gave vectors of “light” that lie close.",
      beats: [
        { say: "Back to “light”, now in this model. We wrote 40 sentences: 20 about weight and 20 about brightness.\nAll end in “light”, after four tokens.", pic: "Two lists of sentences, such as “The box is very light” and “The room is very light”.", panel: scene("inLight", 0) },
        { say: `At the start, “light” is the same vector in all 40.\nThen we read it again after layer ${data.model.layer} of ${real.parameters.layers}.`, pic: "Forty equal vectors at the start, and forty different ones later.", panel: scene("inLight", 1) },
        { say: "Most of each vector is shared by all 40. So we took away their average, and compared what is left.\nThen we looked for the nearest neighbour of each.", pic: "From each vector, the average is taken away. A line joins each one to its nearest neighbour.", panel: scene("inLight", 2) },
        { say: `For ${real.light.nearest_own_group} of the 40, the nearest neighbour was **a sentence of the same kind**.\nIf we mix up the two groups by chance, the count is on average ${real.light.shuffled.mean_nearest}.`, pic: `A count of ${real.light.nearest_own_group} of 40, next to the count with mixed groups.`, panel: scene("inLight", 3) },
        { say: `So ${real.light.nearest_own_group} is far more than chance gives.\nIs that because the model knows which “light” is meant?`, pic: "The real count, with a question mark over the two meanings of “light”.", panel: scene("inLight", 4) },
      ],
    },
    {
      id: "light-guess", kind: "choice", guess: true,
      teach: ["Now we put “new” in place of “light”. “new” means the same about a box and a room."],
      ask: "How often is the nearest neighbour a sentence of the same kind now?",
      options: [`About ${Math.round(real.new.shuffled.mean_nearest)} of ${real.new.of}, as by chance`, `${real.new.nearest_own_group} of ${real.new.of}, nearly as often`, `0 of ${real.new.of}, never`], ok: 1, miss: {},
      hint: "What stands before the last word in the two groups?",
      then: [`It is ${real.new.nearest_own_group} of ${real.new.of}. “new” also lands next to its own kind.`],
    },
    {
      id: "light-result", kind: "show", title: "What the test shows",
      keep: "The test shows that a vector carries the tokens before it. It shows no more.",
      beats: [
        { say: "A word with one meaning also lands next to its own kind.\nSo the test **does not show that the model knows** which “light” is meant.", pic: "Both counts, with a question mark over the two meanings of “light”.", panel: scene("inSplit", 0) },
        { say: `The form of a sentence, such as “The … is very light”, shows too.\nThe nearest neighbour of a “light” had the same form ${real.light.same_frame_nearest} times of ${real.light.of}.`, pic: "Sentences of the same form, joined by lines.", panel: scene("inSplit", 1) },
        { say: "So the vector **carries the tokens before it**.\nThe test shows no more than that.", pic: "The words before “light” lead into its vector.", panel: scene("inSplit", 2) },
      ],
    },
    {
      id: "cost", kind: "show", title: "What a long prompt costs",
      keep: "Ten times more tokens means about 100 times more pairs for attention, and about 10 times more of the other work.",
      beats: [
        { say: `In this model, a token may see itself and all before it. Count only these pairs.\nWith ${few} tokens, that is ${fewPairs.join(" + ")} = ${fewPairs.reduce((a, b) => a + b)} pairs.`, pic: "A triangle of small squares, one for each pair of four tokens.", panel: scene("inCost", 0) },
        { say: `With ${count(short.tokens)} tokens, there are about ${count(Math.round(short.pairs / 1e4) * 1e4)} pairs. With ${count(long.tokens)}, about ${Math.round(long.pairs / 1e6)} million.\nTen times longer means **about 100 times the pairs**.`, pic: "Two triangles. The longer one has ten times the side and a hundred times the area.", panel: scene("inCost", 1) },
        { say: "The rest of the work is done once for each token, such as the feed-forward network.\nSo ten times longer means **only about 10 times this work**.", pic: "A bar that grows ten times next to the triangle that grows a hundred times.", panel: scene("inCost", 2) },
        { say: `Of all multiplications, those for these pairs are ${short.percent}% for ${count(short.tokens)} tokens.\nFor ${count(long.tokens)} tokens, they are ${percent(long.percent)}%.`, pic: `Two bars: ${short.percent}% for pairs at ${count(short.tokens)} tokens, and ${percent(long.percent)}% at ${count(long.tokens)}.`, panel: scene("inCost", 3) },
        { say: `Together, a prompt ten times longer needs about ${Math.round(growth / 10) * 10} times the multiplications.`, pic: "Two bars for all the work, one about twenty times as long as the other.", panel: scene("inCost", 4) },
        { say: "Many APIs ask the same price for each token of the prompt, and some ask more above a certain length.\nSo the price does not show this work.", pic: "Two price lists: one price for each token, and one with a higher price above a length.", panel: scene("inCost", 5) },
        { say: "But more work can mean a longer wait.", pic: "A short prompt and a long one, each with a clock.", panel: scene("inCost", 6) },
        { say: "A customer can also send a photo of a lamp. It has no tokens of text. So a model that reads images cuts it into small squares, called **[[patch|patches]]**.\nA neural network makes a vector from each of them, or from a few together.", pic: "A photo of a lamp, cut into 12 squares by a grid. Under it, a neural network gives one vector for each square.", panel: scene("inCost", 7) },
        { say: `These vectors stand in the row like those of tokens, so **an image fills the context window too**. And you pay for it.\nClaude counts one token for each ${PATCH} × ${PATCH} pixels: ${count(across * down)} for an image of ${count(IMAGE[0])} × ${count(IMAGE[1])}.`, pic: `One row of vectors: a few from the text, then those of the image. Under it: ${across} × ${down} = ${count(across * down)} tokens.`, panel: scene("inCost", 8) },
        { say: "So send only what the question needs.", pic: "The short prompt and the long one again. A tick says: send only what the question needs.", panel: scene("inCost", 9) },
      ],
    },
    {
      id: "cost-ask", kind: "number",
      ask: "A prompt grows from 3,000 to 9,000 tokens. About how many times more pairs does attention have?",
      value: 9, tolerance: 0, unit: "times",
      hint: "How many times longer is the prompt? Multiply that number by itself.",
      then: ["The prompt is 3 times longer, so there are about 3 × 3 = 9 times the pairs. The other work grows about 3 times."],
    },
    {
      id: "build", kind: "build", title: "Build one layer of attention",
      keep: "You wrote attention: scores, mask, weights, weighted average, and the new vector.",
      task: [
        "`scores_of(query, keys)` gives a score for each key. `mask(all_scores, token)` blocks each score of a later token.",
        "`attention_weights(query, keys, token)` gives the weights of one token. `collect(weights, values)` gives the weighted average.",
        "`attend(token, vectors, queries, keys, values)` gives the new vector of one token: its own vector plus this average.",
      ],
      given: `from math import exp, sqrt

BLOCKED = float("-inf")

def dot(a, b):
    total = 0
    for x, y in zip(a, b):
        total = total + x * y
    return total

def softmax(numbers):
    raised = [exp(n) for n in numbers]
    total = sum(raised)
    return [r / total for r in raised]

# The learned numbers. Each token has a vector, and three tables make its query, key and value.
TOKENS = {
    "The": [0, 0, 0, 0], "the": [0, 0, 0, 0], "box": [0, 0, 2, 0], "room": [1, -1, 0, 0],
    "is": [0, 0, 0, 2], "light": [1, 1, 0, 0],
    "customer": [1, 0, 1, 0], "shop": [0, 1, 1, 0], "owes": [0, 0, 0, 1], "money": [1, 0, 0, 1],
}
W_QUERY = [[1, 1, 0, 0], [1, -1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
W_KEY = [[1, 0, 1, 0], [0, 0, 0, 1], [0, 0, 0, 0], [0, 0, 0, 0]]
W_VALUE = [[0, 0, 2, 0], [2, 2, 0, 0], [2, -2, 0, 0], [0, 0, 0, 0]]

def times(table, vector):
    return [dot(row, vector) for row in table]

# The example that you calculated: box, is, light.
vectors = [TOKENS["box"], TOKENS["is"], TOKENS["light"]]
queries = [times(W_QUERY, v) for v in vectors]
keys = [times(W_KEY, v) for v in vectors]
values = [times(W_VALUE, v) for v in vectors]

def layer(vectors):
    queries = [times(W_QUERY, v) for v in vectors]
    keys = [times(W_KEY, v) for v in vectors]
    values = [times(W_VALUE, v) for v in vectors]
    return [attend(token, vectors, queries, keys, values) for token in range(len(vectors))]

def read(sentence, layers=1, positions=False):
    """The vector of the last word after attention, rounded to two places."""
    result = [TOKENS[word] for word in sentence.split()]
    if positions:
        # Each place adds its own number to the first place of the vector.
        result = [[v[0] + place / 10] + v[1:] for place, v in enumerate(result)]
    for _ in range(layers):
        result = layer(result)
    return [round(n, 2) for n in result[-1]]`,
      parts: [
        {
          title: "The scores",
          say: "`query` belongs to one token, and `keys` holds one key for each token. `dot` gives the dot product of a query and a key. A score is this number, divided by the square root of how many numbers the query has. What goes into the list?",
          code: `def scores_of(query, keys):
    size = sqrt(len(query))
    result = []
    for key in keys:
        product = dot(query, key)
        result.append(___)
    return result`,
          fill: ["product / size"],
          python: [
            { code: "size = sqrt(len(query))", means: "`len` gives how many numbers `query` has, and `sqrt` takes the square root." },
            { code: "result.append(…)", means: "This adds one number to the end of the list `result`." },
          ],
          tests: [
            { call: "scores_of([2, 0, 0, 0], keys)", want: "[2.0, 0.0, 1.0]", why: "The three keys that you calculated" },
            { call: "scores_of([3, 0, 0, 0, 0, 0, 0, 0, 0], [[1, 0, 0, 0, 0, 0, 0, 0, 0]])", want: "[1.0]", why: "A vector with 9 numbers: the dot product is 3, and the square root of 9 is 3" },
          ],
          hint: "By hand, the dot products were 4, 0 and 2. You divided each by 2, the square root of 4. Both names stand in the lines above.",
        },
        {
          title: "The mask",
          say: "`all_scores` has one score for each token of the text, and `token` is the place of the token that looks. Places count from 0. A score that the token may not see becomes `BLOCKED`, minus infinity. Which places may it see?",
          code: `def mask(all_scores, token):
    result = []
    for place in range(len(all_scores)):
        if ___:
            result.append(all_scores[place])
        else:
            result.append(BLOCKED)
    return result`,
          fill: ["place <= token"],
          python: [
            { code: "for place in range(len(all_scores)):", means: "This repeats the lines under it, once for each place: 0, 1, 2 and so on." },
            { code: "if …:", means: "The line under it runs when this is true, and the line under `else` when it is not." },
          ],
          tests: [
            { call: "mask([2.0, 0.0, 1.0], 2)", want: "[2.0, 0.0, 1.0]", why: "The last token sees all three" },
            { call: "mask([2.0, 0.0, 1.0], 0)", want: "[2.0, float('-inf'), float('-inf')]", why: "The first token sees only itself" },
            { call: "mask([2.0, 0.0, 1.0], 1)", want: "[2.0, 0.0, float('-inf')]", why: "The middle token does not see the one after it" },
          ],
          hint: "A token looks at the tokens before it and at itself. “Smaller than or the same as” is `<=` in Python.",
        },
        {
          title: "The weights",
          say: "Now both steps together. `all_scores` holds every score, and `allowed` holds the scores after the mask. `softmax` turns scores into weights that add up to 1, which is 100%. It gives `BLOCKED` the weight 0. Which list goes into `softmax`?",
          code: `def attention_weights(query, keys, token):
    all_scores = scores_of(query, keys)
    allowed = mask(all_scores, token)
    return softmax(___)`,
          fill: ["allowed"],
          tests: [
            { call: "attention_weights([2, 0, 0, 0], keys, 2)", want: "[0.665, 0.09, 0.245]", near: 0.001, why: "The weights that you calculated" },
            { call: "attention_weights([0, 0, 2, 0], keys, 0)", want: "[1.0, 0.0, 0.0]", why: "The first token has 100% on itself" },
          ],
          hint: "The first token must give 100% to itself. So the blocked places must be gone before the weights are made.",
        },
        {
          title: "The weighted average",
          say: "`weights` holds the weight of each token, and `values` holds its value. `total` starts with zeros. Each value goes into `total` number by number. How much of a number goes in?",
          code: `def collect(weights, values):
    total = [0] * len(values[0])
    for weight, value in zip(weights, values):
        for i, number in enumerate(value):
            total[i] = total[i] + ___
    return total`,
          fill: ["weight * number"],
          python: [
            { code: "total = [0] * len(values[0])", means: "A list of zeros, as long as one value." },
            { code: "for weight, value in zip(weights, values):", means: "This goes through both lists at the same time: one weight and its value." },
            { code: "for i, number in enumerate(value):", means: "This goes through one value. `i` is the place, and `number` is the number there." },
          ],
          tests: [
            { call: "collect([0.665, 0.09, 0.245], values)", want: "[2.66, 0.98, 0.0, 0.0]", near: 0.001, why: "The example that you calculated" },
            { call: "collect([0.5, 0.5], [[2, 0], [0, 4]])", want: "[1.0, 2.0]", why: "Half of each of two values" },
          ],
          hint: "By hand: 4 from “box” counted with its weight, 0.665, and gave 2.66.",
        },
        {
          title: "The new vector",
          say: "`attend` does it all for one token. `weights` are its attention weights, and `collected` is the weighted average. The token must not lose its own vector. What is the new number at each place?",
          code: `def attend(token, vectors, queries, keys, values):
    weights = attention_weights(queries[token], keys, token)
    collected = collect(weights, values)
    new = []
    for own, got in zip(vectors[token], collected):
        new.append(___)
    return new`,
          fill: ["own + got"],
          tests: [
            { call: "attend(2, vectors, queries, keys, values)", want: "[3.661, 1.979, 0.0, 0.0]", near: 0.001, why: "The new vector of light" },
            { call: "attend(0, vectors, queries, keys, values)", want: "[4.0, 0.0, 2.0, 0.0]", why: "The first token collects only its own value" },
          ],
          hint: "The result of attention is added to the token’s own vector. `own` is that vector’s number, and `got` is the collected one.",
        },
      ],
      play: `print(read("${toy.sentences[0]}"))
print(read("${toy.sentences[1]}"))`,
      tries: {
        say: "Try other lines. The model of this page has only small vectors for a few words.",
        miss: "The model of this page knows only these words: The, the, box, room, is, light, customer, shop, owes, money.",
        lines: [
          { name: "Box and room, as by hand", code: 'print(read("box is light"))\nprint(read("room is light"))' },
          { name: "The same with “The”", code: 'print(read("The box is light"))\nprint(read("The room is light"))' },
          { name: "Swapped words, two layers", code: `print(read("${toy.sentences[0]}", layers=2))\nprint(read("${toy.sentences[1]}", layers=2))` },
          { name: "Swapped words, with positions", code: `print(read("${toy.sentences[0]}", positions=True))\nprint(read("${toy.sentences[1]}", positions=True))` },
        ],
      },
      starter: `def attend(token, vectors, queries, keys, values):
    # the new vector of one token: its own vector plus a weighted average of the values
    # it may look only at itself and at the tokens before it
    return vectors[token]
`,
      tests: [
        { call: "attend(2, vectors, queries, keys, values)", want: "[3.661, 1.979, 0.0, 0.0]", near: 0.001, why: "The new vector of light, as you calculated it" },
        { call: "attend(0, vectors, queries, keys, values)", want: "[4.0, 0.0, 2.0, 0.0]", why: "The first token has 100% on itself" },
        { call: "attend(1, vectors, queries, keys, values)", want: "[2.0, 0.0, 0.0, 2.0]", near: 0.001, why: "The middle token does not look at the token after it" },
        { call: "attend(1, [[0] * 9, [0] * 9], [[3] + [0] * 8] * 2, [[0] * 9, [1] + [0] * 8], [[1] + [0] * 8, [0] * 9])", want: "[0.269, 0, 0, 0, 0, 0, 0, 0, 0]", near: 0.001, why: "Vectors with 9 numbers: the scores are divided by 3" },
      ],
      hints: [
        "First make one score for each key: the dot product, divided by the square root of the size. Then block the later tokens.",
        "Softmax of the allowed scores gives the weights. Multiply each value by its weight, add them, and add the token’s own vector.",
        "For a later token, set the score to `float(\"-inf\")` before softmax. It then gets the weight 0.",
      ],
      solution: `def scores_of(query, keys):
    size = sqrt(len(query))
    result = []
    for key in keys:
        product = dot(query, key)
        result.append(product / size)
    return result

def mask(all_scores, token):
    result = []
    for place in range(len(all_scores)):
        if place <= token:
            result.append(all_scores[place])
        else:
            result.append(BLOCKED)
    return result

def attention_weights(query, keys, token):
    all_scores = scores_of(query, keys)
    allowed = mask(all_scores, token)
    return softmax(allowed)

def collect(weights, values):
    total = [0] * len(values[0])
    for weight, value in zip(weights, values):
        for i, number in enumerate(value):
            total[i] = total[i] + weight * number
    return total

def attend(token, vectors, queries, keys, values):
    weights = attention_weights(queries[token], keys, token)
    collected = collect(weights, values)
    new = []
    for own, got in zip(vectors[token], collected):
        new.append(own + got)
    return new
`,
      then: [
        "The two lines are the same, as you saw before. To run two layers, use this line: `print(read(\"The customer owes the shop money\", layers=2))`.",
        "To add positions, use this one: `print(read(\"The customer owes the shop money\", positions=True))`. Then run each with the other message.",
        "A real layer also has several heads, a feed-forward network and normalization, which keeps the numbers in a stable range.",
        "In real work, people write this with PyTorch, a library for such calculations. Hugging Face Transformers, a library named after this kind of model, runs open models.",
      ],
    },
  ],
  links: [
    { title: "Attention in transformers, step-by-step", from: "3Blue1Brown", url: "https://www.3blue1brown.com/lessons/attention", type: "Article", level: "Easy", length: "12 min", why: "The same word with other meanings, then queries, keys and the mask, with pictures.", part: "“Motivating examples” to “Keys”", ask: "Why is the grid of weights so costly for long texts?" },
    { title: "The Illustrated Transformer", from: "Jay Alammar", url: "https://jalammar.github.io/illustrated-transformer/", type: "Article", level: "Medium", length: "8 min", why: "Every step with vectors and tables. Its main example looks both ways, without the mask.", part: "“Self-Attention in Detail” and “The Beast With Many Heads”", ask: "What do eight sets of tables give you that one set does not?" },
    { title: "Attention Is All You Need", from: "Vaswani and others", url: "https://arxiv.org/abs/1706.03762", type: "Paper", level: "Hard", length: "3 pages", why: "The paper that brought the transformer: the formula, the heads, the feed-forward network and the positions.", part: "Sections 3.2 to 3.5", ask: "Why do the authors divide by the square root of the key size?" },
  ],
  sources: [
    { title: "Attention Is All You Need", from: "Vaswani and others", url: "https://arxiv.org/abs/1706.03762", year: 2017, backs: "Query, key and value, the division by the square root, the mask, heads and positions." },
    { title: "Neural Machine Translation by Jointly Learning to Align and Translate", from: "Bahdanau and others", url: "https://arxiv.org/abs/1409.0473", year: 2014, backs: "Attention was added to a network that kept one vector for a whole sentence." },
    { title: "EmbeddingGemma: Powerful and Lightweight Text Representations", from: "Google", url: "https://arxiv.org/abs/2509.20354", year: 2025, backs: "This embedding model looks both ways." },
    { title: "Efficient Streaming Language Models with Attention Sinks", from: "Xiao and others", url: "https://arxiv.org/abs/2309.17453", year: 2023, backs: "The first tokens often take much attention, whatever they say." },
    { title: "RoFormer: Enhanced Transformer with Rotary Position Embedding", from: "Su and others", url: "https://arxiv.org/abs/2104.09864", year: 2021, backs: "RoPE puts the place into query and key by a rotation." },
    { title: "FlashAttention: Fast and Memory-Efficient Exact Attention", from: "Dao and others", url: "https://arxiv.org/abs/2205.14135", year: 2022, backs: "The work of attention grows with the square of the length." },
  ],
};
