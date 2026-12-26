import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "scale-1", ask: "An app compares each new photo with all 30 million old ones, and this takes 12 seconds. The number of photos grows each day. What do you suggest first?", ok: 1, options: [
    o("A faster computer, because the time depends on the machine", "It helps for some months. But the time grows with every photo, so you are soon back at 12 seconds."),
    o("An index, so that most photos are never compared", "The search follows the links, and its time grows much more slowly."),
    o("A search in the newest photos only, because old ones are rarely needed", "Then nobody can find an old photo any more. The user did not ask for that."),
  ] },
  { id: "scale-2", ask: "An assistant for lawyers has the instruction “Never show files of other clients” in its prompt. One search looks through all files. What do you say?", ok: 2, options: [
    o("Good, as long as the instruction stands at the very top of the prompt", "The place of the instruction does not matter. The secret text is in the prompt, and the model can repeat it."),
    o("Good, as long as a second model reads each answer before it goes out", "It can miss a secret too. The text of another client should never get this far."),
    o("The search must leave those files out, before the prompt is built", "What is not in the prompt can’t be repeated."),
  ] },
  { id: "scale-3", ask: "A help page was corrected at 9:00. At 11:00, the answer is still wrong, and the log shows the old text in the prompt. Where do you look?", ok: 0, options: [
    o("At the step that brings a changed page into the index", "The prompt gets its text from the index, and there the copy is still old."),
    o("At the temperature, because the model picks an old answer by luck", "The model used the text that it got. The text was old before the model saw it."),
    o("At the embedding model, because it still remembers the old page", "It turns a text into numbers and keeps nothing. The old numbers are in the index."),
  ] },
  { id: "scale-4", ask: "A candidate says: “With an index, the search returns exactly the same chunks, only faster.” What is wrong?", ok: 0, options: [
    o("It can miss some close chunks, so you compare it with the exact search", "It sees only the nodes on its way. This is the price for the speed."),
    o("It returns better chunks, because similar ones are linked", "The links only show the way. Nothing is better than the true top ten of the exact search."),
    o("It is only faster when all chunks have about the same length", "The search compares lists of numbers, and these all have the same length."),
  ] },
  { id: "scale-5", ask: "A search takes the best 20 chunks of all customers, and then removes what the user may not see. Large customers are happy. Small ones often get no result. Why?", ok: 1, options: [
    o("Small customers ask shorter questions, and these are harder to find", "Nothing shows that. But every customer gets the same 20 places, and others fill them."),
    o("Their few chunks are rarely in the best 20 of all customers", "So nearly all 20 are removed. The filter must be part of the search."),
    o("The search stops earlier for a small customer, to save time", "It takes 20 chunks for everybody. They are lost after the search."),
  ] },
  { id: "scale-6", ask: "You add a reranker. For 500 test questions, the right pages stay at the same ranks in every group. Each answer now takes half a second longer. What do you do?", ok: 2, options: [
    o("Keep it, because it reads the text more carefully than the search", "This sounds right, but your test shows no gain, and every user waits."),
    o("Give it all chunks and not only 20, so that it can help more", "It reads each chunk together with the question. With all chunks, one answer would take far too long."),
    o("Take it out, and keep the test for the next idea", "You pay with time and get nothing back. Another reranker can still be better, and the test will show it."),
  ] },
  { id: "scale-7", ask: "The chat page sends the question together with a customer number. The server puts this number into the filter of the search. What can go wrong?", ok: 0, options: [
    o("A user can send another number and read somebody else’s pages", "The browser belongs to the user. The server must take the customer from the login."),
    o("The number is part of the question now, so the search gets worse", "It goes into the filter and not into the text. The problem is who can choose it."),
    o("Nothing, because the filter is part of the search", "The filter is at the right place, but it believes a number that anybody can change."),
  ] },
  { id: "scale-8", ask: "An employee moves to another team. Their login and the file rights are changed on the same day. A week later, the assistant still quotes the old team’s contracts to them. Why?", ok: 2, options: [
    o("The model remembers the contracts from their earlier questions", "A model keeps nothing between two calls. It got the text again, in the prompt."),
    o("The prompt does not say that they work in another team now", "A line in the prompt protects nothing. The contracts should not come out of the search."),
    o("The index has a copy of the rights, and that copy is still old", "The rights must change there too, just like a changed page."),
  ] },
  { id: "scale-9", ask: "Each customer has about 3,000 chunks, and a search looks only at the chunks of one customer. A teammate wants to build a special index for each. What do you ask first?", ok: 1, options: [
    o("Which index is the fastest one in public tests?", "This comes later, if you need one at all. Public tests also use other data than yours."),
    o("Is it already fast enough to compare all 3,000?", "In our test, 20,000 chunks took only a few milliseconds. And comparing all of them misses nothing."),
    o("How many links should each chunk get?", "This is a detail of an index. First find out if you need one."),
  ] },
];
