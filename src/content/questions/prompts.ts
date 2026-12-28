import type { Question } from "../types";

export const question: Question = {
  id: "prompts", topic: "Prompt engineering", text: "How do you write a prompt that still works for 1,000 different inputs?",
  short: "How do you write a prompt that works for 1,000 different inputs?",
  followUp: { from: 1, more: [2] },
  parts: [
    { name: "Template and test set", text: "A prompt in an app is a template: fixed text with a gap. So before I tune it, I collect many real inputs with their right answers, and I score the template on all of them." },
    { name: "Close the decisions", text: "I say what each choice means, and I write down the rules of the business. The model can’t know these facts. What the prompt leaves open, small things decide, such as the order of a list." },
    { name: "Form and place", text: "I fix the form of the answer, and give examples in that same form. I mark where the input starts and ends. A check in code stops only some attacks, so a wrong answer must not be able to do harm." },
    { name: "Change and check", text: "I change one thing, and run the same set again. I read what got worse, and I count recall and precision of the class that matters. A small change of the total can be chance. I keep some inputs aside for the end." },
  ],
  more: [
    { q: "Does an example replace a rule?", a: "No. An example shows one decision and the form of the answer. It can’t give a fact that it does not contain, so I write the fact down." },
    { q: "Your prompt gets two more answers right out of 150. Is it better?", a: "I can’t tell from the total. I look at how many messages got better and worse. A change this small can be chance, so I add test cases of that kind." },
    { q: "Do you write prompts by hand, or let a tool search for them?", a: "Both can work, as tools such as DSPy change a prompt against a test set. The test set comes first either way. I keep some messages aside for the last score." },
  ],
};
