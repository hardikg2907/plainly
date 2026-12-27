import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "training-1", ask: "You want to pretrain a small model on your team’s code. A teammate says that first someone must write the right answer for each file. What do you say?", ok: 0, options: [
    o("No: the next token of each file is the answer", "Pretraining hides the next token and compares the guess with what stands there."),
    o("Yes: only a person can say whether a guess was right", "The text itself says which token came next. Nobody has to judge."),
    o("Yes: without answers, the model can’t get a loss", "The loss needs the probability of the next token in the file, and the file holds it."),
  ] },
  { id: "training-2", ask: "Two models read the same text. One has a loss of 4.1, and the other 3.2. What do you know?", ok: 1, options: [
    o("The second one gets about 3 tokens of 100 wrong", "The loss is not a share of wrong guesses. It comes from the probabilities of the right tokens."),
    o("The second one gave the right tokens more probability on this text", "A smaller loss means more probability for the tokens that stand there."),
    o("The second one writes answers that are true more often", "The loss measures the next token of this text. It does not check facts."),
  ] },
  { id: "training-3", ask: "A teammate reports a loss of 1.7 and says that the model is ready. It was measured on the training text. What do you ask for?", ok: 2, options: [
    o("More epochs, until the loss is as low as 1.0", "A lower training loss can come with a worse result on new text."),
    o("A larger learning rate, to check that 1.7 holds", "The learning rate changes the steps of training. It is not a test of the model."),
    o("The loss on text that the model never trained on", "Only that says what it does with new text."),
  ] },
  { id: "training-4", ask: "One page of your text has 1,000 tokens. How many next-token exercises does it give?", ok: 2, options: [
    o("Only one, at the very end of the page", "The model guesses at every place, and not only at the end."),
    o("About as many as the page has sentences", "A sentence does not mark an exercise. Each token after the first is one."),
    o("About 1,000, one for almost each token", "Each token after the first can be the hidden one, so it gives 999."),
  ] },
  { id: "training-5", ask: "Your training loss jumps up and down, and after an hour it is higher than at the start. What do you try first?", ok: 1, options: [
    o("A larger learning rate, to get down faster", "Larger steps overshoot even more. The jumping comes from steps that are too large."),
    o("A smaller learning rate, and watch the loss again", "A step that is too large fits one batch and ruins others."),
    o("Many more steps with the same settings", "More steps of the same size do not make each step smaller."),
  ] },
  { id: "training-6", ask: "Your validation loss falls for 3 epochs and then rises, while the training loss falls. You have 10 times more text of the same kind. What do you do?", ok: 0, options: [
    o("Add it to the training text, and keep watching both losses", "More text is a repair for overfitting, and the kept-aside text still tells you whether it helped."),
    o("Train longer on the old text first, and add it later", "Longer training on the same text makes the model fit it even more closely."),
    o("Put the kept-aside text into training too, for even more", "Then nothing is left to show what the model does with new text."),
  ] },
  { id: "training-7", ask: "A teammate puts all pages into training, also the kept-aside ones, because more text is better. What do you lose?", ok: 1, options: [
    o("Nothing, since the model learns from a larger amount of text", "It learns more, but you can no longer tell how it does on new text."),
    o("The check of how the model does on text that it never saw", "The kept-aside text is what shows overfitting. A trained page cannot."),
    o("The tokens of those pages, which leave the vocabulary", "The vocabulary is set by the tokenizer, and training does not remove tokens."),
  ] },
  { id: "training-8", ask: "You load a base model and type “Write a reply to this customer:”. It goes on with more instructions like yours. Why?", ok: 2, options: [
    o("Its parameters are still random, so it has not learned anything yet", "A model with random parameters writes letters with no sense, and not clear instructions."),
    o("Its knowledge cut-off is before the day of your request", "The cut-off limits which facts it has read. It does not change what it does with a request."),
    o("It was pretrained to continue text, and not to follow requests", "A base model continues what stands there. It takes more training to make an assistant."),
  ] },
  { id: "training-9", ask: "A model names an old version of a library as the newest, and sounds sure. What explains it, and what do you do?", ok: 0, options: [
    o("Its pretraining text ends earlier, so give it the current docs in the prompt", "It never read about the new version, so it writes the likely old one."),
    o("Its learning rate was too small, so ask again until it learns the new one", "Asking is not training. The parameters do not change."),
    o("Its validation loss was too high, so use a larger model", "A larger model has a cut-off too. It does not know what came after it."),
  ] },
];
