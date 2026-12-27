import data from "../../data/training.json";
import type { Question } from "../types";

const [pages] = data.little as [(typeof data.little)[number]];

export const question: Question = {
  id: "training", topic: "Models",
  text: "How does a language model learn from plain text, and how do you know that it did not only learn the text by heart?",
  short: "How does a model learn from text, and did it only learn it by heart?",
  followUp: { from: 0, more: [] },
  parts: [
    { name: "The exercise", text: "The model guesses the next token at each place of a large text. The text holds the right answer, so nobody labels it. This is pretraining." },
    { name: "The step", text: "The loss is −ln of the probability of the right token. Each parameter that played a part moves a little against its gradient, very many times." },
    { name: "The check", text: "I keep text aside and never train on it. If the training loss falls while the validation loss rises, the model overfits. Then I stop earlier or add text. A good validation loss does not show that nothing was learned by heart, so secrets stay out of the training text." },
    { name: "The limit", text: "The result is a base model. It continues a text, and it has not read what came after its knowledge cut-off." },
  ],
  more: [
    { q: "Why does pretraining need no labelled data?", a: "The next token of the text is the label. The model guesses it, and the text shows what stood there." },
    { q: "Can a validation loss be worse than a blind guess?", a: `Yes. In our test with little text it ended at ${data.little[0]!.run.at(-1)!.kept.toFixed(1)}, and a blind guess had ${pages.blind.toFixed(1)}. A model that is sure and wrong gets a very large loss.` },
  ],
};
