import type { Question } from "../types";

export const question: Question = {
  id: "fields", topic: "Document extraction", text: "How do you turn 10,000 invoices into rows, and know which ones are wrong?",
  short: "How do you turn 10,000 invoices into rows, and find the wrong ones?",
  followUp: { from: 0, more: [3] },
  parts: [
    { name: "Read and extract", text: "Give a multimodal model a picture of each page, or take out the text first with parsing or OCR. The model fills a schema with the fields. Its instructions say to copy each value as it is printed, and to write null when there is none. Give a value that looks like a wanted one, such as the due date, a field of its own." },
    { name: "Check the sums", text: "Bring each value into one form, and count money in whole cents. Check each line, the lines against the net, and net plus tax against the total. Give each cost, such as a discount, a field of its own. Let a person look when the two dates are the same day." },
    { name: "Ask your own data", text: "Look up the supplier, your own order numbers and the form of the supplier’s invoice numbers. Look for the same invoice in your books. Write these checks down, then try them on invoices that you did not use to choose them." },
    { name: "A person and a sample", text: "Send what fails to a person, and show the page before the model’s value. A person also checks a random part of the accepted ones. Add a second read only when on your test set it stops many wrong ones and few right ones." },
  ],
  more: [
    { q: "Why is a high share of right values not enough?", a: "A booking needs all values of an invoice to be right, and one invoice holds many. In our test, 97 of 100 values were right, and only 77 of 100 invoices. So count whole invoices." },
    { q: "Does a second read help?", a: "Only if it is right where the first is wrong, and agrees where the first is right. In our test, it stopped about as many wrong ones as a pick by chance. So count both, before you keep it." },
    { q: "You have 10,000 invoices tonight. How do you run the job?", a: "I use a batch API if up to 24 hours is soon enough, or else a queue with a few calls at once. I save the state of each invoice, so a crash costs nothing twice. What fails goes to a person." },
    { q: "When is a template the better tool?", a: "When you have few layouts that stay the same. A template finds each value by its place or a pattern, with no model. Each new or changed layout needs work, so count how often that happens." },
  ],
};
