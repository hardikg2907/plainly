import scan from "../../data/docs-scan.json";
import type { Round } from "../types";

const [code, misread] = scan.read[0]!;

export const round: Round = [
  {
    ask: "Your program read 500 files over the weekend and reported no error. Your boss asks if it worked. What do you do?",
    options: [
      { text: "Say yes, because every file went through to the end", why: "Mixed columns and lost column names give no error. The end of the run says nothing about the text." },
      { text: "Print a sample of each kind of file, and read it next to the file", why: "You see what the search will get, and you find the broken kinds before the customers do." },
      { text: "Count the words of each file, and check that no file is empty", why: "This finds empty files only. Mixed columns have all their words." },
    ],
    ok: 1,
    strong: "No error only says that the run ended. I take a few files of each kind and read their text next to them. I look at columns, tables and scans first, because they break without a message.",
  },
  {
    ask: "A customer gets a wrong stock count. The log shows that the right table row was in the prompt. Where do you look?",
    options: [
      { text: "At the row as the model got it, and whether it names its columns", why: "Without names, the row is a list of numbers, and the model has to guess which one is the stock." },
      { text: "At the embedding model, because it should give this row a higher score", why: "The row was found and sent. A higher score changes nothing in its text." },
      { text: "At the language model, because a larger one would know the columns", why: "No model can know the order of the columns of your table. The row has to say it." },
    ],
    ok: 0,
    strong: "I read the row exactly as it stands in the prompt. If it is only values, I write the column names into each row. Then I ask the same questions again and read the answers.",
  },
  {
    ask: "Customers can’t find serial numbers that are printed on your scanned stock sheet. What is your plan?",
    fact: {
      say: "We read one sheet with OCR.\nAll prices were right, and some codes were not.",
      pic: `A table of the test. One code on the paper was ${code}, and the text had ${misread}.`,
      panel: { p: "table", title: "One sheet, read by a program", head: ["What", "Result"], rows: [["Wrong codes", `${scan.wrong} of ${scan.codes}`], ["Wrong prices", `${scan.wrongPrices} of ${scan.prices}`], ["One wrong code", `${code} read as ${misread}`]], strong: 0 },
    },
    options: [
      { text: "Lower the lowest allowed score, so that near codes also count", why: "A close code can belong to another device. Then the customer gets a wrong part." },
      { text: "Ask the model to repair the codes when it writes the answer", why: "The model can’t see the paper. It would guess, and a guess can be another real code." },
      { text: "Compare the text with the paper, and check codes against a list", why: "You find which characters are mixed, and the list shows codes that do not exist." },
    ],
    ok: 2,
    strong: "I compare a sample of codes with the paper, character by character. Then I check each code against the list of real codes, if we have one. A code that fits no list goes to a person. A better scan can bring back codes that are missing, but O and 0 still look alike.",
  },
];
