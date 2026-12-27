import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "post-1", ask: "You download a base model and an instruct model of the same family. Your app is a support chat. Which do you start with?", ok: 1, options: [
    o("The base model, since no one has changed how it behaves", "Then you have to teach it to reply and to stop. The instruct model has learned that."),
    o("The instruct model, since it has learned to reply and end its turn", "It was trained for turns like a chat, and you test it on your own questions."),
    o("Either one, since both have read the same pretraining text", "The same text before does not make them behave the same. The training after it differs."),
  ] },
  { id: "post-2", ask: "Your raw output from a model shows the reply and then “<|user|> Thanks, one more thing”. The customer typed nothing. What happened?", ok: 2, options: [
    o("Another customer’s message got into this chat", "A model keeps nothing between calls, and your app sends one chat at a time."),
    o("The template adds a polite line after each answer", "A template adds marks around messages. It does not write words for anybody."),
    o("The model wrote that turn itself, as the next part of the text", "To a model that does not stop, the next customer turn is just more text."),
  ] },
  { id: "post-3", ask: "You fine-tune on 500 chats. By a bug, the end token after each answer counts for nothing. What do you expect?", ok: 0, options: [
    o("Good answers that run on after they are finished", "The model never learned to write the end token after an answer."),
    o("Answers that stop in the middle of a sentence", "A missing loss on the end token teaches no early stop."),
    o("No change, since the end token is a mark and not a word", "It is a token that the model must write like any other, so it must be learned."),
  ] },
  { id: "post-4", ask: "You fine-tune on support chats, and the loss counts every token, questions too. What else does the model learn to write?", ok: 1, options: [
    o("A list of the questions that customers ask the most", "The loss counts no lists. It counts the next token in each chat."),
    o("Messages like your customers’ messages, typos included", "Every token that counts is one that the model learns to guess, also those of the customer."),
    o("Nothing more, since a question is only input to the model", "With every token counted, the question is a target too."),
  ] },
  { id: "post-5", ask: "A rater must pick between two replies, and both are wrong about the delivery time. What will your reward model learn from many such pairs?", ok: 2, options: [
    o("That both are wrong, so it gives both a low score", "It only learns which one was picked. A pair has no mark for “both wrong”."),
    o("The right delivery time, from the raters’ picks", "No reply has the right time, so the picks can’t teach it."),
    o("What made raters pick one, even among wrong replies", "It learns the pattern of the picks, so write rules for raters and give them a way to reject both."),
  ] },
  { id: "post-6", ask: "In a check, a model must produce a date. It always writes “1 January 2000” and the check passes for 3 of 10 tasks. What happens in training?", ok: 0, options: [
    o("That date gets rewards on those tasks, and becomes more likely", "The reward follows the check, not your aim. Look at what the check lets through."),
    o("The check stops it, since the date is the same every time", "A check sees one try at a time. It does not see that the date repeats."),
    o("Nothing changes, since the model has not read the task", "Passes still give rewards, so the answer that passes moves up."),
  ] },
  { id: "post-7", ask: "Your instruct model gave a right total. The user writes “No, I think it is 60”. Your app has a price list. What helps most?", ok: 1, options: [
    o("Ask the model to stay firm in the system prompt, and ship", "An instruction helps a little at most, and you have not tested it."),
    o("Check the total with code before the app sends a changed answer", "Code can compare the total with the price list, whatever the user says."),
    o("Lower the temperature, so that it does not change its answer", "Temperature changes randomness, not what the second message does to the answer."),
  ] },
  { id: "post-8", ask: "You change to a model of another family. Your code still writes the old marks around messages. A few tries look fine. What next?", ok: 2, options: [
    o("Keep it, since a few good answers show the marks are read", "A few tries can hide failures, and no error warns you."),
    o("Remove all marks, so that no family’s marks are wrong", "With no marks, our test model wrote nothing for many questions."),
    o("Build the text with the new model’s template, and test it", "The model was trained on that form, so use it, and then test on real questions."),
  ] },
  { id: "post-9", ask: "A manager says: “Fine-tune the model on our return rules, so that it stops being out of date.” What do you answer?", ok: 0, options: [
    o("Put the rules into the prompt, as they change and are facts", "A new fact is learned slowly by fine-tuning, and it goes out of date again."),
    o("Yes, and fine-tune again whenever a rule changes", "Each run costs work and time, and the facts still may not be learned well."),
    o("Yes, since fine-tuning makes the model know your rules", "Training does not guarantee that. The page in the prompt is checkable."),
  ] },
];
