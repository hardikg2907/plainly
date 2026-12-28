import data from "../../data/tune.json";
import { BAR, OURS } from "../../lesson/scenes/choose.data";
import type { Lesson } from "../types";
import { scene } from "./scene";

const { base, sizes, tokens, safetyFound, withWords, missed, two, second, wrongLabels, leak, long, furniture, newList, facts, adapter, seconds } = data;
const { count: TESTED, safety: SAFETY } = data;
/** The time of one training run, to the nearest ten seconds. */
const TRAINED = Math.round(seconds[0]! / 10) * 10;
const n = (x: number) => x.toLocaleString("en-US");
/** "a, b and c" */
const listed = (items: (string | number)[]) => `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
const signed = (x: number) => (x < 0 ? `−${-x}` : `+${x}`);
/** How often a run saw each example of a pile of this size. */
const passes = (size: number) => (data.steps * data.batch) / size;
const times = (n: number) => (n === 2 ? "twice" : `${n} times`);
const pairs = (runs: number[][]) => listed(runs.map(([clean, leaked]) => `${clean} → ${leaked}`));
const range = (items: number[]) => [Math.min(...items), Math.max(...items)] as const;
const TUNED = sizes.at(-1)!;
const at = (size: number) => sizes.find((s) => s.n === size)!;
const SHARE = adapter.trained / adapter.model;
const MB = Math.round(adapter.bytes / 1e6);
const GB = (adapter.modelBytes / 1e9).toFixed(1);
const [leakLow, leakHigh] = range(leak["100"].total.map(([before, after]) => after! - before!));
const gained = leak["400"].copied.map(([clean, leaked]) => leaked! - clean!);
const moved = leak["400"].total.map(([clean, leaked]) => leaked! - clean!);
const [factLow, factHigh] = range(facts.right.slice(1));
const lossAt = (step: number) => long.loss.find((p) => p[0] === step)![1]!.toFixed(2);
const [shortLow, shortHigh] = range(facts.words.slice(1).map(Math.round));
const [labelLow, labelHigh] = range(wrongLabels.right.map((right, i) => TUNED.right[i]! - right));
/** The seeds of one size that differ the most. */
const WIDE = at(50);
const [wideLow, wideHigh] = range(WIDE.right);
const gap = Math.max(...sizes.map((s) => Math.max(...s.right) - Math.min(...s.right)));
/** A large table and the rank by hand. The sizes are an example. */
const HAND = { rows: 1000, columns: 1000, rank: 8 };
const whole = HAND.rows * HAND.columns;
const thin = HAND.rows * HAND.rank + HAND.rank * HAND.columns;

/** The same job with PEFT and TRL, with their default settings where we name none. */
const REAL = {
  examples: `from datasets import Dataset
from peft import LoraConfig
from trl import SFTConfig, SFTTrainer

def example(team, text):
    return {"prompt": [{"role": "system", "content": PROMPT},
                       {"role": "user", "content": text}],
            "completion": [{"role": "assistant", "content": team}],
            "chat_template_kwargs": {"enable_thinking": False}}

train = Dataset.from_list([example(*row) for row in training])
val = Dataset.from_list([example(*row) for row in validation])`,
  tables: `lora = LoraConfig(r=8, lora_alpha=16, task_type="CAUSAL_LM",
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj",
                    "gate_proj", "up_proj", "down_proj"])`,
  settings: `config = SFTConfig(output_dir="sorter", max_steps=100,
    per_device_train_batch_size=8, learning_rate=2e-4,
    lr_scheduler_type="constant",
    eval_strategy="steps", eval_steps=20, save_steps=20,
    load_best_model_at_end=True)`,
  train: `trainer = SFTTrainer(model="Qwen/Qwen3-0.6B", args=config,
    train_dataset=train, eval_dataset=val, peft_config=lora)
