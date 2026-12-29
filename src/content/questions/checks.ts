import type { Question } from "../types";

export const question: Question = {
  id: "checks", topic: "Choosing a grader", text: "Your feature writes free text, so there is no single right answer. How do you test it?",
  followUp: { from: 0, more: [0, 1, 2, 3] },
  parts: [
    { name: "Split the mark", text: "I don’t compare the whole text, as many replies can be right. I ask small questions with yes or no, one for each criterion, such as each number and each promise. That list is the rubric." },
    { name: "Pick a grader", text: "For each criterion I take the cheapest grader that can see it. Code checks what a rule can name, such as a date or an order number. A model judges meaning, and a person reads what is new or serious." },
    { name: "Pass or fail", text: "I start with pass or fail for one named failure, as a fail then says what to repair. A scale works when each step has its own written rule." },
    { name: "Test the grader", text: "I run each grader on graded replies it was not made from. I count the good ones it fails, and the bad ones it catches for its own failure. Checks that need a written right answer run on the test set only." },
  ],
  more: [
    { q: "Why not compare each reply with a good one?", a: "A close score says that two texts look alike, not that the facts are right. A wrong date changes one word, and a right reply can use all other words." },
    { q: "A check fails good replies. What is wrong?", a: "I read the replies that it fails. When they are right, the check is wrong, so I change its rule and test it on other replies." },
    { q: "Can code check everything?", a: "No. Code can look for a number, a word or a date. It can’t tell that a reply claims what the page lacks." },
    { q: "How much does it cost to grade with a model?", a: "I multiply the calls by the tokens and the price of each token. Code costs almost nothing, so I use it first." },
  ],
};
