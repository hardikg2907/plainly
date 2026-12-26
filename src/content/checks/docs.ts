import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "docs-1", ask: "A new supplier sends a PDF catalogue. Your program reads it and reports no error. What do you do next?", ok: 1, options: [
    o("Add it to the search, because a broken file would have caused an error", "A program can mix columns or lose column names, and still report no error."),
    o("Print the text of a few pages, and read it next to the file", "Only your eyes can tell whether the text says what the page says."),
    o("Test the search with three queries, and add the file if they all work", "Three queries can miss a broken table. The text itself shows it at once."),
  ] },
  { id: "docs-2", ask: "A newsletter has two columns. The assistant gives a delivery time with the price of another service. What is the likely cause?", ok: 0, options: [
    o("The program read line by line across both columns", "So lines of two subjects ended up next to each other."),
    o("The embedding model is too small to keep two subjects apart", "Look at the text first. The subjects were already mixed before any embedding."),
    o("The temperature is too high, so the model mixes up its facts", "A lower temperature can’t separate two columns in the text."),
  ] },
  { id: "docs-3", ask: "A table of opening hours turns into rows such as “Pune | 9 | 18 | 10”. Which text do you give the search?", ok: 2, options: [
    o("The rows as they are, because the search finds “Pune” in them", "The search may find the row. The model can’t tell what 10 stands for."),
    o("Only the city names, and the numbers in an instruction", "Then every table needs its own instruction, written by hand."),
    o("Each row with the column names in front of its values", "Now each number says what it means, wherever the row goes."),
  ] },
  { id: "docs-4", ask: "Customers type the serial number from their device. Some numbers are on your scanned sheet, and the search does not find them. What do you check?", ok: 2, options: [
    o("Whether the model knows the form of a serial number", "The model can’t repair a number that stands wrong in your own text."),
    o("Whether the sheet was scanned as one page or as many pages", "The number of pages does not change how a character is read."),
    o("Whether the text has the same characters as the paper, such as O and 0", "OCR can take one character for another that looks like it."),
  ] },
  { id: "docs-5", ask: "OCR reads 98 of 100 characters right. Your order codes have 10 characters. A teammate says: “So 98 of 100 codes are right.” What do you say?", ok: 0, options: [
    o("Fewer, because one wrong character among the 10 spoils the whole code", "All 10 characters must be right, so the share of right codes is smaller."),
    o("More, because a code has only 10 characters and not 100", "Each of the 10 characters can be wrong, and one is enough."),
    o("The same, because each code is one unit for the program", "OCR reads character by character, and each one can be wrong."),
  ] },
  { id: "docs-6", ask: "After you add column names to each row, the search finds the same rows as before. A teammate says the change was useless. What do you say?", ok: 1, options: [
    o("Agree, because a change that keeps the search results changes nothing", "The model reads the rows after the search. Their text is what changed."),
    o("Compare the answers, because the model reads the new rows", "A search score does not show whether the model can read a row."),
    o("Undo it, because longer rows cost more tokens", "They cost a little more, but a wrong number costs a customer."),
  ] },
  { id: "docs-7", ask: "Every night, your app reads all 20,000 files again, although few of them change. What do you save for each file?", ok: 1, options: [
    o("Its size, and read it again when the size differs", "A price can change from 42 to 45, and the file can keep its size."),
    o("A hash of its content, and read it again when that differs", "Changed content gives another hash, so only those files are read."),
    o("Its name, and read it again when the name is new", "A file can change and keep its name."),
  ] },
  { id: "docs-8", ask: "You switch to a better PDF library. Your app reads only files with a new hash. What happens?", ok: 2, options: [
    o("All files are read with the new library in the next run", "The files did not change, so their hashes did not change either."),
    o("The app stops with an error, because the two libraries differ", "The app compares hashes of files. It does not know about the library."),
    o("The old text stays, until you make the app read all files again", "The hashes are of the files, and the files are the same."),
  ] },
  { id: "docs-9", ask: "A handbook repeats a long footer on 200 pages. What is the fairest reason to remove it?", ok: 0, options: [
    o("It takes room in the prompt, and you pay for those tokens", "This is sure. Whether it harms the search, you have to measure."),
    o("It always makes the search return the wrong pages", "In our test, the search did not get worse. Do not promise this."),
    o("A program can’t read a page that has a footer on it", "The program reads it, and copies the footer into the text."),
  ] },
];
