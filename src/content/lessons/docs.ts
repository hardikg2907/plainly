import scan from "../../data/docs-scan.json";
import table from "../../data/docs-table.json";
import text from "../../data/docs-text.json";
import type { Lesson, NodeId, Pipe } from "../types";
import { scene } from "./scene";

const base: NodeId[] = ["question", "read", "pages", "search", "prompt", "model", "answer"];
const ride: NodeId[] = ["read", "pages", "question", "search", "prompt", "model", "answer"];
const stop = (at: NodeId): Pipe => ({ show: base, focus: at, past: ride.slice(0, ride.indexOf(at)) });

const { n, noRule, rule, shown, found, header, tool } = table;
const names = table.columns;
const [product, part, price, , , months] = shown.row;
/** The time that the model made out of three numbers. */
const time = shown.bare.slice(shown.bare.indexOf(price!), -1);
const row = shown.row.join(" | ");
const [code, misread] = scan.read[0]!;
const rightCodes = scan.codes - scan.wrong, rightSigns = scan.signs - scan.wrongSigns;
// A made-up sheet for the calculation by hand.
const SHEET = { codes: 1000, signs: 8, right: 0.99 };
const allSigns = SHEET.codes * SHEET.signs, wrongSigns = Math.round(allSigns * (1 - SHEET.right));
const rightShare = SHEET.right ** SHEET.signs, wrongCodes = Math.round(SHEET.codes * (1 - rightShare));
const count = (x: number) => x.toLocaleString("en-US");

