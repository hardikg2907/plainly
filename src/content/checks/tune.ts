import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "tune-1", ask: "You want to fine-tune a model to tag support tickets. Nobody has scored the current prompt. What do you do first?", ok: 1, options: [
    o("Collect many thousands of tickets to train on", "You don’t know yet if you need training at all, or how good it has to be."),
    o("Score the best prompt on a labelled test set", "This gives the number to beat, and shows if a prompt is already good enough."),
    o("Train a small adapter and read some answers", "A few answers that look right are no score, and you have nothing to compare them with."),
  ] },
  { id: "tune-2", ask: "Your app sends each ticket with its subject line first. A teammate builds training rows from the ticket text only. What do you change?", ok: 0, options: [
    o("Build each row in the form that the app sends", "The model learns the form that it sees in training, so it should be the form that it gets later."),
    o("Train more steps, so that the form matters less", "More steps fit the wrong form more closely. They do not teach the form of the app."),
    o("Add subject lines to the test tickets only", "Then the test asks a form that the training never showed, and the app sends subjects anyway."),
  ] },
  { id: "tune-3", ask: "A tuned model passes your total: 91 of 100, up from 82. 8 of the 100 are reports of billing fraud. What do you put in your report?", ok: 2, options: [
    o("The total of 91, as it passed your limit", "A total can pass while most of the 8 fraud reports are missed."),
    o("The training loss, which is close to 0", "It is about rows that the model trained on, not about new tickets or one group."),
    o("How many of the 8 fraud reports it found", "The group that matters has its own count. The total can’t show it."),
  ] },
  { id: "tune-4", ask: "To get more training data, a teammate rewords each test review a little and adds it. The score jumps. What do you say?", ok: 2, options: [
    o("Keep it, as more training data gives a better model", "These rows are the test in other words. The score counts answers that the model has seen."),
    o("Keep it, as no review is copied word for word", "A near copy still shows the model the answer to a test case."),
    o("Take those rows out, and train once more", "Then the test measures new reviews again, which is what the score is for."),
  ] },
  { id: "tune-5", ask: "One model sorts German tickets and French tickets. You fine-tune it with LoRA, once for each language. What do you store?", ok: 1, options: [
    o("Two full copies of the model, one for each", "LoRA leaves the large tables alone, so one copy of them serves both."),
    o("One model and two adapters, one for each", "The model stays frozen, and each language has its own thin tables."),
    o("One adapter, trained on French after German", "The French training can take away what the German training added."),
  ] },
  { id: "tune-6", ask: "You fine-tuned a model to answer with one label. Now a teammate also wants it to write summaries, with the adapter. What do you expect?", ok: 0, options: [
    o("The summaries may change, so test them first", "The adapter changes each call that uses it. Frozen tables do not keep the behaviour."),
    o("Summaries stay as before, as the tables are frozen", "The large tables stay, and the model still works with their sum with the thin ones."),
    o("It can only write labels now, so summaries fail", "Training changed it, and did not remove its language. A test says how much changed."),
  ] },
  { id: "tune-7", ask: "Your tuned sorter knows five departments. The company adds a sixth. What do you plan?", ok: 2, options: [
    o("Add its name to the prompt, and ship it", "A trained model may not take up a new name from the list. Test before you rely on it."),
    o("Nothing, since the model reads the whole list", "Reading a name is not the same as choosing it. Test tickets for the new department."),
    o("New examples of it, a new run and a new test", "The training data defines what the model learned to do, and it has nothing about the sixth."),
  ] },
  { id: "tune-8", ask: "One run with 150 examples gets 83 of 100, and one with 300 gets 86. Can you say that 300 is better?", ok: 0, options: [
    o("No, not from one run of each size", "Two runs of one size can differ by more than 3. Run each a few times."),
    o("Yes, since 86 is more than 83", "A gap of 3 in 100 can come from the order of the data or the random start."),
    o("No, since more data stops helping at 100", "That point depends on the job and the steps. Measure it for yours."),
  ] },
  { id: "tune-9", ask: "A shop wants to fine-tune a model so that it knows today’s stock. What do you tell them?", ok: 1, options: [
    o("Fine-tune each night on the new stock", "New facts are learned slowly, and the stock changes again before the model knows it."),
    o("Put the stock into the prompt of each call", "Facts that change belong in the prompt, where you can read and change them."),
    o("Fine-tune once, and the model reads updates", "Training does not connect the model to your data. It only sees what you send."),
  ] },
];
