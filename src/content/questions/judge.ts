import type { Question } from "../types";

export const question: Question = {
  id: "judge", topic: "LLM as a judge", text: "You use one model to grade the answers of another. Why should anyone trust that grade?",
  followUp: { from: 0, more: [0, 1, 2] },
  parts: [
    { name: "Test the judge", text: "Nobody should trust it before a test. I run the judge on replies with a known grade, good and bad ones, and compare each verdict with the grade." },
    { name: "Count two rates", text: "I report TPR, the share of the good replies that pass, and TNR, the share of the bad ones that fail. Agreement alone hides a judge that passes everything. From both rates, I can estimate the true pass rate, when the new replies are like the graded ones." },
    { name: "Repair and decide honestly", text: "I shape the judge prompt on one part of the graded replies, and measure on another. I set limits before. When a 95% range reaches across a limit, the replies are too few, and a person still decides." },
    { name: "Know its limits", text: "I check what it needs, such as a right answer, which live replies don’t have. I let code decide dates and sums, give one judge one failure, and validate again after a new prompt or model." },
  ],
  more: [
    { q: "It agrees with the grades 90% of the time, and 90% of the replies are good. What does that tell you?", a: "Very little. A judge that passes everything agrees 90% too. I need TPR and TNR, and above all how many bad replies it catches." },
    { q: "Your judge likes long replies. What do you do?", a: "I test it with the same facts in a short and a long reply. If the verdicts differ, I change the prompt or the model, and measure again on graded replies." },
    { q: "When is code better than a judge?", a: "When the right result has one exact form, such as a date, a sum, a length or a word that must not appear. Code costs almost nothing, and gives the same result each time." },
  ],
};
