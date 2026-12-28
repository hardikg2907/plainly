import type { Question } from "../types";

export const question: Question = {
  id: "fields", topic: "Document extraction", text: "How do you turn 10,000 invoices into rows, and know which ones are wrong?",
  followUp: { from: 0, more: [] },
  parts: [
    { name: "Read and extract", text: "Give a multimodal model a picture of each page, or take out the text first with parsing or OCR. The model fills a schema with the fields. Its instructions say to copy each value as it is printed, and to write null when there is none." },
    { name: "Check in code", text: "Bring each value into one form, and count money in whole cents. Check each line, the lines against the net, and net plus tax against the total. Look up what you can in your own data, such as your suppliers and your own order numbers." },
    { name: "Read a second time", text: "Read each invoice again, by another way, and compare. Send it to a person when a sum fails, a value is null or the two reads differ. Show the person the page before the model’s value." },
    { name: "Sample and measure", text: "Checks do not catch all of it, so a person also checks a random part of the accepted ones. Count whole invoices that are wrong on your own test set. Choose the rules by what a wrong booking and a check cost." },
  ],
  more: [
    { q: "Why is a high share of right values not enough?", a: "A booking needs all values of an invoice to be right, and one invoice holds many. In our test, 97 of 100 values were right, and only 77 of 100 invoices. So count whole invoices." },
    { q: "Why not run the same read twice?", a: "A second sample reads the same input, so it often makes the same mistake. A read made another way gets another input. In our test, it repeated far fewer of the wrong values." },
    { q: "When is a template the better tool?", a: "When you have few layouts that stay the same. A template finds each value by its place or a pattern, with no model. Each new or changed layout needs work, so count how often that happens." },
  ],
};
