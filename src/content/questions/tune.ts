import type { Question } from "../types";

export const question: Question = {
  id: "tune", topic: "Fine-tuning and LoRA", text: "You decided to fine-tune. What do you prepare, and how do you check the result?",
  short: "You fine-tune a model. What do you prepare, and how do you check it?",
  followUp: { from: 3, more: [1, 2] },
  parts: [
    { name: "The number to beat", text: "First I score the best prompt on a fixed test set, and for a few fixed labels a small classifier too. I write down a limit for the total, and one for each group that matters." },
    { name: "The data", text: "I write examples in exactly the form that the app sends, and check their labels. I split them into training and validation, and keep test messages out, near copies too." },
    { name: "The training", text: "I train a LoRA adapter, so the model stays frozen. I choose the steps and the learning rate on the validation set, never on the test set. I train a few times, each with another seed." },
    { name: "The check", text: "I score each run group by group, against the number to beat. For a rare case that must not fail, I write new test messages. I also test what else the app asks of the model." },
  ],
  more: [
    { q: "The job gets a new class. What now?", a: "I write examples of it, add it to the test set, train again, and test the old classes too. I don’t expect a new name in the prompt to be enough." },
    { q: "Six fixed labels and 400 examples. Do you fine-tune a language model?", a: "Not first. I try a small classifier on embeddings, which trains fast, and hold it to the same limits. I fine-tune when the answer must be text or a form, or when a test shows that it does better." },
    { q: "Where do the labels come from?", a: "Often a larger model writes the first labels, and a person checks a part of them. I check the provider’s terms first, as some forbid training a model that competes with theirs. People label the test set." },
    { q: "How many examples do you need?", a: "I measure it. I train with more and more, a few runs for each size, and stop when the middle result stops climbing." },
  ],
};
