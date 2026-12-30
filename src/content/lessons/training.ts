import data from "../../data/training.json";
import type { Lesson } from "../types";
import { scene } from "./scene";
import { OWN_LM } from "./training-own";

const count = (x: number) => x.toLocaleString("en-US");
const one = (x: number) => x.toFixed(1);
const two = (x: number) => x.toFixed(2);
const three = (x: number) => x.toFixed(3).replace("-", "−");
const percent = (x: number) => `${(x * 100).toFixed(x < 0.001 ? 2 : 1)}%`;
const share = (row: { unseen: number; of: number }) => `${Math.round((row.unseen / row.of) * 100)}%`;
const range = (numbers: number[]) => {
  const [low, high] = [one(Math.min(...numbers)), one(Math.max(...numbers))];
  return low === high ? low : `${low} to ${high}`;
};

const { hand, build, little, transformer, rate_one } = data;
const mix = [...build.mix.groups.map((group) => group.part), build.mix.blind];
const setting = (name: string) => Number(OWN_LM.match(new RegExp(`^${name} = (\\d+)`, "m"))![1]);
const better_runs = data.better;
const [lm] = transformer as [(typeof transformer)[number]];
/** The share of its tokens that a transformer’s first step changes. */
const moved = `${Math.floor(lm.moved * 100)}%`;
const parameters = `${Math.round(lm.parameters / 1000)},000`;
const lmStart = lm.curve[0]!;
const lmEnd = lm.curve.at(-1)!;
const lmBest = Math.min(...lm.curve.map((row) => row.kept_lesson));
const bestStep = count(lm.curve.find((row) => row.kept_lesson === lmBest)!.step);
const text = `${Math.round(build.pairs / 1000)},000`;

// The first set of kept-aside pages, trained as the reader’s build trains.
const [pages] = little as [(typeof little)[number]];
const best = pages.run.reduce((a, b) => (b.kept < a.kept ? b : a));
const last = pages.run.at(-1)!;
const runs = little.length * pages.starts.length;

const [be, arrive, ship] = hand.probs as [number, number, number];
const [powerBe, powerArrive] = hand.powers as [number, number];
const [gradientBe, gradientArrive, gradientShip] = hand.gradient as [number, number, number];
const [nudgeBe, nudgeArrive, nudgeShip] = hand.nudge as [number, number, number];
const [newBe, newArrive, newShip] = hand.new_logits as [number, number, number];
const [, rateOne, rateTen] = hand.rates as [(typeof hand.rates)[number], (typeof hand.rates)[number], (typeof hand.rates)[number]];
const [slow, usual, fast] = build.rates.map((r) => ({ rate: r.rate, end: r.curve.at(-1)!.kept })) as [{ rate: number; end: number }, { rate: number; end: number }, { rate: number; end: number }];
const [near, , , far] = build.never_seen as [(typeof build.never_seen)[number], (typeof build.never_seen)[number], (typeof build.never_seen)[number], (typeof build.never_seen)[number]];
/** DeepSeek-V3, from its report. */
const big = { tokens: 14.8e12, parameters: "671 billion", chips: "2,048" };
const times = Math.round(big.tokens / build.pairs / 1e8) * 100;
const STEPS = build.rates[1]!.curve.at(-1)!.steps;
const lossAt = (probability: number) => one(-Math.log(probability));
const better = Math.min(...better_runs.flatMap((run) => run.curve.map((row) => row.kept_lesson)));
const rateOneLoss = Math.max(...rate_one.flatMap((run) => run.curve.map((row) => row.train)));