export const lesson: Lesson = {
  id: "docs", chapter: "search", title: "Document parsing", line: "Turn PDFs, tables and scans into text that search can use", minutes: 28, question: "docs",
  see: "How PDFs, tables and scans turn into broken text without any error, and how you find and repair it.",
  builds: "Code in Python that puts two columns in order, gives table rows their names, and finds changed files.",
  steps: [
    {
      id: "real", kind: "show", title: "Real files are not clean pages",
      keep: "Before the search can use a file, a program must turn it into plain text.",
      beats: [
        { say: "So far, our search read 40 help pages. They were clean text already, so there was nothing to do.\nBut a real shop has other files too: a guide as a PDF, a price list, and a scan of a sheet.", pic: "One clean help page, and next to it a two-column PDF, a price list and a photo of a sheet.", panel: scene("folder", 0) },
        { say: "A search can only use text. So before everything else, a program must open each file and get its text.\nThis step is called **[[parsing|document parsing]]**. In our diagram, it is a new box.", pic: "The diagram of the assistant has a new box, “Parsing”, before the help pages.", pipe: { show: base, focus: "read" } },
        { say: "It is not enough to get all the words. They must also **stay in the right order**, a table must stay a table, and a scan must become characters.\nAll of this belongs to document parsing.", pic: "The guide, the price list and the scan go into a box, “Document parsing”. Out come lines in the right order, a table that is still a table, and characters.", panel: scene("folder", 1) },
        { say: "Many programs can do this for you. We gave them the three files, and **not one of them reported an error**.\nWould you trust the text that came out?", pic: "The three files, each with a question mark.", panel: scene("folder", 2) },
      ],
    },
    {
      id: "places", kind: "show", title: "A PDF stores positions, not sentences",
      keep: "A PDF stores short texts and their positions. A program can use x to find the columns, and then y for the order.",
      beats: [
        { say: "Let us open the guide. This page has two columns, so you read the left one first: “A company can pay within 21 days.”\nThen the right one: “Our team builds desks for 18 euros.”", pic: "A page with two columns of two lines each.", panel: scene("signs", 0) },
        { say: "But the file only has to look right on paper. So it does not store columns, or even sentences.\nIt stores **four short texts**, and two numbers for each one: x and y.", pic: "A box appears around each of the four lines. Under each line stand its x and its y.", panel: scene("signs", 1) },
        { say: "The two numbers say where a text starts: x is its distance from the left, and y from the top. Some tools count y from the bottom.\nSo “within 21 days.” is at x\u00a050 and y\u00a024.", pic: "An arrow for x goes to the right, and one for y goes down. The two numbers of “within 21 days.” are lit.", panel: scene("signs", 2) },
        { say: "Now write a program that reads this page. What would you try first?\nProbably this: start at the top and go down. So it takes the two texts with y\u00a010 first.", pic: "Both y\u00a010 are lit. A line goes from “A company can pay” across to “Our team builds”.", panel: scene("signs", 3) },
        { say: "Then it takes the two texts with y\u00a024.\nRead what comes out. **The two sentences are mixed**, and the program gives no error.", pic: "The line goes on to the two lower texts. Below stands the text: “A company can pay Our team builds within 21 days. desks for 18 euros.”", panel: scene("signs", 4) },
        { say: "Does that matter? Our real guide came out mixed like this too. We gave the text to a small model and asked about returns.\nIt made a rule out of two halves that do not belong together: a [[hallucination]].", pic: `Two mixed lines of the real guide, with the words from the right column marked, the question, and the wrong answer: “${text.mixed.answer}”`, panel: scene("signs", 5) },
        { say: "Back to our page. You see two columns at once. How could a program see them?\nLook only at x this time. On the left, both texts have x\u00a050. On the right, both have x\u00a0300.", pic: "The page again, without the line. Now the four x values are lit: 50, 300, 50 and 300.", panel: scene("signs", 6) },
        { say: "So **x tells us the column**. The middle of the page is at x\u00a0200.\nA text with a smaller x is in the left column, and one with a larger x is in the right column.", pic: "A dashed line runs down the middle of the page, at x\u00a0200.", panel: scene("signs", 7) },
        { say: "How does a program find the middle by itself? It can look for **an empty strip** that runs down the page. With one column, there is none.\nA title across both columns closes the strip, so take it out first.", pic: "The space between the two columns is filled with colour, from the top of the page to the bottom.", panel: scene("signs", 8) },
        { say: "Now the program can read as you do. It takes the left column first, from the top.\nThen it goes to the right column, and starts at the top again.", pic: "The line goes down the left column, and then down the right one.", panel: scene("signs", 9) },
        { say: "And the text that comes out? **Both sentences are whole again.**\nThe file did not change. We only read its four texts in another order.", pic: "Below the page stand two sentences: “A company can pay within 21 days.” and “Our team builds desks for 18 euros.”", panel: scene("signs", 10) },
      ],
    },
    {
      id: "places-ask", kind: "choice",
      teach: ["The middle is at x = 200."],
      panel: { p: "table", title: "", head: ["Text", "x", "y"], rows: [["We ship", "50", "10"], ["Returns are", "300", "10"], ["in two days.", "50", "30"], ["free.", "300", "30"]] },
      ask: "What comes after “We ship”?",
      options: ["“Returns are”", "“in two days.”", "“free.”"], ok: 1,
      miss: { 0: "This line has the same height, but it is in the right column. The whole left column comes first.", 2: "This is the last line of the right column." },
      hint: "Which lines have an x smaller than 200?",
      then: ["“We ship” and “in two days.” are on the left, so they come first. Then come the two lines on the right."],
    },
    {
      id: "table", kind: "show", title: "A number needs its column name",
      keep: "Write the column names into each table row, so that every number says what it means.",
      beats: [
        { say: `The second file is a price list. Its first line, the header row, has the column names.\nBelow it are ${table.rows} rows, and **none of them repeats the names**.`, pic: "A table with the names of six columns on top, and many rows under them.", panel: scene("tablerow", 0) },
        { say: "Now take out one of these rows, as a program gives it to the search.\nWhich of the four numbers is the guarantee? **Without the names, you can’t tell.**", pic: `One row alone, with four numbers and no column names: ${row}.`, panel: scene("tablerow", 1) },
        { say: "A customer asks how long the foot ring of this stool is covered.\n[[vector|Vector search]] finds the row, because it says “Aro stool” and “Foot ring”. So far, everything works.", pic: "The question “For how long is an Aro stool foot ring covered?” finds the rows. The two names are marked.", panel: scene("tablerow", 2) },
        { say: `The row goes to the model, and our small model answers: “${time}”.\nIt read **three numbers as one time**. But ${price} is the price, and the guarantee is the last number: ${months} months.`, pic: `The question, the row and the wrong answer “${shown.bare}” Under the ${price} of the row stands “price”, and under the ${months} stands “guarantee”.`, panel: scene("tablerow", 3) },
        { say: "The model saw the same as you: four numbers without a name. So it had to guess.\nHow can we take this guess away?", pic: "The row again, with a question mark under each of the four numbers.", panel: scene("tablerow", 4) },
        { say: `We write the **column name in front of each value**: “${names[2]}: ${price}”, and at the end “${names[5]}: ${months}”.\nThe question and the model stay the same, and now it answers ${months} months.`, pic: "The column names move into the row. The answer of the model changes to 12 months.", panel: scene("tablerow", 5) },
      ],
    },
    {
      id: "table-ask", kind: "choice",
      ask: "“How long does a parcel to Nepal take?” Which of these texts lets the model answer without a guess?",
      options: ["Nepal | 12 | 30 | 4", "Nepal: 12 days, up to 30 kg, 4 euros per kg", "Country | Days | Kilos | Euros"], ok: 1,
      miss: { 0: "Three numbers, and nothing says which of them is the days.", 2: "These are only the names. The row for Nepal has the values." },
      hint: "Read each text alone, as the model does.",
      then: ["Here, each number says what it means. The name of a column can also become a word in the row, such as “days”."],
    },
    {
      id: "scanned", kind: "show", title: "A scan is a picture",
      keep: "A scan holds no text. OCR guesses each character from its shape, and can take one character for another.",
      beats: [
        { say: "The third file is a scan of a sheet with codes. A scan is a photo of paper.\nSo look closely at one character, the 8 in E-018. There is no text in this file, only dark and light dots.", pic: "A photo of a sheet with codes. The 8 of E-018 is marked, and next to it the same 8 stands large, made of dots.", panel: scene("scanned", 0) },
        { say: "How does a program get a character out of dots? It looks at the shape and guesses: this is probably an 8.\nThis is called **[[ocr|OCR]]**, short for optical character recognition.", pic: "The dots go into a box, OCR. Out comes the character 8.", panel: scene("scanned", 1) },
        { say: "Now look at these pairs. How would you tell the letter O from the digit 0, or the letter I from the digit 1?\nOCR sees only the shape, so it can easily take one for the other.", pic: "The pairs O and 0, I and 1, B and 8, each pair large.", panel: scene("scanned", 2) },
        { say: `And it did. Our sheet says ${code}, and **OCR read ${misread}**.\nTwo characters are wrong, and there was no warning.`, pic: "The code on the paper, and under it the code that OCR read. The two wrong characters have a cross.", panel: scene("scanned", 3) },
      ],
    },
    {
      id: "scanned-ask", kind: "choice",
      ask: "Which of these codes is read wrong most easily?",
      options: ["KTX-3479", "SN-O0I1B8", "TEK-7394"], ok: 1,
      miss: { 0: "K, T, X and these digits have shapes that are easy to tell apart.", 2: "T, E, K and these digits have shapes that are easy to tell apart." },
      hint: "Look for characters that look like another character.",
      then: ["O and 0, I and 1, B and 8 look nearly the same. A code with many of them is easy to read wrong."],
    },
    {
      id: "look", kind: "show", title: "Look at the text first",
      keep: "A bad read gives no error. Print the text of a few files and read it, before you build the search.",
      beats: [
        { say: "Here are our three broken texts: mixed columns, a row without names, and a code with wrong characters.\nWhat do they have in common? Each program said that it was done, without an error.", pic: "Three broken texts. Under each stands “Done, no error”.", panel: scene("look", 0) },
        { say: "So no program tells you, and **you have to look**. Before you build a search, print the text of a few files of each kind.\nRead it next to the file. Here you see at once that the columns are mixed.", pic: "The page with its two columns, and next to it the printed text, where the lines of both columns are mixed.", panel: scene("look", 1) },
        { say: "Wrong characters are harder to see. After OCR, take a few codes and compare them with the sheet, one character after another.\nThat is slow, so do it for a sample.", pic: "One code on the paper and one in the text. Their characters are compared one after another.", panel: scene("look", 2) },
      ],
    },
    {
      id: "look-ask", kind: "choice",
      ask: "A program read 480 PDFs and 20 scans without an error. You have one hour to check the text. What do you do?",
      options: ["Read the text of 30 PDFs, because nearly all of the files are PDFs", "Read a few PDFs next to their text, and compare a few codes on the scans", "Count the characters of each text, because a bad text is a short one"], ok: 1,
      miss: { 0: "Scans go wrong in another way, so you would not notice their wrong codes.", 2: "Our three broken texts were not short. They had all their characters, in the wrong order, without names, or read wrong." },
      hint: "Do PDFs and scans go wrong in the same way?",
      then: ["Each kind of file goes wrong in its own way, so look at a few of each kind."],
    },
    {
      id: "whole", kind: "show", title: "The whole picture", wide: true,
      keep: "Files become text, the text is checked, and only then the search uses it.",
      beats: [
        { say: "First, Deskly parses its files.\nColumns are put in order, rows get their names, and OCR reads the scan.", pic: "The box “Parsing” is marked.", pipe: stop("read"), panel: { p: "stop", lines: ["The guide, the price list, the scan"] } },
        { say: "We read a sample of this text.\nThen each row gets its own [[embedding]], like a help page.", pic: "The box for the pages is marked.", pipe: stop("pages"), panel: { p: "stop", lines: [`${names[0]}: ${product}. ${names[1]}: ${part}. …`] } },
        { say: "Now a customer asks how long the foot ring of an Aro stool is covered.", pic: "The box “Question” is marked.", pipe: stop("question"), panel: { p: "stop", lines: [`“${shown.question}”`] } },
        { say: "Vector search finds the rows of the price list that are nearest to the question.", pic: "The box “Search” is marked.", pipe: stop("search"), panel: { p: "stop", title: "The found rows", lines: [`… ${names[1]}: ${part}. ${names[5]}: ${months}. …`] } },
        { say: "The rows go into the [[prompt]], with the column names in them.", pic: "The box “Prompt” is marked. It holds the rows and the question.", pipe: stop("prompt"), panel: { p: "stop", lines: [`… ${names[2]}: ${price}. ${names[5]}: ${months}. …`, `“${shown.question}”`] } },
        { say: "The model reads the name next to the number, and writes its answer.", pic: "The box “Model” is marked.", pipe: stop("model"), panel: { p: "stop", lines: [`Reads “${names[5]}: ${months}”`] } },
        { say: "The customer hears the right time. The search did not become better. **The text did.**", pic: "The box “Answer” is marked, with the finished answer.", pipe: stop("answer"), panel: { p: "stop", lines: [`“${shown.named}”`] } },
      ],
    },
    {
      id: "rest", kind: "rest", title: "You have the idea",
      say: "You know three ways in which a file turns into broken text, and why you look at the text first.\nNext, you count wrong codes by hand, see how many answers fail, and write the repairs yourself.",
    },
    {
      id: "why", kind: "show", title: "Why a PDF is hard to read",
      keep: "A PDF does not say what is a table or a paragraph, so each program guesses.",
      beats: [
        { say: "The shortest way is text extraction: a library takes the characters out of the PDF, and you give them to the search.\nYou have seen that this can go wrong. But why is it so hard?", pic: "A PDF goes into a box, “Text extraction”, and its text goes straight into the search.", panel: scene("silent", 0) },
        { say: "A PDF is made to look right on paper. You see a title, a table and a paragraph.\nBut **the file has none of these names**. It holds short texts and their positions, so a program has to guess the rest.", pic: "A page as we see it, with its parts named, next to what the file holds: short texts and their coordinates.", panel: scene("silent", 1) },
        { say: "And each program guesses in its own way. One took our price list apart and put each value on its own line.\nAnother kept each row whole, but the column names were only in the first line.", pic: "The same table as two texts. In one, each value has its own line. In the other, the rows are whole.", panel: scene("silent", 2) },
        { say: `Some libraries can also find tables. Ours looks for drawn lines, but our table has none between its columns: ${tool.default} of ${tool.rows} rows found.\nWe told it where each column starts, and where the first row starts. **Then it found all ${tool.helped}.**`, pic: `Two bars: ${tool.default} of ${tool.rows} rows with normal settings, and ${tool.helped} after the columns and one line are given.`, panel: scene("silent", 3) },
        { say: "In a real project, you start with such tools. pdfplumber gives each text with its x and y. Tesseract does OCR.\nDocling looks for the order, the tables and the text in scans. All three are free, and all three can guess wrong.", pic: "Three tools, and next to each one what it gives you.", panel: scene("silent", 4) },
      ],
    },
    {
      id: "spoil", kind: "show", title: "One wrong character spoils a code",
      keep: "A code with one wrong character is a wrong code.",
      beats: [
        { say: `Now the scan. Say that OCR reads ${count(SHEET.right * 100)} of 100 characters right, and 1 wrong.\nThat sounds good. But a customer asks for a code.`, pic: "A row of 100 characters. One of them has a cross.", panel: scene("spoil", 0) },
        { say: "A code with one wrong character is a wrong code, because a search for it does not find it.\nSo what counts is **how many codes are right**.", pic: `A code of ${SHEET.signs} characters. One character changes, and the whole code gets a cross.`, panel: scene("spoil", 1) },
        { say: `Take a sheet with ${count(SHEET.codes)} codes, and give each code ${SHEET.signs} characters.\nThat makes ${count(allSigns)} characters, and 1 of each 100 is wrong.`, pic: `${count(SHEET.codes)} small codes, and under them the total of ${count(allSigns)} characters.`, panel: scene("spoil", 2) },
      ],
    },
    {
      id: "spoil-ask", kind: "number",
      teach: [`${count(SHEET.codes)} codes have ${SHEET.signs} characters each. 1 of each 100 characters is wrong.`],
      ask: `About how many of the ${count(SHEET.codes)} codes are wrong?`,
      value: wrongSigns, tolerance: wrongSigns - wrongCodes,
      hint: "Count the wrong characters first. Each one can spoil one code.",
      then: [`${count(allSigns)} characters, and 1 of each 100 wrong, gives ${wrongSigns} wrong characters. Each one spoils a code, so about ${wrongSigns} codes are wrong. That is a first estimate.`],
    },
    {
      id: "formula", kind: "show", title: "The share of right codes",
      keep: "Share of right codes = share of right characters, multiplied by itself once for each character of a code.",
      beats: [
        { say: `${wrongSigns} is a little too high. Two wrong characters can fall into the same code, and they spoil it only once.\nSo let us count the right codes. A code is right when **all ${SHEET.signs} characters are right**.`, pic: "Two crosses fall into one code, so only one code is spoiled.", panel: scene("spoil", 3) },
        { say: `One character is right with a probability of ${SHEET.right}. For all ${SHEET.signs}, we multiply ${SHEET.right} by itself ${SHEET.signs} times.\nThat gives ${rightShare.toFixed(3)}.`, pic: `${SHEET.signs} boxes, each with ${SHEET.right}, multiplied together to ${rightShare.toFixed(3)}.`, panel: scene("spoil", 4) },
        { say: `So about ${count(SHEET.codes - wrongCodes)} of ${count(SHEET.codes)} codes are right, and ${wrongCodes} are wrong.\nThat is 1 code in ${Math.round(SHEET.codes / wrongCodes)}, although the program reads ${count(SHEET.right * 100)} of 100 characters right.`, pic: `The formula: ${SHEET.right} to the power of ${SHEET.signs} is ${rightShare.toFixed(3)}. So ${wrongCodes} codes are wrong.`, panel: scene("spoil", 5) },
        { say: `Our own scan, at good quality, got ${rightSigns} of ${scan.signs} characters right.\nBut **only ${rightCodes} of its ${scan.codes} codes** were right.`, pic: `Two bars: ${rightSigns} of ${scan.signs} characters, and the shorter one with ${rightCodes} of ${scan.codes} codes.`, panel: scene("spoil", 6) },
        { say: `All ${scan.wrongBuilt} wrong codes were serial numbers that we built from look-alike characters.\nThe formula assumes that mistakes are spread evenly. So use it as a first estimate, and count on your own scan.`, pic: "The sheet. All crosses stand on the serial numbers at the bottom.", panel: scene("spoil", 7) },
        { say: `A poor picture is worse. Now ${scan.low.misread.length} codes were wrong, and ${scan.low.gone.length} more, such as ${scan.low.gone[0]}, **were missing from the text**, with no message.\nSo scan well, and check codes against a list.`, pic: "The same sheet at a low quality. More codes have a cross, and some are struck out, because they are not in the text at all.", panel: scene("spoil", 8) },
      ],
    },
    {
      id: "found", kind: "show", title: "Found is not answered",
      keep: "A search can find the right rows although the model can’t read them.",
      beats: [
        { say: "Back to the price list. With the names in the row, the answer was right. Do the names also help the search?\nLook at the row without them. It says “Aro stool” and “Foot ring”, as the question does. That may be enough.", pic: "A question and a row. The words for product and part light up in both.", panel: scene("found", 0) },
        { say: `We asked ${n} questions about the price list. Each row has its own [[embedding|embedding]]. Without the names, the right row was in the [[top-results|top 3]] for ${found.bare} of them.\nWith the names, it was ${found.named} again.`, pic: `Two counts side by side: ${found.bare} of ${n} without names, and ${found.named} of ${n} with names.`, panel: scene("found", 1) },
        { say: "So here, the search did not need the names. What about the answer?\nTo test only the model, we put the right row into the prompt ourselves. Then the search can’t be at fault.", pic: "The right row goes straight into the prompt.", panel: scene("found", 2) },
      ],
    },
    {
      id: "found-guess", kind: "choice", guess: true,
      ask: `Each time, our small model gets the right row, without column names. For how many of our ${n} questions is its answer right?`,
      options: [`All ${n}`, `${n - 3}`, `${noRule.bare.right}`], ok: 2, miss: {},
      hint: "Each row has four numbers, and nothing says what they mean.",
      then: [`Only ${noRule.bare.right} of ${n} answers were right. ${noRule.bare.wrong} were wrong, and ${noRule.bare.none} gave no value.`],
    },
    {
      id: "answers", kind: "show", title: "The row is there, the name is not",
      keep: "Without column names, the model guesses what a number means. With them, it can read it.",
      beats: [
        { say: `${noRule.bare.wrong} answers were wrong, and most of them sounded **as sure as the right ones**.\nA customer can’t see which ones to believe.`, pic: "A list of answers in the same style. Some of them have a cross.", panel: scene("rownames", 0) },
        { say: `Then we wrote the column names into each row, and changed nothing else.\n${noRule.named.right} of ${n} answers were right.`, pic: `The names move into each row. The count goes from ${noRule.bare.right} to ${noRule.named.right} of ${n}.`, panel: scene("rownames", 1) },
        { say: `A header row above a block of ${table.block.length} rows also gave ${noRule.top.right} of ${n}.\nBut in a long table, a row can lose its header. With names in each row, that can’t happen.`, pic: "A small block with the names on top, next to one row that carries its own names.", panel: scene("rownames", 2) },
        { say: `Is an instruction enough? We added “say that you don’t know” to the [[system-prompt|system prompt]].\nIt stopped the wrong answers, but also right ones: ${noRule.bare.right} became ${rule.bare.right} without names, and ${noRule.named.right} became ${rule.named.right} with them.`, pic: `A table of ${n} answers, without names and with names, each without and with the instruction: right, wrong and no value.`, panel: scene("rownames", 3) },
        { say: "An instruction can stop a guess. But **it can’t say what a number means**.\nA larger model may guess better than our small one. Without the names, it still has to guess.", pic: "The row without names, with a question mark over each number.", panel: scene("rownames", 4) },
      ],
    },
    {
      id: "answers-ask", kind: "choice",
      ask: "Your rows have their column names: “Tova chair, P1: 44, P2: 39”. P1 is the price for shops, and P2 is the price for companies. Asked for the shop price, the model often says 39. What do you change?",
      options: ["Leave the names out again, because they did not help", "Write “price for shops” and “price for companies”, and not P1 and P2", "Add the instruction “say that you don’t know”"], ok: 1,
      miss: { 0: "Then the model has two numbers and no names at all.", 2: "It can stop some guesses, but then the shops get no price." },
      hint: "What do P1 and P2 say to somebody who sees only this row?",
      then: ["A name helps only when the row alone says what it means. Look for short names like these in your own tables."],
    },
    {
      id: "repeats", kind: "show", title: "Lines that repeat on every page",
      keep: "Headers and footers use tokens in the prompt. In our test, they did not harm the search.",
      beats: [
        { say: "Not every ugly text gives wrong answers. A handbook often has a header and a footer on every page, and a program copies them each time.\nThey use [[token|tokens]] in the prompt, and you pay for each one.", pic: "Three pages with the same first and last line.", panel: scene("repeats", 0) },
        { say: `Do they also harm the search? We put such a handbook next to our help pages.\nWith these lines and without them, the search found the right page for ${header.kept} of ${header.n} questions.`, pic: `Two counts side by side: ${header.kept} of ${header.n} with the lines, and ${header.dropped} of ${header.n} without.`, panel: scene("repeats", 1) },
        { say: "Ten questions about the handbook itself gave no clear difference either.\nSo remove lines that come back on every page, **to save tokens**. But do not expect better results from it.", pic: "The same two counts.", panel: scene("repeats", 1) },
      ],
    },
    {
      id: "changes", kind: "show", title: "Read only the changed files",
      keep: "Save a hash of each file. Read again what changed, and remove what is gone.",
      beats: [
        { say: "On Monday, Deskly changes its price list. The search still has the old text and numbers.\nHow does the app know which files to read again?", pic: "A folder with a changed file, and the saved text that still shows the old price.", panel: scene("changes", 0) },
        { say: "It saves a **[[hash]]** of each file, like a fingerprint of the content.\nIt is a short text that a program computes, and changed content gives another hash.", pic: "Each content gets a short row of letters and digits. One digit of the content changes, and its hash changes completely.", panel: scene("changes", 1) },
        { say: "Next time, compare. Same hash: skip the file. Another one, or a new file: read it.\nA saved file that is gone: remove its text from the search.", pic: "Two lists side by side, saved and now. One file is skipped, one is read again, one is new, and one is removed.", panel: scene("changes", 2) },
        { say: "One case hides from this check. You change your parsing program, so the text changes, but the files do not.\nThen **read all files again**.", pic: "The hashes stay the same, and the text that comes out is different.", panel: scene("changes", 3) },
        { say: "Now you know which file to read again. Then the search must replace only the text of this file.\nThe last lesson of this chapter shows how, with millions of texts.", pic: "The changed file points to one marked text among many in the search.", panel: scene("changes", 4) },
      ],
    },
    {
      id: "changes-ask", kind: "choice",
      ask: "Last week, somebody deleted the old warranty PDF from the folder. The assistant still quotes it. What is missing?",
      options: ["An instruction to prefer the newest of all files", "A new hash for every file that is still in the folder", "A step that removes the text of files that are gone"], ok: 2,
      miss: { 0: "The old text is still in the search. It can still be found, with or without an instruction.", 1: "The other files did not change. Their text is not the problem." },
      hint: "The check goes through the files in the folder. What about a file that is not there?",
      then: ["Go through the saved names too. A name that is not in the folder any more must leave the search."],
    },
    {
      id: "build", kind: "build", title: "Build the parsing of files",
      keep: "You wrote the reading order, the names in each row, and the check for changed files.",
      task: [
        "`reading_order(lines, middle)` gets lines of a page with two columns, each as `(x, y, text)`. It gives back the texts, the left column first, and each column from the top.",
        "`table_texts(table)` gets a table as a list of rows, and the first row holds the column names. It gives one text for each other row, such as `'Part: Gas lift. Delivery in days: 7.'`.",
        "`to_do(saved, folder)` gets the saved hash of each file, and the content of each file in the folder now. It gives two lists: the names to read again, and the names to remove.",
      ],
      given: "import hashlib\n\ndef hash_of(content):\n    return hashlib.sha256(content.encode()).hexdigest()[:12]\n\nsaved = {\"a.pdf\": hash_of(\"old a\"), \"b.pdf\": hash_of(\"same b\"), \"c.pdf\": hash_of(\"old c\")}\n",
      parts: [
        {
          title: "Put the lines in reading order",
          say: "Each line has `x`, its distance from the left, `y`, its distance from the top, and its text. `middle` is between the two columns. The code sorts by column first, and then by height. When is a line in the right column?",
          code: "def reading_order(lines, middle):\n    def place(line):\n        x, y, text = line\n        right = ___\n        return right, y\n    return [text for x, y, text in sorted(lines, key=place)]\n",
          fill: ["x > middle"],
          python: [
            { code: "def reading_order(lines, middle):", means: "This starts a function. `lines` is a list, and `middle` is a number." },
            { code: "x, y, text = line", means: "A line holds three things. This gives each one its own name." },
            { code: "return right, y", means: "This gives two things to sort by. The first counts, and the second decides between equal ones." },
            { code: "sorted(lines, key=place)", means: "This sorts the lines by what `place` gives for each one." },
            { code: "[text for x, y, text in …]", means: "This makes a new list with only the text of each line." },
            { code: "right = …", means: "`right` is `True` or `False`. A sort puts `False` before `True`." },
          ],
          tests: [
            { why: "The page with two columns", call: "reading_order([(50, 10, 'We ship'), (300, 10, 'Returns are'), (50, 30, 'in two days.'), (300, 30, 'free.')], 200)", want: "['We ship', 'in two days.', 'Returns are', 'free.']" },
            { why: "A low line on the left still comes first", call: "reading_order([(300, 10, 'right'), (50, 90, 'left')], 200)", want: "['left', 'right']" },
            { why: "An indented line stays in its column", call: "reading_order([(50, 50, 'c'), (120, 30, 'b'), (50, 10, 'a')], 200)", want: "['a', 'b', 'c']" },
          ],
          hint: "On the page with two columns, the right lines had x 300, and the middle was at 200.",
        },
        {
          title: "Names in each row",
          say: "`table[0]` holds the column names, and each later row holds values. `row_text` writes one row with its names. It needs the names and the row. What must each row get as its names?",
          code: "def row_text(names, row):\n    parts = []\n    for name, value in zip(names, row):\n        parts.append(f\"{name}: {value}.\")\n    return \" \".join(parts)\n\ndef table_texts(table):\n    names = table[0]\n    texts = []\n    for row in table[1:]:\n        texts.append(row_text(___, row))\n    return texts\n",
          fill: ["names"],
          python: [
            { code: "parts = []", means: "This starts an empty list." },
            { code: "f\"{name}: {value}.\"", means: "A text with two gaps. Python puts the name and the value into them." },
            { code: "\" \".join(parts)", means: "This joins all texts of the list into one, with a space between them." },
            { code: "names = table[0]", means: "`table[0]` is the first row. Counting starts at 0." },
            { code: "for row in table[1:]:", means: "This goes through all rows after the first one." },
          ],
          tests: [
            { why: "One row, as you saw it", call: "row_text(['Part', 'Price in euros'], ['Foot ring', '13'])", want: "'Part: Foot ring. Price in euros: 13.'" },
            { why: "The second row gets the names too", call: "table_texts([['Part', 'Price in euros'], ['Seat', '24'], ['Foot ring', '13']])[1]", want: "'Part: Foot ring. Price in euros: 13.'" },
            { why: "The row of names is not a row of values", call: "len(table_texts([['Shop', 'City'], ['Deskly', 'Pune']]))", want: "1" },
          ],
          hint: "Each row needs the same words in front of its values. Where did the code put them?",
        },
        {
          title: "Find the changed files",
          say: "`saved` has the hash of each file from last time, and `folder` has the content of each file now, before a program reads it. `hash_of` is ready. For a new file, `before` is empty. When must a file be read again?",
          code: "def to_do(saved, folder):\n    again = []\n    for name in folder:\n        before = saved.get(name)\n        now = hash_of(folder[name])\n        if ___:\n            again.append(name)\n    remove = []\n    for name in saved:\n        if name not in folder:\n            remove.append(name)\n    return again, remove\n",
          fill: ["before != now"],
          python: [
            { code: "for name in folder:", means: "`folder` holds pairs of a name and a content. This goes through the names." },
            { code: "before = saved.get(name)", means: "The saved hash of this name. For a new name, it is `None`, which means nothing." },
            { code: "folder[name]", means: "The content of the file with this name." },
            { code: "!=", means: "This asks whether two things are different." },
            { code: "if name not in folder:", means: "This is true for a saved name that the folder does not have any more." },
            { code: "return again, remove", means: "This gives back both lists." },
          ],
          tests: [
            { why: "Only the changed file", call: "to_do(saved, {'a.pdf': 'new a', 'b.pdf': 'same b', 'c.pdf': 'old c'})[0]", want: "['a.pdf']" },
            { why: "A new file is read too", call: "to_do(saved, {'a.pdf': 'old a', 'b.pdf': 'same b', 'c.pdf': 'old c', 'd.pdf': 'new'})[0]", want: "['d.pdf']" },
            { why: "Deleted files are removed", call: "to_do(saved, {'b.pdf': 'same b'})[1]", want: "['a.pdf', 'c.pdf']" },
          ],
          hint: "The same content gives the same hash. Which two values do you compare?",
        },
      ],
      play: `print(table_texts([${JSON.stringify([names[1], names[2], names[5]])}, ${JSON.stringify([part, price, months])}])[0])`,
      starter: "def reading_order(lines, middle):\n    # the left column first, each column from the top\n    pass\n\ndef table_texts(table):\n    # one text for each row, with the column names in it\n    pass\n\ndef to_do(saved, folder):\n    # names to read again, and names to remove\n    pass\n",
      tests: [
        { why: "The page with two columns", call: "reading_order([(50, 10, 'We ship'), (300, 10, 'Returns are'), (50, 30, 'in two days.'), (300, 30, 'free.')], 200)", want: "['We ship', 'in two days.', 'Returns are', 'free.']" },
        { why: "A low line on the left still comes first", call: "reading_order([(300, 10, 'right'), (50, 90, 'left')], 200)", want: "['left', 'right']" },
        { why: "Each row gets the names", call: "table_texts([['Part', 'Price in euros'], ['Seat', '24'], ['Foot ring', '13']])", want: "['Part: Seat. Price in euros: 24.', 'Part: Foot ring. Price in euros: 13.']" },
        { why: "A changed and a new file are read", call: "to_do(saved, {'a.pdf': 'new a', 'b.pdf': 'same b', 'c.pdf': 'old c', 'd.pdf': 'new'})[0]", want: "['a.pdf', 'd.pdf']" },
        { why: "Deleted files are removed", call: "to_do(saved, {'b.pdf': 'same b'})[1]", want: "['a.pdf', 'c.pdf']" },
      ],
      hints: [
        "Sort the lines by two things: is `x` larger than `middle`, and then `y`. `sorted(lines, key=place)` sorts by what a function `place` gives for each line.",
        "`table[0]` holds the names. `zip(names, row)` gives each value with its name, and `f\"{name}: {value}.\"` writes them as one text.",
        "A file is read again when its hash differs from the saved one. A saved name that is not in `folder` is removed.",
      ],
      solution: "def reading_order(lines, middle):\n    def place(line):\n        x, y, text = line\n        right = x > middle\n        return right, y\n    return [text for x, y, text in sorted(lines, key=place)]\n\ndef row_text(names, row):\n    parts = []\n    for name, value in zip(names, row):\n        parts.append(f\"{name}: {value}.\")\n    return \" \".join(parts)\n\ndef table_texts(table):\n    names = table[0]\n    texts = []\n    for row in table[1:]:\n        texts.append(row_text(names, row))\n    return texts\n\ndef to_do(saved, folder):\n    again = []\n    for name in folder:\n        before = saved.get(name)\n        now = hash_of(folder[name])\n        if before != now:\n            again.append(name)\n    remove = []\n    for name in saved:\n        if name not in folder:\n            remove.append(name)\n    return again, remove\n",
      then: [
        "This row now says what each number means, wherever it goes. Real files bring more cases, such as a table with two rows of names.",
        `Now take the names away again: “${part}, ${price}, ${months}”. Can you still say what ${price} is?`,
      ],
    },
  ],
  links: [
    { title: "pdfplumber: visual debugging", from: "pdfplumber on GitHub", url: "https://github.com/jsvine/pdfplumber#visual-debugging", type: "Docs", length: "3 min", level: "Easy", why: "It draws on the page what the program sees there.", part: "The section “Visual debugging”", ask: "Where does the tool think that the table is?" },
    { title: "Extract Text from a PDF", from: "pypdf docs", url: "https://pypdf.readthedocs.io/en/stable/user/extract-text.html", type: "Docs", length: "8 min", level: "Medium", why: "The reasons why PDFs are hard, and three kinds of PDF.", part: "From “Why Text Extraction is hard” to “Can we just always use OCR?”", ask: "Why is a scan with text behind it not the same as a PDF that was made on a computer?" },
    { title: "OCR Hinders RAG", from: "Zhang and others", url: "https://arxiv.org/abs/2412.02592", type: "Paper", length: "10 min", level: "Hard", why: "How mistakes of OCR reach the answer.", part: "The summary and the part on the two kinds of noise", ask: "Do better search models remove the effect of reading errors?" },
  ],
  sources: [
    { title: "Extract Text from a PDF", from: "pypdf docs", url: "https://pypdf.readthedocs.io/en/stable/user/extract-text.html", year: 2026, backs: "A PDF does not say what is a header, a table or a paragraph. A scan is a picture, and OCR makes mistakes." },
    { title: "pdfplumber", from: "pdfplumber on GitHub", url: "https://github.com/jsvine/pdfplumber", year: 2026, backs: "A library can extract tables. It works best on PDFs that a computer made, not on scans." },
    { title: "OCR Hinders RAG", from: "Zhang and others", url: "https://arxiv.org/abs/2412.02592", year: 2024, backs: "Mistakes of OCR make search and answers worse." },
    { title: "Table Meets LLM", from: "Sui and others", url: "https://arxiv.org/abs/2305.13062", year: 2023, backs: "The form in which a table is written changes what a model gets right." },
    { title: "Ingestion pipeline with document management", from: "LlamaIndex docs", url: "https://developers.llamaindex.ai/python/examples/ingestion/document_management_pipeline/", year: 2026, backs: "A saved hash of each document shows which ones changed, so only those are processed again." },
  ],
};