trainer.train()
trainer.save_model()`,
};

export const lesson: Lesson = {
  id: "tune", chapter: "basics", title: "Fine-tuning and LoRA", line: "Teach a small model one job, and see what it loses", minutes: 32, question: "tune",
  see: "What fine-tuning with LoRA changes, what you prepare for it, and what a model can lose by it.",
  builds: "A check for near copies, and two thin tables that learn a new job in Python.",
  steps: [
    {
      id: "prompt", kind: "show", title: "The same long prompt, each time",
      keep: "Fine-tuning trains a finished model further, on your own examples.",
      beats: [
        { say: `Deskly’s messages again. With the full prompt, \`qwen3.5:2b\` named the right team for ${OURS.right} of ${TESTED}.\nThat whole prompt goes with every message. You pay for its tokens each time, though [[prompt-caching|a cache]] can make the fixed part cheaper.`, pic: `The full prompt as a long block, with one short message of a customer under it. Both go into qwen3.5:2b: ${OURS.right} of ${TESTED} right.`, panel: scene("tunePrompt", 0) },
        { say: "Could a much smaller model do the job? `Qwen3-0.6B` has 0.6 billion parameters, where `qwen3.5:2b` has 2.2 billion.\nSo it needs less memory, and less calculation for each token.", pic: "Two models as blocks on one scale: 2.2 billion parameters, and 0.6 billion.", panel: scene("tunePrompt", 1) },
        { say: `With the full prompt, \`Qwen3-0.6B\` gets only ${base.full} of ${TESTED}.\nThe full prompt also makes each call long: ${tokens.full} tokens. The short one has ${tokens.short}.`, pic: `For Qwen3-0.6B: a long prompt of ${tokens.full} tokens with ${base.full} of ${TESTED} right, and next to it, on the same scale, a short one of ${tokens.short} tokens.`, panel: scene("tunePrompt", 2) },
        { say: `The short prompt is only the question, the six names and the form line.\nWith it, \`Qwen3-0.6B\` gets ${base.short} of ${TESTED}.`, pic: `The short prompt in full: “${data.prompt.replace(/\n+/g, " ")}” Under it: ${base.short} of ${TESTED} right.`, panel: scene("tunePrompt", 3) },
        { say: "But you know the right team for many messages.\nSo show the model such messages with their teams, and train it on them.", pic: "Messages of customers, each with its team, go into Qwen3-0.6B.", panel: scene("tunePrompt", 4) },
        { say: "This is [[fine-tuning|fine-tuning]]: more training of a finished model on your own examples.\nIt is the loop of [[sft|SFT]] again, now for your one job.", pic: "A finished model, then your examples, the training steps, and the model after them.", panel: scene("tunePrompt", 5) },
      ],
    },
    {
      id: "prompt-ask", kind: "choice", guess: true,
      ask: `We trained \`Qwen3-0.6B\` on ${data.data.used} messages with their teams. With the short prompt, how many of the ${TESTED} test messages does it get right?`,
      options: ["About 30", "About 75", `About ${TUNED.median}`], ok: 2,
      miss: {},
      hint: `Before the training it got ${base.short} with this prompt, and ${base.full} with the full one. What can ${data.data.used} examples add?`,
      then: [
        `${listed(TUNED.right)} of ${TESTED}, in three training runs.`,
        `We wrote ${data.data.train} training messages. Each run took ${data.data.used}, in its own order and with its own random start, so two runs share most of them.`,
        `We wrote the full prompt for \`qwen3.5:2b\`, a larger model that got ${OURS.right}. One made for \`Qwen3-0.6B\` may beat ${base.full}.`,
        "We wrote all the messages ourselves, so real customers may give a lower score.",
      ],
    },
    {
      id: "data", kind: "show", title: "The examples are the work",
      keep: "Write each example as your app sends it, and keep the test set apart from the training.",
      beats: [
        { say: `Somebody writes or checks each example, with its right team.\nOne training run took about ${TRAINED} seconds. The examples take longer.`, pic: `A pile of messages, a person who writes the team next to each one, and a clock at about ${TRAINED} seconds next to the training.`, panel: scene("tuneData", 0) },
        { say: "One training example looks like one call of your app.\nIt has the short prompt, a message, and the team as the answer.", pic: `One example in three parts: the short prompt, the message “${data.row.text}”, and the answer “${data.row.team}” with the end token.`, panel: scene("tuneData", 1) },
        { say: "As in SFT, only the answer counts for the loss: the team and the end token.\nWrite each example exactly as your app will send it.", pic: "The same example, with only the answer and the end token marked as counted.", panel: scene("tuneData", 2) },
        { say: `Split them: a training pile, and a [[validation-set|validation set]] to choose settings such as the learning rate.\nThe ${TESTED} test messages stay apart, for the score.`, pic: `Three piles: training, ${data.data.train} messages; validation set, ${data.data.val}; test set, ${TESTED}.`, panel: scene("tuneData", 3) },
        { say: "No test message may be in the training pile, and no near copy of one.\nTo see why, we put near copies of 30 test messages among 100 training messages.", pic: `A test message, “${leak.example.test}”, and its copy in the training pile, “${leak.example.copy}”, with the changed word marked.`, panel: scene("tuneData", 4) },
        { say: `In all three runs, the model then got all 30 copied messages right.\nOn the other ${TESTED - 30}, it was no better than with a clean pile.`, pic: `Three runs, each clean → with the copies. Of the 30 copied messages, right: ${pairs(leak["100"].copied)}. Of the other ${TESTED - 30}: ${pairs(leak["100"].others)}.`, panel: scene("tuneData", 5) },
        { say: `So the total rose by ${leakLow} to ${leakHigh} messages, and the model had not learned more.\nThis is [[data-leakage|data leakage]]: something of the test reaches the training.`, pic: `The totals of the three runs, clean and with the copies: ${leak["100"].total.map(([a, b]) => `${a} and ${b}`).join(", ")}. The part that comes from the copies is framed.`, panel: scene("tuneData", 6) },
        { say: `With ${data.data.used} training messages, the copies gained only ${listed(gained)}, and the totals moved by ${listed(moved.map(signed))}.\nEach copy was a smaller part of the data, and the model saw it about ${times(passes(data.data.used))}, not ${passes(100)} times.`, pic: `The runs with ${data.data.used} messages, each clean → with the copies. Of the 30 copied: ${pairs(leak["400"].copied)}. Of the other ${TESTED - 30}: ${pairs(leak["400"].others)}. Totals: ${pairs(leak["400"].total)}.`, panel: scene("tuneData", 7) },
      ],
    },
    {
      id: "data-ask", kind: "choice",
      ask: "Your test set holds the first message of 100 chats. A teammate adds the second message of each of those chats to the training data. Customers often state the problem again there. Is that fine?",
      options: ["Yes: no test message is in the training data", "No: those messages give the test cases away", "Yes: a second message is written in other words"], ok: 1,
      miss: {
        0: "No message is copied, and still the model sees the same problem with its team. The test case reaches the training.",
        2: "Other words do not make it another case. The customer, the problem and the right team are the same.",
      },
      hint: "What does the model learn about each test case from that message?",
      then: ["Split by chat: all messages of one chat go to the same side."],
    },
    {
      id: "lora", kind: "show", title: "Two thin tables next to each large one",
      keep: "LoRA leaves the large tables frozen and trains two thin ones next to each. What you save is a small adapter.",
      beats: [
        { say: "What does the training change? The parameters of a model stand in large tables.\nThe plain way changes all of them. This is [[full-fine-tuning|full fine-tuning]].", pic: "A model as a stack of large tables. All of them are marked as changed.", panel: scene("tuneLora", 0) },
        { say: "Then each job needs its own copy of the whole model.\nTen jobs would mean ten copies.", pic: "Three jobs, and for each one a full copy of the stack of tables.", panel: scene("tuneLora", 1) },
        { say: "There is a smaller way. Keep the large tables as they are, and never write to them.\nSuch a table is [[frozen|frozen]].", pic: "One large table with a lock: training does not write to it.", panel: scene("tuneLora", 2) },
        { say: "Next to it, put two thin tables, one tall and one wide. Together they hold far fewer numbers than the large one.\nOnly these two are trained. This is [[lora|LoRA]].", pic: "The locked large table, and next to it a tall thin table and a wide one, both marked as trained.", panel: scene("tuneLora", 3) },
        { say: "Multiply the two thin tables, and you still get a number for each place of the large one.\nThe model works with the sum of the two.", pic: "The tall table times the wide table gives a large table, and it is added to the locked one.", panel: scene("tuneLora", 4) },
        { say: `After training, you save only the thin tables, as one small file: the [[adapter|adapter]].\nOurs is ${MB} MB, next to a model file of ${GB} GB.`, pic: `Two files on one scale: the model, ${GB} GB, and the adapter, ${MB} MB.`, panel: scene("tuneLora", 5) },
        { say: "So one model can serve several jobs.\nYour code loads the model once, and adds the adapter of the job.", pic: "One locked model, and next to it two small adapters, one for sorting and one for another job.", panel: scene("tuneLora", 6) },
      ],
    },
    {
      id: "lora-ask", kind: "choice",
      ask: "You trained a LoRA adapter for Deskly, and it sorts worse than your old setup. How do you get the old model back?",
      options: ["Load the model without the adapter", "Download the model again, since training changed it", "Train a second adapter that undoes the first one"], ok: 0,
      miss: {
        1: "Training did not write to the large tables. The file that you have is still the old model.",
        2: "Nothing needs to be undone. The change is all in the adapter, and you can leave it out.",
      },
      hint: "Which numbers did the training write to?",
      then: ["The large tables were frozen. Without the adapter, the model is exactly the one from before."],
    },
    {
      id: "team", kind: "show", title: "A new team",
      keep: "With a prompt, a new team is one more name in the list.",
      beats: [
        { say: "Does the trained model still do what it did before?\nSay Deskly opens a seventh team, `furniture`, for help with assembly.", pic: "Six teams, and a new seventh one: furniture.", panel: scene("tuneCost", 0) },
        { say: "With a prompt, you add the name to the list.\nSo we add `furniture` to the short prompt.", pic: "The short prompt, with “furniture” added to the list of teams and marked.", panel: scene("tuneCost", 1) },
        { say: `We wrote ${furniture.of} messages that ask for help with assembly, such as “Which screw goes into the side panel first?”`, pic: `The message “Which screw goes into the side panel first?” on top of a pile of ${furniture.of} messages.`, panel: scene("tuneCost", 2) },
        { say: `Before the training, \`Qwen3-0.6B\` answers \`furniture\` for ${furniture.base} of the ${furniture.of}.\nIt also answers \`furniture\` for ${furniture.onTest[0]} of the ${TESTED} test messages: too often.`, pic: `The model before training: ${furniture.base} of ${furniture.of} assembly messages go to furniture, and ${furniture.onTest[0]} of the ${TESTED} test messages too.`, panel: scene("tuneCost", 3) },
      ],
    },
    {
      id: "team-ask", kind: "choice", guess: true,
      ask: `The same ${furniture.of} messages go to a trained model, with \`furniture\` in the list. For how many does it answer \`furniture\`?`,
      options: [`About ${furniture.base}, as before`, "About 9, half as many", `About ${furniture.tuned[0]}`], ok: 2,
      miss: {},
      hint: "What answers did the training examples hold?",
      then: [
        `${furniture.tuned[0]} of ${furniture.of}, in all three runs.`,
        `It still reads the list. Given four new names, such as \`sales\`, two trained models used them on all ${newList.of} messages, and one on ${newList.used.at(-1)}.`,
        "Likely it learned where messages go among its six names, and passes over a new one next to them.",
      ],
    },
    {
      id: "forget", kind: "show", title: "What training can take away",
      keep: "A new job needs new examples. Training for one job can change how the model does others.",
      beats: [
        { say: "So for the new team, you write examples of it, and train again.\nWith a prompt, you change a line and test.", pic: "Two ways to add furniture: a line in a prompt, or new examples and a new training run.", panel: scene("tuneForget", 0) },
        { say: `Did it lose other things? We asked ${facts.of} easy questions, without the sorter’s prompt.\nBefore training: ${facts.right[0]} right. The three trained models: ${factLow} to ${factHigh}, about the same.`, pic: `Right answers of ${facts.of}: before ${facts.right[0]}, and the three trained models ${listed(facts.right.slice(1))}.`, panel: scene("tuneForget", 1) },
        { say: `But the total hides changes. All three lost Italy: Rome before, and then a wrong place, such as “${facts.italy.answers[1]}”.\nAnd all three gained Japan: “Osaka City” before, and Tokyo after.`, pic: `Two questions. “${facts.italy.ask}”: before “${facts.italy.answers[0]}”, after ${listed(facts.italy.answers.slice(1).map((a) => `“${a}”`))}. “${facts.japan.ask}”: before “The capital of Japan is Osaka City.”, after three answers with Tokyo.`, panel: scene("tuneForget", 2) },
        { say: `And the replies got short: about ${Math.round(facts.words[0]!)} words before, and ${shortLow} to ${shortHigh} after.\nEach training answer was one team name, so that is a likely reason.`, pic: `The mean length of a reply: ${Math.round(facts.words[0]!)} words before, and ${listed(facts.words.slice(1).map(Math.round))} words in the three trained models.`, panel: scene("tuneForget", 3) },
        { say: "When new training takes away something that a model could do, that is [[catastrophic-forgetting|forgetting]].\nWhen it takes much, people call it catastrophic forgetting.", pic: "A model learns a new job, and a part of what it could do before fades.", panel: scene("tuneForget", 4) },
        { say: "So test the other things that your app asks of the model.\nOr use the adapter only for that job.", pic: "Two ways through one model: sorting goes with the adapter, and replies go without it.", panel: scene("tuneForget", 5) },
      ],
    },
    {
      id: "forget-ask", kind: "choice",
      ask: "Your app sorts messages and writes replies with one model. Since you added a sorting adapter, the replies are very short. A teammate says the adapter can’t be the cause, as the large tables did not change. What do you check?",
      options: ["If training wrote to the large tables after all", "If the calls for replies also use the adapter", "If somebody cut a line from the reply prompt"], ok: 1,
      miss: {
        0: "Frozen tables are not written to. But a call with the adapter uses their sum with the thin tables.",
        2: "Look there too. But the adapter can be the cause: each call with it uses the sum, and the sum changed.",
      },
      hint: "What does a frozen table protect, and what does it not?",
      then: ["Frozen tables keep the old model safe. A call with the adapter uses the sum, so it can behave in another way."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture",
      keep: "Prompt, examples, training, test, app. When the job changes, go back to the examples.",
      beats: [
        { say: "Start with your best prompt and a test set.\nTrain only when that is not enough.", pic: "A prompt and a test set, the first box of a row.", panel: scene("tuneWhole", 0) },
        { say: "Write examples in the form of your app, and keep a validation set.\nNo copy of a test message goes in.", pic: "Second box: the examples, split into training and validation. The test set stands apart.", panel: scene("tuneWhole", 1) },
        { say: "Train an adapter. The large tables stay frozen.", pic: "Third box: the locked model and the adapter that is trained.", panel: scene("tuneWhole", 2) },
        { say: "Score it on the test set: the total, and each group that matters.", pic: "Fourth box: the test set, with a total and a score for each group.", panel: scene("tuneWhole", 3) },
        { say: "When it passes, your app loads the model with the adapter.", pic: "Fifth box: the app, with the model and the adapter.", panel: scene("tuneWhole", 4) },
        { say: "When the job changes, go back.\nNew examples, a new run, a new test.", pic: "An arrow from the app back to the examples.", panel: scene("tuneWhole", 5) },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You can say what LoRA changes, what you prepare, and what a model can lose.\nNext: when not to train, two sums by hand, a group that a total hides, and the build.",
    },
    {
      id: "why", kind: "show", title: "When not to train",
      keep: "Try a prompt first. Training needs facts that hold, labelled messages and a place to run the model.",
      beats: [
        { say: "Why not always train? A prompt changes in a minute, and you can read it.\nSo first write the best prompt that you can, and score it.", pic: "A prompt that a person edits and reads, next to a training run that takes data and time.", panel: scene("tuneWhy", 0) },
        { say: "Next, what must the model know? A price changes.\nPut such facts into the prompt, as in [[rag|RAG]], and do not train them in.", pic: "A price list goes into the prompt, and not into training.", panel: scene("tuneWhy", 1) },
        { say: "Then, do you have enough labelled messages?\nWith only a few, keep them for the test.", pic: "A small pile of labelled messages, most of it in the test set.", panel: scene("tuneWhy", 2) },
        { say: "Last, who runs the model with its adapter? Your own machine, or a service that hosts it.\nThat can cost more than your calls now.", pic: "A model with its adapter needs a machine: your own, or a hosted one, each with a price.", panel: scene("tuneWhy", 3) },
        { say: "Some providers train for you.\nOpenAI closed its self-serve fine-tuning in December 2026, and others still offer it.", pic: "One door of a training service is closed, with the date December 2026. Other doors are open.", panel: scene("tuneWhy", 4) },
      ],
    },
    {
      id: "count", kind: "show", title: "Count what you train",
      keep: "Two thin tables hold rows × rank + rank × columns numbers, far fewer than the large table.",
      beats: [
        { say: `How much smaller is LoRA? Take one large table with ${n(HAND.rows)} rows and ${n(HAND.columns)} columns.\nIt holds ${n(HAND.rows)} × ${n(HAND.columns)} = ${n(whole)} numbers.`, pic: `One large table, ${n(HAND.rows)} by ${n(HAND.columns)}: ${n(whole)} numbers.`, panel: scene("tuneHand", 0) },
        { say: `The tall thin table has the same ${n(HAND.rows)} rows, and ${HAND.rank} columns.\nThe wide one has ${HAND.rank} rows, and the same ${n(HAND.columns)} columns.`, pic: `A table of ${n(HAND.rows)} by ${HAND.rank}, and a table of ${HAND.rank} by ${n(HAND.columns)}.`, panel: scene("tuneHand", 1) },
        { say: `The ${HAND.rank} is a width that you choose.\nIt is the [[lora-rank|rank]] of the thin tables.`, pic: `The same two thin tables, with the width ${HAND.rank} marked in both.`, panel: scene("tuneHand", 2) },
        { say: `Each thin table holds ${n(HAND.rows)} × ${HAND.rank} = ${n(HAND.rows * HAND.rank)} numbers.\nTogether that is ${n(thin)}, which is ${((thin / whole) * 100).toFixed(1)}% of the large table.`, pic: `Two bars on one scale: ${n(whole)} numbers, and ${n(thin)}.`, panel: scene("tuneHand", 3) },
        { say: "In short: trained numbers = rows × rank + rank × columns.\nA larger rank can hold a larger change, and costs more numbers.", pic: "The formula under the two thin tables.", panel: scene("tuneHand", 4) },
      ],
    },
    {
      id: "count-ask", kind: "number",
      ask: "A large table has 2,000 rows and 500 columns. With rank 4, how many numbers do its two thin tables hold?",
      value: 10000, tolerance: 0,
      hint: "One thin table has the rows of the large one, and the other has its columns.",
      then: [
        "2,000 × 4 + 4 × 500 = 10,000. The large table holds 1,000,000.",
        `In our model, ${adapter.tables} tables got thin ones: ${(adapter.trained / 1e6).toFixed(0)} million trained numbers, next to ${Math.round(adapter.model / 1e6)} million. That is ${(SHARE * 100).toFixed(1)}%.`,
      ],
    },
    {
      id: "product", kind: "show", title: "The product, by hand",
      keep: "The product of the thin tables is added to the frozen table. It starts at zero, and only the thin tables train.",
      beats: [
        { say: "How do two thin tables make a large one?\nTake the smallest case: a large table with 2 rows and 2 columns, and rank 1.", pic: "A large table of 2 by 2, a tall table of 2 by 1, and a wide table of 1 by 2.", panel: scene("tuneHand", 5) },
        { say: "The tall table is one column, with 1 above 2.\nThe wide table is one row, with 3 and then 0.", pic: "The column 1, 2 and the row 3, 0.", panel: scene("tuneHand", 6) },
        { say: "Each place of the product takes one number of the column and one of the row.\nRow 2, column 1 takes the second of the column and the first of the row: 2 × 3 = 6.", pic: "The column times the row, with 2 and 3 marked, and 6 in row 2, column 1.", panel: scene("tuneHand", 7) },
        { say: "So the product is 3 and 0, then 6 and 0. Add it to four ones: row 1 is 4 and 1, and row 2 is 7 and 1.\nThe large table itself stays as it was.", pic: "Four ones plus the product gives 4 and 1 in row 1, and 7 and 1 in row 2. The table of ones stays.", panel: scene("tuneHand", 8) },
        { say: "With rank 2, there are two columns and two rows.\nEach place then adds up two such products.", pic: "A tall table of two columns and a wide table of two rows. One place of the product is a sum of two products.", panel: scene("tuneHand", 9) },
        { say: "Before training, the tall table holds only zeros, and the wide one small random numbers.\nSo the product is zero, and the model is exactly the old one.", pic: "A tall table of zeros and a wide table of small numbers give a product of zeros. The sum equals the large table.", panel: scene("tuneHand", 10) },
        { say: "Training moves only the thin tables, with the step that you know:\nnew = old − learning rate × gradient.", pic: "The locked large table, and arrows of a step on the two thin tables.", panel: scene("tuneHand", 11) },
      ],
    },
    {
      id: "product-ask", kind: "number",
      ask: "The tall table is the column 2, 5. The wide table is the row 0, 4. The large table holds four ones. Which number stands in row 2, column 2 of the sum?",
      value: 21, tolerance: 0,
      hint: "Row 2 takes the second number of the column, and column 2 takes the second number of the row.",
      then: ["5 × 4 = 20, and the large table adds 1.", "With the adapter, each call calculates a little more. For one job, you can add the product once into a copy of the large table, and that copy has no extra work."],
    },
    {
      id: "many", kind: "show", title: "How many examples?",
      keep: "After about 100 examples, our test does not show a difference. Runs of one size differ a lot.",
      beats: [
        { say: `How many messages do you have to write? We trained with ${listed(sizes.map((s) => s.n))} of them, three times each.`, pic: `Five sizes of the training pile: ${listed(sizes.map((s) => s.n))}.`, panel: scene("tuneMany", 0) },
        { say: `Every run had the same ${data.steps} training steps, of ${data.batch} messages each.\nThe middle results are ${listed(sizes.map((s) => s.median))} of ${TESTED}.`, pic: `A chart of right answers of ${TESTED} by size, from 0. Three dots for each size: ${sizes.map((s) => `${s.n}: ${listed(s.right)}`).join("; ")}. A line joins the middle ones. Under each size, how often a run saw each message: ${listed(sizes.map((s) => passes(s.n)))} times.`, panel: scene("tuneMany", 1) },
        { say: "The count climbs fast up to about 100 examples.\nAfter that, our test does not show a difference.", pic: "The same chart, with the part after 100 framed.", panel: scene("tuneMany", 2) },
        { say: `Look at the single runs too. Two runs with ${WIDE.n} examples got ${wideLow} and ${wideHigh}.\nSo one run of each size can’t say which size is better.`, pic: `The dots of ${WIDE.n} examples, ${listed(WIDE.right)}, far apart and framed.`, panel: scene("tuneMany", 3) },
        { say: `Also, with more examples a run sees each one less often: ${passes(25)} times with 25, and ${times(passes(data.data.used))} with ${data.data.used}.\nSo this does not say that more data never helps.`, pic: `${data.steps} steps of ${data.batch} are ${n(data.steps * data.batch)} messages: 25 examples ${passes(25)} times each, or ${data.data.used} examples ${times(passes(data.data.used))} each.`, panel: scene("tuneMany", 4) },
      ],
    },
    {
      id: "many-ask", kind: "choice",
      ask: "You trained once with 100 examples and got 118 of 150, and once with 200 and got 126. Your manager asks if more data pays off. What do you say?",
      options: ["Not yet: train each size a few times first", "Yes: 8 more right shows that the data helps", "No: nothing changes after 100 examples"], ok: 0,
      miss: {
        1: `Two runs of one size differed by up to ${gap} messages in our test. A gap of 8 can be chance.`,
        2: "That was our job and our steps. Your job may still climb after 100.",
      },
      hint: "How far apart can two runs of one size be?",
      then: ["Train each size a few times, and compare the middle results."],
    },
    {
      id: "safety", kind: "show", title: "A total hides a group",
      keep: "Before you ship, set a limit for the total, and one for each group that matters.",
      beats: [
        { say: `Is the model ready? Use the limits from model choice.\nAt least ${BAR.right} of ${TESTED} right, and at least ${BAR.safety} of the ${SAFETY} safety messages.`, pic: `Two limits: ${BAR.right} of ${TESTED} right, and ${BAR.safety} of ${SAFETY} safety messages.`, panel: scene("tuneSafety", 0) },
        { say: `The three runs with ${data.data.used} examples got ${listed(TUNED.right)} right.\nSo two pass the first limit, and one misses it by ${BAR.right - Math.min(...TUNED.right)}.`, pic: `Three bars of right answers, ${listed(TUNED.right)}, and the line of the limit at ${BAR.right}.`, panel: scene("tuneSafety", 1) },
      ],
    },
    {
      id: "safety-ask", kind: "choice", guess: true,
      ask: `How many of the ${SAFETY} safety messages do these three runs find?`,
      options: ["About 29, as their totals are high", `About ${OURS.safety}, as \`qwen3.5:2b\` found`, "About 20"], ok: 2,
      miss: {},
      hint: "A total counts every message alike. Where can the misses be?",
      then: [
        `${listed(safetyFound)}. The limit is ${BAR.safety}, so this model may not go into the app as it is.`,
        "They raised no false alarm, and missed many.",
      ],
    },
    {
      id: "missed", kind: "show", title: "Read what it misses",
      keep: "Read the misses of the group that matters, and look for their like in your training examples.",
      beats: [
        { say: `Why so many? Read the misses.\n${missed.all} messages were wrong in all three runs, and ${missed.safety} of them are safety messages.`, pic: `The ${TESTED} test messages, with the ${missed.all} that all three runs get wrong marked. ${missed.safety} of them are safety messages.`, panel: scene("tuneSafety", 2) },
        { say: `“${second.example.text}”\nAll three runs answered “${second.example.said[0]}”.`, pic: `The message, with the smoke part marked, and three answers: ${second.example.said.join(", ")}. Each is marked as wrong.`, panel: scene("tuneSafety", 3) },
        { say: `In ${second.missed} of those ${missed.safety}, the danger comes second, after another wish.\nThe test has only ${second.of} like that.`, pic: `The ${second.of} test messages with safety as the second wish. ${second.missed} of them are marked as wrong in all three runs.`, panel: scene("tuneSafety", 4) },
        { say: `Of our ${data.data.train} training messages, ${two.train} hold two wishes. In ${two.train - two.danger}, the first wish gives the team.\nOnly in ${two.danger} does a danger stand second, and decide the team.`, pic: `The ${two.train} training messages with two wishes: ${two.train - two.danger} go to the team of the first wish, and ${two.danger} to safety for the second.`, panel: scene("tuneSafety", 5) },
        { say: "So most of these examples teach “take the first wish”, and that is likely the reason.\nThe examples are the rules now, also the ones that you did not mean.", pic: "Many examples point at the first wish of a message, and few at the second. The model follows the many.", panel: scene("tuneSafety", 6) },
        { say: "So write more such messages, train again, and test again.\nOnly the test can tell if that repairs it.", pic: "More messages of this kind go into the training pile, then a new run and the same test.", panel: scene("tuneSafety", 7) },
        { say: "One repair needs no training: the word check from prompt engineering.\nCode sends a message to safety when it holds a word such as “smoke” or “melt”.", pic: "A message with “smoke” marked goes to safety by code, next to the answer of the model.", panel: scene("tuneSafety", 8) },
        { say: `With it, the three runs find ${listed(withWords.safety)}, so one still misses the limit.\nWe wrote both the words and the messages, so expect less on real ones.`, pic: `Safety messages found of ${SAFETY}, without and with the word check: ${safetyFound.map((f, i) => `${f} and ${withWords.safety[i]}`).join(", ")}. The line of the limit is at ${BAR.safety}. No message of another team is flagged.`, panel: scene("tuneSafety", 9) },
      ],
    },
    {
      id: "missed-ask", kind: "choice",
      ask: "Each training message with two wishes takes the team of the first one. Now your app must send each message with a legal threat to legal, also when the threat comes second. What do you do before you train again?",
      options: ["Add more messages of each team, in the same mix", "Train more steps, so that the model learns legal", "Add examples where the threat comes second and wins"], ok: 2,
      miss: {
        0: "The mix stays the same, so the examples still teach the model to take the first wish.",
        1: "More steps fit the examples more closely, and the examples teach the first wish.",
      },
      hint: "What do your examples teach about a second wish?",
      then: ["The model learns what the examples show. So some must show a threat that comes second and wins, and the test set needs such messages too."],
    },
    {
      id: "long", kind: "show", title: "Longer training and wrong labels",
      keep: "More steps are not better by themselves, and wrong labels cost right answers.",
      beats: [
        { say: `Would more steps help? We let one run with ${at(100).n} examples go on to ${long.steps[1]} steps, not ${long.steps[0]}.\nIts training loss fell to almost 0.`, pic: `The training loss over ${long.steps[1]} steps, falling to almost 0. A line marks step ${long.steps[0]}.`, panel: scene("tuneLong", 0) },
        { say: `The [[validation-loss|validation loss]] did not follow it. It was ${lossAt(60)} at step 60, ${lossAt(100)} at step 100, ${lossAt(160)} at step 160 and ${lossAt(400)} at step 400.\nIt jumped up and down, and ended higher.`, pic: `The training loss and the validation loss over ${long.steps[1]} steps, one point every 20 steps. The training loss falls to almost 0. The validation loss jumps: ${long.loss.map((p) => p[1]!.toFixed(2)).join(", ")}.`, panel: scene("tuneLong", 1) },
        { say: `On the test set, the run got ${long.right[1]} of ${TESTED} right after ${long.steps[1]} steps, and ${long.right[0]} after ${long.steps[0]}.\nThis is one run.`, pic: `Right answers of ${TESTED} in one run: ${long.right[0]} after ${long.steps[0]} steps, ${long.right[1]} after ${long.steps[1]}.`, panel: scene("tuneLong", 2) },
        { say: "So save the adapter every few steps, and keep the one that is best on the validation set.\nThe test set stays for the final score.", pic: "Small adapters saved along the steps, and the one with the lowest validation loss is framed.", panel: scene("tuneLong", 3) },
        { say: `And a wrong label? We gave ${wrongLabels.changed} of ${data.data.used} examples a wrong team, and all three runs got ${labelLow} or ${labelHigh} fewer right.\nEach gap alone could be chance, but all three point the same way.`, pic: `Three pairs of bars, with right labels and with ${wrongLabels.changed} wrong ones: ${TUNED.right.map((r, i) => `${r} and ${wrongLabels.right[i]}`).join(", ")}.`, panel: scene("tuneLong", 4) },
      ],
    },
    {
      id: "long-ask", kind: "choice",
      ask: "You saved your adapter at three steps. Step 40: training loss 0.2, validation loss 0.6. Step 80: 0.01 and 0.45. Step 200: 0.0004 and 0.8. Which one do you score on the test set?",
      options: ["The adapter of step 40", "The adapter of step 80", "The adapter of step 200"], ok: 1,
      miss: {
        0: "Its validation loss is higher than at step 80, so training had more to learn.",
        2: "Its training loss is the lowest, and that is about messages that the model has seen. Its validation loss is the highest.",
      },
      hint: "Which loss is about messages that training did not use?",
      then: ["Step 80 has the lowest validation loss. The test set then scores that one adapter."],
    },
    {
      id: "real", kind: "show", title: "In real work",
      keep: "A library runs the loop. You give it examples, a rank, the tables to add to, and the number of steps.",
      beats: [
        { say: "In real work, TRL, which you know from post-training, runs the training loop.\nEach message becomes an example: the prompt and the message, then the team as the answer.", pic: "Code that turns each message and its team into one training example.", panel: { p: "code", text: REAL.examples, wrap: true, note: "`PROMPT` is the short prompt. `training` and `validation` are lists of pairs: a team and a message." } },
        { say: `Then the thin tables, with [[peft|PEFT]]: rank ${adapter.rank}, next to the seven kinds of large tables in each block.\nPEFT also multiplies the product by \`lora_alpha\` ÷ rank, and ours was 16 ÷ ${adapter.rank} = 2.`, pic: "Code for the thin tables: the rank, lora_alpha and the names of the tables.", panel: { p: "code", text: REAL.tables, wrap: true } },
        { say: `Then the settings: ${data.steps} steps of ${data.batch} messages, at one learning rate.\nEvery 20 steps, it saves the adapter, and at the end it keeps the best one on validation.`, pic: "Code for the settings: steps, messages in each step, learning rate, and saving every 20 steps.", panel: { p: "code", text: REAL.settings, wrap: true } },
        { say: "Last, the trainer gets the model, the examples and the thin tables.\nIf the model does not fit on your [[gpu|GPU]], [[qlora|QLoRA]] keeps the frozen tables in 4 bits.", pic: "Code that trains and saves the adapter.", panel: { p: "code", text: REAL.train, wrap: true } },
        { say: "Now build the thin tables yourself, on a much smaller model that guesses the next token.\nIt learned the text of our lessons, and your tables teach it the help pages of Deskly.", pic: "A small model that learned our lessons, and next to it two thin tables with the help pages of Deskly.", panel: scene("tuneReal", 0) },
      ],
    },
    {
      id: "build", kind: "build", title: "Build the thin tables",
      keep: "You wrote a check for near copies, counted the trained numbers, and trained two thin tables.",
      task: [
        "`overlap(a, b)` gives the share of words that two messages have in common. `without_copies(training, test, limit)` keeps the training messages that are no near copy of a test message.",
        "`trained(rows, columns, rank)` counts the numbers of two thin tables. `place(large, down, across)` gives one place of the tuned table. `train(large, tall, wide, pairs, rate)` takes one step for each pair.",
        "The large table is a small model that learned our lessons. It stays frozen, and the thin tables learn Deskly’s help pages.",
      ],
      given: `import random, re
from math import exp, log

def words(text):
    return re.findall(r"\\w+", text.lower())

test_messages = ["My parcel is late.", "I was charged twice for one lamp.", "The chair broke after a month."]
messages = [
    "Where can I find my invoice?",
    "My parcel is late!",
    "The desk motor is smoking.",
    "I was charged twice for one rug.",
    "My chair squeaks since May.",
    "My parcel is lost.",
]

def pairs_of(texts):
    """Each token with the token after it, never across two pages."""
    return [(now, after) for text in texts for now, after in zip(text, text[1:])]

def large_table():
    """The model before fine-tuning. It learned our lessons: one row of logits for each token."""
    size = len(tiny_text["vocab"])
    counts = [[0.1] * size for _ in range(size)]
    for now, after in pairs_of(tiny_text["lessons"]):
        counts[now][after] += 1
    return [[log(count) for count in row] for row in counts]

def thin_tables(size, rank=2, seed=1):
    """The tall table has zeros, so at the start nothing changes. The wide one has small random numbers."""
    rng = random.Random(seed)
    tall = [[0.0] * rank for _ in range(size)]
    wide = [[rng.gauss(0, 0.1) for _ in range(size)] for _ in range(rank)]
    return tall, wide

def row_of(large, tall, wide, token):
    """One row of the tuned model: the large row, plus the product of the thin tables."""
    row = large[token]
    for part, numbers in zip(tall[token], wide):
        row = [old + part * number for old, number in zip(row, numbers)]
    return row

def text_loss(large, tall, wide, pairs):
    """The mean loss over all pairs of a text. No table changes."""
    rows, total = {}, 0.0
    for now, after in pairs:
        if now not in rows:
            row = row_of(large, tall, wide, now)
            top = max(row)
            rows[now] = row, top + log(sum(exp(x - top) for x in row))
        row, whole = rows[now]
        total += whole - row[after]
    return total / len(pairs)

def gradients_of(row, right):
    """From the lesson “How LLMs are trained”: the probability of each token, minus 1 for the right one."""
    top = max(row)
    powers = [exp(x - top) for x in row]
    total = sum(powers)
    gradients = [power / total for power in powers]
    gradients[right] -= 1
    return gradients`,
      data: ["tiny_text"],
      parts: [
        {
          title: "No near copy of a test message",
          say: "`overlap` is the words that both messages have, divided by all their words. `without_copies` keeps a message when even its closest test message is below the limit. What is the share, and when does a message stay?",
          code: `def overlap(a, b):
    first, second = set(words(a)), set(words(b))
    both = len(first & second)
    either = max(len(first | second), 1)  # 1 when neither message has a word
    return ___

def without_copies(training, test, limit):
    kept = []
    for message in training:
        shares = [overlap(message, other) for other in test]
        closest = max(shares, default=0)  # 0 when there is no test message
        if ___:
            kept.append(message)
    return kept
`,
          fill: ["both / either", "closest < limit"],
          tests: [
            { why: "3 words in both, 5 words in all", call: "overlap('my parcel is late', 'my parcel is lost')", want: "0.6", near: 0.001 },
            { why: "Capital letters and signs do not make a new message", call: "overlap('My parcel is late!', 'my parcel is late')", want: "1.0" },
            { why: "The copy and the two near copies go out", call: "without_copies(messages, test_messages, 0.5)", want: "['Where can I find my invoice?', 'The desk motor is smoking.', 'My chair squeaks since May.']" },
            { why: "A share at the limit is already a near copy", call: "without_copies(['my parcel is lost'], ['my parcel is late'], 0.6)", want: "[]" },
            { why: "A message without a word shares nothing", call: "overlap('!!!', '???')", want: "0.0" },
            { why: "With no test message, nothing is a copy", call: "without_copies(['My lamp broke.'], [], 0.5)", want: "['My lamp broke.']" },
          ],
          hint: "Divide what both have by what there is in all. A message stays when its closest share is below the limit.",
          python: [
            { code: "set(words(a))", means: "The words of `a`, each one once." },
            { code: "first & second", means: "The words that are in both. `first | second` is the words in one or both." },
            { code: "[overlap(message, other) for other in test]", means: "A list with the share of `message` and each test message." },
          ],
        },
        {
          title: "How many numbers you train",
          say: "The large table is `rows` by `columns`. The tall table is `rows` by `rank`, and the wide one `rank` by `columns`. How many numbers do the thin tables hold?",
          code: `def trained(rows, columns, rank):
    tall = rows * rank
    wide = rank * columns
    return ___
`,
          fill: ["tall + wide"],
          tests: [
            { why: "Your sum by hand, with rank 8", call: "trained(1000, 1000, 8)", want: "16000" },
            { why: "The table that you train below", call: "trained(387, 387, 2)", want: "1548" },
            { why: "A table that is not square", call: "trained(10, 20, 1)", want: "30" },
          ],
          hint: "You train both thin tables, and nothing else.",
        },
        {
          title: "One place of the tuned table",
          say: "`large` is one number of the large table. `down` is its row of the tall table, and `across` its column of the wide one. The product adds up their pairs. What do you add for each pair?",
          code: `def place(large, down, across):
    total = large
    for a, b in zip(down, across):
        total += ___
    return total
`,
          fill: ["a * b"],
          tests: [
            { why: "By hand, row 1: 1 times 3, added to 1", call: "place(1, [1], [3])", want: "4" },
            { why: "Row 2: 2 times 3, added to 1", call: "place(1, [2], [3])", want: "7" },
            { why: "With rank 2 and a large number of 5: 5, plus 3, plus 8", call: "place(5, [1, 2], [3, 4])", want: "16" },
            { why: "A wide table of zeros changes nothing", call: "place(7, [0.3, -0.2], [0, 0])", want: "7", near: 0.001 },
          ],
          hint: "One place of a product is: multiply in pairs, then add them up.",
          python: [{ code: "for a, b in zip(down, across):", means: "`a` and `b` take the first number of each list, then the second." }],
        },
        {
          title: "A step that leaves the large table alone",
          say: "`train` takes one step for each pair of tokens. `g` is the gradient of one column. For a number `n` of `wide`, the gradient is `part * g`, with `part` from the tall table. For `part`, it is `pull`: each number of that row of `wide` times its `g`, added up. What is each new value?",
          code: `def train(large, tall, wide, pairs, rate):
    for token, right in pairs:
        row = row_of(large, tall, wide, token)
        gradients = gradients_of(row, right)
        down = tall[token]
        pulls = [sum([n * g for n, g in zip(numbers, gradients)]) for numbers in wide]
        for k, part in enumerate(down):
            wide[k] = [___ for n, g in zip(wide[k], gradients)]
        down[:] = [___ for part, pull in zip(down, pulls)]
`,
          fill: ["n - rate * part * g", "part - rate * pull"],
          tests: [
            { why: "At the start the tall table holds zeros. Both probabilities are 0.5, so the gradients are 0.5 and −0.5. Only the tall table moves", call: "(lambda L, T, W: (train(L, T, W, [(0, 1)], 0.5), T, W)[1:])([[0, 0], [0, 0]], [[0], [0]], [[1, -1]])", want: "([[-0.5], [0.0]], [[1.0, -1.0]])", near: 0.001 },
            { why: "With 2 in the tall table, both thin tables move", call: "(lambda L, T, W: (train(L, T, W, [(0, 1)], 0.5), T[0], W[0])[1:])([[0, 0], [0, 0]], [[2], [0]], [[1, -1]])", want: "([1.018], [0.018, -0.018])", near: 0.001 },
            { why: "The large table is the same after training", call: "(lambda L, T, W: (train(L, T, W, [(0, 1), (0, 1)], 0.5), L)[1])([[0, 0], [0, 0]], [[1], [0]], [[1, -1]])", want: "[[0, 0], [0, 0]]" },
          ],
          hint: "New value = old value − rate × gradient, as in the lesson “How LLMs are trained”.",
          python: [
            { code: "for k, part in enumerate(down):", means: "`k` counts 0, 1, and so on, and `part` is the number at that place." },
            { code: "[… for n, g in zip(wide[k], gradients)]", means: "A new list. `zip` pairs each number `n` of row `k` with its gradient `g`." },
            { code: "down[:] = …", means: "This writes the new numbers into the same list, so the tall table changes." },
          ],
        },
      ],
      play: `large = large_table()
size = len(large)
tall, wide = thin_tables(size)
new, new_kept = pairs_of(tiny_text["pages"]), pairs_of(tiny_text["kept_pages"])
old_kept = pairs_of(tiny_text["kept_lesson"])

def report(when):
    a, b = text_loss(large, tall, wide, new_kept), text_loss(large, tall, wide, old_kept)
    print(f"{when}: help pages that were kept aside {a:.2f}, lesson that was kept aside {b:.2f}")

print("trained numbers:", trained(size, size, 2), "of", size * size)
report("before")
pairs = list(new)
random.Random(3).shuffle(pairs)
train(large, tall, wide, pairs, 0.3)
report("after ")`,
      tries: {
        say: "Change one thing, and look at both losses.",
        lines: [
          { name: "Thin tables of rank 1", code: `large = large_table()
size = len(large)
tall, wide = thin_tables(size, rank=1)
pairs = pairs_of(tiny_text["pages"])
random.Random(3).shuffle(pairs)
print("trained numbers:", trained(size, size, 1))
train(large, tall, wide, pairs, 0.3)
print("kept help pages", round(text_loss(large, tall, wide, pairs_of(tiny_text["kept_pages"])), 2))
print("kept lesson", round(text_loss(large, tall, wide, pairs_of(tiny_text["kept_lesson"])), 2))` },
          { name: "A learning rate that is too large", code: `large = large_table()
size = len(large)
tall, wide = thin_tables(size)
pairs = pairs_of(tiny_text["pages"])
random.Random(3).shuffle(pairs)
train(large, tall, wide, pairs, 1.0)
print("kept help pages", round(text_loss(large, tall, wide, pairs_of(tiny_text["kept_pages"])), 2))
print("kept lesson", round(text_loss(large, tall, wide, pairs_of(tiny_text["kept_lesson"])), 2))` },
          { name: "Other limits for a near copy", code: `for limit in [0.5, 0.7, 0.9]:
    kept = without_copies(messages, test_messages, limit)
    print("limit", limit, "keeps", len(kept), "of", len(messages))` },
        ],
      },
      starter: `def overlap(a, b):
    # the words that both messages have, divided by all their words
    return 0

def without_copies(training, test, limit):
    # the training messages whose closest test message is below the limit
    return training

def trained(rows, columns, rank):
    # how many numbers the two thin tables hold
    return 0

def place(large, down, across):
    # one number of the large table, plus one place of the product
    return large

def train(large, tall, wide, pairs, rate):
    # one step for each pair; only tall and wide change
    pass
`,
      tests: [
        { why: "The copy and the two near copies go out", call: "without_copies(messages, test_messages, 0.5)", want: "['Where can I find my invoice?', 'The desk motor is smoking.', 'My chair squeaks since May.']" },
        { why: "A share at the limit is already a near copy", call: "without_copies(['my parcel is lost'], ['my parcel is late'], 0.6)", want: "[]" },
        { why: "The numbers of two thin tables", call: "trained(387, 387, 2)", want: "1548" },
        { why: "A table that is not square", call: "trained(10, 20, 1)", want: "30" },
        { why: "With rank 2", call: "place(5, [1, 2], [3, 4])", want: "16" },
        { why: "One step from the start", call: "(lambda L, T, W: (train(L, T, W, [(0, 1)], 0.5), T, W)[1:])([[0, 0], [0, 0]], [[0], [0]], [[1, -1]])", want: "([[-0.5], [0.0]], [[1.0, -1.0]])", near: 0.001 },
        { why: "One step for both thin tables", call: "(lambda L, T, W: (train(L, T, W, [(0, 1)], 0.5), T[0], W[0])[1:])([[0, 0], [0, 0]], [[2], [0]], [[1, -1]])", want: "([1.018], [0.018, -0.018])", near: 0.001 },
        { why: "The large table stays", call: "(lambda L, T, W: (train(L, T, W, [(0, 1), (0, 1)], 0.5), L)[1])([[0, 0], [0, 0]], [[1], [0]], [[1, -1]])", want: "[[0, 0], [0, 0]]" },
      ],
      hints: [
        "`overlap` is a share: both divided by either. `trained` is a sum of the two tables. `place` adds one product for each pair.",
        "In `train`, each number goes against its gradient: old minus `rate` times the gradient.",
      ],
      solution: `def overlap(a, b):
    first, second = set(words(a)), set(words(b))
    both = len(first & second)
    either = max(len(first | second), 1)
    return both / either

def without_copies(training, test, limit):
    kept = []
    for message in training:
        shares = [overlap(message, other) for other in test]
        closest = max(shares, default=0)
        if closest < limit:
            kept.append(message)
    return kept

def trained(rows, columns, rank):
    tall = rows * rank
    wide = rank * columns
    return tall + wide

def place(large, down, across):
    total = large
    for a, b in zip(down, across):
        total += a * b
    return total

def train(large, tall, wide, pairs, rate):
    for token, right in pairs:
        row = row_of(large, tall, wide, token)
        gradients = gradients_of(row, right)
        down = tall[token]
        pulls = [sum([n * g for n, g in zip(numbers, gradients)]) for numbers in wide]
        for k, part in enumerate(down):
            wide[k] = [n - rate * part * g for n, g in zip(wide[k], gradients)]
        down[:] = [part - rate * pull for part, pull in zip(down, pulls)]
`,
      then: [
        "The loss on the kept help pages fell, so the thin tables learned the new job. The loss on the kept lesson rose.",
        "So it got a little worse at what it could do before: a small form of forgetting.",
        "We looked at the kept help pages to pick the learning rate. So here they are a validation set.",
      ],
    },
  ],
  links: [
    { title: "LoRA, in the LLM Course", from: "Hugging Face", url: "https://huggingface.co/learn/llm-course/chapter11/4", type: "Course", level: "Easy", length: "About 200 words", part: "“Understanding LoRA” and “Key advantages of LoRA”", why: "The idea and what you save, in a few lines.", ask: "Which parts of the model stay frozen?" },
    { title: "PEFT: the LoRA guide", from: "Hugging Face", url: "https://huggingface.co/docs/peft/main/en/conceptual_guides/lora", type: "Docs", level: "Easy", length: "About 360 words", part: "From the start to “Utils for LoRA”", why: "The library, and how to merge an adapter into the model.", ask: "How do you use an adapter without a slower call?" },
    { title: "Introduction to tuning", from: "Google", url: "https://docs.cloud.google.com/gemini/platform/models/capabilities/tuning", type: "Docs", level: "Easy", length: "About 350 words", part: "“Tuning compared to prompt design”", why: "When to prompt and when to tune.", ask: "What do you try first?" },
    { title: "LoRA: Low-Rank Adaptation of Large Language Models", from: "Hu and others", url: "https://arxiv.org/abs/2106.09685", type: "Paper", level: "Medium", length: "About 1,600 words", part: "Sections 1 and 4", why: "Why two thin tables are enough.", ask: "Why does nothing change at the start?" },
  ],
  sources: [
    { title: "LoRA: Low-Rank Adaptation of Large Language Models", from: "Hu and others", url: "https://arxiv.org/html/2106.09685v2", year: 2021, backs: "LoRA keeps the large tables and trains thin ones, and they can be merged for use." },
    { title: "LoRA, conceptual guide of PEFT", from: "Hugging Face", url: "https://huggingface.co/docs/peft/main/en/conceptual_guides/lora", year: 2026, backs: "The original table stays frozen, and PEFT adds the thin tables." },
    { title: "SFT Trainer", from: "Hugging Face, TRL", url: "https://huggingface.co/docs/trl/main/en/sft_trainer", year: 2026, backs: "The trainer takes a prompt and its answer, counts the loss on the answer, and can add thin tables with PEFT." },
    { title: "An Empirical Study of Catastrophic Forgetting in Large Language Models", from: "Luo and others", url: "https://arxiv.org/abs/2308.08747", year: 2023, backs: "Further training can lose what a model could do before." },
    { title: "Introduction to tuning", from: "Google Cloud", url: "https://docs.cloud.google.com/gemini/platform/models/capabilities/tuning", year: 2026, backs: "Try a prompt first, and keep the data in the form that the app sends." },
    { title: "Deprecations", from: "OpenAI", url: "https://developers.openai.com/api/docs/deprecations", year: 2026, backs: "OpenAI shut down its self-serve fine-tuning on 15 December 2026." },
  ],
};
