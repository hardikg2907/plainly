import type { Question } from "../types";

export const question: Question = {
  id: "post", topic: "Models",
  text: "How does a program that guesses the next word become a helpful assistant?",
  short: "How does a base model become an assistant?",
  followUp: { from: 0, more: [] },
  parts: [
    { name: "The start", text: "Pretraining gives a base model. It continues a text. It may reply, and it often does not end its turn, even inside a chat template." },
    { name: "SFT", text: "It trains on good conversations in a chat template. Often only the answer counts for the loss, and its end token counts too, so it learns to stop." },
    { name: "Preferences and checks", text: "People, or a model, pick the better of two answers, and a reward model or DPO learns from the picks. Where code can check an answer, the passing tries become more likely." },
    { name: "The limits", text: "It changes behaviour and skills more than facts, so facts go into the prompt. Checks can be hacked, and a model can give up a right answer when the user pushes, so I test for both." },
  ],
  more: [
    { q: "Why not use few-shot examples in the prompt?", a: "They can get good answers from a base model. In our test it still wrote the next question itself, so the app must cut the text, and each call pays for the examples." },
    { q: "Which tokens count for the loss in SFT?", a: "Often only the answer and its end token. The model reads the question, but gets no loss there." },
  ],
};
