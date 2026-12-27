import tokens from "../../data/tokens.json";
import data from "../../data/training.json";
import type { Lesson } from "../types";
import { scene } from "./scene";
import { OWN_LM } from "./training-own";

const count = (x: number) => x.toLocaleString("en-US");
const one = (x: number) => x.toFixed(1);
const two = (x: number) => x.toFixed(2);
const three = (x: number) => x.toFixed(3).replace("-", "−");
const percent = (x: number) => `${(x * 100).toFixed(1)}%`;
const share = (row: { unseen: number; of: number }) => `${Math.round((row.unseen / row.of) * 100)}%`;
const range = (numbers: number[]) => {
  const [low, high] = [one(Math.min(...numbers)), one(Math.max(...numbers))];
  return low === high ? low : `${low} to ${high}`;
};

const { hand, build, little, transformer } = data;
const [lm] = transformer as [(typeof transformer)[number]];
const parameters = `${Math.round(lm.parameters / 1000)},000`;
const lmStart = lm.curve[0]!;
const lmEnd = lm.curve.at(-1)!;
const lmBest = Math.min(...lm.curve.map((row) => row.kept_lesson));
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
const [longer, usually] = build.longer as [(typeof build.longer)[number], (typeof build.longer)[number]];

export const lesson: Lesson = {
  id: "training", chapter: "internals", title: "How LLMs are trained", line: "How a model learns from plain text", minutes: 34, question: "training",
  see: "How plain text trains a model, how you notice that it only learned by heart, and what comes out at the end.",
  builds: "A training loop in Python: loss, gradient and step, on the text of this site.",
  steps: [
    {
      id: "noise", kind: "show", title: "A new model writes noise",
      keep: "A new model has random parameters, so it writes noise. Training must set them.",
      beats: [
        { say: "Say you build a new transformer, like the one in the last lesson. What can it write?\nIts parameters are the numbers that training sets, and now they are still random.", pic: "A transformer as a stack of layers. Every table in it is filled with random numbers.", panel: scene("trainingStart", 0) },
        { say: "We built a very small one, and gave it the start “Your lamp”.\nThis is what it wrote: letters and parts of words, with no sense.", pic: `The start “Your lamp”, and after it what the new model wrote: ${lm.before[0]!.slice("Your lamp".length, 50)}`, panel: scene("trainingStart", 1) },
        { say: `With other numbers, it could write good text. But even our tiny one has about ${parameters} parameters.\nNobody can type them in. So where do good numbers come from?`, pic: `The tables of numbers, with their count: about ${parameters}. A question mark stands over them.`, panel: scene("trainingStart", 2) },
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
        { say: "The obvious way: people write questions with their right answers, and the model learns from these.\nBut so many numbers need very many examples. Who writes them all?", pic: "A person writes one question and its answer. Next to it stands a very tall, empty pile.", panel: scene("trainingStart", 3) },
        { say: "Now take a sentence that somebody wrote anyway: “Your lamp will arrive on Monday.”\nShow the model only “Your”, and hide the rest.", pic: "The sentence with all words after “Your” covered.", panel: scene("trainingStart", 4) },
        { say: "Take each word as one token here. The model gives each possible next token a probability.\nThen you look at the sentence: the next token is “lamp”.", pic: "A list of next tokens with probabilities. The cover moves off “lamp”.", panel: scene("trainingStart", 5) },
        { say: "So the text itself holds the right answer.\nNow show “Your lamp”, and hide the rest. The right answer is “will”.", pic: "The sentence with “Your lamp” open. “will” is marked as the right answer.", panel: scene("trainingStart", 6) },
        { say: "Go on like this, and one sentence of 6 words gives 5 exercises.\nNobody had to write an answer.", pic: "Five lines under each other. Each shows one more word, and marks the next one as the answer.", panel: scene("trainingStart", 7) },
        { say: "So any text will do: books, web pages, code.\nTraining a model to guess the next token in a huge amount of text is [[pretraining|pretraining]].", pic: "A book, a web page and a file of code go into the model.", panel: scene("trainingStart", 8) },
      ],
    },
    {
      id: "exercise-ask", kind: "choice",
      ask: "A line in the training text says “Refunds take five days”. The model sees “Refunds take”. What counts as the right next token?",
      options: ["Any number of days that a shop could promise", "“days”, because the line is about how long it takes", "“five”, also when another number would make sense"], ok: 2,
      miss: { 0: "Training does not ask what could be true. It compares with the one token that stands there.", 1: "“days” comes later. The next token after “take” is “five”." },
      hint: "Where does the right answer come from?",
      then: ["The right answer is the token that stands there in the text. Training does not judge what else could be true."],
    },
    {
      id: "loss", kind: "show", title: "One number for a bad guess",
      keep: "The loss is one number for how bad a guess was. It is large when the right token got little probability.",
      beats: [
        { say: "Say at one place, the model gave the right token 90%. At another place, it gave it 2%.\nHow can a program say which guess was worse?", pic: "Two guesses next to each other. The right token has a long bar in one, and a very short bar in the other.", panel: scene("trainingStart", 9) },
        { say: "It needs one number for each guess: small for a good guess, and large for a bad one.\nThis number is the [[loss|loss]].", pic: "Under each guess stands a box for a number with the name “loss”.", panel: scene("trainingStart", 10) },
        { say: "With 90% on the right token, the loss is close to 0. With 2%, it is large.\nThe less probability the right token got, the larger the loss.", pic: "The box under 90% holds a small mark. The box under 2% holds a tall one.", panel: scene("trainingStart", 11) },
        { say: "Only the right token counts here.\nIt does not matter which wrong tokens got the rest.", pic: "In both lists, only the row of the right token is lit.", panel: scene("trainingStart", 12) },
        { say: "For a whole text, take the loss at each place, and then the mean.\nThis one number says how well the model guesses the text.", pic: "A line of text with a small loss under each place, and one mean number at its end.", panel: scene("trainingStart", 13) },
      ],
    },
    {
      id: "loss-ask", kind: "choice",
      ask: "The text says “refund”. Model A gives “return” 50% and “refund” 40%. Model B gives “refund” 30%, and every other token less. Which has the smaller loss here?",
      options: ["Model B, because its first choice is the right token", "Model A, because it gives “refund” more probability", "Both the same, because both lists hold “refund”"], ok: 1,
      miss: { 0: "The loss does not ask which token came first. It only looks at the probability of the right one.", 2: "Both lists hold it, but with another probability. That probability sets the loss." },
      hint: "Which one number does the loss use?",
      then: ["40% is more than 30%, so model A has the smaller loss at this place, also with “return” on top."],
    },
    {
      id: "change", kind: "show", title: "A training step",
      keep: "A training step changes each parameter that played a part, a little, so that the loss falls.",
      beats: [
        { say: "The loss says how bad one guess was. How do you make this guess better?\nChange the parameters a little, so that this loss gets smaller.", pic: "One guess with its loss. Arrows lead from the loss back to the parameters.", panel: scene("trainingStart", 14) },
        { say: "But which way? The computer can calculate that for each parameter that played a part:\ndoes the loss fall when this one goes up, or down?", pic: "A few parameters are lit. Each has an arrow up or down. The others stay grey.", panel: scene("trainingStart", 15) },
        { say: "Move each of these a little that way. This is one [[training-step|training step]].\nThen take the next guess, and do the same.", pic: "The lit numbers change a little, and the loss of the guess gets smaller.", panel: scene("trainingStart", 16) },
        { say: "Why only a little? The step looks at this one guess.\nA large change can fit it perfectly, and ruin guesses for other text.", pic: "Two guesses. A large change makes one very good and the other much worse.", panel: scene("trainingStart", 17) },
        { say: `So training needs many small steps. We trained our small transformer on about ${text} tokens of our own text, in ${count(lmEnd.step)} steps.\nEach step used many guesses at once.`, pic: `A counter of steps that runs from 0 to ${count(lmEnd.step)}.`, panel: scene("trainingStart", 18) },
        { say: `Its mean loss on this text fell from ${one(lmStart.train)} to ${one(lmEnd.train)}.\nSo it guesses the next token of this text much better than before.`, pic: `A curve of the loss over the steps, from ${one(lmStart.train)} down to ${one(lmEnd.train)}.`, panel: scene("trainingStart", 19) },
        { say: "And here is what it writes now, from the same “Your lamp”.\nIt still makes no sense, but now you see words and short lines.", pic: `The start “Your lamp”, and after it what the trained model wrote: ${lm.after[0]!.slice("Your lamp".length, 90).replace(/\n/g, " ")}`, panel: scene("trainingStart", 20) },
      ],
    },
    {
      id: "change-ask", kind: "choice",
      ask: "Before a step, the model gave the right token at one place 10%. After the step, it gives it 60%. Is the model now better on your whole text?",
      options: ["You can’t tell from this, so measure the mean loss over the text", "Yes, because a smaller loss at one place means a smaller loss everywhere", "No, because one step can’t change a probability by so much"], ok: 0,
      miss: { 1: "The same parameters serve other places too. A change that helps here can hurt there.", 2: "One step can change a probability a lot, when the change is large. The question is what else it changed." },
      hint: "The step looked at one guess only.",
      then: ["One place shows only what the step did there. The mean loss over the whole text shows what it did to the text."],
    },
    {
      id: "heart", kind: "show", title: "Learned by heart?",
      keep: "Keep some text aside and never train on it. Its loss is the validation loss.",
      beats: [
        { say: "The loss falls, so the model gets better at this text. But is that what you want?\nYou want it to guess text that it has never seen.", pic: "The trained text, and next to it a new page with a question mark.", panel: scene("trainingStart", 21) },
        { say: "Say a student learns the answers of old exams by heart.\nThe old exams go well, and a new one does not. A model could do the same.", pic: "Old exams with ticks, and a new exam with crosses.", panel: scene("trainingStart", 22) },
        { say: "So keep some text aside, and never train on it.\nThe loss on it is the [[validation-loss|validation loss]]. The loss on the trained text is the training loss.", pic: "The pages in two piles. One trains the model, and one is kept aside. Each pile has its own loss.", panel: scene("trainingStart", 23) },
        { say: "Try it with a much smaller model, a table.\nFor each token it holds its guess for the next one. So it sees only one token before.", pic: "In “Your lamp will”, only “will” is lit, and leads to the next token.", panel: scene("trainingStart", 24) },
        { say: `The table trains on ${pages.pages} of Deskly’s help pages, and ${pages.kept.length} other pages are kept aside.\nOne time through all the training pages is an [[epoch|epoch]].`, pic: `${pages.pages} pages that train, ${pages.kept.length} that are kept aside, and an arrow once around the first pile with the name “1 epoch”.`, panel: scene("trainingStart", 25) },
        { say: `At the start, it gives every token the same probability. This is a blind guess.\nIt has ${pages.vocabulary} tokens to choose from, and the loss of a blind guess is ${one(pages.blind)}.`, pic: `${pages.vocabulary} bars of the same height, and the loss ${one(pages.blind)}.`, panel: scene("trainingStart", 26) },
      ],
    },
    {
      id: "heart-guess", kind: "choice", guess: true,
      ask: `The model trains for ${last.epoch} epochs, and its training loss falls with each one. Where is the validation loss at the end?`,
      options: ["Close to the training loss, far below the start", "Above where it started, worse than a blind guess", "A little below the start, at its lowest point"], ok: 1, miss: {},
      hint: "The table only learns which token follows which on these pages. What does it do with other pages?",
      then: [`In our run, the training loss fell to ${one(last.train)}. The validation loss was lowest, ${one(best.kept)}, after ${best.epoch} epochs, and ${one(last.kept)} after ${last.epoch}.`, `We tried ${little.length} choices of kept-aside pages, with ${pages.starts.length} starts each. All ${runs} runs ended above a blind guess.`],
    },
    {
      id: "over", kind: "show", title: "Overfitting",
      keep: "Overfitting: better on the trained text, worse on new text. Stop in time, or use more text.",
      beats: [
        { say: "So the model got better on the text that it saw, and worse on new text.\nThis is [[overfitting|overfitting]].", pic: "Two curves over the epochs. The training loss falls all the way. The validation loss falls, then rises.", panel: scene("trainingStart", 27) },
        { say: "Why worse than a blind guess? The table grew sure of what follows what on its own pages.\nOn other pages it is often wrong, and a sure wrong guess has a very large loss.", pic: "One token with one tall bar for the next token. On a new page, another token follows.", panel: scene("trainingStart", 28) },
        { say: `The first repair is to stop in time. Keep the model from the epoch with the lowest validation loss.\nIn our run, that was epoch ${best.epoch}.`, pic: `The lowest point of the validation curve is marked: epoch ${best.epoch}.`, panel: scene("trainingStart", 29) },
        { say: "The second repair is more text.\nWe added our lessons about search to the training pages, and kept the same pages aside.", pic: "The training pile grows by a much larger pile of lessons. The kept-aside pile stays the same.", panel: scene("trainingStart", 30) },
        { say: `The lowest validation loss was now ${range(build.more_text.many)}, and without the lessons ${range(build.more_text.few)}.\nBoth now used one vocabulary of ${build.vocabulary} tokens, so these numbers differ a little from before.`, pic: `Two bars of the lowest validation loss: ${range(build.more_text.few)} with the pages alone, and ${range(build.more_text.many)} with the lessons added.`, panel: scene("trainingStart", 31) },
        { say: "So watch both losses.\nA falling training loss alone says nothing about new text.", pic: "The two curves again, both with their names.", panel: scene("trainingStart", 32) },
      ],
    },
    {
      id: "over-ask", kind: "choice",
      teach: ["Say your own training run saves the model at four places, and writes this log."],
      panel: { p: "table", title: "Your run", head: ["Epochs", "Training loss", "Validation loss"], rows: [["2", "2.9", "4.4"], ["5", "2.1", "4.1"], ["10", "1.6", "4.3"], ["20", "1.2", "4.9"]] },
      ask: "Which saved model do you keep?",
      options: ["The one after 20 epochs", "The one after 10 epochs", "The one after 5 epochs"], ok: 2,
      miss: { 0: "It has the lowest training loss, but it is the worst on new text.", 1: "Its validation loss is already rising again. An earlier one did better on new text." },
      hint: "Which column says how the model does on text that it never saw?",
      then: ["After 5 epochs the validation loss is lowest, 4.1. Later, only the training loss gets better."],
    },
    {
      id: "base", kind: "show", title: "What comes out: a base model",
      keep: "Pretraining gives a base model. It continues a text, and its pretraining text ends at its knowledge cut-off.",
      beats: [
        { say: "What do you have after a long pretraining? A [[base-model|base model]].\nSo what does it do when you type a question?", pic: "The finished model, and a question typed to it.", panel: scene("trainingStart", 33) },
        { say: "It was trained for one thing: to continue a text.\nSo after “How do I return a lamp?” it can just as well write more questions.", pic: "Say the model continues the question with two more questions.", panel: scene("trainingStart", 34) },
        { say: "It does not yet answer like an assistant.\nMaking it one takes more training, on other text.", pic: "The base model, then a box for more training, then an assistant.", panel: scene("trainingStart", 35) },
        { say: "Its pretraining text was collected at some time, and then the collecting stopped.\nThat date is its [[knowledge-cutoff|knowledge cut-off]].", pic: "A line of time. The pretraining text stops at one point, marked “knowledge cut-off”.", panel: scene("trainingStart", 36) },
        { say: "For the model Llama 3.1, the pretraining text ends in December 2023.\nWhat your shop changed last week is not in it.", pic: "The line of time with “December 2023” at the cut-off, and a new price list far behind it.", panel: scene("trainingStart", 37) },
        { say: "So for new facts you do what you know already.\nYou put them into the prompt.", pic: "The new price list goes into the prompt.", panel: scene("trainingStart", 38) },
      ],
    },
    {
      id: "base-ask", kind: "choice",
      ask: "A model’s pretraining text ends in December 2023. Deskly made its return time longer in 2025. You ask the model for it, with no page in the prompt. What do you expect?",
      options: ["It says that it can’t know, because its text ends before 2025", "It can give an old or a usual time, and sound sure", "It gives the new time, because it learns from each question"], ok: 1,
      miss: { 0: "A model writes likely tokens. Nothing makes it notice that a newer fact exists.", 2: "Asking is not training. The model is stateless, and its parameters stay as they are." },
      hint: "What does the model write when it never read the fact?",
      then: ["The new time is not in its text. So it can write an older or a common one, which is a hallucination. Put the page into the prompt."],
    },
    {
      id: "whole", kind: "show", title: "From random numbers to a base model", wide: true,
      keep: "Guess the next token, take the loss, change the parameters a little, repeat, and check kept-aside text.",
      beats: [
        { say: "Follow one exercise through. The model starts with random parameters.\nThe training text gives it “Your lamp will”, and hides the next token.", pic: "The first of five boxes, the text, is marked: “Your lamp will ?”.", panel: scene("trainingStart", 39) },
        { say: "The model gives each possible next token a probability.\nThe text says “arrive”, and the loss turns its probability into one number.", pic: "The boxes “probabilities” and “loss” are marked in turn.", panel: scene("trainingStart", 40) },
        { say: "One training step changes the parameters that played a part, a little.\nThen comes the next place, very many times.", pic: "The box “step” is marked, and an arrow leads back to the text.", panel: scene("trainingStart", 41) },
        { say: "From time to time, you measure the validation loss on the kept-aside text.\nWhen it stops falling, you stop.", pic: "A pile of kept-aside pages next to the circle, with its loss.", panel: scene("trainingStart", 42) },
        { say: "What comes out is a base model.\nAll that it learned came from these guesses, and its text ends at the cut-off.", pic: "An arrow leaves the circle to the finished base model.", panel: scene("trainingStart", 43) },
      ],
    },
    { id: "rest", kind: "rest", title: "You have the idea", say: "You know how plain text trains a model: guess the next token, take the loss, change a little, and check new text.\nNext: why not just count, one step by hand, and a training loop that you write." },
    {
      id: "why", kind: "show", title: "Why not just count?",
      keep: "Counting works for one token before. With more tokens before, most groups in new text were never seen.",
      beats: [
        { say: "Training so many numbers is a lot of work. Is there a simpler way to guess the next token?\nCount. Go through your text, and count which token comes after which.", pic: "A table: each row is a token, and holds how often each next token came after it.", panel: scene("trainingStart", 44) },
        { say: "Say after “your”, you counted “order” 6 times and “lamp” 2 times.\nDivide each count by the total, 8: “order” gets 75%, and “lamp” 25%.", pic: "One row of the table: order 6, lamp 2, then the same as 75% and 25%.", panel: scene("trainingStart", 45) },
        { say: "It works. But one token before is very little.\nAfter “the”, a great many words can come.", pic: "The word “the”, with a long list of possible next words.", panel: scene("trainingStart", 46) },
        { say: "So look at more tokens before. Now the table needs a row for each group of tokens.\nHow many of these groups has your text ever shown?", pic: "The rows of the table now start with two and more tokens, and there are far more rows.", panel: scene("trainingStart", 47) },
        { say: `We kept one of our lessons aside, “Document parsing”, and counted the rest, about ${text} tokens.\nThen we looked at every place in the lesson.`, pic: `A pile of counted text, and the lesson “Document parsing” next to it, with one place marked.`, panel: scene("trainingStart", 48) },
        { say: `Take the token before a place, and the token that stands there.\nAt ${share(near)} of the places, these two never stand together in the counted text.`, pic: `A bar: for ${share(near)} of the places, the count is 0.`, panel: scene("trainingStart", 49) },
        { say: `Now take ${far.before} tokens before the place, and the one that stands there.\nFor ${share(far)} of the places, the counted text never has this group.`, pic: `A second, much longer bar: ${share(far)}.`, panel: scene("trainingStart", 50) },
        { say: "Then the count is 0, so the probability is 0.\nThat means “impossible”, but the lesson shows that it happens.", pic: "A row with the count 0 and the probability 0%, next to the same group in the lesson, with a cross.", panel: scene("trainingStart", 51) },
      ],
    },
    {
      id: "share", kind: "show", title: "Better counting, and why it is not enough",
      keep: "Back-off makes counting strong. A model with shared parameters can also learn from similar sentences.",
      beats: [
        { say: "People fixed this long ago. When a long group was never seen, you fall back to a shorter one.\nThis is [[back-off|back-off]].", pic: "A long group with the count 0, then a shorter group below it with a count.", panel: scene("trainingStart", 52) },
        { say: `We counted like this, with up to 2 tokens before. On the lesson “Document parsing”, the validation loss is ${one(build.backoff)}.\nMore tokens before did not lower it, and a blind guess has ${one(build.blind)}.`, pic: `Two bars: blind guess ${one(build.blind)}, and counting with back-off ${one(build.backoff)}.`, panel: scene("trainingStart", 53) },
        { say: `Our small transformer reaches ${one(lmBest)} on the same lesson, at its best.\nSo on a text this small, counting wins.`, pic: `A third bar, the small transformer: ${one(lmBest)}, a little longer than the bar of counting.`, panel: scene("trainingStart", 54) },
        { say: "Why then a model with parameters? Counting only knows the groups that it has seen.\nAnd a new sentence is likely to differ from all sentences in the training text.", pic: "A new sentence next to the training text. No line there is the same.", panel: scene("trainingStart", 55) },
        { say: "Bengio and others showed a way in 2003: parameters that all words share.\nSuch a model, they argue, also learns from similar sentences.", pic: "Two similar sentences use the same parameters.", panel: scene("trainingStart", 56) },
        { say: "Say it read “The parcel is late”. That can help it with “The package is late”.\nA count table has one row for each, and they share nothing.", pic: "A table with two separate rows, and a model in which both sentences meet.", panel: scene("trainingStart", 57) },
        { say: "Our text is far too small to show this.\nThe large language models that you use are models with shared parameters.", pic: "A small pile of our text next to a huge one.", panel: scene("trainingStart", 58) },
      ],
    },
    {
      id: "byhand", kind: "show", title: "The loss, by hand",
      keep: "Cross-entropy loss = −ln of the probability of the right token. A blind guess among V tokens has ln V.",
      beats: [
        { say: "Now calculate a loss yourself. A logit is the raw score of one next token.\nSay the model gives “be” 2, “arrive” 1 and “ship” 0.", pic: "Three tokens with their logits 2, 1 and 0.", panel: scene("trainingStart", 59) },
        { say: `Softmax turns logits into probabilities. First it raises e, about 2.718, to each logit.\nThat gives ${two(powerBe)}, ${two(powerArrive)} and 1.`, pic: `Under each logit: ${two(powerBe)}, ${two(powerArrive)} and 1.`, panel: scene("trainingStart", 60) },
        { say: `Then it divides each by their total, ${two(hand.total)}.\nSo “be” gets ${percent(be)}, “arrive” ${percent(arrive)} and “ship” ${percent(ship)}.`, pic: `Three probabilities: ${percent(be)}, ${percent(arrive)} and ${percent(ship)}.`, panel: scene("trainingStart", 61) },
        { say: `The text says “arrive”, and the model gave it ${percent(arrive)}, which is ${arrive.toFixed(3)}.\nThe loss is −ln ${arrive.toFixed(3)} = ${two(hand.loss)}.`, pic: `The row of “arrive” is lit. Next to it: loss = ${two(hand.loss)}.`, panel: scene("trainingStart", 62) },
        { say: `What is ln? It asks: e to which power gives this number? For ${arrive.toFixed(3)}, it is the power −${two(hand.loss)}.\nThe minus in front makes the loss positive.`, pic: `Two lines: e to the −${two(hand.loss)} is ${arrive.toFixed(3)}, so ln ${arrive.toFixed(3)} is −${two(hand.loss)}.`, panel: scene("trainingStart", 63) },
        { say: "Why not take 1 − p? Then even a very bad guess costs at most 1.\nWith −ln p, 100% costs 0, 50% costs 0.69, and 1% costs 4.6.", pic: "Two curves: 1 − p stays under 1. −ln p is 0 at 100%, and climbs steeply towards 0%.", panel: scene("trainingStart", 64) },
        { say: "This is the [[cross-entropy|cross-entropy loss]].\nIn short: loss = −ln p, where p is the probability of the right token.", pic: "The formula, with the numbers of “arrive” under it.", panel: scene("trainingStart", 65) },
        { say: "And a blind guess among V tokens? Each one has the probability 1 ÷ V.\nSo its loss is −ln(1 ÷ V), which is the same as ln V.", pic: "V bars of the same height, and the loss ln V.", panel: scene("trainingStart", 66) },
      ],
    },
    {
      id: "byhand-ask", kind: "number",
      teach: [`The vocabulary of the small model in the lesson on tokens has ${count(tokens.vocabulary.qwen.entries)} entries.`],
      ask: "What is the loss of a blind guess among all of them?",
      value: Number(two(Math.log(tokens.vocabulary.qwen.entries))), tolerance: 0.02,
      hint: "It is ln V. A calculator has a key with the name ln.",
      then: [`ln ${count(tokens.vocabulary.qwen.entries)} = ${two(Math.log(tokens.vocabulary.qwen.entries))}. With ${build.vocabulary} tokens it is ${two(build.blind)}. The loss of our new transformer started there, at ${one(lmStart.train)}: before training, its guess is almost blind.`],
    },
    {
      id: "nudge", kind: "show", title: "Which way should each logit go?",
      keep: "The gradient of a logit is its probability, minus 1 for the right token.",
      beats: [
        { say: `The loss is ${two(hand.loss)}, and you want it smaller. In a transformer, the parameters make the logits.\nFirst change the three logits themselves, to see which way each should go.`, pic: "The three logits, each with a small plus and minus, and the loss next to them.", panel: scene("trainingStart", 67) },
        { say: `Raise the logit of “arrive” by 0.01, and calculate the loss again.\nIt falls by ${(-nudgeArrive).toFixed(4)}. So this logit should go up.`, pic: `The logit of “arrive” goes from 1 to 1.01, and the loss falls by ${(-nudgeArrive).toFixed(4)}.`, panel: scene("trainingStart", 68) },
        { say: `Raise “be” by 0.01 instead: the loss rises by ${nudgeBe.toFixed(4)}. For “ship”, it rises by ${nudgeShip.toFixed(4)}.\nSo these two should go down.`, pic: `Two changes: “be” +${nudgeBe.toFixed(4)}, and “ship” +${nudgeShip.toFixed(4)}.`, panel: scene("trainingStart", 69) },
        { say: `Divide each change of the loss by the 0.01 that you added.\nThat is the change for each 1: about ${two(nudgeArrive / 0.01).replace("-", "−")} for “arrive”, ${two(nudgeBe / 0.01)} for “be” and ${two(nudgeShip / 0.01)} for “ship”.`, pic: `A column of three numbers: ${two(nudgeBe / 0.01)}, ${two(nudgeArrive / 0.01).replace("-", "−")} and ${two(nudgeShip / 0.01)}.`, panel: scene("trainingStart", 70) },
        { say: "Such a number is the [[gradient|gradient]] of the logit.\nIt says how fast the loss changes when this logit grows.", pic: "The column has the name “gradient”.", panel: scene("trainingStart", 71) },
        { say: "Nobody has to try each logit. With softmax and this loss, there is a short way.\nThe gradient is the probability, minus 1 for the right token.", pic: "A rule with two columns: probability, and wanted, which is 1 for “arrive” and 0 for the others.", panel: scene("trainingStart", 72) },
        { say: `“Be”: ${three(gradientBe)} − 0. “Arrive”: ${arrive.toFixed(3)} − 1 = ${three(gradientArrive)}. “Ship”: ${three(gradientShip)} − 0.\nThis is almost what your small changes gave.`, pic: `The three gradients: ${three(gradientBe)}, ${three(gradientArrive)} and ${three(gradientShip)}.`, panel: scene("trainingStart", 73) },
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
        { say: "A positive gradient means that the loss grows with the logit, so move the logit down.\nA negative one means: move it up. So you go against the gradient.", pic: "Next to each logit an arrow: down for “be” and “ship”, up for “arrive”.", panel: scene("trainingStart", 74) },
        { say: "How far? You multiply the gradient by a number that you choose, the [[learning-rate|learning rate]].\nTake 1, because it is easy to calculate.", pic: "“learning rate = 1” stands over the three arrows.", panel: scene("trainingStart", 75) },
        { say: `“Be”: 2 − 1 × ${three(gradientBe)} = ${three(newBe)}. “Arrive”: 1 − 1 × (${three(gradientArrive)}) = ${three(newArrive)}.\n“Ship”: 0 − 1 × ${three(gradientShip)} = ${three(newShip)}.`, pic: `A table: old logit, gradient and new logit: ${three(newBe)}, ${three(newArrive)} and ${three(newShip)}.`, panel: scene("trainingStart", 76) },
        { say: `Now softmax again: “arrive” has ${percent(rateOne.right)}, and before it had ${percent(arrive)}.\nThe loss fell from ${two(hand.loss)} to ${two(hand.new_loss)}.`, pic: `The new probabilities, and the loss ${two(hand.loss)} → ${two(hand.new_loss)}.`, panel: scene("trainingStart", 77) },
        { say: "In short: new = old − learning rate × gradient.\nThis rule is [[gradient-descent|gradient descent]]: you go down the loss, one step at a time.", pic: "The formula, with the line of “arrive” under it.", panel: scene("trainingStart", 78) },
      ],
    },
    {
      id: "onestep-ask", kind: "number",
      teach: ["Take the same three logits and gradients, and the learning rate 0.5."],
      ask: "What is the new logit of “arrive”?",
      value: Number((1 - 0.5 * Number(gradientArrive.toFixed(3))).toFixed(4)), tolerance: 0.001,
      hint: "Old − learning rate × gradient. The gradient of “arrive” is negative.",
      then: [`1 − 0.5 × (${three(gradientArrive)}) = ${(1 - 0.5 * Number(gradientArrive.toFixed(3))).toFixed(4)}. Half the learning rate moves the logit half as far.`],
    },
    {
      id: "toolarge", kind: "show", title: "A learning rate that is too large",
      keep: "A large step can fit one guess almost perfectly, and ruin other guesses.",
      beats: [
        { say: `Rate 1 moved “arrive” from ${percent(arrive)} to ${percent(rateOne.right)}. A larger rate moves it further.\nWith rate ${rateTen.rate}, this one step gives it ${(rateTen.right * 100).toFixed(2)}%.`, pic: "Two bars for “arrive” after the step: with rate 1, and with rate 10, which is almost full.", panel: scene("trainingStart", 79) },
        { say: "That looks like a very good step. But the same words can stand before other text.\nSay in another sentence, the next token after them is “be”.", pic: "Two sentences with the same start. One goes on with “arrive”, and one with “be”.", panel: scene("trainingStart", 80) },
        { say: `The table uses the same three logits at both places.\nBefore the step, the loss at the other place was ${two(hand.other_loss)}.`, pic: `Both sentences point at the same three logits. Under “be”: loss ${two(hand.other_loss)}.`, panel: scene("trainingStart", 81) },
      ],
    },
    {
      id: "toolarge-guess", kind: "choice", guess: true,
      ask: `After the step with learning rate ${rateTen.rate}, what is the loss where the text says “be”?`,
      options: [`About ${two(hand.other_loss)}, as before, because the step used the other sentence`, "About 1, a little worse than before", `About ${Math.round(rateTen.other_loss)}, many times worse than before`], ok: 2, miss: {},
      hint: "“Arrive” now has almost all of the probability. What is left for “be”?",
      then: [`It is ${one(rateTen.other_loss)}. With rate 1 it is ${two(rateOne.other_loss)}. “Arrive” took almost all of the probability, so “be” has almost none.`, `We also trained the table for ${count(STEPS)} steps with each rate. On the kept-aside lesson, the validation loss ended at ${one(slow.end)} with rate ${slow.rate}, ${one(usual.end)} with rate ${usual.rate}, and ${one(fast.end)} with rate ${fast.rate}. A blind guess has ${one(build.blind)}.`, `Too small is slow, and too large does damage. Rate 1 is easy to calculate, and not the best. Over ${longer.epochs} epochs of the same text, so far more steps, rate 0.3 reached ${two(longer.lowest)} at its lowest, and rate 1 ${two(usually.lowest)}.`],
    },
    {
      id: "layers", kind: "show", title: "From logits to all parameters",
      keep: "Backpropagation gives each parameter its gradient, and a batch of guesses makes each step.",
      beats: [
        { say: "In the table, the logits are the parameters themselves.\nSo the step that you calculated changes them directly.", pic: "A table of logits, one row for each token. One row is lit.", panel: scene("trainingStart", 82) },
        { say: "A transformer stores no logits. They come out of its layers, so a step must change the parameters.\nThen the logits come out different.", pic: "A stack of layers with the logits at its end. The numbers in the layers are lit.", panel: scene("trainingStart", 83) },
        { say: "So each parameter needs a gradient of its own.\n[[backpropagation|Backpropagation]] calculates them all, from the loss back through the layers.", pic: "An arrow runs from the loss back through each layer.", panel: scene("trainingStart", 84) },
        { say: "Then each parameter moves by the same rule, or by a finer form of it:\nold − learning rate × gradient.", pic: "The rule next to one parameter in one layer.", panel: scene("trainingStart", 85) },
        { say: "One guess alone pulls only its own way. So real training takes many guesses at once, a [[batch|batch]].\nThe step uses the mean of their gradients.", pic: "Several guesses with arrows in different ways, and one mean arrow.", panel: scene("trainingStart", 86) },
        { say: "In real work, you write none of this. PyTorch calculates the gradients.\nThe library Transformers from Hugging Face has a ready training loop.", pic: "Two names with their jobs: PyTorch for the gradients, and Transformers for the loop.", panel: scene("trainingStart", 87) },
      ],
    },
    {
      id: "size", kind: "show", title: "How large real pretraining is",
      keep: "Real pretraining uses trillions of tokens and thousands of chips. The loss and the steps stay the same idea.",
      beats: [
        { say: `The table that you build learns from about ${text} tokens. One real model, DeepSeek-V3, was pretrained on 14.8 trillion.\nThat is about ${times} million times as many.`, pic: `Two bars: ${text} tokens, and 14.8 trillion tokens. The first one can’t be seen.`, panel: scene("trainingStart", 88) },
        { say: `That model has ${big.parameters} parameters.\nOur small transformer has about ${parameters}.`, pic: "The two numbers of parameters next to each other.", panel: scene("trainingStart", 89) },
        { say: `Its pretraining ran on ${big.chips} H800 graphics processors, chips that do many multiplications at once.\nIt took less than two months.`, pic: `${big.chips} chips, and a calendar with two months.`, panel: scene("trainingStart", 90) },
        { say: "So you rarely pretrain a large model yourself. You take one that is pretrained already.\nBut loss, steps and validation loss matter again when you fine-tune one.", pic: "A finished base model, and an arrow to fine-tuning with a loss curve.", panel: scene("trainingStart", 91) },
      ],
    },
    {
      id: "build", kind: "build", title: "Build a training loop",
      keep: "You wrote the loss, the gradient, one step and the training loop.",
      task: [
        "`loss(logits, right)` gives −ln of the probability of the right token. `gradient(logits, right)` gives one gradient for each logit.",
        "`step(logits, gradients, rate)` gives the new logits. `train(table, pairs, rate)` takes one step for each pair, and returns the table.",
        "The table holds one row of logits for each token: its guess for the next token. Each pair is a token and the token after it.",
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
          say: "The table has one row of logits for each token: its guess for the next token. `pairs` holds each token of the text, `now`, with the token `after` it. One step uses one pair. Which row do you change, and which token is the right one?",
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
        `On the training text, no table of this kind can get below ${two(build.floor)}, the loss of the plain counts. Yours stays above it, as it must. A loss below it would show a mistake in the code.`,
      ],
      own: {
        say: "Here, the model is one table. On your own computer, you can train a small transformer on the same text. It is free, and nothing is sent away.",
        steps: [
          { say: "Install Python, and then PyTorch with the command pip install torch numpy.", links: [{ title: "Python", url: "https://www.python.org/downloads/" }, { title: "PyTorch", url: "https://pytorch.org/get-started/locally/" }] },
          { say: "Download the text of the build.", links: [{ title: "tiny_text.json", url: "/data/tiny_text.json" }] },
          { say: "Save this program as tiny_lm.py, next to the text.", code: { text: OWN_LM, name: "tiny_lm.py", python: true } },
          { say: "Run it with python3 tiny_lm.py. It needs no graphics card, and about a minute on a recent laptop." },
        ],
        then: `Watch the two losses. In our runs, the validation loss was lowest near ${one(lmBest)} and then rose, while the training loss fell to ${one(lmEnd.train)}. It overfits too.`,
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
    { title: "Speech and Language Processing, chapter 4", from: "Jurafsky and Martin", url: "https://web.stanford.edu/~jurafsky/slp3/4.pdf", year: 2026, backs: "A step goes against the gradient, a learning rate can be too large, and you stop when the held-out loss rises." },
    { title: "Machine Learning Glossary", from: "Google", url: "https://developers.google.com/machine-learning/glossary", year: 2026, backs: "Overfitting, more text as a repair, and the base model." },
    { title: "A Neural Probabilistic Language Model", from: "Bengio and others", url: "https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf", year: 2003, backs: "New sentences differ from training sentences, and shared parameters can learn from similar ones." },
    { title: "DeepSeek-V3 Technical Report", from: "DeepSeek-AI", url: "https://arxiv.org/abs/2412.19437", year: 2024, backs: "The tokens, parameters, chips and time of one real pretraining." },
  ],
};
