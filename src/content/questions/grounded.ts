import type { Question } from "../types";

export const question: Question = {
  id: "grounded", topic: "Search", text: "The right page was in the prompt, and the answer is still wrong. What do you do?",
  short: "The right page was in the prompt. Why is the answer wrong?",
  followUp: { from: 1, more: [0, 1] },
  parts: [
    { name: "Find the place", text: "I look at the steps of one wrong answer, from the front: the search, the prompt, the answer. Then I ask several times with only the right page. If the answers get much better, the other pages were distractors." },
    { name: "Help the model", text: "I send a few good chunks. I ask for a quote for each claim, and I allow “I don’t know”." },
    { name: "Check the answer", text: "Code checks that each quote is really on the page. Then a person or an LLM judge checks that the quote backs up the claim." },
    { name: "The price", text: "A strict instruction can also refuse good questions. So I count two errors: wrong answers, and wrong refusals, when the page has the answer." },
  ],
  more: [
    { q: "Would a larger model fix it?", a: "Sometimes. If the answer is wrong with only the right page in the prompt, I try a stronger model. First I read the page myself, because the text may be unclear." },
    { q: "Where in the prompt do you put the best page?", a: "In some tests, models were lost in the middle: they used the start and the end of a long prompt best. Other tests saw no clear effect. So I keep the prompt short, and I test the order on our own questions." },
  ],
};
