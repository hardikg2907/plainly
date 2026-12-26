import type { Round } from "../types";

/** How far a score of 80% can move by luck in 19 of 20 tests of the same size, in points. */
const swing = (n: number) => Math.round(196 * Math.sqrt((0.8 * 0.2) / n));
const sizes = [10, 50, 200, 1000];

export const round: Round = [
  {
    ask: "Your search has a recall@3 of 95%, but users are unhappy. You read 20 of their chats. What do you work on first?", ok: 0,
    fact: {
      say: "You sort the 20 chats into two groups. In 14, the right page was in the prompt and the answer was still wrong. In 6, people asked something that no question in your test set asks.",
      pic: "A table with two groups of chats: 14 with the right page and a wrong answer, and 6 with a question that the test set does not have.",
      panel: { p: "table", title: "20 chats with unhappy users", head: ["What you find", "Chats"], rows: [["Right page in the prompt, wrong answer", "14"], ["A question that the test set does not have", "6"]], strong: 0 },
    },
    options: [
      { text: "The answers. I check them against the pages, because most of the mistakes happen after the search", why: "In 14 of 20 chats, the search did its job. Recall can’t see these mistakes." },
      { text: "The search. I try to get from 95% to 99%, because these users are the missing 5%", why: "In 14 of the 20 chats the right page was there. A better search changes nothing for them." },
      { text: "The test set. A score of 95% can only mean that the questions are too easy", why: "The 6 new questions belong in the set. But the larger group fails for another reason." },
    ],
    strong: "Recall only tells me that the right page was found. In most of these chats it was, and the answer was still wrong. So I test faithfulness next: the answers against the pages. I also add the 6 new kinds of questions to my test set.",
  },
  {
    ask: "You add new questions to the test set. Can a model write them for you?", ok: 1,
    fact: {
      say: "Here are two questions for the page “Lost deliveries”. A customer wrote the first one. A model read the page and wrote the second one, and it uses the words of the page.",
      pic: "A table with two questions. The customer’s question shares no word with the page. The model’s question shares “courier”, “find” and “order”.",
      panel: { p: "table", title: "Two questions for one page", head: ["Who wrote it", "Question", "Words from the page"], rows: [["A customer", "My parcel never showed up", "none"], ["A model", "What happens if the courier cannot find an order?", "courier, find, order"]] },
    },
    options: [
      { text: "Yes. It has read every page, so its questions are better than the ones from customers", why: "It knows the words of the page, and a customer does not. So its questions are often too easy for the search." },
      { text: "Yes, some extra ones. I check each of them and count them separately", why: "They help with rare topics. The questions from real customers stay the base." },
      { text: "No. A question that a model wrote is worth nothing in a test", why: "That is too strict. A checked question can cover a topic that nobody has asked about yet." },
    ],
    strong: "Yes, but only as an addition. A model that has read the page often uses its words, and that makes the test too easy. So I check each question and change words that a customer would not use. I count these questions separately, and the real ones stay the base.",
  },
  {
    ask: "Now you have real questions and extra ones. How many do you need before you believe that a change is real?", ok: 2,
    fact: {
      say: `Say that a search is really right 80% of the time. With ${sizes[1]} questions, luck alone can move the score by about ${swing(50)} points up or down. With ${sizes[3]!.toLocaleString("en-US")}, it is about ${swing(1000)}.`,
      pic: `A table: with ${sizes.map((n) => `${n} questions, about ${swing(n)} points`).join("; ")}.`,
      panel: { p: "table", title: "95% confidence interval of a score of 80%", head: ["Questions", "Points up or down, about"], rows: sizes.map((n) => [n.toLocaleString("en-US"), `about ${swing(n)}`]) },
    },
    options: [
      { text: "100. From there on, luck plays no part in the result", why: "Luck gets smaller with more questions, but it never stops at one fixed number." },
      { text: "At least 1,000. With fewer questions, I can’t say anything about a change", why: "A large jump is visible with 50 questions too. You don’t have to wait for 1,000." },
      { text: "It depends on the change. A few dozen show a large jump, but not a step of 3 points", why: "With 50 questions, 3 points are one or two questions. That can be luck. On the same questions, count what got better and what got worse." },
    ],
    strong: "There is no fixed number, because it depends on how large the change is. With 50 questions I can trust a large jump, but 3 points are only one or two questions. So I count what got better and what got worse on the same questions, and look at the p-value. I collect more before I believe a small difference.",
  },
];
