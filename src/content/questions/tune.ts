import type { Question } from "../types";

export const question: Question = {
  id: "tune", topic: "Fine-tuning and LoRA", text: "You decided to fine-tune. What do you prepare, and how do you check the result?",
  followUp: { from: 3, more: [] },
  parts: [
    { name: "The number to beat", text: "First I score the best prompt on a fixed test set. I write down a limit for the total, and one for each group that matters." },
    { name: "The data", text: "I write examples in exactly the form that the app sends, and check their labels. I split them into training and validation, and keep test messages out, near copies too." },
    { name: "The training", text: "I train a LoRA adapter, so the model stays frozen. I choose the steps and the learning rate on the validation set, never on the test set." },
    { name: "The check", text: "I score a few runs on the test set, group by group, and compare them with the prompt. I also test what else the app asks of the model." },
  ],
  more: [
    { q: "The job gets a new class. What now?", a: "I write examples of it, add it to the test set, train again and test again. I don’t expect a name in the prompt to be enough." },
    { q: "How many examples do you need?", a: "I measure it. I train with more and more, a few runs for each size, and stop when the middle result stops climbing." },
  ],
};
