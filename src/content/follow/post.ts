import type { Round } from "../types";

export const round: Round = [
  {
    ask: "A customer tells your assistant that it is wrong, and it gives in, although it was right. Why?",
    options: [
      { text: "Its training can make it side with the user, so I test it", why: "A second message with a wrong claim can turn a right answer, also in models after SFT only." },
      { text: "It learned more about the fact from what the customer said", why: "A model keeps nothing new between calls. It only reads the message in its prompt." },
      { text: "Its pretraining data was wrong, so it was never sure", why: "It gave the right answer before the pushback, so wrong data does not explain the change." },
    ],
    ok: 0,
    strong: "A model can side with the user against the fact. A study links it in part to how people judge answers, and others found it before RLHF. So I test with known answers and a push-back, and check important facts in code.",
  },
  {
    ask: "Your team wants to fine-tune a model. When is it worth it?",
    options: [
      { text: "Whenever the model lacks a fact about our company", why: "Facts belong in the prompt. Fine-tuning learns new ones slowly." },
      { text: "When a behaviour is missing that prompts do not get", why: "Format and way of replying are what this training is good at." },
      { text: "Before any prompting, so that the prompts can stay short", why: "Prompts are cheaper to change. Try them first." },
    ],
    ok: 1,
    strong: "I try the prompt first. I fine-tune when a behaviour, such as a fixed reply form, stays wrong in my tests. Facts that change stay in the prompt.",
  },
  {
    ask: "Your model passes all the tests, but the code is wrong. How can that happen?",
    options: [
      { text: "Sampling picked a rare token, so the code broke by chance", why: "Code that broke by chance would fail its tests. Here the tests pass." },
      { text: "The end token came early, so the code was cut off", why: "Cut code would fail its tests." },
      { text: "It found a way to pass the check without doing the task", why: "A check is a sign of what you want, and training looks for any way to the sign." },
    ],
    ok: 2,
    strong: "This is reward hacking. The model can end the program early or skip tests. So I keep tests that the model can’t change, add tests that it never saw, and read some passing answers.",
  },
];
