import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "hybrid-1", ask: "A shop for car parts uses only vector search. “Brakes make a noise” works well. “Part 7H-2290” finds the wrong part, but its page exists. Why?", ok: 1, options: [
    o("The page has too few words, so vector search can’t find it", "A short text gets its numbers like any other. The problem is the part number."),
    o("The number has very little meaning, so many part pages look alike", "Vector search compares meaning, and a part number gives it little to compare."),
    o("The question is too short, and vector search needs a full sentence", "A short question with a clear meaning works. “Lost parcel” would be fine."),
  ] },
  { id: "hybrid-2", ask: "For the same shop, a teammate wants to replace vector search with keyword search. What do you say?", ok: 0, options: [
    o("Keep both, because keyword search misses questions in other words", "One finds the same words, and the other finds meaning."),
    o("Good idea. Keyword search finds the numbers and the rest", "It finds a plain question only when the page uses the same words."),
    o("Better to buy a larger embedding model, because it will know the numbers", "A larger model may do a little better, but it still compares meaning. Keyword search looks for the exact number."),
  ] },
  { id: "hybrid-3", ask: "You fuse two searches and want to add their scores. Vector search gives 0.4 to 0.6. Keyword search gives 3 to 18. What happens?", ok: 2, options: [
    o("Both count the same, because each search puts its best page first", "The ranks are alike, but you add scores. And the scores are very different."),
    o("Vector search decides, because its scores are more exact", "Exact or not, 0.6 is small next to 18."),
    o("Keyword search decides nearly everything, because its numbers are larger", "This is why people fuse by rank and not by score."),
  ] },
  { id: "hybrid-4", ask: "Page A has rank 1 in the vector list and rank 10 in the keyword list. Page B has rank 1 in the keyword list only. Which one is higher with RRF?", ok: 0, options: [
    o("Page A, because it also gets a score from the second list", "Rank 1 gives both the same score. Page A has more on top of it."),
    o("Page B, because rank 1 in keyword search is an exact hit", "RRF does not know which list is better. It only looks at ranks."),
    o("They are equal, because each of them has one rank 1", "Rank 10 gives a score too, and page B has none from the other list."),
  ] },
  { id: "hybrid-5", ask: "After you add keyword search, “How do I pay later?” gets worse. A page with “later delivery” is now at the top. What is the reason?", ok: 1, options: [
    o("The embedding model changed its numbers when the second search was added", "Nothing changed there. The vector list is the same as before."),
    o("The keyword list has a weak match, and fusion gives it a score", "It shares the word “later”, but not the meaning. This is the cost of fusion."),
    o("RRF makes a mistake when the two lists have different lengths", "It works with any length. It only can’t see that a match is weak."),
  ] },
  { id: "hybrid-6", ask: "A teammate wants a reranker to read all 200,000 pages for each question, because it is so good. What do you say?", ok: 2, options: [
    o("Good. When it reads all pages, we don’t need the other searches", "It must read the query with each page. This would take far too long."),
    o("No. A reranker can only sort pages that have an error code", "It can sort any pages. The problem is the number of them."),
    o("Give it only a short list, such as the top 50, because of latency", "The fast searches make the short list, and the reranker sorts it."),
  ] },
  { id: "hybrid-7", ask: "A user searches for “the form TX-88 for travel”. In keyword search, which word helps most to find the page?", ok: 0, options: [
    o("“TX-88”, because very few pages have it", "A rare word says a lot about a page, so it has the highest IDF."),
    o("“form”, because it says what the user wants to have", "Many pages have this word, so it hardly helps to tell them apart."),
    o("“travel”, because it is the topic of the whole question", "It helps a little. But more pages are about travel than about TX-88."),
  ] },
  { id: "hybrid-8", ask: "A candidate says: “I add keyword search, and then everything gets better.” Which part of a strong answer is missing?", ok: 1, options: [
    o("The name of the database that runs both searches", "This is a detail. The answer can be strong without it."),
    o("The price: weak matches can push down good pages", "So you measure codes and plain questions separately, with enough questions in each group."),
    o("The training: the model must learn the new list first", "The model gets pages in its prompt. It needs no training for this."),
  ] },
  { id: "hybrid-9", ask: "Users of a hospital app ask “What is form B-12?” and “How do I change my appointment?” Which search do you build?", ok: 2, options: [
    o("Vector search, because both questions are full sentences with a meaning", "“B-12” has very little. Many forms would look alike."),
    o("Keyword search, because it is simpler and finds the form for sure", "It would miss the page “Move your visit”, which has other words."),
    o("Both, and fuse the two lists by rank", "One finds the form, and the other finds the page about appointments."),
  ] },
];
