import type { Question } from "../types";

export const question: Question = {
  id: "docs", topic: "Search", text: "Your assistant answers well from your help pages, and badly from your PDF files. Why, and what do you do?",
  short: "Answers from PDF files are bad. Why, and what do you do?",
  followUp: { from: 1, more: [0, 1] },
  parts: [
    { name: "Look first", text: "I print the extracted text of a few files and read it next to them. A bad read gives no error." },
    { name: "The cause", text: "A PDF stores text at positions, so columns can mix and table numbers can lose their column names. A scan can turn one character into another." },
    { name: "The repair", text: "I read one column after the other, and write the column names into each row. For scans, I check codes and numbers." },
    { name: "Changes", text: "I save a hash of each file, so that I read changed files again and remove the text of deleted ones." },
  ],
  more: [
    { q: "Which library do you use to read PDFs?", a: "It depends on the files. I try a few on our own files and read what comes out. A table tool can find no row at all with its normal settings." },
    { q: "How do you know that the repair helped?", a: "I ask the same questions before and after, and I read the answers. The search can find the same rows while the answers change." },
    { q: "What do you do with a bad scan?", a: "I scan again at a higher quality if I can. I check codes against a list, and a person checks the ones that fit no list." },
  ],
};
