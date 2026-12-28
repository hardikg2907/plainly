import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "tune-1", ask: "You want to fine-tune a model to tag support tickets. Nobody has scored the current prompt. What do you do first?", ok: 1, options: [
    o("Collect many thousands of tickets to train on", "You don’t know yet if you need training at all, or how good it has to be."),
    o("Score the best prompt on a labelled test set", "This gives the number to beat, and shows if a prompt is already good enough."),
    o("Train a small adapter and read some answers", "A few answers that look right are no score, and you have nothing to compare them with."),
  ] },
  { id: "tune-2", ask: "Your app sends each ticket with its subject line first. A teammate builds training examples from the ticket text only. What do you change?", ok: 0, options: [
    o("Build each example as the app sends it", "The model learns the form that it sees in training, so it should be the form that it gets later."),
    o("Train more steps, so that the form matters less", "More steps fit the wrong form more closely. They do not teach the form of the app."),
    o("Add subject lines to the test tickets only", "Then the test asks a form that the training never showed, and the app sends subjects anyway."),
  ] },
  { id: "tune-3", ask: "Your limit is to find 9 in 10 fraud reports. The test set holds 5 of them, and the tuned model found all 5. What do you report?", ok: 1, options: [
    o("It passes, as 5 of 5 is over 9 in 10", "A model that finds 8 in 10 still finds all 5 about one time in three."),
    o("Too few to tell, so add more to the test", "Five cases can’t tell 9 in 10 from 8 in 10. More real fraud reports in the test can."),
    o("It passes, and the total shows it too", "The total says nothing about one small group."),
  ] },
  { id: "tune-4", ask: "To get more training data, a teammate rewords each test review a little and adds it. The score jumps. What do you say?", ok: 2, options: [
    o("Keep it, as more training data gives a better model", "These examples are the test in other words. The score counts answers that the model has seen."),
    o("Keep it, as no review is copied word for word", "A near copy still shows the model the answer to a test case."),
    o("Take them out, and train once more", "Then the test measures new reviews again, which is what the score is for."),
  ] },
  { id: "tune-5", ask: "One model sorts German tickets and French tickets. You fine-tune it with LoRA, once for each language. What do you store?", ok: 1, options: [
    o("Two full copies of the model, one for each", "LoRA leaves the large tables alone, so one copy of them serves both."),
    o("One model and two adapters, one for each", "The model stays frozen, and each language has its own thin tables."),
    o("One adapter, trained on French after German", "The French training can take away what the German training added."),
  ] },
  { id: "tune-6", ask: "An app must turn each complaint into the product, the date and a one-line summary. A teammate plans a classifier on embeddings, since it did well at sorting. What do you say?", ok: 0, options: [
    o("It can’t write that, so use a language model", "A classifier only picks one of its labels. A date and a summary have to be written."),
    o("Train one classifier for all three of these fields", "Products may be a fixed list, but each summary is new text, and no list holds it."),
    o("A classifier works, if it gets enough examples", "More examples give it no way to write. Its answers stay the labels that it learned."),
  ] },
  { id: "tune-7", ask: "Your tuned sorter knows five departments. The company adds a sixth. What do you plan?", ok: 2, options: [
    o("Add its name to the prompt, and ship it", "A trained model may not take up a new name from the list. Test before you rely on it."),
    o("Nothing, since the model reads the whole list", "Reading a name is not the same as choosing it. Test tickets for the new department."),
    o("New examples of it, then test all six again", "Training on the sixth can also change how the model sorts the five that it knows."),
  ] },
  { id: "tune-8", ask: "Two people label your training messages. For “the drawer sticks, can I send it back?”, one writes returns and the other repairs. What do you do before you train?", ok: 0, options: [
    o("Agree on one rule, and label such messages again", "The model learns what the labels show, so the same case must get the same team."),
    o("Train on both labels, so that it learns both views", "Two answers for one case teach no rule, and the test still has to pick one of them."),
    o("Drop each message where the two labels differ", "Then training never shows the hard cases, and customers will keep sending them."),
  ] },
  { id: "tune-9", ask: "A shop wants to fine-tune a model so that it knows today’s stock. What do you tell them?", ok: 1, options: [
    o("Fine-tune each night on the new stock", "New facts are learned slowly, and the stock changes again before the model knows it."),
    o("Put the stock into the prompt of each call", "Facts that change belong in the prompt, where you can read and change them."),
    o("Fine-tune once, and the model reads updates", "Training does not connect the model to your data. It only sees what you send."),
  ] },
];