export const lesson: Lesson = {
  id: "training", chapter: "internals", title: "How LLMs are trained", line: "How a model learns from plain text", minutes: 38, question: "training",
  see: "How plain text trains a model, how you notice that it only learned by heart, and what comes out at the end.",
  builds: "A training loop in Python: loss, gradient and step, on the text of this site.",
  steps: [
    {
      id: "noise", kind: "show", title: "A new model writes noise",
      keep: "A new model has random parameters, so it writes noise. Training must set them.",
      beats: [
        { say: "Say you build a new transformer, like the one in the last lesson. What can it write?\nIts parameters are the numbers that training sets, and **now they are still random**.", pic: "A transformer as a stack of layers. Every table in it is filled with random numbers.", panel: scene("trNoise", 0) },
        { say: "We built a very small one, and gave it the start “Your lamp”.\nThis is what it wrote: letters and parts of words, with no sense.", pic: `“Your lamp” goes into the layers from below. Above them stands what the new model wrote: ${lm.before[0]!.slice("Your lamp".length, 50)}`, panel: scene("trNoise", 1) },
        { say: `With other numbers, it could write good text. But even our tiny one has about ${parameters} parameters.\n**Nobody can type them in.** So where do good numbers come from?`, pic: `The tables of numbers, with their count: about ${parameters}. A question mark stands over them.`, panel: scene("trNoise", 2) },
      ],
    },
    {
      id: "noise-ask", kind: "choice",
      ask: "A teammate adds three more layers to a new, untrained transformer, and hopes that it now writes sense. What do they get?",
      options: ["Better text, because later layers build on earlier ones", "Noise again, because the new layers hold random numbers too", "An error, because the new layers have no numbers yet"], ok: 1,
      miss: { 0: "Later layers build on earlier ones only when their parameters are trained. Random ones build nothing.", 2: "A new layer starts with random numbers. The program can calculate with them, so there is no error." },
      hint: "What stands in the tables of a layer that nobody has trained?",
      then: ["More layers mean more random numbers. What a model can do is in the values of its parameters, and training sets them."],
    },
    {
      id: "exercise", kind: "show", title: "Each text is its own exercise",
      keep: "Hide the next token and let the model guess it. The text holds the right answer, so nobody writes answers.",
      beats: [
        { say: "The obvious way: people write questions with their right answers, and the model learns from these.\nBut so many numbers need very many examples. Who writes them all?", pic: "A person writes one question and its answer. Next to it stands a very tall, empty pile.", panel: scene("trText", 0) },
        { say: "Now take a sentence that somebody wrote anyway: “Your lamp will arrive on Monday.”\nShow the model only “Your”, and hide the rest.", pic: "The sentence with all words after “Your” covered.", panel: scene("trText", 1) },
        { say: "Take each word as one token here. The model gives each possible next token a probability.\nThen you look at the sentence: the next token is “lamp”.", pic: "A list of next tokens with probabilities. The cover moves off “lamp”.", panel: scene("trText", 2) },
        { say: "So **the text itself holds the right answer**.\nNow show “Your lamp”, and hide the rest. The right answer is “will”.", pic: "The sentence with “Your lamp” open. “will” is marked as the right answer.", panel: scene("trText", 3) },
        { say: "Go on like this, and one sentence of 6 words gives 5 exercises.\n**Nobody had to write an answer.**", pic: "Five lines under each other. Each shows one more word, and marks the next one as the answer.", panel: scene("trText", 4) },
        { say: "So any text will do: books, web pages, code.\nTraining a model to guess the next token in a huge amount of text is **[[pretraining|pretraining]]**.", pic: "A book, a web page and a file of code go into the model.", panel: scene("trText", 5) },
      ],
    },
    {
      id: "exercise-ask", kind: "choice",
      ask: "The training text says “The lamp costs 5 euros”, but it costs 15. The model sees “The lamp costs”. Which next token counts as right?",
      options: ["“15”, because training learns what is true", "Neither, because a wrong line teaches nothing", "“5”, as it stands in the text"], ok: 2,
      miss: { 0: "Nothing in the step knows the real price. It only compares with the text.", 1: "A wrong line is a lesson like any other. The model gets a loss and takes a step." },
      hint: "Where does the right answer come from?",
      then: ["The right answer is the token that stands there, true or not. So mistakes in the text are learned too."],
    },
    {
      id: "loss", kind: "show", title: "One number for a bad guess",
      keep: "The loss is one number for how bad a guess was. It is large when the right token got little probability.",
      beats: [
        { say: "Say at one position in a text, the model gave the right token 90%. At another, it gave it 2%.\nHow can a program say which guess was worse?", pic: "Two guesses next to each other. The right token has a long bar in one, and a very short bar in the other.", panel: scene("trLoss", 0) },
        { say: "It needs one number for each guess: small for a good guess, and large for a bad one.\nThis number is the **[[loss|loss]]**.", pic: "Under each guess stands a box for a number with the name “loss”.", panel: scene("trLoss", 1) },
        { say: `With 90% on the right token, the loss is ${lossAt(0.9)}. With 2%, it is ${lossAt(0.02)}.\nThe less probability the right token got, **the larger the loss**.`, pic: `The box under 90% holds ${lossAt(0.9)}. The box under 2% holds ${lossAt(0.02)}.`, panel: scene("trLoss", 2) },
        { say: "**Only the right token counts here.**\nIt does not matter which wrong tokens got the rest.", pic: "In both lists, only the row of the right token is lit.", panel: scene("trLoss", 3) },
        { say: "For a whole text, take the loss at each position, and then the mean.\nThis one number says how well the model guesses the text.", pic: "A line of text with a small loss under each token, and one mean number at its end.", panel: scene("trLoss", 4) },
        { say: "Compare two losses **only on the same text**, and with the same tokenizer.\nAnother text can be harder, and another tokenizer cuts it into other tokens.", pic: "Two losses that stand on two different texts, with a line that says they can’t be compared.", panel: scene("trLoss", 5) },
      ],
    },
    {
      id: "loss-ask", kind: "choice",
      ask: "The text says “refund”. Model A gives “return” 50% and “refund” 40%. Model B gives “refund” 30%, and all others less. Which has the smaller loss?",
      options: ["Model B, because its first choice is the right token", "Model A, because it gives “refund” more probability", "Both the same, because both lists hold “refund”"], ok: 1,
      miss: { 0: "The loss does not ask which token came first. It only looks at the probability of the right one.", 2: "Both hold it, with other probabilities. That sets the loss." },
      hint: "Which one number does the loss use?",
      then: ["40% is more than 30%, so model A has the smaller loss, even with “return” on top."],
    },
    {
      id: "change", kind: "show", title: "A training step",
      keep: "A training step changes each parameter that played a part, a little, so that the loss falls.",
      beats: [
        { say: "The loss says how bad one guess was. How do you make this guess better?\nChange the parameters a little, **so that this loss gets smaller**.", pic: "One guess with its loss. Arrows lead from the loss back to the parameters.", panel: scene("trStep", 0) },
        { say: `But which way? The computer can calculate that for each parameter that played a part in the guess.\nIn our transformer, that was ${moved} of them at the first step.`, pic: `Almost every number in the tables of the transformer has a small arrow, up or down.`, panel: scene("trStep", 1) },
        { say: "Move each of these a little that way. This is one **[[training-step|training step]]**.\nThen take the next guess, and do the same.", pic: "The numbers change a little, and the loss of the guess gets smaller.", panel: scene("trStep", 2) },
        { say: "How far does each parameter move? A number that you set decides that, the **[[learning-rate|learning rate]]**.\nKeep it small, because the step looks at this one guess only.", pic: "Arrows of two lengths, a short one and a long one. The short one is marked.", panel: scene("trStep", 3) },
        { say: "A large change can fit this guess perfectly, and ruin guesses for other text.\nSo training takes **many small steps**.", pic: "Two guesses. A large change makes one very good and the other much worse.", panel: scene("trStep", 4) },
        { say: `We trained our small transformer on about ${text} tokens of our own text, in ${count(lmEnd.step)} steps.\nEach step used a **[[batch|batch]]**: many guesses at once.`, pic: `A counter of steps that runs from 0 to ${count(lmEnd.step)}. Each step takes a stack of guesses.`, panel: scene("trStep", 5) },
        { say: `Its mean loss on this text **fell from ${one(lmStart.train)} to ${one(lmEnd.train)}**.\n${one(lmStart.train)} is a blind guess: each of its ${build.vocabulary} tokens gets the same probability.`, pic: `A curve of the loss over the steps, from ${one(lmStart.train)} down to ${one(lmEnd.train)}. The start is marked “blind guess”.`, panel: scene("trStep", 6) },
        { say: `A loss of ${one(lmEnd.train)} is like giving the right token about ${Math.round(Math.exp(-lmEnd.train) * 100)}% each time.\nSo it guesses this text much better than before.`, pic: `A bar for ${Math.round(Math.exp(-lmEnd.train) * 100)}% next to a very thin bar for a blind guess.`, panel: scene("trStep", 7) },
        { say: `Here is what it writes after all ${count(lmEnd.step)} steps, from the same “Your lamp”.\nIt makes no sense, because model and text are very small. But now you see words and lines.`, pic: `The start “Your lamp”, and after it what the model wrote after ${count(lmEnd.step)} steps: ${lm.last[0]!.slice("Your lamp".length, 90).replace(/\n/g, " ")}`, panel: scene("trStep", 8) },
      ],
    },
    {
      id: "change-ask", kind: "choice",
      ask: "One step raises the right token at one place from 10% to 60%. Is the model now better on your whole text?",
      options: ["You can’t tell from this, so measure the mean loss over the text", "Yes, as a smaller loss at one place means less loss everywhere", "No, because one step can’t change a probability by so much"], ok: 0,
      miss: { 1: "Other places use the same parameters. What helps here can hurt there.", 2: "A large change can move a probability a lot. The question is what else it moved." },
      hint: "The step looked at one guess only.",
      then: ["One place shows only what the step did there. The mean loss shows what it did to the whole text."],
    },
    {
      id: "heart", kind: "show", title: "Learned by heart?",
      keep: "Keep some text aside and never train on it. Its loss is the validation loss.",
      beats: [
        { say: "The loss falls, so the model gets better at this text. But is that what you want?\nYou want it to guess **text that it has never seen**.", pic: "The trained text, and next to it a new page with a question mark.", panel: scene("trHeart", 0) },
        { say: "Say a student learns the answers of old exams by heart.\nThe old exams go well, and a new one does not. A model could do the same.", pic: "Old exams with ticks, and a new exam with crosses.", panel: scene("trHeart", 1) },
        { say: "So keep some text aside, and never train on it.\nThe loss on it is the **[[validation-loss|validation loss]]**. The loss on the trained text is the training loss.", pic: "The pages in two piles. One trains the model, and one is kept aside. Each pile has its own loss.", panel: scene("trHeart", 2) },
        { say: "The kept text **must not stand in the training text** too, not even as a near copy.\nElse the model has seen the answers, and the validation loss looks better than it is.", pic: "A page in both piles, crossed out, and next to it a copy with one changed word.", panel: scene("trHeart", 3) },
        { say: "Try it with a much smaller model, a table. It has one row for each token, and one number for each possible next token.\nThe same training step changes these numbers.", pic: "A table. The row of “will” holds one number for each possible next token.", panel: scene("trHeart", 4) },
        { say: "Why a table? It trains in a second, and you will build it.\nIts numbers all start at 0, so at first **every token gets the same probability**.", pic: "The table full of zeros, and next to one row, bars of the same height.", panel: scene("trHeart", 5) },
        { say: `It trains on ${pages.pages} of Deskly’s help pages, and ${pages.kept.length} other pages are kept aside.\nOne time through all the training pages is an **[[epoch|epoch]]**.`, pic: `${pages.pages} pages that train, ${pages.kept.length} that are kept aside, and an arrow once around the first pile with the name “1 epoch”.`, panel: scene("trHeart", 6) },
        { say: `Here the vocabulary has ${pages.vocabulary} tokens, so a blind guess has a loss of ${one(pages.blind)}.\nThe ${one(build.blind)} from before was for ${build.vocabulary} tokens.`, pic: `Two blind guesses next to each other: ${pages.vocabulary} tokens with ${one(pages.blind)}, and ${build.vocabulary} tokens with ${one(build.blind)}.`, panel: scene("trHeart", 7) },
      ],
    },
    {
      id: "heart-guess", kind: "choice", guess: true,
      ask: `The model trains for ${last.epoch} epochs, and its training loss falls with each one. Where is the validation loss at the end?`,
      options: ["Close to the training loss, far below the start", "Above where it started, worse than a blind guess", "A little below the start, at its lowest point"], ok: 1, miss: {},
      hint: "The table only learns which token follows which on these pages. What does it do with other pages?",
      then: [`In our run, the training loss fell to ${one(last.train)}. The validation loss was lowest, ${one(best.kept)}, after ${best.epoch} epochs, and ${one(last.kept)} after ${last.epoch}.`, `We also tried ${little.length} choices of kept-aside pages, with ${pages.starts.length} starts each.`, `These ${runs} runs start with small random numbers, not zeros, and mix the text anew in each epoch. All of them ended above a blind guess.`],
    },
    {
      id: "over", kind: "show", title: "Overfitting",
      keep: "Overfitting: better on the trained text, worse on new text. Stop in time, or use more text.",
      beats: [
        { say: "So the model got better on the text that it saw, and worse on new text.\nThis is **[[overfitting|overfitting]]**.", pic: "Two curves over the epochs. The training loss falls all the way. The validation loss falls, then rises.", panel: scene("trOver", 0) },
        { say: "Why worse than a blind guess? The table grew sure of what follows what on its own pages.\nOn other pages it is often wrong, and a sure wrong guess has **a very large loss**.", pic: "One token with one tall bar for the next token. On a new page, another token follows, with a loss far above a blind guess.", panel: scene("trOver", 1) },
        { say: `The first repair is to stop in time. Keep the model from **the epoch with the lowest validation loss**.\nIn our run, that was epoch ${best.epoch}.`, pic: `The lowest point of the validation curve is marked: epoch ${best.epoch}.`, panel: scene("trOver", 2) },
        { say: "You chose that epoch by its validation loss, so this loss is a little too good.\nA third pile, the [[test-set|test set]], is used once at the end. Its loss is the honest one.", pic: "Three piles: training, validation and test set. The test set is opened once, at the end.", panel: scene("trOver", 3) },
        { say: "The second repair is more text.\nWe added our lessons about search to the training pages, and kept the same pages aside.", pic: "The training pile grows by a much larger pile of lessons. The kept-aside pile stays the same.", panel: scene("trOver", 4) },
        { say: `The lowest validation loss with the pages alone was ${range(build.more_text.few)}, and with the lessons too, ${range(build.more_text.many)}.\nThis ${range(build.more_text.few)} is not the ${one(best.kept)} from before: here the vocabulary has ${build.vocabulary} tokens.`, pic: `Two bars of the lowest validation loss: ${range(build.more_text.few)} with the pages alone, and ${range(build.more_text.many)} with the lessons added.`, panel: scene("trOver", 5) },
        { say: "So **watch both losses**.\nA falling training loss alone says nothing about new text.", pic: "The two curves again, both with their names.", panel: scene("trOver", 6) },
        { say: "Even a good validation loss does not mean that nothing was learned by heart. A model **can still repeat single passages**.\nSo secrets stay out of the training text.", pic: `The two losses of another model, our small transformer, on a lesson that was kept aside, over ${count(lmEnd.step)} steps. The validation loss, dashed, is lowest, ${two(lmBest)}, at step ${bestStep}, and then rises. Under them, a secret line that a model could write out again.`, panel: scene("trOver", 7) },
      ],
    },
    {
      id: "over-ask", kind: "choice",
      teach: ["Say your run saves the model four times, and stops after 20 epochs. This is its log."],
      panel: { p: "table", title: "Your run", head: ["Epochs", "2", "5", "10", "20"], rows: [["Training loss", "2.9", "2.4", "2.0", "1.7"], ["Validation loss", "3.4", "3.0", "2.8", "2.7"]] },
      ask: "What next?",
      options: ["Stop: validation is higher, so it overfits", "Train on for more epochs", "Go back to epoch 5, before the gap grew"], ok: 1,
      miss: { 0: "The validation loss is nearly always higher. Overfitting shows when it rises, and here it still falls.", 2: "Later models do better on new text: the validation loss fell to 2.7. A gap alone is no reason to go back." },
      hint: "Look at the direction of the validation loss, and not at its distance to the other one.",
      then: ["Both losses still fall, so the model still learns things that help on new text. Watch both, and stop when the validation loss rises."],
    },
    {
      id: "base", kind: "show", title: "What comes out: a base model",
      keep: "Pretraining gives a base model. It continues a text, and its pretraining text ends at its knowledge cut-off.",
      beats: [
        { say: "What do you have after a long pretraining? A **[[base-model|base model]]**.\nSo what does it do when you type a question?", pic: "The finished model, and a question typed to it.", panel: scene("trBase", 0) },
        { say: "It was trained for one thing: **to continue a text.**\nSo after “How do I return a lamp?” it can just as well write more questions.", pic: "Say the model continues the question with two more questions.", panel: scene("trBase", 1) },
        { say: "It does not yet answer like an assistant.\nMaking it one takes more training, on other text. This is post-training.", pic: "The base model, then a box for more training, then an assistant.", panel: scene("trBase", 2) },
        { say: "Its pretraining text was collected at some time, and then the collecting stopped.\nThat date is its **[[knowledge-cutoff|knowledge cut-off]]**.", pic: "A line of time. The pretraining text stops at one point, marked “knowledge cut-off”.", panel: scene("trBase", 3) },
        { say: "For the model Llama 3.1, the pretraining text **ends in December 2023**.\nWhat your shop changed last week is not in it.", pic: "The line of time with “December 2023” at the cut-off, and a new price list far behind it.", panel: scene("trBase", 4) },
        { say: "So for new facts you do what you know already.\nYou put them into the prompt.", pic: "The new price list goes into the prompt.", panel: scene("trBase", 5) },
      ],
    },
    {
      id: "base-ask", kind: "choice",
      ask: "A base model’s text ends in 2023. Deskly changed its return time in 2025. You ask for it, with no page. What do you expect?",
      options: ["It always says that it can’t know this", "It can write an old or usual time, and sound sure", "It writes the new time, as it learns from questions"], ok: 1,
      miss: { 0: "A base model writes likely tokens. An assistant may warn you, but don’t rely on it.", 2: "Asking is not training. The model is stateless, and its parameters stay as they are." },
      hint: "What does a model write when it never read the fact?",
      then: ["The new time is not in its text, so it can hallucinate one. Put the page into the prompt."],
    },
    {
      id: "whole", kind: "show", title: "From random numbers to a base model", wide: true,
      keep: "Guess the next token, take the loss, change the parameters a little, repeat, and check kept-aside text.",
      beats: [
        { say: "Follow one exercise through. The model starts with random parameters.\nThe training text gives it “Your lamp will”, and hides the next token.", pic: "The first of five boxes, the text, is marked: “Your lamp will ?”.", panel: scene("trWhole", 0) },
        { say: "The model gives each possible next token a probability.\nThe text says “arrive”, and the loss turns its probability into one number.", pic: "The boxes “probabilities” and “loss” are marked, and “the text says arrive” stands at “loss”.", panel: scene("trWhole", 1) },
        { say: "One training step changes the parameters that played a part, a little.\nThen comes the next place, very many times.", pic: "The box “step” is marked, and an arrow leads back to the text.", panel: scene("trWhole", 2) },
        { say: "With little text, or in fine-tuning, you stop when the validation loss rises.\nA large pretraining plans its steps before the start, and reads its text about once.", pic: "Two ways to stop, side by side: at a rising validation loss, or after a fixed number of steps.", panel: scene("trWhole", 3) },
        { say: "What comes out is a base model.\nAll that it learned came from these guesses, and its text ends at the cut-off.", pic: "The arrows end at the last box, the base model, which is marked.", panel: scene("trWhole", 4) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know how plain text trains a model: guess the next token, take the loss, change a little, and check new text.\nNext: why not just count, one step by hand, and a training loop that you write." },
    {
      id: "why", kind: "show", title: "Why not just count?",
      keep: "Counting works for one token before. With more tokens before, most groups in new text were never seen.",
      beats: [
        { say: "Training so many numbers is a lot of work. Is there a simpler way to guess the next token?\nCount. Go through your text, and count which token comes after which.", pic: "A table: each row is a token, and holds how often each next token came after it.", panel: scene("trCount", 0) },
        { say: "Say after “your”, you counted “order” 6 times and “lamp” 2 times.\nDivide each count by the total, 8: “order” gets 75%, and “lamp” 25%.", pic: "One row of the table: order 6, lamp 2, then the same as 75% and 25%.", panel: scene("trCount", 1) },
        { say: "It works. But **one token before is very little**.\nAfter “the”, a great many words can come.", pic: "The word “the”, with a long list of possible next words.", panel: scene("trCount", 2) },
        { say: "So look at more tokens before. Now the table needs a row for each group of tokens.\nHow many of these groups has your text ever shown?", pic: "The rows of the table now start with two and more tokens, and there are far more rows.", panel: scene("trCount", 3) },
        { say: `We kept one of our lessons aside, “Document parsing”, and counted the rest, about ${text} tokens.\nThen we looked at every position in the lesson.`, pic: `A pile of counted text, and the lesson “Document parsing” next to it, with one position marked.`, panel: scene("trCount", 4) },
        { say: `Take the token before a position, and the token that stands there.\nAt ${share(near)} of the positions, these two **never stand together** in the counted text.`, pic: `A bar: for ${share(near)} of the positions, the count is 0.`, panel: scene("trCount", 5) },
        { say: `Now take ${far.before} tokens before the position, and the one that stands there.\nFor ${share(far)} of the positions, the counted text never has this group.`, pic: `A second, much longer bar: ${share(far)}.`, panel: scene("trCount", 6) },
        { say: "Then the count is 0, so the probability is 0.\nThat means “impossible”, but the lesson shows that it happens.", pic: "A group of 4 tokens with its next token, the count 0 and the probability 0%. The same group stands in the lesson.", panel: scene("trCount", 7) },
      ],
    },
    {
      id: "share", kind: "show", title: "Better counting, and why it is not enough",
      keep: "Shorter groups make counting strong. A model with shared parameters can also learn from similar sentences.",
      beats: [
        { say: "People fixed this long ago. When a long group was never seen, use a shorter one instead.\nThis is called **[[back-off|back-off]]**.", pic: "A long group with the count 0, and a shorter group below it with a count.", panel: scene("trShare", 0) },
        { say: `We did something close: at each position, we mixed the counts of the long group and the shorter ones.\nWith up to 2 tokens before, the validation loss on “Document parsing” was ${one(build.backoff)}.`, pic: `Counts for 2 tokens, 1 token and no token before flow into one probability. Next to it: ${one(build.backoff)}.`, panel: scene("trShare", 1) },
        { say: "How much does each group count? More, when we saw it often, with few different next tokens.\nThe shorter groups get the rest, down to a blind guess. So **no token has the probability 0**.", pic: `One position, after “one of”. The groups of 2, 1 and 0 tokens before and a blind guess each get a part: ${mix.map((x) => percent(x)).join(", ")}.`, panel: scene("trShare", 2) },
        { say: `Counted this way, more tokens before **did not help**.\nA blind guess has ${one(build.blind)}, so counting learned a lot.`, pic: `Bars of the loss: blind guess ${one(build.blind)}, up to 2 tokens before ${one(build.backoff)}, and longer groups ${build.longer_backoff.map((r) => one(r.loss)).join(" and ")}.`, panel: scene("trShare", 3) },
        { say: `Our small transformer reaches ${one(lmBest)} on the same lesson, at its best.\nWith other settings it came to ${one(better)}.`, pic: `Two more bars: the small transformer ${one(lmBest)}, and with other settings ${one(better)}.`, panel: scene("trShare", 4) },
        { say: `A better way of counting reached ${one(build.kneser_ney)} in the same test.\nOn a text this small, **counting stayed ahead**.`, pic: `A last bar, better counting: ${one(build.kneser_ney)}, the shortest.`, panel: scene("trShare", 5) },
        { say: "Why then a model with parameters? Counting only knows the groups that it has seen.\nAnd **a new sentence is likely to differ** from all sentences in the training text.", pic: "A new sentence next to the training text. No line there is the same.", panel: scene("trShare", 6) },
        { say: "Bengio and others showed a way in 2003: parameters that all words share.\nSuch a model, they argue, also learns from similar sentences.", pic: "Two similar sentences use the same parameters.", panel: scene("trShare", 7) },
        { say: "In a transformer, “parcel” and “package” can get vectors that are near each other.\nSo what it learns about one **helps with the other**. A count table shares nothing, and neither does the table that you will build.", pic: "The vectors of “parcel” and “package” close together, and a count table with two separate rows.", panel: scene("trShare", 8) },
        { say: "Our text is far too small to show this.\nThe large language models that you use are models with shared parameters.", pic: "A small square for our text, next to an area that goes past the picture.", panel: scene("trShare", 9) },
      ],
    },
    {
      id: "byhand", kind: "show", title: "The loss, by hand",
      keep: "Cross-entropy loss = −ln of the probability of the right token. A blind guess among V tokens has ln V.",
      beats: [
        { say: "Now calculate a loss yourself. A logit is the raw score of one next token.\nSay the model gives “be” 2, “arrive” 1 and “ship” 0.", pic: "Three tokens with their logits 2, 1 and 0.", panel: scene("trHand", 0) },
        { say: `Softmax turns them into probabilities, as in the first lesson. It raises e, about 2.718, to each logit, and divides by the total.\nSo “be” gets ${percent(be)}, “arrive” ${percent(arrive)} and “ship” ${percent(ship)}.`, pic: `For each token its logit, e to the logit (${two(powerBe)}, ${two(powerArrive)} and 1), and that divided by ${two(hand.total)}: ${percent(be)}, ${percent(arrive)} and ${percent(ship)}.`, panel: scene("trHand", 1) },
        { say: `The text says “arrive”, and the model gave it ${percent(arrive)}, which is ${arrive.toFixed(3)}.\nThe loss is −ln ${arrive.toFixed(3)} = ${two(hand.loss)}.`, pic: `The row of “arrive” is lit. Next to it: loss = ${two(hand.loss)}.`, panel: scene("trHand", 2) },
        { say: `What is ln? It asks: e to which power gives this number? For ${arrive.toFixed(3)}, it is the power −${two(hand.loss)}.\nThe minus in front makes the loss positive.`, pic: `Two lines: e to the −${two(hand.loss)} is ${arrive.toFixed(3)}, so ln ${arrive.toFixed(3)} is −${two(hand.loss)}.`, panel: scene("trHand", 3) },
        { say: "Why not take 1 − p? Then even a very bad guess has **a loss of at most 1**.\nWith −ln p, 100% gives 0, 50% gives 0.69, and 1% gives 4.6.", pic: "Two curves: 1 − p stays under 1. −ln p is 0 at 100%, and climbs steeply towards 0%.", panel: scene("trHand", 4) },
        { say: "This is the **[[cross-entropy|cross-entropy loss]]**.\nIn short: loss = −ln p, where p is the probability of the right token.", pic: "The formula, with the numbers of “arrive” under it.", panel: scene("trHand", 5) },
        { say: "And a blind guess among V tokens? Each one has the probability 1 ÷ V.\nSo its loss is −ln(1 ÷ V), which is the same as ln V.", pic: "V bars of the same height, and the loss ln V.", panel: scene("trHand", 6) },
        { say: `People often report **[[perplexity|perplexity]]**, which is e to the loss. For a loss of ${one(lmBest)}, it is about ${Math.round(Math.exp(Number(one(lmBest))))}.\nThe model is as unsure as with a choice between ${Math.round(Math.exp(Number(one(lmBest))))} equally likely tokens.`, pic: `The loss ${one(lmBest)}, then e to ${one(lmBest)}, then ${Math.round(Math.exp(Number(one(lmBest))))} bars of the same height.`, panel: scene("trHand", 7) },
      ],
    },
    {
      id: "byhand-ask", kind: "number",
      teach: ["A new model starts with a loss of 6.9, and that is a blind guess."],
      ask: "About how many tokens does its vocabulary have?",
      value: 1000, tolerance: 50,
      hint: "For a blind guess, the loss is ln V. So V is e to the loss.",
      then: ["e to 6.9 is about 990, so it has about 1,000 tokens."],
    },
    {
      id: "nudge", kind: "show", title: "Which way should each logit go?",
      keep: "The gradient of a logit is its probability, minus 1 for the right token.",
      beats: [
        { say: `The loss is ${two(hand.loss)}, and you want it smaller. In a transformer, the parameters make the logits.\nFirst change the three logits themselves, to see which way each should go.`, pic: "The three logits, each with a small plus and minus, and the loss next to them.", panel: scene("trNudge", 0) },
        { say: `Raise the logit of “arrive” by 0.01, and calculate the loss again.\nIt falls by ${(-nudgeArrive).toFixed(4)}. So **this logit should go up**.`, pic: `The logit of “arrive” goes from 1 to 1.01, and the loss falls by ${(-nudgeArrive).toFixed(4)}.`, panel: scene("trNudge", 1) },
        { say: `Raise “be” by 0.01 instead: the loss rises by ${nudgeBe.toFixed(4)}. For “ship”, it rises by ${nudgeShip.toFixed(4)}.\nSo these two should go down.`, pic: `Two changes: “be” +${nudgeBe.toFixed(4)}, and “ship” +${nudgeShip.toFixed(4)}.`, panel: scene("trNudge", 2) },
        { say: `Divide each change of the loss by the 0.01 that you added.\nThat is the change for each 1: about ${two(nudgeArrive / 0.01).replace("-", "−")} for “arrive”, ${two(nudgeBe / 0.01)} for “be” and ${two(nudgeShip / 0.01)} for “ship”.`, pic: `A column of three numbers: ${two(nudgeBe / 0.01)}, ${two(nudgeArrive / 0.01).replace("-", "−")} and ${two(nudgeShip / 0.01)}.`, panel: scene("trNudge", 3) },
        { say: "Such a number is the **[[gradient|gradient]]** of the logit.\nIt says how fast the loss changes when this logit grows.", pic: "The column has the name “gradient”.", panel: scene("trNudge", 4) },
        { say: "Nobody has to try each logit. With softmax and this loss, there is a short way.\nThe gradient is **the probability, minus 1** for the right token.", pic: "A rule with two columns: probability, and wanted, which is 1 for “arrive” and 0 for the others.", panel: scene("trNudge", 5) },
        { say: `“Be”: ${three(gradientBe)} − 0. “Arrive”: ${arrive.toFixed(3)} − 1 = ${three(gradientArrive)}. “Ship”: ${three(gradientShip)} − 0.\nThis is almost what your small changes gave.`, pic: `The three gradients: ${three(gradientBe)}, ${three(gradientArrive)} and ${three(gradientShip)}.`, panel: scene("trNudge", 6) },
      ],
    },
    {
      id: "nudge-ask", kind: "number",
      teach: [`Take the same three logits, but now the text says “ship”. “Ship” still has the probability ${ship.toFixed(2)}.`],
      ask: "What is the gradient of the logit of “ship” now?",
      value: Number(two(ship - 1)), tolerance: 0.005,
      hint: "Its probability, minus what is wanted. Which token is wanted now?",
      then: [`${ship.toFixed(2)} − 1 = ${two(ship - 1).replace("-", "−")}. It is large and negative, so this logit must go up a lot.`],
    },
    {
      id: "onestep", kind: "show", title: "One step, by hand",
      keep: "New value = old value − learning rate × gradient. This is gradient descent.",
      beats: [
        { say: "A positive gradient means that the loss grows with the logit, so move the logit down.\nA negative one means: move it up. So **you go against the gradient**.", pic: "Next to each logit an arrow: down for “be” and “ship”, up for “arrive”.", panel: scene("trMove", 0) },
        { say: "How far? You multiply the gradient by a number that you choose, the [[learning-rate|learning rate]].\nTake 1, because it is easy to calculate.", pic: "“learning rate = 1” stands over the three arrows.", panel: scene("trMove", 1) },
        { say: `“Be”: 2 − 1 × ${three(gradientBe)} = ${three(newBe)}. “Arrive”: 1 − 1 × (${three(gradientArrive)}) = ${three(newArrive)}.\n“Ship”: 0 − 1 × ${three(gradientShip)} = ${three(newShip)}.`, pic: `A table: old logit, gradient and new logit: ${three(newBe)}, ${three(newArrive)} and ${three(newShip)}.`, panel: scene("trMove", 2) },
        { say: `Now softmax again: “arrive” has ${percent(rateOne.right)}, and before it had ${percent(arrive)}.\n**The loss fell from ${two(hand.loss)} to ${two(hand.new_loss)}.**`, pic: `The new probabilities, and the loss ${two(hand.loss)} → ${two(hand.new_loss)}.`, panel: scene("trMove", 3) },
        { say: "In short: new = old − learning rate × gradient.\nThis rule is **[[gradient-descent|gradient descent]]**: you go down the loss, one step at a time.", pic: "The formula, with the line of “arrive” under it.", panel: scene("trMove", 4) },
      ],
    },
    {
      id: "onestep-ask", kind: "number",
      teach: [`Take “arrive” again: its logit is 1, its gradient ${three(gradientArrive)}, and now the learning rate is 0.5.`],
      ask: "What is the new logit of “arrive”?",
      value: Number((1 - 0.5 * Number(gradientArrive.toFixed(3))).toFixed(4)), tolerance: 0.001,
      hint: "Old − learning rate × gradient. The gradient of “arrive” is negative.",
      then: [`1 − 0.5 × (${three(gradientArrive)}) = ${(1 - 0.5 * Number(gradientArrive.toFixed(3))).toFixed(4)}. Half the learning rate moves the logit half as far.`],
    },
    {
      id: "toolarge", kind: "show", title: "A learning rate that is too large",
      keep: "A large step can fit one guess almost perfectly, and ruin other guesses.",
      beats: [
        { say: `Rate 1 moved “arrive” from ${percent(arrive)} to ${percent(rateOne.right)}. A larger rate moves it further.\nWith rate ${rateTen.rate}, this one step gives it ${(rateTen.right * 100).toFixed(2)}%.`, pic: "Two bars for “arrive” after the step: with rate 1, and with rate 10, which is almost full.", panel: scene("trLarge", 0) },
        { say: "That looks like a very good step. But the same words can stand before other text.\nSay in another sentence, the next token after them is “be”.", pic: "Two sentences with the same start. One goes on with “arrive”, and one with “be”.", panel: scene("trLarge", 1) },
        { say: `The table uses the same three logits at both places.\nBefore the step, the loss at the other place was ${two(hand.other_loss)}.`, pic: `Both sentences point at the same three logits. Under “be”: loss ${two(hand.other_loss)}.`, panel: scene("trLarge", 2) },
      ],
    },
    {
      id: "toolarge-guess", kind: "choice", guess: true,
      ask: `After the step with learning rate ${rateTen.rate}, what is the loss where the text says “be”?`,
      options: [`About ${two(hand.other_loss)}, as before, because the step used the other sentence`, "About 1, a little worse than before", `About ${Math.round(rateTen.other_loss)}, many times worse than before`], ok: 2, miss: {},
      hint: "“Arrive” now has almost all of the probability. What is left for “be”?",
      then: [`It is ${one(rateTen.other_loss)}, and with rate 1 only ${two(rateOne.other_loss)}. “Arrive” took almost all of the probability.`, `We also trained the table for ${count(STEPS)} steps, each with one token and the token after it. Its validation loss on “Document parsing” was ${one(slow.end)} with rate ${slow.rate}, ${one(usual.end)} with ${usual.rate}, and ${one(fast.end)} with ${fast.rate} (blind guess: ${one(build.blind)}).`, `${one(usual.end)} is above counting’s ${one(build.backoff)}: only ${count(STEPS)} steps, and one token before. A small rate is slow, and a large one does damage: try some.`],
    },
    {
      id: "layers", kind: "show", title: "From logits to all parameters",
      keep: "Backpropagation gives each parameter its gradient, and a batch of guesses makes each step.",
      beats: [
        { say: "In the table, the logits are the parameters themselves.\nSo the step that you calculated changes them directly.", pic: "A table of logits, one row for each token. One row is lit.", panel: scene("trLayers", 0) },
        { say: "A transformer stores no logits. They come out of its layers, so a step **must change the parameters**.\nThen the logits come out different.", pic: "A transformer as a stack of layers, with the logits above it. The numbers in the layers are lit.", panel: scene("trLayers", 1) },
        { say: "So each parameter needs a gradient of its own.\n**[[backpropagation|Backpropagation]]** calculates them all, from the loss back through the layers.", pic: "Arrows run from the loss down, back through each layer of the transformer.", panel: scene("trLayers", 2) },
        { say: "Then each parameter moves by the same rule, or by a finer form of it:\nold − learning rate × gradient.", pic: "The transformer, and under it the rule for each layer.", panel: scene("trLayers", 3) },
        { say: "One guess alone pulls only its own way. That is why a step takes a whole batch.\nIt uses **the mean of their gradients**.", pic: "Several guesses with arrows in different ways, and one mean arrow.", panel: scene("trLayers", 4) },
        { say: `Where do these guesses come from? Each step of our small transformer cuts ${setting("BATCH")} windows from the text at random places, each ${setting("CONTEXT")} tokens long.\nEach place in a window is one guess. The model can **never look back further than its window**.`, pic: `The whole training text as one long bar, with the ${setting("BATCH")} short windows of one step cut out of it. Under it, the first places of one window, each with its guess.`, panel: scene("trLayers", 5) },
        { say: "In real work, you write none of this. PyTorch calculates the gradients.\nThe library Transformers from Hugging Face has a ready training loop.", pic: "Two names with their jobs: PyTorch for the gradients, and Transformers for the loop.", panel: scene("trLayers", 6) },
        { say: `And which learning rate? Our small transformer uses 0.003. With the table’s rate 1, its loss went above ${Math.floor(rateOneLoss / 100) * 100}.\nSo **start with the default** of your library or model card.`, pic: `Two loss curves of the transformer: with 0.003 it falls, and with rate 1 it jumps above ${Math.floor(rateOneLoss / 100) * 100}.`, panel: scene("trLayers", 7) },
      ],
    },
    {
      id: "size", kind: "show", title: "How large real pretraining is",
      keep: "Real pretraining uses trillions of tokens and thousands of chips. The loss and the steps stay the same idea.",
      beats: [
        { say: `Our small transformer learned from about ${text} tokens. DeepSeek-V3 was pretrained on 14.8 trillion, about ${times} million times as many.\nIt has ${big.parameters} parameters. For each token, it uses only about 37 billion of them.`, pic: `Two bars: ${text} tokens, and 14.8 trillion tokens. The first one can’t be seen.`, panel: scene("trSize", 0) },
        { say: `It ran on ${big.chips} H800 graphics processors, chips that do many multiplications at once, for less than two months.\nThe loop is the one you know: guess, loss, step.`, pic: `${big.chips} chips around the loop: guess, loss, step.`, panel: scene("trSize", 1) },
        { say: "Why so large? In 2020, OpenAI measured many models: with more parameters, more text and more calculation, the loss falls along a smooth curve.\nThis is a **[[scaling-law|scaling law]]**.", pic: "A smooth curve of the loss that falls as parameters, text and calculation grow. Each dot on it is one model.", panel: scene("trSize", 2) },
        { say: "But **parameters alone are not enough**. In 2022, DeepMind compared two models trained with the same amount of calculation.\nThe one with 70 billion parameters and 1.4 trillion tokens beat the one with 280 billion and 300 billion tokens.", pic: "Bars for two models. The one with 70 billion parameters and 1.4 trillion tokens is marked as the better one. The other has 280 billion parameters and 300 billion tokens.", panel: scene("trSize", 3) },
        { say: "So you **rarely pretrain a large model yourself**. You take a finished one.\nBut loss, steps and validation loss matter again when you fine-tune it.", pic: "A finished base model, and an arrow to fine-tuning, with its training loss and its validation loss to watch.", panel: scene("trSize", 4) },
      ],
    },
    {
      id: "build", kind: "build", title: "Build a training loop",
      keep: "You wrote the loss, the gradient, one step and the training loop.",
      task: [
        "`loss(logits, right)` gives −ln of the probability of the right token. `gradient(logits, right)` gives one gradient for each logit.",
        "`step(logits, gradients, rate)` gives the new logits. `train(table, pairs, rate)` takes one step for each pair, and returns the table.",
        "The table holds one row of logits for each token: its guess for the next token. Each pair is a token and the token after it.",
        `The run below takes ${count(STEPS)} steps of the ${count(build.pairs)} pairs. That is less than one epoch, so the table does not overfit yet.`,
      ],
      given: `import random, re
from math import exp, log

def softmax(logits):
    top = max(logits)
    powers = [exp(x - top) for x in logits]
    total = sum(powers)
    return [power / total for power in powers]

# The tokenizer of the lesson “Tokens and tokenization”. The text in tiny_text was cut with these merges.
def join(parts, pair):
    new, i = [], 0
    while i < len(parts):
        if i + 1 < len(parts) and parts[i] == pair[0] and parts[i + 1] == pair[1]:
            new.append(parts[i] + parts[i + 1])
            i = i + 2
        else:
            new.append(parts[i])
            i = i + 1
    return new

def encode(word, merges):
    parts = list(word)
    for pair in merges:
        parts = join(parts, pair)
    return parts

def token_ids(text):
    ids = {token: i for i, token in enumerate(tiny_text["vocab"])}
    found = []
    for word in re.findall(r" ?[A-Za-z]+| ?[0-9]+|[^A-Za-z0-9]", text):
        found += [ids[part] for part in encode(word, tiny_text["merges"]) if part in ids]
    return found

def new_table():
    size = len(tiny_text["vocab"])
    return [[0.0] * size for _ in range(size)]

def zeros(size):
    return [[0.0] * size for _ in range(size)]

def pairs_of(texts):
    """Each token with the token after it, never across two pages."""
    return [(now, after) for text in texts for now, after in zip(text, text[1:])]

def mixed(pairs, seed=1):
    pairs = list(pairs)
    random.Random(seed).shuffle(pairs)
    return pairs

def text_loss(table, pairs):
    """The mean loss over all pairs of a text. The table does not change."""
    rows, total = {}, 0.0
    for now, after in pairs:
        if now not in rows:
            top = max(table[now])
            rows[now] = top + log(sum(exp(x - top) for x in table[now]))
        total += rows[now] - table[now][after]
    return total / len(pairs)

def lowest(pairs):
    """The lowest mean loss that any such table can have on these pairs: the loss of their plain counts."""
    counts = {}
    for now, after in pairs:
        row = counts.setdefault(now, {})
        row[after] = row.get(after, 0) + 1
    return sum(-n * log(n / sum(row.values())) for row in counts.values() for n in row.values()) / len(pairs)

def write(table, start, number=30, seed=1):
    """The start of a text, and more tokens, each sampled by its probability."""
    rng = random.Random(seed)
    ids = token_ids(start)
    for _ in range(number):
        ids += rng.choices(range(len(table)), softmax(table[ids[-1]]))
    return "".join(tiny_text["vocab"][i] for i in ids)`,
      data: ["tiny_text"],
      parts: [
        {
          title: "The loss of one guess",
          say: "`logits` holds one logit for each token, and `right` is the position of the token that stands next in the text. `p` is the probability of this right token. The loss is large when `p` is small. What is the loss?",
          code: `def loss(logits, right):
    probs = softmax(logits)
    p = probs[right]
    return ___`,
          fill: ["-log(p)"],
          python: [
            { code: "def loss(logits, right):", means: "This starts a function, which takes two things." },
            { code: "p = probs[right]", means: "The entry of the list at position `right`. The first position is 0." },
            { code: "log(p)", means: "In Python, `log` is ln." },
          ],
          tests: [
            { call: "loss([2, 1, 0], 1)", want: "1.4076", near: 0.001, why: "The loss that you calculated by hand: the text says “arrive”" },
            { call: "loss([2, 1, 0], 0)", want: "0.4076", near: 0.001, why: "A better guess has a smaller loss: the text says “be”" },
            { call: "loss([0, 0, 0], 2)", want: "1.0986", near: 0.001, why: "A blind guess among 3 tokens: ln 3" },
          ],
          hint: "By hand, it was −ln of the probability of the right token.",
        },
        {
          title: "The gradient of each logit",
          say: "Each logit has one gradient. `p` is the probability of one token. `wanted` is 1 for the right token, and 0 for all others. What is the gradient of this token?",
          code: `def gradient(logits, right):
    probs = softmax(logits)
    gradients = []
    for token, p in enumerate(probs):
        wanted = 0
        if token == right:
            wanted = 1
        gradients.append(___)
    return gradients`,
          fill: ["p - wanted"],
          python: [
            { code: "for token, p in enumerate(probs):", means: "This goes through the list. `token` is the position, and `p` is the entry." },
            { code: "if token == right:", means: "The line under it runs only for the right token." },
            { code: "gradients.append(…)", means: "This adds one number at the end of the list." },
          ],
          tests: [
            { call: "gradient([2, 1, 0], 1)", want: "[0.665, -0.755, 0.09]", near: 0.001, why: "Your numbers by hand" },
            { call: "gradient([0, 0], 0)", want: "[-0.5, 0.5]", near: 0.001, why: "Two tokens with the same logit, and the first one is right" },
          ],
          hint: "It is the probability, and the right token has 1 taken off. `wanted` holds that 1.",
        },
        {
          title: "One step",
          say: "Now change the logits so that the loss falls. `g` is the gradient of one logit, and `rate` is the learning rate. What is the new logit?",
          code: `def step(logits, gradients, rate):
    new = []
    for logit, g in zip(logits, gradients):
        new.append(___)
    return new`,
          fill: ["logit - rate * g"],
          python: [
            { code: "for logit, g in zip(logits, gradients):", means: "This goes through both lists at the same time." },
          ],
          tests: [
            { call: "step([2, 1, 0], [0.665, -0.755, 0.09], 1)", want: "[1.335, 1.755, -0.09]", near: 0.001, why: "Your step by hand, with learning rate 1" },
            { call: "step([2, 1, 0], [0.665, -0.755, 0.09], 0.5)", want: "[1.6675, 1.3775, -0.045]", near: 0.001, why: "Half the learning rate moves half as far" },
            { call: "step([4, 4], [1, -1], 0)", want: "[4, 4]", near: 0.001, why: "A learning rate of 0 changes nothing" },
          ],
          hint: "New = old − learning rate × gradient.",
        },
        {
          title: "The training loop",
          say: "The table has one row of logits for each token: its guess for the next token. `pairs` holds each token of the text, `now`, with the token `after` it. One step uses one pair. In the tests, `train(zeros(3), [(0, 1)], 1)` has 3 tokens and one pair, token 0 followed by token 1. A `[1]` after it gives the row of token 1. Which row do you change, and which token is the right one?",
          code: `def train(table, pairs, rate):
    for now, after in pairs:
        logits = table[___]
        table[now] = step(logits, gradient(logits, ___), rate)
    return table`,
          fill: ["now", "after"],
          python: [
            { code: "for now, after in pairs:", means: "This goes through the pairs, and names both tokens of each pair." },
            { code: "table[now] = …", means: "This puts the new row into the table, in the place of the old one." },
          ],
          tests: [
            { call: "train(zeros(3), [(0, 1)], 1)[0]", want: "[-0.333, 0.667, -0.333]", near: 0.001, why: "One pair: the row of token 0 moves towards token 1" },
            { call: "train(zeros(3), [(0, 1)], 1)[1]", want: "[0.0, 0.0, 0.0]", near: 0.001, why: "All other rows stay as they were" },
            { call: "train(zeros(3), [(0, 1), (1, 2)], 1)[1]", want: "[-0.333, -0.333, 0.667]", near: 0.001, why: "Two pairs: the second one changes the row of token 1" },
            { call: "train(zeros(3), [(2, 0), (2, 0)], 1)[2]", want: "[1.0905, -0.5453, -0.5453]", near: 0.001, why: "The same pair twice: the second step starts from the result of the first" },
          ],
          hint: "The table guesses from the row of the token that is there now. The text says which token really came after it.",
        },
      ],
      play: `table = new_table()
pairs = mixed(pairs_of(tiny_text["pages"] + tiny_text["lessons"]))
kept = pairs_of(tiny_text["kept_lesson"])
print("pairs in the training text:", len(pairs), "| blind guess:", round(log(len(table)), 2))
print("validation loss before:", round(text_loss(table, kept), 2))
for done in range(0, ${STEPS}, ${STEPS / 4}):
    train(table, pairs[done:done + ${STEPS / 4}], 1)
    print("after", done + ${STEPS / 4}, "steps:", round(text_loss(table, kept), 2))
print("training loss now:", round(text_loss(table, pairs), 2), "| lowest that this kind of table can reach:", round(lowest(pairs), 2))
print(write(table, "Your lamp"))`,
      tries: {
        say: "Change what the model trains on, or where it starts.",
        lines: [
          { name: "Little text, epoch after epoch", code: `table = new_table()
pairs = mixed(pairs_of(tiny_text["pages"]))
kept = pairs_of(tiny_text["kept_pages"])
for epoch in range(1, 7):
    train(table, pairs, 1)
    if epoch in (1, 3, 6):
        print("epoch", epoch, "| training loss", round(text_loss(table, pairs), 2), "| validation loss", round(text_loss(table, kept), 2))` },
          { name: "Write from another start", code: `table = train(new_table(), mixed(pairs_of(tiny_text["pages"] + tiny_text["lessons"]))[:${STEPS}], 1)
for seed in [1, 2, 3]:
    print(write(table, "A customer", 20, seed))` },
          { name: "Before the training", code: `print(write(new_table(), "Your lamp"))` },
        ],
      },
      starter: `def loss(logits, right):
    # -ln of the probability of the right token
    return 0

def gradient(logits, right):
    # for each logit: its probability, minus 1 for the right token
    return []

def step(logits, gradients, rate):
    # each logit minus the learning rate times its gradient
    return logits

def train(table, pairs, rate):
    # one step for each pair, on the row of its first token. Return the table
    return table
`,
      tests: [
        { call: "loss([2, 1, 0], 1)", want: "1.4076", near: 0.001, why: "The loss of your guess by hand" },
        { call: "gradient([2, 1, 0], 1)", want: "[0.665, -0.755, 0.09]", near: 0.001, why: "The gradient of each logit" },
        { call: "step([2, 1, 0], [0.665, -0.755, 0.09], 0.5)", want: "[1.6675, 1.3775, -0.045]", near: 0.001, why: "The learning rate counts" },
        { call: "train(zeros(3), [(0, 1)], 1)", want: "[[-0.333, 0.667, -0.333], [0.0, 0.0, 0.0], [0.0, 0.0, 0.0]]", near: 0.001, why: "One pair changes one row" },
        { call: "train(zeros(3), [(2, 0), (2, 0)], 1)[2]", want: "[1.0905, -0.5453, -0.5453]", near: 0.001, why: "The right token is the one after" },
      ],
      hints: [
        "`loss` and `gradient` both start with `softmax(logits)`. `step` needs no softmax.",
        "`loss` is `-log` of one probability. The gradient is each probability, with 1 taken off for `right`.",
        "`train` goes through the pairs: take the row `table[now]`, and put `step` of it back, with the gradient for `after`.",
      ],
      solution: `def loss(logits, right):
    return -log(softmax(logits)[right])

def gradient(logits, right):
    gradients = softmax(logits)
    gradients[right] -= 1
    return gradients

def step(logits, gradients, rate):
    return [logit - rate * g for logit, g in zip(logits, gradients)]

def train(table, pairs, rate):
    for now, after in pairs:
        table[now] = step(table[now], gradient(table[now], after), rate)
    return table
`,
      then: [
        `On the kept-aside lesson, the validation loss falls from ${two(build.blind)} to ${two(usual.end)}, and the text is still nonsense. The table sees only one token before, and a transformer sees many.`,
        `On the training text, no table of this kind can get below ${two(build.floor)}: the plain counts of this text are already the best numbers that it can have. A loss below it would show a mistake in the code.`,
        `You took ${count(STEPS)} steps, less than one epoch of ${count(build.pairs)} pairs. So this table does not overfit yet, and its validation loss still falls.`,
      ],
      own: {
        say: "Here, the model is one table. On your own computer, you can train a small transformer on the same text. It is free, and nothing is sent away. It keeps a copy of the model with the lowest validation loss.",
        steps: [
          { say: "Install Python, and then PyTorch with the command pip install torch numpy.", links: [{ title: "Python", url: "https://www.python.org/downloads/" }, { title: "PyTorch", url: "https://pytorch.org/get-started/locally/" }] },
          { say: "Download the text of the build.", links: [{ title: "tiny_text.json", url: "/data/tiny_text.json" }] },
          { say: "Save this program as tiny_lm.py, next to the text.", code: { text: OWN_LM, name: "tiny_lm.py", python: true } },
          { say: "Run it with python3 tiny_lm.py. It needs no graphics card, and one to two minutes on a recent laptop." },
        ],
        then: `Watch the losses. In our runs, the validation loss was lowest near ${one(lmBest)} and then rose, while the training loss fell to ${one(lmEnd.train)}. It overfits too, so the program writes its text from the kept copy.`,
      },
    },
  ],
  links: [
    { title: "The spelled-out intro to language modeling: building makemore", from: "Andrej Karpathy", url: "https://www.youtube.com/watch?v=PaCmpygFfXo", type: "Video", level: "Medium", length: "2 hours", why: "The same table as your build, first by counting and then by training, on letters of names. It uses PyTorch.", part: "From 9:24 (counting), 50:14 (the loss) and 1:02:57 (training)", ask: "Why does the trained table end near the counts?" },
    { title: "Gradient descent, how neural networks learn", from: "3Blue1Brown", url: "https://www.3blue1brown.com/lessons/gradient-descent", type: "Article", level: "Easy", length: "15 min", why: "Pictures of the slope when there are very many parameters. Its example uses pictures of digits and another loss.", part: "From “How the Network Learns” on", ask: "What does the gradient say about which parameter matters most?" },
    { title: "Speech and Language Processing, chapter 7", from: "Jurafsky and Martin", url: "https://web.stanford.edu/~jurafsky/slp3/7.pdf", type: "Article", level: "Hard", length: "2 pages", why: "The formula of pretraining, written for a whole text.", part: "Section 7.7, “Pretraining Transformer LLMs”", ask: "How does one text give a loss at each position?" },
  ],
  sources: [
    { title: "The Llama 3 Herd of Models", from: "Grattafiori and others, Meta", url: "https://arxiv.org/abs/2407.21783", year: 2024, backs: "Pretraining is next-token prediction on a large text, measured on held-out text, and the text has a cut-off." },
    { title: "Speech and Language Processing, chapter 7", from: "Jurafsky and Martin", url: "https://web.stanford.edu/~jurafsky/slp3/7.pdf", year: 2026, backs: "Nobody labels the text, the loss uses the probability of the right next token, and training uses batches." },
    { title: "Machine Learning Glossary", from: "Google", url: "https://developers.google.com/machine-learning/glossary", year: 2026, backs: "Overfitting, more text as a repair, and the base model." },
    { title: "A Neural Probabilistic Language Model", from: "Bengio and others", url: "https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf", year: 2003, backs: "New sentences differ from training sentences, and shared parameters can learn from similar ones." },
    { title: "Memorization Without Overfitting", from: "Tirumala and others", url: "https://arxiv.org/abs/2205.10770", year: 2022, backs: "A model can learn parts of its text by heart before it overfits." },
    { title: "DeepSeek-V3 Technical Report", from: "DeepSeek-AI", url: "https://arxiv.org/abs/2412.19437", year: 2024, backs: "The tokens, parameters, chips and time of one real pretraining." },
  ],
};
