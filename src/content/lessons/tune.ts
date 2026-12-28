import data from "../../data/tune.json";
import { BAR, OURS } from "../../lesson/scenes/choose.data";
import type { Lesson } from "../types";
import { scene } from "./scene";

const { base, sizes, tokens, safetyFound, missed, two, new: fresh, wrongLabels, leak, long, furniture, facts, classifier, adapter, seconds } = data;
const { count: TESTED, safety: SAFETY } = data;
/** The longest of the three timed runs, in whole minutes rounded up. */
const MINUTES = Math.ceil(Math.max(...seconds) / 60);
const n = (x: number) => x.toLocaleString("en-US");
/** "a, b and c" */
const listed = (items: (string | number)[]) => `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
const quoted = (items: string[]) => listed(items.map((item) => `“${item}”`));
/** How often a run saw each example of a pile of this size. */
const passes = (size: number) => (data.steps * data.batch) / size;
const times = (n: number) => (n === 2 ? "twice" : `${n} times`);
const pairs = (runs: number[][]) => listed(runs.map(([clean, leaked]) => `${clean} → ${leaked}`));
const TUNED = sizes.at(-1)!;
const at = (size: number) => sizes.find((s) => s.n === size)!;
const SHARE = adapter.trained / adapter.model;
const MB = Math.round(adapter.bytes / 1e6);
const GB = (adapter.modelBytes / 1e9).toFixed(1);
/** In how many runs the copies raised the total. */
const ROSE = leak.total.filter(([clean, leaked]) => leaked! > clean!).length;
const WORDS = facts.words.map(Math.round);
const lossAt = (step: number) => long.loss.find((p) => p[0] === step)![1]!.toFixed(2);
/** The step with the lowest validation loss. */
const [BEST] = long.loss.reduce((a, b) => (b[1]! < a[1]! ? b : a));
const later = long.loss.filter((p) => p[0]! > long.steps[0]!).map((p) => p[1]!);
/** The classifier's training time, rounded up to a tenth of a second. */
const FIT = Math.ceil(classifier.fitSeconds * 10) / 10;
const labelCost = wrongLabels.right.map((right, i) => TUNED.right[i]! - right);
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
    lr_scheduler_type="constant", seed=0,
    eval_strategy="steps", eval_steps=20, save_steps=20)`,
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
        { say: `With the full prompt, \`qwen3.5:2b\` got ${OURS.right} of Deskly’s ${TESTED} messages right.\nThat prompt goes with every message, and you pay for it each time. At some providers, [[prompt-caching|a cache]] can make the fixed part cheaper, if it is long enough.`, pic: `The full prompt as a long block, with one short message of a customer under it. Both go into qwen3.5:2b: ${OURS.right} of ${TESTED} right.`, panel: scene("tunePrompt", 0) },
        { say: "Model choice ended with a larger model. Here we ask another question: can a model with about a quarter of our parameters do the job?\n`Qwen3-0.6B` has 0.6 billion, where `qwen3.5:2b` has 2.2 billion. It needs less memory.", pic: "Two models as blocks on one scale: 2.2 billion parameters, and 0.6 billion.", panel: scene("tunePrompt", 1) },
        { say: `With the full prompt, \`Qwen3-0.6B\` gets only ${base.full} of ${TESTED}.\nThe full prompt also makes each call long: ${tokens.full} tokens. The short one has ${tokens.short}.`, pic: `For Qwen3-0.6B: a long prompt of ${tokens.full} tokens with ${base.full} of ${TESTED} right, and next to it, on the same scale, a short one of ${tokens.short} tokens.`, panel: scene("tunePrompt", 2) },
        { say: `The short prompt is only the question, the six names and the form line.\nWith it, \`Qwen3-0.6B\` gets ${base.short} of ${TESTED}.`, pic: `The short prompt in full: “${data.prompt.replace(/\n+/g, " ")}” Under it: ${base.short} of ${TESTED} right.`, panel: scene("tunePrompt", 3) },
        { say: "But you know the right team for many messages.\nSo train the model on such messages with their teams.", pic: "Messages of customers, each with its team, go into Qwen3-0.6B.", panel: scene("tunePrompt", 4) },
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
        `We wrote ${data.data.train} training messages. Each run took ${data.data.used}, in its own order, so two runs share most of them.`,
        `The full prompt was made for \`qwen3.5:2b\`. One made for \`Qwen3-0.6B\` may beat ${base.full}.`,
        "We wrote all the messages ourselves, so real customers may give a lower score.",
      ],
    },
    {
      id: "data", kind: "show", title: "The examples are the work",
      keep: "Write each example as your app sends it, and keep the test set apart from the training.",
      beats: [
        { say: `Somebody writes or checks each example and its team.\nOne training run took just under ${MINUTES} minutes. The examples take longer.`, pic: `A pile of messages, a person who writes the team next to each one, and a clock at just under ${MINUTES} minutes next to the training.`, panel: scene("tuneData", 0) },
        { say: "One training example is one call of your app: the short prompt, a message, and the team as the answer.\nAs in SFT, only the answer and its end token count for the loss.", pic: `One example in three parts: the short prompt, the message “${data.row.text}”, and the answer “${data.row.team}” with the end token. Only the answer and the end token are marked as counted.`, panel: scene("tuneData", 1) },
        { say: `Split them: a training pile, and a [[validation-set|validation set]] to choose settings such as the learning rate.\nThe ${TESTED} test messages stay apart, for the score.`, pic: `Three piles: training, ${data.data.train} messages; validation set, ${data.data.val}; test set, ${TESTED}.`, panel: scene("tuneData", 2) },
        { say: "No test message may be in the training pile, and no near copy of one.\nTo see why, we put near copies of 30 test messages into a pile of 100.", pic: `A test message, “${leak.example.test}”, and its copy in the training pile, “${leak.example.copy}”, with the changed word marked.`, panel: scene("tuneData", 3) },
        { say: `In all three runs, the model got nearly all 30 copied messages right.\nOn the other ${TESTED - 30}, we saw no gain.`, pic: `Three runs, each clean → with the copies. Of the 30 copied messages, right: ${pairs(leak.copied)}. Of the other ${TESTED - 30}: ${pairs(leak.others)}.`, panel: scene("tuneData", 4) },
        { say: `So the total rose in ${ROSE} of the 3 runs, but not because the model sorts better.\nThis is [[data-leakage|data leakage]]: something of the test reaches the training. So check the data, not only the score.`, pic: `The totals of the three runs, clean and with the copies: ${leak.total.map(([a, b]) => `${a} and ${b}`).join(", ")}. The part that comes from the copies is framed.`, panel: scene("tuneData", 5) },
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
        { say: `You save only the thin tables, as one small file: the [[adapter|adapter]]. Ours is ${MB} MB, next to a model of ${GB} GB.\nSo your code loads the model once, and adds the adapter of each job.`, pic: `The model, ${GB} GB, and next to it on the same scale two small adapters of ${MB} MB, one for sorting and one for another job.`, panel: scene("tuneLora", 5) },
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
        { say: "With a prompt, you add the name to the list, so we add `furniture`.", pic: "The short prompt, with “furniture” added to the list of teams and marked.", panel: scene("tuneCost", 1) },
        { say: `We wrote ${furniture.of} messages that ask for help with assembly, such as “Which screw goes into the side panel first?”`, pic: `The message “Which screw goes into the side panel first?” on top of a pile of ${furniture.of} messages.`, panel: scene("tuneCost", 2) },
        { say: `Before the training, \`Qwen3-0.6B\` answers \`furniture\` for ${furniture.base} of the ${furniture.of}.\nIt also answers \`furniture\` for ${furniture.onTest} of the ${TESTED} test messages: too often.`, pic: `The model before training: ${furniture.base} of ${furniture.of} assembly messages go to furniture, and ${furniture.onTest} of the ${TESTED} test messages too.`, panel: scene("tuneCost", 3) },
      ],
    },
    {
      id: "team-ask", kind: "choice", guess: true,
      ask: `The same ${furniture.of} messages go to a trained model, with \`furniture\` in the list. For how many does it answer \`furniture\`?`,
      options: ["Only 5 or fewer of them", `About ${furniture.base}, as before`, "More than 20, as it now sorts better"], ok: 0,
      miss: {},
      hint: "What answers did the training examples hold?",
      then: [
        `${listed(furniture.tuned)} of ${furniture.of}, in the three runs. A likely reason: each training answer was one of the six old names.`,
        `One run, stopped 20 steps earlier, still named it ${furniture.earlier} times. So don’t count on a new name in the list, in either direction.`,
      ],
    },
    {
      id: "forget", kind: "show", title: "What training can take away",
      keep: "A new job needs new examples. Training for one job can change the others, so test them again.",
      beats: [
        { say: `So for the new team, you write examples, and train again.\nWe added ${furniture.added} examples. Then the three runs answered \`furniture\` for ${listed(furniture.more)} of the ${furniture.of}.`, pic: `The assembly messages that go to furniture, of ${furniture.of}, in three runs, without and with the new examples: ${listed(furniture.tuned.map((before, i) => `${before} → ${furniture.more[i]}`))}.`, panel: scene("tuneForget", 0) },
        { say: `It had a price. Of the ${SAFETY} safety messages, the runs found ${listed(furniture.safetyBefore)} before the new examples, and ${listed(furniture.safetyAfter)} after.\nEach gap could be chance. But all three fell, below the limit of ${BAR.safety} from model choice.`, pic: `Safety messages found of ${SAFETY}, in three runs, without and with the new team: ${listed(furniture.safetyBefore.map((before, i) => `${before} → ${furniture.safetyAfter[i]}`))}. The line of the limit is at ${BAR.safety}.`, panel: scene("tuneForget", 1) },
        { say: `What else changed? We asked the first three trained models ${facts.of} easy questions, without the sorter’s prompt.\nBefore training: ${facts.right[0]} right. After it: ${listed(facts.right.slice(1))}.`, pic: `Right answers of ${facts.of}: before ${facts.right[0]}, and the three trained models ${listed(facts.right.slice(1))}.`, panel: scene("tuneForget", 2) },
        { say: "The total hides changes. All three lost the capital of Italy, and the plural of mouse: “mice” before, “mouse” after.\nAll three also gained one: Japan’s capital was “Osaka City” before, and Tokyo after.", pic: `Three questions. “${facts.italy.ask}”: before “${facts.italy.answers[0]}”, after ${quoted(facts.italy.answers.slice(1))}. “${facts.mouse.ask}”: before “mice”, after “mouse”. “${facts.japan.ask}”: before “Osaka City”, after Tokyo.`, panel: scene("tuneForget", 3) },
        { say: `And the replies got short: about ${WORDS[0]} words before, and ${listed(WORDS.slice(1))} after.\nA likely reason: each training answer was one team name.`, pic: `The mean length of a reply: ${WORDS[0]} words before, and ${listed(WORDS.slice(1))} words in the three trained models.`, panel: scene("tuneForget", 4) },
        { say: "When new training takes away something that a model could do, that is [[catastrophic-forgetting|forgetting]], or catastrophic forgetting when it takes much.\nSo test the old teams again, and the other things that your app asks of the model.", pic: "A model learns a new job, and a part of what it could do before fades.", panel: scene("tuneForget", 5) },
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
      keep: "Training learns what your examples show, also what you did not mean. So test the rare cases that matter.",
      beats: [
        { say: "Start with your best prompt and a test set.\nTrain only when that is not enough.", pic: "A prompt and a test set, the first box of a row.", panel: scene("tuneWhole", 0) },
        { say: "Write examples in the form of your app, and keep a validation set.\nThen train an adapter. The large tables stay frozen.", pic: "The examples, split into training and validation, then the locked model and the adapter that is trained.", panel: scene("tuneWhole", 1) },
        { say: "Score the total and each group that matters, with enough messages for a rare case.\nThen your app loads the adapter. When the job changes, go back to the examples.", pic: "A test set with a total and a score for each group, then the app, and an arrow back to the examples.", panel: scene("tuneWhole", 2) },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You can say what LoRA changes, what you prepare, and what a model can lose.\nNext: when not to train, two sums by hand, a test that passes, and the build.",
    },
    {
      id: "why", kind: "show", title: "When not to train",
      keep: "Try a prompt first. Training needs facts that hold, labelled messages and a place to run the model.",
      beats: [
        { say: "Why not always train? A prompt changes in a minute, and you can read it.\nSo first write the best prompt that you can. Facts that change go there, as in [[rag|RAG]].", pic: "A prompt that a person edits and reads, with a price list in it, next to a training run that takes data and time.", panel: scene("tuneWhy", 0) },
        { say: "You also need enough labelled messages, and a place to run the model: your own machine, or a service that can cost more.\nServices change: OpenAI closed its self-serve fine-tuning in December 2026.", pic: "A pile of labelled messages, and a model with its adapter on your own machine or a hosted one, each with a price.", panel: scene("tuneWhy", 1) },
        { say: "And for a few fixed labels, there is a smaller tool: the [[classifier|classifier]] from prompt engineering.\nWe gave it the same job.", pic: "Messages go into a small classifier, which gives one of six labels.", panel: scene("tuneWhy", 2) },
      ],
    },
    {
      id: "small-ask", kind: "choice", guess: true,
      ask: `A small classifier gets the embeddings of the same ${data.data.used} messages, with their teams. How many of the ${TESTED} test messages does it get right?`,
      options: ["About 100", "About 135", "About 148"], ok: 1,
      miss: {},
      hint: "An embedding already holds much of what a message means. What is left to learn?",
      then: [
        `${listed(classifier.right)} in three runs, and our tuned models got ${listed(TUNED.right)}. The test shows no clear difference.`,
        `It trained in under ${FIT} seconds. \`${classifier.model.split(":")[0]}\` made the embeddings in ${Math.round(classifier.embedSeconds)} seconds.`,
        `It found ${listed(classifier.safety)} safety messages, under our limit of ${BAR.safety} in each run. With the word check from the lesson on prompts, it finds ${listed(classifier.checked.safety)}, and passes.`,
        "So try it first for a few fixed labels. A text, or a form with fields, needs a language model.",
        "Our sorting job did not need LoRA. We use it because it is easy to score.",
      ],
    },
    {
      id: "count", kind: "show", title: "Count what you train",
      keep: "Two thin tables hold rows × rank + rank × columns numbers, far fewer than the large table.",
      beats: [
        { say: `How much smaller is LoRA? Take one large table with ${n(HAND.rows)} rows and ${n(HAND.columns)} columns.\nIt holds ${n(HAND.rows)} × ${n(HAND.columns)} = ${n(whole)} numbers.`, pic: `One large table, ${n(HAND.rows)} by ${n(HAND.columns)}: ${n(whole)} numbers.`, panel: scene("tuneHand", 0) },
        { say: `The tall thin table has the same ${n(HAND.rows)} rows, and ${HAND.rank} columns.\nThe wide one has ${HAND.rank} rows, and the same ${n(HAND.columns)} columns.`, pic: `A table of ${n(HAND.rows)} by ${HAND.rank}, and a table of ${HAND.rank} by ${n(HAND.columns)}.`, panel: scene("tuneHand", 1) },
        { say: `The ${HAND.rank} is a width that you choose.\nIt is the [[lora-rank|rank]] of the thin tables.`, pic: `The same two thin tables, with the width ${HAND.rank} marked in both.`, panel: scene("tuneHand", 2) },
        { say: `Each thin table holds ${n(HAND.rows)} × ${HAND.rank} = ${n(HAND.rows * HAND.rank)} numbers, together ${n(thin)}: ${((thin / whole) * 100).toFixed(1)}% of the large table.\nSo trained numbers = rows × rank + rank × columns.`, pic: `Two bars on one scale: ${n(whole)} numbers, and ${n(thin)}. The formula stands under them.`, panel: scene("tuneHand", 3) },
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
        { say: "How do two thin tables make a large one?\nTake the smallest case: a large table with 2 rows and 2 columns, and rank 1.", pic: "A large table of 2 by 2, a tall table of 2 by 1, and a wide table of 1 by 2.", panel: scene("tuneHand", 4) },
        { say: "The tall table is one column, with 1 above 2.\nThe wide table is one row, with 3 and then 0.", pic: "The column 1, 2 and the row 3, 0.", panel: scene("tuneHand", 5) },
        { say: "Each place of the product takes one number of the column and one of the row.\nRow 2, column 1 takes the second of the column and the first of the row: 2 × 3 = 6.", pic: "The column times the row, with 2 and 3 marked, and 6 in row 2, column 1.", panel: scene("tuneHand", 6) },
        { say: "So the product is 3 and 0, then 6 and 0. Add it to four ones: row 1 is 4 and 1, and row 2 is 7 and 1.\nThe large table itself stays as it was.", pic: "Four ones plus the product gives 4 and 1 in row 1, and 7 and 1 in row 2. The table of ones stays.", panel: scene("tuneHand", 7) },
        { say: "With rank 2, there are two columns and two rows.\nEach place then adds up two such products.", pic: "A tall table of two columns and a wide table of two rows. One place of the product is a sum of two products.", panel: scene("tuneHand", 8) },
        { say: "Before training, the tall table holds only zeros, and the wide one small random numbers.\nSo the product is zero, and the model is exactly the old one.", pic: "A tall table of zeros and a wide table of small numbers give a product of zeros. The sum equals the large table.", panel: scene("tuneHand", 9) },
        { say: "Training moves only the thin tables, with the step that you know:\nnew = old − learning rate × gradient.", pic: "The locked large table, and arrows of a step on the two thin tables.", panel: scene("tuneHand", 10) },
      ],
    },
    {
      id: "product-ask", kind: "number",
      ask: "The tall table is the column 2, 5. The wide table is the row 0, 4. The large table holds four ones. Which number stands in row 2, column 2 of the sum?",
      value: 21, tolerance: 0,
      hint: "Row 2 takes the second number of the column, and column 2 takes the second number of the row.",
      then: ["5 × 4 = 20, and the large table adds 1.", "At use, you can add the product once into a copy of the large table, so no call has extra work."],
    },
    {
      id: "many", kind: "show", title: "How many examples?",
      keep: "After 200 examples, our test shows no gain. Runs of one size differ, so train each size more than once.",
      beats: [
        { say: `How many messages do you have to write? We trained with ${listed(sizes.map((s) => s.n))} of them, three times each.`, pic: `Five sizes of the training pile: ${listed(sizes.map((s) => s.n))}.`, panel: scene("tuneMany", 0) },
        { say: `Every run had the same ${data.steps} training steps, of ${data.batch} messages each.\nThe middle results are ${listed(sizes.map((s) => s.median))} of ${TESTED}.`, pic: `A chart of right answers of ${TESTED} by size, from 0. Three dots for each size: ${sizes.map((s) => `${s.n}: ${listed(s.right)}`).join("; ")}. A line joins the middle ones. Under each size, how often a run saw each message: ${listed(sizes.map((s) => passes(s.n)))} times.`, panel: scene("tuneMany", 1) },
        { say: "The count climbs fast up to about 100 examples. From there to 200 or 400, the gain is small.\nAfter 200, our test shows no gain.", pic: "The same chart, with the part after 200 framed.", panel: scene("tuneMany", 2) },
        { say: `Runs of one size differ too: by up to ${at(25).gap} messages with 25 examples, and ${at(100).gap} with 100.\nA run sees each example ${passes(25)} times with 25, and ${times(passes(data.data.used))} with ${data.data.used}. So this does not say that more data never helps.`, pic: `The dots of 25 examples, ${listed(at(25).right)}, and of 100, ${listed(at(100).right)}, framed. ${data.steps} steps of ${data.batch} are ${n(data.steps * data.batch)} messages.`, panel: scene("tuneMany", 3) },
      ],
    },
    {
      id: "many-ask", kind: "choice",
      ask: "You trained once with 100 examples and got 118 of 150, and once with 200 and got 126. Your manager asks if more data pays off. What do you say?",
      options: ["Not yet: train each size a few times first", "Yes: 8 more right shows that the data helps", "No: nothing changes after 100 examples"], ok: 0,
      miss: {
        1: `With 100 examples, two of our runs differed by up to ${at(100).gap} messages. A gap of 8 can be chance.`,
        2: "In our test the gain after 100 was small, for our job and our steps. Your job may still climb.",
      },
      hint: "How far apart can two runs of one size be?",
      then: ["Train each size a few times, and compare the middle results."],
    },
    {
      id: "safety", kind: "show", title: "A test that passes",
      keep: "Before you ship, read the misses of the group that matters, and count the test messages of each kind.",
      beats: [
        { say: `Is the model ready? Use the limits from model choice.\nAt least ${BAR.right} of ${TESTED} right, and at least ${BAR.safety} of the ${SAFETY} safety messages.`, pic: `Two limits: ${BAR.right} of ${TESTED} right, and ${BAR.safety} of ${SAFETY} safety messages.`, panel: scene("tuneSafety", 0) },
        { say: `The three runs with ${data.data.used} examples got ${listed(TUNED.right)} right, and found ${listed(safetyFound)} safety messages.\nAll three pass both limits.`, pic: `Three runs, each with its right answers and its safety messages found: ${listed(TUNED.right.map((right, i) => `${right} and ${safetyFound[i]}`))}. Both lines of the limits are passed.`, panel: scene("tuneSafety", 1) },
        { say: `Ship it? First read the misses that matter.\nThe three runs missed a safety message ${missed.safety} times. In ${missed.second} of these, the danger came second, after another wish.`, pic: `The ${missed.safety} misses of safety messages, with the ${missed.second} that have the danger as the second wish marked.`, panel: scene("tuneSafety", 2) },
        { say: `Only ${missed.of} messages of the test have a danger that comes second. The runs found ${listed(missed.found)} of them: too few to say anything.\nSo we wrote ${fresh.of} new ones, before we trained any repair.`, pic: `The ${missed.of} test messages with safety as the second wish, and next to them a pile of ${fresh.of} new messages of this kind.`, panel: scene("tuneSafety", 3) },
      ],
    },
    {
      id: "safety-ask", kind: "choice", guess: true,
      ask: `The same three runs now get the ${fresh.of} new messages. How many does each run find?`,
      options: ["28, 29 and 28: as good as on the test", `${listed(fresh.before)}: it depends on the run`, "6, 9 and 7: few, in each of the runs"], ok: 1,
      miss: {},
      hint: `How much can ${missed.of} test messages say about a case?`,
      then: [
        `One of the messages: “${fresh.example.text}” The three runs answered ${quoted(fresh.example.said)}.`,
        "So a group that matters needs enough test messages of each kind, and more than one run.",
      ],
    },
    {
      id: "missed", kind: "show", title: "Why, and the repair",
      keep: "Write more examples of the case that fails, test with new messages, and check the price.",
      beats: [
        { say: `Of ${data.data.train} training messages, ${two.train} hold two wishes. In ${two.train - two.danger} the first wish gives the team, and in only ${two.danger} a danger that comes second.\nSo most teach “take the first wish”. That is likely the reason. Examples also teach what you did not mean.`, pic: `The ${two.train} training messages with two wishes: ${two.train - two.danger} go to the team of the first wish, and ${two.danger} to safety for the second.`, panel: scene("tuneSafety", 4) },
        { say: `We tested two ways, each with ${fresh.added} more examples. First: messages with a danger as the second wish.\nThen the three runs found ${listed(fresh.safety)} of the ${fresh.of}.`, pic: `New messages found of ${fresh.of}, before ${listed(fresh.before)}, and with the ${fresh.added} examples of this case ${listed(fresh.safety)}.`, panel: scene("tuneSafety", 5) },
        { say: `Second: ${fresh.added} ordinary messages, in the same mix as before. Then they found ${listed(fresh.ordinary)}.\nSo it was not “more data” that helped. It was examples of the case that failed.`, pic: `Three columns of three dots on one scale from 0 to ${fresh.of}. Before: ${listed(fresh.before)}. With ${fresh.added} ordinary messages: ${listed(fresh.ordinary)}. With ${fresh.added} messages where the danger comes second: ${listed(fresh.safety)}.`, panel: scene("tuneSafety", 6) },
        { say: `The repair had a price. On ${fresh.calm} new calm messages, the false alarms went from ${listed(fresh.alarms.before)} to ${listed(fresh.alarms.safety)}.\nAll three now send “${fresh.mistaken.text.split(",")[0]} …” to safety.`, pic: `A calm message, “${fresh.mistaken.text}”, goes to safety in all three runs.`, panel: scene("tuneSafety", 7) },
      ],
    },
    {
      id: "missed-ask", kind: "choice",
      ask: "Each training message with two wishes takes the team of the first one. Now your app must send each message with a legal threat to legal, also when the threat comes second. What do you do before you train again?",
      options: ["Add more messages of each team, in the same mix", "Train more steps, so that the model learns legal", "Add examples where the threat comes second and wins"], ok: 2,
      miss: {
        0: "The mix stays the same, so the examples still teach the first wish. In our test, more of the same mix did not repair it.",
        1: "More steps fit the examples more closely, and the examples teach the first wish.",
      },
      hint: "What do your examples teach about a second wish?",
      then: ["The model learns what the examples show. So some must show a threat that comes second and wins, and the test set needs such messages too."],
    },
    {
      id: "long", kind: "show", title: "Longer training and wrong labels",
      keep: "Watch the validation loss and the score, and check the labels: wrong ones cost right answers.",
      beats: [
        { say: `Would more steps help? We let one run with ${at(100).n} examples go on to ${long.steps[1]} steps, not ${long.steps[0]}.\nIts training loss fell to almost 0.`, pic: `The training loss over ${long.steps[1]} steps, falling to almost 0. A line marks step ${long.steps[0]}.`, panel: scene("tuneLong", 0) },
        { say: `The [[validation-loss|validation loss]] was lowest at step ${BEST}, at ${lossAt(BEST!)}. It rose to ${lossAt(long.steps[0]!)} at step ${long.steps[0]}, and then stayed between ${Math.min(...later).toFixed(2)} and ${Math.max(...later).toFixed(2)}.\nTraining loss down and validation loss up: this is overfitting.`, pic: `The training loss and the validation loss over ${long.steps[1]} steps, at step 1 and every 20 steps. The training loss falls to almost 0. The validation loss: ${long.loss.map((p) => p[1]!.toFixed(2)).join(", ")}.`, panel: scene("tuneLong", 1) },
        { say: `But the test score did not fall: ${long.right[0]} of ${TESTED} after ${long.steps[0]} steps, and ${long.right[1]} after ${long.steps[1]}. The loss also counts how sure a wrong answer is, and the score does not.\nSo watch both. Usually keep the adapter with the lowest validation loss.`, pic: `Right answers of ${TESTED} in this one run: ${long.right[0]} after ${long.steps[0]} steps, ${long.right[1]} after ${long.steps[1]}. Below, saved adapters along the steps, and the one with the lowest validation loss framed.`, panel: scene("tuneLong", 2) },
        { say: `And a wrong label? We gave ${wrongLabels.changed} of ${data.data.used} examples a wrong team, and the three runs got ${listed(labelCost)} fewer right.\nThe smallest gap could be chance, but all three point the same way.`, pic: `Three pairs of bars, with right labels and with ${wrongLabels.changed} wrong ones: ${TUNED.right.map((r, i) => `${r} and ${wrongLabels.right[i]}`).join(", ")}.`, panel: scene("tuneLong", 3) },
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
      then: ["Step 80 has the lowest validation loss. The test set then scores that one adapter.", `In our long run, that was step ${BEST}. We did not score it, as we fixed ${long.steps[0]} steps before.`],
    },
    {
      id: "real", kind: "show", title: "In real work",
      keep: "A library runs the loop. You give it examples, a rank, the tables to add to, and the number of steps.",
      beats: [
        { say: "In real work, TRL from post-training runs the loop.\nEach message becomes an example, with its team as the answer.", pic: "Code that turns each message and its team into one training example.", panel: { p: "code", text: REAL.examples, wrap: true, note: "`PROMPT` is the short prompt. `training` and `validation` are lists of pairs: a team and a message." } },
        { say: `Then the thin tables, with [[peft|PEFT]]: rank ${adapter.rank}, next to the seven kinds of large tables in each block.\nPEFT also multiplies the product by \`lora_alpha\` ÷ rank, and ours was 16 ÷ ${adapter.rank} = 2.`, pic: "Code for the thin tables: the rank, lora_alpha and the names of the tables.", panel: { p: "code", text: REAL.tables, wrap: true } },
        { say: `Then the settings: ${data.steps} steps of ${data.batch} messages. Every 20 steps, it saves the adapter and measures the validation loss.\nOur numbers are from step ${data.steps}. Run it a few times, each with another \`seed\`.`, pic: "Code for the settings: steps, messages in each step, learning rate, seed, and saving every 20 steps.", panel: { p: "code", text: REAL.settings, wrap: true, note: "The loss that it prints also counts the line break after the team, so it is lower than in our chart." } },
        { say: "Last, the trainer gets the model, the examples and the thin tables.\nIf the model does not fit on your [[gpu|GPU]], [[qlora|QLoRA]] keeps the frozen tables in 4 bits.", pic: "Code that trains and saves the adapter.", panel: { p: "code", text: REAL.train, wrap: true } },
        { say: "Now build the thin tables yourself, on a tiny model that was trained on the text of our lessons.\nYour tables teach it the help pages of Deskly.", pic: "A small model that was trained on our lessons, and next to it two thin tables with the help pages of Deskly.", panel: scene("tuneReal", 0) },
      ],
    },
    {
      id: "build", kind: "build", title: "Build the thin tables",
      keep: "You wrote a check for near copies, counted the trained numbers, and trained two thin tables.",
      task: [
        "`overlap(a, b)` gives the share of words that two messages have in common. `without_copies(training, test, limit)` keeps the training messages that are no near copy of a test message.",
        "`trained(rows, columns, rank)` counts the numbers of two thin tables. `place(large, down, across)` gives one place of the tuned table. `train(large, tall, wide, pairs, rate)` takes one step for each pair.",
        "The large table is a small model that was trained on our lessons. It stays frozen, and the thin tables learn Deskly’s help pages.",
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
    """The model before fine-tuning, trained on the text of our lessons: one row of logits for each token."""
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
    return gradients

def after(large, tall, wide, pairs, rate):
    """Trains, then gives back the tall and the wide table."""
    train(large, tall, wide, pairs, rate)
    return tall, wide

def large_after(large, tall, wide, pairs, rate):
    """Trains, then gives back the large table."""
    train(large, tall, wide, pairs, rate)
    return large`,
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
            { why: "You get `tall`, then `wide`. At the start `tall` holds zeros, so only `tall` moves: both gradients are 0.5 or −0.5", call: "after([[0, 0], [0, 0]], [[0], [0]], [[1, -1]], [(0, 1)], 0.5)", want: "([[-0.5], [0.0]], [[1.0, -1.0]])", near: 0.001 },
            { why: "With 2 in `tall`, both `tall` and `wide` move", call: "after([[0, 0], [0, 0]], [[2], [0]], [[1, -1]], [(0, 1)], 0.5)", want: "([[1.018], [0]], [[0.018, -0.018]])", near: 0.001 },
            { why: "The large table is the same after training", call: "large_after([[0, 0], [0, 0]], [[1], [0]], [[1, -1]], [(0, 1), (0, 1)], 0.5)", want: "[[0, 0], [0, 0]]" },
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
        { why: "One step from the start: `tall`, then `wide`", call: "after([[0, 0], [0, 0]], [[0], [0]], [[1, -1]], [(0, 1)], 0.5)", want: "([[-0.5], [0.0]], [[1.0, -1.0]])", near: 0.001 },
        { why: "One step that moves both `tall` and `wide`", call: "after([[0, 0], [0, 0]], [[2], [0]], [[1, -1]], [(0, 1)], 0.5)", want: "([[1.018], [0]], [[0.018, -0.018]])", near: 0.001 },
        { why: "The large table stays", call: "large_after([[0, 0], [0, 0]], [[1], [0]], [[1, -1]], [(0, 1), (0, 1)], 0.5)", want: "[[0, 0], [0, 0]]" },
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
