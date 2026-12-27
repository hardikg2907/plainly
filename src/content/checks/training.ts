import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "training-1", ask: "You train a model on 100,000 old support chats, and some of them hold wrong answers. What do you do before the training?", ok: 0, options: [
    o("Take out or repair the wrong answers", "Training counts what stands in the text as right, so the model learns to write the wrong ones too."),
    o("Nothing, as the right answers are more frequent and win", "A frequent answer gets more probability. The wrong ones are still learned, and can be written."),
    o("Nothing, as wrong answers give a high loss and are ignored", "A high loss gives a larger change towards them. Nothing is ignored."),
  ] },
  { id: "training-2", ask: "Two models read the same text with the same tokenizer. One has a loss of 4.1, and the other 3.2. What do you know?", ok: 1, options: [
    o("The second one gets about 3 tokens of 100 wrong", "The loss is not a share of wrong guesses. It comes from the probabilities of the right tokens."),
    o("The second one gave the right tokens more probability on this text", "A smaller loss means more probability for the tokens that stand there."),
    o("The second one writes answers that are true more often", "The loss measures the next token of this text. It does not check facts."),
  ] },
  { id: "training-3", ask: "Your validation loss is very low. Then you see that many kept-aside pages are near copies of training pages. What do you do?", ok: 2, options: [
    o("Keep the number, as the pages are not exactly the same", "A near copy was nearly trained on. The model has almost seen the answers."),
    o("Train for more epochs, until the two losses meet", "More epochs teach the training text more closely, and the copies with it."),
    o("Take the copies out of one pile, and measure again", "Only text that the model has not seen says how it does on new text."),
  ] },
  { id: "training-4", ask: "After a few steps your loss is 0.02, also on new text. What do you check first?", ok: 1, options: [
    o("Whether the text is long enough for the model", "A long text does not explain a loss near zero on new text."),
    o("Whether the model can see the token that it should guess", "A token may only look back. If it can see ahead, it copies the answer, and the loss is close to 0."),
    o("Whether the learning rate is too small for so many steps", "A small rate makes the loss fall slowly. It does not make it near 0 in a few steps."),
  ] },
  { id: "training-5", ask: "Your training loss jumps up and down, and after an hour it is higher than at the start. What do you try first?", ok: 1, options: [
    o("A larger learning rate, to get down faster", "Larger steps overshoot even more. The jumping comes from steps that are too large."),
    o("A smaller learning rate, and watch the loss again", "A step that is too large fits one batch and ruins others."),
    o("Many more steps with the same settings", "More steps of the same size do not make each step smaller."),
  ] },
  { id: "training-6", ask: "You can’t get more text. The validation loss falls until epoch 4 and then rises. What do you do?", ok: 0, options: [
    o("Keep the model of epoch 4", "Later epochs only fit the training text more closely, and do worse on new text."),
    o("Train for more epochs, until the validation loss falls again", "Nothing in more epochs of the same text promises a second fall. Stop where it was lowest."),
    o("Copy each page ten times into the training text", "The same text again is like more epochs, and adds nothing new."),
  ] },
  { id: "training-7", ask: "Your validation loss is good. The training text held the phone numbers of customers. What do you do?", ok: 2, options: [
    o("Ship it, as a good validation loss shows that it did not memorise", "It can still repeat single passages, even when it does well on new text."),
    o("Add a rule to the prompt that forbids phone numbers", "A prompt is a request. The numbers stay inside the parameters."),
    o("Take the numbers out of the text, and train again", "A model can write out text that it learned by heart, so secrets stay out of the training text."),
  ] },
  { id: "training-8", ask: "Your support app uses a downloaded model whose name ends in “Base”. It answers a question with more questions. What do you do first?", ok: 1, options: [
    o("Lower the temperature, so that it writes less random text", "The model still continues the text. Lower temperature only makes it repeat more."),
    o("Look for a version of the model that was trained to answer", "A base model continues text. Answering needs more training, which that version has had."),
    o("Train it again on your help pages with the same loop", "That teaches it your pages as text to continue, not to answer requests."),
  ] },
  { id: "training-9", ask: "You tried ten saved models and chose the best on the validation text. Its number goes into a report to a customer. What do you do?", ok: 0, options: [
    o("Measure the chosen model once on a test set that no choice used", "The best of ten on one text looks a little too good. Only new text gives an honest number."),
    o("Report the validation number, as the text was never trained on", "It was not trained on, but you chose the model by it, so it is a little too good."),
    o("Report the mean of the ten validation numbers", "The mean belongs to no model that you ship."),
  ] },
];
